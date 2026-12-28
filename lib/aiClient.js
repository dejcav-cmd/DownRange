/**
 * lib/aiClient.js  —  Smart mixed-mode AI client with fallback chains
 *
 * COST STRATEGY (baked in as defaults, all overridable via Vercel env vars):
 *
 *  HIGH-VOLUME / LOW-VALUE  →  GLM-4.5 Air (~$0.07/M in) or Haiku (~$0.8/M in)
 *    - News article rewrites  (96 runs/day × 10 articles)
 *    - Backfill summaries     (hourly, 5 articles)
 *    - Law bill enrichment    (every 2h)
 *
 *  MID-TIER WRITING  →  GLM-4.7 or Claude Sonnet
 *    - Blog posts
 *    - Release articles
 *    - Outreach emails
 *
 *  FLAGSHIP / FLAGSHIP  →  Claude Sonnet or Opus
 *    - Intelligence briefings (once/day, high quality matters)
 *    - Newsletter (once/day, goes to subscribers)
 *
 * Override any chain via Vercel env vars:
 *   AI_CHAIN_NEWS     = "glm:glm-4.5-air,anthropic:claude-haiku-5-5"
 *   AI_CHAIN_BACKFILL = "glm:glm-4.5-air,anthropic:claude-haiku-5-5"
 *   AI_CHAIN_LAW      = "glm:glm-4.7,anthropic:claude-haiku-5-5"
 *   AI_CHAIN_ARTICLE  = "glm:glm-4.7,anthropic:claude-sonnet-4-5"
 *   AI_CHAIN_INTEL    = "anthropic:claude-sonnet-5-5,glm:glm-4.7"
 *   AI_CHAIN_FAST     = "glm:glm-4.5-air,anthropic:claude-haiku-5-5"
 *   AI_CHAIN          = "glm:glm-4.7,anthropic:claude-sonnet-4-5"   (global fallback)
 */

import { resolveModel } from './aiModels'

// ── PROVIDER IMPLEMENTATIONS ─────────────────────────────────────────────────

const PROVIDERS = {
  anthropic: {
    call: async ({ prompt, systemPrompt, maxTokens, model, cachePrefix }) => {
      const key = process.env.ANTHROPIC_API_KEY
      if (!key) throw new Error('ANTHROPIC_API_KEY not set')
      const send = async (extra = {}, tokens = maxTokens) => {
        const body = {
          model:      model || 'claude-sonnet-5-5',
          max_tokens: tokens,
          // cachePrefix: the shared, repeated part of the prompt is cached (cache reads cost 10% of normal input).
          messages:   [{ role: 'user', content: cachePrefix
            ? [{ type: 'text', text: cachePrefix, cache_control: { type: 'ephemeral' } }, { type: 'text', text: prompt }]
            : prompt }],
          ...extra,
        }
        if (systemPrompt) body.system = systemPrompt
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const d = await res.json()
        if (!res.ok) throw new Error(`Anthropic ${res.status}: ${d.error?.message || JSON.stringify(d).slice(0,100)}`)
        const t = (d.content || []).filter(b => b?.type === 'text').map(b => b.text || '').join('').trim()
        return { t, d }
      }
      let { t: text, d } = await send()
      // Newer models can spend the whole max_tokens budget on a thinking block and return no text.
      // Retry once with thinking disabled so the budget goes to the answer.
      if (!text && (d.stop_reason === 'max_tokens' || (d.content || []).some(b => b?.type === 'thinking'))) {
        try { ({ t: text, d } = await send({ thinking: { type: 'disabled' } })) } catch (e) { /* fall through to the error below */ }
      }
      if (!text) throw new Error(`Anthropic returned empty response (stop_reason=${d.stop_reason || 'n/a'}, blocks=${(d.content || []).map(b => b?.type).join(',') || 'none'})`)
      return text
    },
  },

  openai: {
    call: async ({ prompt, systemPrompt, maxTokens, model }) => {
      const key = process.env.OPENAI_API_KEY
      if (!key) throw new Error('OPENAI_API_KEY not set')
      const messages = []
      if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
      messages.push({ role: 'user', content: prompt })
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: model || 'gpt-4o-mini', max_tokens: maxTokens, messages }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(`OpenAI ${res.status}: ${d.error?.message || ''}`)
      const text = d.choices?.[0]?.message?.content?.trim()
      if (!text) throw new Error('OpenAI returned empty response')
      return text
    },
  },

  glm: {
    call: async ({ prompt, systemPrompt, maxTokens, model }) => {
      const key = process.env.GLM_API_KEY
      if (!key) throw new Error('GLM_API_KEY not set')
      const messages = []
      if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
      messages.push({ role: 'user', content: prompt })
      const res = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: model || 'glm-4.5-air', max_tokens: maxTokens, messages }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(`GLM ${res.status}: ${d.error?.message || d.message || ''}`)
      const text = d.choices?.[0]?.message?.content?.trim()
      if (!text) throw new Error('GLM returned empty response')
      return text
    },
  },
}

// ── DEFAULT CHAINS PER USE CASE ───────────────────────────────────────────────
// These are the smart defaults — all overridable via env vars

const DEFAULT_CHAINS = {
  // News rewrites — need real word count (750-1100 words), GLM-nano can't do it
  news:     'anthropic:claude-haiku-5-5',
  // Backfill — same quality bar as news  
  backfill: 'anthropic:claude-haiku-5-5',
  // Laws every 2h — slightly better reasoning needed
  law:             'anthropic:claude-haiku-5-5',
  // Law assistant Q&A — short answers, high volume, cheapest model
  'law-assistant': 'anthropic:claude-haiku-5-5',
  // Article writing (blog, releases) — mid tier
  article:  'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
  // Outreach — mid tier, professional tone
  outreach: 'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
  // Intelligence briefing — best quality, runs once/day, worth the cost
  intel:    'anthropic:claude-sonnet-5-5,anthropic:claude-haiku-5-5',
  // Newsletter — Haiku handles structured digest assembly fine; Sonnet fallback only
  // Cost: $12/mo → $4/mo by swapping primary model
  newsletter: 'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
  // Fast/bulk operations — cheapest (summaries, dedup, social — NOT full articles)
  fast:     'anthropic:claude-haiku-5-5',
  // generation — newsletter drafts, admin one-offs. Was missing → fell to 'default' → Sonnet surprise.
  // Haiku primary: drafts don't need flagship reasoning; Sonnet only if Haiku fails.
  generation: 'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
  // social — 300-token posts, 5×/day. GLM air is 10× cheaper than Haiku for trivial generation.
  social:   'anthropic:claude-haiku-5-5',
  // Explicit mappings for useCases that previously fell to 'default' silently
  // Prevents surprise Sonnet fallbacks and enables per-useCase cost tracking
  laws:     'anthropic:claude-haiku-5-5',    // enrichLawWithClaude (plural)
  blog:     'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
  canada:   'anthropic:claude-haiku-5-5',
  brazil:   'anthropic:claude-haiku-5-5',
  // Default fallback for anything unspecified
  default:  'anthropic:claude-haiku-5-5,anthropic:claude-sonnet-5-5',
}

// Env var names for each use case (user can override via Vercel)
const ENV_KEYS = {
  news:             'AI_CHAIN_NEWS',
  backfill:         'AI_CHAIN_BACKFILL',
  law:              'AI_CHAIN_LAW',
  'law-assistant':  'AI_CHAIN_LAW_ASSISTANT',
  article:          'AI_CHAIN_ARTICLE',
  outreach:         'AI_CHAIN_OUTREACH',
  intel:            'AI_CHAIN_INTEL',
  newsletter:       'AI_CHAIN_NEWSLETTER',
  fast:             'AI_CHAIN_FAST',
  default:    'AI_CHAIN',
}

// ── CHAIN PARSER ──────────────────────────────────────────────────────────────

function parseChain(str) {
  return str.split(',').map(s => {
    const [provider, ...rest] = s.trim().split(':')
    return { provider: provider.trim(), model: rest.join(':').trim() || null }
  }).filter(s => s.provider && s.provider !== 'glm' && PROVIDERS[s.provider])
}
// GLM is disabled site-wide: Claude Haiku 5.5 is the cheapest route.

export function getChain(useCase = 'default') {
  const envKey     = ENV_KEYS[useCase] || ENV_KEYS.default
  const chainStr   = process.env[envKey]
                  || process.env[ENV_KEYS.default]
                  || DEFAULT_CHAINS[useCase]
                  || DEFAULT_CHAINS.default
  const parsed = parseChain(chainStr)
  return parsed.length ? parsed : parseChain(DEFAULT_CHAINS.default)
}

// ── MAIN CALL WITH FALLBACK ───────────────────────────────────────────────────

export async function callAI({ prompt, maxTokens = 4000, systemPrompt = null, useCase = 'default', chain = null, cachePrefix = null }) {
  const slots  = chain ? (typeof chain === 'string' ? parseChain(chain) : chain) : getChain(useCase)
  const errors = []

  for (let i = 0; i < slots.length; i++) {
    const { provider } = slots[i]
    const model = resolveModel(provider, slots[i].model)  // retired IDs in old env vars map to current models
    const prov = PROVIDERS[provider]
    if (!prov) { errors.push(`Unknown provider: ${provider}`); continue }

    try {
      console.log(`[AI:${useCase}] ${provider}/${model || 'default'} (attempt ${i + 1}/${slots.length})`)
      const text = provider === 'anthropic'
        ? await prov.call({ prompt, systemPrompt, maxTokens, model, cachePrefix })
        : await prov.call({ prompt: (cachePrefix || '') + prompt, systemPrompt, maxTokens, model })
      if (i > 0) console.log(`[AI:${useCase}] ✓ Succeeded on fallback ${provider}/${model}`)
      return { text, provider, model, attempt: i + 1, fallback: i > 0 }
    } catch (err) {
      const msg = `${provider}/${model}: ${err.message}`
      errors.push(msg)
      console.error(`[AI:${useCase}] ✗ ${msg}`)
      if (i < slots.length - 1) console.log(`[AI:${useCase}] → trying next...`)
    }
  }

  throw new Error(`All AI providers failed for useCase="${useCase}":\n${errors.join('\n')}`)
}

// Strip markdown code fences that some models (GLM, etc.) add despite instructions.
// Safe for both HTML and plain-text responses — backticks never appear in real article HTML.
export function stripMarkdownFences(text) {
  if (!text) return text
  return text
    .replace(/^```[a-z]*\r?\n?/im, '')  // opening fence e.g. ```html or ```
    .replace(/\r?\n?```\s*$/im, '')       // closing fence
    .trim()
}

// Convenience — returns just the text string, with markdown fences stripped
export async function callAIText(opts) {
  const r = await callAI(opts)
  return stripMarkdownFences(r.text)
}

// Legacy single-provider direct calls (still work, no chain)
export const callAnthropic = (opts) => PROVIDERS.anthropic.call({ maxTokens: opts.maxTokens || 1200, ...opts })
export const callOpenAI    = (opts) => PROVIDERS.openai.call({    maxTokens: opts.maxTokens || 1200, ...opts })
export const callGLM       = (opts) => PROVIDERS.glm.call({       maxTokens: opts.maxTokens || 1200, ...opts })

// For the admin page: where each use case's chain comes from and what it resolves to.
export function chainDetails() {
  return Object.keys(DEFAULT_CHAINS).map(uc => {
    const envKey = ENV_KEYS[uc] || ENV_KEYS.default
    const specific = process.env[envKey]
    const global   = process.env[ENV_KEYS.default]
    const raw      = specific || global || DEFAULT_CHAINS[uc] || DEFAULT_CHAINS.default
    const source   = specific ? envKey : global ? 'AI_CHAIN' : 'built-in default'
    return {
      useCase: uc, source, raw,
      slots: raw.split(',').map(x => { const [provider, ...r] = x.trim().split(':'); return { provider: provider.trim(), model: r.join(':').trim() || null } }),
    }
  })
}

// Which providers are configured + active chain per use case
export function providerStatus() {
  return {
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    openai:    !!process.env.OPENAI_API_KEY,
    glm:       !!process.env.GLM_API_KEY,
    chains: Object.fromEntries(
      Object.keys(DEFAULT_CHAINS).map(uc => [uc, getChain(uc).map(s => `${s.provider}/${s.model || 'default'}`).join(' → ')])
    ),
  }
}

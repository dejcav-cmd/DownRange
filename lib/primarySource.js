// "What the record shows": a short section built ONLY from an open government or court primary source.
// Used by the brief writer (agent/utils.js briefFromSource) for law and breaking briefs and by
// /api/admin/expand-briefs. A section is produced only when a primary source is found in real search
// results, its host is open under lib/sourcePolicy.js, the page is readable and covers the same event,
// and the text passes the overlap and number checks. Anything less returns { ok:false, why } and the
// caller publishes the brief as it is (thin briefs stay noindex and out of the sitemap).
import { callAIText } from '@/lib/aiClient.js'
import { tooSimilar } from '@/lib/similarity.js'
import { policyFor, hostOf } from '@/lib/sourcePolicy.js'
import { fetchSourceFacts } from '@/lib/sourceFacts.js'

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const stripHtml = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
export const wordCountOf = (h) => stripHtml(h).split(/\s+/).filter(Boolean).length
const numsOf = (s) => (String(s).match(/\d[\d,.]*/g) || []).map(x => x.replace(/[,.]+$/, '').replace(/,/g, ''))

export const RECORD_HEADING = 'What the record shows'
export const INDEX_WORDS = 150 // article pages under this are served noindex (app/news/[slug]/page.js)

async function findPrimary({ title, date, briefText, timeoutMs }) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return { err: 'no key' }
  const prompt = `Find the official primary-source page for this firearms news brief: "${title}" (published ${String(date || '').slice(0, 10)}).
Brief text: ${briefText.slice(0, 700)}
Use web search. A primary source is a government or court page about THIS SAME event: a bill page or text, a court opinion or docket, an agency notice or press release, a congressional hearing page, a governor's or attorney general's release. Do not return news outlets, advocacy groups or blogs.
Reply with JSON only: {"url":"<page url>","same_event":true|false}. If you cannot find one, reply {"url":"","same_event":false}.`
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 600, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }], messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(timeoutMs),
    })
    const j = await res.json()
    const blocks = j.content || []
    const text = blocks.filter(b => b.type === 'text').map(b => b.text).join('\n')
    const seen = new Set()
    for (const b of blocks) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r.url) seen.add(r.url)
    const m = text.match(/\{[\s\S]*?\}/)
    if (!m) return { err: 'no json' }
    const o = JSON.parse(m[0])
    const url = String(o.url || '').trim()
    if (!url || !o.same_event) return { err: 'no primary' }
    if (!seen.has(url)) return { err: 'url not in results' }
    if (policyFor(url).mode !== 'open') return { err: 'host not open: ' + hostOf(url) }
    return { url }
  } catch (e) { return { err: 'search ' + String((e && e.message) || e).slice(0, 60) } }
}

// briefText: plain text of the brief. Returns { ok:true, block, url, section } or { ok:false, why, url? }.
export async function buildRecordSection({ title, date, briefText, searchTimeoutMs = 60000 }) {
  const brief = stripHtml(briefText)
  const p = await findPrimary({ title, date, briefText: brief, timeoutMs: searchTimeoutMs })
  if (p.err) return { ok: false, why: p.err }
  const src = await fetchSourceFacts(p.url, { maxChars: 7000 })
  if (!src || src.length < 600) return { ok: false, why: 'primary unreadable', url: p.url }
  const prompt = `You write for DownRange, a firearms and Second Amendment news portal, as the "DownRange Intel Desk" ("we").
Below are (A) a short brief we published and (B) text from an official primary source. Write a section titled "${RECORD_HEADING}" of 90 to 130 words that tells readers what the OFFICIAL document says: key provisions or holding, dates, numbers, procedural status, who acts next.
Rules: use ONLY facts in (B), in your own words; no quote longer than 8 words; no opinion, no predictions, no advocacy language; do not repeat the brief; do not name private individuals unless (B) does. If (B) is not about the same event as (A), set match to false.
Reply with JSON only: {"match":true|false,"section":"<text>"}

(A) TITLE: ${title}
(A) BRIEF: ${brief.slice(0, 700)}

(B) SOURCE (${p.url}):
${src}`
  let o = null, lastErr = ''
  for (let a = 0; a < 2 && !o; a++) {
    try {
      const raw = await callAIText({ prompt, useCase: 'news', chain: 'anthropic:claude-sonnet-5-5', maxTokens: 1500 })
      const m = String(raw || '').match(/\{[\s\S]*\}/)
      if (!m) { lastErr = 'no json: ' + String(raw || '').slice(0, 60).replace(/\s+/g, ' '); continue }
      o = JSON.parse(m[0])
    } catch (e) { lastErr = String((e && e.message) || e).slice(0, 70) }
  }
  if (!o) return { ok: false, why: 'write failed: ' + lastErr, url: p.url }
  const section = String(o.section || '').trim()
  if (!o.match || !section) return { ok: false, why: 'source not same event', url: p.url }
  const n = section.split(/\s+/).length
  if (n < 80 || n > 170) return { ok: false, why: 'length ' + n, url: p.url }
  if (/^(i |as an ai|here)/i.test(section)) return { ok: false, why: 'refusal', url: p.url }
  if (tooSimilar(section, src, { maxRatio: 0.25, maxRun: 10 }).reject) return { ok: false, why: 'too close to source', url: p.url }
  const known = new Set([...numsOf(src), ...numsOf(brief)])
  const bad = numsOf(section).filter(x => x.replace(/\D/g, '').length >= 2 && !known.has(x))
  if (bad.length) return { ok: false, why: 'unsupported number ' + bad[0], url: p.url }
  const block = `<h3>${RECORD_HEADING}</h3><p>${esc(section)}</p><p>Primary source: <a href="${esc(p.url)}" rel="noopener nofollow" target="_blank">${esc(hostOf(p.url))}</a></p>`
  return { ok: true, block, url: p.url, section }
}

// Inserts a block before the closing attribution paragraph (<p><em>…), or at the end.
export function insertBlock(body, block) {
  const b = String(body || '')
  const i = b.lastIndexOf('<p><em>')
  return i > 0 ? b.slice(0, i) + block + b.slice(i) : b + block
}

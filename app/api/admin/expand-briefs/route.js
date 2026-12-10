export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Expands thin law / breaking briefs with a "What the record shows" section written ONLY from an open
// government or court primary source (never from the outlet that inspired the brief).
// A brief is expanded only when: a primary source is found in real search results, its host is open
// under lib/sourcePolicy.js, its page text is readable, the page covers the same event, the new text
// passes the overlap and number checks, and the result reaches 150 words (the indexing threshold).
// Everything else is marked expandTried and left alone.

import { createClient } from '@sanity/client'
import { callAIText } from '@/lib/aiClient'
import { tooSimilar } from '@/lib/similarity'
import { policyFor, hostOf } from '@/lib/sourcePolicy'
import { fetchSourceFacts } from '@/lib/sourceFacts'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const wc = (h) => strip(h).split(/\s+/).filter(Boolean).length
const WHERE = `_type=="newsArticle" && approved==true && format=="brief" && daily!=true && category in ["law","breaking"] && length(body) < 3500 && !(body match "*What the record shows*") && !defined(expandTried) && coalesce(expandTries, 0) < 2`

async function findPrimary(d) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return { err: 'no key' }
  const prompt = `Find the official primary-source page for this firearms news brief: "${d.title}" (published ${String(d.publishedAt || '').slice(0, 10)}).
Brief text: ${strip(d.body).slice(0, 700)}
Use web search. A primary source is a government or court page about THIS SAME event: a bill page or text, a court opinion or docket, an agency notice or press release, a congressional hearing page, a governor's or attorney general's release. Do not return news outlets, advocacy groups or blogs.
Reply with JSON only: {"url":"<page url>","same_event":true|false}. If you cannot find one, reply {"url":"","same_event":false}.`
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 600, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }], messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(90000),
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
  } catch (e) { return { err: 'search ' + String(e.message || e).slice(0, 60) } }
}

const numsOf = (s) => (String(s).match(/\d[\d,.]*/g) || []).map(x => x.replace(/[,.]+$/, '').replace(/,/g, ''))

async function expandOne(d, dryRun) {
  const brief = strip(d.body)
  const p = await findPrimary(d)
  if (p.err) return { id: d._id, title: d.title, ok: false, why: p.err }
  const src = await fetchSourceFacts(p.url, { maxChars: 7000 })
  if (!src || src.length < 600) return { id: d._id, title: d.title, ok: false, why: 'primary unreadable', url: p.url }
  const prompt = `You write for DownRange, a firearms and Second Amendment news portal, as the "DownRange Intel Desk" ("we").
Below are (A) a short brief we published and (B) text from an official primary source. Write a section titled "What the record shows" of 90 to 130 words that tells readers what the OFFICIAL document says: key provisions or holding, dates, numbers, procedural status, who acts next.
Rules: use ONLY facts in (B), in your own words; no quote longer than 8 words; no opinion, no predictions, no advocacy language; do not repeat the brief; do not name private individuals unless (B) does. If (B) is not about the same event as (A), set match to false.
Reply with JSON only: {"match":true|false,"section":"<text>"}

(A) TITLE: ${d.title}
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
  if (!o) return { id: d._id, title: d.title, ok: false, why: 'write failed: ' + lastErr, url: p.url }
  const section = String(o.section || '').trim()
  if (!o.match || !section) return { id: d._id, title: d.title, ok: false, why: 'source not same event', url: p.url }
  const n = section.split(/\s+/).length
  if (n < 80 || n > 170) return { id: d._id, title: d.title, ok: false, why: 'length ' + n, url: p.url }
  if (/^(i |as an ai|here)/i.test(section)) return { id: d._id, title: d.title, ok: false, why: 'refusal', url: p.url }
  if (tooSimilar(section, src, { maxRatio: 0.25, maxRun: 10 }).reject) return { id: d._id, title: d.title, ok: false, why: 'too close to source', url: p.url }
  const known = new Set([...numsOf(src), ...numsOf(brief)])
  const bad = numsOf(section).filter(x => x.replace(/\D/g, '').length >= 2 && !known.has(x))
  if (bad.length) return { id: d._id, title: d.title, ok: false, why: 'unsupported number ' + bad[0], url: p.url }
  const host = hostOf(p.url)
  const block = `<h3>What the record shows</h3><p>${esc(section)}</p><p>Primary source: <a href="${esc(p.url)}" rel="noopener nofollow" target="_blank">${esc(host)}</a></p>`
  const body = String(d.body || '')
  const i = body.lastIndexOf('<p><em>')
  const next = i > 0 ? body.slice(0, i) + block + body.slice(i) : body + block
  if (wc(next) < 150) return { id: d._id, title: d.title, ok: false, why: 'still thin ' + wc(next), url: p.url }
  if (!dryRun) await sanity.patch(d._id).set({ body: next, expandTried: true, expandedAt: new Date().toISOString(), expandSource: p.url }).commit()
  return { id: d._id, title: d.title, ok: true, url: p.url, words: wc(next), section }
}

export async function POST(req) {
  if (req.headers.get('x-admin-key') !== process.env.ADMIN_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { limit = 6, dryRun = false, ids = null, countOnly = false } = await req.json().catch(() => ({}))
  const where = ids ? `_id in $ids` : WHERE
  const params = ids ? { ids } : {}
  if (countOnly) return Response.json({ remaining: await sanity.fetch(`count(*[${WHERE}])`) })
  const pool = await sanity.fetch(`*[${where}] | order(publishedAt desc)[0...$n]{_id,title,body,publishedAt}`, { ...params, n: Math.min(limit, 12) * 3 })
  const docs = pool.filter(d => wc(d.body) < 150).slice(0, Math.min(limit, 12))
  const t0 = Date.now(); const results = []
  const queue = [...docs]
  const worker = async () => {
    while (queue.length && Date.now() - t0 < 170000) {
      const d = queue.shift()
      const r = await expandOne(d, dryRun)
      results.push(r)
      if (!r.ok && !dryRun) {
        // Transient failures (search/write/unreadable) get a second attempt on a later call; the rest are final.
        const transient = /^(search|write failed|primary unreadable|no json)/.test(String(r.why || ''))
        const patch = sanity.patch(d._id).set({ expandNote: String(r.why || '').slice(0, 80) }).setIfMissing({ expandTries: 0 }).inc({ expandTries: 1 })
        await (transient ? patch : patch.set({ expandTried: true })).commit().catch(() => {})
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
  const remaining = await sanity.fetch(`count(*[${WHERE}])`)
  return Response.json({ dryRun, remaining, ok: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok).length, results })
}

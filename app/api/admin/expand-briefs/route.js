export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Expands thin law / breaking briefs with a "What the record shows" section written ONLY from an open
// government or court primary source (never from the outlet that inspired the brief).
// A brief is expanded only when: a primary source is found in real search results, its host is open
// under lib/sourcePolicy.js, its page text is readable, the page covers the same event, the new text
// passes the overlap and number checks, and the result reaches 150 words (the indexing threshold).
// Everything else is marked expandTried and left alone.

import { createClient } from '@sanity/client'
import { buildRecordSection, insertBlock, wordCountOf, INDEX_WORDS } from '@/lib/primarySource'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})
const wc = wordCountOf
const WHERE = `_type=="newsArticle" && approved==true && format=="brief" && daily!=true && category in ["law","breaking"] && length(body) < 3500 && !(body match "*What the record shows*") && !defined(expandTried) && coalesce(expandTries, 0) < 2`

async function expandOne(d, dryRun) {
  const r = await buildRecordSection({ title: d.title, date: d.publishedAt, briefText: d.body })
  if (!r.ok) return { id: d._id, title: d.title, ok: false, why: r.why, url: r.url }
  const next = insertBlock(d.body, r.block)
  if (wc(next) < INDEX_WORDS) return { id: d._id, title: d.title, ok: false, why: 'still thin ' + wc(next), url: r.url }
  if (!dryRun) await sanity.patch(d._id).set({ body: next, expandTried: true, expandedAt: new Date().toISOString(), expandSource: r.url }).commit()
  return { id: d._id, title: d.title, ok: true, url: r.url, words: wc(next), section: r.section }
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

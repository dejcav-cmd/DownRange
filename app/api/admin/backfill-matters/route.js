export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { createClient } from '@sanity/client'
import { callAIText } from '@/lib/aiClient'
import { tooSimilar } from '@/lib/similarity'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const WHERE = `_type=="newsArticle" && format=="brief" && daily!=true && defined(publishedAt) && publishedAt > $since && !(body match "*Why it matters*") && !defined(mattersTried)`

export async function POST(req) {
  if (req.headers.get('x-admin-key') !== process.env.ADMIN_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { limit = 25, days = 14, dryRun = false } = await req.json().catch(() => ({}))
  const since = new Date(Date.now() - days * 864e5).toISOString()
  const remaining = await sanity.fetch(`count(*[${WHERE}])`, { since })
  if (dryRun) return Response.json({ remaining })
  const docs = await sanity.fetch(`*[${WHERE}] | order(publishedAt desc)[0...$n]{_id,title,summary,body,source}`, { since, n: Math.min(limit, 40) })
  const t0 = Date.now(); let ok = 0, skipped = 0
  for (const d of docs) {
    if (Date.now() - t0 > 240000) break
    const text = strip(d.body)
    const prompt = `You write for DownRange, a firearms and Second Amendment news portal, as the "DownRange Intel Desk" ("we").
Below is a short news brief. Write the "Why it matters" note: 1 to 2 sentences, max 45 words, saying why this matters to gun owners, dealers or ranges. Use ONLY what the brief supports plus well-known, uncontroversial background on how this kind of rule, ruling or event works. No predictions, no invented numbers or names, do not repeat the brief's wording. If nothing useful can be said without guessing, return exactly NONE.

BRIEF TITLE: ${d.title}
BRIEF: ${text.slice(0, 900)}

Return ONLY the note text (or NONE).`
    let m = ''
    try { m = (await callAIText({ prompt, useCase: 'news', maxTokens: 300 })).trim().replace(/^["']|["']$/g, '') } catch {}
    const bad = !m || /^none\b/i.test(m) || m.length < 40 || m.length > 400 || /^(i |as an ai|here)/i.test(m) || tooSimilar(m, text, { maxRatio: 0.25, maxRun: 5 }).reject
    if (bad) { skipped++; await sanity.patch(d._id).set({ mattersTried: true }).commit(); continue }
    const block = `<h3>Why it matters</h3><p>${esc(m)}</p>`
    const body = String(d.body || '')
    const i = body.lastIndexOf('<p><em>')
    const next = i > 0 ? body.slice(0, i) + block + body.slice(i) : body + block
    await sanity.patch(d._id).set({ body: next, mattersTried: true }).commit()
    ok++
  }
  return Response.json({ remainingBefore: remaining, ok, skipped })
}

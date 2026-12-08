export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { createClient } from '@sanity/client'
import { POOL_CATS } from '@/lib/imagePoolConfig'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})

async function describe(buf, topic) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 600, messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: Buffer.from(buf).toString('base64') } },
      { type: 'text', text: `This photo is filed under "${topic}" in a news image library. Reply with ONLY compact JSON: {"subject":"6-12 word plain description","tags":["6 to 10 lowercase keywords a news editor would search"],"mood":"one of: serious, neutral, bright, dark, patriotic, action"}` }] }] }),
    signal: AbortSignal.timeout(25000),
  })
  const j = await r.json()
  const txt = (j?.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ')
  const m = txt.match(/\{[\s\S]*\}/)
  return m ? JSON.parse(m[0]) : null
}

// GET (x-admin-key): adds subject/tags/mood/useFor to pool images that lack them. Call repeatedly until remaining = 0.
export async function GET(req) {
  if (req.headers.get('x-admin-key') !== process.env.ADMIN_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const t0 = Date.now()
  const rows = await sanity.fetch('*[_type=="imagePool" && !defined(subject)][0...60]{_id,category,imageUrl}')
  let done = 0, failed = 0
  for (let i = 0; i < rows.length && Date.now() - t0 < 240000; i += 5) {
    await Promise.all(rows.slice(i, i + 5).map(async (r) => {
      try {
        const img = await fetch(r.imageUrl + '?w=1024&q=70&fm=jpg', { signal: AbortSignal.timeout(15000) })
        const buf = Buffer.from(await img.arrayBuffer())
        const o = await describe(buf, POOL_CATS[r.category]?.topic || r.category)
        if (!o) { failed++; return }
        const tags = [...new Set([r.category, ...(o.tags || []).map(t => String(t).toLowerCase().trim()).filter(Boolean)])].slice(0, 11)
        await sanity.patch(r._id).set({ tags, subject: String(o.subject || '').slice(0, 120), mood: String(o.mood || ''), useFor: POOL_CATS[r.category]?.use || '' }).commit()
        done++
      } catch { failed++ }
    }))
  }
  const remaining = await sanity.fetch('count(*[_type=="imagePool" && !defined(subject)])')
  return Response.json({ ok: true, done, failed, remaining, ms: Date.now() - t0 })
}

export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { createClient } from '@sanity/client'
import { POOL_CATS } from '@/lib/imagePoolConfig'
async function onTopic(buf, ct, topic, stats) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key || buf.byteLength > 4_500_000) return false
  try {
    const mt = /png/i.test(ct) ? 'image/png' : /webp/i.test(ct) ? 'image/webp' : 'image/jpeg'
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 400, messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mt, data: Buffer.from(buf).toString('base64') } },
        { type: 'text', text: `A news site wants this as a photo that clearly shows: ${topic}. Is the main subject of the image that, in a sharp, professional, well-composed photo with no text overlays, logos or watermarks? Answer one word: YES or NO.` }] }] }),
      signal: AbortSignal.timeout(20000),
    })
    const j = await r.json()
    const ans = (j?.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ')
    if (stats && !stats.sample) stats.sample = JSON.stringify(j).slice(0, 220)
    return /\byes\b/i.test(ans)
  } catch (e) { if (stats) stats.err = String(e).slice(0, 120); return false }
}

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})

const MIN_W = 2000          // HD: at least 2000px wide
const MIN_RATIO = 1.4       // landscape, 3:2 or wider

async function worker(cat, p, q, stats) {
  const id = 'pool-pexels-' + p.id
  if (await sanity.fetch('count(*[_id==$id])', { id })) { stats.exists++; return }
  const url = p.src.original + '?auto=compress&cs=tinysrgb&w=2400'
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) }).catch(() => null)
  if (!res || !res.ok) { stats.dlFail++; return }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.byteLength < 60000) { stats.tooSmall++; return }
  const ct = res.headers.get('content-type') || 'image/jpeg'
  if (!(await onTopic(buf, ct, POOL_CATS[cat].topic, stats))) { stats.offTopic++; return }
  const asset = await sanity.assets.upload('image', buf, { filename: `pool-${cat}-${p.id}.jpg`, contentType: ct })
  await sanity.createOrReplace({
    _id: id, _type: 'imagePool', category: cat, tags: [q], imageUrl: asset.url,
    asset: { _type: 'reference', _ref: asset._id }, width: p.width, height: p.height,
    alt: (p.alt || '').slice(0, 200), credit: p.photographer, creditUrl: p.url, source: 'Pexels', usedCount: 0,
  })
  stats.added++
}

// GET ?cat=handguns&per=14   (x-admin-key) — adds up to `per` verified HD images for one category
export async function GET(req) {
  if (req.headers.get('x-admin-key') !== process.env.ADMIN_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const key = process.env.PEXELS_API_KEY
  if (!key) return Response.json({ error: 'PEXELS_API_KEY missing' }, { status: 500 })
  const u = new URL(req.url)
  const cat = u.searchParams.get('cat')
  const per = Math.min(25, Number(u.searchParams.get('per') || 14))
  if (!POOL_CATS[cat]) return Response.json({ error: 'unknown cat', cats: Object.keys(POOL_CATS) }, { status: 400 })
  const t0 = Date.now()
  const stats = { added: 0, exists: 0, dlFail: 0, tooSmall: 0, offTopic: 0, lowRes: 0 }
  const have = await sanity.fetch('count(*[_type=="imagePool" && category==$cat])', { cat })
  let added0 = 0
  for (const q of POOL_CATS[cat].q) {
    if (stats.added >= per || Date.now() - t0 > 240000) break
    let photos = []
    for (const page of [1, 2]) {
      const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=40&page=${page}&orientation=landscape&size=large`, { headers: { Authorization: key }, signal: AbortSignal.timeout(15000) }).then(r => r.json()).catch(() => ({}))
      const good = (r.photos || []).filter(p => p.width >= MIN_W && p.width / p.height >= MIN_RATIO)
      stats.lowRes += (r.photos || []).length - good.length
      photos = photos.concat(good)
    }
    for (let i = 0; i < photos.length && stats.added < per && Date.now() - t0 < 240000; i += 4) {
      await Promise.all(photos.slice(i, i + 4).map(p => worker(cat, p, q, stats).catch(() => { stats.dlFail++ })))
    }
  }
  const total = await sanity.fetch('count(*[_type=="imagePool" && category==$cat])', { cat })
  return Response.json({ ok: true, cat, before: have, total, stats, ms: Date.now() - t0 })
}

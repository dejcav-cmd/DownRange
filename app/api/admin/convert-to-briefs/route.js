export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { createClient } from '@sanity/client'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
  token: process.env.SANITY_API_TOKEN,
})

const SELECT = `_type=="newsArticle" && category!="history" && format!="brief" && (defined(externalUrl)||defined(sourceUrl)) && !(coalesce(externalUrl,sourceUrl,"") match "*bearingarms.com*") && coalesce(source,"")!="Bearing Arms" && coalesce(briefTries,0)<2 && defined(publishedAt)`

async function uploadStock(url, id) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!r.ok) return null
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length < 15000) return null
  const asset = await sanity.assets.upload('image', buf, { filename: `brief-${id.slice(-8)}.jpg`, contentType: r.headers.get('content-type') || 'image/jpeg' })
  return asset?._id || null
}

async function convertOne(doc) {
  const { briefFromSource, searchForImage, policyFor } = await import('../../../../agent/utils.js')
  const url = doc.externalUrl || doc.sourceUrl || ''
  if (policyFor(url).mode === 'open') return { id: doc._id, skipped: 'open source' }
  const item = {
    title: doc.sourceTitle || doc.title,
    description: (doc.excerpt || doc.summary || '').slice(0, 500),
    source: doc.source || 'the original outlet',
  }
  const b = await briefFromSource(item, { maxRatio: 0.12, maxRun: 6, gateText: item.title, noExpand: true })
  if (!b) {
    const tries = (doc.briefTries || 0) + 1
    if (tries >= 2) await sanity.patch(doc._id).set({ briefTries: tries, unpublishedReason: 'brief conversion failed; unpublished for copyright review', origPublishedAt: doc.publishedAt }).unset(['publishedAt']).commit()
    else await sanity.patch(doc._id).set({ briefTries: tries }).commit()
    return { id: doc._id, failed: 'brief', unpublished: tries >= 2 }
  }
  const imgUrl = await searchForImage(b.title, b.category || doc.category)
  const assetId = imgUrl ? await uploadStock(imgUrl, doc._id).catch(() => null) : null
  if (!assetId) {
    await sanity.patch(doc._id).set({ unpublishedReason: 'no licensed image available; unpublished for copyright review', origPublishedAt: doc.publishedAt }).unset(['publishedAt']).commit()
    return { id: doc._id, failed: 'image', unpublished: true }
  }
  await sanity.patch(doc._id)
    .set({
      title: b.title, summary: b.summary, excerpt: b.summary, body: b.body,
      heroImage: { _type: 'image', asset: { _type: 'reference', _ref: assetId }, alt: b.title },
      format: 'brief', editorLocked: true, qualityReviewed: true,
      ...(b.tags?.length ? { tags: b.tags } : {}),
      ...(b.relatedStates?.length ? { relatedStates: b.relatedStates } : {}),
    })
    .unset(['imageUrl', 'imageAlt'])
    .commit()
  return { id: doc._id, ok: true }
}

export async function POST(req) {
  if (req.headers.get('x-admin-key') !== process.env.ADMIN_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { limit = 10, dryRun = false, diagnose = false, concurrency = 4 } = await req.json().catch(() => ({}))
  const remaining = await sanity.fetch(`count(*[${SELECT}])`)
  if (dryRun) return Response.json({ remaining })
  const docs = await sanity.fetch(`*[${SELECT}] | order(publishedAt desc)[0...$n]{_id,title,sourceTitle,excerpt,summary,source,externalUrl,sourceUrl,category,publishedAt,briefTries}`, { n: Math.min(limit, 40) })
  if (diagnose) {
    const { briefFromSource } = await import('../../../../agent/utils.js')
    const warns = []; const ow = console.warn
    console.warn = (...a) => { warns.push(a.join(' ').slice(0, 220)); ow(...a) }
    const res = []
    for (const d of docs) {
      const b = await briefFromSource({ title: d.sourceTitle || d.title, description: (d.excerpt || d.summary || '').slice(0, 500), source: d.source }, { maxRatio: 0.12, maxRun: 6, gateText: d.sourceTitle || d.title, noExpand: true })
      res.push({ title: d.title, ok: !!b, srcLen: (d.excerpt || d.summary || '').length })
    }
    console.warn = ow
    return Response.json({ res, warns })
  }
  const out = []
  const t0 = Date.now()
  for (let i = 0; i < docs.length; i += concurrency) {
    if (Date.now() - t0 > 240000) break
    const res = await Promise.all(docs.slice(i, i + concurrency).map((d) => convertOne(d).catch((e) => ({ id: d._id, error: e.message }))))
    out.push(...res)
  }
  return Response.json({
    remainingBefore: remaining, processed: out.length,
    ok: out.filter((x) => x.ok).length, failed: out.filter((x) => x.failed || x.error).length,
    errors: out.filter((x) => x.error).slice(0, 3), results: out,
  })
}

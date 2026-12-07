import { createClient } from '@sanity/client'
import { categoriesFor } from './imagePoolConfig.js'

const sanity = () => createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})

/**
 * Pick a licensed, HD pool image for an article: the least-used image in the best-matching category,
 * never one in `avoid` (asset ids or URLs). Records the use so images rotate evenly.
 * Returns { url, assetId, category } or null when the pool is empty.
 */
export async function pickPoolImage(article, { avoid = [], mark = true } = {}) {
  const c = sanity()
  const cats = categoriesFor(article)
  // Never reuse an image shown on the 14 newest published articles
  const recent = await c.fetch(`*[_type in ["newsArticle","blogPost"] && defined(publishedAt)] | order(publishedAt desc)[0...14]{"a":heroImage.asset._ref,imageUrl}`).catch(() => [])
  const skip = new Set([...avoid, ...recent.flatMap(r => [r.a, r.imageUrl])].filter(Boolean))
  for (const cat of cats.slice(0, 4)) {
    const rows = await c.fetch(
      `*[_type=="imagePool" && category==$cat] | order(coalesce(usedCount,0) asc, coalesce(lastUsedAt,"1970-01-01") asc)[0...12]{_id,imageUrl,"assetId":asset._ref,usedCount}`, { cat })
    const ok = (rows || []).filter(r => !skip.has(r.assetId) && !skip.has(r.imageUrl))
    if (!ok.length) continue
    const low = ok.filter(r => (r.usedCount || 0) === (ok[0].usedCount || 0))
    const pick = low[Math.floor(Math.random() * low.length)]
    if (mark) await c.patch(pick._id).setIfMissing({ usedCount: 0 }).inc({ usedCount: 1 }).set({ lastUsedAt: new Date().toISOString() }).commit().catch(() => {})
    return { url: pick.imageUrl, assetId: pick.assetId, category: cat }
  }
  return null
}

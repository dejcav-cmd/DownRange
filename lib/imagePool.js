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
  // Candidates from the best-matching themes, scored by theme rank + keyword overlap with each image's tags
  const words = new Set(((article.title || '') + ' ' + (article.summary || '')).toLowerCase().replace(/[^a-z0-9\- ]/g, ' ').split(/\s+/).filter(w => w.length > 3))
  const top = cats.slice(0, 5)
  const rows = await c.fetch(
    `*[_type=="imagePool" && category in $cats]{_id,category,imageUrl,"assetId":asset._ref,tags,usedCount,lastUsedAt}`, { cats: top })
  const scored = (rows || []).filter(r => !skip.has(r.assetId) && !skip.has(r.imageUrl)).map(r => {
    const overlap = (r.tags || []).filter(t => words.has(t) || [...words].some(w => t.includes(w) || w.includes(t))).length
    return { ...r, score: (5 - top.indexOf(r.category)) * 2 + Math.min(overlap, 4) * 3 }
  })
  if (scored.length) {
    // best score tier, then least used, random among ties
    const bestScore = Math.max(...scored.map(r => r.score))
    const tier = scored.filter(r => r.score >= bestScore - 2)
    const minUse = Math.min(...tier.map(r => r.usedCount || 0))
    const low = tier.filter(r => (r.usedCount || 0) === minUse)
    const pick = low[Math.floor(Math.random() * low.length)]
    if (mark) await c.patch(pick._id).setIfMissing({ usedCount: 0 }).inc({ usedCount: 1 }).set({ lastUsedAt: new Date().toISOString() }).commit().catch(() => {})
    return { url: pick.imageUrl, assetId: pick.assetId, category: pick.category }
  }
  return null
}

import { runSocialAgent } from '../agent/social/socialAgent.js'

// Publish a freshly written Analysis / Daily article to every connected network right away.
// Per-platform guard: never reposts if that platform already has a posted entry for the slug.
const PLATFORMS = ['bluesky', 'twitter', 'facebook', 'instagram', ...(process.env.THREADS_ACCESS_TOKEN && process.env.THREADS_USER_ID ? ['threads'] : [])]
export async function blastSocial(sanity, id, slug) {
  const out = {}
  for (const platform of PLATFORMS) {
    try {
      const done = await sanity.fetch(`count(*[_type=="socialPost" && platform==$p && articleSlug==$s && status=="posted"])`, { p: platform, s: slug })
      if (done > 0) { out[platform] = 'already posted'; continue }
      const r = await runSocialAgent({ platform, count: 1, forceArticleId: id })
      out[platform] = r?.results?.[0]?.status || r?.message || 'no result'
    } catch (e) { out[platform] = 'error: ' + e.message.slice(0, 80) }
  }
  return out
}

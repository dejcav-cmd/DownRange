// Verified social handles per manufacturer, used to tag the brand on press-release posts.
// Handles come ONLY from (a) the SEED list below or (b) links found on the manufacturer's own
// website (header/footer social icons). Nothing is guessed; an unknown platform is simply not tagged.
// Cached in Sanity as `manufacturerSocial` docs (_id mfr-social-<slug>) for 30 days.
import { PRESS_SOURCES, brandSlug } from './pressSources'

export const SEED = {
  'springfield-armory': { instagram: 'springfieldarmoryinc', facebook: 'SpringfieldArmoryUSA', youtube: 'teamspringfieldusa' },
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
const BAD = /^(share|sharer|sharer\.php|intent|home|explore|p|reel|reels|tr|plugins|dialog|hashtag|watch|login|search|pages|groups|events|policies|help|privacy|about|status|i|photo\.php|permalink\.php|profile\.php|people|public|watch)$/i
const TTL = 30 * 864e5

function extract(html) {
  const found = { instagram: {}, facebook: {}, twitter: {}, youtube: {}, bluesky: {}, threads: {} }
  const re = /https?:\/\/(?:www\.|m\.)?(instagram\.com|facebook\.com|twitter\.com|x\.com|youtube\.com|bsky\.app\/profile|threads\.net|threads\.com)\/(@?[A-Za-z0-9._-]{2,60})/gi
  let m
  while ((m = re.exec(html))) {
    const host = m[1].toLowerCase()
    let h = m[2].replace(/^@/, '')
    if (BAD.test(h)) continue
    const key = host.startsWith('instagram') ? 'instagram' : host.startsWith('facebook') ? 'facebook'
      : (host === 'twitter.com' || host === 'x.com') ? 'twitter' : host.startsWith('youtube') ? 'youtube'
      : host.startsWith('bsky') ? 'bluesky' : 'threads'
    found[key][h] = (found[key][h] || 0) + 1
  }
  const out = {}
  for (const [k, v] of Object.entries(found)) {
    const top = Object.entries(v).sort((a, b) => b[1] - a[1])[0]
    if (top) out[k] = top[0]
  }
  return out
}

async function discover(brand) {
  const src = PRESS_SOURCES.find(s => s.brand === brand)
  if (!src) return {}
  let origin
  try { origin = new URL(src.url).origin } catch { return {} }
  // ir.* / subdomain press hosts: try the registrable root as well
  const hosts = [origin, origin.replace('//ir.', '//www.')]
  for (const h of [...new Set(hosts)]) {
    try {
      const r = await fetch(h, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(12000), redirect: 'follow' })
      if (!r.ok) continue
      const out = extract(await r.text())
      if (Object.keys(out).length) return out
    } catch { /* try next */ }
  }
  return {}
}

export async function getSocials(sanity, brand) {
  const slug = brandSlug(brand)
  const id = `mfr-social-${slug}`
  const cached = await sanity.fetch(`*[_id==$id][0]`, { id }).catch(() => null)
  if (cached && Date.now() - new Date(cached.checkedAt || 0).getTime() < TTL) return cached
  const found = await discover(brand)
  const merged = { ...found, ...(SEED[slug] || {}) }
  const doc = { _id: id, _type: 'manufacturerSocial', brand, slug, ...merged, checkedAt: new Date().toISOString() }
  await sanity.createOrReplace(doc).catch(() => {})
  return doc
}

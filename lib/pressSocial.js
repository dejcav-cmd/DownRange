// Auto-posts each new Manufacturer Press Release to Bluesky, X, Facebook, Instagram (and Threads when configured),
// tagging the manufacturer's verified accounts. Business hours only (Mon-Fri 9:00-17:00 America/New_York).
// One release per run, oldest first. The "done" flag is set BEFORE posting so a crash never double-posts.
import { getSanity } from './pressPipeline'
import { getSocials } from './manufacturerSocials'
import { callAIText } from './aiClient'
import { postCustom } from '../agent/social/socialAgent.js'

const SITE = 'https://www.downrangeco.com'
const BANNED = /\b(comprehensive|robust|leverage[sd]?|seamless(ly)?|empower(s|ed)?|game[- ]changer)\b/gi

export function easternNow(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(d).map(x => [x.type, x.value]))
  return { weekday: p.weekday, hour: parseInt(p.hour, 10) % 24 }
}
export function inBusinessHours(d = new Date()) {
  const { weekday, hour } = easternNow(d)
  return !['Sat', 'Sun'].includes(weekday) && hour >= 9 && hour < 17
}

const clean = s => (s || '').replace(BANNED, '').replace(/\s+/g, ' ').replace(/[—–]/g, ',').trim()
const cut = (s, n) => {
  if (s.length <= n) return s
  const head = s.slice(0, n)
  const sent = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '))
  if (sent > n * 0.45) return head.slice(0, sent + 1)
  return head.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…'
}

async function writeHook(rel, bodyText) {
  const fallback = clean(rel.title)
  try {
    const raw = await callAIText({
      prompt: `You are the social editor for DownRange Co, a Second Amendment news site read by gun owners who carry daily and want facts, not hype.
Write the opening of a social post announcing this manufacturer release. 1-2 short sentences, 170 characters max, always ending on a complete sentence, plain text.
RULES: use ONLY facts in the text below. No invented specs, prices, dates or availability. Attribute claims to the manufacturer ("per ${rel.brand}"). No hashtags, no @mentions, no links, no emojis, no dashes, no hype words (comprehensive, robust, leverage, seamlessly, empower, game-changer). Lead with what is new and why a shooter cares.
BRAND: ${rel.brand}
TITLE: ${rel.title}
SUMMARY: ${rel.summary || ''}
ARTICLE: ${bodyText}
Return ONLY the post text.`,
      useCase: 'social', maxTokens: 200,
    })
    const t = clean(String(raw).replace(/^["'`]|["'`]$/g, '').replace(/#\S+/g, '').replace(/@\S+/g, ''))
    return t.length > 30 ? cut(t, 200) : fallback
  } catch { return fallback }
}

function build(rel, hook, s) {
  const url = `${SITE}/news/manufacturer-press-releases/${rel.slug}`
  const link = p => `${url}?utm_source=${p}&utm_medium=social&utm_campaign=press-release`
  const tag = brand => brand.replace(/[^A-Za-z0-9]/g, '')
  const tags = `#${tag(rel.brand)} #2A #Firearms`
  const out = {}
  const x = s.twitter ? ` @${s.twitter}` : ''
  out.twitter = `${cut(hook, 190 - x.length)}${x}\n\n${link('x')}\n${tags}`
  out.bluesky = `${cut(hook, 190)}\n\n${link('bluesky')}${s.bluesky ? `\n@${s.bluesky}` : ''}`
  out.facebook = `${hook}\n\nFrom ${rel.brand}${s.facebook ? ` (facebook.com/${s.facebook})` : ''}. Full breakdown on DownRange:\n${link('facebook')}\n\n${tags}`
  out.instagram = `${hook}\n\n${s.instagram ? `Via @${s.instagram}\n` : ''}Full story: link in bio / downrangeco.com\n\n${tags} #Guns #SecondAmendment #GunNews`
  out.threads = `${cut(hook, 330)}${s.instagram || s.threads ? ` @${s.threads || s.instagram}` : ''}\n\n${link('threads')}`
  return out
}

export async function runPressSocial({ dryRun = false, slug = null, force = false } = {}) {
  const gate = inBusinessHours()
  if (!gate && !dryRun) return { ok: true, skipped: 'outside business hours (Mon-Fri 9-17 ET)', eastern: easternNow() }
  const sanity = getSanity()
  const filter = slug
    ? `slug.current==$slug`
    : `approved==true && defined(heroImage.asset) && publishedAt > $since && _createdAt > $created && !defined(socialPressDoneAt) && socialSkip!=true`
  const rel = await sanity.fetch(
    `*[_type=="pressRelease" && !(_id in path("drafts.**")) && ${filter}] | order(publishedAt asc)[0]{
      _id, title, brand, summary, "slug": slug.current, "body": pt::text(body), "img": heroImage.asset->url }`,
    { slug, since: new Date(Date.now() - 14 * 864e5).toISOString(), created: new Date(Date.now() - 4 * 864e5).toISOString() })
  if (!rel) return { ok: true, posted: 0, message: 'nothing pending' }
  if (!rel.img) return { ok: false, error: 'no real hero image', slug: rel.slug }
  if (slug && !force && !dryRun && await sanity.fetch(`*[_id==$i][0].socialPressDoneAt`, { i: rel._id })) return { ok: true, skipped: 'already posted', slug }

  const socials = await getSocials(sanity, rel.brand)
  const hook = await writeHook(rel, (rel.body || '').slice(0, 1200))
  const posts = build(rel, hook, socials)
  if (dryRun) return { ok: true, dryRun: true, slug: rel.slug, brand: rel.brand, socials, posts, eastern: easternNow(), inBusinessHours: gate }

  await sanity.patch(rel._id).set({ socialPressDoneAt: new Date().toISOString() }).commit()
  const hasThreads = !!(process.env.THREADS_ACCESS_TOKEN && process.env.THREADS_USER_ID)
  const platforms = ['bluesky', 'twitter', 'facebook', 'instagram', ...(hasThreads ? ['threads'] : [])]
  const base = rel.img + '?fm=jpg&q=85'
  const results = []
  for (const p of platforms) {
    const img = p === 'instagram' ? `${base}&w=1080&h=1080&fit=crop` : `${base}&w=1600`
    let r
    try { r = await postCustom(p, posts[p], img, { title: rel.title }) } catch (e) { r = { ok: false, error: e.message } }
    results.push({ platform: p, ok: !!r.ok, url: r.postUrl, error: r.error })
    await sanity.create({ _type: 'socialPost', platform: p, status: r.ok ? 'posted' : 'failed', articleSlug: rel.slug, content: posts[p], postUrl: r.postUrl || null, error: r.ok ? null : (r.error || null), postedAt: new Date().toISOString(), source: 'press-social' }).catch(() => {})
  }
  await sanity.patch(rel._id).set({ socialPressResults: results.map(r => `${r.platform}:${r.ok ? 'ok' : 'fail'}`).join(' ') }).commit().catch(() => {})
  return { ok: true, posted: results.filter(r => r.ok).length, slug: rel.slug, brand: rel.brand, results }
}

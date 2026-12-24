/**
 * DownRange Social Media Agent v2
 * - Pulls from BOTH newsArticle and blogPost
 * - Images required on all posts (category fallback if no imageUrl)
 * - Per-platform scheduling via Sanity socialConfig
 * - Platform-optimized copy (tone + length per platform)
 */
import { createClient } from '@sanity/client'
import { callAIText }   from '../../lib/aiClient.js'
import { searchForImage } from '../utils.js'
import { sendCronAlert } from '../../lib/cronAlert.js'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: 'production', apiVersion: '2024-01-01',
  useCdn: false, token: process.env.SANITY_API_TOKEN,
})

// ── Image resolution ──────────────────────────────────────────────────────
// Previously fell back to local files (/img/photos/law.jpg, rifle.jpg,
// news.jpg, etc.) whenever article.imageUrl was empty. Those files turned
// out to be auto-generated vector/wireframe placeholder graphics, not real
// photos -- law.jpg is a flat scales-of-justice/gavel icon illustration,
// rifle.jpg is a flat firearm silhouette diagram, news.jpg is a site UI
// mockup screenshot. Posting any of these to Instagram/Facebook as "the
// article image" is exactly the wrong-image-worse-than-no-image failure
// mode. Now: use the real article image if present, otherwise do a live
// Pexels/Pixabay search (same function news ingestion uses) for an actual
// photo, otherwise return null and let dispatch()/postInstagram's existing
// "no image" handling skip the post rather than ever using a fake fallback.
async function getImage(article) {
  if (article.imageUrl) return article.imageUrl
  try {
    return await searchForImage(article.title, article.category || 'default')
  } catch {
    return null
  }
}

// ── Platform copy config ──────────────────────────────────────────────────────
// ── COPY WRITING ENGINE ──────────────────────────────────────────────────────
//
// Twitter: 280 chars total. URLs count as 23 chars (t.co). So we have
//   280 - 23 (url) = 257 chars for text + hashtags.
//   Hashtags ~55 chars → ~200 chars for actual copy body.
//   That's enough for 2-3 meaty sentences if written tightly.
//
// Platform character budgets (body text only, URL/hashtags appended separately):
// Character limits per platform (body copy only — footer appended separately)
// Footer format: "\n\nFull article: <url>" + optional hashtags
// URL on downrangeco.com averages ~55 chars. "Full article: " = 14 chars.
// Twitter: 280 total. t.co wraps URLs to 23 chars. "Full article: " + t.co = 37.
//   280 - 37 (footer URL) - 2 (newlines) - 55 (hashtags) - 5 (safety) = 181
// Bluesky: 300 graphemes total. URL counts as full length (no shortening).
//   300 - 14 ("Full article: ") - 55 (url) - 2 (newlines) - 9 (safety) = 220
// Threads: 500 chars. 
//   500 - 14 - 55 - 2 - 55 (hashtags) - 4 (safety) = 370
// Facebook: No hard limit — keep focused.
//   800 soft target - 14 - 55 - 2 = 729 max, cap at 600 for quality
// Reddit: title only, no footer needed in body budget.
const CHAR_BUDGETS = {
  twitter:  175,  // 280 total - 37 (Full article: + t.co) - 2 (\n) - 55 (tags) - 11 (safety)
  bluesky:  215,  // 300 grapheme limit - 14 - 55 - 2 - 14 (safety)
  threads:  360,  // 500 limit - 14 - 55 - 2 - 55 (tags) - 14 (safety)
  facebook: 580,  // soft cap for quality, well under any limit
  instagram: 400, // captions can run to 2200, but keep it tight and scannable
  reddit:   250,  // post title only
}

const HASHTAG_POOLS = {
  law:       ['#2A', '#GunRights', '#SecondAmendment', '#ConstitutionalCarry', '#GunLaw', '#2ANews', '#RightToBear', '#GunPolicy'],
  news:      ['#2A', '#Firearms', '#GunNews', '#GunOwners', '#BreakingNews', '#2ACommunity', '#SecondAmendment'],
  review:    ['#GunReview', '#EDC', '#Firearms', '#GearReview', '#2A', '#RangeDay', '#GunTest', '#WeaponsReview'],
  industry:  ['#GunIndustry', '#2A', '#Firearms', '#SHOT', '#GunMaker', '#2AIndustry'],
  breaking:  ['#Breaking', '#2A', '#GunNews', '#Firearms', '#BreakingNews2A'],
  training:  ['#CCW', '#SelfDefense', '#Firearms', '#GunTraining', '#EDC', '#ConcealedCarry', '#TacticalTraining'],
  hunting:   ['#Hunting', '#2A', '#Outdoors', '#HuntingLife', '#HuntingSeason', '#Sportsman'],
  pistol:    ['#Pistol', '#Handgun', '#EDC', '#GunReview', '#2A', '#ConcealedCarry', '#CCW'],
  rifle:     ['#Rifle', '#AR15', '#GunReview', '#2A', '#RifleReview', '#PrecisionRifle'],
  shotgun:   ['#Shotgun', '#GunReview', '#2A', '#ShotgunLife', '#Scattergun'],
  optic:     ['#Optics', '#GunReview', '#2A', '#RedDot', '#Scope', '#PrecisionShooting'],
  suppressor:['#Suppressor', '#Silencer', '#NFA', '#2A', '#SuppressedLife', '#SilencerShop'],
  accessory: ['#GunAccessories', '#2A', '#EDC', '#GearReview', '#Firearms'],
  ammo:      ['#Ammo', '#Reloading', '#2A', '#Ammunition', '#GunReview'],
  default:   ['#2A', '#Firearms', '#GunOwners', '#SecondAmendment', '#2ACommunity'],
}

// Core tags included on every post for brand consistency; remaining slots
// filled from the category pool at random so posts aren't identical every time.
const CORE_TAGS = ['#2A', '#SecondAmendment', '#DownRange']

function pickHashtags(category, platform) {
  const pool = HASHTAG_POOLS[(category || '').toLowerCase()] || HASHTAG_POOLS.default
  // Instagram: 20 tags in first comment (caption is clean). All others: 4.
  const targetCount = platform === 'instagram' ? 20 : 4
  const core = CORE_TAGS.filter(t => pool.includes(t) || true) // always include core tags
  const rest = pool.filter(t => !core.includes(t))
  // Fisher-Yates shuffle the remaining pool for variety
  const shuffled = [...rest]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const picked = [...new Set([...core, ...shuffled])].slice(0, targetCount)
  return picked.join(' ')
}


// ── Length + SEO helpers (2026-12-04) ─────────────────────────────────────────
// X counts every URL as 23 characters (t.co) and every emoji as 2. The old code
// counted the full tracking URL (~110+ chars), which squeezed the summary down
// to ~50 characters before a hard cut. These helpers measure the way X does,
// and trim at a sentence/word boundary instead of chopping mid-word.
function graphemes(str) {
  try { return [...new Intl.Segmenter().segment(str)].map(x => x.segment) } catch { return [...str] }
}
function gLen(str) { return graphemes(str).length }
function xWeight(str) {
  let w = 0
  const rest = String(str).replace(/https?:\/\/[^\s]+/g, () => { w += 23; return '' })
  for (const g of graphemes(rest)) {
    w += /\p{Extended_Pictographic}/u.test(g) || /[ᄀ-ᇿ⺀-퟿豈-﫿︰-﹏]/.test(g) ? 2 : 1
  }
  return w
}
function smartTrim(text, limit, weigh = gLen) {
  const t = String(text).trim()
  if (weigh(t) <= limit) return t
  let out = ''
  for (const g of graphemes(t)) { if (weigh(out + g) > limit - 1) break; out += g }
  const sentence = out.match(/^[\s\S]*[.!?](?=\s|$)/)
  if (sentence && weigh(sentence[0]) >= limit * 0.6) return sentence[0].trim()
  out = out.replace(/\s+\S*$/, '').replace(/[,;:\-–—(\s]+$/, '')
  return out + '…'
}

const STATE_NAMES = ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming']

function toTag(str) {
  const t = String(str).replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1)).join('')
  return t.length >= 3 && t.length <= 22 && /^[A-Za-z]/.test(t) ? '#' + t : null
}

// Specific, searchable tags derived from the article itself (state, court, agency,
// topic, the article's own keywords) — these are what people actually search.
function topicalTags(article) {
  const text = `${article.title || ''} ${article.summary || article.excerpt || ''}`
  const out = []
  const st = STATE_NAMES.find(n => new RegExp(`\\b${n}\\b`, 'i').test(text))
  if (st) out.push('#' + st.replace(/\s+/g, ''))
  if (/supreme court|scotus/i.test(text)) out.push('#SCOTUS')
  if (/\bATF\b/.test(text)) out.push('#ATF')
  if (/concealed carry|\bccw\b|reciprocity|permit/i.test(text)) out.push('#ConcealedCarry')
  if (/\bnfa\b|suppressor|short[- ]?barrel/i.test(text)) out.push('#NFA')
  if (/ar-15|assault weapon|semi-?auto/i.test(text)) out.push('#AR15')
  if (/appeals court|circuit court|\bcircuit\b/i.test(text)) out.push('#AppealsCourt')
  for (const tg of (Array.isArray(article.tags) ? article.tags : []).slice(0, 4)) { const h = toTag(tg); if (h) out.push(h) }
  return [...new Set(out)]
}

// Priority: 2 topical SEO tags, then #2A #SecondAmendment, then brand, then the rest.
function buildTags(article, { maxCount = 5, maxChars = 80 } = {}) {
  const pool = HASHTAG_POOLS[(article.category || '').toLowerCase()] || HASHTAG_POOLS.default
  const top = topicalTags(article)
  const ordered = [...top.slice(0, 2), '#2A', '#SecondAmendment', '#DownRange', ...top.slice(2), ...pool]
  const picked = []
  for (const tag of [...new Set(ordered)]) {
    if (picked.length >= maxCount) break
    if ([...picked, tag].join(' ').length > maxChars) continue
    picked.push(tag)
  }
  return picked.join(' ')
}

// Per-platform writing instructions — what the AI must produce
const PLATFORM_PROMPTS = {
  twitter: `TWITTER POST RULES (STRICT):
- Copy budget: {{BUDGET}} characters (the URL and hashtags are already accounted for)
- USE THE WHOLE BUDGET: write between 90% and 100% of {{BUDGET}} characters. A short post wastes space readers could use.
- Give readers a real glimpse of the article: the specific development (who, what, where, which court/agency/number) AND why it matters, in 2-3 complete sentences
- Work the key search terms in naturally (state, court, law/rule name, firearm type) so the post ranks in X search
- Never end mid-sentence
- Structure: [Hook line] [Key fact/what happened] [Why it matters to gun owners]
- Lead with the most alarming or surprising fact — not the title
- Write like a gun owner who's angry, informed, or excited — not a press release
- Use 2-3 emojis woven into the text naturally (not just at the start)
- Be specific: name the state, the court, the ATF rule number, the gun model
- DO NOT include the URL or hashtags — added automatically
- DO NOT add "Full article:" — added automatically below the copy
- Example of GOOD copy: "🚨 New Jersey just authorized warrantless gun seizures — no crime needed, just a 'tip.' A federal court already blocked this. State police are defying the order. 🔫 This is where it starts."
- Example of BAD copy (too vague/short): "Big 2A news from NJ. Courts involved. Read more."
- BAD: ending with "Read more at DownRange" — the footer handles that`,

  bluesky: `BLUESKY POST RULES:
- Copy budget: {{BUDGET}} characters (link and hashtags are already accounted for)
- USE THE WHOLE BUDGET: write between 90% and 100% of {{BUDGET}} characters, in complete sentences, never ending mid-sentence
- Give a real glimpse of the article: the specific development and why it matters
- Work key search terms in naturally (state, court, law name)
- DO NOT include hashtags — a few SEO hashtags are added automatically
- Write like a knowledgeable gun owner talking to another gun owner
- Lead with the specific development — state, ruling, number, company name
- Include the key implication: what does this mean for carry rights / gun owners?
- Use 1-2 emojis max, placed naturally
- DO NOT include the URL — added automatically`,

  threads: `THREADS POST RULES:
- Copy budget: {{BUDGET}} characters (not counting URL/hashtags). Use at least 90% of it, in complete sentences
- Conversational tone — like you're telling a friend the news
- 3-4 sentences: hook → what happened → context → question or reaction
- End with a question or hot take to drive replies
- Use 2-3 emojis naturally through the text
- DO NOT include the URL or hashtags — added automatically`,

  facebook: `FACEBOOK POST RULES:
- Copy budget: {{BUDGET}} characters (not counting URL/hashtags). Use at least 90% of it, in complete sentences
- Work key search terms in naturally (state, court, law name, firearm type)
- More informative than other platforms — Facebook users want context
- 3-5 sentences: lead with the news, explain the background, state the 2A impact
- End with a question to drive comments ("What do you think?" / "Will you be affected?")
- Use 2-3 emojis naturally
- DO NOT include the URL or hashtags — added automatically`,

  instagram: `INSTAGRAM CAPTION RULES:
- Copy budget: {{BUDGET}} characters for the main caption (not counting hashtags). Use at least 90% of it
- Work key search terms in naturally (state, court, law name, firearm type)
- The first ~125 characters are what shows before "more" gets tapped — put the hook there
- Punchy, visual, scannable — short paragraphs/line breaks, not a wall of text
- Lead with the most striking fact, then 2-3 sentences of context and 2A impact
- Use 3-4 emojis naturally throughout
- DO NOT write your own "link in bio" or call-to-action line — that's added automatically below your caption
- DO NOT include the URL or hashtags — added automatically`,

  reddit: `REDDIT POST TITLE RULES:
- This is the LINK POST TITLE — 300 characters MAX
- Reddit titles must be factual and specific — no clickbait, no hype words
- Include: location/jurisdiction, what happened, and the relevant right/law
- Example: "New Jersey: State Police Defying Federal Court Order Blocking Warrantless Gun Seizures Under Red Flag Law"
- NO emojis in Reddit titles
- DO NOT include the URL`,
}

async function generateCopy(article, platform, contentType) {
  // Ensure we have a real slug string — never use _id as URL
  const slugStr = (typeof article.slug === 'string' && article.slug && !article.slug.startsWith('news-') && !article.slug.startsWith('blog-'))
    ? article.slug
    : null
  if (!slugStr) throw new Error(`Article "${article.title?.slice(0,50)}" has no valid slug — skipping to avoid broken URL`)
  const urlPath = contentType === 'blog' ? 'blog' : contentType === 'release' ? 'releases' : contentType === 'review' ? 'reviews' : 'news'
  // UTM params so traffic from each platform is actually measurable in analytics
  // Campaign encodes content type + category for granular analytics segmentation
  const cat = (article.category || 'general').toLowerCase().replace(/[^a-z0-9]/g, '_')
  const utm = `utm_source=${platform}&utm_medium=social&utm_campaign=${contentType}_${cat}`
  const url    = `https://downrangeco.com/${urlPath}/${slugStr}?${utm}`
  // Instagram: hashtags go in first comment (not caption) — caption stays clean
  // All other platforms with tag support: hashtags appended to post body
  const TAG_CFG = { twitter: { maxCount: 5, maxChars: 75 }, bluesky: { maxCount: 3, maxChars: 48 }, threads: { maxCount: 4, maxChars: 70 }, facebook: { maxCount: 6, maxChars: 110 } }
  const tags   = TAG_CFG[platform] ? '\n' + buildTags(article, TAG_CFG[platform]) : ''

  // Build a rich article brief for the AI — the more context, the better the copy
  const summary = article.summary || article.excerpt || ''
  // Normalize tags array: Sanity stores as array of strings
  const articleTags = Array.isArray(article.tags) ? article.tags : []
  const brief = [
    `TITLE: ${article.title}`,
    summary ? `SUMMARY: ${summary.slice(0, 400)}` : '',
    article.bodyText ? `ARTICLE TEXT (use the concrete facts from this):\n${String(article.bodyText).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 3500)}` : '',
    `CATEGORY: ${article.category || 'news'}`,
    articleTags.length ? `KEYWORDS: ${articleTags.slice(0, 8).join(', ')}` : '',
    `TYPE: ${contentType === 'blog' ? 'DownRange Analysis / Blog' : contentType === 'release' ? 'New Firearm Release' : contentType === 'review' ? 'DownRange Gun Review' : 'Breaking News from DownRange'}`,
    article.score ? `REVIEW SCORE: ${article.score}/10` : '',
    article.source ? `SOURCE: ${article.source} (original reporting — DownRange portal link added in footer)` : '',
    article.urgencyScore >= 8 ? `URGENCY: HIGH (${article.urgencyScore}/10) — treat as breaking` : '',
  ].filter(Boolean).join('\n')

  const sourceLabel = article.source && !['DownRange','downrangeco.com'].includes(article.source)
    ? ` (via ${article.source})`
    : ''
  // Instagram doesn't render URLs as clickable links in captions — showing
  // a dead-looking raw link just reads as broken. Reverted back to pointing
  // readers to the bio link instead (2026-08-28, DJ request after testing).
  // Instagram hashtags are posted as a first comment (see postInstagram) —
  // the caption stays clean so the hook shows fully before "more" is tapped.
  // Bluesky counts the full URL against its 300 limit, so show a short link label and
  // attach the real (tracked) URL as a link facet in postBluesky. X wraps any URL to 23.
  const bskyDisplay = `downrangeco.com/${urlPath}/${slugStr.slice(0, 22)}\u2026`
  if (platform === 'bluesky') article.__bskyLink = { display: bskyDisplay, uri: url }
  const suffix = platform === 'instagram'
    ? `\n\n📖 Full story — link in bio${sourceLabel}`
    : platform === 'twitter'
      ? `\n\n🔗 ${url}${tags}`
      : platform === 'bluesky'
        ? `\n\n🔗 ${bskyDisplay}${tags}`
        : `\n\nFull article: ${url}${sourceLabel}${tags}`

  // Body budget = what is left after the footer, measured the way each platform counts.
  const weigh = platform === 'twitter' ? xWeight : gLen
  const bodyBudget = platform === 'twitter'  ? 279 - xWeight(suffix)
                   : platform === 'bluesky'  ? 298 - gLen(suffix)
                   : platform === 'threads'  ? 490 - gLen(suffix)
                   : platform === 'facebook' ? 700
                   : platform === 'instagram' ? 900
                   : (CHAR_BUDGETS[platform] || 200)

  const instructions = (PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS.twitter).replace(/\{\{BUDGET\}\}/g, String(bodyBudget))
  const floor = Math.floor(bodyBudget * 0.9)

  // Editor-written copy (blogPost.socialCopy.<platform>) wins over AI generation
  const customCopy = (article.socialCopy && typeof article.socialCopy[platform] === 'string') ? article.socialCopy[platform].trim() : ''
  const aiCall = () => callAIText({
    prompt: `You are the social media editor for DownRange Co — an independent Second Amendment intelligence portal run by the DownRange Co. team, daily carriers in Washington State. DownRange readers are gun owners who follow 2A case law, carry daily, and want real information — not fluff.

ARTICLE TO PROMOTE:
${brief}

${instructions}

${article.hot ? 'STRICT FACTS: this is a news story reported by another outlet. Use ONLY facts, numbers and names that appear in the ARTICLE TEXT above. Do not add details, figures, motives or consequences that are not there. Use neutral verbs that match the text (do not upgrade "requires" to "forces"). Never say "breaking" unless the text does.\n' : ''}CHARACTER BUDGET: write ${floor}-${bodyBudget} characters (emoji count as 2). Fill it with substance: the concrete facts from the article, then why it matters. Finish on a complete sentence.
Write the post body now. Return ONLY the post text. No quotes, no preamble, no "Here's a post:".`,
    useCase: 'social',
    maxTokens: platform === 'facebook' || platform === 'instagram' ? 500 : 300,
  })
  // Never publish model meta-talk: a reply that talks about its own inputs or limits is not a post.
  const META = /\b(i don'?t have|i do not have|i can'?t|i cannot|i'?m unable|i am unable|my context|in my context|without the (specific|full)|you can verify|before posting|here'?s what i|here is what i|as an ai|the article'?s body|not provided|i would be guessing|i'?d be guessing|let me know)\b/i
  const srcFacts = (String(article.title || '') + ' ' + String(article.summary || article.excerpt || '') + ' ' + String(article.bodyText || '').replace(/<[^>]+>/g, ' ')).toLowerCase()
  const numsOk = (t) => !article.hot || (String(t).match(/\d[\d,.]*\d|\d/g) || []).every(n => srcFacts.includes(n.toLowerCase()))
  const okCopy = (t) => typeof t === 'string' && t.trim().length >= 60 && !META.test(t) && !/^(here|sure|certainly|i )/i.test(t.trim()) && numsOk(t)
  let raw = customCopy
  if (!raw) {
    for (let i = 0; i < 2 && !raw; i++) {
      const t = await aiCall().catch(() => '')
      if (okCopy(t)) raw = t
    }
    // Deterministic fallback from real article text; never an AI apology.
    if (!raw) {
      const base = String(article.summary || article.excerpt || '').replace(/\s+/g, ' ').trim()
      if (base.length < 60) throw new Error('No valid post copy for "' + (article.title || '').slice(0, 50) + '" - skipped rather than post bad text')
      raw = article.title + '. ' + base
    }
  }

  let body = raw
    .replace(/^["'`]|["'`]$/g, '')
    .replace(/^(Here'?s?( a| the)?( draft| post| copy)?:?\s*)/i, '')
    .trim()

  // Safety net: strip any hashtag line(s) the model wrote on its own despite
  // instructions not to — hashtags are appended once, automatically, below.
  // Prevents duplicate hashtag blocks, which look sloppy on platforms like
  // Instagram where a bad post can't be cleanly deleted after the fact.
  if (tags) {
    body = body
      .split('\n')
      .filter(line => !/^\s*(#\w+\s*)+$/.test(line))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }

  // Trim only if the model overshot — at a sentence/word boundary, never mid-word.
  body = smartTrim(body, bodyBudget, weigh)

  return `${body}${suffix}`
}

// ── BLUESKY ───────────────────────────────────────────────────────────────────
async function uploadImageBluesky(imageUrl, accessJwt) {
  try {
    const imgRes = await fetch(imageUrl, { headers: { 'User-Agent': 'DownRange/1.0' } })
    if (!imgRes.ok) return null
    const imgBuffer = await imgRes.arrayBuffer()
    if (imgBuffer.byteLength > 976 * 1024) return null
    const contentType = imgRes.headers.get('content-type') || 'image/jpeg'
    const blobRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.uploadBlob', {
      signal: AbortSignal.timeout(15000),
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessJwt}`, 'Content-Type': contentType },
      body: imgBuffer,
    })
    const blob = await blobRes.json()
    return blob?.blob || null
  } catch { return null }
}

async function postBluesky(content, imageUrl, article) {
  let handle = (process.env.BLUESKY_HANDLE || '').trim()
    .replace(/[\u0000-\u001F\u007F-\u00A0\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/^https?:\/\/(www\.)?(bsky\.app\/profile\/)?/i, '')
    .replace(/^@+/, '').replace(/\/$/, '').replace(/\s+/g, '').toLowerCase()
  const pass = (process.env.BLUESKY_APP_PASSWORD || '').trim()
  if (!handle || !pass) return { ok: false, error: 'Missing BLUESKY_HANDLE or BLUESKY_APP_PASSWORD in Vercel.' }
  if (!handle.startsWith('did:') && !handle.includes('.')) handle += '.bsky.social'

  const authRes = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
    signal: AbortSignal.timeout(15000),
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: handle, password: pass }),
  })
  const auth = await authRes.json()
  if (!auth.accessJwt) return { ok: false, error: `Bluesky auth failed: ${auth.message}` }

  // Image embed — use article title as alt text for accessibility + SEO
  let embed
  if (imageUrl) {
    const blob = await uploadImageBluesky(imageUrl, auth.accessJwt)
    if (blob) {
      const altText = ((article?.title || 'DownRange — 2A News').slice(0, 300))
      embed = { $type: 'app.bsky.embed.images', images: [{ image: blob, alt: altText }] }
    }
  }

  // URL facets (link detection) — processed before safe-content truncation
  const urlRegex = /https?:\/\/[^\s]+/g
  const facets = [], encoder = new TextEncoder()
  let match
  while ((match = urlRegex.exec(content)) !== null) {
    const start = encoder.encode(content.slice(0, match.index)).length
    const end   = encoder.encode(content.slice(0, match.index + match[0].length)).length
    facets.push({ index: { byteStart: start, byteEnd: end }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: match[0] }] })
  }

  // HARD LIMIT: Enforce 300 grapheme max on the FINAL string sent to Bluesky — no exceptions.
  let safeContent = content
  try {
    const segs = [...new Intl.Segmenter().segment(content)]
    if (segs.length > 298) safeContent = segs.slice(0, 297).map(s => s.segment).join('') + '…'
  } catch { if (safeContent.length > 298) safeContent = safeContent.slice(0, 297) + '…' }

  // Recompute facets on the safe content (positions may have shifted after truncation)
  // Includes both URL link facets and hashtag tag facets for Bluesky discovery
  const safeFacets = []
  const enc2 = new TextEncoder()

  // URL link facets
  const urlRegex2 = /https?:\/\/[^\s]+/g
  let m2
  while ((m2 = urlRegex2.exec(safeContent)) !== null) {
    const start = enc2.encode(safeContent.slice(0, m2.index)).length
    const end   = enc2.encode(safeContent.slice(0, m2.index + m2[0].length)).length
    safeFacets.push({ index: { byteStart: start, byteEnd: end }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: m2[0] }] })
  }

  // Short display link -> real tracked URL (set by generateCopy)
  const bl = article?.__bskyLink
  if (bl && safeContent.includes(bl.display)) {
    const i = safeContent.indexOf(bl.display)
    const st = enc2.encode(safeContent.slice(0, i)).length
    safeFacets.push({ index: { byteStart: st, byteEnd: st + enc2.encode(bl.display).length }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: bl.uri }] })
  }

  // Hashtag tag facets — enables Bluesky hashtag search/discovery
  // AT Protocol: facet#tag value must NOT include the leading '#'
  const tagRegex2 = /#([a-zA-Z][a-zA-Z0-9_]*)/g
  let t2
  while ((t2 = tagRegex2.exec(safeContent)) !== null) {
    const start = enc2.encode(safeContent.slice(0, t2.index)).length
    const end   = enc2.encode(safeContent.slice(0, t2.index + t2[0].length)).length
    safeFacets.push({ index: { byteStart: start, byteEnd: end }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: t2[1] }] })
  }

  const postRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
    signal: AbortSignal.timeout(15000),
    method: 'POST',
    headers: { 'Authorization': `Bearer ${auth.accessJwt}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ repo: auth.did, collection: 'app.bsky.feed.post', record: {
      $type: 'app.bsky.feed.post', text: safeContent, createdAt: new Date().toISOString(),
      ...(safeFacets.length ? { facets: safeFacets } : {}), ...(embed ? { embed } : {}),
    }}),
  })
  const post = await postRes.json()
  if (!post.uri) return { ok: false, error: `Bluesky post failed: ${post.message}` }
  const rkey = post.uri.split('/').pop()
  return { ok: true, postId: post.uri, postUrl: `https://bsky.app/profile/${auth.did}/post/${rkey}`, hasImage: !!embed }
}

// ── THREADS ───────────────────────────────────────────────────────────────────
async function postThreads(content, imageUrl) {
  const token  = process.env.THREADS_ACCESS_TOKEN
  const userId = process.env.THREADS_USER_ID
  if (!token || !userId) return { ok: false, error: 'Missing THREADS_ACCESS_TOKEN or THREADS_USER_ID.' }

  const body = { media_type: imageUrl ? 'IMAGE' : 'TEXT', access_token: token }
  if (imageUrl) { body.image_url = imageUrl; body.text = content }
  else body.text = content

  const container = await fetch(`https://graph.threads.net/v1.0/${userId}/threads`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(r => r.json())
  if (!container.id) return { ok: false, error: container?.error?.message || 'Threads container failed' }

  await new Promise(r => setTimeout(r, 2000))
  const published = await fetch(`https://graph.threads.net/v1.0/${userId}/threads_publish`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: container.id, access_token: token }),
  }).then(r => r.json())
  if (!published.id) return { ok: false, error: published?.error?.message || 'Threads publish failed' }
  const handle = process.env.THREADS_HANDLE || 'downrangeco'
  return { ok: true, postId: published.id, postUrl: `https://www.threads.net/@${handle}/post/${published.id}`, hasImage: !!imageUrl }
}

// ── FACEBOOK ──────────────────────────────────────────────────────────────────
async function postFacebook(content, imageUrl) {
  const token  = process.env.FACEBOOK_PAGE_ACCESS_TOKEN
  const pageId = process.env.FACEBOOK_PAGE_ID
  if (!token || !pageId) return { ok: false, error: 'Missing FACEBOOK_PAGE_ACCESS_TOKEN or FACEBOOK_PAGE_ID.' }

  // With image: use /photos endpoint for richer post
  if (imageUrl) {
    const res = await fetch(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ url: imageUrl, caption: content, access_token: token }),
    }).then(r => r.json())
    if (!res.id) return { ok: false, error: res?.error?.message || 'Facebook photo post failed' }
    return { ok: true, postId: res.id, postUrl: `https://www.facebook.com/photo?fbid=${res.id}`, hasImage: true }
  }

  const res = await fetch(`https://graph.facebook.com/v20.0/${pageId}/feed`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ message: content, access_token: token }),
  }).then(r => r.json())
  if (!res.id) return { ok: false, error: res?.error?.message || 'Facebook post failed' }
  const [pid, eid] = res.id.split('_')
  return { ok: true, postId: res.id, postUrl: `https://www.facebook.com/permalink.php?story_fbid=${eid}&id=${pid}`, hasImage: false }
}

// ── INSTAGRAM ─────────────────────────────────────────────────────────────────
// Graph API content publishing is a two-step flow: create a media container,
// then publish it. Instagram requires an image (no text-only posts), and
// container creation is asynchronous — we poll status_code before publishing
// to avoid publishing a container that isn't ready yet (documented Meta behavior).
async function postInstagram(content, imageUrl, category, hashtags) {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN || process.env.FACEBOOK_PAGE_ACCESS_TOKEN
  const igUserId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID
  if (!token || !igUserId) return { ok: false, error: 'Missing INSTAGRAM_ACCESS_TOKEN/FACEBOOK_PAGE_ACCESS_TOKEN or INSTAGRAM_BUSINESS_ACCOUNT_ID.' }
  if (!imageUrl) return { ok: false, error: 'Instagram requires an image — no image available for this article.' }

  // Instagram only accepts images between 4:5 (0.8) and 1.91:1. Wide banner/
  // header-style article images fail with a generic "aspect ratio is not
  // supported" error. Sanity's CDN embeds pixel dimensions in the asset
  // filename itself (…-{width}x{height}.{ext}), so we can check this without
  // an extra fetch for CDN-hosted images. Previously, when the ratio was
  // confirmed bad OR couldn't be confirmed at all (any external URL — e.g.
  // live Pexels/Pixabay results, which don't follow Sanity's naming
  // convention), this substituted a local "category fallback" image. Those
  // files turned out to be vector/wireframe placeholder graphics, not real
  // photos — that's the direct cause of vector images appearing on
  // Instagram. Skip the post instead: a skipped post is retried next run
  // once a usable image exists; a fake image posted is permanent.
  const dims = imageUrl.match(/-(\d+)x(\d+)\.\w+(?:\?.*)?$/)
  let crop = ''
  if (dims) {
    const ratio = parseInt(dims[1], 10) / parseInt(dims[2], 10)
    if (ratio < 0.8 || ratio > 1.91) {
      // Sanity CDN can crop on the fly: centre-crop to the nearest allowed ratio instead of skipping the post
      crop = ratio > 1.91 ? '&w=1080&h=565&fit=crop' : '&w=1080&h=1350&fit=crop'
      if (!/cdn\.sanity\.io\/images\//.test(imageUrl)) return { ok: false, error: `Image aspect ratio ${ratio.toFixed(2)} outside Instagram's 0.8-1.91 range.` }
    }
  }
  // Sanity CDN: ask for a normalized 1080px JPEG (Instagram stalls on some originals)
  const safeImageUrl = /cdn\.sanity\.io\/images\//.test(imageUrl) && !imageUrl.includes('?')
    ? (crop ? `${imageUrl}?fm=jpg&q=85${crop}` : `${imageUrl}?w=1080&fm=jpg&q=85`) : imageUrl

  const createRes = await fetch(`https://graph.facebook.com/v20.0/${igUserId}/media`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ image_url: safeImageUrl, caption: content, access_token: token }),
  }).then(r => r.json())
  if (!createRes.id) return { ok: false, error: createRes?.error?.message || 'Instagram media container creation failed' }
  const containerId = createRes.id

  // Poll for container readiness — usually near-instant for images, but Meta
  // recommends checking status_code before publish rather than assuming FINISHED
  let ready = false
  let lastStatus = null
  for (let i = 0; i < 100; i++) {
    const statusRes = await fetch(
      `https://graph.facebook.com/v20.0/${containerId}?fields=status,status_code&access_token=${token}`
    ).then(r => r.json())
    lastStatus = statusRes
    if (statusRes.status_code === 'FINISHED') { ready = true; break }
    if (statusRes.status_code === 'ERROR') {
      return { ok: false, error: `Instagram container processing failed (ERROR): ${statusRes.status || ''}` }
    }
    await new Promise(r => setTimeout(r, 2000))
  }
  if (!ready) return { ok: false, error: `Instagram container did not finish processing in time (${lastStatus?.status_code || 'no status'}: ${lastStatus?.status || lastStatus?.error?.message || 'n/a'}) img=${safeImageUrl}` }

  const publishRes = await fetch(`https://graph.facebook.com/v20.0/${igUserId}/media_publish`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ creation_id: containerId, access_token: token }),
  }).then(r => r.json())
  if (!publishRes.id) return { ok: false, error: publishRes?.error?.message || 'Instagram publish failed' }

  // media_publish returns a media ID, not the public permalink shortcode —
  // fetch the actual permalink so postUrl is real and clickable
  let permalink = null
  try {
    const permRes = await fetch(
      `https://graph.facebook.com/v20.0/${publishRes.id}?fields=permalink&access_token=${token}`
    ).then(r => r.json())
    permalink = permRes.permalink || null
  } catch {}

  // Post hashtags as a first comment — keeps caption clean (hook visible before
  // "more" tap) while still getting full hashtag discovery on Instagram.
  // 20 tags in comment vs 8 in caption = ~2.5× the hashtag surface area.
  if (hashtags) {
    try {
      await fetch(`https://graph.facebook.com/v20.0/${publishRes.id}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ message: hashtags, access_token: token }),
      })
    } catch { /* best-effort — don't fail the post if first comment fails */ }
  }

  return { ok: true, postId: publishRes.id, postUrl: permalink || `https://www.instagram.com/${igUserId}/`, hasImage: true }
}

// ── TWITTER via Zernio ────────────────────────────────────────────────────────
async function postViaZernio(content, imageUrl) {
  const apiKey    = (process.env.ZERNIO_API_KEY || '').trim()
  const accountId = (process.env.ZERNIO_TWITTER_ACCOUNT_ID || '').trim()
  if (!apiKey)     return { ok: false, error: 'Missing ZERNIO_API_KEY in Vercel.' }
  if (!accountId)  return { ok: false, error: 'Missing ZERNIO_TWITTER_ACCOUNT_ID in Vercel.' }
  // Zernio accountId must start with acc_ — NOT your Twitter handle (@username)
  // Get the real ID from: Admin → Social Media → Setup → "Look up my Account ID" button
  // Or call: GET https://zernio.com/api/v1/accounts  (Authorization: Bearer YOUR_API_KEY)
  // Strip invisible chars and @ if accidentally included
  const cleanId = accountId
    .replace(/[\u0000-\u001F\u007F-\u00A0\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .replace(/^@/, '').trim()
  if (!cleanId || cleanId.length < 8) {
    return { ok: false, error: `ZERNIO_TWITTER_ACCOUNT_ID "${accountId}" is invalid. Must be the Zernio account ID (e.g. 6a2109ef2b2567671ac1458c), not your @handle. Update ZERNIO_TWITTER_ACCOUNT_ID in Vercel.` }
  }

  const body = {
    content,
    publishNow: true,
    platforms: [{ platform: 'twitter', accountId: cleanId }],
    ...(imageUrl ? { mediaItems: [{ type: 'image', url: imageUrl }] } : {}),
  }
  const res  = await fetch('https://zernio.com/api/v1/posts', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw  = await res.text()
  let data = {}
  try { data = JSON.parse(raw) } catch {}

  // 2xx = success (Zernio returns 201 on publish)
  if (res.status >= 200 && res.status < 300) {
    const postId  = data._id || data.id || data.postId || data.post?._id || data.post?.id || null
    const postUrl = data.url || data.post?.url || data.posts?.[0]?.url || null
    return { ok: true, postId, postUrl, hasImage: !!imageUrl }
  }
  return { ok: false, error: `Zernio error (${res.status}): ${data.message || data.error || data.detail || raw.slice(0,300)}` }
}

// ── REDDIT ────────────────────────────────────────────────────────────────────
// Expanded subreddit map — each category gets up to 3 targets, top 2 are used.
// Order matters: most relevant / best-fit subreddit first.
const SUBREDDITS = {
  law:       ['2Aliberals', 'CCW', 'guns'],
  breaking:  ['guns', 'CCW', '2Aliberals'],
  news:      ['guns', 'CCW', 'Firearms'],
  review:    ['guns', 'GunAccessoriesForSale', 'EDC'],
  training:  ['CCW', 'guns', 'Firearms'],
  hunting:   ['hunting', 'guns', 'Fishing_Hunting'],
  industry:  ['guns', 'Firearms', 'CCW'],
  ammo:      ['guns', 'Firearms', 'CCW'],
  suppressor:['NFA', 'guns', 'Suppressors'],
  pistol:    ['guns', 'EDC', 'CCW'],
  rifle:     ['guns', 'ar15', 'Firearms'],
  shotgun:   ['guns', 'Firearms', 'CCW'],
  optic:     ['guns', 'longrange', 'Firearms'],
  default:   ['guns', 'Firearms'],
}

async function postReddit(content, imageUrl, category) {
  const clientId  = process.env.REDDIT_CLIENT_ID
  const clientSec = process.env.REDDIT_CLIENT_SECRET
  const username  = process.env.REDDIT_USERNAME
  const password  = process.env.REDDIT_PASSWORD
  if (!clientId || !clientSec || !username || !password)
    return { ok: false, error: 'Missing Reddit env vars. See Setup Guide in admin.' }

  const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: { 'Authorization': `Basic ${btoa(`${clientId}:${clientSec}`)}`, 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'DownRange/1.0 by u/DownRangeCo' },
    body: new URLSearchParams({ grant_type: 'password', username, password }),
  })
  const tokenData = await tokenRes.json()
  if (!tokenData.access_token) return { ok: false, error: `Reddit auth failed: ${tokenData.error}` }

  const urlMatch  = content.match(/https?:\/\/[^\s]+/)
  const url       = urlMatch?.[0] || null
  const title     = content.split('\n')[0].replace(/https?:\/\/[^\s]+/g, '').trim().slice(0, 299) || 'DownRange Intel'

  // Post to top 2 subreddits for the category — cross-posting 2× the reach
  // Brief delay between posts to avoid Reddit's duplicate-link spam filter
  const targets   = (SUBREDDITS[category] || SUBREDDITS.default).slice(0, 2)
  const postUrls  = []
  for (const subreddit of targets) {
    try {
      const submitRes = await fetch('https://oauth.reddit.com/api/submit', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${tokenData.access_token}`, 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'DownRange/1.0 by u/DownRangeCo' },
        body: new URLSearchParams({ sr: subreddit, kind: url ? 'link' : 'self', title, ...(url ? { url } : { text: content }), resubmit: 'true', nsfw: 'false' }),
      })
      const submitData = await submitRes.json()
      if (!submitData?.json?.errors?.length && submitData?.data?.url) {
        postUrls.push(submitData.data.url)
      }
      // Brief pause between subreddit submissions
      if (targets.length > 1) await new Promise(r => setTimeout(r, 1500))
    } catch { /* non-fatal: continue to next subreddit */ }
  }

  if (!postUrls.length) return { ok: false, error: 'Reddit: all subreddit submissions failed' }
  return { ok: true, postId: targets.join(','), postUrl: postUrls[0], postUrls, hasImage: false }
}

// ── Dispatcher ────────────────────────────────────────────────────────────────
// Post pre-written copy (used by /api/admin/social-custom for hand-written posts)
export async function postCustom(platform, content, imageUrl, article) {
  return dispatch(platform, content, imageUrl, 'GEAR', [], article)
}

async function dispatch(platform, content, imageUrl, category, hashtags, article) {
  switch (platform) {
    case 'bluesky':  return postBluesky(content, imageUrl, article)
    case 'threads':  return postThreads(content, imageUrl)
    case 'facebook': return postFacebook(content, imageUrl)
    case 'instagram': return postInstagram(content, imageUrl, category, hashtags)
    case 'twitter':  return postViaZernio(content, imageUrl)
    case 'reddit':   return postReddit(content, imageUrl, category)
    default:         return { ok: false, error: `${platform} not supported` }
  }
}

// ── Article + Blog fetcher ────────────────────────────────────────────────────
const HOT_MIN_URGENCY = 3
const HOT_PER_DAY = 3

async function fetchCandidates(minUrgency = 5, limit = 20) {
  const today = new Date(); today.setHours(0,0,0,0)
  // Hard freshness cutoff — nothing older than this is ever eligible for
  // social posting, regardless of urgency score. Fixes old backlog articles
  // (sitting unposted with a stale high urgencyScore) from outranking
  // today's actual news just because urgency used to be sorted before date.
  const FRESHNESS_DAYS = 5
  const cutoff = new Date(Date.now() - FRESHNESS_DAYS * 24 * 60 * 60 * 1000).toISOString()

  // Per-platform dedup: track platform+slug pairs already posted (ever, not just today)
  // This prevents reposting the same article to the same platform
  // We do allow re-posting to a DIFFERENT platform (e.g. Bluesky can post what X already did)
  const postedPairs = new Set(
    (await sanity.fetch(
      `*[_type == "socialPost" && status == "posted" && defined(articleSlug) && defined(platform)]{platform, articleSlug}`,
    ).catch(() => [])).map(p => `${p.platform}::${p.articleSlug}`)
  )

  // News articles — sorted by recency, NOT urgency. Urgency is still used
  // as a filter (minUrgency) and for "BREAKING" framing in the AI prompt,
  // but must not let an old high-urgency article outrank fresh news.
  const news = await sanity.fetch(
    `*[_type == "newsArticle" && daily == true && defined(slug.current) && defined(publishedAt) && publishedAt > $cutoff] | order(publishedAt desc)[0...${limit}]{
      _id, "type":"news", title, summary, excerpt, category, urgencyScore, publishedAt,
      "slug": slug.current, imageUrl, tags, "bodyText": body
    }`, { cutoff }
  ).catch(() => [])

  // Hot news briefs: fresh, urgent, real image. Only DownRange's own brief text is used as the source of facts.
  const hotCutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const hotRaw = await sanity.fetch(
    `*[_type == "newsArticle" && daily != true && approved == true && format == "brief" && category in ["breaking","law","news"] && defined(slug.current) && defined(publishedAt) && publishedAt > $hotCutoff && urgencyScore >= $minHot && (defined(heroImage.asset) || imageUrl match "*cdn.sanity.io*")] | order(urgencyScore desc, publishedAt desc)[0...12]{
      _id, "type":"news", title, summary, excerpt, category, urgencyScore, publishedAt, source,
      "slug": slug.current, "imageUrl": coalesce(heroImage.asset->url, imageUrl), tags, "bodyText": body
    }`, { hotCutoff, minHot: HOT_MIN_URGENCY }
  ).catch(() => [])
  const hot = (hotRaw || []).map(a => ({ ...a, hot: true }))

  // Blog posts (published only)
  const blogs = await sanity.fetch(
    `*[_type == "blogPost" && status == "published" && defined(slug.current) && defined(publishedAt) && publishedAt > $cutoff && !defined(socialScheduleAt)] | order(publishedAt desc)[0...10]{
      _id, "type":"blog", title, "summary": excerpt, excerpt, category, publishedAt,
      "urgencyScore": 6, "slug": slug.current, imageUrl, tags, "bodyText": body
    }`, { cutoff }
  ).catch(() => [])

  // Merge ALL types into one pool and sort by true recency (publishedAt),
  // not by concatenation order. Previously news was always first in the
  // array, so with count=1/run, blog/release/review content was almost
  // never actually selected even when it was fresher — fixed by sorting
  // the merged pool globally rather than taking whichever type happened
  // to be listed first.
  const merged = [...news, ...blogs]
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))

  const filtered = merged.filter(a => (a.urgencyScore ?? 5) >= minUrgency)
  // Analysis and Daily keep priority; hot news briefs follow (urgency, then recency).
  if (hot.length) return [...(filtered.length ? filtered : merged.slice(0, 10)), ...hot]
  // Fallback if urgency filter removes everything: use the freshest available
  // regardless of urgency, but NEVER relax the freshness cutoff itself.
  return filtered.length ? filtered : merged.slice(0, 10)
}

// ── Main run — single platform ────────────────────────────────────────────────
// A platform whose account is disconnected / token revoked fails every time. Instead of logging a failed post per
// scheduled run, pause it for PAUSE_HOURS after the first such failure (one alert), then probe again on its own.
const AUTH_DEAD_RE = /disconnected|token (has )?expired|was revoked|reconnect the account|invalid[_ ]token|oauth/i
const PAUSE_HOURS = 6
async function authPaused(platform) {
  const last = await sanity.fetch(`*[_type == "socialPost" && platform == $p && status in ["posted","failed"]] | order(_createdAt desc)[0]{status, error, _createdAt}`, { p: platform }).catch(() => null)
  if (!last || last.status !== 'failed' || !AUTH_DEAD_RE.test(last.error || '')) return null
  const ageH = (Date.now() - new Date(last._createdAt).getTime()) / 3600000
  return ageH < PAUSE_HOURS ? last : null
}

export async function runSocialAgent({ platform, count = 2, dryRun = false, forceArticleId = null } = {}) {
  if (!dryRun && platform) {
    const paused = await authPaused(platform)
    if (paused) return { ok: true, posted: 0, total: 0, paused: true, message: `${platform} paused: account needs reconnecting (${String(paused.error).slice(0, 120)}). Retries automatically after ${PAUSE_HOURS}h.` }
  }
  const config       = await sanity.fetch(`*[_type == "socialConfig"][0]`).catch(() => null)
  const minUrgency   = config?.minUrgencyScore ?? 5

  let articles
  if (forceArticleId) {
    const a = await sanity.fetch(`*[(_type == "newsArticle" || _type == "blogPost") && _id == $id][0]{_id, _type, title,summary,excerpt,category,urgencyScore,"slug":slug.current,imageUrl,tags,socialCopy,daily,"bodyText":body}`, { id: forceArticleId })
    // Normalize _type to the 'blog'/'news' string used everywhere else in this
    // file (fetchCandidates aliases it the same way) — using the raw _type
    // value here ("blogPost") instead of 'blog' made generateCopy's
    // `contentType === 'blog'` check always fail for forced blog posts,
    // silently building a /news/<slug> URL instead of /blog/<slug> (404).
    articles = a ? [{ ...a, type: a._type === 'blogPost' ? 'blog' : 'news', hot: a._type === 'newsArticle' && !a.daily }] : []
  } else {
    const pool = await fetchCandidates(minUrgency)
    // Filter out articles already posted to THIS platform
    const postedPairs = new Set(
      (await sanity.fetch(
        `*[_type == "socialPost" && status == "posted" && platform == $p && defined(articleSlug)].articleSlug`,
        { p: platform }
      ).catch(() => [])).filter(Boolean)
    )
    // Only include articles with real slugs (not Sanity _id hashes like news-abc123)
    const validPool = pool.filter(a =>
      a.slug &&
      typeof a.slug === 'string' &&
      !a.slug.match(/^(news|blog)-[a-f0-9]{20,}$/)
    )
    let fresh = validPool.filter(a => !postedPairs.has(a.slug))
    // Hot news is capped per platform per day
    const dayStart = new Date(); dayStart.setUTCHours(8, 0, 0, 0); if (dayStart > new Date()) dayStart.setUTCDate(dayStart.getUTCDate() - 1)
    const hotToday = await sanity.fetch(`count(*[_type == "socialPost" && platform == $p && hot == true && status == "posted" && postedAt > $s])`, { p: platform, s: dayStart.toISOString() }).catch(() => HOT_PER_DAY)
    let hotLeft = Math.max(0, HOT_PER_DAY - (hotToday || 0))
    fresh = fresh.filter(a => !a.hot || hotLeft-- > 0)
    articles = fresh.length ? fresh.slice(0, count) : []
  }

  if (!articles.length) return { ok: true, posted: 0, total: 0, message: 'No unposted articles available.', dryRun }

  const results = []; let posted = 0
  for (const article of articles) {
    try {
      const imageUrl    = await getImage(article)
      const contentType = article.type === 'blog' ? 'blog' : article.type === 'release' ? 'release' : article.type === 'review' ? 'review' : 'news'
      const content     = await generateCopy(article, platform, contentType)
      // Instagram: generate 20-tag hashtag block for first comment (caption stays clean)
      const igHashtags  = platform === 'instagram' ? pickHashtags(article.category, 'instagram') : null

      const logDoc = await sanity.create({
        _type: 'socialPost', platform,
        status: dryRun ? 'draft' : 'scheduled',
        content, articleSlug: article.slug, articleTitle: article.title,
        urgencyScore: article.urgencyScore, category: article.category,
        hot: !!article.hot, mediaUrl: imageUrl, scheduledAt: new Date().toISOString(), autoGenerated: true,
      })

      if (dryRun) {
        results.push({ platform, title: article.title, status: 'draft', content, imageUrl, docId: logDoc._id })
        continue
      }

      const result = await dispatch(platform, content, imageUrl, article.category || 'default', igHashtags, article)
      await sanity.patch(logDoc._id).set({
        status: result.ok ? 'posted' : 'failed',
        postId: result.postId || null, postUrl: result.postUrl || null,
        postedAt: result.ok ? new Date().toISOString() : null,
        error: result.error || null, hasImage: result.hasImage || false,
      }).commit()

      if (!result.ok && AUTH_DEAD_RE.test(result.error || '')) {
        await sendCronAlert(`${platform} posting is paused: the account is disconnected or its token expired. Reconnect it (Zernio for X, Meta for Facebook/Instagram). Error: ${String(result.error).slice(0, 200)}`, { jobId: `social-${platform}-auth` }).catch(() => {})
        results.push({ platform, title: article.title, status: 'failed', error: result.error, docId: logDoc._id })
        break
      }
      posted += result.ok ? 1 : 0
      results.push({ platform, title: article.title, status: result.ok ? 'posted' : 'failed', postUrl: result.postUrl, error: result.error, hasImage: result.hasImage || false, docId: logDoc._id })
    } catch (e) {
      results.push({ platform, title: article.title, status: 'error', error: e.message })
    }
  }
  return { ok: true, posted, total: results.length, results, dryRun }
}

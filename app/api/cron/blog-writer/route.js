export const dynamic = 'force-dynamic'
export const maxDuration = 300
import { blastSocial } from '@/lib/socialBlast'
import { guardWriter } from '@/lib/writerBlacklist'
import { NextResponse } from 'next/server'
import { createClient } from '@sanity/client'
import { reportCronRun } from '@/lib/cronReporter'
import { callAIText } from '@/lib/aiClient.js'
import { pickPoolImage } from '@/lib/imagePool.js'
import { fetchAndUploadImage } from '@/lib/imageUpload.js'

// DownRange Blog Writer — Tuesdays + Thursdays, 7:32 AM Pacific
// Publishes exactly ONE article LIVE per run (no draft/review step — DJ wants
// these live immediately). Each article carries the team byline, so quality gates
// below are strict: banned-language check, minimum length, and a real
// topic-relevant image downloaded and uploaded to the Sanity CDN (never a
// generic hotlinked stock photo).
//
// Topic selection (Sep 2026 rewrite):
//   Tuesday  -> the week's biggest firearms story from our own news feed
//   Thursday -> roundup of the week's new gun releases
//   Fallback -> the other type, then the evergreen TOPIC_BUCKETS rotation
// Every run creates a NEW post (unique _id + slug). The old design gave each
// evergreen topic a fixed _id and used createOrReplace, so posts overwrote each
// other, kept their original _createdAt and sank out of the /blog listing, and
// at most 10 writer posts could ever exist.

const ADMIN_KEY = process.env.DR_ADMIN_KEY || process.env.ADMIN_KEY

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: 'production', apiVersion: '2024-01-01',
  token: process.env.SANITY_API_TOKEN, useCdn: false,
})

// Use the flagship model first for this job specifically — every other
// useCase in lib/aiClient.js defaults to Haiku-primary for cost reasons, but
// this content carries the DownRange byline and must be the best the site produces.
const QUALITY_CHAIN = 'anthropic:claude-sonnet-5-5,anthropic:claude-haiku-5-5'

const BANNED_PHRASES = [
  'comprehensive guide', 'dive into', 'cutting-edge', 'robust', 'seamlessly',
  'empower', 'game-changer', "in today's landscape", "it's worth noting",
  'unpack', 'delve', 'navigate the', 'unprecedented', 'paradigm', 'synergy',
  'holistic', 'takeaway', 'shed light on', 'moving forward', 'utilize',
]

function findBannedPhrase(text) {
  const lower = (text || '').toLowerCase()
  return BANNED_PHRASES.find(p => lower.includes(p)) || null
}

// 10 rotating topic buckets, each with a real, specific image search query
// (always anchored with a concrete firearm/gear noun per the site's image rule).
const TOPIC_BUCKETS = [
  {
    id: 0,
    topic: 'suppressors and NFA after the One Big Beautiful Bill tax elimination',
    category: 'OPINION',
    tags: ['NFA', 'Suppressors', 'One Big Beautiful Bill', 'Tax Stamps'],
    angle: 'What changed, what it costs now, which states still ban it, what to buy',
    imageQuery: 'suppressor silencer rifle firearm',
    baseSlug: 'suppressors-nfa-tax-elimination',
  },
  {
    id: 1,
    topic: 'concealed carry reciprocity and the state-by-state patchwork in 2026',
    category: 'LAW',
    tags: ['CCW', 'Reciprocity', 'Concealed Carry', 'State Laws'],
    angle: 'Practical guide for people who carry and cross state lines',
    imageQuery: 'concealed carry holster handgun firearm',
    baseSlug: 'ccw-reciprocity-state-patchwork',
  },
  {
    id: 2,
    topic: 'best EDC handguns in 2026 — real comparisons for real carry',
    category: 'GEAR',
    tags: ['EDC', 'Pistols', 'Concealed Carry', 'Handguns'],
    angle: 'Glock 19 vs SIG P365 XL vs Springfield Hellcat — specific, opinionated picks',
    imageQuery: 'compact pistol handgun firearm',
    baseSlug: 'best-edc-handguns',
  },
  {
    id: 3,
    topic: 'the Bruen standard and how states are trying to work around it',
    category: 'LAW',
    tags: ['Bruen', 'Second Amendment', 'SCOTUS', 'Constitutional Carry'],
    angle: 'Which state laws are winning in court, which are getting struck down',
    imageQuery: 'courthouse justice column government',
    baseSlug: 'bruen-standard-state-workarounds',
  },
  {
    id: 4,
    topic: 'building your first AR-15 in 2026 — parts, tariffs, and what to skip',
    category: 'BUILDS',
    tags: ['AR-15', 'Build Guide', 'Tariffs', 'Parts'],
    angle: 'Real build advice including the tariff impact on parts pricing',
    imageQuery: 'AR-15 rifle firearm parts',
    baseSlug: 'first-ar15-build-guide',
  },
  {
    id: 5,
    topic: 'women and firearms — the fastest growing demographic in gun ownership',
    category: 'OPINION',
    tags: ['Women', 'New Gun Owners', '2A', 'Training'],
    angle: 'Why the numbers are moving, what the industry is getting right and wrong',
    imageQuery: 'woman shooting range pistol firearm',
    baseSlug: 'women-firearms-growing-demographic',
  },
  {
    id: 6,
    topic: 'constitutional carry — 29 states and counting, what it actually means',
    category: 'LAW',
    tags: ['Constitutional Carry', 'Permitless Carry', 'State Laws'],
    angle: 'Which states passed it recently, what changed for carriers on the ground',
    imageQuery: 'handgun holster concealed carry firearm',
    baseSlug: 'constitutional-carry-29-states',
  },
  {
    id: 7,
    topic: 'CCW insurance in 2026 — USCCA vs CCW Safe vs Armed Citizens Legal Defense',
    category: 'GEAR',
    tags: ['CCW Insurance', 'USCCA', 'CCW Safe', 'Legal Defense'],
    angle: 'Hard comparison of costs, coverage, and real claim scenarios',
    imageQuery: 'handgun holster carry firearm legal',
    baseSlug: 'ccw-insurance-comparison',
  },
  {
    id: 8,
    topic: 'ammo pricing in 2026 — tariffs, bulk buying strategy, and caliber choices',
    category: 'MARKET',
    tags: ['Ammo', 'Tariffs', 'Pricing', 'Bulk Buying'],
    angle: 'Which calibers got hit hardest by tariffs, when to stock up',
    imageQuery: 'ammunition bullets cartridges firearm',
    baseSlug: 'ammo-pricing-tariffs',
  },
  {
    id: 9,
    topic: 'home defense setup — what actually works vs what YouTube sells you',
    category: 'TRAINING',
    tags: ['Home Defense', 'Shotgun', 'AR-15', 'Training'],
    angle: 'Practical advice on guns, staging, lighting, and communication',
    imageQuery: 'shotgun rifle home defense firearm',
    baseSlug: 'home-defense-setup-reality-check',
  },
]

// ISO week number, used to derive a deterministic rotation slot with no
// persisted state needed.
function getISOWeek(d) {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil((((date - yearStart) / 86400000) + 1) / 7)
}

async function generateArticleBody(topicData) {
  const today = new Date()
  const dateStr = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  const systemPrompt = `You are the DownRange Co. Intel Desk, the editorial team at DownRange — a firearms media portal based in Washington State.
You are gun owners who follow 2A law and the industry closely. You're direct, opinionated, and don't pad your writing.
You write for serious gun owners who are tired of fluffy content. This article is published under the DownRange Co. Intel Desk byline
with no editorial review before it goes live — it must read as something the whole team would put its name on.

VOICE RULES (non-negotiable):
- Sound like real gun owners who carry, shoot, and follow 2A law closely
- Use specific product names, prices, and case names — never vague
- No "comprehensive guides", "dive into", "robust", "seamlessly", "empower", "game-changer"
- No AI filler phrases like "in today's landscape" or "it's worth noting"
- Use "you" and the collective "we" naturally — never a single personal "I" or personal anecdotes about one writer
- Short punchy sentences when making a point
- Longer sentences only when explaining something specific
- Start with a real hook — something that happened, a number, a fact
- Be opinionated — take a clear position when you have one

ARTICLE REQUIREMENTS:
- 900 to 1100 words total
- 5 sections with h2 headers (no clever titles, just what the section covers)
- Must feel like something a 2A columnist would write, not a content farm
- All facts must be current as of 2026
- Original — no copied text from any source
- End with "DownRange Bottom Line:" — one paragraph, clear takeaway`

  const userPrompt = `Write a blog article about: ${topicData.topic}

Key angle: ${topicData.angle}
Tags: ${topicData.tags.join(', ')}
Date: ${dateStr}
${topicData.context ? `
BASE THE ARTICLE ON THESE REAL, CURRENT DEVELOPMENTS (from DownRange's own coverage this week).
Use these facts; do not invent specs, prices, dates, case names or quotes beyond them.
When you reference one of these items, link it with its DownRange URL using <a href="...">.
${topicData.context}
` : ''}
Write the full article in HTML. Use <h2> for section headers, <p> for paragraphs, <ul>/<li> for lists when appropriate, <strong> for emphasis on key terms.

Do not add a main title — that comes separately.
Start directly with the first section h2 or a strong opening paragraph.`

  // Up to 2 attempts: if the first pass trips the banned-language check or is
  // too short, retry once with an explicit correction before giving up. This
  // is worth the extra call — a bad article going live under the DownRange name is a
  // worse outcome than one skipped run.
  for (let attempt = 1; attempt <= 3; attempt++) {
    const prompt = attempt === 1
      ? userPrompt
      : userPrompt + `\n\nIMPORTANT: Output raw HTML only (no code fences). Finish the article with the closing paragraph that starts with "DownRange Bottom Line:" and end on </p>.` + `\n\nIMPORTANT: A previous draft used corporate-sounding filler language. Avoid every banned phrase listed in your instructions — write plainer, more direct sentences.`

    let body
    try {
      body = await callAIText({ prompt, systemPrompt, maxTokens: 5000, chain: QUALITY_CHAIN })
    } catch (e) {
      console.error(`[blog-writer] generation attempt ${attempt} failed:`, e.message)
      continue
    }

    body = (body || '').trim().replace(/^```(?:html)?\s*/i, '').replace(/\s*```\s*$/, '').trim()
    const plainWords = (body || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
    const banned = findBannedPhrase(body)

    // A cut-off article (token limit) must never publish: it has to end on a closed tag with the Bottom Line paragraph.
    const tail = (body || '').trim().slice(-400)
    const complete = /<\/(p|ul|ol|li)>\s*$/i.test(tail) && /Bottom Line/i.test(body || '') && /[.!?)"'”’]\s*(<\/\w+>\s*)*$/.test(tail)
    if (body && plainWords >= 500 && !banned && complete) {
      return { body, wordCount: plainWords }
    }
    console.warn(`[blog-writer] attempt ${attempt} rejected — words:${plainWords} banned:"${banned}" complete:${complete}`)
  }
  return null
}

// Opus review pass: a stronger model than the writer checks the draft for mistakes and corrects it.
const REVIEWER_CHAIN = 'anthropic:claude-opus-5-5,anthropic:claude-sonnet-5-5'
async function reviewBody(body, topicData) {
  const tag = (t, n) => { const m = String(t).match(new RegExp('<' + n + '>([\\s\\S]*?)</' + n + '>', 'i')); return m ? m[1].trim() : '' }
  const prompt = `You are the senior fact-checking editor at DownRange, a firearms and Second Amendment publication. A staff writer drafted the ANALYSIS article below. Make sure it contains no mistakes, then return the corrected full article.

CHECK
1. Every specific number, date, statute, case name, court holding, price, statistic or named person must either appear in the CONTEXT below or be a well-established fact you are certain of. Otherwise delete it or rewrite the sentence in general terms. Never add facts of your own that you are not certain of.
2. No invented quotes. No predictions stated as fact. No legal advice; where a rule varies by state, tell readers to confirm with their state's official source.
3. Political and legal topics: attribute positions to the people or groups who hold them, present the strongest version of both sides, and mark our own view as DownRange analysis.
4. Banned words: ${BANNED_PHRASES.join(', ')}.
5. Keep length 600 to 1,100 words, keep the section structure and the closing "DownRange Bottom Line" section, and use only p, h2, h3, ul, ol, li, strong, em, a tags.

TOPIC: ${topicData.topic}
CONTEXT:
${topicData.context || '(none: this is an evergreen piece; be conservative about specifics)'}

DRAFT:
${body}

Return ONLY these tags:
<verdict>approve or reject</verdict>
<issues>one problem per line as: major|minor :: problem :: fix (empty if none)</issues>
<body>the full corrected HTML</body>
Use reject only if the draft cannot be made accurate.`
  try {
    const t = await callAIText({ prompt, maxTokens: 8000, chain: REVIEWER_CHAIN })
    const out = tag(t, 'body')
    const majors = tag(t, 'issues').split('\n').filter(l => /^\s*major/i.test(l)).length
    if (/reject/i.test(tag(t, 'verdict')) || !out) return { ok: false, issues: tag(t, 'issues') }
    return { ok: true, body: out, majors, issues: tag(t, 'issues') }
  } catch (e) { console.error('[blog-writer] review failed:', e.message); return { ok: false, issues: 'review call failed: ' + e.message } }
}

async function generateTitle(topicData) {
  const titlePrompt = `Write a punchy, direct headline for an article about: ${topicData.topic}
Angle: ${topicData.angle}
Rules: Under 12 words. No clickbait. No questions. Sounds like a firearms columnist, not a content marketer.
Return ONLY the headline, nothing else.`
  try {
    const title = await callAIText({ prompt: titlePrompt, maxTokens: 60, chain: QUALITY_CHAIN })
    return title?.trim().replace(/^["']|["']$/g, '') || null
  } catch (e) {
    console.error('[blog-writer] title generation failed:', e.message)
    return null
  }
}

async function writeArticle(topicData) {
  const gen0 = await generateArticleBody(topicData)
  if (!gen0) return null
  const rev = await reviewBody(gen0.body, topicData)
  if (!rev.ok) { console.error('[blog-writer] reviewer rejected the draft:', rev.issues); return null }
  const rwords = rev.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
  const rbanned = findBannedPhrase(rev.body)
  if (rwords < 500 || rbanned || rev.majors > 3) { console.error('[blog-writer] reviewed draft failed gate', { rwords, rbanned, majors: rev.majors }); return null }
  const gen = { body: rev.body, wordCount: rwords }

  const title = await generateTitle(topicData) || (topicData.topic.charAt(0).toUpperCase() + topicData.topic.slice(1))

  const today = new Date()
  const year = today.getUTCFullYear()
  const stamp = today.toISOString().slice(0, 10).replace(/-/g, '')
  const baseSlug = topicData.baseSlug || slugify(title)
  let slug = `dr-${baseSlug}-${year}`
  // Never overwrite an existing post: add the date if the slug is taken
  const taken = await sanity.fetch('count(*[_type=="blogPost" && slug.current==$s])', { s: slug }).catch(() => 0)
  if (taken) slug = `dr-${baseSlug}-${stamp}`

  // Real, topic-relevant image — searched and uploaded to the Sanity CDN, not
  // a generic hotlinked stock photo. If the search comes back empty, we skip
  // this run rather than publish with no image or a wrong one.
  // Releases posts must use a real release image. Never a stock search.
  const poolImg = topicData.imageUrl ? null : await pickPoolImage({ title, category: topicData.category, summary: topicData.topic }).catch(() => null)
  const imageUrl = topicData.imageUrl || poolImg?.url
    || (topicData.requireRealImage ? null : await (async () => {
      for (const q of [topicData.imageQuery, 'federal government building', 'courthouse columns', 'United States capitol building', 'rifle firearm shooting range']) {
        if (!q) continue
        const u = await fetchAndUploadImage(q, slug, topicData.imageTopic).catch(() => null)
        if (u) return u
      }
      return null
    })())
  if (!imageUrl) {
    console.error('[blog-writer] no image found for', slug)
    return null
  }

  const readTime = Math.max(1, Math.ceil(gen.wordCount / 200))

  return {
    _id:         `blog-dr-${stamp}-${Math.random().toString(36).slice(2, 8)}`,
    topicSource: topicData.source || 'evergreen',
    sourceRefs:  topicData.sourceRefs || [],
    _type:       'blogPost',
    slug:        { _type: 'slug', current: slug },
    title,
    excerpt:     topicData.excerpt || (() => {
      const text = (gen.body.match(/<p[^>]*>([\s\S]*?)<\/p>/i) || [,''])[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
      if (text.length < 60) return (topicData.angle || '').slice(0, 160)
      if (text.length <= 175) return text
      const cut = text.slice(0, 175)
      const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '))
      return dot > 80 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…'
    })(),
    body:        gen.body,
    imageUrl,
    author:      'DownRange Co. Intel Desk',
    authorRole:  'Editorial Team, DownRange Co.',
    authorImg:   '/img/logo.png',
    category:    topicData.category,
    tags:        topicData.tags,
    readTime,
    status:      'published',
    published:   true,
    publishedAt: today.toISOString(),
    qualityReviewed: true,
    editorLocked: false,
  }
}

// ── Topic builders ─────────────────────────────────────────────────────────────
function slugify(t) {
  return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)
}

async function usedSourceRefs() {
  const rows = await sanity.fetch(
    `*[_type=="blogPost" && defined(sourceRefs) && _createdAt > $since].sourceRefs[]`,
    { since: new Date(Date.now() - 60 * 86400000).toISOString() }
  ).catch(() => [])
  return new Set(rows || [])
}

// Tuesday: the week's biggest story, plus related coverage for context
async function buildNewsTopic(used) {
  // Analysis builds on DownRange Daily articles: they are written from primary sources and already reviewed.
  const since = new Date(Date.now() - 14 * 86400000).toISOString()
  const rows = await sanity.fetch(
    `*[_type=="newsArticle" && daily==true && defined(publishedAt) && publishedAt > $since && defined(slug.current)]
     | order(publishedAt desc)[0...6]
     { title, summary, "body": body, category, "slug": slug.current, relatedStates }`,
    { since }
  ).catch(() => [])
  const fresh = (rows || []).filter(r => !used.has('news:' + r.slug) && r.title)
  if (!fresh.length) return null
  const lead = fresh[0]
  const context = `- ${lead.title} — https://www.downrangeco.com/news/${lead.slug}\n  ${String(lead.body || lead.summary).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 5000)}`
  return {
    source: 'news',
    topic: lead.title,
    angle: 'Go beyond the daily report: what this means for gun owners and licensees in practice, what questions it leaves open, and what readers should do or watch. Use only the facts in the context; mark opinion as DownRange analysis.',
    category: 'ANALYSIS',
    tags: [lead.category, ...(lead.relatedStates || [])].filter(Boolean).slice(0, 6),
    imageQuery: 'courthouse government building',
    context,
    sourceRefs: ['news:' + lead.slug],
  }
}

// Thursday: this week's new gun releases
async function buildReleasesTopic(used) {
  const since = new Date(Date.now() - 10 * 86400000).toISOString()
  const rows = await sanity.fetch(
    `*[_type=="firearmRelease" && publishedAt > $since && defined(slug.current)]
     | order(publishedAt desc)[0...8]
     { brand, model, category, caliber, msrp, summary, "slug": slug.current, "img": heroImage.asset->url }`,
    { since }
  ).catch(() => [])
  // Only releases with a real image: the post hero must be a real product photo
  const fresh = (rows || []).filter(r => !used.has('release:' + r.slug) && r.brand && r.model && r.img)
  if (fresh.length < 2) return null
  const picks = fresh.slice(0, 5)
  const names = picks.map(r => `${r.brand} ${r.model}`)
  const context = picks.map(r =>
    `- ${r.brand} ${r.model}${r.category ? ' — ' + r.category : ''}${r.caliber ? ', ' + r.caliber : ''}${r.msrp ? ', MSRP $' + r.msrp : ''} — https://www.downrangeco.com/releases/${r.slug}\n  ${String(r.summary || '').slice(0, 350)}`
  ).join('\n')
  return {
    source: 'releases',
    topic: `new gun releases this week: ${names.join(', ')}`,
    angle: 'A roundup of this week\'s new guns: who each one is for, what stands out, price where known, and which one the team would actually buy. One h2 section per gun plus the bottom line. Note state legality issues (magazine limits, assault-weapon bans) where relevant.',
    category: 'RELEASES',
    tags: ['New Releases', ...picks.map(r => r.brand)].slice(0, 6),
    imageUrl: picks.find(r => r.img)?.img || null,
    imageQuery: `${names[0]} firearm`,
    imageTopic: `new gun releases: ${names.join(', ')}`,
    requireRealImage: true,
    baseSlug: `new-gun-releases-week-${new Date().toISOString().slice(0, 10)}`,
    context,
    sourceRefs: picks.map(r => 'release:' + r.slug),
  }
}

// Fallback: evergreen rotation, skipping topics written in the last 60 days
async function buildEvergreenTopic(week, isThursday) {
  const recent = await sanity.fetch(
    `*[_type=="blogPost" && _createdAt > $since].slug.current`,
    { since: new Date(Date.now() - 60 * 86400000).toISOString() }
  ).catch(() => [])
  for (let i = 0; i < TOPIC_BUCKETS.length; i++) {
    const t = TOPIC_BUCKETS[(week * 2 + (isThursday ? 1 : 0) + i) % TOPIC_BUCKETS.length]
    if (!(recent || []).some(sl => sl && sl.includes(t.baseSlug))) return { ...t, source: 'evergreen' }
  }
  return null
}

export async function GET(req) {
  const cronSecret = process.env.CRON_SECRET
  const auth = req.headers.get('authorization')
  const adminKey = req.headers.get('x-admin-key')

  const isCron    = cronSecret && auth === 'Bearer ' + cronSecret
  const isVercel  = req.headers.get('x-vercel-cron') === '1'
  const isAdmin   = adminKey === ADMIN_KEY
  if (!isCron && !isVercel && !isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const t0 = Date.now()

  try {
    const now = new Date()
    const isThursday = now.getUTCDay() === 4 // cron fires 14:32 UTC = 7:32 AM PDT, same calendar day both zones
    const week = getISOWeek(now)
    const used = await usedSourceRefs()
    const forced = new URL(req.url).searchParams.get('mode') // manual: ?mode=news|releases|evergreen
    const order = forced ? [forced]
      : isThursday ? ['releases', 'news', 'evergreen'] : ['news', 'releases', 'evergreen']
    let topicData = null
    for (const mode of order) {
      if (mode === 'news')      topicData = await buildNewsTopic(used)
      if (mode === 'releases')  topicData = await buildReleasesTopic(used)
      if (mode === 'evergreen') topicData = await buildEvergreenTopic(week, isThursday)
      if (topicData) break
    }
    if (!topicData) topicData = TOPIC_BUCKETS[(week * 2 + (isThursday ? 1 : 0)) % TOPIC_BUCKETS.length]

    const article = await writeArticle(topicData)

    if (!article) {
      await reportCronRun('blog-writer', {
        status: 'warning', // a quality-gate skip is not a crash: no email, visible in Mission Control
        ms: Date.now() - t0,
        error: `Failed to produce a publishable article for topic "${topicData.topic}" (quality gate or image search failed)`,
      })
      return NextResponse.json({ ok: false, error: 'Article failed quality gate or image search', topic: topicData.topic }, { status: 500 })
    }

    if (await guardWriter(article, { where: 'cron/blog-writer' })) return NextResponse.json({ ok: false, error: 'Blocked: writer is on the writer blacklist', topic: topicData.topic }, { status: 200 })
    await sanity.create(article)
    // Publish to every social network right away instead of waiting for the next slot
    const social = article.status === 'published' ? await blastSocial(sanity, article._id, article.slug.current).catch(e => ({ error: e.message })) : null

    await reportCronRun('blog-writer', {
      status: 'success',
      ms: Date.now() - t0,
      details: `Published live (${article.topicSource}): "${article.title}" [${article.slug.current}]`,
    })
    return NextResponse.json({
      ok: true,
      social,
      id: article._id,
      ms: Date.now() - t0,
      title: article.title,
      slug: article.slug.current,
      imageUrl: article.imageUrl,
      message: 'Article published live at /blog/' + article.slug.current,
    })
  } catch (err) {
    await reportCronRun('blog-writer', { status: 'failed', ms: Date.now() - t0, error: err.message })
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req) { return GET(req) }

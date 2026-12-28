export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { blastSocial } from '@/lib/socialBlast'
import { NextResponse } from 'next/server'
import { createClient } from '@sanity/client'
import { reportCronRun } from '@/lib/cronReporter'
import { callAIText } from '@/lib/aiClient.js'
import { fetchAndUploadImage } from '@/lib/imageUpload.js'
import { pickPoolImage } from '@/lib/imagePool.js'
import { fetchSourceFacts } from '@/lib/sourceFacts.js'
import { policyFor } from '@/lib/sourcePolicy.js'
import { guardWriter } from '@/lib/writerBlacklist'
import { sendCronAlert } from '@/lib/cronAlert.js'

// DownRange Daily — one original article per day, built only on primary sources
// (Federal Register documents, official bill data, .gov pages).
//
//   1. Gather candidates from primary sources
//   2. Chooser picks the story with the most reader impact
//   3. WRITER (Sonnet) drafts from the source packet only
//   4. REVIEWER (Opus, a stronger model, separate prompt) checks every claim against the packet,
//      corrects the draft, and returns a verdict. A second review pass must come back clean.
//   5. Publish only if the final pass approves with no major issues. Otherwise the draft is held
//      (approved:false, no publishedAt) with the reviewer notes, and an alert is sent.

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: 'production', apiVersion: '2024-01-01',
  token: process.env.SANITY_API_TOKEN, useCdn: false,
})

const WRITER_CHAIN = 'anthropic:claude-sonnet-5-5,anthropic:claude-haiku-5-5'
const REVIEWER_CHAIN = 'anthropic:claude-opus-5-5,anthropic:claude-sonnet-5-5'
const BANNED = ['comprehensive', 'robust', 'leverage', 'seamlessly', 'empower', 'game-changer', 'delve', 'unprecedented', 'dive into', 'landscape']

const pacificDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })
const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const slugify = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)

function parseJSON(text) {
  let t = String(text || '').trim()
  const a = t.indexOf('{'), b = t.lastIndexOf('}')
  if (a >= 0 && b > a) t = t.slice(a, b + 1)
  return JSON.parse(t)
}

const tag = (t, n) => { const m = String(t).match(new RegExp('<' + n + '>([\\s\\S]*?)</' + n + '>', 'i')); return m ? m[1].trim() : '' }
function parseArticle(t) {
  return {
    title: tag(t, 'title'), dek: tag(t, 'dek'), summary: tag(t, 'summary'), body: tag(t, 'body'),
    category: tag(t, 'category') || 'law', tags: tag(t, 'tags').split(',').map(x => x.trim()).filter(Boolean), imageQuery: tag(t, 'imageQuery'),
  }
}

// ── 1. CANDIDATES (primary sources only) ─────────────────────────────────────
async function federalRegister() {
  const since = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10)
  const out = []
  const urls = [
    `https://www.federalregister.gov/api/v1/documents.json?conditions[term]=firearms&conditions[agencies][]=alcohol-tobacco-firearms-and-explosives-bureau&conditions[publication_date][gte]=${since}&per_page=8&order=newest`,
    `https://www.federalregister.gov/api/v1/documents.json?conditions[term]=%22Second+Amendment%22+OR+firearms+OR+%22machine+gun%22+OR+suppressor&conditions[publication_date][gte]=${since}&per_page=8&order=newest`,
  ]
  for (const u of urls) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(15000) })
      if (!r.ok) continue
      const j = await r.json()
      for (const d of j.results || []) {
        out.push({
          kind: 'federal-register', id: 'fr-' + d.document_number, title: d.title, url: d.html_url,
          date: d.publication_date, type: d.type, abstract: d.abstract || '', rawUrl: d.raw_text_url || '',
          agencies: (d.agencies || []).map(a => a.name).join(', '),
        })
      }
    } catch {}
  }
  const seen = new Set()
  return out.filter(x => !seen.has(x.id) && seen.add(x.id))
}

// DOJ press releases (public domain) about firearms: used when the Federal Register and bill tracker give nothing solid
async function dojCandidates() {
  const out = []
  try {
    const r = await fetch('https://www.justice.gov/api/v1/press_releases.json?pagesize=40&sort=date&direction=DESC', { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'DownRangeBot/1.0 (+https://downrangeco.com)' } })
    if (!r.ok) return out
    const j = await r.json()
    const since = Date.now() - 4 * 86400000
    for (const d of j.results || []) {
      const ts = Number(d.date) > 1e9 ? Number(d.date) * 1000 : Date.parse(d.date)
      const body = String(d.body || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
      if (!(ts > since) || !/(firearm|second amendment|\batf\b|machine ?gun|ammunition|carry permit|gun)/i.test(d.title + ' ' + body.slice(0, 600))) continue
      out.push({ kind: 'doj', id: 'doj-' + (d.uuid || d.url), title: d.title, url: d.url, date: new Date(ts).toISOString().slice(0, 10), abstract: body.slice(0, 2500), rawUrl: '', agencies: 'U.S. Department of Justice' })
    }
  } catch {}
  return out
}

// Fallback tier: the day's strongest news story, researched on the open web into a sourced fact sheet.
async function newsStoryCandidates(hours = 40) {
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString()
  const rows = await sanity.fetch(
    `*[_type=="newsArticle" && daily!=true && approved==true && defined(publishedAt) && publishedAt > $since && category in ["breaking","law","news"]] | order(urgencyScore desc, publishedAt desc)[0...10]{_id,title,summary,source,"url":coalesce(externalUrl,sourceUrl,""),publishedAt}`,
    { since }).catch(() => [])
  return rows.map(r => ({ kind: 'newsstory', id: 'story-' + r._id, title: r.title, url: r.url || 'https://downrangeco.com/news', date: (r.publishedAt || '').slice(0, 10), abstract: r.summary || '' }))
}

async function researchStory(c) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return null
  const prompt = `Research this firearms / Second Amendment news story for DownRange: "${c.title}" (${c.date}). Hint from our brief: ${c.abstract}
Use web search. Prefer PRIMARY sources: court filings and opinions, agency or government releases, bill text, official statements. Also use at least two independent outlets to cross-check. Skip anything older than the story itself unless it is needed background.
Return a FACT SHEET in plain text:
PRIMARY: <the single best primary-source URL>
Then 15 to 25 bullet facts (who, what, when, where, numbers, legal basis, procedural status, what each side says). Each bullet ends with its source URL in parentheses. Include only facts you found in a source. Paraphrase everything, no quote longer than 10 words. Do not speculate, do not add opinion. If you cannot find solid sources, reply exactly: INSUFFICIENT`
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 4000, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }], messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(100000),
    })
    const d = await res.json()
    const blocks = d.content || []
    const text = blocks.filter(b => b.type === 'text').map(b => b.text).join('\n').trim()
    if (!text || /^INSUFFICIENT/i.test(text) || text.length < 1800) return null
    const seen = new Set(); const urls = []
    for (const b of blocks) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r.url && !seen.has(r.url)) { seen.add(r.url); urls.push({ url: r.url, title: r.title || r.url }) }
    const m = text.match(/PRIMARY:\s*(https?:\/\/\S+)/i)
    const gov = urls.find(u => /\.(gov|mil)(\/|$)|uscourts|courtlistener|supremecourt/i.test(u.url))
    const url = (m && m[1].replace(/[)\].,]+$/, '')) || (gov && gov.url) || (urls[0] && urls[0].url)
    if (!url) return null
    return { ...c, kind: 'research', url, urls: urls.slice(0, 8), abstract: text.slice(0, 9000), text: '' }
  } catch { return null }
}

async function legislationCandidates() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString()
  const rows = await sanity.fetch(
    `*[_type=="legislation" && coalesce(updatedAt,_updatedAt) > $since && defined(summary)] | order(coalesce(updatedAt,_updatedAt) desc)[0...12]{_id,title,billNumber,level,state,status,summary,impact,sponsor,sourceUrl,lastAction,lastActionDate}`,
    { since }
  ).catch(() => [])
  return rows.map(b => ({
    kind: 'bill', id: 'bill-' + b._id, title: `${b.billNumber ? b.billNumber + ': ' : ''}${b.title}`, url: b.sourceUrl || '',
    date: b.lastActionDate || '', abstract: [
      b.level === 'State' ? `State: ${b.state}` : 'Federal', `Status: ${b.status || 'unknown'}`,
      b.sponsor ? `Sponsor: ${b.sponsor}` : '', b.lastAction ? `Last action: ${b.lastAction}` : '', `Summary: ${b.summary}`,
    ].filter(Boolean).join('\n'),
  }))
}

async function recentlyUsed() {
  const rows = await sanity.fetch(`*[_type=="newsArticle" && daily==true && defined(publishedAt)] | order(_createdAt desc)[0...20]{sourceRefs, title}`).catch(() => [])
  return { refs: new Set(rows.flatMap(r => r.sourceRefs || [])), titles: rows.map(r => r.title) }
}

// ── 2. CHOOSE ────────────────────────────────────────────────────────────────
async function choose(cands, used) {
  const list = cands.map((c, i) => `${i}. [${c.kind}] ${c.title} (${c.date || 'n/a'})\n   ${(c.abstract || '').replace(/\s+/g, ' ').slice(0, 260)}`).join('\n')
  const prompt = `You are the news editor of DownRange, a firearms and Second Amendment news site. Choose the ONE item below that matters most to American gun owners today and has enough substance for a 700 to 900 word explainer. Avoid routine or purely procedural items. Do not repeat these recent topics: ${used.titles.slice(0, 10).join(' | ') || 'none'}.

CANDIDATES:
${list}

Reply with ONLY: <index>number</index><why>one short sentence</why>. If nothing is substantive enough, use index -1.`
  const t = await callAIText({ prompt, useCase: 'default', chain: WRITER_CHAIN, maxTokens: 1500 })
  const idx = parseInt(tag(t, 'index'), 10)
  const why = tag(t, 'why').slice(0, 300)
  if (Number.isNaN(idx)) return { cand: cands[0], why: 'chooser reply unreadable, took newest item' }
  return { cand: idx >= 0 && cands[idx] ? cands[idx] : null, why }
}

async function buildPacket(c) {
  if (c.kind === 'newsstory') { const r = await researchStory(c); return r || { ...c, text: '', abstract: '' } }
  let text = ''
  if (c.rawUrl) {
    try {
      const r = await fetch(c.rawUrl, { signal: AbortSignal.timeout(20000) })
      if (r.ok) text = (await r.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 12000)
    } catch {}
  }
  if (!text && c.url && policyFor(c.url).mode === 'open') text = (await fetchSourceFacts(c.url, { maxChars: 7000 })) || ''
  return { ...c, text }
}

// ── 3. WRITER ────────────────────────────────────────────────────────────────
const packetText = (p) => `SOURCE: ${p.title}\nURL: ${p.url || 'n/a'}\nDATE: ${p.date || 'n/a'}\nTYPE: ${p.kind}${p.agencies ? '\nAGENCY: ' + p.agencies : ''}\nABSTRACT / DATA:\n${p.abstract}\n\nFULL TEXT EXCERPT:\n${p.text || '(page text not available; use only the abstract/data above)'}`

async function write(p) {
  const prompt = `You write DownRange Daily, the one original article we publish each day for American gun owners. Byline: DownRange Co. Intel Desk. Use a plain "we" voice. Write like a reporter who reads the primary documents.

HARD RULES
- Use ONLY facts found in the SOURCE PACKET below. No outside facts, numbers, dates, quotes, names or history unless they are in the packet. If the packet does not say it, do not write it.
- No direct quotes unless the exact words are in the packet; keep any quote under 15 words.
- Political and legal topics: state what the document does, then present what supporters and opponents argue ONLY if the packet contains those arguments. If it does not, say plainly that the source does not include reactions. Never invent reactions.
- Mark our own opinion as "DownRange analysis" and keep it to what follows logically from the packet. No predictions stated as fact. No legal advice.
- Banned words: ${BANNED.join(', ')}.
- 700 to 900 words. Short paragraphs. First sentence is the hardest fact.
- Structure with HTML: <p> lead, then <h2> sections: "What happened", "What the document says", "Who is affected", "What supporters and critics say", "DownRange analysis", "What to watch". Skip a section only if the packet gives nothing for it.
- Do NOT write a sources list; we add it.

SOURCE PACKET
${packetText(p)}

Return ONLY these tags, nothing else:
<title>specific headline, max 12 words, do not copy the source title</title>
<dek>one sentence under 30 words</dek>
<summary>2 sentences under 280 characters</summary>
<category>law or news</category>
<tags>3 to 6 kebab-case tags, comma separated</tags>
<imageQuery>3 to 5 word stock photo search (gavel, courthouse, capitol, rifle, pistol, etc.)</imageQuery>
<body>the HTML article body</body>`
  const out = parseArticle(await callAIText({ prompt, useCase: 'default', chain: WRITER_CHAIN, maxTokens: 6000 }))
  if (!out.title || !out.body) throw new Error('writer returned no article')
  return out
}

// ── 4. REVIEWER ──────────────────────────────────────────────────────────────
// Exact runs of 9+ words that a draft shares with its source packet. Handed to the reviewer so copied
// wording is rewritten deterministically instead of being rediscovered (and re-flagged) every round.
function copiedRuns(draftHtml, packetStr, n = 9, max = 8) {
  const w = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/[^A-Za-z0-9$%.'-]+/g, ' ').trim().split(/\s+/).filter(Boolean)
  const d = w(draftHtml), sw = w(packetStr).map(x => x.toLowerCase())
  const grams = new Set(); for (let i = 0; i + n <= sw.length; i++) grams.add(sw.slice(i, i + n).join(' '))
  const out = []; let i = 0
  while (i + n <= d.length && out.length < max) {
    if (grams.has(d.slice(i, i + n).map(x => x.toLowerCase()).join(' '))) {
      let j = i + n; while (j < d.length && grams.has(d.slice(j - n + 1, j + 1).map(x => x.toLowerCase()).join(' '))) j++
      out.push(d.slice(i, j).join(' ')); i = j
    } else i++
  }
  return out
}

async function review(p, d, round) {
  const prefix = `You are the senior fact-checking editor at DownRange. A staff writer drafted the article below from a source packet. Your job: make sure it contains NO mistakes, then correct it. Review round: see below.

CHECK, in order:
1. FACTS: every number, date, name, agency, bill number, status and claim must be supported by the SOURCE PACKET. Remove or fix anything unsupported. Do not add outside facts yourself.
2. QUOTES: any quotation must appear verbatim in the packet and be under 15 words. Otherwise paraphrase or delete.
3. BALANCE: positions of supporters or opponents appear only if the packet contains them, and are attributed. Our own view is labeled "DownRange analysis". Remove predictions stated as fact.
4. HEADLINE and DEK: accurate, not sensational, not overstating.
5. COPYING: wording must be our own, not lifted from the packet in runs longer than 8 words (short legal terms and names excepted).
6. TONE: neutral reporting voice, no legal advice, no banned words (${BANNED.join(', ')}).
7. LENGTH 600 to 950 words, HTML limited to p, h2, ul, li, strong, em.

SOURCE PACKET
${packetText(p)}
`
  const prompt = `REVIEW ROUND ${round}.
${(() => { const c = copiedRuns(d.body, packetText(p)); return c.length ? '\nCOPIED RUNS FOUND BY AUTOMATIC CHECK (each is 9+ words identical to the packet; rewrite every one in your own words, then it is not an issue):\n- ' + c.join('\n- ') + '\n' : '' })()}
DRAFT
Title: ${d.title}
Dek: ${d.dek}
Body:
${d.body}

Return ONLY these tags, nothing else:
<verdict>approve or reject</verdict>
<issues>one problem per line, formatted: major|minor :: problem :: fix. Leave empty if none. List every problem you found in the draft you were given, even if you fixed it.</issues>
<title>corrected headline</title>
<dek>corrected dek</dek>
<summary>corrected summary</summary>
<category>law or news</category>
<tags>comma separated</tags>
<imageQuery>3 to 5 word stock photo search</imageQuery>
<body>the full corrected HTML body</body>
Use approve only if the corrected version is accurate and publishable. Use reject if the packet is too thin to support an accurate article.`
  const t = await callAIText({ prompt: prompt + '\nKeep <issues> to at most 10 short lines. You MUST finish with the complete <body> tag.', cachePrefix: prefix, useCase: 'default', chain: REVIEWER_CHAIN, maxTokens: 16000 })
  const issues = tag(t, 'issues').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [sev, problem, fix] = l.split('::').map(x => (x || '').trim()); return { severity: /^major/i.test(sev) ? 'major' : 'minor', problem, fix } })
  const corrected = parseArticle(t)
  if (!corrected.body) { if (/reject/i.test(tag(t, 'verdict'))) return { verdict: 'reject', issues: [{ severity: 'major', problem: 'reviewer rejected: ' + (tag(t, 'issues') || t).slice(0, 200) }], corrected: {} }; throw new Error('reviewer returned no corrected body: ' + String(t).slice(0, 300).replace(/\s+/g, ' ')) }
  // Copying is verified by code, not by the model: the reviewer is told to list problems it already fixed, so its
  // "copied run" complaints are stale by the time they are read. Drop them and trust the automatic check instead.
  const left = copiedRuns(corrected.body, packetText(p))
  const kept = issues.filter(i => !(i.severity === 'major' && COPY_RE.test(i.problem || '')))
  if (left.length) kept.push({ severity: 'major', problem: 'copied run remains: ' + left[0].slice(0, 120), fix: 'rewrite in own words' })
  return { verdict: /reject/i.test(tag(t, 'verdict')) ? 'reject' : 'approve', issues: kept, corrected, copies: left }
}

const COPY_RE = /cop(y|ied|ies|ying)|repeat|verbatim|lifted|word run|9\+|identical|too close|mirror/i

// One targeted pass that rewrites only the sentences still sharing 9+ words with the packet.
async function fixCopies(p, d, runs) {
  const prompt = `Rewrite ONLY the sentences of this article body that contain the runs listed below, in your own words, keeping every fact, number, name and attribution exactly as is. Do not change any other sentence. Keep the same HTML tags (p, h2, ul, li, strong, em).
RUNS TO REWRITE:
- ${runs.join('\n- ')}
BODY:
${d.body}
Return ONLY <body>the full body</body>.`
  const t = await callAIText({ prompt, useCase: 'default', chain: REVIEWER_CHAIN, maxTokens: 12000 })
  const body = tag(t, 'body')
  return body && strip(body).split(' ').length >= 400 ? body : null
}

function gate(c) {
  const text = strip(c.body)
  const words = text.split(' ').length
  const bad = BANNED.find(w => (c.title + ' ' + text).toLowerCase().includes(w))
  if (words < 500) return `too short (${words} words)`
  if (words > 1200) return `too long (${words} words)`
  if (bad) return `banned word: ${bad}`
  if (!c.title || !c.summary) return 'missing title or summary'
  return null
}

// ── MAIN ─────────────────────────────────────────────────────────────────────
export async function GET(req) {
  const isVercel = req.headers.get('x-vercel-cron') === '1'
  const isAuth = req.headers.get('Authorization') === `Bearer ${process.env.CRON_SECRET}`
  const isAdmin = req.headers.get('x-admin-key') === process.env.ADMIN_KEY
  if (!isVercel && !isAuth && !isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const t0 = Date.now()
  const url = new URL(req.url)
  const force = url.searchParams.get('force') === '1'
  const mode = url.searchParams.get('mode') === 'research' ? 'research' : 'primary'
  const report = (...a) => (force ? Promise.resolve() : reportCronRun(...a)) // manual forced runs never touch the scheduled jobs' health record
  const JOB = mode === 'research' ? 'daily-article-retry' + (url.searchParams.get('attempt') || '1') : 'daily-article'
  const today = pacificDate()
  const id = `daily-${today}`
  const isLast = mode === 'research' && (url.searchParams.get('attempt') || '1') === '2'
  // Days that end with no article and no held draft used to pass silently. The last attempt now says so.
  const alertNone = async (why) => {
    if (!isLast || force) return
    const pub = await sanity.fetch('*[_id==$id][0].publishedAt', { id }).catch(() => null)
    if (!pub) await sendCronAlert(`DownRange Daily: no article today (${why}). All three attempts finished with nothing to publish.`, { jobId: JOB, bypassCooldown: true }).catch(() => {})
  }
  try {
    const existing = await sanity.fetch('*[_id==$id][0]{publishedAt}', { id }).catch(() => null)
    if (existing?.publishedAt && !force) {
      await report(JOB, { status: 'success', ms: Date.now() - t0 })
      return NextResponse.json({ ok: true, skipped: 'already published today' })
    }

    const used = await recentlyUsed()
    // A forced re-run after a hold must try a different source, not the one that was just held
    if (force) { const held = await sanity.fetch('*[_id==$id][0].sourceRefs', { id }).catch(() => null); (held || []).forEach(r => used.refs.add(r)) }
    if (mode === 'research' || !force) { const held = await sanity.fetch('*[_id==$id][0].sourceRefs', { id }).catch(() => null); (held || []).forEach(r => used.refs.add(r)) }
    const cands = (mode === 'research'
      ? await newsStoryCandidates(url.searchParams.get('attempt') === '2' ? 120 : 40) // last attempt looks back 5 days so a slow news day still yields a story
      : [...(await federalRegister()), ...(await dojCandidates()), ...(await legislationCandidates())]).filter(c => c.url && !used.refs.has(c.id))
    if (!cands.length) { await alertNone('no source candidates'); await report(JOB, { status: 'warning', ms: Date.now() - t0, details: 'no primary-source candidates today; research retry will run' }); return NextResponse.json({ ok: true, skipped: 'no primary-source candidates today' }) }
    let cand = null, why = '', packet = null
    let pool = cands
    for (let attempt = 0; attempt < 4 && pool.length; attempt++) {
      const pick = await choose(pool, used)
      if (!pick.cand) { why = pick.why; break }
      const pk = await buildPacket(pick.cand)
      if (pk.text.length >= 4000 || (pk.kind === 'bill' && (pk.abstract || '').length >= 400) || (pk.kind === 'doj' && ((pk.abstract || '').length + (pk.text || '').length) >= 1500) || (pk.kind === 'research' && (pk.abstract || '').length >= 1800)) { cand = pick.cand; why = pick.why; packet = pk; break }
      pool = pool.filter(c => c.id !== pick.cand.id)
    }
    if (!cand) {
      await alertNone('no source had enough substance')
      await report(JOB, { status: 'success', ms: Date.now() - t0 })
      return NextResponse.json({ ok: true, skipped: 'nothing substantive today', why })
    }

    // writer
    let draft = await write(packet)
    // reviewer, up to 2 rounds; final round must approve with no major issues
    const log = []
    let current = draft, final = null
    for (let round = 1; round <= 3; round++) {
      const r = await review(packet, current, round)
      const majors = (r.issues || []).filter(i => i.severity === 'major').length
      log.push({ round, verdict: r.verdict, issues: (r.issues || []).length, majors, majorList: (r.issues || []).filter(i => i.severity === 'major').map(i => String(i.problem || '').slice(0, 160)) })
      if (r.verdict === 'reject') { final = { reject: true, notes: r.issues }; break }
      current = { ...current, ...r.corrected }
      // round 2 is the verification pass: it must find no major issues in the already-corrected text
      if (round >= 2 && majors === 0) { final = { ok: true, article: current }; break }
      if (round === 1 && (r.issues || []).length === 0) { final = { ok: true, article: current }; log.push({ note: 'clean on first pass' }); break }
    }
    // The verification rounds can end with only copied wording outstanding. Fix just those sentences and re-check by code.
    if (!final) {
      for (let k = 0; k < 2 && !final; k++) {
        const runs = copiedRuns(current.body, packetText(packet))
        if (!runs.length) break
        const nb = await fixCopies(packet, current, runs).catch(() => null)
        if (!nb) break
        current = { ...current, body: nb }
        log.push({ note: 'targeted copy fix', pass: k + 1, remaining: copiedRuns(nb, packetText(packet)).length })
      }
      const lastR = [...log].reverse().find(x => x.round)
      const otherMajors = lastR ? Math.max(0, (lastR.majors || 0) - (lastR.majorList || []).filter(m => /copied run remains/i.test(m)).length) : 1
      if (lastR && lastR.verdict !== 'reject' && otherMajors === 0 && !copiedRuns(current.body, packetText(packet)).length) final = { ok: true, article: current }
    }
    const reviewNotes = JSON.stringify(log) + '\nWhy chosen: ' + why

    const blocked = await guardWriter({ title: current.title, body: current.body, url: packet.url }, { where: 'daily-article' })
    const gateFail = final?.ok ? gate(final.article) : null
    let imageUrl = null
    try { const pi = await pickPoolImage({ title: final?.article?.title || current.title, category: final?.article?.category || current.category, summary: final?.article?.summary }); if (pi) imageUrl = pi.url } catch {}
    if (final?.ok && !gateFail && !blocked) {
      const queries = [final.article.imageQuery, current.imageQuery, 'federal government building', 'courthouse columns', 'United States capitol building', 'rifle firearm shooting range'].filter(Boolean)
      for (const q of (imageUrl ? [] : queries)) {
        imageUrl = await fetchAndUploadImage(q, 'daily-' + today).catch(() => null)
        if (imageUrl) break
      }
    }

    const art = (final && final.article) || current
    const esc2 = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    const srcList = packet.urls && packet.urls.length
      ? packet.urls.map(u => `<li><a href="${esc2(u.url)}" rel="noopener" target="_blank">${esc2(u.title)}</a></li>`).join('')
      : `<li><a href="${packet.url}" rel="noopener" target="_blank">${esc2(packet.title)}</a>${packet.agencies ? ' (' + packet.agencies + ')' : ''}</li>`
    const sourcesHtml = `<h2>Sources</h2><ul>${srcList}</ul><p><em>DownRange Daily is written by our team from the primary documents above. Reviewed for accuracy before publication.</em></p>`
    const publish = !!(final?.ok && !gateFail && !blocked && imageUrl && packet.url)
    const doc = {
      _id: id, _type: 'newsArticle',
      title: art.title, slug: { _type: 'slug', current: `daily-${today}-${slugify(art.title).slice(0, 50)}` },
      excerpt: art.dek || art.summary, summary: art.summary || art.dek,
      body: `<p><strong>${(art.dek || '').replace(/</g, '&lt;')}</strong></p>` + art.body + sourcesHtml,
      category: art.category === 'news' ? 'news' : 'law', tags: Array.from(new Set(['daily', ...(art.tags || [])])),
      imageUrl: imageUrl || undefined, imageAlt: art.title, urgencyScore: 6,
      source: 'DownRange Co. Intel Desk', autoGenerated: true, daily: true, format: 'daily',
      editorLocked: true, qualityReviewed: publish, approved: publish, sourceRefs: [cand.id], reviewNotes,
      ...(publish ? { publishedAt: new Date().toISOString() } : { holdReason: final?.reject ? 'reviewer rejected: source too thin or unfixable' : (blocked ? 'blacklist' : (gateFail || (!imageUrl ? 'no licensed image' : 'review did not pass cleanly'))) }),
    }
    await sanity.createOrReplace(doc)
    let social = null
    if (publish) social = await blastSocial(sanity, id, doc.slug.current).catch(e => ({ error: e.message }))
    const lastAttempt = mode === 'research' && (url.searchParams.get('attempt') || '1') === '2'
    // Earlier attempts hold quietly: a later retry uses a different source. Alert once, from the last attempt, if nothing went out.
    const stillNone = !publish && lastAttempt ? !(await sanity.fetch('*[_id==$id][0].publishedAt', { id }).catch(() => null)) : false
    if (stillNone) {
      await sendCronAlert(`DownRange Daily held for review: "${art.title}". Reason: ${doc.holdReason}.${(() => { const l = [...log].reverse().find(x => x.majorList && x.majorList.length); return l ? ' Open issues: ' + l.majorList.join(' | ').slice(0, 500) + '.' : '' })()} Open it in Sanity (id ${id}).`, { jobId: JOB, bypassCooldown: true }).catch(() => {})
    }
    await report(JOB, { status: 'success', ms: Date.now() - t0 })
    return NextResponse.json({ ok: true, published: publish, social, id, title: art.title, review: log, hold: doc.holdReason || null })
  } catch (err) {
    await report(JOB, { status: 'failed', ms: Date.now() - t0, error: err.message })
    await sendCronAlert(`DownRange Daily failed: ${err.message}`, { jobId: JOB }).catch(() => {})
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

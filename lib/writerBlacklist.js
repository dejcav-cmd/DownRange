// Writer blacklist: content credited to, written by, or sourced from a blocked writer is never published.
// Storage: one Sanity doc (`writer-blacklist`, entries[]); blocked attempts are logged as `writerBlockEvent` docs.
// Every content write path calls guardWriter()/findBlockedWriter() before publishing. An entry with status
// "cleared" no longer blocks (an admin has explicitly cleared the writer).
import crypto from 'crypto'

const PROJECT = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg'
const DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
export const BLACKLIST_DOC_ID = 'writer-blacklist'

// Used when the doc does not exist yet or Sanity cannot be reached, so the policy never silently turns off.
export const SEED_ENTRIES = [
  { _key: 'bearing-arms', type: 'source', name: 'Bearing Arms', aliases: ['bearingarms.com'], reason: 'Removed as a source by DownRange editorial decision (Dec 7, 2026).', status: 'blocked', addedAt: '2026-12-07T16:30:00Z', addedBy: 'DJ' },
  { _key: 'john-petrolino', name: 'John Petrolino', aliases: ['John Petrolino III', 'Petrolino', 'jpetrolinoiii'], reason: 'Blocked by DownRange editorial decision (Dec 7, 2026).', status: 'blocked', addedAt: '2026-12-07T16:00:00Z', addedBy: 'DJ' },
]

let cache = { at: 0, entries: null }
const TTL_MS = 60_000

export function norm(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Terms for one entry: full name (optional middle word), "J Lastname" initial form, and every alias.
export function termsFor(entry) {
  const out = new Set()
  const names = [entry.name, ...(entry.aliases || [])].map(norm).filter(Boolean)
  for (const n of names) {
    const parts = n.split(' ')
    out.add(n)
    if (parts.length === 2 && parts[0].length > 1) out.add(parts[0][0] + ' ' + parts[1])
  }
  const full = norm(entry.name).split(' ')
  const regs = [...out].map((t) => new RegExp('(^| )' + esc(t) + '( |$)'))
  if (full.length === 2) regs.push(new RegExp('(^| )' + esc(full[0]) + '( [a-z]{1,15})? ' + esc(full[1]) + '( |$)'))
  return regs
}

async function sanityFetch(query) {
  const tok = process.env.SANITY_API_TOKEN
  const r = await fetch(`https://${PROJECT}.api.sanity.io/v2024-01-01/data/query/${DATASET}?query=${encodeURIComponent(query)}&perspective=raw`, {
    headers: tok ? { Authorization: `Bearer ${tok}` } : {}, cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error('sanity ' + r.status)
  return (await r.json()).result
}

export async function loadBlacklist(force = false) {
  if (!force && cache.entries && Date.now() - cache.at < TTL_MS) return cache.entries
  try {
    const doc = await sanityFetch(`*[_id=="${BLACKLIST_DOC_ID}"][0]{entries}`)
    const entries = doc && Array.isArray(doc.entries) ? doc.entries : SEED_ENTRIES
    cache = { at: Date.now(), entries }
    return entries
  } catch (e) {
    return cache.entries || SEED_ENTRIES
  }
}

export function flatten(input) {
  if (input == null) return ''
  if (typeof input === 'string') return input
  try { return JSON.stringify(input).slice(0, 400000) } catch { return '' }
}

// Fields that say where an item came from. Source-type entries (a whole outlet) only look here, so an article that
// merely mentions the outlet is not blocked.
const SOURCE_KEYS = ['url', 'sourceUrl', 'externalUrl', 'originalUrl', 'link', 'sourceLink', 'canonicalUrl', 'source', 'sourceName', 'feedName', 'publisher']
function sourceText(input) {
  if (typeof input === 'string') return input
  if (!input || typeof input !== 'object') return ''
  return SOURCE_KEYS.map((k) => (typeof input[k] === 'string' ? input[k] : input[k] && input[k].name) || '').join(' ')
}

// Returns {name, term, entry} when the input credits a blocked writer or comes from a blocked source, else null.
export async function findBlockedWriter(input, entriesOverride) {
  const entries = (entriesOverride || (await loadBlacklist())).filter((e) => e && e.status !== 'cleared')
  if (!entries.length) return null
  const t = norm(flatten(input))
  const src = norm(sourceText(input))
  for (const e of entries) {
    const hay = e.type === 'source' ? src : t
    for (const re of termsFor(e)) {
      if (re.test(hay)) return { name: e.name, term: re.source, entry: e, type: e.type || 'writer' }
    }
  }
  return null
}

// Same as findBlockedWriter, and records the blocked attempt for the admin panel.
export async function guardWriter(input, ctx = {}) {
  const hit = await findBlockedWriter(input)
  if (!hit) return null
  try { await logBlock(hit, input, ctx) } catch {}
  return hit
}

export async function logBlock(hit, input, ctx = {}) {
  const tok = process.env.SANITY_API_TOKEN
  if (!tok) return
  const doc = typeof input === 'object' && input ? input : {}
  const url = ctx.url || doc.url || doc.sourceUrl || doc.originalUrl || doc.externalUrl || ''
  const title = ctx.title || doc.title || doc.sourceTitle || ''
  const id = 'writer-block-' + crypto.createHash('md5').update(String(url || title || Math.random())).digest('hex')
  await fetch(`https://${PROJECT}.api.sanity.io/v2024-01-01/data/mutate/${DATASET}`, {
    method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ mutations: [{ createIfNotExists: { _id: id, _type: 'writerBlockEvent', writer: hit.name, title: String(title).slice(0, 200), url: String(url).slice(0, 500), where: ctx.where || '', at: new Date().toISOString() } }] }),
    signal: AbortSignal.timeout(8000),
  })
}

// Source URLs whose fetched page text credited a blocked writer (set by the news rewriter).
const BLOCKED_SOURCES = new Set()
export const markBlockedSource = (url) => { if (url) BLOCKED_SOURCES.add(url) }
export const isBlockedSource = (docOrText) => {
  if (!BLOCKED_SOURCES.size) return false
  const s = flatten(docOrText)
  for (const u of BLOCKED_SOURCES) if (s.includes(u)) return true
  return false
}

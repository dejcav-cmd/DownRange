export const dynamic = 'force-dynamic'
import { createClient } from '@sanity/client'
import { BLACKLIST_DOC_ID, SEED_ENTRIES, findBlockedWriter } from '@/lib/writerBlacklist'

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', useCdn: false,
  token: process.env.SANITY_API_TOKEN,
})
const ok = (req) => req.headers.get('x-admin-key') === process.env.ADMIN_KEY
const key = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

async function readEntries() {
  const doc = await sanity.fetch(`*[_id==$id][0]{entries}`, { id: BLACKLIST_DOC_ID })
  return doc && Array.isArray(doc.entries) ? doc.entries : null
}
const save = (entries) => sanity.createOrReplace({ _id: BLACKLIST_DOC_ID, _type: 'writerBlacklist', entries })
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim()
const list = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,\n]/)).map(clean).filter(Boolean)

export async function GET(req) {
  if (!ok(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  let entries = await readEntries()
  if (!entries) { entries = SEED_ENTRIES; await save(entries) }
  const events = await sanity.fetch(`*[_type=="writerBlockEvent"] | order(at desc)[0...100]{_id,writer,title,url,where,at}`)
  return Response.json({ ok: true, entries, events })
}

export async function POST(req) {
  if (!ok(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await req.json().catch(() => ({}))
  let entries = (await readEntries()) || SEED_ENTRIES
  const now = new Date().toISOString()
  if (b.action === 'check') {
    const hit = await findBlockedWriter(b.text || '', entries)
    return Response.json({ ok: true, blocked: !!hit, writer: hit?.name || null, cleared: !hit })
  }
  if (b.action === 'add') {
    const name = clean(b.name)
    if (!name) return Response.json({ error: 'Name required' }, { status: 400 })
    if (entries.some((e) => clean(e.name).toLowerCase() === name.toLowerCase())) return Response.json({ error: 'Already on the list' }, { status: 409 })
    entries = [...entries, { _key: key(), name, aliases: list(b.aliases), reason: clean(b.reason), type: b.type === 'source' ? 'source' : 'writer', status: 'blocked', addedAt: now, addedBy: 'admin' }]
  } else if (b.action === 'update') {
    entries = entries.map((e) => e._key === b.id ? { ...e, name: clean(b.name) || e.name, aliases: list(b.aliases), reason: clean(b.reason) } : e)
  } else if (b.action === 'clear' || b.action === 'block') {
    entries = entries.map((e) => e._key === b.id ? { ...e, status: b.action === 'clear' ? 'cleared' : 'blocked', ...(b.action === 'clear' ? { clearedAt: now } : { addedAt: now }) } : e)
  } else if (b.action === 'remove') {
    entries = entries.filter((e) => e._key !== b.id)
  } else if (b.action === 'clear-log') {
    const ids = await sanity.fetch(`*[_type=="writerBlockEvent"]._id`)
    for (const id of ids) await sanity.delete(id)
    return Response.json({ ok: true })
  } else return Response.json({ error: 'Unknown action' }, { status: 400 })
  await save(entries)
  return Response.json({ ok: true, entries })
}

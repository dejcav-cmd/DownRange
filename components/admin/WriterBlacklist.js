'use client'
import { useState, useEffect, useCallback } from 'react'

const MONO = "'IBM Plex Mono',monospace"
const box = { background: 'var(--bg2,#111318)', border: '1px solid var(--border,#1F2428)', padding: 16, marginBottom: 16 }
const inp = { width: '100%', background: 'var(--bg,#09090B)', border: '1px solid var(--border-mid,#2A2F38)', color: 'var(--text,#F0EDE6)', padding: '8px 10px', fontFamily: MONO, fontSize: 12, boxSizing: 'border-box' }
const btn = (c) => ({ background: 'transparent', border: `1px solid ${c}`, color: c, padding: '5px 10px', fontFamily: MONO, fontSize: 11, cursor: 'pointer', marginRight: 6 })

export default function WriterBlacklist({ adminKey }) {
  const [entries, setEntries] = useState([])
  const [events, setEvents] = useState([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ name: '', aliases: '', reason: '' })
  const [edit, setEdit] = useState(null)
  const [test, setTest] = useState({ text: '', result: null })

  const call = useCallback(async (method, body) => {
    const r = await fetch('/api/admin/writer-blacklist', { method, headers: { 'x-admin-key': adminKey, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    return { status: r.status, data: await r.json().catch(() => ({})) }
  }, [adminKey])

  const load = useCallback(async () => {
    const { data } = await call('GET')
    if (data.ok) { setEntries(data.entries || []); setEvents(data.events || []) } else setMsg(data.error || 'Could not load')
  }, [call])
  useEffect(() => { load() }, [load])

  const act = async (body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(true); setMsg('')
    const { data } = await call('POST', body)
    setBusy(false)
    if (data.ok) { if (data.entries) setEntries(data.entries); load() } else setMsg(data.error || 'Failed')
    return data
  }
  const add = async () => { const d = await act({ action: 'add', ...form }); if (d?.ok) setForm({ name: '', aliases: '', reason: '' }) }
  const runTest = async () => { const d = await act({ action: 'check', text: test.text }); if (d) setTest((t) => ({ ...t, result: d })) }
  const blocked = entries.filter((e) => e.status !== 'cleared')

  return (
    <div style={{ fontFamily: MONO, color: 'var(--text,#F0EDE6)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted,#9CA3AF)', marginBottom: 16, lineHeight: 1.6 }}>
        Content credited to, written by, or sourced from a blocked writer is never published. Every ingestion feed, the blog writer, the press pipeline and the admin publish routes check this list first. Clearing a writer lets their work through again.
      </div>
      {msg && <div style={{ ...box, borderColor: '#EF4444', color: '#EF4444', fontSize: 12 }}>{msg}</div>}

      <div style={box}>
        <div style={{ fontSize: 12, color: 'var(--gold,#C8922A)', marginBottom: 10 }}>ADD A WRITER</div>
        <div style={{ display: 'grid', gap: 8 }}>
          <input style={inp} placeholder="Full name (e.g. Jane Doe)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input style={inp} placeholder="Other names, handles or author URL slugs, comma separated (optional)" value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} />
          <input style={inp} placeholder="Reason (optional)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <div><button disabled={busy || !form.name.trim()} style={btn('#EF4444')} onClick={add}>BLOCK WRITER</button></div>
        </div>
      </div>

      <div style={box}>
        <div style={{ fontSize: 12, color: 'var(--gold,#C8922A)', marginBottom: 10 }}>BLACKLIST ({blocked.length} blocked, {entries.length - blocked.length} cleared)</div>
        {entries.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-dim,#6B7280)' }}>No writers on the list.</div>}
        {entries.map((e) => (
          <div key={e._key} style={{ borderTop: '1px solid var(--border,#1F2428)', padding: '10px 0' }}>
            {edit?.id === e._key ? (
              <div style={{ display: 'grid', gap: 6 }}>
                <input style={inp} value={edit.name} onChange={(x) => setEdit({ ...edit, name: x.target.value })} />
                <input style={inp} value={edit.aliases} onChange={(x) => setEdit({ ...edit, aliases: x.target.value })} placeholder="aliases, comma separated" />
                <input style={inp} value={edit.reason} onChange={(x) => setEdit({ ...edit, reason: x.target.value })} placeholder="reason" />
                <div><button style={btn('#16A34A')} onClick={async () => { await act({ action: 'update', id: e._key, name: edit.name, aliases: edit.aliases, reason: edit.reason }); setEdit(null) }}>SAVE</button><button style={btn('#9CA3AF')} onClick={() => setEdit(null)}>CANCEL</button></div>
              </div>
            ) : (
              <>
                <div style={{ fontSize: 13 }}>
                  <strong>{e.name}</strong>{' '}
                  <span style={{ fontSize: 10, padding: '2px 6px', border: `1px solid ${e.status === 'cleared' ? '#16A34A' : '#EF4444'}`, color: e.status === 'cleared' ? '#16A34A' : '#EF4444' }}>{e.status === 'cleared' ? 'CLEARED' : 'BLOCKED'}</span>
                </div>
                {(e.aliases || []).length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted,#9CA3AF)', marginTop: 4 }}>Also matches: {e.aliases.join(', ')}</div>}
                {e.reason && <div style={{ fontSize: 11, color: 'var(--text-muted,#9CA3AF)', marginTop: 4 }}>{e.reason}</div>}
                <div style={{ fontSize: 10, color: 'var(--text-dim,#6B7280)', margin: '4px 0 8px' }}>{e.status === 'cleared' ? `Cleared ${e.clearedAt?.slice(0, 10) || ''}` : `Blocked ${e.addedAt?.slice(0, 10) || ''}`}</div>
                <button style={btn('#C8922A')} onClick={() => setEdit({ id: e._key, name: e.name, aliases: (e.aliases || []).join(', '), reason: e.reason || '' })}>EDIT</button>
                {e.status === 'cleared'
                  ? <button style={btn('#EF4444')} onClick={() => act({ action: 'block', id: e._key })}>BLOCK AGAIN</button>
                  : <button style={btn('#16A34A')} onClick={() => act({ action: 'clear', id: e._key }, `Clear ${e.name}? Their work will be publishable again.`)}>CLEAR</button>}
                <button style={btn('#6B7280')} onClick={() => act({ action: 'remove', id: e._key }, `Remove ${e.name} from the list entirely?`)}>REMOVE</button>
              </>
            )}
          </div>
        ))}
      </div>

      <div style={box}>
        <div style={{ fontSize: 12, color: 'var(--gold,#C8922A)', marginBottom: 10 }}>TEST A BYLINE OR TEXT</div>
        <textarea style={{ ...inp, minHeight: 70 }} placeholder="Paste a byline, title or article text to see whether it would be blocked" value={test.text} onChange={(e) => setTest({ text: e.target.value, result: null })} />
        <div style={{ marginTop: 8 }}><button disabled={busy || !test.text.trim()} style={btn('#C8922A')} onClick={runTest}>CHECK</button>
          {test.result && <span style={{ fontSize: 12, color: test.result.blocked ? '#EF4444' : '#16A34A' }}>{test.result.blocked ? `Blocked: matches ${test.result.writer}` : 'Cleared: no blocked writer found'}</span>}</div>
      </div>

      <div style={box}>
        <div style={{ fontSize: 12, color: 'var(--gold,#C8922A)', marginBottom: 10 }}>RECENTLY BLOCKED ({events.length})
          {events.length > 0 && <button style={{ ...btn('#6B7280'), marginLeft: 12 }} onClick={() => act({ action: 'clear-log' }, 'Clear the blocked-attempts log?')}>CLEAR LOG</button>}</div>
        {events.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-dim,#6B7280)' }}>Nothing has been blocked yet.</div>}
        {events.map((ev) => (
          <div key={ev._id} style={{ borderTop: '1px solid var(--border,#1F2428)', padding: '8px 0', fontSize: 11 }}>
            <div>{ev.title || '(untitled)'} <span style={{ color: '#EF4444' }}>· {ev.writer}</span></div>
            <div style={{ color: 'var(--text-dim,#6B7280)' }}>{ev.at?.slice(0, 16).replace('T', ' ')} · {ev.where}{ev.url ? ` · ${ev.url}` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

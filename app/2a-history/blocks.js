'use client'
import { useEffect, useRef, useState } from 'react'
import { Counter, Tilt, fmt, reduced } from './fx'

export function Heading({ n, text, id }) {
  return (
    <h2 id={id} className="hx-h rv"><span className="hx-hn">{n}</span><span>{text}</span></h2>
  )
}

export function Para({ text, lead }) {
  return <p className={'hx-p rv' + (lead ? ' lead' : '')}>{fmt(text)}</p>
}

export function Quote({ text, who, src }) {
  return (
    <figure className="hx-quote rv">
      <blockquote>{text}</blockquote>
      <figcaption><b>{who}</b>{src ? <span> · {src}</span> : null}</figcaption>
    </figure>
  )
}

export function Source({ title, text, cite, note }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'hx-src rv' + (open ? ' open' : '')}>
      <div className="hx-src-tag">PRIMARY SOURCE</div>
      <h4>{title}</h4>
      <p className="hx-src-text">{text}</p>
      <div className="hx-src-cite">{cite}</div>
      {note ? (
        <>
          <button className="hx-link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide context' : 'Read it in context'}</button>
          <div className="hx-src-note" style={{ maxHeight: open ? 600 : 0 }}><p>{fmt(note)}</p></div>
        </>
      ) : null}
    </div>
  )
}

export function Stats({ items }) {
  return (
    <div className="hx-stats rv">
      {items.map((s, i) => (
        <Tilt key={i} className="hx-stat">
          <div className="hx-stat-n"><Counter to={s.n} suffix={s.suffix || ''} prefix={s.prefix || ''} /></div>
          <div className="hx-stat-l">{s.label}</div>
        </Tilt>
      ))}
    </div>
  )
}

export function Timeline({ items, title }) {
  const [i, setI] = useState(0)
  const it = items[i]
  return (
    <div className="hx-tl rv">
      {title ? <div className="hx-box-t">{title}</div> : null}
      <div className="hx-tl-row" role="tablist" aria-label="Timeline">
        {items.map((x, k) => (
          <button key={k} role="tab" aria-selected={k === i} className={'hx-tl-dot' + (k === i ? ' on' : '') + (k < i ? ' past' : '')} onClick={() => setI(k)}>
            <i /><span>{x.y}</span>
          </button>
        ))}
      </div>
      <input type="range" min={0} max={items.length - 1} value={i} onChange={(e) => setI(+e.target.value)} aria-label="Scrub the timeline" className="hx-range" />
      <div className="hx-tl-card" key={i}>
        <div className="hx-tl-y">{it.y}</div>
        <h4>{it.t}</h4>
        <p>{fmt(it.d)}</p>
      </div>
    </div>
  )
}

export function Compare({ title, a, b }) {
  const [side, setSide] = useState('a')
  const cur = side === 'a' ? a : b
  return (
    <div className="hx-cmp rv">
      <div className="hx-box-t">{title}</div>
      <div className="hx-seg">
        <button className={side === 'a' ? 'on' : ''} onClick={() => setSide('a')}>{a.k}</button>
        <button className={side === 'b' ? 'on' : ''} onClick={() => setSide('b')}>{b.k}</button>
      </div>
      <p className="hx-cmp-text" key={side}>{fmt(cur.text)}</p>
    </div>
  )
}

export function Sides({ q, a, b }) {
  const [s, setS] = useState('a')
  const cur = s === 'a' ? a : b
  return (
    <div className="hx-sides rv">
      <div className="hx-box-t">BOTH SIDES</div>
      <h4>{q}</h4>
      <div className="hx-seg">
        <button className={s === 'a' ? 'on' : ''} onClick={() => setS('a')}>{a.who}</button>
        <button className={s === 'b' ? 'on' : ''} onClick={() => setS('b')}>{b.who}</button>
      </div>
      <p key={s} className="hx-cmp-text">{fmt(cur.text)}</p>
    </div>
  )
}

export function Flip({ items }) {
  const [open, setOpen] = useState({})
  return (
    <div className="hx-flips rv">
      {items.map((it, i) => (
        <button key={i} className={'hx-flip' + (open[i] ? ' on' : '')} onClick={() => setOpen({ ...open, [i]: !open[i] })} aria-pressed={!!open[i]}>
          <span className="hx-flip-k">{open[i] ? 'THE RECORD' : 'COMMON CLAIM'}</span>
          <span className="hx-flip-t">{fmt(open[i] ? it.fact : it.myth)}</span>
          <span className="hx-flip-h">{open[i] ? 'tap to flip back' : 'tap to check it'}</span>
        </button>
      ))}
    </div>
  )
}

export function Callout({ kind = 'takeaway', title, text }) {
  const label = { takeaway: 'KEY TAKEAWAY', note: 'NOTE', fact: 'FACT CHECK', analysis: 'ANALYSIS', warn: 'READ CAREFULLY' }[kind] || 'NOTE'
  return (
    <aside className={'hx-call rv k-' + kind}>
      <div className="hx-call-k">{label}{title ? ' · ' + title : ''}</div>
      <p>{fmt(text)}</p>
    </aside>
  )
}

export function Bars({ title, note, items, max }) {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  const top = max || Math.max(...items.map((x) => x.v))
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduced() || !('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className="hx-bars rv" ref={ref}>
      <div className="hx-box-t">{title}</div>
      {items.map((x, i) => (
        <div key={i} className="hx-bar">
          <div className="hx-bar-l">{x.label}</div>
          <div className="hx-bar-track"><div className="hx-bar-fill" style={{ width: on ? Math.max(2, (x.v / top) * 100) + '%' : '0%', transitionDelay: i * 90 + 'ms' }} /></div>
          <div className="hx-bar-v">{x.show || x.v.toLocaleString('en-US')}</div>
        </div>
      ))}
      {note ? <div className="hx-note">{note}</div> : null}
    </div>
  )
}

export function Checklist({ title, items, storeKey }) {
  const [done, setDone] = useState({})
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem('hx-' + storeKey) || '{}'); if (v && typeof v === 'object') setDone(v) } catch (e) {} }, [storeKey])
  const toggle = (i) => { const n = { ...done, [i]: !done[i] }; setDone(n); try { localStorage.setItem('hx-' + storeKey, JSON.stringify(n)) } catch (e) {} }
  const count = items.filter((_, i) => done[i]).length
  const pct = Math.round((count / items.length) * 100)
  return (
    <div className="hx-check rv">
      <div className="hx-box-t">{title}</div>
      <div className="hx-meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + '%' }} /><b>{count} of {items.length} done</b></div>
      {items.map((it, i) => (
        <button key={i} className={'hx-ck' + (done[i] ? ' on' : '')} onClick={() => toggle(i)} aria-pressed={!!done[i]}>
          <span className="hx-box">{done[i] ? '✓' : ''}</span>
          <span><b>{it.h}</b><em>{fmt(it.d)}</em></span>
        </button>
      ))}
      {count === items.length ? <div className="hx-win">That is a complete plan. Now do the first one this week.</div> : null}
    </div>
  )
}

export function Quiz({ items, title = 'Check what you learned' }) {
  const [ans, setAns] = useState({})
  const score = items.filter((q, i) => ans[i] === q.a).length
  const all = Object.keys(ans).length === items.length
  return (
    <div className="hx-quiz rv">
      <div className="hx-box-t">{title}</div>
      {items.map((q, i) => (
        <div key={i} className="hx-q">
          <h4>{i + 1}. {q.q}</h4>
          <div className="hx-opts">
            {q.opts.map((o, k) => {
              const picked = ans[i] === k
              const show = ans[i] !== undefined
              const cls = show ? (k === q.a ? ' right' : picked ? ' wrong' : ' dim') : ''
              return <button key={k} disabled={show} className={'hx-opt' + cls} onClick={() => setAns({ ...ans, [i]: k })}>{o}</button>
            })}
          </div>
          {ans[i] !== undefined ? <p className="hx-why">{ans[i] === q.a ? 'Correct. ' : 'Not quite. '}{fmt(q.why)}</p> : null}
        </div>
      ))}
      {all ? <div className="hx-score">You scored {score} of {items.length}.{score === items.length ? ' Perfect.' : ' Read the sections above again and try once more.'}<button className="hx-link" onClick={() => setAns({})}>Retake</button></div> : null}
    </div>
  )
}

export function Terms({ items }) {
  const [o, setO] = useState(null)
  return (
    <div className="hx-terms rv">
      <div className="hx-box-t">KEY TERMS</div>
      {items.map((t, i) => (
        <div key={i} className={'hx-term' + (o === i ? ' on' : '')}>
          <button onClick={() => setO(o === i ? null : i)} aria-expanded={o === i}>{t.term}<i>{o === i ? '−' : '+'}</i></button>
          <div style={{ maxHeight: o === i ? 300 : 0 }}><p>{fmt(t.def)}</p></div>
        </div>
      ))}
    </div>
  )
}

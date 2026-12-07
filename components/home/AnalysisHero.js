'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

const sized = (u, w) => (u && u.includes('cdn.sanity.io') ? u + (u.includes('?') ? '&' : '?') + `w=${w}&auto=format&q=80` : u)

function ago(iso) {
  const d = Math.max(0, Date.now() - new Date(iso).getTime())
  const h = Math.floor(d / 3600000)
  if (h < 1) return 'just now'
  if (h < 24) return h + 'h ago'
  const days = Math.floor(h / 24)
  return days + (days === 1 ? ' day ago' : ' days ago')
}

export default function AnalysisHero({ items }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reduce, setReduce] = useState(false)
  const n = items.length
  const timer = useRef(null)

  useEffect(() => {
    try { setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch {}
  }, [])
  useEffect(() => {
    if (n < 2 || paused || reduce) return
    timer.current = setInterval(() => setI(x => (x + 1) % n), 7000)
    return () => clearInterval(timer.current)
  }, [n, paused, reduce])

  if (!n) return null
  const go = (k) => setI(((k % n) + n) % n)

  return (
    <section className="hr-sec ah" aria-labelledby="hr-analysis" aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
      <style>{`
.ah-stage{position:relative;min-height:460px;background:var(--bg3);border:1px solid var(--border);overflow:hidden}
.ah-slide{position:absolute;inset:0;display:block;color:var(--text);text-decoration:none;opacity:0;visibility:hidden;transition:opacity .6s ease,visibility .6s}
.ah-slide.on{opacity:1;visibility:visible}
.ah-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ah-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,9,11,.05) 30%,rgba(9,9,11,.94) 100%)}
.ah-copy{position:absolute;left:0;right:0;bottom:0;padding:22px 24px 26px;display:flex;flex-direction:column;gap:9px;max-width:860px}
.ah-tag{align-self:flex-start;font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;background:rgba(9,9,11,.82);color:var(--gold);border:1px solid var(--gold-dim);padding:3px 8px}
.ah-h{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:clamp(28px,4vw,46px);line-height:1.04;margin:0;color:#fff}
.ah-sum{font-size:14.5px;line-height:1.5;color:#d4d4d8;margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ah-meta{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--text-muted)}
.ah-arrows{position:absolute;top:14px;right:14px;display:flex;gap:6px;z-index:3}
.ah-arrows button{width:34px;height:34px;background:rgba(9,9,11,.75);color:var(--text);border:1px solid var(--border-mid);cursor:pointer;font-size:16px}
.ah-arrows button:hover{border-color:var(--gold);color:var(--gold)}
.ah-bar{position:absolute;left:0;bottom:0;height:3px;background:var(--gold);z-index:3;width:0}
.ah-bar.run{animation:ahbar 7s linear forwards}
@keyframes ahbar{from{width:0}to{width:100%}}
.ah-layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:16px;margin-bottom:18px}
.ah-list{list-style:none;margin:0;padding:0;background:var(--bg2);border:1px solid var(--border);display:flex;flex-direction:column}
.ah-list li{flex:1;display:flex}
.ah-list li+li{border-top:1px solid var(--border)}
.ah-item{display:flex;gap:10px;align-items:center;width:100%;padding:10px 12px;background:transparent;border:0;border-left:3px solid transparent;color:var(--text);text-align:left;cursor:pointer;font:inherit}
.ah-item:hover{background:var(--bg3)}
.ah-item.on{border-left-color:var(--gold);background:var(--bg3)}
.ah-item img{flex:0 0 84px;width:84px;height:60px;object-fit:cover;background:var(--bg3)}
.ah-ih{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:16px;line-height:1.15;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ah-im{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--text-dim);display:block;margin-top:3px}
@media(max-width:860px){.ah-layout{grid-template-columns:1fr}.ah-stage{min-height:340px}.ah-copy{padding:16px}.ah-item img{flex-basis:64px;width:64px;height:48px}}
@media(prefers-reduced-motion:reduce){.ah-slide{transition:none}.ah-bar{display:none}}
`}</style>
      <div className="container">
        <div className="hr-head">
          <div>
            <h2 className="hr-title" id="hr-analysis">DownRange <span>Analysis</span></h2>
            <div className="hr-sub">What the news means for gun owners, from the Intel Desk</div>
          </div>
          <Link href="/blog" className="hr-all">All analysis →</Link>
        </div>
        <div className="ah-layout">
          <div className="ah-stage" aria-live={paused || reduce ? 'polite' : 'off'}>
            {items.map((a, k) => (
              <Link key={a._id} href={a.href} className={'ah-slide' + (k === i ? ' on' : '')}
                aria-hidden={k === i ? 'false' : 'true'} tabIndex={k === i ? 0 : -1}
                aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}>
                <img src={sized(a.image, k === 0 ? 1400 : 1200)} alt={a.title}
                  loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'auto'} decoding="async" />
                <div className="ah-shade" />
                <div className="ah-copy">
                  <span className="ah-tag">{a.tag}</span>
                  <h3 className="ah-h">{a.title}</h3>
                  {a.summary ? <p className="ah-sum">{a.summary}</p> : null}
                  <div className="ah-meta">{ago(a.publishedAt)} · DownRange Co. Intel Desk</div>
                </div>
              </Link>
            ))}
            {n > 1 ? (
              <div className="ah-arrows">
                <button type="button" aria-label="Previous story" onClick={() => go(i - 1)}>‹</button>
                <button type="button" aria-label="Next story" onClick={() => go(i + 1)}>›</button>
              </div>
            ) : null}
            {n > 1 && !reduce ? <div key={i + ':' + paused} className={'ah-bar' + (paused ? '' : ' run')} /> : null}
          </div>
          <ol className="ah-list" aria-label="Analysis stories">
            {items.map((a, k) => (
              <li key={a._id}>
                <button type="button" className={'ah-item' + (k === i ? ' on' : '')} onClick={() => go(k)} aria-current={k === i ? 'true' : undefined}>
                  <img src={sized(a.image, 300)} alt="" loading="lazy" decoding="async" />
                  <span>
                    <span className="ah-ih">{a.title}</span>
                    <span className="ah-im">{a.tag} · {ago(a.publishedAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

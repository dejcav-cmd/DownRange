'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useReveal, useProgress, Embers } from './fx'
import { CSS } from './styles'

export default function Hub({ chapters, parts, hero, releasedCount, total }) {
  const p = useProgress()
  const firstOpen = Math.max(0, chapters.findIndex((c) => !c.released) - 1)
  const [sel, setSel] = useState(firstOpen < 0 ? 0 : firstOpen)
  useReveal()
  const cur = chapters[sel]
  const pct = Math.round((releasedCount / total) * 100)
  const startHref = chapters[0].href

  return (
    <div className="hx">
      <style>{CSS}</style>
      <div className="hx-prog" style={{ transform: 'scaleX(' + p.toFixed(4) + ')' }} aria-hidden="true" />
      <header className="hx-hub-hero">
        {hero ? <img className="hx-hero-img" src={hero.url} alt="" /> : null}
        <div className="hx-hero-shade" />
        <Embers />
        <div className="hx-wrap hx-hero-in">
          <div className="hx-kick">DOWNRANGE EDUCATION · A SERIES IN {total} CHAPTERS</div>
          <h1>2A History: From 1689 to Today</h1>
          <p className="hx-dek">How the right to keep and bear arms was born, fought over, written into law and decided in court. Primary sources, both sides of every dispute, and a plan for what you can do now. A new chapter every three days.</p>
          <div className="hx-hub-cta">
            <Link href={startHref} className="hx-btn pri">Start with Chapter 1</Link>
            <a href="#chapters" className="hx-btn sec">See all chapters</a>
          </div>
          <div className="hx-meta" style={{ marginTop: 22 }}><span>{releasedCount} of {total} chapters published</span><span>DownRange Co. Intel Desk</span></div>
        </div>
      </header>

      <section className="hx-sec" aria-label="Series timeline">
        <div className="hx-wrap">
          <h2 className="rv">The whole story on one line</h2>
          <p className="sub rv">Tap any chapter on the line. Gold chapters are published. Grey ones are scheduled.</p>
          <div className="hx-era rv">
            <div className="hx-era-line">
              <div className="hx-era-fill" style={{ width: pct + '%' }} />
              {chapters.map((c, i) => (
                <button key={c.n} className={'hx-pin' + (c.released ? ' rel' : '') + (i === sel ? ' on' : '')} style={{ left: (i / (chapters.length - 1)) * 100 + '%' }} onClick={() => setSel(i)} aria-label={'Chapter ' + c.n + ': ' + c.label}>
                  <span>{i % 2 === 0 || chapters.length < 9 ? c.eraLabel : ''}</span>
                </button>
              ))}
            </div>
            <div className="hx-era-card" key={sel}>
              <div>
                <div className="hx-kick" style={{ marginBottom: 6 }}>CHAPTER {String(cur.n).padStart(2, '0')} · {cur.label.toUpperCase()}</div>
                <h3>{cur.title}</h3>
                <p>{cur.dek}</p>
              </div>
              {cur.released ? <Link className="hx-btn pri" href={cur.href}>Read</Link> : <div className="hx-card-f" style={{ color: '#9CA3AF' }}>Publishes {cur.dateLabel}</div>}
            </div>
          </div>
        </div>
      </section>

      <section className="hx-sec" id="chapters">
        <div className="hx-wrap">
          {parts.map((part) => (
            <div key={part.id} className="hx-part rv">
              <div className="hx-part-h"><b>PART {part.id}</b><h3>{part.name}</h3><span>{part.range}</span></div>
              <p className="b">{part.blurb}</p>
              <div className="hx-grid">
                {chapters.filter((c) => c.part === part.id).map((c) => {
                  const inner = (
                    <>
                      <div className="hx-card-img">{c.img ? <img src={c.img} alt="" loading="lazy" /> : null}<span className="hx-card-n">CH {String(c.n).padStart(2, '0')}</span>{!c.released ? <span className="hx-lock" aria-hidden="true">🔒</span> : null}</div>
                      <div className="hx-card-b"><h4>{c.title}</h4><p>{c.dek}</p><div className="hx-card-f">{c.released ? c.readMin + ' min read →' : 'Publishes ' + c.dateLabel}</div></div>
                    </>
                  )
                  return c.released
                    ? <Link key={c.n} href={c.href} className="hx-card">{inner}</Link>
                    : <div key={c.n} className="hx-card locked" aria-disabled="true">{inner}</div>
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="hx-sec">
        <div className="hx-wrap">
          <h2 className="rv">How we write this series</h2>
          <p className="sub rv">This is education, not a slogan. Every chapter follows the same rules.</p>
          <div className="hx-method rv">
            <div><b>PRIMARY SOURCES</b><p>Constitutional text, founding-era writings and court opinions, quoted briefly and linked, so you can read them yourself.</p></div>
            <div><b>BOTH SIDES, ATTRIBUTED</b><p>Where historians and courts disagree, we show each side in its own words and label our own analysis as analysis.</p></div>
            <div><b>FACT-CHECKED</b><p>Dates, numbers and quotes are checked against the sources listed at the bottom of every chapter. Errors get corrected.</p></div>
            <div><b>REAL IMAGES</b><p>Every picture is a real historical document, painting or photograph in the public domain or under an open license, with a credit.</p></div>
          </div>
        </div>
      </section>
    </div>
  )
}

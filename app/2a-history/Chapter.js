'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useReveal, useProgress, Embers } from './fx'
import { Heading, Para, Quote, Source, Stats, Timeline, Compare, Sides, Flip, Callout, Bars, Checklist, Quiz, Terms } from './blocks'
import { CSS } from './styles'

function Block({ b, slug }) {
  switch (b.t) {
    case 'h': return <Heading n={b.n} text={b.text} id={'s' + b.n} />
    case 'p': return <Para text={b.text} lead={b.lead} />
    case 'quote': return <Quote {...b} />
    case 'source': return <Source {...b} />
    case 'stats': return <Stats items={b.items} />
    case 'timeline': return <Timeline items={b.items} title={b.title} />
    case 'compare': return <Compare {...b} />
    case 'sides': return <Sides {...b} />
    case 'flip': return <Flip items={b.items} />
    case 'callout': return <Callout {...b} />
    case 'bars': return <Bars {...b} />
    case 'checklist': return <Checklist {...b} storeKey={slug} />
    case 'quiz': return <Quiz {...b} />
    case 'terms': return <Terms {...b} />
    case 'fig': return b.img ? (
      <figure className="hx-fig rv"><img src={b.img.url} alt={b.alt || ''} loading="lazy" /><figcaption>{b.caption} <span>{b.img.credit}</span></figcaption></figure>
    ) : null
    default: return null
  }
}

export default function Chapter({ ch, content, hero, prev, next, total, url, all = [] }) {
  const p = useProgress()
  const [active, setActive] = useState('')
  const [copied, setCopied] = useState(false)
  const heroRef = useRef(null)
  useReveal()
  const heads = content.blocks.filter((b) => b.t === 'h')

  useEffect(() => {
    const els = heads.map((h) => document.getElementById('s' + h.n)).filter(Boolean)
    if (!els.length || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }), { rootMargin: '-30% 0px -60% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [heads.length])

  useEffect(() => {
    const el = heroRef.current
    if (!el || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    const f = () => el.style.setProperty('--py', (Math.min(window.scrollY, 900) * 0.2).toFixed(1) + 'px')
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])

  const enc = encodeURIComponent
  const copy = () => { try { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch (e) {} }

  return (
    <div className="hx">
      <style>{CSS}</style>
      <div className="hx-prog" style={{ transform: 'scaleX(' + p.toFixed(4) + ')' }} aria-hidden="true" />
      <header className={'hx-hero' + (hero && hero.portrait ? ' portrait' : '')} ref={heroRef}>
        {hero ? <img className="hx-hero-img" src={hero.url} alt="" /> : null}
        <div className="hx-hero-shade" />
        <Embers />
        {hero && hero.portrait ? <div className="hx-hero-card"><img src={hero.url} alt={ch.title} /></div> : null}
        <div className="hx-wrap hx-hero-in">
          <nav className="hx-crumb" aria-label="Breadcrumb"><Link href="/2a-history">2A History</Link><span>/</span><span>Chapter {ch.n} of {total}</span></nav>
          <div className="hx-kick">CHAPTER {String(ch.n).padStart(2, '0')} · {ch.label.toUpperCase()}</div>
          <h1>{ch.title}</h1>
          <p className="hx-dek">{ch.dek}</p>
          <div className="hx-meta"><span>DownRange Co. Intel Desk</span><span>{ch.readMin} min read</span><span>{ch.dateLabel}</span></div>
        </div>
      </header>

      <div className="hx-wrap hx-body">
        <aside className="hx-toc" aria-label="In this chapter">
          <div className="hx-toc-t">IN THIS CHAPTER</div>
          {heads.map((h) => (
            <a key={h.n} href={'#s' + h.n} className={active === 's' + h.n ? 'on' : ''}><i>{h.n}</i>{h.text}</a>
          ))}
        </aside>
        <article className="hx-art">
          {content.blocks.map((b, i) => <Block key={i} b={b} slug={ch.slug} />)}

          <section className="hx-end rv">
            <div className="hx-box-t">SOURCES AND FURTHER READING</div>
            <ol>{content.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.t}</a> : s.t}</li>)}</ol>
            {hero && hero.credit ? <p className="hx-credit">Image: {hero.credit}</p> : null}
            <p className="hx-credit">Reviewed by the DownRange Co. Intel Desk against the primary sources listed. Analysis is labeled as analysis. If you find an error, write to us through the contact page and we will correct it.</p>
          </section>

          <div className="hx-share rv">
            <span>Share this chapter</span>
            <a href={'https://twitter.com/intent/tweet?text=' + enc(ch.title) + '&url=' + enc(url)} target="_blank" rel="noopener noreferrer">X</a>
            <a href={'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)} target="_blank" rel="noopener noreferrer">Facebook</a>
            <a href={'https://bsky.app/intent/compose?text=' + enc(ch.title + ' ' + url)} target="_blank" rel="noopener noreferrer">Bluesky</a>
            <button onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
          </div>

          <nav className="hx-pn rv" aria-label="Chapters">
            {prev ? <Link href={prev.href} className="hx-pn-a"><small>← Previous · Chapter {prev.n}</small><b>{prev.title}</b></Link> : <span />}
            {next ? (next.released
              ? <Link href={next.href} className="hx-pn-a r"><small>Next · Chapter {next.n} →</small><b>{next.title}</b></Link>
              : <div className="hx-pn-a r soon"><small>Next · Chapter {next.n}</small><b>{next.title}</b><em>Publishes {next.dateLabel}</em></div>) : <Link href="/2a-history" className="hx-pn-a r"><small>You finished the series</small><b>Back to the 2A History hub</b></Link>}
          </nav>
        </article>
      </div>

      <div className="hx-bar" role="navigation" aria-label="Series navigation">
        {prev ? <Link href={prev.href} className="hx-bar-a" aria-label={'Previous chapter: ' + prev.title}>← <span>Ch {prev.n}</span></Link> : <span className="hx-bar-a off">←</span>}
        <details className="hx-bar-m">
          <summary>Chapter {ch.n} of {total} · All chapters ▴</summary>
          <ol>
            <li><Link href="/2a-history">2A History hub</Link></li>
            {all.map((c) => (
              <li key={c.n} className={c.n === ch.n ? 'on' : ''}>
                {c.released
                  ? <Link href={c.href}><i>{c.n}</i>{c.title}</Link>
                  : <span className="soon"><i>{c.n}</i>{c.title}<em>{c.dateLabel}</em></span>}
              </li>
            ))}
          </ol>
        </details>
        {next && next.released ? <Link href={next.href} className="hx-bar-a" aria-label={'Next chapter: ' + next.title}><span>Ch {next.n}</span> →</Link> : <span className="hx-bar-a off">{next ? 'Soon' : '→'}</span>}
      </div>
    </div>
  )
}

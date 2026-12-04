'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { CLAUSES, CLAUSE_WORDS, TIMELINE, WEB, QUOTES, SOURCES, URL, TITLE, DEK, DOC_FACTS, DRAFT, TODAY, PLEDGE } from './content'

const AMENDMENT = "A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed."

function useReveal() {
  useEffect(() => {
    const root = document.querySelector('.sa')
    if (!root) return
    root.classList.add('js')
    const els = root.querySelectorAll('.rv')
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    els.forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [])
}

function useProgress(setP) {
  useEffect(() => {
    const on = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [setP])
}

function Embers() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = c.getContext('2d')
    let w = 0, h = 0, raf = 0, parts = []
    const size = () => { const r = c.getBoundingClientRect(); w = c.width = r.width; h = c.height = r.height }
    size()
    const make = () => ({ x: Math.random() * w, y: h + Math.random() * 40, r: Math.random() * 1.8 + 0.4, vy: Math.random() * 0.5 + 0.2, vx: (Math.random() - 0.5) * 0.3, a: Math.random() * 0.6 + 0.2, ph: Math.random() * 6 })
    const N = w < 600 ? 28 : 60
    for (let i = 0; i < N; i++) { const p = make(); p.y = Math.random() * h; parts.push(p) }
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      parts.forEach((p, i) => {
        p.y -= p.vy; p.x += p.vx + Math.sin(p.ph += 0.02) * 0.25
        if (p.y < -10) parts[i] = make()
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fillStyle = 'rgba(229,168,58,' + (p.a * Math.min(1, p.y / (h * 0.5))).toFixed(3) + ')'
        ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(229,168,58,0.8)'
        ctx.fill()
      })
      raf = requestAnimationFrame(tick)
    }
    tick()
    window.addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="sa-embers" aria-hidden="true" />
}

function Counter({ to, suffix = '', dur = 1600 }) {
  const [v, setV] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let started = false
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting || started) return
      started = true
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(to); return }
      const t0 = performance.now()
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur)
        setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [to, dur])
  return <span ref={ref}>{v.toLocaleString('en-US')}{suffix}</span>
}

function Typewriter({ text }) {
  const [n, setN] = useState(text.length)
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let started = false
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting || started) return
      started = true
      setN(0)
      let i = 0
      const id = setInterval(() => { i += 2; setN(Math.min(text.length, i)); if (i >= text.length) clearInterval(id) }, 28)
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [text])
  return (
    <p ref={ref} className="sa-type" aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}<i className={'sa-caret' + (n >= text.length ? ' done' : '')} /></span>
    </p>
  )
}

function Tilt({ children, className }) {
  const ref = useRef(null)
  const move = (e) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = 'perspective(900px) rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg) translateZ(0)'
    el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(0) + '%')
    el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(0) + '%')
  }
  const leave = () => { if (ref.current) ref.current.style.transform = '' }
  return <div ref={ref} className={'sa-tilt ' + (className || '')} onMouseMove={move} onMouseLeave={leave}>{children}</div>
}

function ClauseExplorer() {
  const [i, setI] = useState(0)
  const c = CLAUSES[i]
  return (
    <div className="sa-card sa-clauses rv">
      <div className="sa-kicker">Interactive · tap each phrase</div>
      <p className="sa-amend" role="tablist" aria-label="Clauses of the Second Amendment">
        {CLAUSES.map((cl, k) => (
          <button key={cl.id} role="tab" aria-selected={k === i} className={'sa-tok' + (k === i ? ' on' : '')} onClick={() => setI(k)}>
            {cl.text}<sup>{CLAUSE_WORDS[k]}</sup>
          </button>
        ))}
      </p>
      <div className="sa-clause-body" key={c.id}>
        <h4>{c.label}</h4>
        {c.body.map((t, k) => <p key={k}>{t}</p>)}
      </div>
      <div className="sa-count">Words: {CLAUSE_WORDS.join(' + ')} = <b>{CLAUSE_WORDS.reduce((a, b) => a + b, 0)}</b></div>
    </div>
  )
}

function ArmsVsArmy() {
  return (
    <div className="sa-card sa-bars rv">
      <div className="sa-kicker">Madison's arithmetic: Federalist 46</div>
      <div className="sa-bar-row">
        <div className="sa-bar-label">Regular army (Madison's estimate)</div>
        <div className="sa-bar"><span className="fill army" style={{ '--w': '5.5%' }} /><b><Counter to={30000} /></b></div>
      </div>
      <div className="sa-bar-row">
        <div className="sa-bar-label">Armed citizens in the militia</div>
        <div className="sa-bar"><span className="fill mil" style={{ '--w': '100%' }} /><b>~<Counter to={500000} /></b></div>
      </div>
      <p className="sa-bars-note">Madison reckoned that even a regular army of 25,000 to 30,000 would face a militia of nearly half a million citizens with arms in their hands. His point: a federal army could not simply overpower a people organized that way.</p>
    </div>
  )
}

function RightsWeb() {
  const [sel, setSel] = useState('a1')
  const cur = WEB.find(w => w.id === sel)
  const R = 38
  return (
    <div className="sa-card sa-web rv">
      <div className="sa-kicker">Interactive · tap an amendment</div>
      <div className="sa-web-grid">
        <div className="sa-web-map" role="group" aria-label="Amendments connected to the Second Amendment">
          <svg viewBox="0 0 100 100" className="sa-web-lines" aria-hidden="true">
            {WEB.map(w => {
              const a = (w.angle * Math.PI) / 180
              const x = 50 + R * Math.cos(a), y = 50 + R * Math.sin(a)
              return <line key={w.id} x1="50" y1="50" x2={x} y2={y} className={w.id === sel ? 'hot' : ''} />
            })}
          </svg>
          <div className="sa-web-core"><span>II</span></div>
          {WEB.map(w => {
            const a = (w.angle * Math.PI) / 180
            return (
              <button key={w.id} className={'sa-node' + (w.id === sel ? ' on' : '')} style={{ left: (50 + R * Math.cos(a)) + '%', top: (50 + R * Math.sin(a)) + '%' }} onClick={() => setSel(w.id)} aria-pressed={w.id === sel}>
                {w.short}
              </button>
            )
          })}
        </div>
        <div className="sa-web-detail" key={cur.id}>
          <div className="sa-chip">{cur.name}</div>
          <h4>{cur.claim}</h4>
          <p>{cur.body}</p>
        </div>
      </div>
    </div>
  )
}

function TimelineScrub() {
  const [i, setI] = useState(0)
  const t = TIMELINE[i]
  return (
    <div className="sa-card sa-time rv">
      <div className="sa-kicker">Interactive · drag through 337 years</div>
      <div className="sa-year" aria-live="polite">{t.year}</div>
      <input type="range" min={0} max={TIMELINE.length - 1} step={1} value={i} onChange={e => setI(parseInt(e.target.value, 10))} aria-label="Timeline year" className="sa-range" />
      <div className="sa-ticks" aria-hidden="true">
        {TIMELINE.map((x, k) => <button key={x.year} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => setI(k)} tabIndex={-1}>{x.year}</button>)}
      </div>
      <div className="sa-time-body" key={t.year}>
        <div className="sa-chip">{t.tag}</div>
        <h4>{t.title}</h4>
        <p>{t.body}</p>
      </div>
    </div>
  )
}


function DocFigure({ img }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const k = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open])
  if (!img) return null
  return (
    <figure className="sa-doc rv">
      <div className="sa-doc-grid">
        <button className="sa-doc-img" onClick={() => setOpen(true)} aria-label="Enlarge the original Bill of Rights">
          <img src={img.url} alt="The engrossed original of the Bill of Rights, the twelve articles Congress sent to the states in 1789, held by the National Archives" loading="lazy" />
          <span>Tap to enlarge</span>
        </button>
        <figcaption>
          <div className="sa-kicker">The original · National Archives</div>
          <h4>The page the states ratified</h4>
          <p>This is the engrossed Bill of Rights, the handwritten copy of the twelve articles Congress sent to the states. The Second Amendment is on it as the fourth article.</p>
          <dl>
            {DOC_FACTS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
          </dl>
          <small>Public-domain scan via Wikimedia Commons. Surviving copies differ in capitalization and punctuation, which is part of why the exact text has been argued over.</small>
        </figcaption>
      </div>
      {open && (
        <div className="sa-lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <img src={img.url} alt="The original Bill of Rights, enlarged" />
          <button aria-label="Close" onClick={() => setOpen(false)}>Close</button>
        </div>
      )}
    </figure>
  )
}

function DraftCompare() {
  const [which, setWhich] = useState('madison')
  const d = DRAFT[which]
  return (
    <div className="sa-card sa-draft rv">
      <div className="sa-kicker">Interactive · from first draft to final text</div>
      <div className="sa-seg" role="tablist">
        {['madison', 'final'].map(k => (
          <button key={k} role="tab" aria-selected={which === k} className={which === k ? 'on' : ''} onClick={() => setWhich(k)}>
            {DRAFT[k].label}<small>{DRAFT[k].date}</small>
          </button>
        ))}
      </div>
      <p className="sa-draft-text" key={which}>{d.text}</p>
      <div className="sa-changes">
        <h4>What changed between the two</h4>
        <ul>
          {DRAFT.changes.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}
        </ul>
      </div>
    </div>
  )
}

function Pledge() {
  const [on, setOn] = useState([false, false, false, false])
  const n = on.filter(Boolean).length
  const C = 2 * Math.PI * 52
  return (
    <div className="sa-card sa-pledge rv">
      <div className="sa-kicker">Interactive · make it yours</div>
      <div className="sa-pledge-grid">
        <div className={'sa-ring' + (n === 4 ? ' full' : '')} aria-live="polite">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" className="bg" />
            <circle cx="60" cy="60" r="52" className="fg" strokeDasharray={C} strokeDashoffset={C * (1 - n / 4)} />
          </svg>
          <div><b>{n}/4</b><span>{n === 4 ? 'Guardian' : 'commitments'}</span></div>
        </div>
        <ul className="sa-pledge-list">
          {PLEDGE.map(([t, d], i) => (
            <li key={t}>
              <label className={on[i] ? 'on' : ''}>
                <input type="checkbox" checked={on[i]} onChange={() => setOn(o => o.map((v, k) => k === i ? !v : v))} />
                <span className="box" aria-hidden="true" />
                <span><b>{t}.</b> {d}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      {n === 4 && <p className="sa-pledge-done">Four for four. You are a guardian of the right, and that is what keeps it alive.</p>}
    </div>
  )
}

export default function Experience({ images }) {
  const [p, setP] = useState(0)
  const [copied, setCopied] = useState(false)
  const heroRef = useRef(null)
  useReveal()
  useProgress(setP)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const onMove = (e) => {
      const r = hero.getBoundingClientRect()
      hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%')
      hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%')
    }
    const onScroll = () => {
      if (reduce) return
      const y = Math.min(window.scrollY, 900)
      hero.style.setProperty('--py', (y * 0.22).toFixed(1) + 'px')
      hero.style.setProperty('--fade', Math.max(0, 1 - y / 700).toFixed(3))
    }
    hero.addEventListener('mousemove', onMove)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => { hero.removeEventListener('mousemove', onMove); window.removeEventListener('scroll', onScroll) }
  }, [])

  const copy = useCallback(() => {
    try { navigator.clipboard.writeText(URL); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch (e) {}
  }, [])
  const enc = encodeURIComponent

  return (
    <div className="sa">
      <style>{CSS}</style>
      <div className="sa-progress" style={{ transform: 'scaleX(' + p + ')' }} aria-hidden="true" />

      <header className="sa-hero" ref={heroRef}>
        <img className="sa-hero-img" src={images.hero.url} alt="John Trumbull's painting of the Declaration of Independence: the Committee of Five presents its draft to the Continental Congress in Philadelphia" fetchPriority="high" />
        <div className="sa-hero-shade" />
        <div className="sa-hero-spot" />
        <Embers />
        <div className="sa-hero-copy">
          <div className="sa-eyebrow rv in">DownRange Intel Desk · The Second Amendment</div>
          <h1 className="sa-title"><span>The Right</span><span className="gold">Behind Every Right</span></h1>
          <p className="sa-dek">{DEK}</p>
          <div className="sa-meta">By DownRange Co. Intel Desk · December 4, 2026 · 10 min read</div>
          <div className="sa-scroll" aria-hidden="true"><i /></div>
        </div>
        <div className="sa-credit">John Trumbull, <em>Declaration of Independence</em> (1819). Public domain.</div>
      </header>

      <main className="sa-main">
        <article className="sa-article">

          <section className="sa-sec rv">
            <p className="sa-lead">On the morning of April 19, 1775, roughly seven hundred British regulars, sent from Boston to seize the colony's gunpowder and arms at Concord, met armed militiamen on Lexington Green. By nightfall the men harrying them back to Boston were farmers, merchants and blacksmiths holding their own muskets.</p>
            <p>Sixteen years later, a generation shaped by that morning wrote down what it had taught them. They did it in twenty-seven words.</p>
            <Typewriter text={AMENDMENT} />
            <p>Those words are read, argued over and litigated more than almost any others in the Constitution. This is a walk through what they meant to the people who wrote them, why they thought the country needed them, and why they placed this right where they did.</p>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>01</span>Twenty-seven words, taken apart</h2>
            <p className="rv">The amendment looks odd to modern eyes: a long opening phrase, a comma, then the right. Lawyers call the first part the prefatory clause and the second the operative clause. Tap through the phrases below.</p>
            <ClauseExplorer />
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>02</span>Older than the Republic</h2>
            <p className="rv">The founders did not invent the idea. In 1689, after Parliament pushed out James II, who had disarmed many Protestants while arming Catholics, the English Bill of Rights declared that Protestant subjects may have arms for their defence, suitable to their conditions and as allowed by law. Historians still argue about how broad that English right was. The Supreme Court in Heller treated it as the direct ancestor of the American one.</p>
            <p className="rv">Colonial life added its own lessons. On the frontier there was no regular army to call. A settler's gun fed the family and defended the farm, and able men were expected to turn out with it when the alarm sounded. In 1776 George Mason was the principal author of the Virginia Declaration of Rights, which named a well regulated militia, composed of the body of the people and trained to arms, as the proper and natural defence of a free state.</p>
            <p className="rv">So when the Constitution was drafted in 1787, the right to arms was, for most of the founders, not a gift. It was inherited property.</p>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>03</span>The fear that shaped it</h2>
            <p className="rv">What the founders dreaded most was a permanent army answering to a distant government. They had lived under one. The Constitution gave Congress power to raise armies and to organize, arm and discipline the militia, and that is exactly what alarmed the Anti-Federalists.</p>
            <p className="rv">Madison, one of the Constitution's chief defenders, answered the worry in Federalist 46. His case: a federal army could never overpower the states and the people, because the people had what he called "the advantage of being armed," which he said Americans enjoyed over the people of almost every other nation. European governments, he noted, kept large armies and still were afraid to trust their subjects with weapons.</p>
            <ArmsVsArmy />
            <p className="rv">In Richmond in 1788, Mason asked the question that still frames the debate: who are the militia? His answer was that they were the whole people, with a few public officers excepted. Mason and Patrick Henry also warned that Congress, handed power over the militia, could simply neglect or refuse to arm it and let it wither, leaving a standing army as the only force in the land.</p>
            <div className="sa-quotes rv">
              {QUOTES.map(q => (
                <Tilt key={q.who} className="sa-quote">
                  <div className="sa-quote-top">
                    {images[q.img] && <img src={images[q.img].url} alt={'Historic portrait of ' + q.who} loading="lazy" />}
                    <div><b>{q.who}</b><span>{q.role}</span></div>
                  </div>
                  <blockquote>{'“'}{q.quote}{'”'}</blockquote>
                  <p>{q.note}</p>
                  <cite>{q.source}</cite>
                </Tilt>
              ))}
            </div>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>04</span>How the words got written</h2>
            <p className="rv">Madison had opposed a bill of rights in Philadelphia. He changed course in Virginia, where Patrick Henry led the opposition and the Constitution passed by only a handful of votes, and he committed to pursuing amendments in the first Congress. On June 8, 1789 he stood in the House and proposed them. The House committee turned his version around into the order we know. The Senate dropped the clause on conscientious objectors and reworked the wording. On December 15, 1791 the states completed ratification.</p>
            <DocFigure img={images.billofrights} />
            <p className="rv">The words changed a great deal on the way. Madison's first draft read differently, and the House and Senate each reworked it. Switch between his draft and the final text to see what moved.</p>
            <DraftCompare />
            <p className="rv">The result sits second, behind religion, speech, press, assembly and petition. That placement is not an accident, and it leads to the claim at the centre of this article.</p>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>05</span>The right behind every right</h2>
            <p className="rv">The founders believed that a right on parchment is a promise, and a promise is only worth what stands behind it. A free press is safe only while someone cannot simply close it. A jury trial lasts only while the government cannot ignore it. Behind each of them is the same quiet question: what happens if the government stops keeping its word?</p>
            <p className="rv">The Second Amendment is one of the founders' answers. In their reasoning, it is the right that keeps all the others from depending on the government's good manners. Tap an amendment to see the link as they saw it.</p>
            <RightsWeb />
            <p className="rv">It is worth being precise. This is the founders' reasoning and the reasoning of the Court's majority in Heller, not a mathematical proof, and serious people dispute how far it reaches. But it explains why the framers put the right in the first group of amendments rather than burying it in a statute.</p>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>06</span>Why it still matters</h2>
            <p className="rv">Strip away the eighteenth-century setting and three arguments remain, each one the founders would recognize.</p>
            <div className="sa-three rv">
              <Tilt className="sa-mini"><b>The check</b><p>A government that knows its citizens can resist has a reason to stay within its limits. That was Madison's argument in 1788 and it is the argument behind the amendment.</p></Tilt>
              <Tilt className="sa-mini"><b>The home</b><p>When seconds count, the person who can act is the person already there. Heller grounded the right most firmly in the defense of home and family.</p></Tilt>
              <Tilt className="sa-mini"><b>The duty</b><p>A militia of the whole people only works if the people know how to use their arms. The founders treated training as a civic duty. So do we: the four safety rules, practice, and knowing your state's law.</p></Tilt>
            </div>
            <p className="rv">That last point carries weight. The right the founders defended was never a right to be careless. "Well regulated" meant disciplined. A shooter who practices and follows the rules is closer to what the framers pictured than any slogan.</p>
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>07</span>337 years in one slider</h2>
            <TimelineScrub />
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>08</span>What the other side says</h2>
            <p className="rv">A fair account has to include the disagreement. Four justices dissented in Heller. Justice Stevens argued that the amendment protects only a right tied to militia service, and Justice Breyer argued that even an individual right allows a law like Washington's handgun ban. Many constitutional historians have backed the militia reading. Some scholars argue the militia clause was written with Southern slave patrols in mind; other historians, including Stephen Halbrook, answer that no direct evidence supports that thesis and that the English Declaration of 1689 is the real source.</p>
            <p className="rv">Even the Court's majority drew limits. Heller said the right is not a right to keep and carry any weapon whatsoever in any manner whatsoever and for whatever purpose. In Rahimi, eight justices upheld barring firearms from a person under a domestic-violence restraining order that found a credible threat to another's safety. How far those limits run, and what counts as a tradition that supports a modern law, is what the courts are still working out, including in the AR-15 cases argued on December 2.</p>
          </section>

          <section className="sa-sec sa-today">
            <h2 className="sa-h rv"><span>09</span>What it means to you, today</h2>
            <p className="sa-lead2 rv">Set the parchment aside for a moment. Ask what these twenty-seven words do for one person, on an ordinary Tuesday, in an ordinary town.</p>
            <div className="sa-today-grid rv">
              {TODAY.map(t => (
                <Tilt key={t.title} className="sa-today-card">
                  <i>{t.icon}</i>
                  <b>{t.title}</b>
                  <p>{t.text}</p>
                </Tilt>
              ))}
            </div>
            <blockquote className="sa-manifesto rv">
              <p>The Declaration of Independence says people are endowed by their Creator with certain unalienable rights. On the founders' reasoning, no legislature, court or party handed you the right to defend your life, your family and your freedom. So none of them could take it away.</p>
              <p>That is why the amendment is written the way it is. It does not say the government grants this right. It says the right shall not be infringed. It was yours before the Constitution, it was yours before the state you live in, and it is yours because you are a free person, not because someone in power is feeling generous.</p>
              <p>Courts will keep deciding how far the law may regulate it, and section 08 above takes that debate seriously. But the starting point is not in doubt for us, or for the people who wrote it down: the right comes first, and everything else has to answer to it.</p>
              <footer>Own it. Learn it. Practice it. Hand it on.</footer>
            </blockquote>
            <Pledge />
          </section>

          <section className="sa-sec">
            <h2 className="sa-h rv"><span>10</span>Why we keep writing about it</h2>
            <p className="rv">DownRange exists because we think this right should be understood, not just defended. Twenty-seven words have stood since 1791, through wars, a Civil War and a long list of court cases. They are worth knowing by heart, and worth practicing safely.</p>
            <div className="sa-cta rv">
              <Link href="/second-amendment" className="sa-btn">Text, cases and responsibility</Link>
              <Link href="/laws/cases" className="sa-btn ghost">Track the 2A cases</Link>
              <Link href="/laws/my-state" className="sa-btn ghost">Check your state's law</Link>
            </div>
          </section>

          <section className="sa-sec sa-share rv">
            <div className="sa-kicker">Share this</div>
            <div className="sa-share-row">
              <a href={'https://x.com/intent/tweet?url=' + enc(URL) + '&text=' + enc(TITLE)} target="_blank" rel="noopener noreferrer">Post on X</a>
              <a href={'https://www.facebook.com/sharer/sharer.php?u=' + enc(URL)} target="_blank" rel="noopener noreferrer">Share on Facebook</a>
              <button onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
            </div>
          </section>

          <section className="sa-sec sa-sources rv">
            <h3>Sources</h3>
            <ul>
              {SOURCES.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a></li>)}
            </ul>
            <p className="sa-imgcredit">Portraits and hero: public-domain paintings via Wikimedia Commons. Hero: John Trumbull. Madison: John Vanderlyn. Mason: after John Hesselius. Henry: Peter F. Rothermel. Bill of Rights: National Archives scan. DownRange content is informational and is not legal advice.</p>
          </section>
        </article>
      </main>
    </div>
  )
}

const CSS = `
.sa{--g:#C8922A;--gl:#E5A83A;--paper:#F3E9D2;position:relative;color:var(--text);overflow-x:clip}
.sa *{box-sizing:border-box}
.sa-progress{position:fixed;top:0;left:0;right:0;height:3px;z-index:999;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,var(--gold-dim,#8A6320),var(--gl),#fff3c8);box-shadow:0 0 12px rgba(229,168,58,.7)}
.sa-hero{position:relative;min-height:92vh;display:flex;align-items:flex-end;overflow:hidden;background:#09090B;isolation:isolate}
.sa-hero-img{position:absolute;inset:-4% -2%;width:104%;height:108%;object-fit:cover;object-position:50% 40%;transform:translate3d(0,var(--py,0),0) scale(1.06);animation:saKen 28s ease-in-out infinite alternate;filter:saturate(1.05) contrast(1.04);z-index:-4}
@keyframes saKen{from{transform:translate3d(0,var(--py,0),0) scale(1.06)}to{transform:translate3d(-1.5%,var(--py,0),0) scale(1.16)}}
.sa-hero-shade{position:absolute;inset:0;z-index:-3;background:linear-gradient(180deg,rgba(9,9,11,.35) 0%,rgba(9,9,11,.25) 30%,rgba(9,9,11,.82) 78%,#09090B 100%),radial-gradient(120% 80% at 50% 110%,rgba(9,9,11,.9),transparent 60%)}
.sa-hero-spot{position:absolute;inset:0;z-index:-2;pointer-events:none;background:radial-gradient(420px circle at var(--mx,50%) var(--my,40%),rgba(229,168,58,.22),transparent 60%);mix-blend-mode:screen}
.sa-embers{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.sa-hero-copy{width:100%;max-width:1100px;margin:0 auto;padding:120px 24px 72px;opacity:var(--fade,1)}
.sa-eyebrow{font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--gl);margin-bottom:18px}
.sa-title{font-family:'Bebas Neue',sans-serif;font-weight:400;line-height:.9;font-size:clamp(56px,11vw,150px);letter-spacing:.01em;margin:0 0 22px;text-shadow:0 6px 40px rgba(0,0,0,.65)}
.sa-title span{display:block;opacity:0;transform:translateY(40px) skewY(3deg);animation:saRise 1s cubic-bezier(.2,.8,.2,1) forwards}
.sa-title span:nth-child(2){animation-delay:.18s}
.sa-title .gold{background:linear-gradient(100deg,#8A6320 0%,#E5A83A 30%,#fff3c8 50%,#E5A83A 70%,#8A6320 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:saRise 1s .18s cubic-bezier(.2,.8,.2,1) forwards,saShine 6s 1.2s linear infinite}
@keyframes saRise{to{opacity:1;transform:none}}
@keyframes saShine{from{background-position:120% 0}to{background-position:-120% 0}}
.sa-dek{max-width:760px;font-size:clamp(17px,2vw,22px);line-height:1.5;color:#E8E3D6;margin:0 0 18px;opacity:0;animation:saRise 1s .5s forwards}
.sa-meta{font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.08em;color:var(--text-muted);opacity:0;animation:saRise 1s .75s forwards}
.sa-scroll{margin-top:34px;width:26px;height:42px;border:2px solid rgba(229,168,58,.7);border-radius:14px;position:relative}
.sa-scroll i{position:absolute;left:50%;top:8px;width:4px;height:8px;margin-left:-2px;border-radius:2px;background:var(--gl);animation:saWheel 1.8s infinite}
@keyframes saWheel{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(16px)}}
.sa-credit{position:absolute;right:16px;bottom:10px;font-size:10.5px;color:rgba(240,237,230,.55);font-family:'IBM Plex Mono',monospace}
.sa-main{background:var(--bg,#09090B)}
.sa-article{max-width:780px;margin:0 auto;padding:40px 22px 90px}
.sa-sec{margin:0 0 56px}
.sa-sec p{font-size:18.5px;line-height:1.78;color:#D9D5CA;margin:0 0 22px;font-family:'IBM Plex Sans',sans-serif}
.sa-lead::first-letter{font-family:'Bebas Neue',sans-serif;float:left;font-size:96px;line-height:.78;padding:8px 12px 0 0;color:var(--gl)}
.sa-sec p.sa-lead{font-size:21px;color:#F0EDE6}
.sa-h{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:clamp(34px,5vw,52px);line-height:1;letter-spacing:.02em;margin:0 0 22px;color:#F0EDE6;display:flex;align-items:baseline;gap:14px}
.sa-h span{font-family:'IBM Plex Mono',monospace;font-size:13px;color:var(--gl);letter-spacing:.14em;border:1px solid rgba(229,168,58,.4);padding:3px 8px;border-radius:4px;transform:translateY(-6px)}
.sa-type{font-family:Georgia,'Times New Roman',serif!important;font-style:italic;font-size:clamp(22px,3.2vw,30px)!important;line-height:1.5!important;color:var(--paper)!important;text-align:center;padding:34px 22px;margin:34px 0!important;border-top:1px solid rgba(229,168,58,.35);border-bottom:1px solid rgba(229,168,58,.35);background:radial-gradient(80% 120% at 50% 0%,rgba(229,168,58,.09),transparent 70%);text-shadow:0 0 28px rgba(229,168,58,.25)}
.sa-caret{display:inline-block;width:2px;height:1em;margin-left:3px;background:var(--gl);vertical-align:-0.12em;animation:saBlink .9s steps(1) infinite}
.sa-caret.done{opacity:0;animation:none}
@keyframes saBlink{50%{opacity:0}}
.js .rv{opacity:0;transform:translateY(26px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.8,.2,1)}
.js .rv.in{opacity:1;transform:none}
.sa-card{position:relative;margin:30px 0;padding:26px;border:1px solid var(--border-mid,#2A2F38);border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01)),var(--bg2,#111318);box-shadow:0 24px 60px -30px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.04);overflow:hidden}
.sa-card::before{content:'';position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,transparent,var(--gl),transparent)}
.sa-kicker{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--gl);margin-bottom:14px}
.sa-amend{font-family:Georgia,serif;font-size:clamp(19px,2.6vw,25px);line-height:2;margin:0 0 18px!important;color:#EDE6D3!important}
.sa-tok{font:inherit;color:inherit;background:none;border:0;border-bottom:2px dashed rgba(229,168,58,.45);padding:2px 3px;margin:0 2px;cursor:pointer;border-radius:4px;transition:all .25s}
.sa-tok sup{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--text-dim);margin-left:3px}
.sa-tok:hover{background:rgba(229,168,58,.12)}
.sa-tok.on{background:linear-gradient(180deg,rgba(229,168,58,.28),rgba(229,168,58,.12));border-bottom-style:solid;border-bottom-color:var(--gl);color:#fff;box-shadow:0 0 22px rgba(229,168,58,.25)}
.sa-clause-body{animation:saFade .5s ease}
@keyframes saFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.sa-clause-body h4,.sa-web-detail h4,.sa-time-body h4{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:30px;letter-spacing:.03em;margin:0 0 8px;color:var(--gl)}
.sa-card p{font-size:16.5px!important;line-height:1.7!important;margin:0 0 12px!important}
.sa-count{font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--text-muted);margin-top:6px}
.sa-count b{color:var(--gl)}
.sa-bar-row{margin:14px 0}
.sa-bar-label{font-family:'IBM Plex Mono',monospace;font-size:11.5px;color:var(--text-muted);margin-bottom:6px;letter-spacing:.06em}
.sa-bar{position:relative;height:34px;background:#0c0e12;border-radius:8px;border:1px solid var(--border);overflow:hidden}
.sa-bar .fill{position:absolute;inset:0 auto 0 0;width:0;border-radius:7px;transition:width 1.8s cubic-bezier(.2,.8,.2,1) .2s}
.js .rv.in .fill{width:var(--w)}
.sa:not(.js) .fill{width:var(--w)}
.fill.army{background:linear-gradient(90deg,#4B5563,#9CA3AF)}
.fill.mil{background:linear-gradient(90deg,#8A6320,#E5A83A,#fff3c8);box-shadow:0 0 24px rgba(229,168,58,.5)}
.sa-bar b{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-family:'IBM Plex Mono',monospace;font-size:13px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.9)}
.sa-bars-note{margin-top:14px!important;color:var(--text-muted)!important}
.sa-quotes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:30px -60px 30px}
.sa-tilt{transition:transform .25s ease;will-change:transform}
.sa-quote{position:relative;padding:18px;border-radius:14px;border:1px solid var(--border-mid,#2A2F38);background:radial-gradient(260px circle at var(--gx,50%) var(--gy,0%),rgba(229,168,58,.14),transparent 70%),var(--bg2,#111318);display:flex;flex-direction:column}
.sa-quote-top{display:flex;gap:12px;align-items:center;margin-bottom:12px}
.sa-quote-top img{width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid var(--gl);filter:sepia(.25)}
.sa-quote-top b{display:block;font-size:15px;color:#fff}
.sa-quote-top span{display:block;font-size:11.5px;color:var(--text-muted);line-height:1.3}
.sa-quote blockquote{font-family:Georgia,serif;font-style:italic;font-size:22px;line-height:1.3;color:var(--gl);margin:0 0 10px;padding:0;border:0}
.sa-quote p{font-size:14px!important;line-height:1.55!important;color:#BDB8AB!important;margin:0 0 10px!important}
.sa-quote cite{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-style:normal;color:var(--text-dim);margin-top:auto;letter-spacing:.04em}
.sa-web-grid{display:grid;grid-template-columns:minmax(260px,330px) 1fr;gap:26px;align-items:center}
.sa-web-map{position:relative;width:100%;aspect-ratio:1}
.sa-web-lines{position:absolute;inset:0;width:100%;height:100%}
.sa-web-lines line{stroke:rgba(229,168,58,.25);stroke-width:.5;stroke-dasharray:1.5 1.5}
.sa-web-lines line.hot{stroke:var(--gl);stroke-width:.9;stroke-dasharray:none;filter:drop-shadow(0 0 1.2px #E5A83A);animation:saDraw .6s ease}
@keyframes saDraw{from{stroke-dasharray:0 80}to{stroke-dasharray:80 0}}
.sa-web-core{position:absolute;left:50%;top:50%;width:26%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff3c8,#E5A83A 45%,#8A6320);color:#1a1205;font-family:'Bebas Neue',sans-serif;font-size:clamp(28px,5vw,40px);box-shadow:0 0 0 6px rgba(229,168,58,.12),0 0 50px rgba(229,168,58,.45);animation:saPulse 3.2s ease-in-out infinite}
@keyframes saPulse{50%{box-shadow:0 0 0 12px rgba(229,168,58,.05),0 0 70px rgba(229,168,58,.6)}}
.sa-node{position:absolute;transform:translate(-50%,-50%);min-width:44px;height:44px;padding:0 8px;border-radius:999px;border:1.5px solid rgba(229,168,58,.5);background:#0c0e12;color:#EDE6D3;font-family:'IBM Plex Mono',monospace;font-size:13px;cursor:pointer;transition:all .25s}
.sa-node:hover{border-color:var(--gl);box-shadow:0 0 18px rgba(229,168,58,.4)}
.sa-node.on{background:var(--gl);color:#1a1205;border-color:#fff3c8;box-shadow:0 0 26px rgba(229,168,58,.7);transform:translate(-50%,-50%) scale(1.14)}
.sa-web-detail{animation:saFade .5s ease}
.sa-chip{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#1a1205;background:var(--gl);padding:3px 9px;border-radius:4px;margin-bottom:10px}
.sa-year{font-family:'Bebas Neue',sans-serif;font-size:clamp(72px,16vw,128px);line-height:.9;background:linear-gradient(180deg,#fff3c8,#E5A83A 55%,#8A6320);-webkit-background-clip:text;background-clip:text;color:transparent;text-align:center;filter:drop-shadow(0 6px 24px rgba(229,168,58,.25))}
.sa-range{width:100%;margin:10px 0 6px;accent-color:#E5A83A;height:32px;cursor:pointer}
.sa-ticks{display:flex;justify-content:space-between;gap:2px;margin-bottom:18px;overflow:hidden}
.sa-ticks button{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--text-dim);background:none;border:0;padding:2px;cursor:pointer;flex:1;min-width:0}
.sa-ticks button.past{color:var(--gold-dim,#8A6320)}
.sa-ticks button.on{color:var(--gl);font-weight:700}
.sa-time-body{animation:saFade .45s ease}
.sa-three{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:6px 0 26px}
.sa-mini{padding:18px;border-radius:12px;border:1px solid var(--border-mid,#2A2F38);background:radial-gradient(240px circle at var(--gx,50%) var(--gy,0%),rgba(229,168,58,.14),transparent 70%),var(--bg2,#111318)}
.sa-mini b{display:block;font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:26px;color:var(--gl);margin-bottom:6px;letter-spacing:.03em}
.sa-sec .sa-mini p{font-size:14.5px;line-height:1.6;margin:0;color:#C9C4B7}
.sa-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px}
.sa-btn{display:inline-block;padding:13px 20px;border-radius:8px;background:var(--gl);color:#1a1205;font-family:'IBM Plex Mono',monospace;font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;font-weight:600;transition:all .25s;position:relative;overflow:hidden}
.sa-btn:hover{transform:translateY(-2px);box-shadow:0 10px 30px -8px rgba(229,168,58,.6)}
.sa-btn.ghost{background:transparent;color:var(--gl);border:1px solid rgba(229,168,58,.5)}
.sa-share-row{display:flex;flex-wrap:wrap;gap:10px}
.sa-share-row a,.sa-share-row button{font-family:'IBM Plex Mono',monospace;font-size:12px;color:#EDE6D3;border:1px solid var(--border-mid,#2A2F38);background:var(--bg2,#111318);padding:10px 14px;border-radius:8px;cursor:pointer;transition:all .2s}
.sa-share-row a:hover,.sa-share-row button:hover{border-color:var(--gl);color:var(--gl)}
.sa-sources{border-top:1px solid var(--border);padding-top:24px}
.sa-sources h3{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:28px;color:var(--gl);margin:0 0 10px}
.sa-sources ul{margin:0 0 14px;padding-left:18px}
.sa-sources li{font-size:14px;line-height:1.7;color:var(--text-muted)}
.sa-sources a{color:var(--gl);text-decoration:underline;text-underline-offset:3px}
.sa-sec p a,.sa-sec a:not(.sa-btn){text-decoration:underline;text-underline-offset:3px}
.sa-imgcredit{font-size:12px!important;color:var(--text-dim)!important;line-height:1.6!important}
@media (max-width:900px){.sa-quotes{margin:30px 0;grid-template-columns:1fr}.sa-three{grid-template-columns:1fr}.sa-web-grid{grid-template-columns:1fr}.sa-web-map{max-width:340px;margin:0 auto}}
@media (max-width:600px){.sa-hero{min-height:88vh}.sa-hero-copy{padding:96px 18px 54px}.sa-sec p{font-size:17px}.sa-card{padding:18px}.sa-ticks button{font-size:8px}.sa-h{flex-direction:column;gap:6px}.sa-h span{transform:none;align-self:flex-start}}
.sa-doc{margin:30px -50px;padding:0}
.sa-doc-grid{display:grid;grid-template-columns:minmax(220px,330px) 1fr;gap:28px;align-items:center;padding:24px;border:1px solid var(--border-mid,#2A2F38);border-radius:14px;background:radial-gradient(120% 140% at 0% 0%,rgba(229,168,58,.10),transparent 60%),var(--bg2,#111318);position:relative;overflow:hidden}
.sa-doc-grid::before{content:'';position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,transparent,var(--gl),transparent)}
.sa-doc-img{position:relative;display:block;padding:0;border:0;background:none;cursor:zoom-in;border-radius:6px;overflow:hidden;box-shadow:0 30px 70px -20px rgba(0,0,0,.9),0 0 0 1px rgba(229,168,58,.35);transform:rotate(-1.4deg);transition:transform .35s ease}
.sa-doc-img:hover{transform:rotate(0) scale(1.02)}
.sa-doc-img img{display:block;width:100%;height:auto;filter:sepia(.18) contrast(1.05)}
.sa-doc-img span{position:absolute;left:8px;bottom:8px;font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;background:rgba(9,9,11,.8);color:var(--gl);padding:4px 8px;border-radius:4px}
.sa-doc figcaption h4{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:30px;color:#F0EDE6;margin:0 0 8px}
.sa-doc figcaption p{font-size:15.5px!important;line-height:1.65!important;margin:0 0 12px!important}
.sa-doc dl{margin:0 0 12px}
.sa-doc dl div{display:grid;grid-template-columns:130px 1fr;gap:10px;padding:7px 0;border-top:1px solid var(--border)}
.sa-doc dt{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--gl)}
.sa-doc dd{margin:0;font-size:14px;line-height:1.55;color:#C9C4B7}
.sa-doc small{font-size:11.5px;color:var(--text-dim);line-height:1.5;display:block}
.sa-lightbox{position:fixed;inset:0;z-index:1000;background:rgba(5,5,7,.94);display:flex;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;animation:saFade .3s ease}
.sa-lightbox img{max-width:100%;max-height:100%;object-fit:contain;box-shadow:0 0 80px rgba(229,168,58,.25)}
.sa-lightbox button{position:absolute;top:16px;right:16px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:#1a1205;background:var(--gl);border:0;border-radius:6px;padding:9px 14px;cursor:pointer}
.sa-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px}
.sa-seg button{font-family:'IBM Plex Sans',sans-serif;font-size:15px;color:#D9D5CA;background:#0c0e12;border:1px solid var(--border-mid,#2A2F38);border-radius:10px;padding:12px 10px;cursor:pointer;transition:all .25s;text-align:left}
.sa-seg button small{display:block;font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:var(--text-dim);margin-top:3px}
.sa-seg button.on{background:linear-gradient(180deg,rgba(229,168,58,.22),rgba(229,168,58,.08));border-color:var(--gl);color:#fff;box-shadow:0 0 24px rgba(229,168,58,.2)}
.sa-draft-text{font-family:Georgia,serif!important;font-style:italic;font-size:clamp(18px,2.4vw,22px)!important;line-height:1.65!important;color:var(--paper)!important;padding:18px 20px;border-left:3px solid var(--gl);background:rgba(229,168,58,.06);border-radius:0 10px 10px 0;animation:saFade .45s ease}
.sa-changes h4{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:24px;color:var(--gl);margin:18px 0 8px}
.sa-changes ul{list-style:none;margin:0;padding:0}
.sa-changes li{padding:10px 0;border-top:1px solid var(--border)}
.sa-changes li b{display:block;font-size:14.5px;color:#F0EDE6;margin-bottom:3px}
.sa-changes li span{display:block;font-size:14px;line-height:1.55;color:#BDB8AB}
.sa-sec p.sa-lead2{font-size:21px;color:#F0EDE6}
.sa-today-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:8px 0 30px}
.sa-today-card{position:relative;padding:22px;border-radius:14px;border:1px solid var(--border-mid,#2A2F38);background:radial-gradient(300px circle at var(--gx,50%) var(--gy,0%),rgba(229,168,58,.16),transparent 70%),var(--bg2,#111318);overflow:hidden}
.sa-today-card i{position:absolute;right:14px;top:6px;font-family:'Bebas Neue',sans-serif;font-style:normal;font-size:64px;line-height:1;color:rgba(229,168,58,.14)}
.sa-today-card b{display:block;font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:32px;letter-spacing:.03em;color:var(--gl);margin-bottom:6px}
.sa-sec .sa-today-card p{font-size:15.5px;line-height:1.65;margin:0;color:#D0CBBE}
.sa-manifesto{position:relative;margin:34px 0;padding:34px 30px;border:0;border-radius:16px;background:linear-gradient(160deg,rgba(229,168,58,.16),rgba(229,168,58,.03) 55%),#0d0f13;box-shadow:inset 0 0 0 1px rgba(229,168,58,.4),0 30px 80px -30px rgba(229,168,58,.35);overflow:hidden}
.sa-manifesto::before{content:'\\201C';position:absolute;left:14px;top:-26px;font-family:Georgia,serif;font-size:170px;line-height:1;color:rgba(229,168,58,.18)}
.sa-manifesto::after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,243,200,.10),transparent);transform:skewX(-18deg);animation:saSweep 7s ease-in-out infinite}
@keyframes saSweep{0%,55%{left:-60%}100%{left:140%}}
.sa-manifesto p{position:relative;font-family:Georgia,serif!important;font-size:clamp(18px,2.3vw,21px)!important;line-height:1.75!important;color:#F3EBD6!important}
.sa-manifesto footer{position:relative;margin-top:22px;font-family:'Bebas Neue',sans-serif;font-size:clamp(30px,5vw,46px);letter-spacing:.04em;background:linear-gradient(100deg,#8A6320,#E5A83A 35%,#fff3c8 50%,#E5A83A 65%,#8A6320);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:saShine 6s linear infinite}
.sa-pledge-grid{display:grid;grid-template-columns:150px 1fr;gap:24px;align-items:center}
.sa-ring{position:relative;width:150px;height:150px}
.sa-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.sa-ring circle{fill:none;stroke-width:8}
.sa-ring .bg{stroke:#1d2128}
.sa-ring .fg{stroke:var(--gl);stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 6px rgba(229,168,58,.7))}
.sa-ring>div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.sa-ring b{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:40px;color:#fff;line-height:1}
.sa-ring span{font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--text-muted)}
.sa-ring.full{animation:saPulse 2.4s ease-in-out infinite;border-radius:50%}
.sa-ring.full span{color:var(--gl)}
.sa-pledge-list{list-style:none;margin:0;padding:0}
.sa-pledge-list li{margin:0 0 8px}
.sa-pledge-list label{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid var(--border-mid,#2A2F38);border-radius:10px;background:#0c0e12;cursor:pointer;transition:all .25s;font-size:15px;line-height:1.5;color:#D0CBBE}
.sa-pledge-list label:hover{border-color:rgba(229,168,58,.6)}
.sa-pledge-list label.on{border-color:var(--gl);background:rgba(229,168,58,.10);color:#fff}
.sa-pledge-list input{position:absolute;opacity:0;pointer-events:none}
.sa-pledge-list .box{flex:none;width:22px;height:22px;margin-top:1px;border:2px solid rgba(229,168,58,.6);border-radius:6px;position:relative;transition:all .25s}
.sa-pledge-list label.on .box{background:var(--gl);box-shadow:0 0 14px rgba(229,168,58,.7)}
.sa-pledge-list label.on .box::after{content:'';position:absolute;left:6px;top:2px;width:6px;height:11px;border:solid #1a1205;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
.sa-pledge-list b{color:var(--gl)}
.sa-pledge-done{margin:14px 0 0!important;font-family:Georgia,serif!important;font-style:italic;color:var(--gl)!important;animation:saFade .5s ease}
@media (max-width:900px){.sa-doc{margin:30px 0}.sa-doc-grid{grid-template-columns:1fr}.sa-doc-img{max-width:320px;margin:0 auto}.sa-today-grid{grid-template-columns:1fr}.sa-pledge-grid{grid-template-columns:1fr;justify-items:center}.sa-pledge-list{width:100%}}
@media (prefers-reduced-motion:reduce){.sa-manifesto::after,.sa-manifesto footer,.sa-ring.full{animation:none!important}.sa-doc-img{transform:none}}

@media (prefers-reduced-motion:reduce){.sa-hero-img,.sa-title .gold,.sa-web-core,.sa-scroll i,.sa-caret{animation:none!important}.sa-title span,.sa-dek,.sa-meta{opacity:1!important;transform:none!important;animation:none!important}.js .rv{opacity:1;transform:none;transition:none}.sa-tilt{transition:none}}
`

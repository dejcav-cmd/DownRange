'use client'
import { useEffect, useRef, useState } from 'react'

export const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useReveal(deps = []) {
  useEffect(() => {
    const root = document.querySelector('.hx')
    if (!root) return
    root.classList.add('js')
    const els = root.querySelectorAll('.rv:not(.in)')
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
    // eslint-disable-next-line
  }, deps)
}

export function useProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    const on = () => { const h = document.documentElement; const m = h.scrollHeight - h.clientHeight; setP(m > 0 ? Math.min(1, window.scrollY / m) : 0) }
    on(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [])
  return p
}

export function Embers() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c || reduced()) return
    const ctx = c.getContext('2d')
    let w = 0, h = 0, raf = 0
    const parts = []
    const size = () => { const r = c.getBoundingClientRect(); w = c.width = r.width; h = c.height = r.height }
    size()
    const make = () => ({ x: Math.random() * w, y: h + Math.random() * 40, r: Math.random() * 1.8 + 0.4, vy: Math.random() * 0.5 + 0.2, vx: (Math.random() - 0.5) * 0.3, a: Math.random() * 0.6 + 0.2, ph: Math.random() * 6 })
    const N = w < 600 ? 26 : 56
    for (let i = 0; i < N; i++) { const p = make(); p.y = Math.random() * h; parts.push(p) }
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      parts.forEach((p, i) => {
        p.y -= p.vy; p.x += p.vx + Math.sin((p.ph += 0.02)) * 0.25
        if (p.y < -10) parts[i] = make()
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fillStyle = 'rgba(229,168,58,' + (p.a * Math.min(1, p.y / (h * 0.5))).toFixed(3) + ')'
        ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(229,168,58,0.8)'; ctx.fill()
      })
      raf = requestAnimationFrame(tick)
    }
    tick(); window.addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="hx-embers" aria-hidden="true" />
}

export function Counter({ to, suffix = '', prefix = '', dur = 1500 }) {
  const [v, setV] = useState(to)
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || reduced()) return
    setV(0)
    let started = false
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting || started) return
      started = true
      const t0 = performance.now()
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step) }
      requestAnimationFrame(step)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [to, dur])
  return <span ref={ref}>{prefix}{v.toLocaleString('en-US')}{suffix}</span>
}

export function Tilt({ children, className = '' }) {
  const ref = useRef(null)
  const move = (e) => {
    const el = ref.current; if (!el || reduced()) return
    const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)'
    el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(0) + '%'); el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(0) + '%')
  }
  return <div ref={ref} className={'hx-tilt ' + className} onMouseMove={move} onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }}>{children}</div>
}

// tiny inline markup: **bold**  *italic*
export function fmt(text) {
  const out = []
  const re = /(\[[^\]]+\]\(\/[^)\s]*\)|\*\*[^*]+\*\*|\*[^*]+\*)/g
  let last = 0, m, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0]
    if (t.startsWith('[')) { const lm = /^\[([^\]]+)\]\((\/[^)\s]*)\)$/.exec(t); out.push(<a key={k++} href={lm[2]} style={{ color: 'var(--gold)', textDecoration: 'underline' }}>{lm[1]}</a>) }
    else out.push(t.startsWith('**') ? <strong key={k++}>{t.slice(2, -2)}</strong> : <em key={k++}>{t.slice(1, -1)}</em>)
    last = m.index + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

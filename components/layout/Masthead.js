'use client'
import DottedSurface from '../ui/DottedSurface'
import ThemeToggle from '../ui/ThemeToggle'
import FeedbackModal from '../ui/FeedbackModal'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Admin hides nav items by plain label ('Laws'); compare without the leading emoji so both stay in sync.
import { NAV, navKey } from './navData'


import GlobalSearchBar from '../ui/GlobalSearchBar'
import SocialIcons from '../ui/SocialIcons'

export default function Masthead() {
  const pathname = usePathname()
  const [dateStr, setDateStr] = useState('')
  const [nowTs, setNowTs] = useState(0)
  useEffect(() => { setNowTs(Date.now()) }, [])
  const resolveKids = (kids) => kids.map(k => (k.releaseAt && nowTs && new Date(k.releaseAt).getTime() > nowTs)
    ? { ...k, desc: 'Coming ' + new Date(k.releaseAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }) } : k)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openDrop, setOpenDrop] = useState(null)
  const [mobileExpanded, setMobileExpanded] = useState(null)
  const [openSub, setOpenSub] = useState(null)
  const [subFlip, setSubFlip] = useState(false)
  const measureSub = (e) => { try { setSubFlip(e.currentTarget.getBoundingClientRect().right + 310 > window.innerWidth) } catch (x) {} }
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [hiddenNav, setHiddenNav] = useState([])

  useEffect(() => {
    // Hidden tabs are stored server-side (Admin > Config > Nav Visibility) so every visitor sees the same menu.
    try { const c = JSON.parse(localStorage.getItem('dr_nav_cache') || '[]'); if (Array.isArray(c) && c.length) setHiddenNav(c) } catch {}
    const load = () => {
      fetch('/api/nav-config', { cache: 'no-store' }).then(r => r.json())
        .then(d => {
          const list = Array.isArray(d.hiddenItems) ? d.hiddenItems : []
          setHiddenNav(list)
          try { localStorage.setItem('dr_nav_cache', JSON.stringify(list)) } catch {}
        })
        .catch(() => {})
    }
    load()
    window.addEventListener('dr_nav_updated', load)
    return () => window.removeEventListener('dr_nav_updated', load)
  }, [])
  const closeTimer    = useRef(null)
  const touchStartY   = useRef(0)   // fix: was never declared — swipe-to-close was broken on all touch devices

  useEffect(() => {
    const days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
    const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER']
    const d = new Date()
    setDateStr(`${days[d.getDay()]} · ${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMenuOpen(false); setMobileExpanded(null) }, [pathname])

  // Body scroll lock — prevents page scrolling behind the open mobile nav sheet (iOS Safari issue)
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])
  function openDropdown(label) {
    clearTimeout(closeTimer.current)
    setOpenDrop(label)
  }
  function closeDropdown() {
    closeTimer.current = setTimeout(() => setOpenDrop(null), 140)
  }

  function isActive(item) {
    if (item.exact) return pathname === item.href
    return pathname === item.href || pathname.startsWith(item.href.split('?')[0] + '/')
  }

  return (
    <header style={{ background:'#111318', borderBottom:'1px solid #1F2428', position:'sticky', top:'var(--ticker-height, 37px)', zIndex:50, overflow:'visible' }}>
      <DottedSurface style={{ position:'absolute', inset:0, width:'100%', height:'100%', pointerEvents:'none' }} />

      <style dangerouslySetInnerHTML={{ __html: `
        /* Dropdown */
        .nav-drop { display:none; position:absolute; top:calc(100% + 1px); left:0; background:#0A0B0C; border:1px solid #1F2428; border-top:2px solid var(--gold); padding:6px; min-width:240px; z-index:200; box-shadow:0 12px 40px rgba(0,0,0,0.9); }
        .nav-drop.open { display:block; }
        .nav-drop-item { display:block; padding:8px 12px; text-decoration:none; transition:background 0.1s; }
        .nav-drop-item:hover { background:#16191F; }
        .ndi-label { font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700; color:#E5E5E5; letter-spacing:0.04em; display:block; }
        .ndi-desc { font-family:'IBM Plex Mono',monospace; font-size:10px; color:#6B7280; display:block; margin-top:1px; }
        /* Nav item */
        .nav-item-wrap { position:relative; }
        .nav-top-link { display:flex; align-items:center; gap:4px; font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; padding:13px 13px; white-space:nowrap; text-decoration:none; border-bottom:2px solid transparent; transition:color 0.15s, border-color 0.15s; color:#9CA3AF !important; }
        .nav-top-link:hover { color:#fff !important; }
        .nav-top-link.active { border-bottom-color:var(--gold) !important; color:#E5E5E5 !important; }
        /* Responsive */
        @media(max-width:900px) { .nav-desktop{display:none!important} .nav-mob-bar{display:flex!important} .masthead-dateline{display:none!important} .nav-mob-backdrop{display:block!important} }
        @media(min-width:901px) { .nav-mob-bar{display:none!important} .nav-mob-sheet{display:none!important} }
        .nav-mob-sheet.open { display:flex!important; }
        /* Mobile sheet */
        .mob-section-btn { width:100%; display:flex; align-items:center; justify-content:space-between; padding:13px 16px; background:none; border:none; border-bottom:1px solid var(--border); cursor:pointer; text-align:left; }
        .mob-section-btn .mob-label { font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:var(--gold); }
        .mob-section-btn .mob-arrow { font-size:10px; color:var(--text-dim); transition:transform 0.2s; }
        .mob-section-btn.expanded .mob-arrow { transform:rotate(180deg); }
        .mob-child { display:flex; align-items:center; min-height:48px; padding:10px 16px 10px 28px; font-family:'IBM Plex Mono',monospace; font-size:13px; color:var(--text-muted); text-decoration:none; border-bottom:1px solid rgba(31,36,40,0.5); -webkit-tap-highlight-color:transparent; }
        .mob-child:hover { color:var(--gold); background:var(--bg3); }
        /* Bottom safe area */
        .mob-safe-bottom { height:env(safe-area-inset-bottom, 0px); }
      ` }} />

      <div className="container" style={{ position:'relative', zIndex:1 }}>
        {/* ── Logo row — logo centered, dateline overlaid with position:absolute so it NEVER affects logo */}
        <div style={{ position:'relative', display:'flex', justifyContent:'center', alignItems:'center', padding:'10px 0 12px', minHeight:80 }}>

          {/* Logo — pure center, no flex siblings to push it */}
          <Link href="/" style={{ display:'block', lineHeight:1, textDecoration:'none' }} aria-label="DownRange Home">
            <img
              src="/img/logo.png"
              alt="DownRange Co."
              width={560}
              height={65}
              className="masthead-logo"
              style={{ display:'block', height:'auto', maxHeight:162, width:'auto', maxWidth:'100%' }}
            />
          </Link>

          {/* Left side: date — absolutely positioned left, never touches logo */}
          <div className="masthead-dateline" style={{
            position:'absolute', left:0, top:'50%', transform:'translateY(-50%)',
            display:'flex', flexDirection:'column', alignItems:'flex-start', gap:'5px',
          }}>
            {/* RSS */}
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <a href="/rss" style={{ display:'inline-flex', alignItems:'center', gap:4, background:'rgba(200,146,42,.12)', color:'#C8922A', fontFamily:"'Barlow Condensed',sans-serif", fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', padding:'3px 10px', textDecoration:'none', border:'1px solid rgba(200,146,42,.3)' }}>
                📡 RSS
              </a>
            </div>
            {/* Date */}
            <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:'10px', color:'#6B7280', whiteSpace:'nowrap' }}>{dateStr}</div>
          </div>

          {/* Right side: social + search — absolutely positioned right */}
          <div className="masthead-dateline" style={{
            position:'absolute', right:0, top:'50%', transform:'translateY(-50%)',
            display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'6px',
          }}>
            {/* Social Media icons */}
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <span style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:'10px', color:'#4B5563', letterSpacing:'0.06em' }}>Social Media:</span>
              <SocialIcons size="sm" />
            </div>
            {/* Search bar */}
            <GlobalSearchBar />
          </div>
        </div>

        {/* ── Desktop nav ── */}
        <nav className="nav-desktop" style={{ borderTop:'1px solid #1F2428', display:'grid', gridTemplateColumns:'1fr auto 1fr', alignItems:'stretch' }}>
          <div aria-hidden="true" />
          <ul style={{ display:'flex', justifyContent:'center', listStyle:'none', margin:0, padding:0 }}>
            {NAV.filter(item => !hiddenNav.map(navKey).includes(navKey(item.label))).map(item => {
              const active = isActive(item)
              const hasChildren = item.children?.length > 0
              const isOpen = openDrop === item.label
              return (
                <li key={item.label} className="nav-item-wrap"
                  onMouseEnter={() => hasChildren && openDropdown(item.label)}
                  onMouseLeave={closeDropdown}>
                  <Link href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener' } : {})}
                    className={`nav-top-link${active ? ' active' : ''}`}
                    style={{ color: active ? '#E5E5E5' : '#9CA3AF' }}>
                    {item.label}
                    {hasChildren && <span style={{ fontSize:'8px', color: active ? '#C8922A' : '#6B7280', marginTop:'1px' }}>▼</span>}
                  </Link>
                  {hasChildren && (
                    <div className={`nav-drop${isOpen ? ' open' : ''}`} 
                      onMouseEnter={() => openDropdown(item.label)}
                      onMouseLeave={closeDropdown}>
                      {resolveKids(item.children).map(child => child.children ? (
                        <div key={child.href} style={{ position:'relative' }}
                          onMouseEnter={(e) => { measureSub(e); setOpenSub(child.href) }} onMouseLeave={() => setOpenSub(null)}>
                          <button type="button" className="nav-drop-item" aria-expanded={openSub === child.href}
                            onClick={(e) => { measureSub({ currentTarget: e.currentTarget.parentElement }); setOpenSub(openSub === child.href ? null : child.href) }}
                            style={{ width:'100%', textAlign:'left', background: openSub === child.href ? '#16191F' : 'none', border:'none', cursor:'pointer' }}>
                            <span className="ndi-label">{child.label} ▸</span>
                            {child.desc && <span className="ndi-desc">{child.desc}</span>}
                          </button>
                          {openSub === child.href && (
                            <div style={{ position:'absolute', top:-8, ...(subFlip ? { right:'100%' } : { left:'100%' }), minWidth:300, maxHeight:'70vh', overflowY:'auto', background:'#0A0B0C', border:'1px solid #1F2428', borderTop:'2px solid var(--gold)', padding:6, zIndex:210, boxShadow:'0 12px 40px rgba(0,0,0,0.9)' }}>
                              {resolveKids(child.children).map(g => (
                                <Link key={g.href} href={g.href} className="nav-drop-item">
                                  <span className="ndi-label">{g.label}</span>
                                  {g.desc && <span className="ndi-desc">{g.desc}</span>}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <Link key={child.href} href={child.href} className="nav-drop-item">
                          <span className="ndi-label">{child.label}</span>
                          {child.desc && <span className="ndi-desc">{child.desc}</span>}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <div style={{ padding:'0 12px', display:'flex', alignItems:'center', justifyContent:'flex-end', gap:'10px' }}>
            <button
              onClick={() => setFeedbackOpen(true)}
              style={{ background:'var(--gold)', color:'#09090B', border:'none', fontFamily:"'Barlow Condensed',sans-serif", fontSize:'13px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', padding:'6px 14px', cursor:'pointer', whiteSpace:'nowrap' }}
              title="Send Feedback">
              Feedback
            </button>
            <ThemeToggle />
          </div>
        </nav>

        {/* ── Mobile bar ── */}
        <div className="nav-mob-bar" style={{ display:'none', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderTop:'1px solid #1F2428' }}>
          
          <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
            <button
              onClick={() => setFeedbackOpen(true)}
              style={{ background:'var(--gold)', color:'#09090B', border:'none', fontFamily:"'Barlow Condensed',sans-serif", fontSize:'12px', fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', padding:'6px 10px', cursor:'pointer' }}>
              Feedback
            </button>
            <Link href="/search" className="mast-search" aria-label="Search" style={{ color:'#6B7280', textDecoration:'none', fontSize:'16px', padding:'4px 8px', fontFamily:"'IBM Plex Mono',monospace" }} title="Search">⌕</Link>
            <ThemeToggle />
            <button onClick={() => setMenuOpen(!menuOpen)}
              style={{ background:'none', border:'1px solid #1F2428', color:'#9CA3AF', padding:'7px 14px', cursor:'pointer', fontFamily:"'IBM Plex Mono',monospace", fontSize:'11px', letterSpacing:'0.05em' }}>
              {menuOpen ? '✕ CLOSE' : '☰ MENU'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile backdrop ── */}
      {menuOpen && (
        <div onClick={() => setMenuOpen(false)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:48, display:'none' }}
          className="nav-mob-backdrop" />
      )}

      {/* ── Mobile sheet — bottom drawer with swipe-to-close ── */}
      <div className={`nav-mob-sheet${menuOpen ? ' open' : ''}`}
        style={{ display:'none', flexDirection:'column', background:'var(--bg)', borderTop:'2px solid var(--gold)', maxHeight:'82vh', overflowY:'auto', position:'fixed', bottom:0, left:0, right:0, zIndex:49, boxShadow:'0 -8px 60px rgba(0,0,0,0.95)', borderRadius:'16px 16px 0 0' }}
        onTouchStart={e => { touchStartY.current = e.touches[0].clientY }}
        onTouchEnd={e => { if (e.changedTouches[0].clientY - touchStartY.current > 60) setMenuOpen(false) }}>

        {/* Drag handle */}
        <div style={{ display:'flex', justifyContent:'center', padding:'10px 0 2px', flexShrink:0 }}>
          <div style={{ width:36, height:4, borderRadius:2, background:'rgba(255,255,255,0.15)' }} />
        </div>

        {/* Home row */}
        <Link href="/" onClick={() => setMenuOpen(false)} className="mob-child"
          style={{ padding:'14px 16px', fontSize:'14px', fontWeight:700, color:'var(--gold)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:'8px' }}>
          ◉ Home
        </Link>

        {NAV.slice(1).filter(item => !hiddenNav.map(navKey).includes(navKey(item.label))).map(item => {
          const hasChildren = item.children?.length > 0
          const exp = mobileExpanded === item.label
          // Items with no children = direct link, no expand button, no "View All"
          if (!hasChildren) {
            return (
              <Link key={item.label} href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener' } : {})} onClick={() => setMenuOpen(false)} className="mob-child"
                style={{ padding:'14px 16px', fontSize:'14px', fontWeight:700, color:'var(--text)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center' }}>
                {item.label}
              </Link>
            )
          }
          return (
            <div key={item.label}>
              <button className={`mob-section-btn${exp ? ' expanded' : ''}`}
                onClick={() => setMobileExpanded(exp ? null : item.label)}>
                <span className="mob-label">{item.label}</span>
                <span className="mob-arrow">▼</span>
              </button>
              {exp && (
                <div style={{ background:'var(--bg2)' }}>
                  {resolveKids(item.children).map(child => child.children ? (
                    <div key={child.href}>
                      <button type="button" className="mob-child" onClick={() => setOpenSub(openSub === child.href ? null : child.href)}
                        style={{ width:'100%', textAlign:'left', background:'none', border:'none', display:'flex', justifyContent:'space-between', color:'var(--gold)', fontWeight:700 }}>
                        <span>{child.label}</span><span>{openSub === child.href ? '▴' : '▾'}</span>
                      </button>
                      {openSub === child.href && resolveKids(child.children).map(g => (
                        <Link key={g.href} href={g.href} onClick={() => setMenuOpen(false)} className="mob-child" style={{ paddingLeft: 32 }}>{g.label} <span style={{ color:'var(--text-dim)', fontSize:11 }}>{g.desc && g.desc.startsWith('Coming') ? g.desc : ''}</span></Link>
                      ))}
                    </div>
                  ) : (
                    <Link key={child.href} href={child.href} onClick={() => setMenuOpen(false)} className="mob-child">
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {/* Bottom links */}
        <div style={{ display:'flex', gap:'0', borderTop:'1px solid var(--border)', marginTop:'4px' }}>
          {[['About','/about'],['Contact','/contact'],['Press','/press']].map(([l,h])=>(
            <Link key={h} href={h} onClick={()=>setMenuOpen(false)}
              style={{ flex:1, textAlign:'center', padding:'12px 0', fontFamily:"'IBM Plex Mono',monospace", fontSize:'10px', color:'var(--text-dim)', textDecoration:'none', borderRight:'1px solid var(--border)', letterSpacing:'0.05em' }}>
              {l}
            </Link>
          ))}
        </div>
        <div className="mob-safe-bottom" />
      </div>

      {/* ── Feedback Modal ── */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

    </header>
  )
}

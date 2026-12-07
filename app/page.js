import { preload } from 'react-dom'
import Masthead from '../components/layout/Masthead'
import Footer from '../components/layout/Footer'
import HomeStyles from '../components/home/HomeStyles'
import HomeHero from '../components/home/HomeHero'
import AnalysisHero from '../components/home/AnalysisHero'
import { NewsSection, DealsSection, PressSection, BlogSection, HistorySection } from '../components/home/HomeSections'
import { CHAPTERS, hrefOf, isReleased } from '../lib/history/chapters'
import { getImg } from '../lib/history/img'
import Link from 'next/link'
import { fetchArticles, client } from '../sanity/lib/client'
import { getPressPage } from '../lib/pressData'
import RadarSection from '../components/home/RadarSection'
import { fetchRadarItems } from '../sanity/lib/legalCases'

export const revalidate = 120

export const metadata = {
  title: 'DownRange — Gun & Ammo Deals, News and Press Releases',
  description: 'Latest firearms news, the newest gun and ammo deals, and manufacturer press releases, checked against your state. Free weekly briefing.',
  alternates: { canonical: 'https://www.downrangeco.com' },
}

// gun.deals images are hotlink-blocked, so route them through our proxy
function proxyImg(url) {
  if (!url) return null
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    if (host === 'gun.deals') return '/api/img-proxy?url=' + encodeURIComponent(url)
  } catch { /* ignore */ }
  return url
}

const cleanDealTitle = (t = '') => t.replace(/^\[(handgun|rifle|shotgun|ammo|optic|nfa|accessories|gear|deals?|other)\]\s*/i, '').trim()

// Rule: every card has a real image. Items without one are skipped, never given a placeholder.
async function loadNews() {
  // DownRange Daily leads the news block while it is fresh (36 hours)
  const dailyRows = await client.fetch(
    `*[_type=="newsArticle" && daily==true && defined(publishedAt) && approved!=false && publishedAt > $since] | order(publishedAt desc)[0...1]{_id,title,slug,summary,excerpt,publishedAt,heroImage{asset->{url}},imageUrl}`,
    { since: new Date(Date.now() - 36 * 3600 * 1000).toISOString() }, { next: { revalidate: 120 } }).catch(() => [])
  const daily = (dailyRows || []).filter(a => a.slug?.current).map(a => ({
    _id: a._id, title: a.title, slug: a.slug.current, category: 'DownRange Daily', source: 'DownRange Co. Intel Desk',
    summary: a.summary || a.excerpt || '', publishedAt: a.publishedAt,
    image: a.heroImage?.asset?.url || (a.imageUrl && a.imageUrl.includes('cdn.sanity.io') ? a.imageUrl : null),
  })).filter(a => a.image)
  const rows = await fetchArticles(40)
  return (rows || [])
    .filter(a => a.slug?.current)
    .filter(a => !((a.source || '').toLowerCase().includes('ammoland') || a.category === 'deals'))
    .map(a => ({
      _id: a._id, title: a.title, slug: a.slug.current, category: a.category, source: a.source,
      summary: a.summary || a.excerpt || '', publishedAt: a.publishedAt,
      image: a.heroImage?.asset?.url || (a.imageUrl && a.imageUrl.includes('cdn.sanity.io') ? a.imageUrl : null),
    }))
    .filter(a => a.image)
    .filter(a => !daily.some(d => d._id === a._id))
    .slice(0, 11 - daily.length)
    .reduce((acc, a) => (acc.push(a), acc), [...daily])
}

// Latest 10 deals, newest first
async function loadDeals() {
  const rows = await client.fetch(
    `*[_type=="gunDeal" && approved==true && defined(imageUrl) && imageUrl match "*cdn.sanity.io*" && defined(externalUrl)] | order(publishedAt desc)[0..9]{
      _id, title, price, imageUrl, externalUrl, source, store, summary, publishedAt
    }`, {}, { next: { revalidate: 120 } })
  return (rows || []).map(d => ({
    _id: d._id, title: cleanDealTitle(d.title), price: d.price || null, image: proxyImg(d.imageUrl),
    url: d.externalUrl, source: d.source, store: d.store, summary: d.summary || '', publishedAt: d.publishedAt,
  })).filter(d => d.title)
}

// Live counts for the hero. Any failure just hides that chip.
async function loadStats() {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  try {
    const r = await client.fetch(
      `{"newsToday": count(*[_type=="newsArticle" && approved==true && defined(slug.current) && category!="deals" && publishedAt>=$since]),
        "dealsToday": count(*[_type=="gunDeal" && approved==true && publishedAt>=$since]),
        "press": count(*[_type=="pressRelease" && approved==true && defined(slug.current) && (defined(heroImage.asset) || imageUrl match "https://cdn.sanity.io/*")])}`,
      { since }, { next: { revalidate: 300 } })
    return { newsToday: r.newsToday || null, dealsToday: r.dealsToday || null, press: r.press || null }
  } catch { return {} }
}

async function loadPress() {
  const { items } = await getPressPage({ page: 1 })
  return (items || []).filter(p => p.image).slice(0, 8)
}

// Latest 10 published blog articles that have a real hosted image
async function loadBlog() {
  const rows = await client.fetch(
    `*[_type=="blogPost" && (status=="published" || published==true) && category != "history" && defined(slug.current) && defined(imageUrl) && imageUrl match "*cdn.sanity.io*"] | order(coalesce(publishedAt,_createdAt) desc)[0..9]{
      _id, title, "slug": slug.current, category, imageUrl, publishedAt, _createdAt, readTime
    }`, {}, { next: { revalidate: 120 } })
  return (rows || []).map(b => ({
    _id: b._id, title: b.title, slug: b.slug, category: b.category ? String(b.category).replace(/-/g, ' ') : 'Analysis',
    image: b.imageUrl, publishedAt: b.publishedAt || b._createdAt, readTime: b.readTime,
  })).filter(b => b.title)
}

// Rotating Analysis hero: newest Analysis posts + DownRange Daily from the last 14 days, real images only. Shrinks rather than showing stale items.
async function loadAnalysisHero() {
  const since = new Date(Date.now() - 14 * 86400000).toISOString()
  const [posts, daily] = await Promise.all([
    client.fetch(`*[_type=="blogPost" && (status=="published" || published==true) && category != "history" && defined(slug.current) && imageUrl match "*cdn.sanity.io*" && coalesce(publishedAt,_createdAt) > $since] | order(coalesce(publishedAt,_createdAt) desc)[0...6]{_id,title,"slug":slug.current,excerpt,imageUrl,publishedAt,_createdAt}`, { since }, { next: { revalidate: 120 } }).catch(() => []),
    client.fetch(`*[_type=="newsArticle" && daily==true && defined(slug.current) && defined(publishedAt) && approved!=false && publishedAt > $since] | order(publishedAt desc)[0...6]{_id,title,"slug":slug.current,summary,excerpt,publishedAt,heroImage{asset->{url}},imageUrl}`, { since }, { next: { revalidate: 120 } }).catch(() => []),
  ])
  const a = (posts || []).map(b => ({ _id: b._id, title: b.title, href: '/blog/' + b.slug, tag: 'Analysis', summary: b.excerpt || '', image: b.imageUrl, publishedAt: b.publishedAt || b._createdAt }))
  const d = (daily || []).map(b => ({ _id: b._id, title: b.title, href: '/news/' + b.slug, tag: 'DownRange Daily', summary: b.summary || b.excerpt || '', image: b.heroImage?.asset?.url || (b.imageUrl && b.imageUrl.includes('cdn.sanity.io') ? b.imageUrl : null), publishedAt: b.publishedAt }))
  return [...a, ...d].filter(x => x.title && x.image).sort((x, y) => new Date(y.publishedAt) - new Date(x.publishedAt)).slice(0, 5)
}

// 2A History series: released chapters first (newest first), then the next upcoming ones
function loadHistory() {
  const now = Date.now()
  const rows = CHAPTERS.map(c => {
    const img = getImg(c.hero)
    return { n: c.n, title: c.title, dek: c.dek, href: hrefOf(c), image: img && img.url, released: isReleased(c, now), releaseAt: c.releaseAt, readMin: c.readMin }
  }).filter(r => r.image)
  const out = rows.filter(r => r.released).reverse()
  const next = rows.filter(r => !r.released).slice(0, 5)
  return [...out, ...next]
}

const TOOLS = [
  { t:'Precision Calculator', h:'/ballistics' },
  { t:'Scope & Mil Tools',    h:'/tools/scope-tools' },
  { t:'Ammo Cost',            h:'/tools/ammo-cost' },
  { t:'NFA Wait Times',       h:'/nfa-tracker' },
  { t:'FFL Finder',           h:'/ffl-finder' },
  { t:'Range Finder',         h:'/ranges' },
]

export default async function HomePage() {
  preload('/img/home-hero.jpg', { as: 'image', fetchPriority: 'high' })
  const [news, deals, press, stats, blog, radar, hero] = await Promise.allSettled([loadNews(), loadDeals(), loadPress(), loadStats(), loadBlog(), fetchRadarItems(), loadAnalysisHero()])
    .then(r => r.map((p, i) => (p.status === 'fulfilled' ? p.value : (i === 3 ? {} : []))))
  const heroIds = new Set(hero.map(h => h._id))

  return (
    <>
      <Masthead />
      <HomeStyles />
      <HomeHero stats={stats} />

      <AnalysisHero items={hero} />
      <NewsSection items={news} />
      <DealsSection items={deals} />
      <PressSection items={press} />
      <BlogSection items={blog.filter(b => !heroIds.has(b._id))} />
      <HistorySection items={loadHistory()} />
      <RadarSection items={radar} />

      <section style={{ background:'var(--bg2)', borderBottom:'1px solid var(--border)' }}>
        <div className="container">
          <div className="hr-state">
            <span>Gun laws differ by state. Check yours before you buy or carry.</span>
            <Link href="/laws/my-state">CHECK MY STATE →</Link>
          </div>
        </div>
      </section>

      {/* Tools: one slim row, links to the Tools menu pages */}
      <section style={{ padding:'18px 0', background:'var(--bg2)', borderBottom:'1px solid var(--border)' }}>
        <div className="container">
          <div className="home-tools">
            <Link href="/tools" className="home-tools-h">Shooter tools</Link>
            {TOOLS.map(t => (<Link key={t.t} href={t.h} className="tool-chip">{t.t}</Link>))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER — honest */}
      <section style={{ padding:'48px 0', background:'var(--bg)', borderBottom:'1px solid var(--border)', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', fontFamily:"'Bebas Neue',cursive", fontSize:'20vw', color:'rgba(200,146,42,0.03)', top:'50%', left:'50%', transform:'translate(-50%,-50%)', whiteSpace:'nowrap', pointerEvents:'none' }}>DOWNRANGE</div>
        <div className="container" style={{ position:'relative', display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center' }}>
          <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:'clamp(2.4rem,5vw,3.6rem)', color:'var(--foreground)', lineHeight:0.95, letterSpacing:'0.02em', marginBottom:14 }}>
            Your state, <span style={{ color:'#C8922A' }}>in your inbox</span>
          </h2>
          <p style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:12, color:'#9CA3AF', lineHeight:1.7, marginBottom:22, maxWidth:480 }}>
            One weekly briefing: the best deals you can actually buy where you live, new releases, and the law changes that hit your state. Free, no spam.
          </p>
          <div style={{ width:'100%', maxWidth:520 }}>
            <iframe
              src="https://api.vantaroai.com/widget/form/VE52z36NXq734ty7pkHH"
              title="Get the weekly DownRange briefing"
              className="home-form-frame"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <Footer />

      <style dangerouslySetInnerHTML={{ __html: `
        .home-form-frame{width:100%;height:880px;border:0;border-radius:4px;background:transparent;color-scheme:normal;display:block}
        @media(max-width:640px){.home-form-frame{height:1060px}}
        .home-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
        .home-tools-h{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);text-decoration:none;margin-right:6px}
        .tool-chip{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:14px;letter-spacing:.06em;color:var(--text);text-decoration:none;border:1px solid var(--border-mid);background:var(--bg);padding:7px 12px;min-height:36px;display:inline-flex;align-items:center;transition:border-color .15s}
        .tool-chip:hover{border-color:var(--gold)}
      ` }} />
    </>
  )
}

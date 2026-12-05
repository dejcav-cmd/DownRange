import { notFound } from 'next/navigation'
import Link from 'next/link'
import Masthead from '../../../components/layout/Masthead'
import Footer from '../../../components/layout/Footer'
import BreakingTicker from '../../../components/layout/BreakingTicker'
import { fetchBreakingAlerts } from '../../../sanity/lib/client'
import Chapter from '../Chapter'
import { CHAPTERS, bySlug, hrefOf, urlOf, isReleased, BASE } from '../../../lib/history/chapters'
import { getImg } from '../../../lib/history/img'
import { CONTENT } from '../../../lib/history/content'

export const revalidate = 60
export const dynamicParams = true

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })

function load(slug) {
  const ch = bySlug(slug)
  if (!ch || ch.href) return null // chapter 1 lives at its own route
  if (!isReleased(ch)) return null
  const content = CONTENT[slug]
  if (!content) return null
  return { ch, content }
}

export async function generateMetadata({ params }) {
  const d = load(params.slug)
  const pending = bySlug(params.slug)
  if (!d && pending && !pending.href) return { title: 'Coming ' + fmtDate(pending.releaseAt) + ': ' + pending.title, description: pending.dek, robots: { index: false, follow: true } }
  if (!d) return { title: 'Chapter not published yet | DownRange', robots: { index: false } }
  const { ch, content } = d
  const hero = getImg(ch.hero)
  const url = urlOf(ch)
  return {
    title: (content.seoTitle || `${ch.title} | 2A History`).replace(/\s*\|\s*DownRange\s*$/, ''),
    description: content.seoDesc || ch.dek,
    keywords: content.keywords,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: ch.title, description: content.seoDesc || ch.dek, images: hero ? [{ url: hero.url, width: hero.w, height: hero.h }] : [], publishedTime: ch.releaseAt, authors: ['DownRange Co. Intel Desk'] },
    twitter: { card: 'summary_large_image', title: ch.title, description: content.seoDesc || ch.dek, images: hero ? [hero.url] : [] },
  }
}

export default async function Page({ params }) {
  const d = load(params.slug)
  if (!d) {
    const ch = bySlug(params.slug)
    if (!ch || ch.href || !CONTENT[params.slug]) notFound()
    // Not released yet: a friendly "coming" page so Next buttons never dead-end
    let alerts = []
    try { alerts = await fetchBreakingAlerts() } catch (e) { alerts = [] }
    const hero = getImg(ch.hero)
    const i = CHAPTERS.findIndex((c) => c.n === ch.n)
    const prev = CHAPTERS[i - 1]
    const gold = '#E5A83A'
    return (
      <>
        <Masthead />
        <BreakingTicker alerts={alerts} />
        <main style={{ background: '#09090B', color: '#F0EDE6', minHeight: '70vh', padding: '64px 20px', textAlign: 'center' }}>
          <div style={{ maxWidth: 720, margin: '0 auto' }}>
            <div style={{ font: "600 12px 'IBM Plex Mono',monospace", letterSpacing: '.14em', color: gold }}>CHAPTER {ch.n} OF {CHAPTERS.length} · PUBLISHES {fmtDate(ch.releaseAt).toUpperCase()} · 12:30 PM EST</div>
            {hero ? <img src={hero.url} alt="" style={{ width: '100%', maxHeight: 340, objectFit: 'cover', margin: '24px 0', opacity: 0.55 }} /> : null}
            <h1 style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 'clamp(2.2rem,6vw,3.6rem)', lineHeight: 1, letterSpacing: '.02em', margin: '8px 0 14px' }}>{ch.title}</h1>
            <p style={{ color: '#9CA3AF', lineHeight: 1.7, fontSize: 16 }}>{ch.dek}</p>
            <p style={{ color: '#9CA3AF', marginTop: 24 }}>This chapter is not out yet. It goes live automatically on {fmtDate(ch.releaseAt)}. Bookmark this page and come back, or catch up on what is already published.</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 28 }}>
              {prev ? <Link href={hrefOf(prev)} className="dr-btn-primary">← Chapter {prev.n}: {prev.label}</Link> : null}
              <Link href="/2a-history" className="dr-btn-outline">All chapters</Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    )
  }
  const { ch, content } = d
  let alerts = []
  try { alerts = await fetchBreakingAlerts() } catch (e) { alerts = [] }
  const now = Date.now()
  const hero = getImg(ch.hero)
  const url = urlOf(ch)
  const idx = CHAPTERS.findIndex((c) => c.n === ch.n)
  const nav = (c) => c && { n: c.n, title: c.title, href: hrefOf(c), released: isReleased(c, now), dateLabel: fmtDate(c.releaseAt) }
  const blocks = content.blocks.map((b) => (b.t === 'fig' ? { ...b, img: getImg(b.key) } : b))
  const chapter = { ...ch, dateLabel: fmtDate(ch.releaseAt) }
  const schema = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: ch.title, description: content.seoDesc || ch.dek, image: hero ? [hero.url] : [], datePublished: ch.releaseAt, dateModified: ch.releaseAt, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'DownRange Co. Intel Desk' }, publisher: { '@id': BASE + '/#organization' }, isPartOf: { '@type': 'CreativeWorkSeries', name: '2A History', url: BASE + '/2a-history' }, position: ch.n },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: '2A History', item: BASE + '/2a-history' },
      { '@type': 'ListItem', position: 3, name: ch.title, item: url } ] },
  ]
  return (
    <>
      {schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}
      <Masthead />
      <BreakingTicker alerts={alerts} />
      <Chapter ch={chapter} content={{ ...content, blocks }} hero={hero} prev={nav(CHAPTERS[idx - 1])} next={nav(CHAPTERS[idx + 1])} total={CHAPTERS.length} url={url} all={CHAPTERS.map((c) => nav(c))} />
      <Footer />
    </>
  )
}

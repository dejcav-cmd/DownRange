import { notFound } from 'next/navigation'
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
  if (!d) notFound()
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

import Masthead from '../../components/layout/Masthead'
import Footer from '../../components/layout/Footer'
import BreakingTicker from '../../components/layout/BreakingTicker'
import { fetchBreakingAlerts } from '../../sanity/lib/client'
import Hub from './Hub'
import { CHAPTERS, PARTS, hrefOf, isReleased, BASE } from '../../lib/history/chapters'
import { getImg } from '../../lib/history/img'

export const revalidate = 300

const DESC = 'A free education series on the history of the Second Amendment: English roots, the Revolution, the founders, Reconstruction, the 20th-century gun laws, Heller, Bruen and what is at stake today. A new chapter every three days.'
export const metadata = {
  title: '2A History: The Complete Story of the Second Amendment | DownRange',
  description: DESC,
  alternates: { canonical: BASE + '/2a-history' },
  openGraph: { type: 'website', url: BASE + '/2a-history', title: '2A History: From 1689 to Today | DownRange', description: DESC, images: [{ url: (getImg('hero') || {}).url }] },
  twitter: { card: 'summary_large_image', title: '2A History: From 1689 to Today', description: DESC },
}

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })

export default async function Page() {
  let alerts = []
  try { alerts = await fetchBreakingAlerts() } catch (e) { alerts = [] }
  const now = Date.now()
  const chapters = CHAPTERS.map((c) => {
    const im = getImg(c.hero)
    return { n: c.n, part: c.part, label: c.label, title: c.title, dek: c.dek, readMin: c.readMin, href: hrefOf(c), released: isReleased(c, now), dateLabel: fmtDate(c.releaseAt), img: im ? im.url : null, eraLabel: c.era >= 2026 ? 'Today' : String(c.era) }
  })
  const releasedCount = chapters.filter((c) => c.released).length
  const schema = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '2A History', description: DESC, url: BASE + '/2a-history', publisher: { '@id': BASE + '/#organization' },
      hasPart: CHAPTERS.filter((c) => isReleased(c, now)).map((c) => ({ '@type': 'Article', headline: c.title, url: BASE + hrefOf(c) })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: '2A History', item: BASE + '/2a-history' } ] },
  ]
  return (
    <>
      {schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}
      <Masthead />
      <BreakingTicker alerts={alerts} />
      <Hub chapters={chapters} parts={PARTS} hero={getImg('hero')} releasedCount={releasedCount} total={CHAPTERS.length} />
      <Footer />
    </>
  )
}

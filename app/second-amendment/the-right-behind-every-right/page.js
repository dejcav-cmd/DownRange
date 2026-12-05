import Masthead from '../../../components/layout/Masthead'
import Footer from '../../../components/layout/Footer'
import BreakingTicker from '../../../components/layout/BreakingTicker'
import { fetchBreakingAlerts } from '../../../sanity/lib/client'
import Experience from './Experience'
import images from '../../../lib/secondAmendmentImages.json'
import { URL, TITLE, DEK, PUBLISHED } from './content'

export const revalidate = 3600

const DESC = 'What the Second Amendment represents for the United States and the founders who wrote it, why it exists, and how the right to arms stands behind the rest of the Bill of Rights. An interactive read.'

export const metadata = {
  title: 'The Right Behind Every Right: The Second Amendment and the Founders',
  description: DESC,
  alternates: { canonical: URL },
  openGraph: {
    type: 'article',
    url: URL,
    title: 'The Right Behind Every Right | DownRange',
    description: DESC,
    images: [{ url: images.hero.url, width: images.hero.w, height: images.hero.h, alt: 'John Trumbull painting of the Declaration of Independence' }],
    publishedTime: PUBLISHED,
    authors: ['DownRange Co. Intel Desk'],
  },
  twitter: { card: 'summary_large_image', title: 'The Right Behind Every Right', description: DESC, images: [images.hero.url] },
}

const SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: TITLE,
    description: DEK,
    image: [images.hero.url],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
    mainEntityOfPage: URL,
    author: { '@type': 'Organization', name: 'DownRange Co. Intel Desk' },
    publisher: { '@id': 'https://www.downrangeco.com/#organization' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.downrangeco.com' },
      { '@type': 'ListItem', position: 2, name: 'The Second Amendment', item: 'https://www.downrangeco.com/second-amendment' },
      { '@type': 'ListItem', position: 3, name: TITLE, item: URL },
    ],
  },
]

export default async function Page() {
  let alerts = []
  try { alerts = await fetchBreakingAlerts() } catch (e) { alerts = [] }
  return (
    <>
      {SCHEMA.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <Masthead />
      <BreakingTicker alerts={alerts} />
      <Experience images={images} />
      <div style={{ background:'var(--bg2)', borderTop:'1px solid var(--border)', padding:'28px 0', textAlign:'center' }}>
        <a href="/2a-history" className="dr-btn-outline" style={{ marginRight: 12 }}>All chapters</a>
        <a href="/2a-history/english-roots-of-the-right-to-arms" className="dr-btn-primary">Next: Chapter 2, the English roots of the right to arms →</a>
      </div>
      <Footer />
    </>
  )
}

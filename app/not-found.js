import Link from 'next/link'

export const metadata = { title: 'Page Not Found', robots: { index: false, follow: true } }

export default function NotFound() {
  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '24px', padding: '40px' }}>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(80px, 20vw, 160px)', color: '#1F2428', lineHeight: 1 }}>404</div>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2rem', color: '#C8922A', letterSpacing: '0.05em' }}>PAGE NOT FOUND</div>
      <p style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: '13px', color: '#4B5563', textAlign: 'center', maxWidth: '400px', lineHeight: 1.7 }}>
        This page may have been retired or moved, or the URL is incorrect. Try the latest reporting or search below.
      </p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link href="/news" style={{ background: '#C8922A', color: '#000', padding: '10px 24px', fontFamily: "'IBM Plex Mono',monospace", fontWeight: 700, fontSize: '13px', textDecoration: 'none' }}>
          LATEST NEWS →
        </Link>
        <Link href="/blog" style={{ background: 'transparent', color: '#C8922A', border: '1px solid #C8922A', padding: '10px 24px', fontFamily: "'IBM Plex Mono',monospace", fontSize: '13px', textDecoration: 'none' }}>
          ANALYSIS
        </Link>
        <Link href="/search" style={{ background: 'transparent', color: '#9CA3AF', border: '1px solid var(--border)', padding: '10px 24px', fontFamily: "'IBM Plex Mono',monospace", fontSize: '13px', textDecoration: 'none' }}>
          SEARCH
        </Link>
        <Link href="/" style={{ background: 'transparent', color: '#9CA3AF', border: '1px solid var(--border)', padding: '10px 24px', fontFamily: "'IBM Plex Mono',monospace", fontSize: '13px', textDecoration: 'none' }}>
          HOME
        </Link>
      </div>
    </div>
  )
}

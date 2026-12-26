import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import type { NextRequest, NextFetchEvent } from 'next/server'
import gone from './lib/goneSlugs.json'

// Retired articles (unpublished in the Dec 2026 copyright cleanup or deleted) answer 410 Gone
// so search engines drop them faster than a 404. Refresh via the "Generate gone slugs" workflow.
const GONE = new Set<string>(gone as string[])
const GONE_HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Article Removed | DownRange</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#09090B;color:#F0EDE6;font-family:system-ui,sans-serif;text-align:center;padding:12vh 24px"><h1 style="color:#C8922A">This article has been removed</h1><p style="color:#9CA3AF">It is no longer published on DownRange.</p><p><a style="color:#C8922A" href="/news">Latest news</a> &middot; <a style="color:#C8922A" href="/blog">Analysis</a> &middot; <a style="color:#C8922A" href="/">Home</a></p></body></html>'

// Only /admin (exact path) requires auth — everything else is public
const isAdminRoute = createRouteMatcher(['/admin(.*)'])

const clerk = clerkMiddleware(async (auth, req: NextRequest) => {
  const { pathname } = req.nextUrl

  // Always allow these through — never redirect
  const alwaysPublic = [
    '/admin-login',
    '/api/',
    '/_next/',
    '/favicon',
  ]
  if (alwaysPublic.some(p => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Protect only the exact /admin route
  if (isAdminRoute(req)) {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.redirect(new URL('/admin-login', req.url))
    }
  }

  return NextResponse.next()
})

export default function middleware(req: NextRequest, evt: NextFetchEvent) {
  // News slugs skip Clerk entirely: only the 410 check runs there.
  if (req.nextUrl.pathname.startsWith('/news/')) {
    const slug = req.nextUrl.pathname.slice('/news/'.length)
    if (GONE.has(slug)) {
      return new NextResponse(GONE_HTML, {
        status: 410,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=86400, max-age=3600', 'x-robots-tag': 'noindex' },
      })
    }
    const res = NextResponse.next()
    res.headers.set('x-gone-size', String(GONE.size))
    return res
  }
  return clerk(req, evt)
}

export const config = {
  matcher: [
    '/news/:slug',
    // Protect all /admin sub-routes and /admin-login
    '/admin(.*)',
    '/admin-login(.*)',
  ],
}

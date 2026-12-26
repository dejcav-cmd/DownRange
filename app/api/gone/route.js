export const dynamic = 'force-static'

// Target of the 410 rewrites in next.config.js: retired articles answer "Gone" so search engines drop them.
const HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Article Removed | DownRange</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#09090B;color:#F0EDE6;font-family:system-ui,sans-serif;text-align:center;padding:12vh 24px"><h1 style="color:#C8922A">This article has been removed</h1><p style="color:#9CA3AF">It is no longer published on DownRange.</p><p><a style="color:#C8922A" href="/news">Latest news</a> &middot; <a style="color:#C8922A" href="/blog">Analysis</a> &middot; <a style="color:#C8922A" href="/">Home</a></p></body></html>'

export function GET() {
  return new Response(HTML, {
    status: 410,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=86400, max-age=3600', 'x-robots-tag': 'noindex' },
  })
}

export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { reportCronRun } from '@/lib/cronReporter'
import { runPressSocial } from '@/lib/pressSocial'

// Every 30 min on weekdays (UTC window covers 9-17 ET in both EST and EDT); the code gate enforces
// Mon-Fri 9:00-17:00 America/New_York. Posts ONE new manufacturer press release per run.
function isAuthorized(req) {
  const cron  = req.headers.get('x-vercel-cron')
  const auth  = req.headers.get('authorization')
  const admin = req.headers.get('x-admin-key')
  return cron === '1'
    || (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`)
    || (process.env.ADMIN_KEY && admin === process.env.ADMIN_KEY)
}

export async function GET(req) {
  if (!isAuthorized(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const t0 = Date.now()
  const url = new URL(req.url)
  const dry = url.searchParams.get('dry') === '1'
  try {
    const r = await runPressSocial({ dryRun: dry, slug: url.searchParams.get('slug') || null, force: url.searchParams.get('force') === '1' })
    const details = r.skipped ? `skipped: ${r.skipped}` : r.dryRun ? `dry-run ${r.slug}` : r.posted !== undefined && r.slug ? `posted ${r.posted}/${(r.results || []).length}: ${r.brand} ${r.slug}` : (r.message || 'ok')
    if (!dry) await reportCronRun('press-social', { status: r.ok === false ? 'failed' : 'success', ms: Date.now() - t0, details: details.slice(0, 480), ...(r.ok === false ? { error: r.error } : {}) }).catch(() => {})
    return Response.json(r)
  } catch (err) {
    await reportCronRun('press-social', { status: 'failed', ms: Date.now() - t0, error: err.message }).catch(() => {})
    return Response.json({ ok: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req) { return GET(req) }

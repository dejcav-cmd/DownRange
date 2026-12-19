export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { createClient } from '@sanity/client'
import { reportCronRun, getAllRuns } from '@/lib/cronReporter'

// Daily watchdog: catches sections whose data has gone stale even when the cron "succeeds"
// (e.g. ATF FFL list never imported, NFA tracker stuck on a baseline, press releases stalled).
// Emails an alert only when something is stale.
const ALERT_EMAIL = 'dejcav@gmail.com'
const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
  dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_API_TOKEN,
})

// type -> { label, maxDays, field } ; field = newest of _createdAt (new items) or _updatedAt (refreshed docs)
const CHECKS = [
  { type: 'newsArticle',   label: 'News feed',                 maxDays: 2,  field: '_createdAt' },
  { type: 'gunDeal',       label: 'Deals',                     maxDays: 2,  field: '_createdAt' },
  { type: 'giveaway',      label: 'Giveaways',                 maxDays: 3,  field: '_createdAt' },
  { type: 'legislation',   label: 'Laws feed',                 maxDays: 4,  field: '_createdAt' },
  { type: 'legalCase',     label: '2A Radar (legal cases)',    maxDays: 10, field: '_updatedAt' },
  // Analysis is fed by DownRange Daily (newsArticle daily==true) plus occasional blogPost pieces; the Tue/Thu blog-writer cron was retired Dec 8 2026
  { type: 'analysis',      label: 'Analysis (DownRange Daily + posts)', maxDays: 3, field: 'publishedAt',
    query: `*[(_type=="blogPost" && status=="published") || (_type=="newsArticle" && daily==true && approved==true && defined(publishedAt))] | order(coalesce(publishedAt,_createdAt) desc)[0]{ "v": coalesce(publishedAt,_createdAt) }` },
  { type: 'pressRelease',  label: 'Manufacturer press releases', maxDays: 10, field: '_createdAt' },
  { type: 'stateProfile',  label: 'State law profiles',        maxDays: 14, field: '_updatedAt' },
  { type: 'huntingContent',label: 'Hunting page',              maxDays: 14, field: '_createdAt' },
]

export async function GET(req) {
  const authHeader = req.headers.get('authorization')
  const ok = req.headers.get('x-vercel-cron') === '1'
    || (process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`)
    || req.headers.get('x-admin-key') === process.env.ADMIN_KEY
  if (!ok) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const t0 = Date.now()
  const stale = []
  try {
    const now = Date.now()
    for (const c of CHECKS) {
      const latestRow = c.query ? await sanity.fetch(c.query) : await sanity.fetch(`*[_type==$t] | order(${c.field} desc) [0] { "v": ${c.field} }`, { t: c.type })
      const latest = latestRow && latestRow.v
      const days = latest ? Math.floor((now - new Date(latest).getTime()) / 86400000) : null
      if (days == null || days > c.maxDays) stale.push(`${c.label}: newest item is ${days == null ? 'missing' : days + ' days old'} (limit ${c.maxDays})`)
    }
    // FFL finder: ATF list is manual-download monthly; expect previous month's list by the 10th.
    const d = new Date()
    if (d.getUTCDate() >= 10) {
      const prev = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7)
      const m = await sanity.fetch(`*[_type=="fflState" && state=="WA"][0].month`)
      if (!m || m < prev) stale.push(`FFL finder: ATF list is ${m || 'not loaded'}, expected ${prev}. Download the new list and attach it in the DownRange chat`)
    }
    // NFA tracker: cron "succeeds" but may be serving the built-in baseline instead of live ATF numbers.
    try {
      const runs = await getAllRuns(1)
      const last = (runs['nfa-wait-times'] || [])[0]
      const txt = String(last?.details || '') + ' ' + String(last?.error || '')
      if (!last) stale.push('NFA tracker: cron has no recorded run')
      else if (/baseline/i.test(txt) || last.status !== 'success') stale.push(`NFA tracker: not getting live ATF data (${txt.trim().slice(0, 100)})`)
    } catch {}
  } catch (e) {
    await reportCronRun('freshness-watchdog', { status: 'failed', ms: Date.now() - t0, error: e.message }).catch(() => {})
    return Response.json({ ok: false, error: e.message }, { status: 500 })
  }
  if (stale.length && process.env.RESEND_API_KEY) {
    try {
      const { Resend } = await import('resend')
      await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: 'DownRange System <dj@downrangeco.com>', to: [ALERT_EMAIL],
        subject: `[DownRange] ${stale.length} section${stale.length > 1 ? 's' : ''} with stale data`,
        html: '<div style="font-family:monospace;max-width:640px"><h3>Stale sections</h3><ul>' + stale.map(s => `<li>${s}</li>`).join('') + '</ul><p>Details: <a href="https://downrangeco.com/admin">Mission Control</a></p></div>',
      })
    } catch {}
  }
  await reportCronRun('freshness-watchdog', { status: stale.length ? 'warning' : 'success', ms: Date.now() - t0, details: stale.length ? stale.join(' | ').slice(0, 400) : 'all sections fresh' }).catch(() => {})
  return Response.json({ ok: true, stale })
}

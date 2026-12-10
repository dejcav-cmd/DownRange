// Per-source use policy. Decides how much of an outlet's work DownRange may use.
//   open    US government and court sources (public domain) and other open material: full write-ups allowed.
//   brief   everything else: our own headline, a one-sentence summary and 2-4 plain facts, then a link to the original.
//   blocked handled by the writer/source blacklist (lib/writerBlacklist.js).
// Page text and page images are only ever fetched for "open" hosts. Add overrides below as agreements are made.
const OPEN_SUFFIXES = ['.gov', '.mil', '.uscourts.gov']
const OVERRIDES = {
  // 'example.com': 'brief',   // force a mode for one host
  // CourtListener (Free Law Project) hosts public-domain federal court filings and opinions
  'courtlistener.com': 'open',
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' }
}

export function policyFor(url) {
  const host = hostOf(url)
  if (!host) return { mode: 'brief', host }
  if (OVERRIDES[host]) return { mode: OVERRIDES[host], host }
  if (OPEN_SUFFIXES.some((s) => host === s.slice(1) || host.endsWith(s))) return { mode: 'open', host }
  return { mode: 'brief', host }
}

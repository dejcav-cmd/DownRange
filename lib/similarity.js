// Overlap check between a draft and its source. A draft that repeats runs of the source's words is rejected.
const words = (s) => String(s || '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9À-ɏ]+/g, ' ').split(' ').filter(Boolean)

export function overlap(draft, source, n = 5) {
  const d = words(draft), s = words(source)
  if (d.length < n || s.length < n) return { ratio: 0, longestRun: 0 }
  const grams = new Set()
  for (let i = 0; i + n <= s.length; i++) grams.add(s.slice(i, i + n).join(' '))
  let hit = 0, total = 0
  for (let i = 0; i + n <= d.length; i++) { total++; if (grams.has(d.slice(i, i + n).join(' '))) hit++ }
  // longest shared run of words
  const sset = new Set(); for (let i = 0; i < s.length; i++) sset.add(s[i])
  let best = 0
  for (let i = 0; i < d.length; i++) {
    for (let j = 0; j < s.length; j++) {
      if (d[i] !== s[j]) continue
      let k = 0
      while (i + k < d.length && j + k < s.length && d[i + k] === s[j + k]) k++
      if (k > best) best = k
    }
  }
  return { ratio: total ? hit / total : 0, longestRun: best }
}

export const MAX_RATIO = 0.12
export const MAX_RUN = 6
export function tooSimilar(draft, source, lim = {}) {
  const o = overlap(draft, source)
  const mr = lim.maxRatio ?? MAX_RATIO, mrun = lim.maxRun ?? MAX_RUN
  return { ...o, reject: o.ratio > mr || o.longestRun > mrun }
}

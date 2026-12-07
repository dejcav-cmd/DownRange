export const dynamic = 'force-dynamic'
export const maxDuration = 120

import { postCustom } from '../../../../agent/social/socialAgent.js'

function auth(req) {
  return req.headers.get('x-admin-key') === process.env.ADMIN_KEY
}

// POST { posts: [{ platform, content }], imageUrl, title }
// Publishes hand-written copy (with tags/links already in the text) to each platform.
export async function POST(req) {
  if (!auth(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))

  // Edit an existing Facebook post to add a real page tag; revert if the tag doesn't register
  if (body.facebookEdit) {
    const { postId, message, original } = body.facebookEdit
    const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN
    const set = async (m) => fetch(`https://graph.facebook.com/v20.0/${postId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ message: m, name: m, access_token: token }),
    }).then(r => r.json())
    const upd = await set(message)
    const chk = await fetch(`https://graph.facebook.com/v20.0/${postId}?fields=message,name,message_tags&access_token=${token}`).then(r => r.json())
    const tagged = !!(chk.message_tags && Object.keys(chk.message_tags).length)
    let reverted = null
    if (!tagged && original) reverted = await set(original)
    return Response.json({ ok: true, update: upd, check: chk, tagged, reverted })
  }
  // Remove published posts by socialPost doc id (Bluesky + Facebook support deletion; X and Instagram must be removed by hand)
  if (Array.isArray(body.deleteDocs)) {
    const { createClient } = await import('@sanity/client')
    const sn = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_API_TOKEN })
    const out = []
    for (const id of body.deleteDocs) {
      const d = await sn.fetch('*[_type=="socialPost" && _id==$id][0]{platform,postId,postUrl}', { id }).catch(() => null)
      if (!d) { out.push({ id, ok: false, error: 'not found' }); continue }
      try {
        if (d.platform === 'bluesky') {
          const rkey = String(d.postUrl || '').split('/post/')[1]
          const handle = (process.env.BLUESKY_HANDLE || '').trim().replace(/^@+/, '').toLowerCase()
          const ident = handle.includes('.') ? handle : handle + '.bsky.social'
          const a = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: ident, password: (process.env.BLUESKY_APP_PASSWORD || '').trim() }) }).then(r => r.json())
          const r = await fetch('https://bsky.social/xrpc/com.atproto.repo.deleteRecord', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.accessJwt }, body: JSON.stringify({ repo: a.did, collection: 'app.bsky.feed.post', rkey }) })
          out.push({ id, platform: d.platform, ok: r.ok, status: r.status })
        } else if (d.platform === 'facebook') {
          let r = null
          for (const oid of [d.postId, process.env.FACEBOOK_PAGE_ID + '_' + d.postId]) {
            r = await fetch('https://graph.facebook.com/v20.0/' + oid + '?access_token=' + process.env.FACEBOOK_PAGE_ACCESS_TOKEN, { method: 'DELETE' }).then(r => r.json())
            if (r.success) break
          }
          out.push({ id, platform: d.platform, ok: !!r.success, resp: r })
        } else out.push({ id, platform: d.platform, ok: false, error: 'manual removal needed', postUrl: d.postUrl, postId: d.postId })
        if (out[out.length - 1].ok) await sn.patch(id).set({ status: 'deleted' }).commit()
      } catch (e) { out.push({ id, ok: false, error: e.message }) }
    }
    return Response.json({ ok: true, deleted: out })
  }
  const posts = Array.isArray(body.posts) ? body.posts : []
  const results = []
  for (const p of posts) {
    try {
      const r = await postCustom(p.platform, p.content, body.imageUrl || null, { title: body.title || '' })
      results.push({ platform: p.platform, ...r })
    } catch (e) {
      results.push({ platform: p.platform, ok: false, error: e.message })
    }
  }
  return Response.json({ ok: true, results })
}

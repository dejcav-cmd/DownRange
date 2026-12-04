#!/usr/bin/env python3
"""Replace an article's hero with a REAL photo from its original source page (rule 27).
Env: SANITY_TOKEN, GH_PAT, SLUG_MATCH (slug suffix/fragment), PICK ('' = dry run, else candidate URL).
Dry run: lists validated candidates and commits small previews to docs/hero-candidates/ for review.
"""
import base64, hashlib, io, json, os, re, sys, urllib.parse, urllib.request
from PIL import Image

TOKEN = os.environ["SANITY_TOKEN"].replace("ST=", "").strip()
GH = os.environ.get("GH_PAT", "")
SLUG = os.environ["SLUG_MATCH"]
PICK = os.environ.get("PICK", "").strip()
PREVIEW = os.environ.get("PREVIEW", "") == "1"
ALT = os.environ.get("ALT", "").strip()
FALLBACK_SRC = os.environ.get("SOURCE_URL", "").strip()
P = "vbnsqnkg"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 DownRangeBot/1.0 (https://downrangeco.com; dj@downrangeco.com)"
BAD = re.compile(r"(logo|icon|sprite|avatar|favicon|badge|emoji|social|spinner|loader|placeholder|blank\.|pixel|1x1|footer|button|gravatar|/themes/|/plugins/|default-?(share|og)|sharing|facebook|twitter|instagram|youtube|\.svg|\.gif|data:image)", re.I)
out = {"candidates": []}

def sanity_q(query, **params):
    qs = {"query": query, **{"$" + k: json.dumps(v) for k, v in params.items()}}
    r = urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/query/production?" + urllib.parse.urlencode(qs), headers={"Authorization": f"Bearer {TOKEN}"})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())["result"]

def mutate(m):
    r = urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/production", data=json.dumps({"mutations": m}).encode(), method="POST", headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())

def get(url, referer=None, limit=None):
    h = {"User-Agent": UA, "Accept": "*/*"}
    if referer: h["Referer"] = referer
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=25) as r:
        return r.read(limit) if limit else r.read(), r.headers.get("Content-Type", "")

def put_repo_file(path, data, msg):
    if not GH: return
    api = f"https://api.github.com/repos/dejcav-cmd/DownRange/contents/{path}"
    h = {"Authorization": f"Bearer {GH}", "Accept": "application/vnd.github+json", "User-Agent": "dr"}
    sha = ""
    try: sha = json.loads(urllib.request.urlopen(urllib.request.Request(api, headers=h)).read()).get("sha", "")
    except Exception: pass
    body = {"message": msg, "content": base64.b64encode(data).decode()}
    if sha: body["sha"] = sha
    urllib.request.urlopen(urllib.request.Request(api, data=json.dumps(body).encode(), method="PUT", headers=h), timeout=30).read()

def upgrade(u):
    x = urllib.parse.urlsplit(u)
    path = re.sub(r"-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp))$", r"\1", x.path, flags=re.I)
    q = [(k, v) for k, v in urllib.parse.parse_qsl(x.query) if k.lower() not in ("w", "h", "width", "height", "resize", "fit", "crop", "quality", "q")]
    return urllib.parse.urlunsplit((x.scheme, x.netloc, path, urllib.parse.urlencode(q), ""))

def kind(b):
    if b[:3] == b"\xff\xd8\xff": return "jpeg"
    if b[:8] == b"\x89PNG\r\n\x1a\n": return "png"
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP": return "webp"
    return None

art = sanity_q('*[_type=="newsArticle" && slug.current match $m][0]{_id,title,slug,imageUrl,externalUrl,source,"hero":heroImage.asset->{_id,url}}', m="*" + SLUG)
if not art: sys.exit("ARTICLE NOT FOUND")
out["article"] = art
src = art.get("externalUrl") or FALLBACK_SRC
print("article:", art["_id"], art["title"], "\nsource:", src, "\ncurrent hero:", (art.get("hero") or {}).get("url"), art.get("imageUrl"))
cur_sha = ""
for u in [(art.get("hero") or {}).get("url") or "", art.get("imageUrl") or ""]:
    m = re.search(r"/([0-9a-f]{40})-\d+x\d+", u)
    if m: cur_sha = m.group(1)

if not PICK:
    html = get(src, limit=1500000)[0].decode("utf-8", "ignore")
    urls = []
    for pat in [r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)(?::secure_url)?["\'][^>]+content=["\']([^"\']+)', r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\']', r'"(?:image|thumbnailUrl|contentUrl)"\s*:\s*"?\[?"?(https?:[^"\]]+)']:
        urls += re.findall(pat, html, re.I)
    body = re.search(r"<article.*?</article>", html, re.S | re.I)
    region = body.group(0) if body else html
    for tag in re.findall(r"<img\b[^>]*>|<source\b[^>]*>", region, re.I):
        for a in ("data-lazy-src", "data-src", "src", "data-original"):
            m = re.search(r'\b' + a + r'\s*=\s*["\']([^"\']+)', tag, re.I)
            if m: urls.append(m.group(1))
        m = re.search(r'srcset\s*=\s*["\']([^"\']+)', tag, re.I)
        if m:
            best = max((p.strip().split() for p in m.group(1).split(",") if p.strip()), key=lambda p: float(re.sub(r"[^\d.]", "", p[1]) or 0) if len(p) > 1 else 0)
            urls.append(best[0])
    seen, cands = set(), []
    for u in urls:
        u = urllib.parse.urljoin(src, u.replace("\\/", "/").replace("&amp;", "&"))
        if not u.startswith("http") or BAD.search(u): continue
        u = upgrade(u)
        if u in seen: continue
        seen.add(u); cands.append(u)
    print(len(cands), "raw candidates")
    for i, u in enumerate(cands[:14]):
        rec = {"i": i, "url": u}
        try:
            b, _ = get(u, referer=src)
            k = kind(b); rec["bytes"] = len(b); rec["kind"] = k
            if not k or len(b) < 15000: rec["reject"] = "type/size"; out["candidates"].append(rec); continue
            im = Image.open(io.BytesIO(b)); w, h = im.size; rec["wh"] = [w, h]
            sha = hashlib.sha1(b).hexdigest(); rec["sha1"] = sha
            if w < 400 or h < 240 or not (0.45 <= w / h <= 3.3): rec["reject"] = "dimensions"; out["candidates"].append(rec); continue
            rec["is_current_hero"] = (sha == cur_sha)
            rec["used_by_other_articles"] = sanity_q('count(*[_type=="newsArticle" && _id!=$id && (imageUrl match $s || heroImage.asset._ref match $s)])', id=art["_id"], s="*" + sha + "*")
            th = im.convert("RGB"); th.thumbnail((640, 640)); buf = io.BytesIO(); th.save(buf, "JPEG", quality=78)
            put_repo_file(f"docs/hero-candidates/{i}.jpg", buf.getvalue(), f"chore: hero candidate {i}")
            rec["preview"] = f"docs/hero-candidates/{i}.jpg"
        except Exception as e:
            rec["reject"] = f"error: {e}"
        out["candidates"].append(rec)
else:
    same_host = urllib.parse.urlsplit(PICK).netloc.split(".")[-2:] == urllib.parse.urlsplit(src).netloc.split(".")[-2:]
    b, _ = get(PICK, referer=src if same_host else None)
    k = kind(b); assert k and len(b) >= 15000, "pick failed validation"
    w, h = Image.open(io.BytesIO(b)).size; assert w >= 400 and h >= 240 and 0.45 <= w / h <= 3.3
    out["pick"] = {"url": PICK, "bytes": len(b), "kind": k, "wh": [w, h]}
    if PREVIEW:
        th = Image.open(io.BytesIO(b)).convert("RGB"); th.thumbnail((800, 800)); buf = io.BytesIO(); th.save(buf, "JPEG", quality=80)
        put_repo_file("docs/hero-candidates/pick.jpg", buf.getvalue(), "chore: hero pick preview")
        print("PREVIEW ONLY", out["pick"])
        put_repo_file("docs/hero-replace-result.json", json.dumps(out, indent=2).encode(), "chore: hero replace result")
        sys.exit(0)
    ct = {"jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}[k]
    r = urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/assets/images/production?filename=news-{art['_id'][-8:]}-hero.{k.replace('jpeg','jpg')}", data=b, method="POST", headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": ct})
    doc = json.loads(urllib.request.urlopen(r, timeout=60).read())["document"]
    mutate([{"patch": {"id": art["_id"], "set": {"heroImage": {"_type": "image", "asset": {"_type": "reference", "_ref": doc["_id"]}}, "imageUrl": doc["url"], **({"imageAlt": ALT} if ALT else {})}}}])
    out["applied"] = {"asset": doc["_id"], "url": doc["url"], "wh": [w, h], "from": PICK}
    print("APPLIED", out["applied"])

res = json.dumps(out, indent=2)
print(res)
put_repo_file("docs/hero-replace-result.json", res.encode(), "chore: hero replace result")

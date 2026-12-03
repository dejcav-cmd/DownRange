import re, json, urllib.request
UA = {"User-Agent": "DownRangeBot/1.0 (+https://www.downrangeco.com)"}
def get(u, n=3000000):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25); return r.status, r.read(n).decode("utf8", "ignore")
    except Exception as e: return getattr(e, "code", 0), str(e)[:60]
out = {}
PAT = re.compile(r"/(news|press|press-releases?|newsroom|media|blog|journal|article|articles|announce)[^<]*", re.I)
def scan(name, u, depth=0):
    s, t = get(u)
    if s != 200: out[name + "|" + u] = {"status": s}; return
    entries = re.findall(r"<url>\s*<loc>(.*?)</loc>(?:.*?<lastmod>(.*?)</lastmod>)?", t, re.S)
    if entries:
        m = [(l, d) for l, d in entries if PAT.search(l)]
        m.sort(key=lambda x: x[1] or "", reverse=True)
        out[name + "|" + u] = {"urls": len(entries), "news_like": len(m), "newest": m[:4]}
    elif depth < 1:
        subs = re.findall(r"<loc>(.*?)</loc>", t)
        keep = [x for x in subs if re.search(r"post|journal|news|press|blog|article", x, re.I)][:3] or subs[:1]
        out[name + "|" + u] = {"sub": keep}
        for x in keep: scan(name, x, depth + 1)
for n, u in [("taurus","https://www.taurususa.com/journal-entry-sitemap.xml"),("taurus","https://www.taurususa.com/post-sitemap.xml"),("remington","https://www.remington.com/sitemap_0.xml"),
 ("staccato","https://www.staccato2011.com/sitemap.xml"),("holosun","https://www.holosun.com/sitemap.xml"),("vortex","https://www.vortexoptics.com/sitemap.xml"),
 ("leupold","https://www.leupold.com/sitemap.xml"),("magpul","https://www.magpul.com/sitemap.xml"),("hornady","https://www.hornady.com/sitemap.xml"),
 ("nosler","https://www.nosler.com/sitemap.xml"),("armscor","https://www.armscor.com/sitemap.xml"),("americantactical","https://www.americantactical.us/sitemap.xml")]:
    scan(n, u)
for n, u in [("sightmark","https://www.sightmark.com/blogs/news.atom"),("berger","https://www.bergerbullets.com/feed/")]:
    s, t = get(u); out[n] = {"status": s, "items": re.findall(r"<title[^>]*>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</title>", t, re.S)[1:5], "dates": re.findall(r"<(?:pubDate|updated|published)>(.*?)<", t)[:5]}
json.dump(out, open("data/audit/press_discovery2.json", "w"), indent=1)

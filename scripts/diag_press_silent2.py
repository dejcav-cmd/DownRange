import re, json, urllib.request, urllib.parse
UA = {"User-Agent": "Mozilla/5.0 (compatible; DownRangeBot/1.0; +https://www.downrangeco.com)"}
def get(u, n=800000):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30); return r.status, r.read(n).decode("utf8", "ignore")
    except Exception as e: return getattr(e, "code", 0), str(e)[:80]
out = {}
def links(t, pat): return sorted(set(h for h in re.findall(r'href=["\']([^"\']+)["\']', t) if re.search(pat, h)))[:8]
s, t = get("https://www.remington.com/news"); out["remington_links"] = links(t, r"/news/[^?]+|/article|news-")
s, t = get("https://www.beretta.com/en-us/blog"); out["beretta_links"] = links(t, r"en-us/blog/[^/\"]+")
s, t = get("https://www.benelliusa.com/resources/press-releases"); out["benelli_links"] = links(t, r"press-releases/[^?]+|/news/|/press/")
for k, u in {"canik_atom": "https://www.canik.com/blogs/news.atom", "colt_feed": "https://www.colt.com/feed/", "colt_news_feed": "https://www.colt.com/category/colt-news/feed/", "walther_a": "https://www.waltherarms.com/blog/", "walther_b": "https://www.waltherarms.com/news", "walther_c": "https://waltherarms.com/", "tikka_sitemap": "https://www.sako.global/sitemap.xml"}.items():
    s, t = get(u); o = {"status": s, "len": len(t)}
    if s == 200 and "atom" in k or k.endswith("feed"): o["titles"] = re.findall(r"<title[^>]*>(.*?)</title>", t, re.S)[:4]; o["dates"] = re.findall(r"<(?:pubDate|updated|published)>(.*?)<", t)[:3]
    if k == "tikka_sitemap" and s == 200: o["news_urls"] = [x for x in re.findall(r"<loc>(.*?)</loc>", t) if "/news" in x][:10]
    if k.startswith("walther") and s == 200: o["news_links"] = links(t, r"news|blog|press")
    out[k] = o
json.dump(out, open("data/audit/press_silent2.json", "w"), indent=1)

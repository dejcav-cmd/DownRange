import re, json, urllib.request, urllib.parse
SRC = {
 "SIG Sauer": ("https://www.sigsauer.com/blog/category/company-news", "/blog/"),
 "Taurus": ("https://www.taurususa.com/company/news", "/company/news"),
 "Remington": ("https://www.remington.com/news.html", "/news"),
 "Heckler & Koch": ("https://www.hk-usa.com/news/", "/news/"),
 "Beretta USA": ("https://www.beretta.com/en-us/blog", "/blog"),
 "Colt": ("https://www.colt.com/colt-news/", "/colt-news/"),
 "Walther Arms": ("https://www.waltherarms.com/news/", "/news/"),
 "Canik": ("https://www.canik.com/blogs/news", "/blogs/news"),
 "Benelli USA": ("https://www.benelliusa.com/resources/press-releases", "/resources/press-releases"),
 "Tikka": ("https://www.sako.global/en/news", "/news"),
}
UA = {"User-Agent": "Mozilla/5.0 (compatible; DownRangeBot/1.0; +https://www.downrangeco.com)", "Accept": "text/html,application/xhtml+xml,application/xml,*/*"}
def get(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30)
        return r.status, r.read(600000).decode("utf8", "ignore")
    except Exception as e:
        return getattr(e, "code", 0), str(e)[:80]
out = {}
for b, (u, hint) in SRC.items():
    s, t = get(u)
    o = {"status": s, "len": len(t)}
    if s == 200:
        hrefs = re.findall(r'href=["\']([^"\']+)["\']', t)
        o["hint_links"] = len([h for h in hrefs if hint in h and h.rstrip('/') != u.rstrip('/')])
        o["sample"] = [h for h in hrefs if hint in h][:3]
        o["js_shell"] = bool(re.search(r'id="__next"|id="root"|ng-app|data-reactroot|window\.__NUXT', t)) and o["hint_links"] == 0
        o["title"] = (re.search(r"<title>(.*?)</title>", t, re.S) or [None, ""])[1].strip()[:80]
        base = urllib.parse.urlparse(u); root = f"{base.scheme}://{base.netloc}"
        feeds = re.findall(r'<link[^>]+type=["\']application/(?:rss|atom)\+xml["\'][^>]*href=["\']([^"\']+)', t)
        o["feeds"] = feeds[:2]
    else:
        o["body"] = t[:120]
    sm = get(f"{urllib.parse.urlparse(u).scheme}://{urllib.parse.urlparse(u).netloc}/sitemap.xml")
    o["sitemap"] = sm[0]
    out[b] = o
json.dump(out, open("data/audit/press_silent.json", "w"), indent=1)

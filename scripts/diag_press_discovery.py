import re, json, urllib.request
UA = {"User-Agent": "DownRangeBot/1.0 (+https://www.downrangeco.com)"}
def get(u, n=1500000):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25); return r.status, r.read(n).decode("utf8", "ignore")
    except Exception as e: return getattr(e, "code", 0), str(e)[:60]
out = {"sitemaps": {}, "candidates": {}}
for k, u, pat in [("taurus","https://www.taurususa.com/sitemap_index.xml","news|press|blog"),("remington","https://www.remington.com/sitemap_index.xml","news|press|blog"),("benelli","https://www.benelliusa.com/sitemap.xml","press|news|blog")]:
    s, t = get(u); o = {"status": s, "len": len(t)}
    if s == 200:
        locs = re.findall(r"<loc>(.*?)</loc>", t); o["n_locs"] = len(locs); o["sub_sitemaps"] = [x for x in locs if x.endswith(".xml")][:12]; o["matches"] = [x for x in locs if re.search(pat, x, re.I)][:12]
    out["sitemaps"][k] = o
cands = {
 "Federal": "federalpremium.com", "Hornady": "hornady.com", "Nosler": "nosler.com", "Speer": "speer.com", "CCI": "cci-ammunition.com",
 "Staccato": "staccato2011.com", "Wilson Combat": "wilsoncombat.com", "Vortex Optics": "vortexoptics.com", "Trijicon": "trijicon.com",
 "Leupold": "leupold.com", "Streamlight": "streamlight.com", "SureFire": "surefire.com", "Magpul": "magpul.com", "Aero Precision": "aeroprecisionusa.com",
 "Palmetto State Armory": "palmettostatearmory.com", "Stoeger": "stoegerindustries.com", "Tisas USA": "tisasusa.com", "Rock Island Armory": "armscor.com",
 "Hi-Point": "hi-pointfirearms.com", "Zev Technologies": "zevtech.com", "Lone Wolf": "lonewolfdist.com", "Holosun": "holosun.com", "Sightmark": "sightmark.com",
 "Hogue": "hogue.com", "Crimson Trace": "crimsontrace.com", "Sig Sauer Ammo": "sigsauer.com", "Mossberg": "mossberg.com", "American Tactical": "americantactical.us",
 "Barnes": "barnesbullets.com", "Berger": "bergerbullets.com", "Lyman": "lymanproducts.com", "Armscor": "armscor.com", "Ruger IR": "ir.ruger.com", "Daniel Defense IR": "danieldefense.com",
}
paths = ["/feed/", "/blog/feed/", "/news/feed/", "/feed", "/rss", "/sitemap.xml", "/blogs/news.atom"]
for name, dom in cands.items():
    res = {}
    for p in paths:
        s, t = get("https://www." + dom + p, 400000)
        if s == 200 and re.search(r"<rss|<feed|<urlset|<sitemapindex", t[:2000]):
            titles = re.findall(r"<title[^>]*>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</title>", t, re.S)[1:4]
            dates = re.findall(r"<(?:pubDate|updated|published|lastmod)>(.*?)<", t)[:2]
            res[p] = {"titles": [x.strip()[:70] for x in titles], "dates": dates}
        elif s in (403, 429, 520, 503): res[p] = {"status": s}
        if len([k for k, v in res.items() if "titles" in v]) >= 1 and p.endswith(("feed/", "feed", "rss", "atom")): break
    out["candidates"][name] = res
json.dump(out, open("data/audit/press_discovery.json", "w"), indent=1)

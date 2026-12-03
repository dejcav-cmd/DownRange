import re, json, urllib.request
UA = {"User-Agent": "DownRangeBot/1.0 (+https://www.downrangeco.com)"}
def get(u, n=600000):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20); return r.status, r.read(n).decode("utf8", "ignore")
    except Exception as e: return getattr(e, "code", 0), ""
brands = {"Wilson Combat":"wilsoncombat.com","Staccato":"staccato2011.com","Nighthawk Custom":"nighthawkcustom.com","Ed Brown":"edbrown.com","Cabot Guns":"cabotguns.com",
"Radical Firearms":"radicalfirearms.com","LWRC":"lwrci.com","Knights Armament":"knightarmco.com","BCM":"bravocompanyusa.com","Stag Arms":"stagarms.com","Springfield":"springfield-armory.com",
"Desert Tech":"deserttech.com","Accuracy International":"accuracyinternational.com","Franchi USA":"franchiusa.com","Stoeger":"stoegerindustries.com","Tisas USA":"tisasusa.com",
"Rock Island Armory":"armscor.com","Hi-Point":"hi-pointfirearms.com","Century Arms":"centuryarms.com","Diamondback":"diamondbackfirearms.com","Zenith Firearms":"zenithfirearms.com",
"Ithaca Gun":"ithacagun.com","Chiappa":"chiappafirearms.com","Taylor's & Co":"taylorsfirearms.com","Uberti USA":"ubertiusa.com","Cimarron":"cimarron-firearms.com",
"Heritage Mfg":"heritagemfg.com","North American Arms":"naaminis.com","Standard Manufacturing":"standardmfgllc.com","Dan Wesson":"danwessonfirearms.com","Rossi USA":"rossiusa.com",
"Howa":"legacysports.com","Thompson/Center":"tcarms.com","Anderson Manufacturing":"andersonmfg.com","Aero Precision":"aeroprecisionusa.com","PWS":"pwsusa.com","Q LLC":"q.tech",
"Zastava USA":"zastavaarmsusa.com","IWI US":"iwi.us","EAA Corp":"eaacorp.com","Steyr Arms":"steyrarms.com","Smith & Wesson IR":"ir.smith-wesson.com","Sturm Ruger":"ruger.com",
"Savage":"savagearms.com","Bergara":"bergara.online","Ruger Marlin":"marlinfirearms.com","Mossberg":"mossberg.com","Sig":"sigsauer.com","American Tactical":"americantactical.us",
"Lone Star Arms":"lonestararms.com","Sharps Bros":"sharpsbros.com","Sauer USA":"sauer-usa.com","Mauser":"mauser.com","Christensen":"christensenarms.com","Faxon":"faxonfirearms.com"}
paths = ["/news/", "/news", "/press-releases/", "/press/", "/newsroom/", "/media/", "/blog/", "/blogs/news", "/announcements", "/feed/", "/news/feed/", "/blog/feed/", "/blogs/news.atom", "/rss"]
out = {}
for name, dom in brands.items():
    res = {}
    for host in ("https://www." + dom, "https://" + dom):
        s0, _ = get(host + "/", 2000)
        if s0 == 200: break
    else: out[name] = {"home": s0}; continue
    for p in paths:
        s, t = get(host + p)
        if s != 200 or len(t) < 300: continue
        if re.search(r"<rss|<feed", t[:3000]):
            res[p] = {"feed": True, "items": len(re.findall(r"<item>|<entry>", t)), "newest": (re.findall(r"<(?:pubDate|updated|published)>(.*?)<", t) or [""])[0]}
        else:
            links = set(re.findall(r'href=["\']([^"\']*' + re.escape(p.strip("/").split("/")[0]) + r'/[^"\'#?]+)["\']', t))
            dates = re.findall(r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2},? 2026|2026-\d\d-\d\d", t)
            if links: res[p] = {"links": len(links), "sample": sorted(links)[:2], "dates2026": dates[:2]}
    out[name] = {"home": 200, "host": host, "paths": res}
json.dump(out, open("data/audit/arms.json", "w"), indent=1)

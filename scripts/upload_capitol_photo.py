import os, re, json, urllib.request, urllib.parse
# Real public-domain / CC0 photo of the U.S. Capitol (Carol M. Highsmith collection etc.) -> Sanity CDN. No generated or stock images.
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
UA = {"User-Agent": "DownRangeBot/1.0 (https://www.downrangeco.com; editorial@downrangeco.com)"}
API = "https://commons.wikimedia.org/w/api.php"
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
def api(**p):
    p["format"] = "json"; return json.loads(get(API + "?" + urllib.parse.urlencode(p)))
titles = []
for q in ("Highsmith United States Capitol dome", "Carol M. Highsmith U.S. Capitol Washington", "United States Capitol west front sunrise", "U.S. Capitol dome American flag"):
    try:
        r = api(action="query", list="search", srsearch=q, srnamespace=6, srlimit=25)
        titles += [h["title"] for h in r["query"]["search"]]
    except Exception as e: print("search error", e)
seen, result, tried, cands = set(), {}, [], []
for t in titles:
    if t in seen: continue
    seen.add(t)
    try:
        r = api(action="query", titles=t, prop="imageinfo", iiprop="url|size|mime|extmetadata")
        info = list(r["query"]["pages"].values())[0]["imageinfo"][0]; em = info["extmetadata"]
        lic = (em.get("LicenseShortName", {}).get("value", "")).lower()
        desc = (re.sub("<[^>]+>", " ", em.get("ImageDescription", {}).get("value", "")) + " " + t).lower()
        ok = (info["mime"] in ("image/jpeg","image/tiff") and info["width"] >= 2400 and 1.3 < info["width"]/info["height"] < 2.2
              and ("public domain" in lic or "cc0" in lic or lic.startswith("pd")) and any(x in desc for x in ("united states capitol","u.s. capitol","us capitol","capitol building, washington","united states capitol building"))
              and not any(x in desc for x in ("state capitol","california","texas","utah","kentucky","capitol reef","capitol hill neighborhood"))
              and not any(x in desc for x in ("protest","riot","insurrection","crowd","trump","biden","obama","inaugurat","construction","night","interior","rotunda","statue","hallway","corridor","bust","inside","library","fireworks","art ","dome,")))
        tried.append({"title": t, "ok": ok, "lic": lic, "w": info["width"], "h": info["height"]})
        if ok: cands.append((-abs(info["width"]/info["height"]-1.6), t, info, em))
    except Exception as e: tried.append({"title": t, "error": str(e)[:120]})
if cands:
    cands.sort(reverse=True)
    _, t, info, em = cands[0]
    url = info["url"]
    thumb = url
    if True:  # request a 3200px JPEG rendition (works for TIFF sources too)
        r = api(action="query", titles=t, prop="imageinfo", iiprop="url", iiurlwidth=3200)
        thumb = list(r["query"]["pages"].values())[0]["imageinfo"][0].get("thumburl", url)
    data = get(thumb)
    rq = urllib.request.Request("https://vbnsqnkg.api.sanity.io/v2024-01-01/assets/images/production?filename=us-capitol-fuse.jpg", data=data, method="POST")
    rq.add_header("Content-Type", "image/jpeg"); rq.add_header("Authorization", f"Bearer {TOKEN}")
    doc = json.loads(urllib.request.urlopen(rq, timeout=120).read())["document"]
    result = {"url": doc["url"], "file": t, "license": em.get("LicenseShortName", {}).get("value", ""),
              "credit": re.sub("<[^>]+>", "", em.get("Artist", {}).get("value", "")).strip()[:140],
              "bytes": len(data), "width": info["width"], "height": info["height"], "pageUrl": info.get("descriptionurl")}
result["tried"] = tried[:40]
json.dump(result, open("capitol_photo_result.json", "w"), indent=2); print(json.dumps(result, indent=2))

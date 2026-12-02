import os, re, json, urllib.request, urllib.parse
# Real, public-domain official group portrait of the current nine justices -> Sanity CDN. No generated or stock images.
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
UA = {"User-Agent": "DownRangeBot/1.0 (https://www.downrangeco.com; editorial@downrangeco.com)"}
API = "https://commons.wikimedia.org/w/api.php"
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
def api(**p):
    p["format"] = "json"; return json.loads(get(API + "?" + urllib.parse.urlencode(p)))
titles = ["File:Roberts Court 2022.jpg"]
try:
    for q in ("Roberts Court group portrait justices", "Supreme Court justices official group photograph 2025", "Supreme Court of the United States group portrait 2026"):
        r = api(action="query", list="search", srsearch=q, srnamespace=6, srlimit=15)
        titles += [h["title"] for h in r["query"]["search"]]
except Exception as e:
    print("search error", e)
seen, result, tried = set(), {}, []
for t in titles:
    if t in seen: continue
    seen.add(t)
    try:
        r = api(action="query", titles=t, prop="imageinfo", iiprop="url|size|mime|extmetadata")
        info = list(r["query"]["pages"].values())[0]["imageinfo"][0]
        em = info["extmetadata"]
        desc = re.sub("<[^>]+>", " ", em.get("ImageDescription", {}).get("value", "")) + " " + t
        lic = (em.get("LicenseShortName", {}).get("value", "") + " " + em.get("Copyrighted", {}).get("value", "")).lower()
        ok = ("jackson" in desc.lower() and "breyer" not in desc.lower() and "sotomayor" in desc.lower()
              and info["mime"] == "image/jpeg" and info["width"] >= 1500 and info["width"] / info["height"] > 1.2
              and any(x in lic for x in ("public domain", "pd", "cc0")) and "not public" not in lic)
        tried.append({"title": t, "ok": ok, "lic": lic.strip(), "w": info["width"], "h": info["height"]})
        if not ok: continue
        data = get(info["url"])
        rq = urllib.request.Request("https://vbnsqnkg.api.sanity.io/v2024-01-01/assets/images/production?filename=supreme-court-justices-group.jpg", data=data, method="POST")
        rq.add_header("Content-Type", "image/jpeg"); rq.add_header("Authorization", f"Bearer {TOKEN}")
        doc = json.loads(urllib.request.urlopen(rq, timeout=90).read())["document"]
        credit = re.sub("<[^>]+>", "", em.get("Artist", {}).get("value", "")).strip()
        result = {"url": doc["url"], "file": t, "license": lic.strip(), "credit": credit, "bytes": len(data), "width": info["width"], "height": info["height"]}
        break
    except Exception as e:
        tried.append({"title": t, "error": str(e)[:150]})
result["tried"] = tried[:20]
json.dump(result, open("scotus_group_result.json", "w"), indent=2); print(json.dumps(result, indent=2))

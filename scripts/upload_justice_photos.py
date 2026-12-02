import os, json, urllib.request, urllib.parse
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
UA = {"User-Agent": "DownRangeBot/1.0 (https://www.downrangeco.com; editorial@downrangeco.com)"}
PAGES = {"roberts":"John_Roberts","thomas":"Clarence_Thomas","alito":"Samuel_Alito","sotomayor":"Sonia_Sotomayor",
         "kagan":"Elena_Kagan","gorsuch":"Neil_Gorsuch","kavanaugh":"Brett_Kavanaugh","barrett":"Amy_Coney_Barrett","jackson":"Ketanji_Brown_Jackson"}
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
out = {}
for key, page in PAGES.items():
    try:
        s = json.loads(get("https://en.wikipedia.org/api/rest_v1/page/summary/" + page))
        src = (s.get("originalimage") or s.get("thumbnail"))["source"]
        fname = urllib.parse.unquote(src.split("?")[0].rstrip("/").split("/")[-1])
        if fname[:1].isdigit() and "px-" in fname: fname = fname.split("px-", 1)[1]
        em = None
        for host in ("https://commons.wikimedia.org", "https://en.wikipedia.org"):
            try:
                meta = json.loads(get(host + "/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles=" + urllib.parse.quote("File:" + fname)))
                pg = list(meta["query"]["pages"].values())[0]
                if "imageinfo" in pg:
                    em = pg["imageinfo"][0]["extmetadata"]; break
            except Exception:
                continue
        if em is None: raise Exception("no imageinfo for " + fname)
        lic = (em.get("LicenseShortName", {}).get("value", "") + " " + em.get("Copyrighted", {}).get("value", "")).lower()
        if not any(t in lic for t in ("public domain", "pd", "cc0")) or "not public" in lic:
            out[key] = {"skipped": "license: " + lic.strip(), "file": fname}; print(key, "skipped", lic); continue
        data = get(src)
        rq = urllib.request.Request(f"https://vbnsqnkg.api.sanity.io/v2024-01-01/assets/images/production?filename=justice-{key}.jpg", data=data, method="POST")
        rq.add_header("Content-Type", "image/jpeg"); rq.add_header("Authorization", f"Bearer {TOKEN}")
        doc = json.loads(urllib.request.urlopen(rq, timeout=90).read())["document"]
        out[key] = {"url": doc["url"], "file": fname, "license": lic.strip()}; print(key, "ok", lic)
    except Exception as e:
        out[key] = {"error": str(e)[:200]}; print(key, "error", e)
json.dump(out, open("scotus_justices_result.json", "w"), indent=2)

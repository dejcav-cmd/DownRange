"""Load the newest ATF national FFL list (data/ffl/MMYY-ffl-list.csv) into Sanity as one fflState-XX doc per state."""
import csv, glob, io, json, os, re, sys, urllib.request, collections
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
files = sorted(glob.glob("data/ffl/*-ffl-list.csv"), key=lambda f: (os.path.basename(f)[2:4], os.path.basename(f)[0:2]))
if not files: sys.exit("no csv")
f = files[-1]; mm, yy = os.path.basename(f)[:2], os.path.basename(f)[2:4]
month = f"20{yy}-{mm}"
rows = list(csv.DictReader(io.StringIO(open(f, encoding="utf-8-sig", errors="replace").read())))
by = collections.defaultdict(list)
for r in rows:
    st = (r.get("PREMISE_STATE") or "").strip().upper()
    lic = "-".join(x.strip() for x in [r["LIC_REGN"], r["LIC_DIST"], r["LIC_CNTY"], r["LIC_TYPE"], r["LIC_XPRDTE"], r["LIC_SEQN"]] if x and x.strip())
    if not re.fullmatch(r"[A-Z]{2}", st) or not lic: continue
    by[st].append({"lic": lic, "name": r["LICENSE_NAME"].strip(), "biz": r["BUSINESS_NAME"].strip(), "street": r["PREMISE_STREET"].strip(),
                   "city": r["PREMISE_CITY"].strip(), "zip": r["PREMISE_ZIP_CODE"].strip()[:5], "phone": r["VOICE_PHONE"].strip(), "type": r["LIC_TYPE"].strip()})
def mutate(m):
    rq = urllib.request.Request("https://vbnsqnkg.api.sanity.io/v2024-01-01/data/mutate/production", data=json.dumps({"mutations": m}).encode(), method="POST",
                                headers={"Content-Type": "application/json", "Authorization": f"Bearer {TOKEN}"})
    return json.loads(urllib.request.urlopen(rq, timeout=120).read())
res = {"month": month, "file": f, "rows": len(rows), "states": {}}
import datetime
for st, d in sorted(by.items()):
    if len(d) < 5 and st not in ("VI", "GU", "AS", "MP"): res["states"][st] = "skipped(<5)"; continue
    mutate([{"createOrReplace": {"_id": f"fflState-{st.lower()}", "_type": "fflState", "state": st, "month": month, "count": len(d),
                                 "updatedAt": datetime.datetime.utcnow().isoformat() + "Z", "dealers": d}}])
    res["states"][st] = len(d)
    print(st, len(d), flush=True)
res["total"] = sum(v for v in res["states"].values() if isinstance(v, int))
json.dump(res, open("data/ffl/last_ingest.json", "w"), indent=1)

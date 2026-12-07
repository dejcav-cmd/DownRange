import os, json, re, requests, datetime, time
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
import subprocess
first=subprocess.check_output(["git","log","--format=%h","--","docs/purge-blacklisted-writer-result.json"],text=True).split()[-1]
orig=json.loads(subprocess.check_output(["git","show",f"{first}:docs/purge-blacklisted-writer-result.json"],text=True))
rows=[f for f in orig["found"] if f["_type"]=="newsArticle"]
t=(datetime.datetime.utcnow()-datetime.timedelta(minutes=90)).strftime("%Y-%m-%dT%H:%M:%SZ")
UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36","Accept":"text/html"}
out=[]
for f in rows:
    rec={"id":f["_id"],"title":f["title"],"url":None,"byline":None,"fetch":None}
    try:
        r=requests.get(f"{API}/data/history/{D}/documents/{f['_id']}",params={"time":t},headers=H,timeout=60)
        doc=(r.json().get("documents") or [{}])[0]
        rec["url"]=doc.get("externalUrl") or doc.get("sourceUrl") or doc.get("originalUrl")
        rec["source"]=doc.get("source")
    except Exception as e: rec["fetch"]="history error "+str(e)[:80]
    if rec["url"]:
        try:
            pg=requests.get(rec["url"],headers=UA,timeout=40)
            rec["fetch"]=pg.status_code
            h=pg.text
            m=re.search(r'<meta[^>]+name=["\']author["\'][^>]+content=["\']([^"\']+)',h,re.I) or re.search(r'"author"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"',h) or re.search(r'rel=["\']author["\'][^>]*>([^<]+)<',h,re.I) or re.search(r'class=["\'][^"\']*(?:byline|author)[^"\']*["\'][^>]*>\s*(?:By\s*)?([^<]{3,60})<',h,re.I)
            rec["byline"]=m.group(1).strip() if m else None
            rec["urlHasName"]="john-petrolino" in rec["url"]
        except Exception as e: rec["fetch"]="error "+str(e)[:80]
    out.append(rec); time.sleep(1)
json.dump(out,open("docs/removed-byline-check.json","w"),indent=1)
print(json.dumps(out,indent=1))
# rerun

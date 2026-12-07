import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
doc=requests.get(f"{API}/data/query/{D}",params={"query":'*[_id=="writer-blacklist"][0]'},headers=H,timeout=60).json().get("result") or {}
entries=doc.get("entries") or []
if not any(e.get("_key")=="bearing-arms" for e in entries):
    entries.insert(0,{"_key":"bearing-arms","type":"source","name":"Bearing Arms","aliases":["bearingarms.com"],"reason":"Removed as a source by DownRange editorial decision (Dec 7, 2026).","status":"blocked","addedAt":"2026-12-07T16:30:00Z","addedBy":"DJ"})
r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":[{"createOrReplace":{"_id":"writer-blacklist","_type":"writerBlacklist","entries":entries}}]},timeout=60)
print("blacklist:",r.status_code,[e["name"] for e in entries])
# Report (do not delete) existing content that came from Bearing Arms
q='*[(defined(externalUrl) && externalUrl match "*bearingarms.com*") || (defined(sourceUrl) && sourceUrl match "*bearingarms.com*") || source=="Bearing Arms"]{_id,_type,title,"slug":slug.current,publishedAt}'
rows=requests.get(f"{API}/data/query/{D}",params={"query":q},headers=H,timeout=120).json().get("result",[])
from collections import Counter
print(Counter(x["_type"] for x in rows))
os.makedirs("docs",exist_ok=True); json.dump({"count":len(rows),"rows":rows},open("docs/bearingarms-existing-content.json","w"),indent=1)

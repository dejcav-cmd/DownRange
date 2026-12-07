import os, json, re, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
PATTERN=re.compile(r"petrolino", re.I)
SKIP={"writerBlacklist","writerBlockEvent","cronRunStore","cronRun"}  # system logs are never deleted

# 1) Make sure the blacklist doc exists and contains John Petrolino
doc=requests.get(f"{API}/data/query/{D}",params={"query":'*[_id=="writer-blacklist"][0]'},headers=H,timeout=60).json().get("result")
entries=(doc or {}).get("entries") or []
if not any("petrolino" in (e.get("name","")).lower() for e in entries):
    entries.append({"_key":"john-petrolino","name":"John Petrolino","aliases":["John Petrolino III","Petrolino","jpetrolinoiii"],"reason":"Blocked by DownRange editorial decision (Dec 7, 2026).","status":"blocked","addedAt":"2026-12-07T16:00:00Z","addedBy":"DJ"})
r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":[{"createOrReplace":{"_id":"writer-blacklist","_type":"writerBlacklist","entries":entries}}]},timeout=60)
print("blacklist doc:",r.status_code)

# 2) Find every document in the dataset that mentions him (full export)
found=[]
with requests.get(f"{API}/data/export/{D}",headers=H,stream=True,timeout=300) as resp:
    resp.raise_for_status()
    for line in resp.iter_lines():
        if not line: continue
        d=json.loads(line)
        if d.get("_type") in SKIP or "_id" not in d: continue
        txt=json.dumps(d)
        if PATTERN.search(txt):
            m=PATTERN.search(txt)
            found.append({"_id":d["_id"],"_type":d.get("_type"),"title":d.get("title") or d.get("name"),"slug":(d.get("slug") or {}).get("current") if isinstance(d.get("slug"),dict) else None,"context":txt[max(0,m.start()-120):m.end()+120]})
print("documents mentioning him:",len(found))
for f in found: print(" -",f["_type"],f["_id"],f["title"])

# 3) Delete them (and their drafts/published twins)
results=[]
for f in found:
    base=f["_id"].replace("drafts.","")
    for i in {base,"drafts."+base}:
        rr=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":[{"delete":{"id":i}}]},timeout=60)
        results.append({"id":i,"status":rr.status_code,"body":rr.text[:200] if rr.status_code!=200 else "ok"})
os.makedirs("docs",exist_ok=True)
json.dump({"found":found,"deleted":results},open("docs/purge-blacklisted-writer-result.json","w"),indent=1)
print(json.dumps(results,indent=1))

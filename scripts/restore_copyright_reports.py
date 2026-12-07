import os, json, requests, datetime
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
res=json.load(open("docs/purge-blacklisted-writer-result.json"))
ids=[f["_id"] for f in res["found"] if f["_type"]=="cronRunStore"]
t=(datetime.datetime.utcnow()-datetime.timedelta(minutes=30)).strftime("%Y-%m-%dT%H:%M:%SZ")

def prune(x):
    # drop any list item that mentions the blocked writer; keep everything else
    if isinstance(x,list): return [prune(i) for i in x if "petrolino" not in json.dumps(i).lower()]
    if isinstance(x,dict): return {k:prune(v) for k,v in x.items()}
    if isinstance(x,str):
        # string fields holding serialized JSON (the store keeps the report as a JSON string)
        try:
            j=json.loads(x)
            if isinstance(j,(list,dict)): return json.dumps(prune(j))
        except Exception: pass
    return x

out=[]
for i in ids:
    r=requests.get(f"{API}/data/history/{D}/documents/{i}",params={"time":t},headers=H,timeout=60)
    if r.status_code!=200: out.append({"id":i,"status":"history "+str(r.status_code),"body":r.text[:150]}); continue
    docs=r.json().get("documents") or []
    if not docs: out.append({"id":i,"status":"no history"}); continue
    d=prune(docs[0])
    for k in ("_rev","_updatedAt","_createdAt"): d.pop(k,None)
    left="petrolino" in json.dumps(d).lower()
    m=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":[{"createIfNotExists":d}]},timeout=60)
    out.append({"id":i,"status":m.status_code,"stillMentions":left})
json.dump(out,open("docs/restore-copyright-reports-result.json","w"),indent=1); print(json.dumps(out,indent=1)[:3000])

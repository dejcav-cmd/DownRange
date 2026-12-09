import os, json, requests, datetime as dt
TOKEN=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
U="https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production"
def q(s): return requests.get(U,params={"query":s},headers={"Authorization":"Bearer "+TOKEN}).json().get("result")
runs=q('*[_type=="cronRun"&&_createdAt>"2026-12-01T00:00:00Z"]|order(_createdAt desc)[0...4000]{jobId,job,status,ms,error,_createdAt}')
by={}
for r in runs: by.setdefault(r.get("jobId") or r.get("job"),[]).append(r)
now=dt.datetime.now(dt.timezone.utc); out=[]
for k,v in by.items():
    t=dt.datetime.fromisoformat(v[0]["_createdAt"].replace("Z","+00:00"))
    f=[x for x in v[:12] if x.get("status")!="success"]
    errs={}
    for x in f: errs[(x.get("error") or "")[:110]]=errs.get((x.get("error") or "")[:110],0)+1
    out.append({"job":k,"hoursAgo":round((now-t).total_seconds()/3600,1),"last":v[0].get("status"),"fail_last12":len(f),"runs7d":len(v),"errs":errs})
out.sort(key=lambda x:(-x["fail_last12"],-x["hoursAgo"]))
json.dump(out,open("docs/cron-audit.json","w"),indent=1)
print(json.dumps(out,indent=1)[:6000])

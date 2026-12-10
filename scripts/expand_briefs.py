import os, json, subprocess, sys
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
MODE=os.environ.get("MODE","dry"); LIMIT=int(os.environ.get("LIMIT","6"))
def post(b):
    r=subprocess.run(["curl","-s","--max-time","295","-X","POST","-H","x-admin-key: "+K,"-H","Content-Type: application/json","-d",json.dumps(b),B+"/api/admin/expand-briefs"],capture_output=True,text=True).stdout
    try: return json.loads(r)
    except Exception: return {"raw":r[:300]}
out=[]
if MODE=="dry":
    out.append(post({"limit":LIMIT,"dryRun":True})); print(json.dumps(out[0])[:3000])
    json.dump(out,open("docs/expand-briefs-dry.json","w"),indent=1)
else:
    for i in range(80):
        j=post({"limit":LIMIT}); 
        out.append({k:v for k,v in j.items() if k!="results"} if isinstance(j,dict) else j)
        if isinstance(j,dict) and "results" in j:
            out[-1]["detail"]=[{"title":r["title"][:60],"ok":r["ok"],"why":r.get("why"),"words":r.get("words")} for r in j["results"]]
        print(json.dumps(out[-1])[:400],flush=True)
        if not isinstance(j,dict) or "raw" in j or j.get("remaining",0)==0 or (j.get("ok",0)+j.get("failed",0))==0: break
    json.dump(out,open("docs/expand-briefs-result.json","w"),indent=1)

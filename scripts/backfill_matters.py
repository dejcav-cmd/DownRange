import os, json, subprocess
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
def post(b):
    r=subprocess.run(["curl","-s","--max-time","295","-X","POST","-H","x-admin-key: "+K,"-H","Content-Type: application/json","-d",json.dumps(b),B+"/api/admin/backfill-matters"],capture_output=True,text=True).stdout
    try: return json.loads(r)
    except Exception: return {"raw":r[:200]}
out=[]
for i in range(30):
    j=post({"limit":25,"days":14}); out.append(j); print(j,flush=True)
    if not isinstance(j,dict) or j.get("remainingBefore",0)<=25 or "raw" in j: break
json.dump(out,open("docs/backfill-matters-result.json","w"),indent=1)

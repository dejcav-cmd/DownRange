import os, json, subprocess
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
def get(path):
    r=subprocess.run(["curl","-s","--max-time","290","-H","x-admin-key: "+K,B+path],capture_output=True,text=True); return r.stdout
def post(path,body):
    r=subprocess.run(["curl","-s","--max-time","120","-X","POST","-H","x-admin-key: "+K,"-H","Content-Type: application/json","-d",json.dumps(body),B+path],capture_output=True,text=True); return r.stdout
out={}
w=get("/api/cron/blog-writer?mode=news")
try: out["writer"]=json.loads(w)
except Exception: out["writer"]=w[:800]
aid=out["writer"].get("id") if isinstance(out["writer"],dict) else None
if aid:
    out["social"]={}
    for p in ["bluesky","twitter","facebook","instagram"]:
        r=post(f"/api/social/cron/{p}",{"count":1,"forceArticleId":aid})
        try: out["social"][p]=json.loads(r)
        except Exception: out["social"][p]=r[:400]
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/analysis-test-result.json","w"),indent=1)
print(json.dumps(out,indent=1)[:3000])

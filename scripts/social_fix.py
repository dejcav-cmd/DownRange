import os, json, subprocess, sys
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
MODE=open("scripts/social_fix_mode.txt").read().strip()
AID="blog-dr-20261207-481zai"
def post(path,body):
    r=subprocess.run(["curl","-s","--max-time","200","-X","POST","-H","x-admin-key: "+K,"-H","Content-Type: application/json","-d",json.dumps(body),B+path],capture_output=True,text=True)
    try: return json.loads(r.stdout)
    except Exception: return r.stdout[:500]
out={"mode":MODE}
if MODE=="delete+dry":
    out["deleted"]=post("/api/admin/social-custom",{"deleteDocs":["Z4wABYAx3QIe0qS0e2NcgS","Z4wABYAx3QIe0qS0e2Nf2O","Z4wABYAx3QIe0qS0e2Nde0","czoIDtyTD65b6SuPnM7FqU"]})
if MODE in("delete+dry","dry"):
    out["dry"]={p:post(f"/api/social/cron/{p}",{"count":1,"forceArticleId":AID,"dryRun":True}) for p in ["bluesky","twitter","facebook","instagram"]}
if MODE=="post":
    out["posted"]={p:post(f"/api/social/cron/{p}",{"count":1,"forceArticleId":AID}) for p in ["bluesky","twitter","facebook","instagram"]}
json.dump(out,open("docs/social-fix-result.json","w"),indent=1)

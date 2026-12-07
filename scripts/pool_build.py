import os, json, subprocess
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
CATS=["handguns","rifles","shotguns","ammo","optics","range","hunting","carry","safety","courts","government","constitution","training","industry","history","gear"]
out={}
for c in CATS:
    for attempt in range(2):
        r=subprocess.run(["curl","-s","--max-time","295","-H","x-admin-key: "+K,f"{B}/api/admin/build-image-pool?cat={c}&per=14"],capture_output=True,text=True).stdout
        try: j=json.loads(r)
        except Exception: j={"raw":r[:200]}
        out[c]=j; print(c,json.dumps(j)[:220],flush=True)
        if isinstance(j,dict) and j.get("total",0)>=12: break
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/image-pool-result.json","w"),indent=1)

import os, json, subprocess
K=os.environ["ADMIN_KEY"]; B="https://www.downrangeco.com"
ALL="handguns,rifles,shotguns,ammo,optics,range,hunting,carry,safety,courts,government,constitution,training,industry,history,gear,legislature,federal,documents,rally,voting,retail,outdoors,security,family,competition,veterans,enforcement"
CATS=(os.environ.get("CATS") or ALL).split(",")
PER=os.environ.get("PER") or "16"
def get(path):
    r=subprocess.run(["curl","-s","--max-time","295","-H","x-admin-key: "+K,B+path],capture_output=True,text=True).stdout
    try: return json.loads(r)
    except Exception: return {"raw":r[:160]}
out={}
# 1. tag any untagged images already in the pool
for i in range(6):
    j=get("/api/admin/tag-image-pool"); out["tag%d"%i]=j; print("tag",json.dumps(j)[:160],flush=True)
    if isinstance(j,dict) and j.get("remaining",1)==0: break
# 2. grow every theme
for c in CATS:
    j=get(f"/api/admin/build-image-pool?cat={c}&per={PER}&pages=4"); out[c]=j; print(c,json.dumps(j)[:230],flush=True)
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/image-pool-result.json","w"),indent=1)

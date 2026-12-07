import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
res={}
for t in ["canadaContent","brazilContent"]:
    ids=requests.get(f"{API}/data/query/{D}",params={"query":f'*[_type=="{t}"]._id'},headers=H,timeout=120).json().get("result",[])
    n=0
    for i in range(0,len(ids),100):
        r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":[{"delete":{"id":x}} for x in ids[i:i+100]]},timeout=120)
        if r.status_code==200: n+=len(ids[i:i+100])
        else: print(r.text[:200])
    res[t]={"found":len(ids),"deleted":n}
print(res)
os.makedirs("docs",exist_ok=True); json.dump(res,open("docs/delete-intl-result.json","w"))

import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
q='*[_type=="blogPost" && (category=="history" || _id match "blog-2a-history-*")]{_id}'
ids=[d["_id"] for d in requests.get(f"https://{P}.api.sanity.io/v2024-01-01/data/query/{D}",params={"query":q},headers=H,timeout=60).json().get("result",[])]
ids=list(set(ids+[i.replace("drafts.","") for i in ids]+["drafts."+i.replace("drafts.","") for i in ids]))
r=requests.post(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/{D}",headers=H,json={"mutations":[{"delete":{"id":i}} for i in ids]},timeout=60)
out={"found":ids,"status":r.status_code}
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/remove-history-blog-entries-result.json","w"),indent=1); print(out)

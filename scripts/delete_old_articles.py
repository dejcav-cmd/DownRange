import os, json, requests, datetime
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
cut=(datetime.datetime.utcnow()-datetime.timedelta(days=90)).strftime("%Y-%m-%dT%H:%M:%SZ")
# Only sourced news (has an outside URL) and breaking alerts; never DownRange originals or the 2A History series
q=f'''*[(_type=="newsArticle" && category!="history" && (defined(externalUrl)||defined(sourceUrl)||defined(source)) || _type=="breakingAlert") && coalesce(publishedAt,_createdAt)<"{cut}"]{{_id,_type,title,"d":coalesce(publishedAt,_createdAt)}}'''
rows=requests.get(f"{API}/data/query/{D}",params={"query":q},headers=H,timeout=180).json().get("result",[])
ids=[r["_id"] for r in rows]
print("matched",len(ids))
done=0; failed=[]
for i in range(0,len(ids),100):
    chunk=ids[i:i+100]
    # published and draft variants
    muts=[{"delete":{"id":x}} for x in chunk]
    r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":muts},timeout=120)
    if r.status_code==200: done+=len(chunk)
    else: failed.append({"at":i,"status":r.status_code,"body":r.text[:300]})
from collections import Counter
os.makedirs("docs",exist_ok=True)
json.dump({"cutoff":cut,"matched":len(ids),"deleted":done,"failed":failed,"byType":Counter(r["_type"] for r in rows),"ids":ids},open("docs/delete-old-articles-result.json","w"),indent=1)
print("deleted",done,"failed",failed)

import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
q='*[_type=="newsArticle" && defined(unpublishedReason) && unpublishedReason match "*conversion failed*" && defined(origPublishedAt)]._id'
ids=requests.get(f"{API}/data/query/{D}",params={"query":q},headers=H,timeout=120).json().get("result",[])
print("restoring",len(ids))
n=0
for i in range(0,len(ids),50):
    muts=[]
    for x in ids[i:i+50]:
        muts.append({"patch":{"id":x,"set":{"briefTries":0},"unset":["unpublishedReason"],"ifRevisionID":None}} if False else {"patch":{"id":x,"unset":["unpublishedReason"],"set":{"briefTries":0}}})
    r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":muts},timeout=120)
    if r.status_code==200: n+=len(muts)
    else: print(r.text[:200])
# publishedAt restore needs per-doc value
docs=requests.get(f"{API}/data/query/{D}",params={"query":'*[_type=="newsArticle" && defined(origPublishedAt) && !defined(publishedAt)]{_id,origPublishedAt}'},headers=H,timeout=120).json().get("result",[])
m=0
for i in range(0,len(docs),50):
    muts=[{"patch":{"id":d["_id"],"set":{"publishedAt":d["origPublishedAt"]},"unset":["origPublishedAt"]}} for d in docs[i:i+50]]
    r=requests.post(f"{API}/data/mutate/{D}",headers=H,json={"mutations":muts},timeout=120)
    if r.status_code==200: m+=len(muts)
print("cleared",n,"republished",m)
os.makedirs("docs",exist_ok=True); json.dump({"cleared":n,"republished":m},open("docs/restore-unpublished-result.json","w"))

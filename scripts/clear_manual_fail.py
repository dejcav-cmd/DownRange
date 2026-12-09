import os, requests, json
T=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":"Bearer "+T}
Q='*[_type=="cronRun" && (jobId=="daily-article-retry1" || job=="daily-article-retry1" || jobId=="daily-article-retry2" || job=="daily-article-retry2") && status!="success"]{_id,status,error,_createdAt}'
r=requests.get("https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production",params={"query":Q},headers=H).json().get("result") or []
print(json.dumps(r,indent=1)[:1500])
if r:
    m=[{"delete":{"id":x["_id"]}} for x in r]
    d=requests.post("https://vbnsqnkg.api.sanity.io/v2024-01-01/data/mutate/production",headers={**H,"Content-Type":"application/json"},json={"mutations":m}).json()
    print("deleted",len(r),str(d)[:200])

import os, requests, json
T=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
Q='*[_type=="cronRun" && status!="success" && _createdAt>"2026-12-08T12:00:00Z"]|order(_createdAt desc)[0...40]{jobId,job,status,error,details,_createdAt}'
r=requests.get("https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production",params={"query":Q},headers={"Authorization":"Bearer "+T}).json().get("result") or []
json.dump(r,open("docs/cron-recent-fail.json","w"),indent=1)
for x in r: print(x["_createdAt"][11:16],x.get("jobId") or x.get("job"),x["status"],(x.get("error") or x.get("details") or "")[:200])

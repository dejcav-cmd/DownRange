import os, requests, json
T=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
Q='*[_type=="newsArticle" && _id=="daily-2026-12-10"][0]{_id,title,approved,holdReason,reviewNotes,sourceRefs,"words":length(string::split(pt::text([]),""))}'
Q='*[_id=="daily-2026-12-10"][0]{_id,title,approved,holdReason,reviewNotes,sourceRefs,body}'
r=requests.get("https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production",params={"query":Q},headers={"Authorization":"Bearer "+T}).json().get("result")
json.dump(r,open("docs/held-daily.json","w"),indent=1)
print(json.dumps({k:(v if k!="body" else len(v or "")) for k,v in (r or {}).items()})[:3000])

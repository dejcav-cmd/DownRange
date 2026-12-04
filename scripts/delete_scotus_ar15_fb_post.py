import os, json, requests
P="vbnsqnkg"; D="production"
SAN=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
FB=os.environ["FACEBOOK_PAGE_ACCESS_TOKEN"].strip()
POST_ID="122150725593341798"; DOC_ID="vS3kgDOb6wttZEutYGDw2B"
out={}
chk=requests.get(f"https://graph.facebook.com/v20.0/{POST_ID}",params={"fields":"id,message,created_time","access_token":FB},timeout=60)
out["before"]=chk.json()
if True:
    r=requests.delete(f"https://graph.facebook.com/v20.0/{POST_ID}",params={"access_token":FB},timeout=60)
    out["delete"]={"status":r.status_code,"body":r.json()}
    after=requests.get(f"https://graph.facebook.com/v20.0/{POST_ID}",params={"fields":"id","access_token":FB},timeout=60)
    out["after"]=after.json()
    if out["delete"]["body"].get("success"):
        m=requests.post(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/{D}",headers={"Authorization":f"Bearer {SAN}"},
          json={"mutations":[{"patch":{"id":DOC_ID,"set":{"status":"skipped","error":"Deleted from Facebook on request"}}}]},timeout=60)
        out["sanity"]=m.status_code
open("docs/scotus-ar15-fb-delete-result.json","w").write(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))

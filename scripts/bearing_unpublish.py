import os, json, urllib.request, urllib.parse
T=os.environ["SANITY_API_TOKEN"]; P="vbnsqnkg"; H={"Authorization":"Bearer "+T,"Content-Type":"application/json"}
def q(query):
    r=urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/query/production?query="+urllib.parse.quote(query),headers=H)
    return json.load(urllib.request.urlopen(r))["result"]
def mut(ms):
    for i in range(0,len(ms),100):
        r=urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/production",data=json.dumps({"mutations":ms[i:i+100]}).encode(),headers=H)
        urllib.request.urlopen(r).read()
arts=q('*[_type=="newsArticle" && defined(publishedAt) && (source match "Bearing*" || externalUrl match "*bearingarms.com*" || sourceUrl match "*bearingarms.com*")]{_id,publishedAt}')
alerts=q('*[_type=="breakingAlert" && active==true && (source match "Bearing*" || url match "*bearingarms.com*" || sourceUrl match "*bearingarms.com*")]{_id}')
ms=[{"patch":{"id":a["_id"],"set":{"origPublishedAt":a["publishedAt"],"unpublishedReason":"Bearing Arms source removed at the publisher's request"},"unset":["publishedAt"]}} for a in arts]
ms+=[{"patch":{"id":a["_id"],"set":{"active":False}}} for a in alerts]
mut(ms)
os.makedirs("docs",exist_ok=True); json.dump({"unpublished":len(arts),"alertsDeactivated":len(alerts)},open("docs/bearing-unpublish-result.json","w"))
print(len(arts),len(alerts))

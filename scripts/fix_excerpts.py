import os, re, json, urllib.request, urllib.parse
T=os.environ["SANITY_API_TOKEN"]; P="vbnsqnkg"
def q(query):
    u=f"https://{P}.api.sanity.io/v2024-01-01/data/query/production?query="+urllib.parse.quote(query)
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"Authorization":"Bearer "+T})))["result"]
rows=q('*[_type=="blogPost" && status=="published" && (excerpt match "Go beyond the daily*" || excerpt match "What this week*" || excerpt match "What this *means for gun owners*" || excerpt match "Explain *" || length(excerpt)>260)]{_id,title,excerpt,body}')
def exc(body):
    m=re.search(r"<p[^>]*>(.*?)</p>",body or "",re.S|re.I)
    t=re.sub(r"\s+"," ",re.sub(r"<[^>]+>"," ",m.group(1))).strip() if m else ""
    if len(t)<60: return None
    if len(t)<=175: return t
    c=t[:175]; d=max(c.rfind(". "),c.rfind("? "))
    return c[:d+1] if d>80 else c[:c.rfind(" ")]+"…"
muts=[]
for r in rows:
    e=exc(r.get("body"))
    if e: muts.append({"patch":{"id":r["_id"],"set":{"excerpt":e}}}); print(r["title"][:50],"->",e[:80])
if muts:
    req=urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/production",data=json.dumps({"mutations":muts}).encode(),headers={"Authorization":"Bearer "+T,"Content-Type":"application/json"})
    print(urllib.request.urlopen(req).status)
os.makedirs("docs",exist_ok=True); json.dump({"fixed":len(muts),"checked":len(rows)},open("docs/fix-excerpts-result.json","w"))

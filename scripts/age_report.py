import os, json, requests, datetime
from collections import Counter
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
API=f"https://{P}.api.sanity.io/v2024-01-01"
cut=(datetime.datetime.utcnow()-datetime.timedelta(days=90)).strftime("%Y-%m-%dT%H:%M:%SZ")
out={"cutoff":cut,"types":{}}
for t in ["newsArticle","breakingAlert","legislation","blogPost","pressRelease","gunDeal","gunRelease","video"]:
    q=f'{{"total":count(*[_type=="{t}"]),"old":count(*[_type=="{t}" && coalesce(publishedAt,_createdAt)<"{cut}"]),"new":count(*[_type=="{t}" && coalesce(publishedAt,_createdAt)>="{cut}"])}}'
    r=requests.get(f"{API}/data/query/{D}",params={"query":q},headers=H,timeout=60).json().get("result")
    out["types"][t]=r
# newsArticle recent breakdown
q=f'*[_type=="newsArticle" && coalesce(publishedAt,_createdAt)>="{cut}"]{{_id,category,format,editorLocked,"u":coalesce(externalUrl,sourceUrl,originalUrl,""),source,"hasHero":defined(heroImage.asset)||defined(imageUrl)}}'
rows=requests.get(f"{API}/data/query/{D}",params={"query":q},headers=H,timeout=180).json().get("result",[])
import re
def host(u):
    m=re.match(r"https?://([^/]+)",u or ""); return (m.group(1).lower() if m else "")
c=Counter(); 
for x in rows:
    h=host(x["u"]); mode="open" if re.search(r"\.(gov|mil)$",h) or h.endswith("uscourts.gov") else "brief"
    c[(x.get("format") or "full",mode)]+=1
out["recent_news_breakdown"]={f"{a}/{b}":n for (a,b),n in c.items()}
out["recent_news_categories"]=Counter(x.get("category") for x in rows)
out["top_hosts"]=Counter(host(x["u"]) for x in rows).most_common(15)
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/age-report.json","w"),indent=1,default=list)
print(json.dumps(out,indent=1,default=list))

import os, json, re, random, urllib.request, urllib.parse
T=os.environ["SANITY_API_TOKEN"]; P="vbnsqnkg"; H={"Authorization":"Bearer "+T,"Content-Type":"application/json"}
def q(query):
    r=urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/query/production?query="+urllib.parse.quote(query),headers=H)
    return json.load(urllib.request.urlopen(r))["result"]
def mut(ms):
    for i in range(0,len(ms),100):
        r=urllib.request.Request(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/production",data=json.dumps({"mutations":ms[i:i+100]}).encode(),headers=H)
        urllib.request.urlopen(r).read()
def cats_for(title,category,summary):
    t=(title+" "+(category or "")+" "+(summary or "")).lower(); out=[]
    def add(c):
        if c not in out: out.append(c)
    def has(rx): return re.search(rx,t) is not None
    if has(r"supreme court|court|ruling|judge|lawsuit|appeal|circuit|justice|v\. "): add("courts")
    if has(r"congress|senate|house|bill|legislat|governor|state law|veto|act\b|capitol|rule|atf|doj|regulat"): add("government")
    if has(r"constitution|second amendment|2a\b|bruen|rights"): add("constitution")
    if has(r"handgun|pistol|glock|revolver|sig |1911|carry|holster"): add("handguns"); add("carry")
    if has(r"rifle|ar-15|ar15|ak-47|ak47|assault|carbine|bolt"): add("rifles")
    if has(r"shotgun|12 gauge|20 gauge|skeet|trap"): add("shotguns")
    if has(r"ammo|ammunition|cartridge|caliber|grain|reload|brass"): add("ammo")
    if has(r"optic|scope|red dot|sight"): add("optics")
    if has(r"range|training|class|course|instructor"): add("range"); add("training")
    if has(r"hunt|deer|elk|duck|turkey|season|wildlife"): add("hunting")
    if has(r"safe|storage|safety|lock|child access"): add("safety")
    if has(r"history|founding|revolution|antique|historic"): add("history")
    if has(r"store|dealer|ffl|retail|manufactur|industry|recall|sales"): add("industry")
    if has(r"suppressor|silencer|nfa|barrel|magazine|parts|accessor"): add("gear")
    for c in ["government","constitution","courts","rifles","handguns","range","ammo","gear"]: add(c)
    return out
pool=q('*[_type=="imagePool"]{_id,category,imageUrl,"assetId":asset._ref}')
print("pool size",len(pool))
if len(pool)<100: raise SystemExit("pool too small")
bycat={}
for p in pool: bycat.setdefault(p["category"],[]).append(p)
use={p["_id"]:0 for p in pool}
news=q('*[_type=="newsArticle" && defined(publishedAt) && approved!=false && category!="history"]{_id,_type,title,category,summary,publishedAt,"h":heroImage.asset._ref,imageUrl}')
blog=q('*[_type=="blogPost" && status=="published" && category!="history"]{_id,_type,title,category,"summary":excerpt,"publishedAt":coalesce(publishedAt,_createdAt),imageUrl}')
docs=sorted(news+blog,key=lambda d:d["publishedAt"] or "",reverse=True)
def hsh(d):
    if d.get("h"): return d["h"]
    m=re.search(r"([0-9a-f]{40})-",d.get("imageUrl") or ""); return ("image-"+m.group(1)) if m else None
poolassets={p["assetId"] for p in pool}
cnt={}
for d in docs:
    h=hsh(d); cnt[h]=cnt.get(h,0)+1
seen=set(); recent=[]; ms=[]; changed=0
for d in docs:  # newest first
    h=hsh(d)
    keep = h is not None and cnt[h]==1 and h not in recent[-14:]
    if h is not None and cnt[h]>1 and h not in seen and h not in recent[-14:] and h not in poolassets: keep=True   # keep one (newest) holder of a shared outlet-era image
    if h: seen.add(h)
    if keep: recent.append(h); continue
    # choose pool image
    pick=None
    for c in cats_for(d["title"] or "",d.get("category"),d.get("summary"))[:5]:
        cand=[p for p in bycat.get(c,[]) if p["assetId"] not in recent[-14:]]
        if not cand: continue
        m=min(use[p["_id"]] for p in cand); low=[p for p in cand if use[p["_id"]]==m]
        pick=random.choice(low); break
    if not pick:
        cand=[p for p in pool if p["assetId"] not in recent[-14:]]; pick=random.choice(cand)
    use[pick["_id"]]+=1; recent.append(pick["assetId"]); changed+=1
    if d["_type"]=="newsArticle":
        ms.append({"patch":{"id":d["_id"],"set":{"heroImage":{"_type":"image","asset":{"_type":"reference","_ref":pick["assetId"]}},"imageUrl":pick["imageUrl"]}}})
    else:
        ms.append({"patch":{"id":d["_id"],"set":{"imageUrl":pick["imageUrl"]}}})
mut(ms)
now=__import__("datetime").datetime.utcnow().isoformat()+"Z"
mut([{"patch":{"id":pid,"set":{"usedCount":n,"lastUsedAt":now}}} for pid,n in use.items()])
res={"docs":len(docs),"changed":changed,"poolSize":len(pool),"maxUse":max(use.values()),"minUse":min(use.values())}
os.makedirs("docs",exist_ok=True); json.dump(res,open("docs/rotate-images-result.json","w")); print(res)

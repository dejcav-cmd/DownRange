import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
H={"Authorization":f"Bearer {TOK}"}
SLUG="ar-15-bans-at-scotus-a-win-could-come-with-a-catch-729623"
def q(query, **params):
    r=requests.get(f"https://{P}.api.sanity.io/v2024-01-01/data/query/{D}",params={"query":query,**{f"${k}":json.dumps(v) for k,v in params.items()}},headers=H,timeout=60)
    return r.json().get("result")
out={}
out["article"]=q('*[slug.current==$s]{_id,_type,title,"slug":slug.current,sourceUrl,sourceName,url,originalUrl,link,imageUrl,"heroAsset":heroImage.asset._ref,heroImage,source,publishedAt}',s=SLUG)
out["socialPosts"]=q('*[_type=="socialPost" && (articleSlug==$s || content match $m || mediaUrl match "990ffe2de334*")]{_id,platform,status,postId,postUrl,mediaUrl,articleTitle,postedAt,content}',s=SLUG,m="*AR-15*")
cfg=q('*[_type=="socialConfig"][0]{facebookPageId,instagramHandle,enabled}')
out["config"]=cfg
out["env_present"]={k:bool(os.environ.get(k)) for k in ["FACEBOOK_PAGE_ACCESS_TOKEN","INSTAGRAM_ACCESS_TOKEN","ADMIN_KEY"]}
open("docs/scotus-ar15-discovery.json","w").write(json.dumps(out,indent=2))
print(json.dumps(out,indent=2)[:6000])

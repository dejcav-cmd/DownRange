import os, json, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
img=json.load(open("lib/secondAmendmentImages.json"))["hero"]["url"]
URL="https://www.downrangeco.com/second-amendment/the-right-behind-every-right"
doc={"_id":"blog-the-right-behind-every-right","_type":"blogPost",
 "title":"The Right Behind Every Right: What the Second Amendment Means to America",
 "slug":{"_type":"slug","current":"the-right-behind-every-right"},
 "author":"DownRange Co. Intel Desk","category":"history",
 "excerpt":"An interactive long read: what the Founders meant, the original 1789 text and Madison's drafts, how the Second Amendment backs every other right, and what it means to you today.",
 "body":"<p>This is an interactive long read. <a href=\""+URL+"\">Open the full experience</a>.</p>",
 "imageUrl":img,"imageAlt":"The Founding Fathers","readTime":14,"status":"published","featured":True,
 "publishedAt":"2026-12-04T17:00:00Z","editorLocked":True,"qualityReviewed":True,
 "tags":["Second Amendment","Founding Fathers","Bill of Rights","James Madison","2A","Constitution"]}
r=requests.post(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/{D}",headers={"Authorization":f"Bearer {TOK}"},json={"mutations":[{"createOrReplace":doc}]},timeout=60)
out={"status":r.status_code,"body":r.json()}
os.makedirs("docs",exist_ok=True); json.dump(out,open("docs/second-amendment-blog-entry-result.json","w"),indent=1); print(out)

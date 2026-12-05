import os, json, re, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
UA={"User-Agent":"DownRangeBot/1.0 (https://www.downrangeco.com; dj@downrangeco.com) python-requests"}
API="https://commons.wikimedia.org/w/api.php"
WANT={
 "c16":["Highsmith United States Capitol west front Library of Congress","Highsmith Supreme Court building steps columns","United States Capitol building Washington Highsmith"],
 "c17":["Highsmith Lincoln Memorial Library of Congress","Highsmith Jefferson Memorial Washington","Highsmith National Archives building Washington"],
}
OK=("public domain","cc0","cc by","pd")
path="lib/history/images.json"
out=json.load(open(path))
used={v.get("source") for v in out.values() if isinstance(v,dict)}
for key,queries in WANT.items():
    if out.get(key,{}).get("url"): continue
    done=False
    for q in queries:
        if done: break
        try:
            r=requests.get(API,params={"action":"query","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":15,"prop":"imageinfo","iiprop":"url|size|mime|extmetadata","iiurlwidth":2400,"format":"json"},headers=UA,timeout=60).json()
            for page in sorted((r.get("query",{}).get("pages") or {}).values(),key=lambda p:p.get("index",99)):
                ii=(page.get("imageinfo") or [None])[0]
                if not ii or ii.get("mime") not in ("image/jpeg","image/png"): continue
                if ii["width"]<1600 or ii["height"]<900: continue
                src="https://commons.wikimedia.org/wiki/"+page["title"].replace(" ","_")
                if src in used: continue
                meta=ii.get("extmetadata",{})
                lic=meta.get("LicenseShortName",{}).get("value","")
                if not lic.lower().startswith(OK): continue
                data=requests.get(ii.get("thumburl") or ii["url"],headers=UA,timeout=120).content
                if data[:3]!=b"\xff\xd8\xff" and data[:4]!=b"\x89PNG": continue
                fn=re.sub(r"[^A-Za-z0-9._-]","_",page["title"].split(":",1)[1])
                up=requests.post(f"https://{P}.api.sanity.io/v2024-01-01/assets/images/{D}?filename={fn}",headers={"Authorization":f"Bearer {TOK}","Content-Type":"image/jpeg" if data[:2]==b"\xff\xd8" else "image/png"},data=data,timeout=180)
                doc=up.json().get("document",{})
                if not doc.get("url"): continue
                artist=re.sub("<[^>]+>","",meta.get("Artist",{}).get("value",""))[:120]
                out[key]={"url":doc["url"],"w":doc["metadata"]["dimensions"]["width"],"h":doc["metadata"]["dimensions"]["height"],"license":lic,"artist":artist,"source":src,"title":page["title"],"bytes":len(data),"status":up.status_code}
                used.add(src); done=True; break
        except Exception as e:
            print("err",key,q,str(e)[:150])
    if not done: out[key]={"error":"no suitable image found"}
open(path,"w").write(json.dumps(out,indent=2))
print(json.dumps({k:out[k] for k in WANT},indent=2))

# Append chapters 16-17 to the release schedule (img = hero CDN url)
sp="lib/history/schedule.json"
sched=json.load(open(sp))
have={c["n"] for c in sched}
NEW=[
 (16,"2028-blue-wave-court-expansion-and-the-second-amendment","2028, the Blue Wave and a Bigger Court: What It Could Mean for the Second Amendment","Democrats won the House, the Senate and Texas in 2026, and a new campaign pushes a 13-justice Court. What a bigger Court could and could not do to the right.","2027-01-16T17:30:00Z","c16",12,"#2028"),
 (17,"what-socialism-means-today-and-what-it-means-for-gun-rights","What Socialism Means Today, and What It Means for Gun Rights","Socialism, communism and social democracy are not the same. What the American movement proposes, who governs the countries people name, and what each does with guns.","2027-01-19T17:30:00Z","c17",13,"#Socialism"),
]
for n,slug,title,dek,rel,key,rm,tag in NEW:
    if n in have: continue
    url=out.get(key,{}).get("url")
    if not url: print("no image for",key,"- not scheduling"); continue
    sched.append({"n":n,"slug":slug,"title":title,"dek":dek,"releaseAt":rel,"img":url,"readMin":rm,"tag":tag})
json.dump(sched,open(sp,"w"),indent=2)
print("schedule entries:",len(sched))

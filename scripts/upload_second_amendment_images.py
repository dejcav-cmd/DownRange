import os, json, re, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
UA={"User-Agent":"DownRangeBot/1.0 (https://www.downrangeco.com; dj@downrangeco.com) python-requests"}
WANT=[
 ("hero","File:Declaration of Independence (1819), by John Trumbull.jpg",2400),
 ("madison","File:James Madison.jpg",900),
 ("mason","File:George Mason.jpg",900),
 ("henry","File:Patrick Henry Rothermel.jpg",1200),
 ("billofrights","File:Bill of Rights Pg1of1 AC.jpg",2000),
]
out={}
for key,title,w in WANT:
    try:
        r=requests.get("https://commons.wikimedia.org/w/api.php",params={"action":"query","titles":title,"prop":"imageinfo","iiprop":"url|size|mime|extmetadata","iiurlwidth":w,"format":"json"},headers=UA,timeout=60).json()
        page=list(r["query"]["pages"].values())[0]
        ii=(page.get("imageinfo") or [None])[0]
        if not ii: out[key]={"error":"not found","title":title}; continue
        meta=ii.get("extmetadata",{})
        lic=meta.get("LicenseShortName",{}).get("value","")
        author=re.sub("<[^>]+>","",meta.get("Artist",{}).get("value",""))[:120]
        data=requests.get(ii.get("thumburl") or ii["url"],headers=UA,timeout=120).content
        if data[:3]!=b"\xff\xd8\xff" and data[:4]!=b"\x89PNG": out[key]={"error":"not jpeg/png","title":title}; continue
        fn=re.sub(r"[^A-Za-z0-9._-]","_",title.split(":",1)[1])
        up=requests.post(f"https://{P}.api.sanity.io/v2024-01-01/assets/images/{D}?filename={fn}",headers={"Authorization":f"Bearer {TOK}","Content-Type":"image/jpeg" if data[:2]==b"\xff\xd8" else "image/png"},data=data,timeout=180)
        doc=up.json().get("document",{})
        out[key]={"url":doc.get("url"),"w":doc.get("metadata",{}).get("dimensions",{}).get("width"),"h":doc.get("metadata",{}).get("dimensions",{}).get("height"),"license":lic,"artist":author,"source":"https://commons.wikimedia.org/wiki/"+title.replace(" ","_"),"bytes":len(data),"status":up.status_code}
    except Exception as e:
        out[key]={"error":str(e)[:200],"title":title}
os.makedirs("lib",exist_ok=True)
open("lib/secondAmendmentImages.json","w").write(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))

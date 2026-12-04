import os, json, re, requests
P="vbnsqnkg"; D="production"
TOK=os.environ["SANITY_API_TOKEN"].replace("ST=","").strip()
UA={"User-Agent":"DownRangeBot/1.0 (https://www.downrangeco.com; dj@downrangeco.com) python-requests"}
WANT=[
 ("c02","File:Optocht met Willem III en Mary naar de kroning in Westminster Abbey, 1689 The Proceeding to the Coronation of their Majesties King William and Queen Mary from Westmr. Hall to Westmr. Abby 11. Apr. 1689 (titel op object), RP-P-OB-82.661.jpg",2400),
 ("c03","File:Battle of Lexington Detail.jpg",2400),
 ("c05","File:The Federalist (1788).jpg",1600),
 ("c06","File:A republican form of government and no domestic violence.jpg",1600),
 ("c07","File:The Freedmen's Bureau - Drawn by A.R. Waud. LCCN92514996.jpg",2400),
 ("c08","File:John Dillinger mug shot.jpg",1400),
 ("c08b","File:President Johnson signs Gun Control Act of 1968.jpg",500),
 ("c09","File:JamesBrady BillClinton.jpg",1000),
 ("c09b","File:President Ronald Reagan During The Signing Ceremony for S. 49 The Firearms Owners' Protection Act of 1986 with Robert Dole Strom Thurmond James Mcclure Orrin Hatch James Abdnor Stev - DPLA - f8bc44edf7cd2df75b68c14e3abbc051.jpg",2000),
 ("c10","File:U.S. Supreme Court building, Washington, D.C LCCN2011631106.tif",2400),
 ("c11","File:U.S. Supreme Court building-m.jpg",2400),
 ("c12","File:Dome, U.S. Capitol, Washington, D.C LCCN2011633827.tif",2400),
 ("c13","File:Washington Monument, Washington, D.C LCCN2011630604.tif",2400),
 ("c14","File:July 4th fireworks, Washington, D.C. (LOC).jpg",2400),
 ("c15","File:The Minute Man, Concord, Mass (66007).jpg",1600),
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
os.makedirs("lib/history",exist_ok=True)
open("lib/history/images.json","w").write(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))

import os, json, subprocess, time
log=[]
for i in range(200):
    try:
        r=subprocess.run(["curl","-s","--max-time","290","-X","POST","-H","x-admin-key: "+os.environ["ADMIN_KEY"],"-H","Content-Type: application/json","-d",'{"limit":30,"concurrency":6}',"https://www.downrangeco.com/api/admin/convert-to-briefs"],capture_output=True,text=True,timeout=300)
        d=json.loads(r.stdout)
    except Exception as e:
        print("bad response",e); time.sleep(10); 
        if i>5 and not log: break
        continue
    s={k:d.get(k) for k in ["remainingBefore","processed","ok","failed","errors","error"]}
    print(s, flush=True); log.append(s)
    if d.get("remainingBefore")==0 or d.get("processed",0)==0: break
    time.sleep(3)
os.makedirs("docs",exist_ok=True); json.dump(log,open("docs/convert-to-briefs-log.json","w"),indent=1)

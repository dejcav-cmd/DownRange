import json, os, re, sys, time, datetime, urllib.request
SITE = "https://www.downrangeco.com"
URL = SITE + "/2a-history"
LOG = "data/social/2a-history-launch-log.json"
log = json.load(open(LOG)) if os.path.exists(LOG) else []
if log and log[-1].get("posted"):
    print("Launch post already sent"); raise SystemExit(0)
hero = json.load(open("lib/secondAmendmentImages.json"))["hero"]["url"]

COPY = ("Every right in America has a story. The Second Amendment's story spans 1689 to today: a king who disarmed his people, a war that began over gunpowder, a Bill of Rights, Reconstruction, landmark courts and the fight still unfolding now. "
        "We are launching 2A History, a free series of 15 fact-checked chapters, because a right you understand is a right you can defend. "
        "No slogans. Primary sources, timelines, both sides of every argument, and a clear plan for what you can do. A new chapter every 3 days, starting today. Read it. Share it. Pass it on.")
HOOK = "#2AHistory"

def xw(t):
    w = 0
    for tok in re.split(r"(https?://\S+)", t):
        if tok.startswith("http"): w += 23; continue
        for c in tok: w += 2 if ord(c) > 0x2E7F else 1
    return w
def gl(t): return len(t)
def trim(text, limit, weigh):
    if weigh(text) <= limit: return text
    out = ""
    for c in text:
        if weigh(out + c) > limit: break
        out += c
    m = list(re.finditer(r"[.!?](?=\s|$)", out))
    if m and weigh(out[:m[-1].end()]) >= limit * 0.55: return out[:m[-1].end()].strip()
    return re.sub(r"[\s,;:\-]+\S*$", "", out).rstrip(",;:- ") + "."

SHORT = ("Every right has a story. The Second Amendment's runs from 1689 to today. We're launching 2A History: a free 15-chapter, fact-checked series with sources, timelines and both sides of every argument. A new chapter every 3 days. Know the right you defend.")
xfoot = f"\n\n{URL}\n#SecondAmendment #2A {HOOK} #DownRange"
bfoot = f"\n\n{URL}\n#SecondAmendment #2A {HOOK}"
tw = trim(SHORT, 278 - xw(xfoot), xw) + xfoot
bsky = trim(COPY, 298 - gl(bfoot), gl) + bfoot
INSIDE = " Inside: English roots and the 1689 Bill of Rights, Lexington and Concord, the founders' own words, Reconstruction and the Freedmen, the first federal gun laws, Heller, McDonald, Bruen and Rahimi, where the law stands today, what gun-control advocates actually propose, how it reaches your daily life, and how to protect your rights lawfully. Free on downrangeco.com, with sources and a quiz in every chapter."
fbfoot = f"\n\nStart the series: {URL}?utm_source=facebook&utm_medium=social&utm_campaign=2a_history_launch\n\n#SecondAmendment #2A #2AHistory #BillOfRights #Constitution #AmericanHistory #GunRights #FoundingFathers #DownRange"
fb = trim(COPY + INSIDE, 1800, gl) + fbfoot
igfoot = "\n\n📖 The full series: link in bio\n\n#SecondAmendment #2A #2AHistory #BillOfRights #Constitution #AmericanHistory #USHistory #History #GunOwners #GunRights #Liberty #FoundingFathers #RightToBearArms #ConstitutionalRights #LearnHistory #DownRange"
ig = trim(COPY + INSIDE, 2150 - gl(igfoot), gl) + igfoot
posts = [{"platform": "bluesky", "content": bsky}, {"platform": "facebook", "content": fb},
         {"platform": "instagram", "content": ig}, {"platform": "twitter", "content": tw}]
print({p["platform"]: (xw(p["content"]) if p["platform"] == "twitter" else gl(p["content"])) for p in posts})

def send(plist):
    body = json.dumps({"posts": plist, "imageUrl": hero, "title": "2A History: A Free Series on the Second Amendment, 1689 to Today"}).encode()
    rq = urllib.request.Request(SITE + "/api/admin/social-custom", data=body, method="POST",
        headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
    try: return json.loads(urllib.request.urlopen(rq, timeout=170).read())
    except Exception as e: return {"ok": False, "error": str(e), "results": []}
def summarize(out):
    return {r.get("platform"): {"ok": bool(r.get("ok")), "error": (r.get("error") or "")[:160]} for r in out.get("results", [])}
res = summarize(send(posts))
failed = [p for p in posts if not res.get(p["platform"], {}).get("ok")]
if failed and len(failed) < len(posts):
    time.sleep(90); res.update(summarize(send(failed)))
print(json.dumps(res, indent=2))
if any(v["ok"] for v in res.values()):
    log.append({"at": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"), "posted": True, "results": res})
    os.makedirs(os.path.dirname(LOG), exist_ok=True); json.dump(log, open(LOG, "w"), indent=2)
else:
    sys.exit(1)

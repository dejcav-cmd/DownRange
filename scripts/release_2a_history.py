import json, os, re, sys, time, datetime, urllib.request, urllib.error
import requests

EVENT = sys.argv[1] if len(sys.argv) > 1 else "workflow_dispatch"
FORCE = sys.argv[2] if len(sys.argv) > 2 else ""   # optional chapter number to force
SITE = "https://www.downrangeco.com"
LOG = "data/social/2a-history-log.json"
P, D = "vbnsqnkg", "production"
SCHED = json.load(open("lib/history/schedule.json"))

# Social copy per chapter: (long copy in complete sentences, hook hashtag)
COPY = {
 2: ("Before 1791, there was 1689. After a revolution, Parliament wrote an English Bill of Rights that recognized the right of Protestant subjects to have arms for their defence, a response to a king who had disarmed his opponents. Chapter 2 of our 2A History series traces the roots the American founders inherited, with the primary sources and the arguments about what the 1689 text really meant.", "#BillOfRights1689"),
 3: ("April 19, 1775: British troops marched to seize colonial gunpowder and arms at Concord, and the first shots of the Revolution were fired at Lexington. Chapter 3 of 2A History explains why arms came first in the American story, with fact-checked details on what happened that day and what the founders took from it.", "#Lexington"),
 4: ("In 1776 Virginia adopted George Mason's Declaration of Rights. In 1787 the Constitutional Convention voted 10 to 0 against adding a bill of rights. Chapter 4 shows how the states, and the loudest critics of the Constitution, pushed the proposals that became the Second Amendment, and what each version actually said.", "#GeorgeMason"),
 5: ("What did Hamilton and Madison really say about the militia and an armed people? Federalist 29 and Federalist 46 are quoted in every gun debate. Chapter 5 reads them in context, with the Militia Act of 1792, and shows where historians on both sides disagree.", "#FederalistPapers"),
 6: ("After the Civil War, Southern states passed Black Codes that barred freed people from keeping firearms without a license. Congress answered with the Freedmen's Bureau Act, which named the constitutional right to bear arms, and the Fourteenth Amendment. Chapter 6 follows the primary sources and what the Supreme Court later made of them.", "#Reconstruction"),
 7: ("On Easter Sunday 1873, an armed mob killed an estimated 60 to 150 Black men at the Colfax, Louisiana courthouse. Three years later, United States v. Cruikshank limited the reach of the Second Amendment and the Enforcement Acts. Chapter 7 covers the massacre, the ruling, and why the right did not apply to the states until 2010.", "#Cruikshank"),
 8: ("From the 1934 National Firearms Act to the 1939 Miller decision and the 1968 Gun Control Act, federal gun law was built in the shadow of gangsters and assassinations. Chapter 8 of 2A History covers what each law did, what the Court said in Miller, and what changed for the NFA tax in 2026.", "#NFA"),
 9: ("The Firearm Owners Protection Act, the Hughes Amendment, the Brady Act and the 1994 assault weapons ban pulled federal law in both directions between 1986 and 2004. Chapter 9 explains each law, what it did, and why the evidence on the ban is still disputed.", "#BradyAct"),
 10: ("In 2008 the Supreme Court held for the first time, 5 to 4, that the Second Amendment protects an individual right to keep a firearm at home. In 2010 it applied that right to the states. Chapter 10 explains District of Columbia v. Heller and McDonald v. Chicago, and what the Court said remained lawful.", "#Heller"),
 11: ("Bruen (2022) replaced interest balancing with a test built on text and history. Rahimi (2024) showed the test is not a demand for a historical twin. Chapter 11 explains both decisions, the votes, and why lower courts are still sorting out what counts as a historical analogue.", "#Bruen"),
 12: ("On December 2, 2026 the Supreme Court heard arguments on state bans of AR-15-style rifles. Earlier this year it decided Wolford and Hemani. Chapter 12 is a fact-checked snapshot of where the Second Amendment stands today, state by state, with what each report on the argument actually said.", "#2ANews"),
 13: ("Do gun-control groups want to repeal the Second Amendment or confiscate guns? We checked the record: what candidates and officials have actually said, what the main federal bill actually does, and what has no evidence behind it. Chapter 13 separates documented positions from claims, and gives each side's argument.", "#GunPolicy"),
 14: ("Law arrives at the counter, at the range and at the state line. Chapter 14 follows what changed in 2026 for buying, permits, carrying, NFA items and transfers, including Washington's new permit-to-purchase law and the $0 NFA tax on suppressors and short-barreled rifles.", "#GunOwners"),
 15: ("The wins in this series came from lawsuits, elections and public comments, not from anger. Chapter 15 is a practical, lawful plan to protect your rights: know your state laws, vote, comment on proposed rules, back the litigation, train, and bring a new shooter. It includes a checklist you can save.", "#2AAction"),
 16: ("Democrats won the House, the Senate and Texas in 2026, and a campaign is now pushing 2028 candidates to expand the Supreme Court from nine to 13. Chapter 16 separates what a bigger Court could and could not do to the Second Amendment: it cannot delete the text, but the right has always depended on the Court's votes. Sourced, both sides, with the AR-15 ruling due by June 2027.", "#2028"),
 17: ("Socialism, communism, social democracy and democratic socialism get mixed up constantly. Chapter 17 defines each from standard references, quotes what the Democratic Socialists of America actually put in writing, checks who really governs Germany, France, Canada and Brazil, and shows what each country does with guns. Facts first, claims attributed.", "#Socialism"),
}

now = datetime.datetime.utcnow()
today = now.strftime("%Y-%m-%d")
log = json.load(open(LOG)) if os.path.exists(LOG) else []
logged = {e.get("n") for e in log if e.get("posted")}
def _due(c):
    t = datetime.datetime.strptime(c["releaseAt"], "%Y-%m-%dT%H:%M:%SZ")
    # due from 45 min before the slot (the job waits for it) until 4 days after, so a dropped or late
    # scheduled run still posts the chapter instead of skipping it when the UTC date has rolled over
    return t - datetime.timedelta(minutes=45) <= now and now - t <= datetime.timedelta(days=4)
if FORCE:
    ch = next(c for c in SCHED if str(c["n"]) == FORCE)
else:
    pending = [c for c in SCHED if _due(c) and c["n"] not in logged]
    ch = pending[-1] if pending else None
if not ch:
    print("No unposted chapter due at", now.isoformat()); raise SystemExit(0)

if any(e.get("n") == ch["n"] and e.get("posted") for e in log):
    print("Chapter already released and posted:", ch["n"]); raise SystemExit(0)

if EVENT == "schedule" and ch["releaseAt"][:10] == today:
    target = now.replace(hour=17, minute=30, second=0, microsecond=0)
    wait = (target - now).total_seconds()
    if 0 < wait <= 45 * 60:
        print(f"Waiting {int(wait)}s for the 12:30 PM EST slot"); time.sleep(wait)

URL = f"{SITE}/2a-history/{ch['slug']}"
TOK = os.environ.get("SANITY_API_TOKEN", "").replace("ST=", "").strip()

# 1) (disabled) blog entry creation. Kept for reference only; never called.
def blog_entry():
    doc = {"_id": f"blog-2a-history-{ch['slug']}"[:120], "_type": "blogPost", "title": ch["title"],
      "slug": {"_type": "slug", "current": ch["slug"]}, "author": "DownRange Co. Intel Desk", "category": "history",
      "excerpt": ch["dek"], "body": f"<p>{ch['dek']} <a href=\"{URL}\">Read Chapter {ch['n']} of the 2A History series</a>.</p>",
      "imageUrl": ch["img"], "imageAlt": ch["title"], "readTime": ch["readMin"], "status": "published", "featured": False,
      "publishedAt": ch["releaseAt"], "editorLocked": True, "qualityReviewed": True,
      "tags": ["Second Amendment", "2A History", "Constitution", "Gun Rights"]}
    r = requests.post(f"https://{P}.api.sanity.io/v2024-01-01/data/mutate/{D}", headers={"Authorization": f"Bearer {TOK}"},
                      json={"mutations": [{"createOrReplace": doc}]}, timeout=60)
    print("sanity", r.status_code); return r.status_code == 200

# DJ's rule: 2A History chapters never appear in the Blog section or the Latest Blog Articles row.
blog_ok = False

# 2) Make sure the chapter page is live before we point anyone at it.
live = False
for i in range(12):
    try:
        rq = urllib.request.Request(URL + f"?r={int(time.time())}", headers={"User-Agent": "Mozilla/5.0"})
        if urllib.request.urlopen(rq, timeout=30).status == 200: live = True; break
    except urllib.error.HTTPError as e: print("page status", e.code)
    except Exception as e: print("page error", e)
    time.sleep(30)
print("page live:", live)
if not live:
    print("Chapter page not live; not posting"); sys.exit(1)

# 3) Social posts, fitted to each platform's real limit.
long_copy, hook = COPY[ch["n"]]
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
base = "#SecondAmendment #2A #2AHistory"
xfoot = f"\n\n{URL}\n{base} {hook} #DownRange"
bfoot = f"\n\n{URL}\n{base} {hook}"
tw = trim(long_copy, 278 - xw(xfoot), xw) + xfoot
bsky = trim(long_copy, 298 - gl(bfoot), gl) + bfoot
INSIDE = f" Part of our free 2A History series, {len(SCHED)+1} chapters from 1689 to today, with sources, interactive timelines, both sides of each argument and a quiz. About {ch['readMin']} minutes to read, on downrangeco.com."
fbfoot = f"\n\nRead Chapter {ch['n']}: {URL}?utm_source=facebook&utm_medium=social&utm_campaign=2a_history\n\n#SecondAmendment #2A #2AHistory #BillOfRights #Constitution {hook} #GunRights #AmericanHistory #DownRange"
fb = trim(long_copy + INSIDE, 1800, gl) + fbfoot
igfoot = f"\n\n📖 Full chapter: link in bio\n\n#SecondAmendment #2A #2AHistory #BillOfRights #Constitution {hook} #GunRights #GunOwners #AmericanHistory #USHistory #History #Liberty #RightToBearArms #ConstitutionalRights #LearnHistory #DownRange"
ig = trim(long_copy + INSIDE, 2150 - gl(igfoot), gl) + igfoot
posts = [{"platform": "bluesky", "content": bsky}, {"platform": "facebook", "content": fb},
         {"platform": "instagram", "content": ig}, {"platform": "twitter", "content": tw}]
print({p["platform"]: (xw(p["content"]) if p["platform"] == "twitter" else gl(p["content"])) for p in posts})

def send(plist):
    body = json.dumps({"posts": plist, "imageUrl": ch["img"], "title": ch["title"]}).encode()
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
ok_any = any(v["ok"] for v in res.values())
print(json.dumps(res, indent=2))
if ok_any:
    log.append({"n": ch["n"], "date": ch["releaseAt"][:10], "at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "blog": blog_ok, "posted": True, "results": res})
    os.makedirs(os.path.dirname(LOG), exist_ok=True); json.dump(log, open(LOG, "w"), indent=2)
else:
    print("Nothing posted; not logging so the backup run can retry"); sys.exit(1)

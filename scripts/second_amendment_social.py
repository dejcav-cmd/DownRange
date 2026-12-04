import json, os, sys, time, datetime, urllib.request

EVENT = sys.argv[1] if len(sys.argv) > 1 else "workflow_dispatch"
BASE = "https://www.downrangeco.com/second-amendment/the-right-behind-every-right"
LOG = "data/social/second-amendment-log.json"
# Initial post (now) + every other day for the next 10 days. 12:30 PM EST = 17:30 UTC.
ALLOWED = {"2026-12-04", "2026-12-06", "2026-12-08", "2026-12-10", "2026-12-12", "2026-12-14"}
SLOT = (17, 30)

now = datetime.datetime.utcnow()
today = now.strftime("%Y-%m-%d")
if today not in ALLOWED:
    print("Not a posting day:", today); raise SystemExit(0)

log = json.load(open(LOG)) if os.path.exists(LOG) else []
if any(e.get("date") == today for e in log):
    print("Already posted today:", today); raise SystemExit(0)
idx = len(log)
if idx >= 6:
    print("Campaign complete"); raise SystemExit(0)

# Scheduled runs start a little early and wait for the exact 12:30 PM EST slot.
if EVENT == "schedule":
    target = now.replace(hour=SLOT[0], minute=SLOT[1], second=0, microsecond=0)
    wait = (target - now).total_seconds()
    if 0 < wait <= 45 * 60:
        print(f"Waiting {int(wait)}s for the 12:30 PM EST slot"); time.sleep(wait)

hero = json.load(open("lib/secondAmendmentImages.json"))["hero"]["url"]

V = [
 ("Twenty-seven words. One right. And the reason the founders put it behind every other right.",
  "Twenty-seven words, written by men who had just beaten the strongest army on earth. What they meant, why they wrote them, and how the Second Amendment stands behind the rest of the Bill of Rights. Our interactive read, with the original sources.",
  "Twenty-seven words, written by men who had just beaten the strongest army on earth. Why they wrote them, and why the right to arms stands behind every other right. Swipe through the story, then read it in full: link in bio."),
 ("Madison did the math in Federalist 46: a regular army of 25,000 to 30,000 against a militia of nearly half a million citizens with arms.",
  "In Federalist 46, James Madison reckoned that even a regular army of 25,000 to 30,000 would face a militia of nearly half a million citizens with arms in their hands. That arithmetic is the heart of why the founders wrote the Second Amendment. Read the full interactive story:",
  "In Federalist 46, James Madison reckoned a regular army of 25,000 to 30,000 would face a militia of nearly half a million armed citizens. That arithmetic is why the Second Amendment exists. Full story: link in bio."),
 ("This is the page the states ratified: the original Bill of Rights. The right to arms was the fourth article on the list.",
  "This is the page the states ratified: the original Bill of Rights, held by the National Archives. Congress sent twelve articles. The right to keep and bear arms was the fourth on the list, and became the Second Amendment when only ten were ratified. See the original, and Madison's first draft, in our interactive article:",
  "The original Bill of Rights, held by the National Archives. Congress sent twelve articles to the states. The right to keep and bear arms was the fourth on the list. See the original and Madison's first draft: link in bio."),
 ("What does the Second Amendment mean to you today? Freedom. Protection. Dignity. Legacy.",
  "What does the Second Amendment mean to you today? Freedom. Protection. Dignity. Legacy. The founders wrote it as a right that comes before any government. We wrote a long read on what it means for you, with the history behind it:",
  "What does the Second Amendment mean to you today? Freedom. Protection. Dignity. Legacy. The founders wrote it as a right that comes before any government. Read the long story: link in bio."),
 ("Madison's first draft said \"well armed.\" The ratified text doesn't. See exactly what changed between 1789 and 1791.",
  "James Madison's first draft in June 1789 spoke of a \"well armed and well regulated\" militia. The ratified text kept only \"well regulated\" and reordered the whole sentence. Our interactive article lets you flip between his draft and the final words:",
  "Madison's first draft said \"well armed.\" The final text doesn't. Flip between his 1789 draft and the ratified words in our interactive article: link in bio."),
 ("Know it. Practice it. Protect it. Pass it on. A last look at the right behind every right.",
  "Know it. Practice it. Protect it. Pass it on. The right the founders defended was never a right to be careless, and it lives on in the people who use it well. Take the four-part pledge in our interactive article:",
  "Know it. Practice it. Protect it. Pass it on. Take the four-part pledge in our interactive article on the Second Amendment: link in bio."),
]
short, fb, ig = V[idx]
tags_fb = "\n\n#SecondAmendment #2A #BillOfRights #FoundingFathers #DownRange"
tags_ig = "\n\n#SecondAmendment #2A #BillOfRights #FoundingFathers #Madison #AmericanHistory #DownRange"

def fit(text, limit):
    return text if len(text) <= limit else text[:limit - 1].rstrip() + "…"

bsky = fit(short, 295 - len(BASE) - 1) + " " + BASE
tw = fit(short, 275 - 24 - 1) + " " + BASE   # X counts any URL as 23 chars
posts = [
    {"platform": "bluesky", "content": bsky},
    {"platform": "facebook", "content": f"{fb}\n\n{BASE}?utm_source=facebook&utm_medium=social&utm_campaign=second_amendment{tags_fb}"},
    {"platform": "instagram", "content": ig + tags_ig},
    {"platform": "twitter", "content": tw},
]

def send(plist):
    body = json.dumps({"posts": plist, "imageUrl": hero, "title": "The Right Behind Every Right: The Second Amendment and the Founders"}).encode()
    rq = urllib.request.Request("https://www.downrangeco.com/api/admin/social-custom", data=body, method="POST",
        headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
    try:
        return json.loads(urllib.request.urlopen(rq, timeout=170).read())
    except Exception as e:
        return {"ok": False, "error": str(e), "results": []}

def summarize(out):
    return {r.get("platform"): {"ok": bool(r.get("ok")), "error": (r.get("error") or "")[:160]} for r in out.get("results", [])}

res = summarize(send(posts))
failed = [p for p in posts if not res.get(p["platform"], {}).get("ok")]
if failed and len(failed) < len(posts):
    time.sleep(90)
    retry = summarize(send(failed))
    res.update(retry)

ok_any = any(v["ok"] for v in res.values())
print(json.dumps(res, indent=2))
if ok_any:
    log.append({"date": today, "variant": idx, "event": EVENT, "at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "results": res})
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    json.dump(log, open(LOG, "w"), indent=2)
else:
    print("Nothing posted; not logging so a backup run can retry"); sys.exit(1)

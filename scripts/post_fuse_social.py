import json, os, sys, time, datetime, urllib.request
# Posts The 51-Vote Fuse to social at 12:00 PM EST (17:00 UTC) on Dec 11 2026. Log guard prevents duplicates; late runs still post.
SITE = "https://www.downrangeco.com"; LOG = "data/social/fuse-log.json"
res = json.load(open("scripts/fuse_result.json")); url = res["blog_url"]; img = res["imageUrl"]
now = datetime.datetime.utcnow(); target = datetime.datetime(2026, 12, 11, 17, 0, 0)
log = json.load(open(LOG)) if os.path.exists(LOG) else []
if any(e.get("posted") for e in log): print("already posted"); raise SystemExit(0)
if now < target - datetime.timedelta(minutes=75): print("too early"); raise SystemExit(0)
if now > target + datetime.timedelta(hours=10): print("window passed"); raise SystemExit(0)
wait = (target - now).total_seconds()
if wait > 0: print("waiting", int(wait)); time.sleep(wait)
live = False
for _ in range(12):
    try:
        if urllib.request.urlopen(urllib.request.Request(url + f"?r={int(time.time())}", headers={"User-Agent": "Mozilla/5.0"}), timeout=30).status == 200: live = True; break
    except Exception as e: print("page", e)
    time.sleep(20)
if not live: print("article not live; no posts"); sys.exit(1)
tags = "#SecondAmendment #2A #SupremeCourt #Senate #DownRange"
posts = [
 {"platform": "bluesky", "content": f"Democrats now hold Congress. A question is spreading in gun-rights circles: could Senate rules, DC and Puerto Rico statehood and Court expansion reshape the Second Amendment by 2029? We checked every link: what's documented, what's scenario, where it can break.\n\n{url}"[:298]},
 {"platform": "twitter", "content": f"Could Senate rules, statehood and Court expansion reshape the Second Amendment by 2029? We checked every link in the chain: what's documented, what's scenario, where it breaks.\n\n{url}\n#SecondAmendment #2A #DownRange"},
 {"platform": "facebook", "content": f"Democrats won the House and Senate in November. Now a question is spreading in gun-rights circles: what if, in 2029, one party held the White House and both chambers and used simple-majority votes to end the filibuster, add DC and Puerto Rico as states, and enlarge the Supreme Court?\n\nWe spent the week checking each link. Some are on the record (Court size is set by statute; both parties have used the nuclear option; Democratic leaders have openly discussed expansion). Some are pure scenario. And several can break, starting with Senate unity and the 2028 election itself.\n\nThe piece includes an animated timeline, a fact-check board, the strongest case from the other side, what the polling says about political violence, and a lawful checklist for gun owners.\n\nRead it: {url}?utm_source=facebook&utm_medium=social&utm_campaign=51_vote_fuse\n\n{tags}"},
 {"platform": "instagram", "content": f"Democrats now hold Congress. Could Senate rules, DC and Puerto Rico statehood and Court expansion reshape the Second Amendment by 2029?\n\nWe checked every link in the chain. Animated timeline, fact-check board, both sides, and a lawful checklist for gun owners. Link in bio (downrangeco.com/blog).\n\n#SecondAmendment #2A #SupremeCourt #Senate #Filibuster #GunOwners #Constitution #AmericanPolitics #DownRange"},
]
body = json.dumps({"posts": posts, "imageUrl": img, "title": "The 51-Vote Fuse"}).encode()
rq = urllib.request.Request(SITE + "/api/admin/social-custom", data=body, method="POST", headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
try: out = json.loads(urllib.request.urlopen(rq, timeout=170).read())
except Exception as e: out = {"ok": False, "error": str(e), "results": []}
r = {x.get("platform"): bool(x.get("ok")) for x in out.get("results", [])}; print(json.dumps(out)[:1500])
if any(r.values()):
    log.append({"posted": True, "at": datetime.datetime.utcnow().isoformat() + "Z", "results": r})
    os.makedirs("data/social", exist_ok=True); json.dump(log, open(LOG, "w"), indent=2)
else: sys.exit(1)

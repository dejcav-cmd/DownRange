import json, os, time, urllib.request
# Waits for the recap to be live, then posts hand-written copy (attributed, no ruling claims) to each channel.
res = json.load(open("scripts/scotus_recap_result.json"))
url = res["blog_url"]; img = res["imageUrl"]
live = False
for _ in range(30):
    try:
        if urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "DownRangeBot/1.0"}), timeout=30).status == 200: live = True; break
    except Exception: pass
    time.sleep(10)
if not live:
    json.dump({"ok": False, "error": "article not live yet; no posts sent", "url": url}, open("scripts/scotus_recap_social_result.json", "w")); raise SystemExit(0)
posts = [
 {"platform": "bluesky", "content": f"The Supreme Court heard the AR-15 ban cases today. AP's read: the Court seems split, with Barrett and Roberts key. No ruling yet; one is expected by early July 2027. Our recap and state-by-state map: {url}"[:295]},
 {"platform": "twitter", "content": f"The Supreme Court heard the AR-15 ban cases today. AP's read: the Court seems split, Barrett and Roberts key. No ruling yet, expected by early July 2027. Recap + state map: {url}"[:275]},
 {"platform": "threads", "content": f"The Supreme Court heard the AR-15 ban cases today. AP says the Court seems split, with Barrett and Roberts key. Argument is not a ruling; a decision is expected by early July 2027. Our recap and state-by-state map: {url}"[:495]},
 {"platform": "facebook", "content": f"The Supreme Court heard the AR-15 ban cases today, Viramontes v. Cook County and Grant v. Higgins.\n\nOral argument is not the ruling. A decision is expected by late June or early July 2027, and existing state laws stay in force until then.\n\nAP described a Court that seems split, with Justices Barrett and Roberts key to the outcome. Pro-gun outlets saw a lean toward the challengers. Those are reporters' reads, not a vote count.\n\nOur recap covers who argued, what each justice asked, the common-use and 1791-vs-1868 questions, and an interactive map of what could change in your state:\n\n{url}"},
 {"platform": "instagram", "content": "The Supreme Court heard the AR-15 ban cases today. Argument is not a ruling: a decision is expected by early July 2027, and current state laws stay in force until then.\n\nAP described a Court that seems split, with Justices Barrett and Roberts key. Our recap has what each justice asked and an interactive state map of what could change: link in our bio (downrangeco.com/blog).\n\n#SupremeCourt #AR15 #SecondAmendment #2A #DownRange"},
]
body = json.dumps({"posts": posts, "imageUrl": img, "title": "Supreme Court AR-15 Ban Argument Recap"}).encode()
rq = urllib.request.Request("https://www.downrangeco.com/api/admin/social-custom", data=body, method="POST",
    headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
try: out = json.loads(urllib.request.urlopen(rq, timeout=170).read())
except Exception as e: out = {"ok": False, "error": str(e)}
json.dump(out, open("scripts/scotus_recap_social_result.json", "w"), indent=2); print(json.dumps(out, indent=2))

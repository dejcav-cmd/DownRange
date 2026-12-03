import json, os, sys, time, datetime, urllib.request
# Springfield Armory Model 2020 Heatseeker .308 pistol: social posts for Fri Dec 4 2026, 8:00 a.m. EST (13:00 UTC).
# Handles used are only those Springfield Armory links on its own site (Instagram springfieldarmoryinc, Facebook SpringfieldArmoryUSA).
# Guards: posts once (result file), and the scheduled backup never posts before 13:00 UTC on Dec 4.
RESULT = "scripts/springfield_heatseeker_social_result.json"
if os.path.exists(RESULT):
    print("already posted"); raise SystemExit(0)
event = os.environ.get("GITHUB_EVENT_NAME", "")
now = datetime.datetime.utcnow()
target = datetime.datetime(2026, 12, 4, 13, 0, 0)
if event == "schedule":
    if now.date() != target.date() or now < target:
        print("scheduled backup: not time yet or wrong day", now); raise SystemExit(0)
url = "https://www.downrangeco.com/news/manufacturer-press-releases/springfield-armory-launches-model-2020-heatseeker-308-pistol-with-folding-strike"
img = "https://cdn.sanity.io/images/vbnsqnkg/production/388e3be385073d8a9fc0f3fc51bbaba3b1faead7-1200x1200.jpg"
live = False
for _ in range(20):
    try:
        if urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "DownRangeBot/1.0"}), timeout=30).status == 200: live = True; break
    except Exception: pass
    time.sleep(10)
if not live:
    json.dump({"ok": False, "error": "article not reachable; no posts sent"}, open(RESULT + ".error", "w")); sys.exit(1)
facts = "Springfield Armory launched the Model 2020 Heatseeker .308 pistol: Sharps Bros chassis, folding Strike Industries FSA brace, 12-inch barrel, TriggerTech trigger. MSRP $2,212, per the company."
posts = [
 {"platform": "bluesky", "content": f"Springfield Armory launched the Model 2020 Heatseeker .308 pistol: Sharps Bros chassis, folding Strike FSA brace, 12-inch barrel. MSRP $2,212, per the company. Our write-up: {url}"[:295]},
 {"platform": "twitter", "content": f"Springfield Armory launched the Model 2020 Heatseeker .308 pistol: folding Strike FSA brace, 12-inch barrel, TriggerTech trigger. MSRP $2,212, per the company. {url}"[:275]},
 {"platform": "threads", "content": f"{facts}\n\nFull details and specs: {url}"},
 {"platform": "facebook", "content": f"{facts}\n\nIt pairs the Model 2020 bolt action with an AR-style chassis and a side-folding brace, in .308 Win. with a detachable five-round magazine. Specs, price and what the company says about it:\n\n{url}\n\nSource: Springfield Armory press release. Follow Springfield Armory: facebook.com/SpringfieldArmoryUSA"},
 {"platform": "instagram", "content": "New from @springfieldarmoryinc: the Model 2020 Heatseeker .308 pistol. Sharps Bros chassis, folding Strike Industries FSA brace, 12-inch barrel, TriggerTech trigger. MSRP $2,212, per the company.\n\nFull specs: link in our bio (downrangeco.com/news).\n\nSource: Springfield Armory press release.\n\n#SpringfieldArmory #Model2020 #308Win #2A #DownRange"},
]
body = json.dumps({"posts": posts, "imageUrl": img, "title": "Springfield Armory Model 2020 Heatseeker .308 Pistol"}).encode()
rq = urllib.request.Request("https://www.downrangeco.com/api/admin/social-custom", data=body, method="POST",
    headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
try: out = json.loads(urllib.request.urlopen(rq, timeout=170).read())
except Exception as e: out = {"ok": False, "error": str(e)}
json.dump(out, open(RESULT, "w"), indent=2); print(json.dumps(out, indent=2))

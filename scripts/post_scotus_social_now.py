import json, os, urllib.request
# One-off "heads-up" post sent the evening before argument (Dec 1). Separate result file so the 7 a.m. Dec 2 job is unaffected.
if os.path.exists("scripts/scotus_social_now_result.json"):
    print("already posted"); raise SystemExit(0)
url = "https://www.downrangeco.com/blog/supreme-court-ar-15-ban-cases-december-2-whats-at-stake-2026"
img = "https://www.downrangeco.com/img/blog-hero.jpg"
try:
    img = json.load(open("scripts/scotus_image_result.json"))["url"]
except Exception:
    pass
posts = [
 {"platform": "bluesky", "content": f"TOMORROW, 10 a.m. ET: the Supreme Court hears the AR-15 ban cases (Viramontes v. Cook County & Grant v. Higgins). 11 states + DC have laws on the line. What's at stake: {url}"[:295]},
 {"platform": "facebook", "content": f"TOMORROW at 10 a.m. ET, the Supreme Court hears the AR-15 ban cases, Viramontes v. Cook County and Grant v. Higgins. The question: does the Second Amendment protect the AR-15 and similar semiautomatic rifles?\n\nEleven states and D.C. have laws that could be affected, and the ruling is expected by June 2027. Our interactive guide covers what's at stake, both sides' arguments, and what to listen for in the courtroom:\n\n{url}"},
 {"platform": "instagram", "content": "TOMORROW at 10 a.m. ET the Supreme Court hears the AR-15 ban cases. The question: does the Second Amendment protect the AR-15 and similar rifles? 11 states and D.C. have laws that could be affected.\n\nWhat's at stake, both sides' arguments and what to listen for: link in our bio (downrangeco.com/blog).\n\n#SupremeCourt #AR15 #SecondAmendment #Viramontes #2A #DownRange"},
 {"platform": "twitter", "content": f"TOMORROW, 10 a.m. ET: the Supreme Court hears the AR-15 ban cases (Viramontes v. Cook County & Grant v. Higgins). 11 states + DC have laws on the line. Our guide to what's at stake: {url}"[:275]},
]
body = json.dumps({"posts": posts, "imageUrl": img, "title": "Supreme Court AR-15 Ban Cases: What's at Stake on December 2"}).encode()
rq = urllib.request.Request("https://www.downrangeco.com/api/admin/social-custom", data=body, method="POST",
    headers={"Content-Type": "application/json", "x-admin-key": os.environ["ADMIN_KEY"]})
try: out = json.loads(urllib.request.urlopen(rq, timeout=150).read())
except Exception as e: out = {"ok": False, "error": str(e)}
json.dump(out, open("scripts/scotus_social_now_result.json", "w"), indent=2); print(json.dumps(out, indent=2))

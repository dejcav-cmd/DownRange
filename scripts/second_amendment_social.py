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

# Each variant: (long copy written in complete sentences, extra X/Bluesky hook tags).
# The long copy is fitted to each platform's real limit at a sentence boundary, so every
# post uses nearly all the characters the platform allows (updated 2026-12-04).
V = [
 ("Twenty-seven words. One right. Written by men who had just beaten the strongest army on earth, they placed it behind every other right in the Bill of Rights. Our interactive read follows the original sources: the 1789 text, Madison's drafts, and what the words meant to the people who wrote them. Start with the founders, then judge for yourself.",
  "#FoundingFathers"),
 ("Madison did the math in Federalist 46: a regular army of 25,000 to 30,000 soldiers against a militia of nearly half a million armed citizens. He argued that no ambitious government could overcome a people who kept their arms and their organization. That arithmetic is the heart of why the founders wrote the Second Amendment, and why it still matters. Read the full story, with the sources.",
  "#Federalist46"),
 ("This is the page the states ratified: the original Bill of Rights, held by the National Archives. Congress sent twelve articles to the states. The right to keep and bear arms was the fourth on the list, and it became the Second Amendment when ten were ratified. See the original document and Madison's first draft side by side in our interactive article.",
  "#NationalArchives"),
 ("What does the Second Amendment mean to you today? Freedom. Protection. Dignity. Legacy. The founders wrote it as a right that comes before any government, one that no state or party grants and none can take away. We wrote a long read on what it means for you, with the history behind it. Read it, then take the four-part pledge.",
  "#Freedom"),
 ("Madison's first draft in June 1789 spoke of a \"well armed and well regulated\" militia. The ratified text kept only \"well regulated\" and reordered the whole sentence. What changed between 1789 and 1791, and why does it matter? Our interactive article lets you flip between his draft and the final words, with the sources behind every change.",
  "#JamesMadison"),
 ("Know it. Practice it. Protect it. Pass it on. The right the founders defended was never a right to be careless, and it lives on in the people who use it well. Our interactive article closes with a four-part pledge for every gun owner. Read the full story of the right behind every right, and share it with someone who should know it.",
  "#AmericanHistory"),
]
long_copy, hook = V[idx]

import re, unicodedata
def xw(t):
    w = 0
    for tok in re.split(r"(https?://\S+)", t):
        if tok.startswith("http"): w += 23; continue
        for ch in tok:
            w += 2 if (ord(ch) > 0x2E7F) else 1
    return w
def gl(t): return len(t)
def trim(text, limit, weigh):
    if weigh(text) <= limit: return text
    out = ""
    for ch in text:
        if weigh(out + ch) > limit: break
        out += ch
    m = list(re.finditer(r"[.!?](?=\s|$)", out))
    if m and weigh(out[:m[-1].end()]) >= limit * 0.55: return out[:m[-1].end()].strip()
    return re.sub(r"[\s,;:\-]+\S*$", "", out).rstrip(",;:- ") + "."

tags_x   = f"#SecondAmendment #2A {hook} #DownRange"
tags_bs  = f"#SecondAmendment #2A {hook}"
tags_fb  = f"#SecondAmendment #2A #BillOfRights #FoundingFathers {hook} #GunRights #Constitution #DownRange"
tags_ig  = f"#SecondAmendment #2A #BillOfRights #FoundingFathers {hook} #Madison #AmericanHistory #Constitution #GunRights #GunOwners #Liberty #Freedom #USHistory #DownRange #Patriot #History #RightToBearArms #ConstitutionalRights #LearnHistory"

# X: 280 weighted; link counts 23. Footer = "\n\n" + URL + "\n" + tags
xfoot = f"\n\n{BASE}\n{tags_x}"
tw = trim(long_copy, 278 - xw(xfoot), xw) + xfoot
# Bluesky: 300 graphemes, full URL counts
bfoot = f"\n\n{BASE}\n{tags_bs}"
bsky = trim(long_copy, 298 - gl(bfoot), gl) + bfoot
# Facebook / Instagram: much longer, still sentence-complete
fbfoot = f"\n\nRead the full article: {BASE}?utm_source=facebook&utm_medium=social&utm_campaign=second_amendment\n\n{tags_fb}"
INSIDE = " Inside the article: the original 1789 document from the National Archives, Madison's drafts compared with the final text, a timeline of the founding, a clause-by-clause explorer, the founders' own words, the case the other side makes, and a closing section on what this right means to you today. It is free to read, with sources, on downrangeco.com."
fb = trim(long_copy + INSIDE, 1800, gl) + fbfoot
igfoot = f"\n\n📖 Full story: link in bio\n\n{tags_ig}"
ig = trim(long_copy + INSIDE, 2150 - gl(igfoot), gl) + igfoot

posts = [
    {"platform": "bluesky", "content": bsky},
    {"platform": "facebook", "content": fb},
    {"platform": "instagram", "content": ig},
    {"platform": "twitter", "content": tw},
]
print({p["platform"]: (xw(p["content"]) if p["platform"] == "twitter" else gl(p["content"])) for p in posts})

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

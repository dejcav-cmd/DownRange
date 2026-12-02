import os, json, urllib.request
# Adds an update banner + link to the recap on the published preview. Patches only `body`; keeps publishedAt, hero, flags.
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
PID = "vbnsqnkg"
PREVIEW = "blog-supreme-court-ar-15-ban-cases-december-2-whats-at-stake-2026"
RECAP = "/blog/supreme-court-ar-15-ban-argument-recap-what-the-justices-said-2026"
H = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
def call(url, data=None):
    rq = urllib.request.Request(url, data=data, headers=H, method="POST" if data else "GET")
    return json.loads(urllib.request.urlopen(rq, timeout=30).read())
doc = call(f"https://{PID}.api.sanity.io/v2024-01-01/data/doc/production/{PREVIEW}")["documents"][0]
body = doc["body"]
if RECAP in body:
    out = {"ok": True, "skipped": "already linked"}
else:
    banner = (f'<p style="background:#111318;border:1px solid #C8922A;border-radius:8px;padding:12px 16px;margin:0 0 18px">'
              f'<strong style="color:#C8922A">Update, December 2:</strong> the argument has taken place. '
              f'<a href="{RECAP}">Read our recap of what the justices said and what comes next</a>. '
              f'The ruling itself is not expected until late June or early July 2027.</p>')
    old = "We'll publish a breakdown of what happened once the hour is over."
    new = f'Update: the argument is over, and <a href="{RECAP}">our recap is here</a>.'
    nb = banner + body.replace(old, new)
    res = call(f"https://{PID}.api.sanity.io/v2024-01-01/data/mutate/production",
               json.dumps({"mutations": [{"patch": {"id": PREVIEW, "ifRevisionID": doc["_rev"], "set": {"body": nb}}}]}).encode())
    out = {"ok": True, "replaced_sentence": old in body, "res": res}
json.dump(out, open("scotus_preview_link_result.json", "w"), indent=2); print(json.dumps(out, indent=2))

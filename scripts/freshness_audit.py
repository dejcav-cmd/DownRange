import json, os, urllib.request, urllib.parse
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
def sanity(q):
    u = "https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production?query=" + urllib.parse.quote(q)
    return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"Authorization": "Bearer " + TOKEN}), timeout=90).read())["result"]
out = {}
types = sanity('array::unique(*[!(_type match "system.*") && !(_type match "sanity.*")]._type)')
fresh = {}
for t in sorted(types):
    r = sanity('{"n":count(*[_type==$t]),"latestCreated":*[_type==$t]|order(_createdAt desc)[0]._createdAt,"latestUpdated":*[_type==$t]|order(_updatedAt desc)[0]._updatedAt}'.replace("$t", '"%s"' % t))
    fresh[t] = r
out["sanity_types"] = fresh
try:
    rq = urllib.request.Request("https://www.downrangeco.com/api/admin/cron-status", headers={"x-admin-key": os.environ["ADMIN_KEY"]})
    cs = json.loads(urllib.request.urlopen(rq, timeout=90).read())
    jobs = cs.get("jobs") or cs
    out["cron"] = [{"id": j.get("id"), "label": j.get("label"), "schedule": j.get("schedule"), "status": j.get("status"),
                    "paused": j.get("paused"), "lastRunAt": (j.get("lastRun") or {}).get("at"), "lastDetails": str((j.get("lastRun") or {}).get("details") or (j.get("lastRun") or {}).get("error") or "")[:160],
                    "rate": j.get("successRate", j.get("rate"))} for j in jobs]
except Exception as e:
    out["cron_error"] = str(e)[:300]
os.makedirs("data/audit", exist_ok=True)
json.dump(out, open("data/audit/freshness.json", "w"), indent=1, default=str)
print(json.dumps(out)[:400])

import os, json, urllib.request
TOKEN = os.environ["SANITY_API_TOKEN"].strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
src = "https://commons.wikimedia.org/wiki/Special:FilePath/Oblique_facade_1,_US_Supreme_Court.jpg"
req = urllib.request.Request(src, headers={"User-Agent": "DownRangeBot/1.0 (https://www.downrangeco.com)"})
data = urllib.request.urlopen(req, timeout=60).read()
rq = urllib.request.Request("https://vbnsqnkg.api.sanity.io/v2024-01-01/assets/images/production?filename=us-supreme-court-building.jpg", data=data, method="POST")
rq.add_header("Content-Type", "image/jpeg"); rq.add_header("Authorization", f"Bearer {TOKEN}")
doc = json.loads(urllib.request.urlopen(rq, timeout=90).read())["document"]
json.dump({"url": doc["url"], "bytes": len(data)}, open("scotus_image_result.json", "w"))
print(doc["url"], len(data))

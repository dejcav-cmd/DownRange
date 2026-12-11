#!/usr/bin/env python3
"""Swap the hero on the Falcon Medusa M1V2.0-650L post for Falcon Optic's real in-use photo
(shooter aiming a rifle with the scope mounted). Real photo only, uploaded to the Sanity CDN.
Patches only the image fields; nothing else on the post (body, social schedule) is touched."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import publish_g45_feature as G

PRODUCT = "https://us.falconoptic.com/products/falcon-m1v2-0-650l-thermal-scope"
G.SRC = PRODUCT
BLOG_ID = "blog-falcon-optic-medusa-m1v2-650l-first-look"
HERO_URL = "https://us.falconoptic.com/cdn/shop/files/m1v2.0-650l-thermal-scope-8.webp?v=1796191836&width=2000"
ALT = "Hunter aiming a rifle with the Falcon Optic Medusa M1V2.0-650L thermal scope mounted"
RESULT_FILE = "falcon_hero_swap_result.json"


def finish(result):
    result["debug"] = G.DEBUG[:30]
    open(RESULT_FILE, "w").write(json.dumps(result, indent=2))
    print(json.dumps(result, indent=2)[:4000])


def main():
    result = {"ok": False}
    if not G.TOKEN:
        result["error"] = "SANITY_API_TOKEN not set"; return finish(result)
    img = G.fetch_valid(HERO_URL)
    if not img:
        result["error"] = "hero image failed fetch/validation; post unchanged"; return finish(result)
    result["dims"] = [img["w"], img["h"]]
    up = G.upload(img, "falcon-medusa-m1v2-650l-hero-in-use.webp")
    result["uploaded"] = up["cdn_url"]
    patch = {"patch": {"id": BLOG_ID, "set": {
        "imageUrl": up["cdn_url"], "imageAlt": ALT,
        "heroImage": {"_type": "image", "asset": {"_type": "reference", "_ref": up["asset_id"]}},
    }}}
    result["mutate"] = G.post_json(G.MUTATE_URL, {"mutations": [patch]})
    result["verify"] = G.sanity_query('*[_id=="%s"][0]{_id,"slug":slug.current,imageUrl,imageAlt,"heroAsset":heroImage.asset._ref,status}' % BLOG_ID)
    result["ok"] = bool(result["verify"]) and result["verify"].get("imageUrl") == up["cdn_url"]
    finish(result)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        open(RESULT_FILE, "w").write(json.dumps({"ok": False, "error": repr(e)}, indent=2)); print("FATAL", repr(e))

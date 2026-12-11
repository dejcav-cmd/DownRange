import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import publish_g45_feature as G
out = {}
try:
    out["docs"] = G.sanity_query('*[slug.current=="falcon-medusa-m1v2-650l-thermal-scope" || _id match "*falcon*medusa*" || imageUrl match "0faa299799400d0a*"]{_id,_type,"slug":slug.current,title,imageUrl,"hero":heroImage.asset._ref,status,_updatedAt,editorLocked}')
except Exception as e:
    out["error"] = repr(e)
open("falcon_slug_diag.json", "w").write(json.dumps(out, indent=2)); print(json.dumps(out, indent=2))

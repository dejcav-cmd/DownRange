import os, json, urllib.request
tok = os.environ['SANITY_API_TOKEN']
req = urllib.request.Request('https://api.sanity.io/v2021-10-04/hooks/projects/vbnsqnkg', headers={'Authorization': 'Bearer ' + tok})
out = []
try:
    hooks = json.load(urllib.request.urlopen(req))
    for h in hooks:
        out.append({'name': h.get('name'), 'url': h.get('url'), 'dataset': h.get('dataset'), 'on': h.get('on'), 'filter': (h.get('filter') or '')[:80], 'header_names': sorted((h.get('headers') or {}).keys()), 'isDisabled': h.get('isDisabled'), 'secret_set': bool(h.get('secret'))})
except Exception as e:
    out.append({'error': str(e)[:300], 'body': getattr(e, 'read', lambda: b'')()[:300].decode('utf8', 'ignore')})
json.dump(out, open('scripts/sanity_hooks_result.json', 'w'), indent=1)
print(json.dumps(out, indent=1))

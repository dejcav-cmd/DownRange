import json, os, urllib.request, urllib.parse
Q='*[_type=="newsArticle" && defined(slug.current) && !defined(publishedAt)].slug.current'
url='https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production?query='+urllib.parse.quote(Q)
req=urllib.request.Request(url,headers={'Authorization':'Bearer '+os.environ['SANITY_API_TOKEN']})
unpub=json.load(urllib.request.urlopen(req))['result']
seen=json.load(open('data/gone_seen.json'))
live=set()
Q2='*[_type=="newsArticle" && defined(slug.current) && defined(publishedAt)].slug.current'
req2=urllib.request.Request('https://vbnsqnkg.api.sanity.io/v2024-01-01/data/query/production?query='+urllib.parse.quote(Q2),headers={'Authorization':'Bearer '+os.environ['SANITY_API_TOKEN']})
live=set(json.load(urllib.request.urlopen(req2))['result'])
gone=sorted((set(unpub)|set(seen))-live)
json.dump(gone,open('lib/goneSlugs.json','w'),separators=(',',':'))
print(len(unpub),len(seen),len(live),len(gone))

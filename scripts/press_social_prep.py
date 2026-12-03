import os, json, urllib.request, urllib.parse
T=os.environ['SANITY_TOKEN']; P='vbnsqnkg'
def q(g):
    u=f'https://{P}.api.sanity.io/v2024-01-01/data/query/production?query='+urllib.parse.quote(g)
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'Authorization':'Bearer '+T})))['result']
def mut(m):
    r=urllib.request.Request(f'https://{P}.api.sanity.io/v2024-01-01/data/mutate/production',data=json.dumps({'mutations':m}).encode(),headers={'Authorization':'Bearer '+T,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(r))
slug='springfield-armory-launches-model-2020-heatseeker-308-pistol-with-folding-strike'
ids=q(f'*[_type=="pressRelease"&&slug.current=="{slug}"]._id')
now=__import__('datetime').datetime.utcnow().isoformat()+'Z'
mut([{'patch':{'id':i,'set':{'socialPressDoneAt':now,'socialPressResults':'handled by scheduled Dec 4 8am EST post'}}} for i in ids])
pend=q('*[_type=="pressRelease"&&!(_id in path("drafts.**"))&&approved==true&&defined(heroImage.asset)&&!defined(socialPressDoneAt)&&socialSkip!=true&&publishedAt>$s]{title,brand,publishedAt,_createdAt}'.replace('$s','"'+(__import__('datetime').datetime.utcnow()-__import__('datetime').timedelta(days=14)).isoformat()+'Z"'))
json.dump({'marked':ids,'pendingBacklog':pend},open('scripts/press_social_prep_result.json','w'),indent=1)

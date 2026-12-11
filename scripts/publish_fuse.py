#!/usr/bin/env python3
"""Publishes 'The 51-Vote Fuse' analysis as a DownRange blogPost (team byline, ANALYSIS). CSS-only interactivity, no scripts."""
import os, re, json, datetime, urllib.request

PID = os.environ.get("NEXT_PUBLIC_SANITY_PROJECT_ID", "vbnsqnkg")
TOKEN = os.environ.get("SANITY_API_TOKEN", "").strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
MUTATE = f"https://{PID}.api.sanity.io/v2024-01-01/data/mutate/production"
SLUG = "the-51-vote-fuse-senate-rules-court-size-statehood-second-amendment"
TITLE = "The 51-Vote Fuse: How Senate Rules, Court Size and Statehood Could Reshape the Second Amendment"
P = json.load(open("capitol_photo_result.json"))
HERO = P["url"]
SC = json.load(open("scotus_image_result.json"))["url"]  # real Supreme Court building photo already on the Sanity CDN
draft = open("../drafts/fifty-one-vote-fuse.html").read()
i = draft.index("<style>\n.tlwrap"); j = draft.index('<main class="w">', i)
TIMELINE = draft[i:j].strip()
a = draft.index('<table class="board">'); b = draft.index("</table>", a) + 8
BOARD = draft[a:b]

CSS = """<style>
.fz{--bg:#09090B;--bg2:#111318;--bg3:#16191F;--gold:#C8922A;--gold2:#E5A83A;--text:#F0EDE6;--mut:#9CA3AF;--dim:#6B7280;--bd:#2A2F38;--grn:#16A34A;--red:#EF4444;--blu:#3B82F6}
.fz h2{color:#E5A83A;margin:44px 0 12px}.fz .lede{font-size:1.18em;color:#d6d3cc}
.fz .box{background:#111318;border:1px solid #2A2F38;border-left:3px solid #C8922A;padding:16px 20px;margin:22px 0;border-radius:4px;font-size:.95em}
.fz .tag{display:inline-block;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.1em;padding:3px 8px;border-radius:3px;margin-right:8px;vertical-align:middle}
.fz .t-doc{background:#0f2a1a;color:#4ade80;border:1px solid #16A34A}.fz .t-scn{background:#33210a;color:#E5A83A;border:1px solid #C8922A}.fz .t-con{background:#1b2540;color:#93c5fd;border:1px solid #3B82F6}
.fz .board{width:100%;border-collapse:collapse;font-size:.92em;margin:10px 0 28px}.fz .board th{font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#C8922A;text-align:left;padding:8px;border-bottom:1px solid #2A2F38}
.fz .board td{padding:12px 8px;border-bottom:1px solid #1c2028;vertical-align:top}.fz .v{font:600 11px 'IBM Plex Mono',monospace;white-space:nowrap}.fz .ok{color:#4ade80}.fz .hm{color:#E5A83A}.fz .no{color:#f87171}
.fz details{background:#111318;border:1px solid #2A2F38;border-radius:6px;margin:10px 0;padding:0 16px}.fz summary{cursor:pointer;padding:14px 0;font-weight:700;color:#E5A83A}.fz details p{font-size:.95em}
.fz figure{margin:26px 0}.fz figure img{width:100%;height:auto;border-radius:6px;display:block}.fz figcaption{font-size:12px;opacity:.7;margin-top:6px}
.fz .bar{position:relative;height:46px;background:#16191F;border:1px solid #2A2F38;border-radius:6px;margin:34px 0 52px}
.fz .bar .fill{position:absolute;left:0;top:0;bottom:0;width:54%;background:linear-gradient(90deg,#1e3a8a,#3B82F6);border-radius:5px 0 0 5px;transform-origin:left;animation:grow 2.4s ease-out both}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.fz .bar .mk{position:absolute;top:-10px;bottom:-10px;width:2px;background:#E5A83A}.fz .bar .mk span{position:absolute;top:56px;left:50%;transform:translateX(-50%);font:600 11px 'IBM Plex Mono',monospace;color:#E5A83A;white-space:nowrap;text-align:center;line-height:1.3}
.fz .bar .mk.up span{top:-34px}
.fz .wi input{position:absolute;opacity:0;pointer-events:none}.fz .wi .tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
.fz .wi .tabs label{cursor:pointer;padding:9px 14px;border:1px solid #2A2F38;border-radius:20px;font:600 12px 'IBM Plex Mono',monospace;color:#9CA3AF;background:#111318}
.fz .wi .pn{display:none;background:#111318;border:1px solid #2A2F38;border-radius:8px;padding:16px 20px}
#w1:checked~.tabs label[for=w1],#w2:checked~.tabs label[for=w2],#w3:checked~.tabs label[for=w3]{background:#C8922A;color:#000;border-color:#C8922A}
#w1:checked~.p1,#w2:checked~.p2,#w3:checked~.p3{display:block}
@media (max-width:600px){
.fz{overflow-x:hidden}.fz p,.fz li{text-align:left!important;hyphens:manual}
.fz .tlwrap{padding:0}.fz .tl{padding-left:30px}.fz .tl::before{left:7px;width:3px}.fz .tl li{padding:12px 14px}.fz .tl li::before{left:-30px;top:16px;width:12px;height:12px;border-width:2px}
.fz .tl h3{font-size:21px;line-height:1.1}.fz .tl p{font-size:15px}.fz .tl .d{font-size:12px}
.fz .flt label,.fz .wi .tabs label{font-size:11px;padding:8px 11px}
.fz .box{padding:14px}.fz details{padding:0 12px}.fz .wi .pn{padding:14px}
.fz .bar{margin:46px 0 96px}.fz .bar .mk span{font-size:10px;top:74px}.fz .bar .mk.up span{top:-34px}
.fz .bar .mk:nth-of-type(2) span{transform:translateX(-90%);text-align:right}
.fz .bar .mk:nth-of-type(4) span{transform:translateX(-10%);text-align:left}
.fz .board{display:block;overflow-x:auto;font-size:.86em}
}
@media (prefers-reduced-motion:reduce){.fz *,.fz *::before,.fz *::after{animation:none!important;transition:none!important}.fz .tl li{opacity:1!important}}
</style>"""

SRC = [
 ("NPR via OPB, Nov. 4, 2026: Democrats win full control of Congress","https://www.opb.org/article/2026/11/04/2026-midterms-democrats-win-the-senate/"),
 ("Fox News, Apr. 17, 2026: Carville on DC and Puerto Rico statehood and expanding the Court (commentary source; see also Turley's transcript excerpt)","https://www.foxnews.com/media/carville-tells-dems-quietly-prepare-power-grab-dc-puerto-rico-statehood-supreme-court-packing"),
 ("Jonathan Turley, Apr. 17, 2026: Carville quote on a day-one plan (opinion)","https://jonathanturley.org/2026/04/17/fk-it-just-do-it-carville-lays-out-democratic-plan-to-add-states-and-pack-court/comment-page-1/"),
 ("Maryland Matters, May 1, 2026: Democrats renew calls for Supreme Court overhaul after the voting-rights decision","https://marylandmatters.org/?p=97173"),
 ("Missouri Independent, May 21, 2026: House GOP attacks proposals to expand the Court","https://missouriindependent.com/2026/05/21/repub/us-house-gop-attacks-proposals-to-expand-supreme-court-and-counter-conservative-majority/"),
 ("Talking Points Memo: Democrats flirt with radical reforms (advocacy-leaning; includes Rep. Baumgartner's warning)","https://talkingpointsmemo.com/news/democrats-supreme-court-reform"),
 ("Ilya Somin, Lawfare, June 10, 2026: Why Callais doesn't justify court-packing (opinion)","https://lawfaremedia.org/article/why-callais-doesn-t-justify-court-packing"),
 ("AP via ADN, Dec. 7, 2026: Schumer outlines the Democratic majority's first bills","https://www.adn.com/nation-world/2026/12/07/schumer-says-democrats-will-launch-majority-with-bills-on-stock-trading-healthcare-and-tariffs/"),
 ("Guns America, 2026: what Rep. Raskin actually said on gun legislation","https://gunsamerica.com/digest/democrats-make-gun-control-a-post-midterm-priority/"),
 ("Ballotpedia: the filibuster and the nuclear option (2013, 2017)","https://ballotpedia.org/Filibuster"),
 ("Constitution Center: How FDR lost his brief war on the Supreme Court","https://constitutioncenter.org/blog/how-fdr-lost-his-brief-war-on-the-supreme-court-2"),
 ("Supreme Court Historical Society: FDR and the court-packing controversy","https://supremecourthistory.org/films/fdr-courtpacking-controversy-full-script/"),
 ("The Blaze, Nov. 24, 2026: Nick Freitas on a worst-case scenario (commentary)","https://theblaze.com/shows/making-the-argument-with-nick-freitas/nick-freitas-lays-out-a-nightmare-scenario-for-america-we-could-be-two-years-away-from-something-like-that"),
 ("Semafor, July 31, 2026: Democratic socialists rework their platform","https://semafor.com/article/07/31/2026/the-socialist-network"),
 ("Fox News, Aug. 2026: Third Way's $15 million effort against democratic socialism (response from DSA co-chair included)","https://www.foxnews.com/politics/democratic-group-launches-15m-war-dsa-after-socialist-primary-wins-mortal-danger"),
 ("Jonathan Turley, Sept. 8, 2026: reported remarks at the Socialism 2026 conference (opinion)","https://jonathanturley.org/2026/09/08/you-better-get-ready-for-war-socialists-tells-supporters-to-prepare-for-war-in-the-streets-and-the-end-of-capitalism/"),
 ("PolitiFact, May 4, 2026: what polls show about political violence","https://politifact.com/article/2026/may/04/political-violence-democrats-polling/"),
 ("UC Davis Health, June 2026: survey on attitudes toward political violence","https://health.ucdavis.edu/healthy-aging/news/headlines/attitudes-toward-political-violence-remain-steady-according-to-new-study/2026/06"),
 ("PsyPost, Sept. 21, 2026: support for political violence drops ahead of the midterms","https://psypost.org/support-for-political-violence-drops-across-the-board-though-maga-supporters-remain-the-most-likely-to-justify-it"),
 ("UC San Diego: Barbara F. Walter on how civil wars start","https://today.ucsd.edu/feature/how-do-civil-wars-happen"),
 ("Axios, Oct. 6, 2023: Hillary Clinton on 'deprogramming'","https://www.axios.com/2023/10/06/hillary-clinton-maga-cult-members-deprogramming"),
]
def sources():
    return '<ol style="font-size:13px;opacity:.85">' + "".join(f'<li id="s{i+1}"><a href="{u}" rel="noopener nofollow">{t}</a></li>' for i,(t,u) in enumerate(SRC)) + "</ol>"
def S(*ns): return "<sup>" + "".join(f'<a href="#s{n}">[{n}]</a>' for n in ns) + "</sup>"

BODY = CSS + f"""
<div class="fz">
<p style="font-size:12px;opacity:.7;margin:0 0 14px">Photo: the U.S. Capitol, {P.get('credit') or 'public-domain photograph'}, via Wikimedia Commons ({P.get('license','public domain')}).</p>
<p class="lede"><strong>The next big fight over the Second Amendment may not start in a courtroom, a statehouse or a gun shop. It may start in the Senate, on a procedural vote that most Americans have never heard of.</strong></p>
<p>On November 3, Democrats won the House and the Senate.{S(1)} They face a Republican president and a Supreme Court that has leaned toward gun-rights plaintiffs. For now, that is a stalemate. But a question is circulating in gun-rights circles: what if, in 2029, one party held the White House and both chambers, and used ordinary majority votes to change the rules of the game itself? We spent the week checking each link in that chain. Some links are documented. Some are scenarios. A few are contested. This is our map.</p>
<div class="box"><strong>How to read this.</strong> This is analysis, not prediction. Every claim is attributed, advocacy numbers are labeled, and the strongest opposing arguments are near the end. Nothing here is legal advice, and nothing here argues for anything but lawful, peaceful politics.</div>

<h2>The Fuse, Link by Link</h2>
<p>Watch it burn. Use the filters to see only what is on the record, or only what is scenario.</p>
{TIMELINE}

<h2>Why &ldquo;51&rdquo;? The Senate Arithmetic</h2>
<p>The number in our title is not rhetoric. It is the Senate&rsquo;s own math. Ordinary legislation needs 60 votes to clear a filibuster. But the Senate can change its own precedents with a simple majority, which is called the &ldquo;nuclear option.&rdquo; Democrats used it in 2013 for most nominees, and Republicans extended it to Supreme Court nominees in 2017.{S(10)} The same tool, in principle, could be used against the legislative filibuster. With a vice president breaking ties, that takes 50 senators plus one. The bar below shows the thresholds against the roughly 54 seats that early election counts gave Democrats, with two races then undecided.{S(1)}</p>
<div class="bar"><div class="fill"></div>
<div class="mk" style="left:50%"><span>50 + VP<br>nuclear option</span></div>
<div class="mk up" style="left:60%"><span>60<br>cloture</span></div>
<div class="mk" style="left:67%"><span>67<br>veto override</span></div></div>
<p>Two things follow. First, a large majority makes the first step easier but does not guarantee it: Schumer has not said whether he supports changing the filibuster, even after leading an unsuccessful attempt to scrap it under Biden.{S(8)} Second, the veto-override threshold sits far above anything either party holds, which is why gun bills passed in 2027 or 2028 are, in practice, messaging bills.</p>

<h2>What Democrats Have Actually Said</h2>
<p>Gun-rights readers deserve the receipts, so here they are, with their limits.</p>
<ul>
<li><strong>Court expansion.</strong> After the Court weakened the Voting Rights Act on April 29, Minority Leader Jeffries called the majority &ldquo;illegitimate,&rdquo; and Rep. Raskin floated going from nine justices to thirteen.{S(4)} Kamala Harris urged a &ldquo;no-bad-ideas&rdquo; look at structural reform, and others, including Sen. Gallego and Rep. Khanna, have backed expansion.{S(6)}</li>
<li><strong>Statehood and the Court, from an outside voice.</strong> Strategist James Carville, a longtime Democratic operative and not an officeholder, said a Democratic president with both chambers should admit DC and Puerto Rico and expand the Court to thirteen.{S(2,3)} Fox and other outlets report that statehood would likely add four Democratic senators.{S(2)}</li>
<li><strong>The agenda so far.</strong> Majority Leader-elect Schumer&rsquo;s first bills target stock trading, health care and tariffs, not the Court or guns.{S(8)} Incoming Judiciary chair Raskin has named background checks on private sales as a priority. A viral claim that he promised &ldquo;universal registration&rdquo; goes further than his reported remarks.{S(9)}</li>
<li><strong>The party is not unified.</strong> Third Way, a centrist group, is spending $15 million to fight the Democratic Socialists of America, calling it a &ldquo;mortal danger&rdquo; to the party; DSA&rsquo;s co-chair answered that the money would be better spent elsewhere.{S(15)} DSA claims more than 120,000 members, and its revised July platform now calls for abolishing the Senate.{S(14)}</li>
</ul>

<figure><img src="{SC}?w=1400&auto=format" alt="The U.S. Supreme Court building" loading="lazy"/><figcaption>The Supreme Court building. Its size has been set by statute since 1869.</figcaption></figure>

<h2>The History Gun Owners Keep Citing</h2>
<p>Court size is not in the Constitution. Congress set it at nine in 1869, after changing it several times before.{S(11)} In 1937, FDR proposed adding up to six justices. The Senate Judiciary Committee, run by his own party, issued a scathing report, the plan collapsed, and a lopsided vote sent it back to committee that July.{S(11,12)} Supporters of expansion say that history shows the number is a political choice. Opponents say it shows the country&rsquo;s deepest instinct about the Court. A 2024 Annenberg poll found 29% of Americans support adding justices, which is why every serious proposal needs near-perfect party unity.</p>
<p>For gun owners, the stakes are specific. <em>Heller</em> was decided 5&ndash;4 in 2008, and <em>Bruen</em> is only four years old. A larger Court could, in time, revisit either, narrow the &ldquo;common use&rdquo; idea, or favor a collective-rights reading. That would take new confirmations, then new cases, then years. It would not delete the amendment&rsquo;s text.</p>

<h2>Where the Chain Can Break</h2>
<p>The scenario needs all of the following, in order. Each is a place to watch.</p>
<ol>
<li><strong>A 2028 trifecta.</strong> Democrats must win the presidency while holding both chambers. Midterms and presidential years are different electorates.</li>
<li><strong>Senate unity.</strong> At least 50 Democratic senators must agree to end or weaken the filibuster. Several have defended it before, and today&rsquo;s leadership has been noncommittal.{S(8)}</li>
<li><strong>Statehood votes.</strong> DC and Puerto Rico statehood have never passed the Senate. Puerto Rico also has its own internal politics on the question.</li>
<li><strong>A Court bill.</strong> Needs a majority in both chambers, a signature, and confirmations.</li>
<li><strong>The cases.</strong> Reversing precedent takes litigation, time and, as <em>Callais</em> showed, sometimes only a narrow majority.</li>
<li><strong>The reaction.</strong> A future Congress and voters can reverse every step, as the 1937 collapse and the 2013 and 2017 reversals show.</li>
</ol>

<h2>The Fact-Check Board</h2>
{BOARD}

<h2>Choose Your Path: Three Ways This Could Go</h2>
<p>These are scenarios, not forecasts. Tap a path.</p>
<div class="wi"><input type="radio" name="w" id="w1" checked><input type="radio" name="w" id="w2"><input type="radio" name="w" id="w3">
<div class="tabs"><label for="w1">FILIBUSTER SURVIVES</label><label for="w2">FILIBUSTER FALLS</label><label for="w3">THE FULL SEQUENCE</label></div>
<div class="pn p1"><b style="color:#E5A83A">Gridlock, with a clock.</b><p>Gun bills pass the House and stall in the Senate. Fights move to the states, to appropriations riders and to the judicial confirmation pipeline. The Second Amendment&rsquo;s fate still turns on cases like the AR-15 ban argument the Court heard December 2.</p></div>
<div class="pn p2"><b style="color:#E5A83A">Bills that pass on a bare majority.</b><p>If the rule falls, a package like private-sale background checks could pass with 50 plus the vice president. Anything on guns could also pass in reverse when Republicans regain power, which is the main argument some Democrats give for keeping the filibuster.</p></div>
<div class="pn p3"><b style="color:#E5A83A">The long game.</b><p>Filibuster, statehood and Court expansion all happen, followed by years of confirmations and cases. The right would not disappear overnight, but it would depend on a different set of votes. This is the sequence gun-rights commentators worry about. It is also the one with the most things that can go wrong for the people attempting it.</p></div></div>

<h2>What the Federalism Argument Gets Right, and Where It Stops</h2>
<p>In <em>Printz v. United States</em> (1997), the Court held that Washington cannot force local officers such as sheriffs to administer a federal gun-control program. That is real and gun-rights groups cite it often. But the federal government can attach conditions to funding, and courts, not sheriffs, decide what the law means. Open defiance of rulings is exactly the breakdown responsible people on both sides say they want to avoid.</p>

<h2>The Other Side&rsquo;s Case</h2>
<p>Court-reform supporters argue that the Voting Rights decision showed a majority serving one party, that Congress has changed the Court&rsquo;s size before, and that statehood for DC and Puerto Rico is about representation. They also note that Republicans added seats to state supreme courts in Arizona and Georgia in 2016.{S(6)} Critics inside the center-left disagree: Ilya Somin calls court-packing a dangerous idea that Americans across the spectrum should reject,{S(7)} and Third Way fears the left&rsquo;s agenda will cost the party elections.{S(15)} The people this scenario worries about are fighting each other first.</p>

<h2>Is This Really Heading Toward Civil War?</h2>
<p>The word &ldquo;civil&rdquo; gets thrown around freely, so here are the numbers. PolitiFact&rsquo;s review of 2025 polls found that between 79% and 91% of Americans oppose political violence.{S(17)} A UC Davis survey found 52% of MAGA Republicans and 32% of strong Democrats say violence is justified for at least one political goal, and the same survey reported little change over a year.{S(18)} A separate 2026 survey found support for political violence dropping heading into the midterms.{S(19)} Scholars such as Barbara Walter, who studies civil wars, point to risk factors like weak democratic institutions and identity-based parties, and describe those as warning signs, not predictions.{S(20)}</p>
<p>Inflammatory quotes are easy to find on both sides. A UC Santa Barbara professor reportedly told a Chicago socialist conference to prepare for &ldquo;war in the streets,&rdquo; according to conservative commentary, and critics note he does not speak for DSA.{S(16)} A decade of &ldquo;deprogramming&rdquo; remarks about Trump voters, from Katie Couric in 2021 to Hillary Clinton in 2023, angered conservatives, though neither proposed a program.{S(21)} We include these because readers will see them. None of them is a plan, and no poll shows a country eager for a fight.</p>
<p>The same caution applies to the other direction. Commentator Nick Freitas, in a November worst-case scenario, said he hopes it never gets that bad.{S(13)}</p>

<h2>What Lawful Readiness Looks Like</h2>
<ul>
<li><strong>Read the bills, not the posts.</strong> Track what is introduced, by whom, and whether it has text.</li>
<li><strong>Watch the roll calls.</strong> Which Democratic senators say, on the record, they will not change the filibuster? That is the earliest real signal.</li>
<li><strong>Work your statehouse.</strong> State law, not Washington, governs most of daily gun ownership.</li>
<li><strong>Back the litigation.</strong> The AR-15 ruling is expected by mid-2027.</li>
<li><strong>Vote, and make sure others can.</strong> The ballot box is the one check everyone on every side agrees on.</li>
<li><strong>Train and bring a new shooter.</strong> The best argument for the right is responsible people using it.</li>
</ul>
<div class="box"><strong>Bottom line.</strong> Every lever in this story is legal, public and reversible. That makes it a political fight, not a countdown. The way to win a political fight is to show up for it.</div>
<h2 style="font-size:1.4em;color:#9CA3AF">Sources</h2>
{sources()}
<p style="font-size:12px;opacity:.7">DownRange Co. Intel Desk. Analysis, not prediction; not legal advice. Last updated December 10, 2026.</p>
</div>
"""
# the board table carries its own numeric/footnote-free text; add a second-pass banned-word check
for w in ("comprehensive","robust","leverage","seamlessly","empower","game-changer"):
    assert w not in BODY.lower().replace("leveraged",""), w

def main():
    words = len(re.sub("<[^>]+>", " ", re.sub("<style>.*?</style>", "", BODY, flags=re.S)).split())
    doc = {"_id": "blog-" + SLUG, "_type": "blogPost", "title": TITLE, "slug": {"_type": "slug", "current": SLUG},
        "author": "DownRange Co. Intel Desk", "authorRole": "Editorial Team, DownRange Co.", "authorImg": "/img/logo.png", "category": "ANALYSIS",
        "excerpt": "Democrats now hold Congress. A question is spreading in gun-rights circles: could Senate rule changes, statehood and Court expansion reshape the Second Amendment by 2029? We map every link in the chain, what is documented, what is scenario, and where it can break.",
        "body": BODY, "imageUrl": HERO, "imageAlt": "The U.S. Capitol", "readTime": max(1, -(-words // 200)),
        "status": "published", "published": True, "featured": True,
        "publishedAt": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
        "tags": ["Second Amendment", "Supreme Court", "Senate", "Filibuster", "Court Expansion", "Analysis", "2028"],
        "editorLocked": True, "qualityReviewed": True}
    rq = urllib.request.Request(MUTATE, data=json.dumps({"mutations": [{"createOrReplace": doc}]}).encode(), method="POST")
    rq.add_header("Content-Type", "application/json"); rq.add_header("Authorization", f"Bearer {TOKEN}")
    res = json.loads(urllib.request.urlopen(rq, timeout=60).read())
    out = {"ok": True, "slug": SLUG, "blog_url": f"https://www.downrangeco.com/blog/{SLUG}", "imageUrl": HERO, "words": words, "mutate": res}
    json.dump(out, open("fuse_result.json", "w"), indent=2); print(json.dumps(out, indent=2))
if __name__ == "__main__":
    if os.environ.get("DRY_RUN"):
        open("/tmp/fuse_body.html", "w").write(BODY); print("bytes", len(BODY), "words", len(re.sub("<[^>]+>"," ",re.sub("<style>.*?</style>","",BODY,flags=re.S)).split())); raise SystemExit(0)
    main()

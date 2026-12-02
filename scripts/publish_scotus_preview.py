#!/usr/bin/env python3
"""Publishes the Dec 2 SCOTUS AR-15 ban preview as a DownRange blogPost (team byline)."""
import os, re, json, datetime, urllib.request

PID = os.environ.get("NEXT_PUBLIC_SANITY_PROJECT_ID", "vbnsqnkg")
TOKEN = os.environ.get("SANITY_API_TOKEN", "").strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
MUTATE = f"https://{PID}.api.sanity.io/v2024-01-01/data/mutate/production"
HERO = "https://www.downrangeco.com/img/blog-hero.jpg"
try:
    HERO = json.load(open("scotus_image_result.json"))["url"]
except Exception:
    pass
SLUG = "supreme-court-ar-15-ban-cases-december-2-whats-at-stake-2026"

try:
    PHOTOS = json.load(open("scotus_justices_result.json"))
except Exception:
    PHOTOS = {}

CARD = 'style="background:#111318;border:1px solid #2a2e31;border-radius:8px;padding:14px 16px;margin:10px 0"'
SUM = 'style="cursor:pointer;font-weight:700;color:#C8922A;font-size:1.02em"'

JUSTICES = [
 ("roberts","Chief Justice John G. Roberts, Jr.","George W. Bush","2005",
  "Joined the 6-3 majority in <em>Wolford</em> and the unanimous <em>Hemani</em> ruling. In 2025 he voted to turn away the Maryland rifle-ban case (<em>Snope</em>) without writing anything, so he has not said where he stands on AR-15s.",
  "A key vote to watch. His questions about how far <em>Bruen</em>'s history test should reach may say the most."),
 ("thomas","Justice Clarence Thomas","George H.W. Bush","1991",
  "Dissented from the denial of the Maryland case in 2025, writing that he would not wait to decide whether the government can ban the most popular rifle in America.",
  "Strongest signal for the challengers."),
 ("alito","Justice Samuel A. Alito, Jr.","George W. Bush","2006",
  "Would have taken the Maryland rifle-ban case in 2025, and wrote the <em>Wolford</em> majority opinion striking down Hawaii's carry restriction.",
  "Strong signal for the challengers."),
 ("sotomayor","Justice Sonia Sotomayor","Barack Obama","2009",
  "Joined Justice Jackson's dissent in <em>Wolford</em> and voted not to take the Maryland case in 2025.",
  "Likely to favor the states, based on her recent votes. She has not written on AR-15s."),
 ("kagan","Justice Elena Kagan","Barack Obama","2010",
  "Wrote her own dissent in <em>Wolford</em>, arguing Hawaii's law matched historical laws. In <em>Hemani</em> she agreed with the result on narrower grounds.",
  "Likely to favor the states, based on her recent votes."),
 ("gorsuch","Justice Neil M. Gorsuch","Donald Trump","2017",
  "Would have taken the Maryland case in 2025, wrote the unanimous <em>Hemani</em> opinion, and joined the <em>Wolford</em> majority.",
  "Strong signal for the challengers."),
 ("kavanaugh","Justice Brett M. Kavanaugh","Donald Trump","2018",
  "In 2025 wrote that there is a strong argument AR-15s are in common use and protected, and that the Court should and presumably will take up the issue soon. As an appeals judge he reached a similar view on D.C.'s ban.",
  "Signals lean toward the challengers, in his own words."),
 ("barrett","Justice Amy Coney Barrett","Donald Trump","2020",
  "Joined the <em>Wolford</em> majority and wrote a concurrence on text-first analysis. She voted not to take the Maryland case in 2025 and wrote nothing.",
  "Hard to read. Watch how she treats history versus text."),
 ("jackson","Justice Ketanji Brown Jackson","Joe Biden","2022",
  "Wrote the <em>Wolford</em> dissent, said <em>Bruen</em> was wrongly decided, and argued the Court's approach lets judges strike down modern laws too easily.",
  "Likely to favor the states, based on her recent votes."),
]

def justice_cards(photos):
    cards = []
    for key, name, pres, yr, record, signal in JUSTICES:
        url = (photos.get(key) or {}).get("url")
        if url:
            img = f'<img src="{url}?w=240&h=300&fit=crop&crop=top&auto=format" alt="{name}" width="64" height="80" loading="lazy" style="width:64px;height:80px;object-fit:cover;object-position:top;border-radius:6px;flex-shrink:0"/>'
        else:
            ini = "".join(w[0] for w in name.replace("Chief Justice ","").replace("Justice ","").split()[:2])
            img = f'<div style="width:64px;height:80px;border-radius:6px;background:#C8922A;color:#000;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">{ini}</div>'
        cards.append(f'<details {CARD}><summary style="cursor:pointer;list-style:none;display:flex;gap:14px;align-items:center">{img}<span><strong style="color:#fff;display:block">{name}</strong><span style="font-size:13px;opacity:.8">Appointed by {pres}, {yr}</span></span></summary>'
                     f'<p style="margin:12px 0 6px"><strong style="color:#C8922A">Track record:</strong> {record}</p>'
                     f'<p style="margin:0"><strong style="color:#C8922A">What to watch tomorrow:</strong> {signal}</p></details>')
    return "\n".join(cards)

TABS = """
<style>
.sc-tabs{margin:14px 0}.sc-tabs input{position:absolute;opacity:0;pointer-events:none}
.sc-tabs .sc-lbl{display:inline-block;margin:0 6px 8px 0;padding:8px 14px;border:1px solid #2a2e31;border-radius:999px;cursor:pointer;font:600 14px system-ui,sans-serif;color:#9a9890;background:#111318}
.sc-tabs .sc-pane{display:none;background:#111318;border:1px solid #2a2e31;border-radius:8px;padding:14px 16px}
#sc1:checked~.sc-l1,#sc2:checked~.sc-l2,#sc3:checked~.sc-l3{background:#C8922A;color:#000;border-color:#C8922A}
#sc1:checked~.sc-p1,#sc2:checked~.sc-p2,#sc3:checked~.sc-p3{display:block}
.sc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}
</style>
<div class="sc-tabs">
<input type="radio" name="sc" id="sc1" checked><input type="radio" name="sc" id="sc2"><input type="radio" name="sc" id="sc3">
<label for="sc1" class="sc-lbl sc-l1">Bans struck down</label><label for="sc2" class="sc-lbl sc-l2">Narrow ruling</label><label for="sc3" class="sc-lbl sc-l3">Bans upheld</label>
<div class="sc-pane sc-p1"><p style="margin-top:0"><strong>How it could line up:</strong> The <em>Wolford</em> majority is the obvious template: Roberts, Thomas, Alito, Gorsuch, Kavanaugh and Barrett on one side, with Sotomayor, Kagan and Jackson dissenting. Five votes are needed to win.</p><p><strong>What changes:</strong> Similar laws in Illinois, Connecticut and other states would face immediate challenges, and Virginia's ban, now on hold, would be affected. Lawmakers would need new strategies, and magazine limits and other features would be tested in later cases.</p></div>
<div class="sc-pane sc-p2"><p style="margin-top:0"><strong>How it could line up:</strong> The Court could decide only this category of rifle, or set a new standard and send the cases back. Votes could split in new ways, since justices who agree on the result may not agree on the reasoning, as happened in <em>Hemani</em>.</p><p><strong>What changes:</strong> Big questions would be left to lower courts for years, including how much history is enough and whether 1791 or 1868 is the right yardstick.</p></div>
<div class="sc-pane sc-p3"><p style="margin-top:0"><strong>How it could line up:</strong> This would take five votes: Sotomayor, Kagan and Jackson plus two of the six justices who sided with gun owners in <em>Wolford</em>. None of those six has signaled that, and Thomas, Alito, Gorsuch and Kavanaugh have each said or written things pointing the other way.</p><p><strong>What changes:</strong> States could keep and expand their laws, and "common use" would be redefined. It would be a major shift from the Court's recent direction.</p></div>
</div>
"""

BODY = f"""
<p><strong>Tomorrow at 10 a.m. Eastern, nine justices will spend one hour on a question that millions of American gun owners have waited years to see answered:</strong> does the Second Amendment protect the AR-15 and similar semiautomatic rifles? The answer will reach far past two courtrooms in Illinois and Connecticut.</p>
<p>This is our guide to what's being argued, who is on each side, and what could change depending on how the Court rules. Tap the boxes below to open them as you read.</p>

<h2>The Case in 60 Seconds</h2>
<ul>
<li><strong>The cases:</strong> <em>Viramontes v. Cook County</em> (a Cook County, Illinois, ban; the case is now captioned <em>Khaya v. Cook County</em> after one plaintiff dropped out) and <em>Grant v. Higgins</em> (a Connecticut state ban). The Court combined them for a single hour of argument.</li>
<li><strong>The question:</strong> whether the Second and Fourteenth Amendments protect AR-15-style and similar semiautomatic rifles.</li>
<li><strong>Path to the Court:</strong> the Seventh Circuit affirmed in a summary order in June 2025, and the justices agreed to take the cases on June 30, 2026.</li>
<li><strong>When we get an answer:</strong> argument is December 2, and the Court's usual pace points to a ruling by the end of June 2027.</li>
</ul>

<svg viewBox="0 0 700 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Timeline: June 30 2026 review granted, December 2 2026 oral argument, June 2027 expected ruling" style="width:100%;height:auto;margin:18px 0">
<rect width="700" height="120" rx="8" fill="#111318"/>
<line x1="60" y1="60" x2="640" y2="60" stroke="#C8922A" stroke-width="3"/>
<circle cx="90" cy="60" r="9" fill="#C8922A"/><circle cx="350" cy="60" r="12" fill="#fff" stroke="#C8922A" stroke-width="4"/><circle cx="610" cy="60" r="9" fill="#C8922A"/>
<text x="90" y="36" fill="#e7e5e0" font-family="system-ui" font-size="13" text-anchor="middle" font-weight="700">June 30, 2026</text><text x="90" y="92" fill="#9a9890" font-family="system-ui" font-size="12" text-anchor="middle">Court takes the cases</text>
<text x="350" y="32" fill="#fff" font-family="system-ui" font-size="14" text-anchor="middle" font-weight="700">DEC 2: ARGUMENT</text><text x="350" y="96" fill="#9a9890" font-family="system-ui" font-size="12" text-anchor="middle">10 a.m. ET, one hour</text>
<text x="610" y="36" fill="#e7e5e0" font-family="system-ui" font-size="13" text-anchor="middle" font-weight="700">By June 2027</text><text x="610" y="92" fill="#9a9890" font-family="system-ui" font-size="12" text-anchor="middle">Expected ruling</text>
</svg>

<h2>Why This One Is Different</h2>
<p>The Supreme Court has been busy on the Second Amendment. This past term was the first time the Court decided more than one Second Amendment case in a single term. In <em>United States v. Hemani</em> it ruled 9-0 that the government could not disarm a man over his marijuana use. In <em>Wolford v. Lopez</em> it struck down a Hawaii carry restriction on private property open to the public, 6-3.</p>
<p>Those cases were about <em>who</em> can carry and <em>where</em>. This one is about <em>what</em> you can own. The Court has never ruled on whether a ban on the most popular rifle in America is constitutional, and commentators note it agreed to take the cases even without a split among the lower courts.</p>

<h2>What's at Stake</h2>
<details {CARD}><summary {SUM}>For gun owners and the rifle market</summary><p>The AR-15 has been sold to civilians since the 1960s and remains legal in most states. Supporters of the challenge say Americans own tens of millions of them, and that this is exactly the "in common use" test the Court has used since <em>Heller</em>.</p></details>
<details {CARD}><summary {SUM}>For states and cities with bans</summary><p>Eleven states and the District of Columbia have laws restricting so-called assault weapons. A ruling that these rifles are protected would put all of those laws in doubt. Virginia's looming ban is already on hold waiting on this decision.</p></details>
<details {CARD}><summary {SUM}>For how courts decide every gun case</summary><p>Since <em>Bruen</em>, courts ask whether a gun law fits the nation's historical tradition of firearm regulation. One thing the Court has still not settled is whether that tradition is measured from 1791 or from 1868. This case could finally answer how much history is enough, and it would guide hundreds of lower-court cases.</p></details>
<details {CARD}><summary {SUM}>For public safety debates</summary><p>The side defending the bans argues the stakes are about mass shootings. Everytown, which backs the bans, says that in mass shootings with four or more people killed, incidents involving an assault weapon or high-capacity magazine had about four times as many people shot, and that all ten of the highest-casualty mass shootings from 2016 to 2025 involved both. Those are advocacy-group analyses, and the other side disputes how the numbers are framed.</p></details>

<h2>Both Sides, in Their Own Terms</h2>
<details {CARD}><summary {SUM}>What the challengers (gun owners) argue</summary><ul>
<li>The AR-15 is a lawful, popular rifle used for self-defense, hunting and sport, which is what "in common use" means.</li>
<li><em>Heller</em> already rejected limiting the Second Amendment to the arms that existed in 1791. The same logic protects handguns and, they say, modern rifles.</li>
<li>There is no founding-era tradition of banning a commonly owned firearm, and rifles are used in a small share of violent crime.</li>
<li>The U.S. Department of Justice and more than two dozen state attorneys general have filed in support.</li>
</ul></details>
<details {CARD}><summary {SUM}>What the defenders of the bans argue</summary><ul>
<li>These rifles are far more lethal than the arms of 1791, and a modern shooter's firepower "wasn't possible at the Founding," in the words of an Everytown lawyer.</li>
<li>The laws target a narrow category tied to the deadliest mass shootings, and states should be able to respond to that.</li>
<li><em>Heller</em> itself said the right is not unlimited, and they argue bans on especially dangerous weapons fit within that.</li>
<li>Defenders warn the test the Court has used may be too rigid for new technology.</li>
</ul></details>

<h2>Meet the Nine Justices</h2>
<p>Five votes decide this case. Tap a justice to see who appointed them, how they have voted on recent Second Amendment questions, and what to watch for tomorrow. These are readings of past votes and written opinions, not predictions, and justices have surprised observers before.</p>
{justice_cards(PHOTOS)}
<p style="font-size:13px;opacity:.75">Six of the nine were appointed by Republican presidents and three by Democratic presidents. Official portraits via Wikimedia Commons.</p>

<h2>Three Ways This Could Go</h2>
<p>These are scenarios, not predictions. Legal commentators on the gun-rights side are confident, one telling a policy conference the only way gun owners lose is if the Court overturns <em>Heller</em> and <em>Bruen</em>. Opponents of the challenge point out that the justices have never had to apply their test to this kind of ban. Pick a scenario to see how the vote could line up and what would change.</p>
{TABS}

<h2>What to Listen for Tomorrow</h2>
<details {CARD}><summary {SUM}>Five questions that will tell you where the justices are leaning</summary><ol>
<li>Do the justices treat "common use" as a numbers test or a purpose test?</li>
<li>How do they handle the 1791 versus 1868 question?</li>
<li>How hard do they press the lawyers for Cook County and Connecticut to name historical laws like theirs?</li>
<li>What role does the Justice Department play, since it asked for time to argue alongside the challengers?</li>
<li>Do any justices ask about magazines, which a separate part of these laws covers, even though the question before the Court is about rifles?</li>
</ol></details>
<p>Follow along: the Second Amendment Foundation, which brought both cases, plans to livestream real-time analysis of the argument on its X page. We'll publish a breakdown of what happened once the hour is over.</p>

<p style="font-size:13px;opacity:.75"><strong>Sources:</strong> <a href="https://www.supremecourt.gov/about/members_text.aspx">Supreme Court member list</a>; <a href="https://www.scotusblog.com/2026/06/supreme-court-strikes-hawaii-gun-restriction/">SCOTUSblog on Wolford</a>; <a href="https://www.law.cornell.edu/supremecourt/text/24-203">Snope v. Brown (Cornell LII)</a>; <a href="https://reason.com/volokh/2026/06/25/second-amendment-roundup-supreme-court-decides-wolford/">Volokh Conspiracy</a>; <a href="https://www.scotusblog.com/2026/07/the-courts-big-gun-cases-and-whats-next/">SCOTUSblog on the term's gun cases</a>; <a href="https://fedsoc.org/case/viramontes-v-cook-county-illinois">Federalist Society case page</a>; <a href="https://www.everytown.org/supreme-court-assault-weapons-ban-case-summary-oral-argument/">Everytown case summary</a>; <a href="https://www.guns.com/news/2026/09/08/arguments-in-supreme-court-assault-weapon-ban-case-set-for-december">Guns.com</a>; <a href="https://www.guntalktv.com/post/ar-15-case-goes-to-oral-argument-december-2">Gun Talk Media</a>; <a href="https://theintelligent.us/society/2026/supreme-court-hear-arguments-december-2-assault-weapons-restrictions">The Intelligent</a>; <a href="https://www.thetruthaboutguns.com/mark-smith-supreme-court-ar15-ban-prediction/">The Truth About Guns</a>; <a href="https://www.shootingnewsweekly.com/gun-control/heres-a-great-tool-for-understanding-next-weeks-supreme-court-assault-weapons-ban-arguments/">Shooting News Weekly</a>. Statistics from advocacy groups are attributed to them. Photo of the U.S. Supreme Court building: Daderot via Wikimedia Commons (public domain). This is a news preview, not legal advice.</p>
""".strip()

def main():
    if not TOKEN:
        print(json.dumps({"ok": False, "error": "no token"})); return
    words = len(re.sub("<[^>]+>", " ", BODY).split())
    doc = {
        "_id": "blog-" + SLUG, "_type": "blogPost",
        "title": "Supreme Court AR-15 Ban Cases: What's at Stake on December 2",
        "slug": {"_type": "slug", "current": SLUG},
        "author": "DownRange Co. Intel Desk", "authorRole": "Editorial Team, DownRange Co.",
        "authorImg": "/img/logo.png", "category": "LAW",
        "excerpt": "On December 2 the Supreme Court hears the AR-15 ban cases, Viramontes v. Cook County and Grant v. Higgins. Here is what is being argued, who is on each side, and what could change for gun owners and states.",
        "body": BODY, "imageUrl": HERO, "readTime": max(1, -(-words // 200)),
        "status": "published", "published": True, "featured": True,
        "publishedAt": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
        "tags": ["Supreme Court", "AR-15", "Assault Weapons Ban", "Second Amendment", "Viramontes", "Grant v. Higgins"],
        "editorLocked": True, "qualityReviewed": True,
    }
    rq = urllib.request.Request(MUTATE, data=json.dumps({"mutations": [{"createOrReplace": doc}]}).encode(), method="POST")
    rq.add_header("Content-Type", "application/json"); rq.add_header("Authorization", f"Bearer {TOKEN}")
    res = json.loads(urllib.request.urlopen(rq, timeout=30).read())
    out = {"ok": True, "slug": SLUG, "blog_url": f"https://www.downrangeco.com/blog/{SLUG}", "imageUrl": HERO, "mutate": res}
    json.dump(out, open("scotus_preview_result.json", "w"), indent=2); print(json.dumps(out, indent=2))

if __name__ == "__main__":
    main()

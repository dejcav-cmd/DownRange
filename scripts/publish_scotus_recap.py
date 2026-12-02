#!/usr/bin/env python3
"""Publishes the Dec 2 SCOTUS AR-15 argument recap as a DownRange blogPost (team byline).
Real hero photo (reused Supreme Court photo already on the Sanity CDN) and real justice portraits. No script tags:
the state map is CSS-only (radio inputs + :checked) so it works inside the blog body."""
import os, re, json, datetime, html, urllib.request

PID = os.environ.get("NEXT_PUBLIC_SANITY_PROJECT_ID", "vbnsqnkg")
TOKEN = os.environ.get("SANITY_API_TOKEN", "").strip()
if TOKEN.startswith("ST="): TOKEN = TOKEN[3:]
MUTATE = f"https://{PID}.api.sanity.io/v2024-01-01/data/mutate/production"
HERO = json.load(open("scotus_image_result.json"))["url"]  # fallback: real Supreme Court building photo
GROUP = {}
try:
    GROUP = json.load(open("scotus_group_result.json"))
    if GROUP.get("url"): HERO = GROUP["url"]
except Exception:
    pass
SLUG = "supreme-court-ar-15-ban-argument-recap-what-the-justices-said-2026"
TITLE = "Supreme Court AR-15 Ban Argument Recap: What the Justices Said and What Comes Next"
try: PHOTOS = json.load(open("scotus_justices_result.json"))
except Exception: PHOTOS = {}
M = json.load(open("scotus_recap_map.json"))
E = html.escape

CARD = 'style="background:#111318;border:1px solid #2a2e31;border-radius:8px;padding:14px 16px;margin:10px 0"'
SUM = 'style="cursor:pointer;font-weight:700;color:#C8922A;font-size:1.02em"'

def S(*ns):  # superscript source links
    return "<sup>" + "".join(f'<a href="#rs{n}">[{n}]</a>' for n in ns) + "</sup>"

JUSTICES = [
 ("roberts","Chief Justice John G. Roberts, Jr.",
  f"Asked about the historical analogue for modern mass shootings and whether the number of owners should matter{S(3)}, and reportedly about the turn of the century and ambiguity in &ldquo;common use.&rdquo;{S(1)} A pro-gun commentator called his leanings hard to read.{S(3)} AP names him as one of two keys to the outcome."),
 ("thomas","Justice Clarence Thomas",
  f"Pressed Prelogar for an example of a gun banned in the home in the 18th or 19th century and was not persuaded by her examples, per a pro-gun account.{S(3)} Yahoo&rsquo;s analysis said he and Alito gave the strongest signs of leaning toward the challengers.{S(2)}"),
 ("alito","Justice Samuel A. Alito, Jr.",
  f"Raised the 1791 versus 1868 problem: how to frame historical analogues for new technology.{S(1)} Challenged the claim that these rifles are uniquely dangerous, arguing the targeted features mainly help with long-range accuracy.{S(2)}"),
 ("sotomayor","Justice Sonia Sotomayor",
  f"Questioned the rifle&rsquo;s purpose for hunting and self-defense, said most Americans have not chosen these arms, and asked why legislatures cannot judge them too dangerous.{S(1,2)}"),
 ("kagan","Justice Elena Kagan",
  f"Pressed on the common-use test and got the concession that dangerousness can matter alongside popularity.{S(1)} Also raised machine guns with the challengers&rsquo; lawyer.{S(3)}"),
 ("gorsuch","Justice Neil M. Gorsuch",
  f"Asked what regulations would remain permissible if the bans fell and questioned counting numbers as a test for common use.{S(1)} Argued lethality comparisons do not support broad bans.{S(3)}"),
 ("kavanaugh","Justice Brett M. Kavanaugh",
  f"Laid out the line the cases turn on: machine guns may be banned, semiautomatic handguns may not. Tested the government&rsquo;s argument that AR-15s belong with handguns,{S(1,2)} and questioned how effective bans are at reducing gun violence.{S(2)}"),
 ("barrett","Justice Amy Coney Barrett",
  f"The most-cited swing voice. Asked how AR-15s differ from the handguns protected in <em>Heller</em>, raised Bowie-knife analogues, and asked what tools states would have left if the bans fall.{S(1,2)} A pro-gun commentator thinks she might strike an outright ban yet accept other restrictions.{S(3)}"),
 ("jackson","Justice Ketanji Brown Jackson",
  f"Asked why popularity should matter to whether these weapons can be banned.{S(2)} AP&rsquo;s account reported no questions from her.{S(1)}"),
]

def justice_cards():
    out = []
    for key, name, heard in JUSTICES:
        url = (PHOTOS.get(key) or {}).get("url")
        if url:
            img = f'<img src="{url}?w=240&h=300&fit=crop&crop=top&auto=format" alt="{name}" width="64" height="80" loading="lazy" style="width:64px;height:80px;object-fit:cover;object-position:top;border-radius:6px;flex-shrink:0"/>'
        else:
            ini = "".join(w[0] for w in name.replace("Chief Justice ","").replace("Justice ","").split()[:2])
            img = f'<div style="width:64px;height:80px;border-radius:6px;background:#C8922A;color:#000;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">{ini}</div>'
        out.append(f'<details {CARD}><summary style="cursor:pointer;list-style:none;display:flex;gap:14px;align-items:center">{img}<strong style="color:#fff">{name}</strong></summary><p style="margin:12px 0 0">{heard}</p></details>')
    return "\n".join(out)

# ---------- CSS-only state map ----------
COLORS = {"ban":"#B3382C","partial":"#9A6A16","limbo":"#7A5AAE","pending":"#2A7EA8","none":"#4B5A50"}
ORDER = ["ban","partial","limbo","pending","none"]
STATUS, NAMES, POS, D, STOCK, OVER = M["STATUS"], M["NAMES"], M["POS"], M["D"], M["STOCK"], M["OVER"]
def status_of(a): return D[a][0] if a in D else "none"

def build_map():
    codes = list(POS.keys())
    css = [".sm{margin:16px 0;background:#111318;border:1px solid #2a2e31;border-radius:10px;padding:14px 12px}",
           ".sm input{position:absolute;opacity:0;pointer-events:none}",
           ".sm-legend{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 12px;font:13px system-ui,sans-serif;color:#cfcdc6}",
           ".sm-legend span{display:inline-flex;align-items:center;gap:6px}.sm-legend i{width:12px;height:12px;border-radius:3px;display:inline-block}",
           ".sm-grid{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:3px;max-width:640px;margin:0 auto}",
           ".sm-grid label{aspect-ratio:1;border-radius:4px;color:#fff;font:600 clamp(9px,2.6vw,13px)/1 system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative}",
           ".sm-grid label i{font-style:normal;font-size:.72em;font-weight:500;opacity:.9}",
           ".sm-p{display:none;margin-top:14px;border-top:1px solid #2a2e31;padding-top:12px;color:#e7e5e0}",
           ".sm-p h4{margin:0 0 8px;color:#fff;font-size:1.15em;display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
           ".sm-b{font:600 11px system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#fff;border-radius:999px;padding:3px 9px}",
           ".sm-sc{display:grid;gap:8px;margin-top:10px}.sm-sc div{border:1px solid #2a2e31;border-radius:8px;padding:10px 12px;font-size:14.5px}",
           ".sm-sc b{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#C8922A;margin-bottom:2px}",
           ".sm-note{font-size:13px;opacity:.75}"]
    for k in ORDER: css.append(f".sm-{k}{{background:{COLORS[k]}}}")
    for a in codes:
        css.append(f"#sm-{a}:checked~.sm-grid label[for=sm-{a}]{{outline:3px solid #fff;outline-offset:1px;z-index:1}}")
        css.append(f"#sm-{a}:focus-visible~.sm-grid label[for=sm-{a}]{{outline:3px solid #C8922A;outline-offset:1px}}")
        css.append(f"#sm-{a}:checked~.sm-panels .p-{a}{{display:block}}")
    parts = ["<style>" + "\n".join(css) + "</style>", '<div class="sm">']
    for a in codes:
        parts.append(f'<input type="radio" name="sm" id="sm-{a}"{" checked" if a=="VA" else ""} aria-label="{E(M["NAMES"][a])}">')
    leg = "".join(f'<span><i class="sm-{k}"></i>{E(STATUS[k]["label"])}{(" ("+STATUS[k]["glyph"]+")") if STATUS[k]["glyph"] else ""}</span>' for k in ORDER)
    parts.append(f'<div class="sm-legend">{leg}</div>')
    tiles = []
    for a in codes:
        c, r = POS[a]; k = status_of(a); g = STATUS[k]["glyph"]
        tiles.append(f'<label for="sm-{a}" class="sm-{k}" style="grid-column:{c+1};grid-row:{r+1}" title="{E(NAMES[a])}">{a}{("<i>"+g+"</i>") if g else ""}</label>')
    parts.append('<div class="sm-grid" role="group" aria-label="US states and DC">' + "".join(tiles) + "</div>")
    parts.append('<div class="sm-panels">')
    for a in codes:
        k = status_of(a); d = D.get(a)
        law = d[1] if d else "Our sources did not show a statewide ban on AR-15-style rifles. This was not exhaustively verified; magazine, permit, local or other rules may still apply."
        src = ""
        if d and d[2]: src = '<p class="sm-note">Sources: ' + " ".join(f'<a href="#rs{n}">[{n}]</a>' for n in d[2]) + "</p>"
        ov = OVER.get(a) or {}; st = STOCK[k]
        sc = "".join(f'<div><b>{t}</b>{E(ov.get(key) or st[key])}</div>' for key, t in
                     [("strike","If the Court strikes bans down"),("uphold","If the Court upholds the bans"),("narrow","If the ruling is narrow")])
        parts.append(f'<div class="sm-p p-{a}"><h4>{E(NAMES[a])} <span class="sm-b sm-{k}">{E(STATUS[k]["label"])}</span></h4><p style="margin:0 0 8px">Current law: {E(law)}</p>{src}<div class="sm-sc">{sc}</div></div>')
    parts.append("</div>")
    lists = []
    for k in ORDER:
        l = sorted(a for a in codes if status_of(a) == k)
        lists.append(f"<strong>{E(STATUS[k]['label'])} ({len(l)}):</strong> {', '.join(l)}")
    parts.append('<p class="sm-note" style="margin-top:14px">' + "<br>".join(lists) + "</p>")
    parts.append('<p class="sm-note">Scenarios describe what could plausibly follow a ruling. They are not predictions of how the Court will rule or how any lower court will act, and they are not legal advice. &ldquo;No statewide ban found&rdquo; means our sources did not show one; we did not audit every state&rsquo;s statutes, local ordinances, magazine or permit laws. Data as of December 2, 2026.</p></div>')
    return "\n".join(parts)

SRC = [
 ("Associated Press live coverage, Dec. 2, 2026, via The Sumter Item","https://www.theitem.com/stories/the-latest-supreme-court-seems-split-on-whether-to-strike-down-assault-weapons-bans,449261","The Latest: Supreme Court seems split on whether to strike down assault weapons bans"),
 ("Yahoo News (Mike Bebernes), Dec. 2, 2026","https://www.yahoo.com/news/politics/article/supreme-court-scrutinizes-ar-15-bans-in-oral-arguments-on-its-latest-major-gun-rights-case-heres-whats-at-stake-172620316.html","Supreme Court scrutinizes AR-15 bans during oral arguments"),
 ("Bearing Arms (Cam Edwards), Dec. 2, 2026. Pro-gun commentary; relays Second Amendment Foundation posts","https://bearingarms.com/camedwards/2026/12/02/scotus-puts-assault-weapon-bans-under-the-microscope-n1234674","SCOTUS Puts &ldquo;Assault Weapon&rdquo; Bans Under the Microscope"),
 ("Garand Thumb, Nov. 25, 2026. Pro-gun preview","https://garandthumb.com/supreme-court-ar-15-case-december-2-live-audio-mootness-fight-and-what-happens-next/","Supreme Court AR-15 Case December 2"),
 ("Giffords Law Center (advocacy for gun-violence prevention), page modified Nov. 24, 2026","https://giffords.org/lawcenter/gun-laws/policy-areas/hardware-ammunition/assault-weapons/","Assault Weapons"),
 ("Colorado Politics (Marissa Ventrelli), July 19, 2026","https://www.coloradopolitics.com/2026/07/19/what-to-know-before-colorados-new-law-on-semiautomatic-firearms-goes-into-effect/","What to know before Colorado&rsquo;s new law on semiautomatic firearms goes into effect"),
 ("Virginia Mercury, July 8, 2026","https://virginiamercury.com/2026/07/08/court-battles-leave-virginias-new-assault-weapons-ban-in-legal-limbo/","Court battles leave Virginia&rsquo;s new assault weapons ban in legal limbo"),
 ("Virginia Scope (Brandon Jarvis), July 16, 2026","https://www.virginiascope.com/jones-asks-judges-to-delay-weapons-ban-cases-until-scotus-rules/","Jones asks judges to delay weapons ban cases until SCOTUS rules"),
 ("VPM (Dean Mirshahi), May 19, 2026","https://www.vpm.org/generalassembly/2026-05-19/hb217-sb749-assault-weapons-ban-spanberger-helmer-salim-nra-lawsuits","Assault weapons ban OKed by Spanberger met with immediate legal challenges"),
 ("Ocean State Media (David Wright), June 27, 2025","https://www.oceanstatemedia.org/politics/2025-06-27/rhode-island-enacts-assault-style-rifle-sales-ban","Rhode Island Enacts Assault-Style Rifle Sales Ban"),
 ("Bearing Arms, Feb. 19, 2026 (headline only; pro-gun outlet)","https://bearingarms.com/camedwards/2026/02/19/new-mexico-gun-ban-bill-fails-to-reach-house-floor-before-session-adjourns-n1231621","New Mexico gun ban bill fails to reach House floor before session adjourns"),
 ("NRA-ILA, Mar. 9, 2026 (advocacy)","https://www.nraila.org/articles/20260309/the-incremental-assault-on-the-second-amendment-continues-in-the-states","The Incremental Assault on the Second Amendment Continues in the States"),
 ("The Firearm Blog, Feb. 11, 2026 (pro-gun outlet)","https://www.thefirearmblog.com/blog/from-east-to-west-states-double-down-on-gun-restrictions-in-2026-44826298","From East to West, States Double Down on Gun Restrictions in 2026"),
 ("Supreme Court of the United States, docket for No. 25-238 (read Dec. 2, 2026; latest entry Nov. 24)","https://www.supremecourt.gov/docket/docketfiles/html/public/25-238.html","Khaya v. Cook County, Illinois (consolidated with No. 25-566)"),
]
def sources():
    return '<ol style="font-size:13px;opacity:.85">' + "".join(f'<li id="rs{i+1}">{who}: <a href="{u}" rel="noopener nofollow">{t}</a></li>' for i,(who,u,t) in enumerate(SRC)) + "</ol>"

CAP = ""
if GROUP.get("url"):
    CAP = '<p style="font-size:12px;opacity:.7;margin:0 0 14px">Photo: official group portrait of the nine justices, ' + E(GROUP.get("credit") or "Collection of the Supreme Court of the United States") + ', via Wikimedia Commons.</p>'

MAP = build_map()

BODY = f"""
{CAP}<p><strong>Oral argument is not the ruling.</strong> The Supreme Court heard the AR-15 ban cases on December 2 and decided nothing. A decision normally comes at the end of the term, around late June or early July 2027.{S(1)} Every ban discussed here stays in effect unless a court has already blocked it. Virginia is the main example, covered in the map below.</p>
<p style="font-size:13px;opacity:.8"><em>Editor&rsquo;s note: this recap is built from press accounts published on argument day, plus the Court&rsquo;s docket. The official transcript was not yet posted when we last checked. We will update the recap after reviewing it.</em></p>

<h2>The 60-Second Version</h2>
<ul>
<li><strong>What was argued:</strong> <em>Viramontes v. Cook County</em> (Illinois; the docket now captions it <em>Khaya v. Cook County</em> after a plaintiff dropped out){S(14)} and <em>Grant v. Higgins</em> (Connecticut). Both challenge bans on AR-15-style semiautomatic rifles.</li>
<li><strong>Who argued:</strong> Peter Patterson for the challengers, Elizabeth Prelogar for the governments defending the bans, and Solicitor General D. John Sauer for the Trump administration, which urged the Court to strike the bans down.{S(1,2)}</li>
<li><strong>The fight:</strong> is an AR-15 a protected arm in common use, like a handgun, or a rifle the government can ban like a machine gun? Several justices pressed both sides on what &ldquo;common use&rdquo; even measures.</li>
<li><strong>The read:</strong> AP described a Court that &ldquo;seems split,&rdquo; with Barrett and Roberts key to the result.{S(1)} A pro-gun outlet sees a majority leaning toward striking outright bans but possibly leaving room for other limits.{S(3)} That is commentary, not a count.</li>
<li><strong>What now:</strong> no ruling for months. Find your state in the map below.</li>
</ul>

<h2>What Happened in the Courtroom</h2>
<p>The Court heard the two cases together. Patterson went first for the gun owners. He said AR-15s are owned by millions of Americans and are legal in most states.{S(1)} Prelogar, who served as Solicitor General under President Biden, argued for Connecticut and the Chicago-area ban. She argued the rifle is technically different from a handgun: sustained fire, limited recoil, extended-magazine design and accuracy at range.{S(1)}</p>
<p>Sauer, speaking for the Justice Department, backed the challengers. He argued there is no historical tradition of banning arms in common use and said the state cannot decide a popular arm is too dangerous. He also said some limits would survive, including felon-possession bans, school carry limits and red-flag laws with due process, and likely bump-stock bans.{S(1,3)} The Court&rsquo;s docket shows the United States took part as a friend of the court: it filed an amicus brief on September 4, and the Court granted its motion to take part in oral argument and divide the time on November 9.{S(14)}</p>

<h3>The &ldquo;common use&rdquo; fight</h3>
<p>The challengers lean on the idea that arms in common use for lawful purposes are protected. Challengers cited roughly 40 million AR-type rifles from a 2026 survey, a figure that comes from the advocates, not the Court.{S(1)} Justice Sotomayor put the number of owners at 20 to 30 million, out of about 90 million gun owners.{S(1)}</p>
<p>The defenders&rsquo; counter is that popularity cannot be the whole test. Justice Kagan got counsel to concede the test is not only about popularity and that dangerousness can matter.{S(1)} Justice Gorsuch said counting up numbers is &ldquo;a difficult test&rdquo; for common use.{S(1)} Justice Jackson asked why popularity should matter to constitutionality at all.{S(2)} The test is under pressure from both directions.</p>

<h3>1791 versus 1868</h3>
<p>Justice Alito asked how new technology fits the historical-analogue test and at what level of generality to frame it, for both 1791 (the Second Amendment) and 1868 (the Fourteenth), since almost no weapon in common use in 1791 resembles these rifles.{S(1)} Chief Justice Roberts reportedly asked about the turn of the century and flagged ambiguity in the &ldquo;common use&rdquo; case law, though one account was unclear on which exchange that came from.{S(1)} Nothing in the coverage we could read says the Court settled which date controls. Justice Barrett raised 19th-century Bowie-knife taxes and sales limits as possible analogues, and Patterson answered that those weapons were viewed negatively but not categorically banned.{S(1,3)}</p>

<h3>Magazines</h3>
<p>Magazine limits got little airtime in the mainstream reports we could access. A pro-gun account, relaying live posts from the Second Amendment Foundation, says Gorsuch asked Sauer about magazine bans and Sauer said they would likely implicate common use, and that Kavanaugh noted Connecticut still allows fixed-magazine ARs.{S(3)} Treat that as secondhand until we review the transcript. The author&rsquo;s read is that a ruling could leave room for magazine-capacity limits.{S(3)}</p>

<h3>Mootness</h3>
<p>The Court&rsquo;s docket shows how this unfolded. Cutberto Viramontes asked to leave the case on October 29, and Cook County filed a suggestion of mootness on November 5. On November 23 the Court dismissed the case only as to Viramontes, and on November 24 it deferred Cook County&rsquo;s request to dismiss the case as moot until oral argument.{S(14)} None of the argument coverage we could read described how that came up. If the Court rules on mootness, it could affect the Cook County case without touching Connecticut&rsquo;s.</p>

<h2>Justice by Justice</h2>
<p>This is analysis of reported questions, not a prediction. Questions probe both sides, reporters&rsquo; accounts differ, and Thomas and Jackson did not appear in AP&rsquo;s account.{S(1)} Tap a justice to open.</p>
{justice_cards()}
<p>Where the reporters land: AP&rsquo;s read was that the three liberal justices seemed likely to uphold the bans and four conservatives seemed inclined to find them unconstitutional, with Barrett and Roberts key.{S(1)} Yahoo&rsquo;s analysis said two of the six conservatives would have to join the liberals to uphold the laws.{S(2)} Argument reads have been wrong before.</p>

<h2>What Each Side Needs</h2>
<details {CARD}><summary {SUM}>Challengers and the Justice Department</summary><ul>
<li>Five votes for a rule that a widely owned rifle is a protected arm, or a history-based rule that reaches the same place.</li>
<li>An answer to the Bowie-knife and other 19th-century analogues Barrett raised.</li>
<li>A way to keep the &ldquo;dangerous and unusual&rdquo; limit narrow, since several justices asked what limits survive.</li></ul></details>
<details {CARD}><summary {SUM}>Connecticut, Cook County and the other defenders</summary><ul>
<li>Two conservative votes to join the three liberals.</li>
<li>A principled line between AR-15s and the handguns <em>Heller</em> protects. A pro-gun account says Prelogar conceded semiautomatic action alone does not make an arm an outlier.{S(3)}</li>
<li>Historical analogues that survive Thomas&rsquo;s and Alito&rsquo;s questions.</li></ul></details>

<h2>What Happens Next</h2>
<ul>
<li><strong>Now to spring 2027:</strong> the justices vote in conference and draft opinions. Nothing is public. Existing laws stay in force unless a court has blocked them.</li>
<li><strong>Late June to early July 2027:</strong> the expected decision window for big cases, per AP.{S(1)} Yahoo only says the decision must come before the term ends.{S(2)}</li>
<li><strong>After the ruling:</strong> lower courts apply it. Expect motions in states with similar laws and new bills in states that have none.</li>
</ul>
<p>The realistic outcomes are four. (1) <strong>Strike down:</strong> AR-15-style rifles are protected arms and the bans fall. (2) <strong>Uphold:</strong> the Court treats these rifles as outside protection or defers to legislatures. (3) <strong>Narrow:</strong> the Court refines the common-use or history test and sends the cases back. (4) <strong>Threshold:</strong> a mootness ruling resolves part of the Cook County case. The map below walks through the first three, state by state.</p>

<h2>State Map: Where AR-15-Style Rifle Laws Stand</h2>
<p>Tap a state to see its current law and what a ruling could change. These are scenarios, not predictions or legal advice. Several statuses could not be fully verified and are flagged on each state.</p>
{MAP}

<h2>What to Watch Now If You Own One</h2>
<ul>
<li>Follow your state&rsquo;s current law, not the argument. A hearing changes nothing legally.</li>
<li>In Virginia, state courts have blocked enforcement at least in part, and the picture has been moving. Check current court status before you buy or sell.</li>
<li>Colorado&rsquo;s permit requirement and Rhode Island&rsquo;s sales ban are already in effect. See their map entries.</li>
<li>Watch for the Court&rsquo;s opinion days in spring 2027 and for new state bills after a ruling.</li>
<li>Talk to a lawyer licensed in your state about anything involving transport, transfers or grandfathered rifles.</li>
</ul>
<p>Our earlier <a href="/blog/supreme-court-ar-15-ban-cases-december-2-whats-at-stake-2026">preview of the cases</a> has the background on how they reached the Court.</p>

<h2>Sources</h2>
<p style="font-size:13px;opacity:.8">Advocacy sources are labeled. Direct quotes are limited and attributed.</p>
{sources()}
<p style="font-size:13px;opacity:.75">DownRange Co. Intel Desk. News and analysis, not legal advice.</p>
""".strip()

def main():
    if not TOKEN:
        print(json.dumps({"ok": False, "error": "no token"})); return
    words = len(re.sub("<[^>]+>", " ", BODY.replace(MAP, " ")).split())
    doc = {
        "_id": "blog-" + SLUG, "_type": "blogPost",
        "title": TITLE, "slug": {"_type": "slug", "current": SLUG},
        "author": "DownRange Co. Intel Desk", "authorRole": "Editorial Team, DownRange Co.",
        "authorImg": "/img/logo.png", "category": "LAW",
        "excerpt": "The Supreme Court heard the AR-15 ban cases on December 2. Argument is not a ruling, and a decision is expected by early July 2027. Here is what the justices asked, how reporters read the Court, and what could change in your state.",
        "body": BODY, "imageUrl": HERO, "readTime": max(1, -(-words // 200)),
        "status": "published", "published": True, "featured": True,
        "publishedAt": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
        "tags": ["Supreme Court", "AR-15", "Assault Weapons Ban", "Second Amendment", "Oral Argument", "Viramontes", "Grant v. Higgins"],
        "editorLocked": True, "qualityReviewed": True,
    }
    rq = urllib.request.Request(MUTATE, data=json.dumps({"mutations": [{"createOrReplace": doc}]}).encode(), method="POST")
    rq.add_header("Content-Type", "application/json"); rq.add_header("Authorization", f"Bearer {TOKEN}")
    res = json.loads(urllib.request.urlopen(rq, timeout=30).read())
    out = {"ok": True, "slug": SLUG, "blog_url": f"https://www.downrangeco.com/blog/{SLUG}", "imageUrl": HERO, "words": words, "mutate": res}
    json.dump(out, open("scotus_recap_result.json", "w"), indent=2); print(json.dumps(out, indent=2))

if __name__ == "__main__":
    if os.environ.get("DRY_RUN"):
        open("/tmp/recap_body.html", "w").write(BODY); print("body bytes", len(BODY)); raise SystemExit(0)
    main()

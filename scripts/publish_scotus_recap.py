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
  f"Asked Patterson what happens if these rifles had been banned in 1990, before they were in common use, and whether &ldquo;common&rdquo; means the number of users or a share of the people. Asked Sauer for the closest historical analogue to one shooter causing mass casualties; Sauer pointed to the Boston Massacre and to Colfax and other Reconstruction-era massacres, and said the response was to arm victims, not disarm people (pp. 73-75). Asked Prelogar what &ldquo;common use&rdquo; means, breadth across the population or typical lawful use; she said the case law is ambiguous (pp. 141-143).{S(15)} A pro-gun commentator called his leanings hard to read.{S(3)}"),
 ("thomas","Justice Clarence Thomas",
  f"Asked Sauer whether common use is decided at step one or step two and what the government must show (pp. 61-64). Pressed Prelogar for a single 18th- or 19th-century state ban on keeping a firearm in the home; she cited affray laws, slungshot limits and sale bans on small handguns, and he said those did not fit (pp. 108-110). Later asked why she had not relied on an 1893 Florida law on repeating rifles, which she could not speak to (p. 144).{S(15)} Yahoo&rsquo;s analysis said he and Alito gave the strongest signs of leaning toward the challengers.{S(2)}"),
 ("alito","Justice Samuel A. Alito, Jr.",
  f"Asked Sauer how historical analogues should be framed, at what level of generality, and how 1791 and 1868 bear on that; Sauer said which date controls is unresolved (p. 76). Spent most of his time with Prelogar on evidence: he asked for her best study on wounding and she relied on record declarations from medical specialists (pp. 119-122), compared AR-15s with 9mm handguns and hunting rifles on penetration, and pressed on magazine capacity and reload speed (pp. 122-127). Also asked whether her argument was the common-use argument in another form (p. 131).{S(15)}"),
 ("sotomayor","Justice Sonia Sotomayor",
  f"Asked Patterson how many people carry or hunt with AR-15s and how many proven self-defense uses exist, asked Sauer whether &ldquo;dangerous and unusual&rdquo; is a two-part or either-or test and whether an M-16 qualifies (pp. 78-81), and asked Prelogar about civilian-owned machine guns (pp. 144-145). Said the common-use question is a difficult one (p. 144).{S(15)} AP reported she said most Americans have not chosen these arms.{S(1)}"),
 ("kagan","Justice Elena Kagan",
  f"Pressed Patterson over several pages on whether common use reduces to popularity, noting machine guns were regulable on day one by his own admission (pp. 35-38). Asked Sauer whether any principle other than popularity can make a weapon too dangerous to protect (pp. 67-69). With Prelogar, asked what share of school shootings involve these rifles and whether Connecticut could regulate heavily short of a total ban; Prelogar said that would revive a &ldquo;historical twin&rdquo; requirement (pp. 129-130, 145-148).{S(15)}"),
 ("gorsuch","Justice Neil M. Gorsuch",
  f"Told Patterson that counting owners is a difficult test and asked whether a new feature alone can make a gun regulable (pp. 39-41). Asked Sauer which lesser rules would survive; Sauer said felon and mental-illness bans, schools, and probably red-flag laws, that bump stocks are likely prohibitable, and that magazine size is a separate issue (pp. 82-83). Asked Prelogar whether the same argument could have been made against the Colt revolver or early semiautomatic handguns, remarking, &ldquo;Boy, people sure thought the Colt revolver was a revolution&rdquo; (p. 135).{S(15)}"),
 ("kavanaugh","Justice Brett M. Kavanaugh",
  f"Asked Patterson about the AR-15&rsquo;s usefulness for self-defense and about handgun versus rifle crime numbers, and confirmed with him that magazines are not before the Court (pp. 42-45). Asked Sauer why semiautomatic rifles are more like handguns than machine guns (pp. 71-73, 88-91) and about school security (pp. 92-93). Pressed Prelogar on how her &ldquo;unusually dangerous&rdquo; test fits <em>Heller</em>, where handguns were protected despite arguments about their danger (pp. 138-139, 148-154).{S(15)} Yahoo also reported him questioning how effective bans are at reducing gun violence.{S(2)}"),
 ("barrett","Justice Amy Coney Barrett",
  f"The most active questioner on where the line falls. Asked Patterson which responses to mass shootings remain constitutional (red-flag laws, schools) and about Bowie-knife analogues (pp. 48-52). Asked Sauer whether a state could heavily regulate these rifles short of a ban; he would not concede that, citing the <em>Wolford</em> approach (pp. 100-101). Asked Prelogar why not a narrower, targeted rule, such as barring AR-15s from the home, and how to tell AR-15s from the semiautomatic handguns <em>Heller</em> protects; Prelogar said semiautomatic action alone is not an outlier feature (pp. 113-118). Said the magazine-size question is not before the Court (p. 115).{S(15)}"),
 ("jackson","Justice Ketanji Brown Jackson",
  f"Pressed Patterson on whether popularity can be a constitutional test, noting that popular weapons such as Bowie knives and slungshots were still banned (pp. 55-59). Told Sauer she was surprised the federal government appeared as amicus and asked about the threat to police from rifles that can penetrate body armor; Sauer disputed the premise, saying handguns cause most officer deaths (pp. 101-105). Asked Prelogar whether &ldquo;unusual&rdquo; can mean design differences and whether the AR-15 sits closer to a handgun or a machine gun (pp. 132, 155-159).{S(15)}"),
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
 ("Supreme Court of the United States, official argument transcript, No. 25-238 (argued Dec. 2, 2026; subject to final review)","https://www.supremecourt.gov/oral_arguments/argument_transcripts/2026/25-238_a86c.pdf","Khaya v. Cook County, Illinois, argument transcript"),
]
def sources():
    return '<ol style="font-size:13px;opacity:.85">' + "".join(f'<li id="rs{i+1}">{who}: <a href="{u}" rel="noopener nofollow">{t}</a></li>' for i,(who,u,t) in enumerate(SRC)) + "</ol>"

CAP = ""
if GROUP.get("url"):
    CAP = '<p style="font-size:12px;opacity:.7;margin:0 0 14px">Photo: official group portrait of the nine justices, ' + E(GROUP.get("credit") or "Collection of the Supreme Court of the United States") + ', via Wikimedia Commons.</p>'

MAP = build_map()

BODY = f"""
{CAP}<p><strong>Oral argument is not the ruling.</strong> The Supreme Court heard the AR-15 ban cases on December 2 and decided nothing. A decision normally comes at the end of the term, around late June or early July 2027.{S(1)} Every ban discussed here stays in effect unless a court has already blocked it. Virginia is the main example, covered in the map below.</p>
<p style="font-size:13px;opacity:.8"><em>Editor&rsquo;s note: updated December 2 after we reviewed the Court&rsquo;s official transcript. Page numbers below (&ldquo;p.&rdquo;) are transcript pages. The Court calls the case <em>Khaya v. Cook County</em>, No. 25-238, consolidated with <em>Grant v. Higgins</em>, No. 25-566.</em></p>

<h2>The 60-Second Version</h2>
<ul>
<li><strong>What was argued:</strong> <em>Viramontes v. Cook County</em> (Illinois; the docket now captions it <em>Khaya v. Cook County</em> after a plaintiff dropped out){S(14)} and <em>Grant v. Higgins</em> (Connecticut). Both challenge bans on AR-15-style semiautomatic rifles.</li>
<li><strong>Who argued:</strong> Peter Patterson for the challengers, Elizabeth Prelogar for the governments defending the bans, and Solicitor General D. John Sauer for the Trump administration, which urged the Court to strike the bans down.{S(1,2)}</li>
<li><strong>The fight:</strong> is an AR-15 a protected arm in common use, like a handgun, or a rifle the government can ban like a machine gun? Several justices pressed both sides on what &ldquo;common use&rdquo; even measures, and Justice Barrett questioned both sides on where the line would fall.</li>
<li><strong>The read:</strong> AP described a Court that &ldquo;seems split,&rdquo; with Barrett and Roberts key to the result.{S(1)} A pro-gun outlet sees a majority leaning toward striking outright bans but possibly leaving room for other limits.{S(3)} That is commentary, not a count.</li>
<li><strong>What now:</strong> no ruling for months. Find your state in the map below.</li>
</ul>

<h2>What Happened in the Courtroom</h2>
<p>The Court heard the two cases together. It had set aside one hour, and the transcript records the case as submitted at 12:22 p.m.{S(15)} Patterson went first for the gun owners. He said AR-15s are owned by millions of Americans and are legal in most states.{S(1)} Sauer, the Solicitor General, argued next as a friend of the court supporting the challengers, and Prelogar, who served as Solicitor General under President Biden, argued last for the governments defending the bans, with Patterson returning for rebuttal.{S(15)} Prelogar argued the rifle is technically different from a handgun: sustained fire, limited recoil, extended-magazine design and accuracy at range.{S(1)} She told the justices AR-15s are about 4 to 5 percent of firearms but are involved in about 24 percent of mass shootings, a figure that is her side&rsquo;s claim.{S(15)}</p>
<p>Sauer argued there is no historical tradition of banning arms in common use and that the people, not state governments, decide what is too dangerous. Asked what would survive, he said felon and mental-illness bans, schools as sensitive places and probably red-flag laws, and that bump stocks are likely prohibitable, though he had not done the historical analysis. He would not agree that states could heavily regulate these rifles short of a ban.{S(15)} The Court&rsquo;s docket shows the United States took part as a friend of the court: it filed an amicus brief on September 4, and the Court granted its motion to take part in oral argument and divide the time on November 9.{S(14)}</p>

<h3>The &ldquo;common use&rdquo; fight</h3>
<p>The challengers lean on the idea that arms in common use for lawful purposes are protected. Patterson told the justices numbers are relevant but not required, and put owners at roughly 24 to 26 million; challengers also cited roughly 40 million AR-type rifles from a 2026 survey. Both are advocates&rsquo; figures, not the Court&rsquo;s.{S(1,15)} Justice Sotomayor questioned those figures and AP reported she put owners at 20 to 30 million, out of about 90 million gun owners.{S(1)}</p>
<p>The defenders&rsquo; counter is that popularity cannot be the whole test. Prelogar said the test looks at technical capabilities and that there is no minimum misuse threshold, and when Roberts asked what &ldquo;common use&rdquo; means she said the case law is ambiguous.{S(15)} Justice Gorsuch told Patterson that counting up numbers is &ldquo;a difficult test,&rdquo;{S(1)} and Justice Jackson pushed Patterson on why popularity should matter at all.{S(15)} Kagan, Sotomayor and Barrett all tested the same point from different angles. The test took fire from both sides.</p>

<h3>1791 versus 1868</h3>
<p>Justice Alito asked Sauer how to frame historical analogues, at what level of generality, and how 1791 and 1868 bear on that. Sauer said which date controls is unresolved.{S(15)} Justice Barrett told Patterson not to rely only on 1791 and asked him to address Bowie-knife evidence; Patterson said those weapons were viewed negatively but not categorically banned, with only a couple of outlier sales bans.{S(15)} Both Patterson and Sauer also argued from Fourteenth Amendment-era history, including Colfax and other Reconstruction-era violence, and Patterson closed with an 1893 Florida law he described as aimed at disarming Black residents.{S(15)} The Court did not settle which date controls.</p>

<h3>Magazines</h3>
<p>The justices treated magazine limits as a separate question. Kavanaugh confirmed with Patterson that magazines are not before the Court, and Barrett said the same about magazine size when questioning Prelogar.{S(15)} Gorsuch asked Sauer about the size of magazines; Sauer said it is a different issue not challenged here, that large magazines are likely in common use, and that he did not know the size line.{S(15)} Alito pressed Prelogar on magazine capacity and reload speed.{S(15)} A pro-gun commentator reads the argument as leaving room for magazine-capacity limits.{S(3)} That is commentary, not a ruling.</p>

<h3>Mootness</h3>
<p>The Court&rsquo;s docket shows how this unfolded. Cutberto Viramontes asked to leave the case on October 29, and Cook County filed a suggestion of mootness on November 5. On November 23 the Court dismissed the case only as to Viramontes, and on November 24 it deferred Cook County&rsquo;s request to dismiss the case as moot until oral argument.{S(14)} We found no mootness discussion in the argument transcript, so the question remains for the Court to decide with the merits. If the Court rules on mootness, it could affect the Cook County case without touching Connecticut&rsquo;s.</p>

<h2>Justice by Justice</h2>
<p>This is analysis of the questions asked, taken from the official transcript, not a prediction. Justices test both sides, and a hard question is not a vote. Every justice asked substantive questions. Tap a justice to open.</p>
{justice_cards()}
<p>Where the reporters land: AP&rsquo;s read was that the three liberal justices seemed likely to uphold the bans and four conservatives seemed inclined to find them unconstitutional, with Barrett and Roberts key.{S(1)} Yahoo&rsquo;s analysis said two of the six conservatives would have to join the liberals to uphold the laws.{S(2)} Argument reads have been wrong before.</p>

<h2>What Each Side Needs</h2>
<details {CARD}><summary {SUM}>Challengers and the Justice Department</summary><ul>
<li>Five votes for a rule that a widely owned rifle is a protected arm, or a history-based rule that reaches the same place.</li>
<li>An answer to Barrett&rsquo;s line-drawing questions. She asked what states could still do, and Sauer would not concede that heavy regulation short of a ban is allowed.{S(15)}</li>
<li>A way through the Bowie-knife and slungshot analogues Barrett and Jackson raised, and the &ldquo;day one&rdquo; machine-gun problem Kagan pressed.{S(15)}</li></ul></details>
<details {CARD}><summary {SUM}>Connecticut, Cook County and the other defenders</summary><ul>
<li>Two conservative votes to join the three liberals.</li>
<li>A principled line between AR-15s and the handguns <em>Heller</em> protects. Gorsuch and Barrett both pressed on this, and Prelogar said semiautomatic action alone is not an outlier feature.{S(15)}</li>
<li>Better answers on evidence and history. Alito asked for her best study on wounding, and she relied on record declarations and had no study at the podium. Thomas was not persuaded by her home-possession analogues.{S(15)}</li></ul></details>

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

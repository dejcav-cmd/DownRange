// instrumentation.ts — runs once on Vercel server startup
// Seeds missing blog article bodies into Sanity
export async function register() {
  // Only run in production on the server
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.NODE_ENV !== 'production') return

  // ── Anthropic usage meter ───────────────────────────────────────────────────
  // Every call to api.anthropic.com is counted per day, route and model in one Sanity doc
  // (aiUsage-YYYY-MM-DD) so spend can be ranked by job. Best-effort: never blocks or breaks a request.
  try {
    const g: any = globalThis
    if (!g.__aiUsagePatched && process.env.SANITY_API_TOKEN) {
      g.__aiUsagePatched = true
      const origFetch: typeof fetch = g.fetch.bind(g)
      const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg'
      const record = async (route: string, model: string, inTok: number, outTok: number, cacheRead: number, cacheWrite: number) => {
        const day = new Date().toISOString().slice(0, 10)
        const key = (route + '__' + model).replace(/[^a-zA-Z0-9]/g, '_').slice(0, 90)
        const id = 'aiUsage-' + day
        const base = 'usage.' + key
        await origFetch(`https://${projectId}.api.sanity.io/v2024-01-01/data/mutate/production`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.SANITY_API_TOKEN },
          body: JSON.stringify({ mutations: [
            { createIfNotExists: { _id: id, _type: 'aiUsage', day, usage: {} } },
            { patch: { id, setIfMissing: { [base]: { route, model, calls: 0, inTok: 0, outTok: 0, cacheRead: 0, cacheWrite: 0 } } } },
            { patch: { id, inc: { [base + '.calls']: 1, [base + '.inTok']: inTok, [base + '.outTok']: outTok, [base + '.cacheRead']: cacheRead, [base + '.cacheWrite']: cacheWrite } } },
          ] }),
        }).catch(() => {})
      }
      g.fetch = async (input: any, init?: any) => {
        const res = await origFetch(input, init)
        try {
          const url = typeof input === 'string' ? input : (input?.url || String(input))
          if (url.startsWith('https://api.anthropic.com/v1/messages')) {
            const m = /app[\\/](api[\\/][^\n]*?)[\\/]route/.exec(new Error().stack || '') || /lib[\\/]([A-Za-z]+)\./.exec(new Error().stack || '')
            const route = (m ? m[1] : 'unknown').replace(/\\/g, '/')
            res.clone().json().then((d: any) => {
              const u = d?.usage
              if (u) record(route, String(d.model || 'unknown'), u.input_tokens || 0, u.output_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0)
            }).catch(() => {})
          }
        } catch { /* metering must never affect the call */ }
        return res
      }
    }
  } catch { /* ignore */ }

  try {
    const { createClient } = await import('@sanity/client')
    const sanity = createClient({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'vbnsqnkg',
      dataset:   'production',
      apiVersion:'2024-01-01',
      token:     process.env.SANITY_API_TOKEN,
      useCdn:    false,
    })

    const SEED = [
      { slug: 'atf-pistol-brace-rule-two-years', body: "<h2>The ATF Pistol Brace Rule Two Years Later: Where Things Actually Stand</h2>\n\n<p>Two years ago the ATF dropped the pistol brace rule and the firearms community lost its mind \u2014 some people registered, some didn't, and a whole lot of people got confused about what was actually legal. So let's talk about where things stand now and what it means for anyone who owns a braced pistol.</p>\n\n<h2>What the Rule Actually Did</h2>\n\n<p>The January 2023 rule classified pistols equipped with stabilizing braces as short-barreled rifles under the NFA if the overall length or barrel length met SBR thresholds. ATF gave owners four options: register the firearm as an SBR (tax-free during the amnesty window), remove the brace, convert it to a rifle, or turn it in.</p>\n\n<p>The practical effect: millions of AR pistols, MPX pistols, B&amp;T APC9Ks, and similar firearms that had been legal for years were suddenly in a gray zone. Owners who ignored the rule were technically in possession of unregistered SBRs.</p>\n\n<p>Then the courts got involved. Preliminary injunctions in multiple circuits protected members of certain organizations and plaintiffs from enforcement. The rule became one of the most legally contested ATF actions in decades.</p>\n\n<h2>The Court Battles That Followed</h2>\n\n<p>The Fifth Circuit struck down the rule in <strong>Mock v. Garland</strong>, finding the ATF exceeded its statutory authority. The Supreme Court's <em>Loper Bright</em> decision in 2024 changed the landscape further by removing Chevron deference \u2014 courts no longer defer to agency interpretations of ambiguous statutes. Federal enforcement has been functionally paralyzed by multiple circuit splits and a political environment with zero appetite for pushing enforcement.</p>\n\n<h2>What This Means for Gun Owners Right Now</h2>\n\n<p>If you own a braced pistol, here is the honest read: registered SBRs from the amnesty window are fully compliant. Fifth Circuit states (TX, LA, MS) have the strongest legal protection. Everywhere else, the rule is technically on the books but enforcement is negligible. The market never stopped \u2014 Palmetto State Armory, SB Tactical, and Gear Head Works kept selling throughout. New braced pistol purchases continue to move normally at most dealers.</p>\n\n<ul>\n<li><strong>Fifth Circuit residents:</strong> Mock v. Garland gives you solid protection.</li>\n<li><strong>If you registered:</strong> You're fully compliant regardless of circuit.</li>\n<li><strong>Unregistered in other circuits:</strong> Enforcement risk is minimal but not zero.</li>\n<li><strong>New purchases:</strong> Understand your state's SBR laws regardless of bracing status.</li>\n</ul>\n\n<h2>The Bigger Picture Under Bruen</h2>\n\n<p>The <em>Bruen</em> text-and-history standard creates additional headwinds for ATF rules that impose NFA-style restrictions on previously lawful items. Multiple district courts have already noted that brace regulations may not survive Bruen scrutiny. Combined with <em>Loper Bright</em> removing agency deference, the regulatory path for reviving aggressive brace enforcement looks increasingly narrow.</p>\n\n<h2>DownRange Bottom Line</h2>\n\n<p>The ATF pistol brace rule is in effective legal limbo and has been for two years. Enforcement is minimal, courts keep blocking it, and the post-Loper Bright landscape makes this kind of agency overreach harder to sustain. If you registered during the amnesty window, great. If you're buying new: know your state's SBR laws, stay current on the litigation, and understand that this legal battle is ongoing. The rule is not dead, but it's functionally toothless right now \u2014 and the trend is moving in gun owners' favor.</p>", published: true },
      { slug: 'home-defense-basics',             body: "<h2>Home Defense Basics: The Setup That Actually Works</h2>\n\n<p>Most home defense advice is written by people who've never had to think through what happens at 2 AM when your heart rate spikes and someone is in your house. The gun is the easy part. The plan, the communication, the lighting \u2014 that's what determines the outcome.</p>\n\n<h2>Choosing the Right Home Defense Firearm</h2>\n\n<p>The right gun for home defense is not your EDC pistol. It's a <strong>12 gauge pump shotgun</strong> or a <strong>9mm pistol-caliber carbine</strong>. Here's why:</p>\n\n<ul>\n<li><strong>Mossberg 590 or Remington 870:</strong> Reliable, mechanically simple under stress, devastating with 00 buckshot. The Mossberg tang safety is better than Remington's trigger guard placement for stressed manipulation.</li>\n<li><strong>Ruger PC Carbine or CZ Scorpion EVO:</strong> Lower recoil than a rifle, 30-round capacity, easy to mount a light, and takes Glock mags if you're in that ecosystem.</li>\n<li><strong>Pistol option:</strong> If you use a handgun, run a dedicated weapon light permanently attached \u2014 Streamlight TLR-1 or SureFire X300. Your off-hand needs to be free for doors, phones, and kids.</li>\n</ul>\n\n<p>A weapon-mounted light is not optional. You cannot shoot what you cannot identify. Period.</p>\n\n<h2>The Plan Comes First</h2>\n\n<p>Every person in your house needs to know what to do when something goes wrong. Write it down. Practice it. Make sure kids understand it.</p>\n\n<p>In most residential scenarios, the correct move is to fortify in your bedroom, call 911, and wait. You are not legally obligated to clear your house \u2014 and your exposure increases dramatically when you leave a defensible position and move toward an unknown threat. Get a solid-core bedroom door with a real deadbolt. Stage your firearm accessibly. Know where your family members are before you touch the gun.</p>\n\n<p>Set up verbal communication signals. Something like \"gun out, get behind me\" eliminates the possibility of shooting a family member who came around the wrong corner at the wrong time.</p>\n\n<h2>Ammunition Selection for Home Defense</h2>\n\n<p>For shotgun: <strong>Federal FliteControl 00 Buck</strong> or Hornady Critical Defense 00 Buck. Federal FliteControl keeps patterns tight at hallway distances \u2014 relevant for 10-15 yard shots inside a house. For 9mm: <strong>Federal HST 147gr</strong> or Speer Gold Dot. Both have extensive penetration data showing consistent expansion and adequate depth.</p>\n\n<p>People worry too much about over-penetration. Any load that will stop a human being will penetrate drywall. Birdshot doesn't penetrate clothing adequately at typical indoor distances \u2014 it is not a home defense load regardless of what social media says.</p>\n\n<h2>Staging and Storage</h2>\n\n<p>The bedside gun needs to be accessible to you and inaccessible to children. A <strong>GunVault MiniVault</strong> or Hornady RAPiD Safe with biometric or RFID access is the right answer if you have kids in the house. Not a locked safe you can't open quickly. Not a gun with a trigger lock that requires a key. Something you can access in under three seconds in the dark while your hands are shaking.</p>\n\n<h2>DownRange Bottom Line</h2>\n\n<p>Get a weapon light if you don't have one. Run HST or Gold Dot in whatever caliber you're running. Store your home defense gun accessibly but secured from kids. Build a plan your household has actually talked through. The gun is the last tool in the chain \u2014 the plan, the communication, the awareness, the locked doors come first. Do the work that actually makes you safer rather than just buying more gear.</p>", published: true },
      { slug: 'owb-to-aiwb-carry-switch',        body: "<h2>Making the Switch from OWB to AIWB: What Nobody Tells You</h2>\n\n<p>I carried OWB for four years before switching to AIWB. I thought it would be a quick adjustment \u2014 same gun, different holster. It wasn't. It took three months before appendix carry felt natural and another two before my draw was actually faster than it had been at 4 o'clock. Here's what I wish someone had told me upfront.</p>\n\n<h2>Why People Make the Switch</h2>\n\n<p>The primary driver is concealment. OWB at 3-4 o'clock with a full-size pistol requires a cover garment long enough to cover the entire holster. In warm weather, or in business-professional environments, that's a real limitation. AIWB at the appendix position puts the gun in front of your hip where your body's natural taper makes it easier to conceal under a tucked shirt or shorter garment.</p>\n\n<p>The secondary reason is draw speed. A properly set up AIWB holster with the right ride height puts the gun in a position where the draw arc is shorter. Competition shooters figured this out a decade ago. Most people running appendix at matches are doing it because it's faster, not because of aesthetics.</p>\n\n<h2>The Gear That Actually Works</h2>\n\n<p>Not all AIWB holsters are equal. I've run a <strong>Tenicor Certum3</strong>, a <strong>PHLster Floodlight</strong> (with TLR-7A on a Glock 19), and a <strong>JM Custom Kydex</strong> setup. Where I landed: PHLster Floodlight for light-bearing, Tenicor for non-light.</p>\n\n<ul>\n<li><strong>PHLster Enigma:</strong> If you're carrying without a belt \u2014 gym clothes, athletic wear \u2014 the Enigma chassis changes what's possible. I've run it under jogger shorts with a Shield Plus and it completely disappears.</li>\n<li><strong>Tenicor Certum3:</strong> Best zero-drama option for Glock 19/17. Adjustable ride height, excellent retention, smooth re-holster.</li>\n<li><strong>JMCK holsters:</strong> Competitive quality at a lower price point. Good starting point if you're new to AIWB and not sure you're committed yet.</li>\n</ul>\n\n<p>The <strong>holster claw</strong> is non-negotiable. It levers the grip inward when your belt pulls the bottom of the holster away from your body. Without a claw, you're printing. With a claw, the gun disappears.</p>\n\n<h2>The Draw Stroke Is Different \u2014 Practice It</h2>\n\n<p>OWB is a lateral movement: hand sweeps back to the hip, establishes grip, draws forward. AIWB is different. The hand comes down to the front of the hip, you establish grip with the muzzle still angled downward, then clear the holster with a push-forward motion before rotating up to target.</p>\n\n<p>The safety concern \u2014 pointing the gun at yourself during the draw \u2014 is real but manageable. The standard is simple: trigger finger stays outside the guard until the muzzle is on target. Use a holster with a solid trigger guard covering (no fabric or soft material). Run dry fire drills until the trigger finger position is automatic. I'd estimate 500 dry reps before you start carrying live in the new position.</p>\n\n<h2>What Actually Changes Day to Day</h2>\n\n<p>Sitting in a car with a Glock 19 at true 12 o'clock is uncomfortable for most body types until you dial in your position. Most AIWB carriers end up between 12 and 1:30 depending on build. A quality 1.5-inch belt makes a significant difference in comfort and stability \u2014 the Kore Essentials or a Vedder ProDraw are both worth what they cost.</p>\n\n<p>Pants fit matters more than it did OWB. You may need to go up a waist size or choose pants cut with slightly more room in the front. High-rise cuts work better. Athletic cuts that are tight in the hips fight you every step of the day.</p>\n\n<h2>DownRange Bottom Line</h2>\n\n<p>AIWB is worth the transition for concealment and draw speed, but give yourself a realistic timeline: three months to comfortable, five to six before your draw exceeds your old OWB performance. Get a holster with a claw. Run a compact or mid-size gun \u2014 Glock 19, Shield Plus, Hellcat. Get a quality belt. Do your dry fire reps before you go live. The switch pays off, but it's a skill acquisition, not a gear swap.</p>", published: true },
    ]

    for (const art of SEED) {
      try {
        const post = await sanity.fetch(
          '*[_type=="blogPost" && slug.current==$s][0]{_id,"bodyLen":length(body)}',
          { s: art.slug }
        )
        if (!post?._id) { console.log('[instrumentation] Post not found:', art.slug); continue }
        if ((post.bodyLen || 0) > 500) { console.log('[instrumentation] Already has body:', art.slug); continue }
        await sanity.patch(post._id).set({ body: art.body, published: art.published }).commit()
        console.log('[instrumentation] Seeded body for:', art.slug, art.body.length, 'chars')
      } catch(e) {
        console.error('[instrumentation] Failed:', art.slug, (e as Error).message)
      }
    }
  } catch(e) {
    console.error('[instrumentation] Startup seed failed:', (e as Error).message)
  }
}

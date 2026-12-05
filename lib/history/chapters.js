// Registry for the 2A History series. One chapter ships every 3 days at 12:30 PM Eastern (17:30 UTC in winter).
// Chapter 1 is the interactive long read published 2026-12-04 and lives at its own route.
const T = '17:30:00Z'
const rel = (d) => `${d}T${T}`

export const SERIES_TITLE = '2A History'
export const SERIES_SLUG = '2a-history'
export const BASE = 'https://www.downrangeco.com'

export const PARTS = [
  { id: 'I',   name: 'The Founding',          range: '1689–1791', blurb: 'Where the right came from and why the founders put it in writing.' },
  { id: 'II',  name: 'War, Reconstruction and Regulation', range: '1791–1994', blurb: 'How the right was tested, narrowed and fought over.' },
  { id: 'III', name: 'The Courts Decide',     range: '2008–2024', blurb: 'The modern cases that turned history into the test.' },
  { id: 'IV',  name: 'Today',                 range: 'Now',       blurb: 'Where things stand, what is being proposed, and what you can do.' },
]

export const CHAPTERS = [
  { n: 1,  part: 'I',   slug: 'the-right-behind-every-right', href: '/second-amendment/the-right-behind-every-right', releaseAt: '2026-12-04T17:00:00Z', era: 1791, label: 'The Founding', title: 'The Right Behind Every Right', dek: 'What the Second Amendment means to America and its founders, with the original 1789 text and Madison\'s drafts.', hero: 'hero', readMin: 14, tag: '#FoundingFathers' },
  { n: 2,  part: 'I',   slug: 'english-roots-of-the-right-to-arms', releaseAt: rel('2026-12-05'), era: 1689, label: 'English roots', title: 'Before 1791: The English Roots of the Right to Arms', dek: 'A king disarmed his Protestant subjects, was driven out, and Parliament wrote a right into law. The founders inherited both the right and the fear.', hero: 'c02', readMin: 9, tag: '#BillOfRights1689' },
  { n: 3,  part: 'I',   slug: 'lexington-and-concord-why-arms-came-first', releaseAt: rel('2026-12-08'), era: 1775, label: 'Lexington and Concord', title: 'April 19, 1775: Why the Founders Put Arms First', dek: 'The war began over gunpowder and cannon. It explains why the generation that wrote the Bill of Rights treated arms as the first line of defense.', hero: 'c03', readMin: 9, tag: '#Lexington' },
  { n: 4,  part: 'I',   slug: 'state-declarations-and-the-missing-bill-of-rights', releaseAt: rel('2026-12-11'), era: 1776, label: 'State declarations', title: 'The Missing Bill of Rights: Mason, Henry and the Demand for Amendments', dek: 'The Constitution of 1787 had no bill of rights. The states had already written theirs, and the fight over that gap produced the Second Amendment.', hero: 'mason', readMin: 10, tag: '#GeorgeMason' },
  { n: 5,  part: 'I',   slug: 'federalist-papers-armed-people-and-militias', releaseAt: rel('2026-12-14'), era: 1788, label: 'The Federalist', title: 'Federalist 29 and 46: What Hamilton and Madison Said About Arms', dek: 'Two of the most-cited essays on the subject, read in full context, and the Militia Act of 1792.', hero: 'c05', readMin: 10, tag: '#FederalistPapers' },
  { n: 6,  part: 'II',  slug: 'reconstruction-freedmen-and-the-right-to-arms', releaseAt: rel('2026-12-17'), era: 1866, label: 'Reconstruction', title: 'Reconstruction: The Black Codes, the Freedmen and the Right to Arms', dek: 'Southern states disarmed freed people. Congress answered with the Freedmen\'s Bureau Act and the Fourteenth Amendment. The record is central to how courts read the right today.', hero: 'c07', readMin: 10, tag: '#Reconstruction' },
  { n: 7,  part: 'II',  slug: 'the-fourteenth-amendment-and-cruikshank', releaseAt: rel('2026-12-20'), era: 1876, label: 'Cruikshank', title: 'The Colfax Massacre and United States v. Cruikshank', dek: 'How a Louisiana massacre and a Supreme Court ruling in 1876 narrowed the reach of the Bill of Rights for nearly a century.', hero: 'c06', readMin: 10, tag: '#Cruikshank' },
  { n: 8,  part: 'II',  slug: 'nfa-miller-and-the-gun-control-act', releaseAt: rel('2026-12-23'), era: 1934, label: 'NFA to 1968', title: 'The Gangster Era to 1968: The NFA, Miller and the Gun Control Act', dek: 'The first federal gun laws, the one Supreme Court case on the amendment for 69 years, and the law passed after the assassinations of the 1960s.', hero: 'c08', readMin: 11, tag: '#NFA' },
  { n: 9,  part: 'II',  slug: 'fopa-brady-and-the-assault-weapons-ban', releaseAt: rel('2026-12-26'), era: 1986, label: '1986 to 2004', title: '1986 to 2004: FOPA, the Brady Act and the Assault Weapons Ban', dek: 'A rollback, a background-check law and a ten-year ban. Three laws in 18 years and what the record shows about each.', hero: 'c09', readMin: 11, tag: '#BradyAct' },
  { n: 10, part: 'III', slug: 'heller-and-mcdonald-the-individual-right', releaseAt: rel('2026-12-29'), era: 2008, label: 'Heller', title: 'District of Columbia v. Heller and McDonald: The Individual Right Is Recognized', dek: 'In 2008 the Supreme Court said what 217 years of silence had left open. Two years later it applied the right to the states.', hero: 'c10', readMin: 11, tag: '#Heller' },
  { n: 11, part: 'III', slug: 'bruen-and-rahimi-history-as-the-test', releaseAt: rel('2027-01-01'), era: 2022, label: 'Bruen', title: 'Bruen and Rahimi: When History Became the Test', dek: 'The 2022 decision that threw out interest-balancing and the 2024 decision that explained its limits.', hero: 'c11', readMin: 11, tag: '#Bruen' },
  { n: 12, part: 'IV',  slug: 'the-landscape-today-where-2a-stands', releaseAt: rel('2027-01-04'), era: 2026, label: 'The landscape', title: 'The Landscape Today: Where the Second Amendment Stands', dek: 'The law, the courts, the states and the numbers, laid out plainly.', hero: 'c12', readMin: 12, tag: '#2ANews' },
  { n: 13, part: 'IV',  slug: 'what-gun-control-advocates-want', releaseAt: rel('2027-01-07'), era: 2026, label: 'What they want', title: 'What the Gun-Control Movement Says It Wants, in Its Own Words', dek: 'Stated goals, written proposals and the difference between a ban, a buyback and confiscation. Primary sources, not slogans.', hero: 'c13', readMin: 12, tag: '#GunPolicy' },
  { n: 14, part: 'IV',  slug: 'how-it-reaches-your-life', releaseAt: rel('2027-01-10'), era: 2026, label: 'Your life', title: 'How It Reaches Your Life: Permits, Waits, Travel and Cost', dek: 'Where law touches an ordinary gun owner: carrying, buying, moving, storing and paying.', hero: 'c14', readMin: 11, tag: '#GunOwners' },
  { n: 15, part: 'IV',  slug: 'how-to-protect-your-rights', releaseAt: rel('2027-01-13'), era: 2026, label: 'What you can do', title: 'How to Protect Your Rights: A Practical Plan', dek: 'Vote, join, fund, train and teach. An interactive plan built from what actually moves laws and courts.', hero: 'c15', readMin: 10, tag: '#2AAction' },
  { n: 16, part: 'IV',  slug: '2028-blue-wave-court-expansion-and-the-second-amendment', releaseAt: rel('2027-01-16'), era: 2028, label: '2028 and the Court', title: '2028, the Blue Wave and a Bigger Court: What It Could Mean for the Second Amendment', dek: 'Democrats won the House, the Senate and Texas in 2026, and a new campaign pushes a 13-justice Court. What a bigger Court could and could not do to the right.', hero: 'c16', readMin: 12, tag: '#2028' },
  { n: 17, part: 'IV',  slug: 'what-socialism-means-today-and-what-it-means-for-gun-rights', releaseAt: rel('2027-01-19'), era: 2026, label: 'Socialism today', title: 'What Socialism Means Today, and What It Means for Gun Rights', dek: 'Socialism, communism and social democracy are not the same. What the American movement proposes, who governs the countries people name, and what each does with guns.', hero: 'c17', readMin: 13, tag: '#Socialism' },
]

export const GATE_MS = 0 // release timestamps are authoritative
export const hrefOf = (c) => c.href || `/${SERIES_SLUG}/${c.slug}`
export const urlOf = (c) => BASE + hrefOf(c)
export const isReleased = (c, now = Date.now()) => new Date(c.releaseAt).getTime() <= now
export const bySlug = (slug) => CHAPTERS.find((c) => c.slug === slug)

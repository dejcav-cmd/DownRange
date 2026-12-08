// Categories for the licensed image pool. `topic` feeds the vision check; `q` are the stock searches.
export const POOL_CATS = {
  handguns:     { topic: 'a handgun, pistol or revolver', use: 'pistol and revolver stories, carry guns', q: ['pistol handgun', 'semi automatic pistol', 'revolver handgun', 'glock pistol close up', 'compact pistol', '1911 pistol', 'glock slide', 'pistol on table'] },
  rifles:       { topic: 'a rifle', use: 'AR-15, bans, rifle stories', q: ['ar-15 rifle', 'bolt action rifle', 'rifle shooting', 'tactical rifle', 'hunting rifle scope', 'rifle on table', 'ar-15 closeup', 'lever action rifle'] },
  shotguns:     { topic: 'a shotgun or shotgun shells', use: 'shotgun and clay stories', q: ['shotgun', 'shotgun shells', 'clay pigeon shooting'] },
  ammo:         { topic: 'ammunition, bullets or cartridges', use: 'ammo, calibers, prices, reloading', q: ['ammunition bullets', 'rifle cartridges brass', 'pistol ammunition box', 'reloading ammunition', 'bullets closeup', 'ammo boxes shelf', 'brass casings', 'shotgun shells box'] },
  optics:       { topic: 'a rifle scope, red dot or optic', use: 'optics, scopes, sights', q: ['rifle scope', 'red dot sight', 'riflescope lens'] },
  range:        { topic: 'a shooting range or target shooting', use: 'ranges, shooting sports', q: ['shooting range', 'shooting range target', 'range shooter ear protection', 'indoor shooting range lanes', 'outdoor shooting range bench', 'shooter aiming rifle', 'shooting range paper target'] },
  hunting:      { topic: 'hunting with a rifle or shotgun', use: 'hunting seasons and rules', q: ['deer hunting', 'hunter rifle forest', 'duck hunting', 'hunting field dawn', 'hunter blind', 'whitetail deer', 'turkey hunting', 'elk hunting mountains'] },
  carry:        { topic: 'a holster or concealed carry', use: 'concealed carry, permits, reciprocity', q: ['concealed carry holster belt', 'iwb holster pistol', 'leather gun holster', 'man holster handgun waist', 'appendix carry holster', 'pocket pistol', 'concealed carry permit', 'pistol and holster table', 'holster on belt', 'concealed carry holster', 'man wearing holster', 'pistol in waistband', 'leather holster', 'gun belt', 'concealed weapon jacket', 'pistol and wallet everyday carry', 'inside waistband holster', 'handgun holster close up'] },
  safety:       { topic: 'a gun safe, firearm storage or shooting safety gear', use: 'storage laws, safety, safes', q: ['gun safe vault', 'gun cabinet', 'trigger lock firearm', 'earmuffs hearing protection shooting', 'gun safe open', 'firearm safe storage', 'safety glasses shooting', 'child safety lock', 'gun safe', 'biometric safe', 'ear protection shooting range', 'safety glasses', 'locked gun case', 'hard case firearm', 'firearm cleaning kit', 'gun lock', 'pelican case rifle', 'shooting ear muffs'] },
  courts:       { topic: 'a courthouse, gavel, law books or the Supreme Court', use: 'rulings, lawsuits, Supreme Court', q: ['supreme court united states building', 'courthouse', 'judge gavel', 'law library', 'scales of justice', 'courtroom interior', 'lady justice statue', 'federal court building flag'] },
  government:   { topic: 'a capitol, legislature, government building or flag', use: 'Congress, governors, capitols, politics', q: ['us capitol dome', 'state capitol building', 'american flag', 'washington dc monument', 'capitol rotunda', 'congress building', 'city hall building', 'state flag capitol'] },
  constitution: { topic: 'the US Constitution, American flag or founding-era imagery', use: 'Second Amendment, rights, constitutional themes', q: ['us constitution', 'american flag stars stripes', 'bill of rights', 'statue of liberty', 'declaration of independence', 'american eagle', 'founding fathers'] },
  training:     { topic: 'firearms training or target practice', use: 'classes, instructors', q: ['firearms instructor class', 'shooting lesson beginner', 'target practice beginner', 'gun safety course', 'firearms instructor class', 'shooting lesson', 'tactical training', 'shooting stance', 'rifle training course', 'pistol training range', 'shooting class students', 'target practice instructor', 'police firearms training', 'shooting drill'] },
  industry:     { topic: 'a gun store, firearms display or manufacturing', use: 'dealers, manufacturers, FFL, recalls', q: ['gun store shelves', 'firearms dealer counter', 'gun shop rifles wall', 'firearms factory assembly', 'gun factory manufacturing', 'firearms assembly line', 'gunsmith workshop', 'cnc machining metal', 'gun store counter', 'gunsmith bench', 'metal machining factory', 'ammunition factory', 'gun shop shelves', 'warehouse boxes shipping'] },
  history:      { topic: 'antique firearms or early American history', use: '2A history, antiques', q: ['antique musket', 'vintage revolver', 'old west pistol', 'civil war rifle', 'flintlock rifle'] },
  gear:         { topic: 'shooting gear, firearm parts or a cleaning kit', use: 'accessories, parts, suppressor and NFA items', q: ['rifle magazine closeup', 'ar-15 parts', 'gun cleaning', 'range bag gear'] },  legislature:  { topic: 'a legislative chamber, state house or senate floor, or lawmakers at work', use: 'state bills, vetoes, legislative sessions, committee hearings', q: ['state legislature chamber', 'senate chamber', 'house of representatives chamber', 'lawmakers voting'] },
  federal:      { topic: 'a federal agency building, an official seal, or government documents', use: 'ATF, DOJ, FBI, federal rules and agency actions', q: ['federal building', 'department of justice building', 'government seal', 'official documents stamp'] },
  documents:    { topic: 'paperwork, forms, a signature or regulations on a desk', use: 'rules, licensing, permits, paperwork, compliance', q: ['signing documents', 'legal paperwork desk', 'government forms', 'law book gavel desk'] },
  rally:        { topic: 'a rally, crowd, public hearing or speaker at a podium', use: 'advocacy, hearings, protests, organizations', q: ['protest crowd american flags', 'public hearing microphone', 'speaker podium microphone', 'political rally flag'] },
  voting:       { topic: 'voting, ballots or an election', use: 'elections, ballot measures, referendums', q: ['ballot box voting', 'voting booth', 'election vote'] },
  retail:       { topic: 'shopping, sale price tags or a store checkout', use: 'deals, sales, pricing, retail news', q: ['shopping sale tag', 'cash register store', 'online shopping laptop', 'price tag discount'] },
  outdoors:     { topic: 'wilderness, mountains, forest or an outdoor sunrise', use: 'hunting seasons, public land, outdoors, generic filler', q: ['mountain sunrise', 'forest trail', 'prairie field sunset', 'lake mountains'] },
  security:     { topic: 'home security, a door lock or a neighborhood street', use: 'home defense, crime, self-defense laws', q: ['home security door lock', 'front door lock', 'home alarm keypad', 'neighborhood street night'] },
  family:       { topic: 'people at a shooting range or outdoors, such as women, youth or families', use: 'new shooters, women, youth programs, community', q: ['woman shooting range', 'father son hunting', 'family outdoors rifle', 'women shooters'] },
  competition:  { topic: 'competitive shooting or clay target shooting', use: 'competitions, clay sports, Olympic and match shooting', q: ['clay target shooting competition', '3 gun competition', 'trap shooting', 'skeet shooting'] },
  veterans:     { topic: 'military, veterans or patriotic imagery', use: 'veterans, military, patriotic holidays', q: ['veteran american flag', 'soldier silhouette flag', 'memorial flag', 'military honor guard'] },
  enforcement:  { topic: 'police or law enforcement', use: 'crime, policing, sheriffs, enforcement actions', q: ['police officer', 'police car lights', 'police badge', 'sheriff'] },
}

// Which pool categories suit an article, best first. Falls back to everything.
export function categoriesFor({ title = '', category = '', summary = '' } = {}) {
  const t = (title + ' ' + category + ' ' + summary).toLowerCase()
  const out = []
  const add = (c) => { if (!out.includes(c)) out.push(c) }
  const has = (re) => re.test(t)
  if (has(/supreme court|court|ruling|judge|lawsuit|appeal|circuit|justice|v\. /)) add('courts')
  if (has(/congress|senate|house|bill|legislat|governor|state law|veto|act\b|capitol|rule|atf|doj|regulat/)) add('government')
  if (has(/constitution|second amendment|2a\b|bruen|rights/)) add('constitution')
  if (has(/handgun|pistol|glock|revolver|sig |1911|carry|holster/)) { add('handguns'); add('carry') }
  if (has(/rifle|ar-15|ar15|ak-47|ak47|assault|carbine|bolt/)) add('rifles')
  if (has(/shotgun|12 gauge|20 gauge|skeet|trap/)) add('shotguns')
  if (has(/ammo|ammunition|cartridge|caliber|grain|reload|brass/)) add('ammo')
  if (has(/optic|scope|red dot|sight/)) add('optics')
  if (has(/range|training|class|course|instructor/)) { add('range'); add('training') }
  if (has(/hunt|deer|elk|duck|turkey|season|wildlife/)) add('hunting')
  if (has(/safe|storage|safety|lock|child access/)) add('safety')
  if (has(/history|founding|revolution|antique|historic/)) add('history')
  if (has(/store|dealer|ffl|retail|manufactur|industry|recall|sales/)) add('industry')
  if (has(/suppressor|silencer|nfa|barrel|magazine|parts|accessor/)) add('gear')
  if (has(/legislat|lawmaker|state house|state senate|committee|hearing|session/)) add('legislature')
  if (has(/atf|fbi|doj|federal|agency|department|rule|regulation/)) add('federal')
  if (has(/paperwork|form|permit|license|licens|registration|compliance|application/)) add('documents')
  if (has(/rally|protest|advocacy|coalition|nra|gun owners|saf\b|foundation/)) add('rally')
  if (has(/ballot|election|vote|voter|referendum|campaign/)) add('voting')
  if (has(/deal|sale|price|discount|cost|tariff|prices/)) add('retail')
  if (has(/public land|wilderness|season|outdoor|trail|camp/)) add('outdoors')
  if (has(/home defense|burglar|crime|self-defense|self defense|security/)) add('security')
  if (has(/women|youth|kids|family|beginner|new shooter/)) add('family')
  if (has(/competition|match|tournament|olympic|clay|3-gun/)) add('competition')
  if (has(/veteran|military|army|marine|memorial/)) add('veterans')
  if (has(/police|sheriff|officer|arrest|enforcement|prosecut/)) add('enforcement')
  for (const c of ['government', 'constitution', 'courts', 'federal', 'rifles', 'handguns', 'range', 'ammo', 'gear', 'outdoors']) add(c)
  return out
}

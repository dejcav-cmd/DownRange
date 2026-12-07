// Categories for the licensed image pool. `topic` feeds the vision check; `q` are the stock searches.
export const POOL_CATS = {
  handguns:     { topic: 'a handgun, pistol or revolver', q: ['pistol handgun', 'semi automatic pistol', 'revolver handgun', 'glock pistol close up'] },
  rifles:       { topic: 'a rifle', q: ['ar-15 rifle', 'bolt action rifle', 'rifle shooting', 'tactical rifle'] },
  shotguns:     { topic: 'a shotgun or shotgun shells', q: ['shotgun', 'shotgun shells', 'clay pigeon shooting'] },
  ammo:         { topic: 'ammunition, bullets or cartridges', q: ['ammunition bullets', 'rifle cartridges brass', 'pistol ammunition box', 'reloading ammunition'] },
  optics:       { topic: 'a rifle scope, red dot or optic', q: ['rifle scope', 'red dot sight', 'riflescope lens'] },
  range:        { topic: 'a shooting range or target shooting', q: ['shooting range', 'shooting range target', 'range shooter ear protection'] },
  hunting:      { topic: 'hunting with a rifle or shotgun', q: ['deer hunting', 'hunter rifle forest', 'duck hunting', 'hunting field dawn'] },
  carry:        { topic: 'a holster or concealed carry', q: ['concealed carry holster belt', 'iwb holster pistol', 'leather gun holster', 'man holster handgun waist'] },
  safety:       { topic: 'a gun safe, firearm storage or shooting safety gear', q: ['gun safe vault', 'gun cabinet', 'trigger lock firearm', 'earmuffs hearing protection shooting'] },
  courts:       { topic: 'a courthouse, gavel, law books or the Supreme Court', q: ['supreme court united states building', 'courthouse', 'judge gavel', 'law library', 'scales of justice'] },
  government:   { topic: 'a capitol, legislature, government building or flag', q: ['us capitol dome', 'state capitol building', 'american flag', 'washington dc monument'] },
  constitution: { topic: 'the US Constitution, American flag or founding-era imagery', q: ['us constitution', 'american flag stars stripes', 'bill of rights', 'statue of liberty'] },
  training:     { topic: 'firearms training or target practice', q: ['firearms instructor class', 'shooting lesson beginner', 'target practice beginner', 'gun safety course'] },
  industry:     { topic: 'a gun store, firearms display or manufacturing', q: ['gun store shelves', 'firearms dealer counter', 'gun shop rifles wall', 'firearms factory assembly'] },
  history:      { topic: 'antique firearms or early American history', q: ['antique musket', 'vintage revolver', 'old west pistol', 'civil war rifle', 'flintlock rifle'] },
  gear:         { topic: 'shooting gear, firearm parts or a cleaning kit', q: ['rifle magazine closeup', 'ar-15 parts', 'gun cleaning', 'range bag gear'] },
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
  for (const c of ['government', 'constitution', 'courts', 'rifles', 'handguns', 'range', 'ammo', 'gear']) add(c)
  return out
}

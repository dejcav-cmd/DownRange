import hist from './images.json'
import sa from '../secondAmendmentImages.json'

// Credits are written by hand where the Commons metadata is thin; the uploader also records license and artist.
const CREDITS = {
  hero: 'John Trumbull, Declaration of Independence (1819). Public domain.',
  mason: 'Portrait of George Mason. Public domain.',
  c02: 'Procession to the coronation of William III and Mary II, 11 April 1689. Rijksmuseum, CC0.',
  c03: 'Amos Doolittle after Ralph Earl, The Battle of Lexington (1775). Public domain.',
  c05: 'The Federalist (1788), title page. Yale Law Library, CC BY 2.0.',
  c06: 'Thomas Nast, "A Republican form of government and no domestic violence," Harper\'s Weekly (1874). Public domain.',
  c07: 'A. R. Waud, "The Freedmen\'s Bureau," Harper\'s Weekly (1866). Library of Congress. Public domain.',
  c08: 'John Dillinger, FBI mug shot. Public domain.',
  c08b: 'Photo: Frank Wolfe, LBJ Library. President Johnson signs the Gun Control Act of 1968. Public domain.',
  c09: 'President Clinton signs the Brady Act, with James Brady, November 1993. White House photo. Public domain.',
  c09b: 'President Reagan signs the Firearms Owners\' Protection Act, 1986. White House photo. Public domain.',
  c10: 'U.S. Supreme Court building. Carol M. Highsmith, Library of Congress. Public domain.',
  c11: 'U.S. Supreme Court building. Carol M. Highsmith, Library of Congress. Public domain.',
  c12: 'U.S. Capitol dome. Carol M. Highsmith, Library of Congress. Public domain.',
  c13: 'Washington Monument. Carol M. Highsmith, Library of Congress. Public domain.',
  c14: 'Fireworks over Washington, D.C. Carol M. Highsmith, Library of Congress. Public domain.',
  c16: 'Aerial view of Washington, D.C., 2007. Carol M. Highsmith, Library of Congress. Public domain.',
  c17: 'Lincoln Memorial on the National Mall. Carol M. Highsmith, Library of Congress. Public domain.',
  c15: 'The Minute Man, Concord, Massachusetts (Daniel Chester French). Public domain.',
}

export function getImg(key) {
  const h = hist && hist[key]
  const s = sa && sa[key]
  const rec = (h && h.url) ? h : (s && s.url) ? s : null
  if (!rec) return null
  return { url: rec.url, w: rec.w, h: rec.h, credit: CREDITS[key] || '', portrait: rec.h > rec.w * 1.1 }
}

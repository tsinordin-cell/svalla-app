/**
 * Är telefonens tangentbord uppe? Webbläsaren säger inte det rakt ut, men ytan som syns krymper när det
 * kommer. Vi jämför med den största ytan vi har sett på samma bredd: adressfältet som fälls ihop tar mindre
 * än 120 px, tangentbordet alltid mer (samma gräns som i RedigeraProfilArk).
 */
export interface Yta { bredd: number; storsta: number; uppe: boolean }

export function lasYta(forra: Yta | null, nu: { bredd: number; hojd: number; zoom?: number }): Yta {
  // Nyp för att zooma krymper också ytan. Räkna tillbaka, så att det inte ser ut som ett tangentbord.
  const hojd = nu.hojd * (nu.zoom ?? 1)
  // Ny bredd = telefonen vreds: börja om jämförelsen.
  const storsta = forra && forra.bredd === nu.bredd ? Math.max(forra.storsta, hojd) : hojd
  return { bredd: nu.bredd, storsta, uppe: storsta - hojd > 120 }
}

const UTAN_TANGENTBORD = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'])

/** Ett fält som man skriver i med tangentbordet. */
export function arSkrivfalt(e: { tagName: string; type?: string; isContentEditable?: boolean } | null): boolean {
  if (!e) return false
  if (e.isContentEditable || e.tagName === 'TEXTAREA') return true
  return e.tagName === 'INPUT' && !UTAN_TANGENTBORD.has(e.type ?? 'text')
}

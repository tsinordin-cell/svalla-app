/**
 * Ägarnas bidrag till sin profil (2026-12-14, Toms beslut efter förslag D).
 *
 * Ägaren kommer från vårt mejl (?fran=mejl), laddar upp bilder och skriver
 * några rader. Inget publiceras automatiskt: teamet går igenom bidraget i
 * /admin/agarbidrag. Den här filen håller reglerna som både webbläsaren och
 * servern följer, så att de inte kan glida isär.
 */

export const AGAR_BUCKET = 'agar-bidrag'
export const MAX_BILDER = 6
/** Längsta sida efter nedskalning i webbläsaren. Räcker för toppbilden. */
export const MAX_SIDA_PX = 2000
export const JPEG_KVALITET = 0.85
/** Ett utkast måste skickas inom en timme, annars räknas det som övergivet. */
export const UTKAST_GILTIGT_MS = 60 * 60 * 1000

export const AGAR_HANDELSER = ['visad', 'oppnad', 'skickad'] as const
export type AgarHandelse = (typeof AGAR_HANDELSER)[number]

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function arUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID.test(v)
}

export function arHandelse(v: unknown): v is AgarHandelse {
  return typeof v === 'string' && (AGAR_HANDELSER as readonly string[]).includes(v)
}

/** Trimmar, tar bort styrtecken (utom radbrytning) och kapar. Tom sträng blir null. */
export function rensaText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const s = v
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max)
    .trim()
  return s.length > 0 ? s : null
}

export function giltigEpost(v: unknown): string | null {
  const s = rensaText(v, 200)
  if (!s) return null
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? s.toLowerCase() : null
}

/** Slår ihop formulärets två textfält till det som sparas, med rubriker. */
export function byggText(omStallet: unknown, sasong: unknown): string | null {
  const om = rensaText(omStallet, 2500)
  const tider = rensaText(sasong, 1200)
  const delar = [
    om ? `Om stället:\n${om}` : null,
    tider ? `Säsong och öppettider:\n${tider}` : null,
  ].filter(Boolean)
  return delar.length > 0 ? delar.join('\n\n') : null
}

export function bildSokvag(bidragId: string, nr: number): string {
  return `${bidragId}/${nr}.jpg`
}

/**
 * Sökvägarna klienten säger att den laddat upp. Bara de vi själva delade ut
 * för just det här bidraget godkänns, i ordning och utan dubbletter.
 */
export function giltigaSokvagar(bidragId: string, v: unknown): string[] {
  if (!Array.isArray(v)) return []
  const tillatna = new Set(Array.from({ length: MAX_BILDER }, (_, i) => bildSokvag(bidragId, i)))
  const ut: string[] = []
  for (const p of v) {
    if (typeof p === 'string' && tillatna.has(p) && !ut.includes(p)) ut.push(p)
  }
  return ut
}

/** Ny storlek så att längsta sidan blir högst max, med bibehållna proportioner. */
export function skalaMatt(w: number, h: number, max = MAX_SIDA_PX): { w: number; h: number } {
  if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 }
  const lang = Math.max(w, h)
  if (lang <= max) return { w: Math.round(w), h: Math.round(h) }
  const f = max / lang
  return { w: Math.round(w * f), h: Math.round(h * f) }
}

/**
 * Det ägaren kan lägga till, formulerat som en möjlighet och inte som en
 * brist (Toms beslut 2026-12-08: rutan ska inte kännas som en anmärkning).
 */
export type ProfilDel = { text: string; finns: boolean }

export function delarAttLaggaTill(delar: ProfilDel[]): { finns: string[]; kan: string[] } {
  return {
    finns: delar.filter(d => d.finns).map(d => d.text),
    kan: delar.filter(d => !d.finns).map(d => d.text),
  }
}

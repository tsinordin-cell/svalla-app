/**
 * Det man har skrivit i forumet ligger kvar när man skapar konto (Tom 2026-12-25). localStorage och inte
 * sessionStorage: länken i bekräftelsemejlet öppnar en ny flik, och där var texten borta. Samma skäl som
 * i pendingAction.ts. Tre dygn, sedan städas det. Går inget att spara fungerar allt som vanligt.
 */
const PREFIX = 'svalla_forum_utkast:'
const MAX_ALDER = 3 * 24 * 60 * 60 * 1000

export interface Utkast {
  titel?: string
  text?: string
  kategori?: string
  /** null = inget valt, '' = har sagt nej till ön som föreslogs */
  o?: string | null
  /** Skribenten gick till inloggningen härifrån och ska mötas av sin text */
  vantar?: boolean
}

export function lasUtkast(nyckel: string): Utkast | null {
  try {
    const u = JSON.parse(localStorage.getItem(PREFIX + nyckel) ?? 'null') as (Utkast & { at?: number }) | null
    if (!u || typeof u.at !== 'number') return null
    if (Date.now() - u.at > MAX_ALDER) { localStorage.removeItem(PREFIX + nyckel); return null }
    return u
  } catch { return null }
}

export function sparaUtkast(nyckel: string, u: Utkast): void {
  try {
    stada()
    if (!u.titel?.trim() && !u.text?.trim()) localStorage.removeItem(PREFIX + nyckel)
    else localStorage.setItem(PREFIX + nyckel, JSON.stringify({ ...u, at: Date.now() }))
  } catch { /* privat läge eller fullt */ }
}

export function rensaUtkast(nyckel: string): void {
  try { localStorage.removeItem(PREFIX + nyckel) } catch { /* privat läge */ }
}

function stada() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i)
    if (!k?.startsWith(PREFIX)) continue
    const at = (JSON.parse(localStorage.getItem(k) ?? 'null') as { at?: number } | null)?.at
    if (typeof at !== 'number' || Date.now() - at > MAX_ALDER) localStorage.removeItem(k)
  }
}

/** "Sandhamn brygga (Värmdö kn)" → "Sandhamn brygga". Okänt namn ("?") ger tom sträng. */
export function bryggnamn(namn: string | undefined): string {
  const n = (namn ?? '').replace(/\s*\([^()]*\bkn\)\s*$/i, '').trim()
  return n === '?' ? '' : n
}

/** Minuter från nu (Europe/Stockholm) till HH:MM i dag. Negativt om tiden har passerat, null om den inte går att läsa. */
export function minuterKvar(hhmm: string, nuMs: number): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  if (!m) return null
  const nu = new Date(nuMs).toLocaleTimeString('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit', hour12: false })
  const n = /^(\d{2}):(\d{2})/.exec(nu)
  if (!n) return null
  return Number(m[1]) * 60 + Number(m[2]) - (Number(n[1]) * 60 + Number(n[2]))
}

const MANADER = 'Januari|Februari|Mars|April|Maj|Juni|Juli|Augusti|September|Oktober|November|December'

/**
 * Delar en faktatext i det korta svaret och resten: "Maj till September (hotellet: helår)" blir
 * "Maj till september" och "Hotellet: helår". Delar vid första parentesen, semikolonet eller punkten.
 * Bara månadsnamn får liten bokstav, så att "till Stavsnäs" står kvar.
 */
export function delaText(text: string): { kort: string; mer: string } {
  const t = text.trim().replace(new RegExp(`(\\S) (${MANADER})\\b`, 'g'), (_, f, m) => (f === '.' ? `${f} ${m}` : `${f} ${m.toLowerCase()}`))
  const snitt = /^(.+?)(?: \(([^()]*)\)(.*)|; (.+)|\. (.+))$/.exec(t)
  // En parentes mitt i en mening går inte att lyfta ut utan att meningen går sönder.
  const mittIMening = !!snitt?.[3]?.replace(/^[.;,\s]+/, '') && !/^[.;]/.test(snitt[3]!)
  if (!snitt || mittIMening) return { kort: t.replace(/\.$/, ''), mer: '' }
  const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  const mer = [snitt[2], snitt[3]?.replace(/^[.;\s]+/, ''), snitt[4], snitt[5]].filter(Boolean).map(s => stor(s!)).join('. ')
  return { kort: snitt[1]!, mer }
}

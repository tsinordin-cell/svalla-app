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

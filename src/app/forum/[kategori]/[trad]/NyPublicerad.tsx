'use client'
import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'

/**
 * Kvittot när man just har publicerat (Tom 2026-12-25): att frågan syns, vad som händer nu och ett sätt att
 * få svar snabbare. Utan det möts man av "Ingen har svarat än". ?ny=1 tas bort ur adressen direkt, så att den
 * som får länken inte ser det. Läses i klienten så att sidan förblir cachad (CLAUDE.md p27).
 */
export default function NyPublicerad({ url, titel }: { url: string; titel: string }) {
  const [visas, setVisas] = useState(false)
  const [kopierad, setKopierad] = useState(false)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('ny') !== '1') return
    setVisas(true)
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [])
  if (!visas) return null

  async function dela() {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: titel, url }) } catch { /* stängde delningen */ }
      return
    }
    try { await navigator.clipboard.writeText(url); setKopierad(true) } catch { /* går inte att kopiera här */ }
  }
  return (
    <div className="fo-kvitto" role="status">
      <span className="fo-kvitto-bock" aria-hidden><Icon name="check" size={18} stroke={2.6} /></span>
      <div>
        <h2>Nu syns din diskussion</h2>
        <p>Du får en notis på Svalla när någon svarar. Känner du någon som kan svaret? Skicka länken.</p>
        <button type="button" className="fo-ny fo-ny--ljus" onClick={dela}>{kopierad ? 'Länken är kopierad' : 'Dela länken'}</button>
      </div>
    </div>
  )
}

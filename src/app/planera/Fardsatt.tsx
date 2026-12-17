'use client'
/**
 * Egen båt eller Färja och buss på Planera (2026-12-17, Tom: "Ja, du kan börja
 * bygga" på upplägg A bland tre skisser). Den som saknar båt ska kunna planera
 * en dag i skärgården på samma ställe som båtägaren.
 *
 * Växeln ligger i heron, ovanför rutan med start och mål. Egen båt är förvalt
 * och ser ut precis som förut (FranTill). Färja och buss byter raden under
 * rubriken och rutan mot KollektivFranTill. Valet står i adressen (?satt=farja),
 * så att en länk kan öppna Planera direkt i det läget och tillbakaknappen på
 * resesidan kommer tillbaka hit.
 */
import { useState, type ReactNode } from 'react'
import FranTill from './FranTill'
import KollektivFranTill, { type MalIVal } from './KollektivFranTill'

export type Satt = 'bat' | 'farja'

const TEXT: Record<Satt, string> = {
  bat: 'Välj start och mål, så hittar Svalla krogar, bad och bryggor längs vägen.',
  farja: 'Välj ö och dag, så visar Svalla båten dit, sista båten hem och hur länge du hinner stanna.',
}

export default function Fardsatt({ vader, mal, start = 'bat' }: {
  vader: ReactNode
  mal: MalIVal[]
  start?: Satt
}) {
  // Utan mål (listan tom) finns inget att välja: växeln visas inte och sidan ser ut som förut.
  const medVaxel = mal.length > 0
  const [satt, setSatt] = useState<Satt>(medVaxel ? start : 'bat')

  function valj(s: Satt) {
    setSatt(s)
    try {
      const u = new URL(window.location.href)
      if (s === 'farja') u.searchParams.set('satt', 'farja')
      else u.searchParams.delete('satt')
      window.history.replaceState(null, '', u.pathname + u.search)
    } catch { /* adressen är bara en bekvämlighet */ }
  }

  return (
    <>
      <p style={{ fontSize: 13.5, lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', margin: '0 0 12px', maxWidth: 340 }}>
        {TEXT[satt]}
      </p>
      {/* Väder för innerskärgården, serverrenderat (se WeatherPillServer), i en glasruta. */}
      <div style={{
        marginBottom: 12, display: 'inline-flex', maxWidth: '100%', padding: '6px 12px', borderRadius: 14,
        background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
      }}>
        {vader}
      </div>

      {medVaxel && <div role="radiogroup" aria-label="Hur tar du dig fram?" style={{
        display: 'flex', gap: 3, padding: 3, marginBottom: 10, borderRadius: 14,
        background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
      }}>
        <Val aktiv={satt === 'bat'} onClick={() => valj('bat')} etikett="Egen båt" ikon={
          <path d="M3 18c2 1 4 1.5 9 1.5s7-.5 9-1.5M12 3v15M12 5l6 10H6z" />
        } />
        <Val aktiv={satt === 'farja'} onClick={() => valj('farja')} etikett="Färja och buss" ikon={
          <><path d="M3.5 15.5 5.5 19h13l2-3.5H3.5Z" /><path d="M6 15.5V10h12v5.5" /><path d="M9.5 10V6.5h5V10" /></>
        } />
      </div>}

      {satt === 'bat' ? <FranTill /> : <KollektivFranTill mal={mal} />}
    </>
  )
}

function Val({ aktiv, onClick, etikett, ikon }: { aktiv: boolean; onClick: () => void; etikett: string; ikon: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={aktiv} onClick={onClick} style={{
      flex: 1, minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
      border: 'none', borderRadius: 11, cursor: 'pointer', fontFamily: 'inherit',
      fontSize: 14, fontWeight: aktiv ? 700 : 600,
      color: aktiv ? '#13202f' : 'rgba(255,255,255,0.84)',
      boxShadow: aktiv ? '0 2px 8px rgba(0,0,0,0.20)' : 'none',
      transition: 'background 160ms ease, color 160ms ease',
      // Bakgrunden sist: regeln D1 i globals.css matchar annars vissa färgpar (se FranTill).
      background: aktiv ? '#fff' : 'transparent',
    }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {ikon}
      </svg>
      {etikett}
    </button>
  )
}

'use client'
import { useState } from 'react'
import type { Trip } from '@/lib/supabase'
import { TurKort } from './ProfilDelar'
import { FORSTA_TURER } from '@/lib/profilVisning'

/** Den senaste turen stort, fyra till under, och resten bakom en knapp. */
export default function Turlista({ trips }: { trips: Trip[] }) {
  const [alla, setAlla] = useState(false)
  const [senaste, ...resten] = trips
  if (!senaste) return null
  const sma = alla ? resten : resten.slice(0, FORSTA_TURER - 1)
  return (
    <>
      <TurKort tur={senaste} stor />
      {sma.length > 0 && <div className="pv-turer">{sma.map(t => <TurKort key={t.id} tur={t} />)}</div>}
      {trips.length > FORSTA_TURER && (
        <button type="button" className="pv-bred" aria-expanded={alla} onClick={() => setAlla(v => !v)}>
          {alla ? 'Visa färre' : `Visa alla ${trips.length} turer`}
        </button>
      )}
    </>
  )
}

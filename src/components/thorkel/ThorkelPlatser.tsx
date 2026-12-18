'use client'
/**
 * Karta och platskort under ett av Thorkels svar (svarsstil B). Kartan visas bara
 * vid två eller fler platser med koordinater; en tryckt nål markerar och visar kortet.
 */
import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import ThorkelPlatskort from './ThorkelPlatskort'
import { visaKarta, type Platskort } from '@/lib/thorkel/platskort'

// MapLibre laddas först när ett svar har en karta.
const ThorkelPlatsKarta = dynamic(() => import('./ThorkelPlatsKarta'), { ssr: false })

export default function ThorkelPlatser({ kort }: { kort: Platskort[] }) {
  const [aktivId, setAktivId] = useState<string | null>(null)
  const kortEl = useRef(new Map<string, HTMLDivElement>())
  if (kort.length === 0) return null

  function valj(id: string) {
    setAktivId(id)
    kortEl.current.get(id)?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 2 }}>
      {visaKarta(kort) && <ThorkelPlatsKarta kort={kort} onValj={valj} />}
      <ThorkelPlatskort
        kort={kort}
        aktivId={aktivId}
        kortRef={(id, el) => { if (el) kortEl.current.set(id, el); else kortEl.current.delete(id) }}
      />
    </div>
  )
}

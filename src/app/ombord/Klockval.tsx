'use client'

/** Skeppsklockan av eller på (Max 2026-12-30). Den slår ett slag strax före varje historia. */
import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import type { Sprak } from './data'
import { klang, klockanPa, sattKlockan, vack } from './rost'

const T: Record<Sprak, string> = { sv: 'Skeppsklocka före varje historia', en: 'Ship’s bell before each story', de: 'Schiffsglocke vor jeder Geschichte' }

export default function Klockval({ sprak = 'sv', tyst = false, vidByt }: { vidByt?: (pa: boolean) => void; sprak?: Sprak; /** Thorkel pratar, eller ljudet är av. */ tyst?: boolean }) {
  const [pa, setPa] = useState(true)
  useEffect(() => setPa(klockanPa()), [])
  const byt = () => {
    sattKlockan(!pa)
    setPa(!pa)
    vidByt?.(!pa)
    if (pa || tyst) return
    // Den som slår på den får höra hur den låter.
    vack()
    window.setTimeout(klang, 60)
  }
  return (
    <button type="button" role="switch" aria-checked={pa} className="ob-klockval" onClick={byt}>
      <Icon name="bell" size={18} stroke={2.2} /><span>{T[sprak]}</span><i aria-hidden />
    </button>
  )
}

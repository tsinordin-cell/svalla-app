'use client'

/** Ett tryck efter varje historia. Det är så vi får veta vilka som är bra och var han pekar fel, i stället för att gissa. */
import { useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import type { Sprak } from './data'
import type { LinjeId } from './linjetyp'

export const BETYG = ['bra', 'sadar', 'pekade-fel'] as const
type Svar = (typeof BETYG)[number]
const T: Record<Sprak, { fraga: string; tack: string } & Record<Svar, string>> = {
  sv: { fraga: 'Vad tyckte du om historien?', bra: 'Bra', sadar: 'Sådär', 'pekade-fel': 'Han pekade fel', tack: 'Tack, det hjälper oss.' },
  en: { fraga: 'What did you think of the story?', bra: 'Good', sadar: 'So so', 'pekade-fel': 'Wrong side', tack: 'Thank you, that helps us.' },
  de: { fraga: 'Wie war die Geschichte?', bra: 'Gut', sadar: 'Geht so', 'pekade-fel': 'Falsche Seite', tack: 'Danke, das hilft uns.' },
}

/** `plats` är falskt för historier som inte hör till en ö. Där går det inte att peka fel. */
export default function Betyg({ linje, klipp, plats, sprak, satt }: { linje: LinjeId; klipp: string; plats: boolean; sprak: Sprak; satt: string }) {
  const [svar, setSvar] = useState<Svar | null>(null), t = T[sprak]
  if (svar) return <p className="ob-under ob-betyg-tack" role="status">{t.tack}</p>
  return (
    <div className="ob-betyg" role="group" aria-label={t.fraga}>
      {BETYG.filter(b => plats || b !== 'pekade-fel').map(b => (
        <button key={b} type="button" onClick={() => { setSvar(b); trackEvent('ombord_betyg', { linje, klipp, betyg: b, sprak, satt }) }}>{t[b]}</button>
      ))}
    </div>
  )
}

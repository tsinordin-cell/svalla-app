'use client'

/**
 * Samlingen innan man lyssnar ihop (Max 2026-12-30). Värden visar koden, de andra skannar och ser direkt vilken tur det är.
 * Värden räknar in högt och alla trycker på Nu samtidigt. Då håller telefonerna takten utan nät, även om klockorna går olika.
 */
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import type { Sprak } from './data'
import Kod from './Kod'
import { slag } from './rost'

const T = {
  sv: { vard: 'Låt de andra skanna koden', kod: 'Kod för att lyssna ihop', rakna: 'Räkna in', igen: 'Räkna in igen', hur: 'Vänta tills båten lägger ut. Räkna sedan högt, så trycker alla på Nu samtidigt, du också.', gast: 'Du är bjuden att lyssna ihop', gastHur: 'Vänta tills den som bjöd in räknar in. Tryck på Nu samtidigt som de andra.', nu: 'Nu!', avbryt: 'Avbryt', dela: 'Dela länken', delad: 'Länken är kopierad' },
  en: { vard: 'Let the others scan the code', kod: 'Code for listening together', rakna: 'Count in', igen: 'Count in again', hur: 'Wait until the boat leaves. Then count out loud, and everybody taps Now at the same time, you too.', gast: 'You are invited to listen together', gastHur: 'Wait until your host counts in. Tap Now at the same time as the others.', nu: 'Now!', avbryt: 'Cancel', dela: 'Share the link', delad: 'Link copied' },
  de: { vard: 'Lass die anderen den Code scannen', kod: 'Code zum gemeinsamen Hören', rakna: 'Einzählen', igen: 'Noch einmal einzählen', hur: 'Warte, bis das Schiff ablegt. Dann zähl laut, und alle tippen gleichzeitig auf Jetzt, du auch.', gast: 'Du bist eingeladen, zusammen zu hören', gastHur: 'Warte, bis der Gastgeber einzählt. Tippe gleichzeitig mit den anderen auf Jetzt.', nu: 'Jetzt!', avbryt: 'Abbrechen', dela: 'Link teilen', delad: 'Link kopiert' },
} as const

export default function Samling({ roll, sprak, tur, lank, vack, nu, avbryt, dela, delad }: {
  roll: 'vard' | 'gast'; sprak: Sprak; tur: string; lank: string; vack: () => void; nu: () => void; avbryt: () => void; dela: () => void; delad: boolean
}) {
  const t = T[sprak]
  /** 3, 2, 1 och sedan 0, som är Nu. null innan värden har räknat in. */
  const [steg, setSteg] = useState<number | null>(null)
  useEffect(() => {
    if (steg === null) return
    slag(steg === 0)
    if (steg === 0) return
    const id = window.setTimeout(() => setSteg(steg - 1), 1000)
    return () => window.clearTimeout(id)
  }, [steg])
  const vard = roll === 'vard'
  const rubrik = useRef<HTMLHeadingElement>(null)
  useEffect(() => { rubrik.current?.focus() }, [])
  // Frågan om positionen kommer medan man väntar, aldrig när man räknar in. Säger alla ja följer Thorkel båten, annars klockan.
  useEffect(() => { navigator.geolocation?.getCurrentPosition(() => {}, () => {}, { maximumAge: 60_000, timeout: 20_000 }) }, [])
  return (
    <section className="ob-samling" role="dialog" aria-modal="true" aria-label={vard ? t.vard : t.gast}>
      <h2 ref={rubrik} tabIndex={-1}>{vard ? t.vard : t.gast}</h2>
      <p className="ob-under">{tur}</p>
      {vard && steg === null && <Kod text={lank} etikett={t.kod} />}
      {steg !== null && <b className="ob-rakna" aria-live="assertive" key={steg}>{steg === 0 ? t.nu : steg}</b>}
      <p>{vard ? t.hur : t.gastHur}</p>
      {vard && <button type="button" className={steg === null ? 'ob-start' : 'ob-lankknapp'} disabled={steg !== null && steg > 0} onClick={() => { vack(); setSteg(3) }}>{steg === null ? t.rakna : t.igen}</button>}
      {(!vard || steg !== null) && <button type="button" className="ob-start ob-nu" onClick={nu}>{t.nu}</button>}
      <div className="ob-samling-rad">
        {vard && <button type="button" className="ob-lankknapp" onClick={dela}><Icon name="send" size={16} stroke={2.4} />{delad ? t.delad : t.dela}</button>}
        <button type="button" className="ob-lankknapp" onClick={avbryt}>{t.avbryt}</button>
      </div>
    </section>
  )
}

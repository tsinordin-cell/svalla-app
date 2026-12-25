'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import TradLista, { type TradRad } from '../TradLista'
import Tomt from '../Tomt'

type Val = 'alla' | 'behover-svar'

/** Valet ligger i webbläsaren och i adressen, så att sidan är samma för alla och kan cachas (CLAUDE.md p27). */
export default function AllaTradar({ alla, vantar }: { alla: TradRad[]; vantar: TradRad[] }) {
  const [val, setVal] = useState<Val>('alla')
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('visa') === 'behover-svar') setVal('behover-svar')
  }, [])
  function valj(v: Val) {
    setVal(v)
    window.history.replaceState(window.history.state, '', v === 'alla' ? '/forum/alla' : '/forum/alla?visa=behover-svar')
  }
  const rader = val === 'alla' ? alla : vantar
  return (
    <>
      <div className="fo-val" role="group" aria-label="Vilka diskussioner som visas">
        <button type="button" className="fo-chip" aria-pressed={val === 'alla'} onClick={() => valj('alla')}>Alla</button>
        <button type="button" className="fo-chip" aria-pressed={val === 'behover-svar'} onClick={() => valj('behover-svar')}>Behöver svar</button>
      </div>
      <div className="fo-under-val">
        {rader.length > 0 ? (
          <>
            <h2 className="sr-only">{val === 'alla' ? 'Alla diskussioner' : 'Diskussioner som väntar på svar'}</h2>
            <TradLista rader={rader} />
          </>
        ) : val === 'alla' ? (
          <Tomt ikon="compass" rubrik="Inga diskussioner än" text="Ställ den första frågan, eller berätta något du själv har lärt dig.">
            <Link href="/forum/ny-trad" className="fo-ny">Ställ en fråga</Link>
          </Tomt>
        ) : (
          <Tomt ikon="lifebuoy" rubrik="Alla frågor har fått svar" text="Vet du något mer om en fråga som redan är besvarad? Då hjälper ditt svar nästa person.">
            <button type="button" className="fo-ny" onClick={() => valj('alla')}>Visa alla diskussioner</button>
          </Tomt>
        )}
      </div>
    </>
  )
}

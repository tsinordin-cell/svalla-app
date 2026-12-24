'use client'
import { useState, type ReactNode } from 'react'

/**
 * En lång fråga får inte skjuta ner det första svaret från skärmen. Hela texten ligger i HTML:en
 * (för läsare och för Google), men fälls ihop tills man trycker på Visa hela frågan.
 */
export default function LangText({ lang, children }: { lang: boolean; children: ReactNode }) {
  const [oppen, setOppen] = useState(false)
  if (!lang) return <div className="fo-text">{children}</div>
  return (
    <>
      {/* Tabbar man till en länk som är dold fälls texten ut */}
      <div className={`fo-text${oppen ? '' : ' fo-text--kort'}`} onFocusCapture={() => setOppen(true)}>{children}</div>
      <button type="button" className="fo-knapp fo-knapp--mer" aria-expanded={oppen} onClick={() => setOppen(o => !o)}>
        {oppen ? 'Visa mindre' : 'Visa hela frågan'}
      </button>
    </>
  )
}

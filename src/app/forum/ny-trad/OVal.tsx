'use client'
import { useEffect, useId, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { foreslaOar, oMedNamn } from '@/lib/forumO'
import { O_NAMN } from '@/lib/oNamn'

/**
 * Ön frågan handlar om, så att den syns i öns forum (Tom 2026-12-25). Står ön i rubriken är den redan vald.
 * valda = det som gäller nu. onValj('') betyder nej till förslaget, se forumO.ts.
 *
 * Egen lista i stället för <datalist> (Toms iPhone 2026-12-26): iOS bygger sin egen lista av alla öar vid
 * första bokstaven, och så länge den byggs står tangentbordet still. Här ritas högst fem rader.
 */
export default function OVal({ valda, onValj }: { valda: string[]; onValj: (slug: string) => void }) {
  const id = useId()
  const [text, setText] = useState('')
  const [aktiv, setAktiv] = useState(-1)
  const [stangd, setStangd] = useState(false)
  const rutan = useRef<HTMLDivElement>(null)
  const faltet = useRef<HTMLInputElement>(null)
  const listan = useRef<HTMLDivElement>(null)

  const forslag = foreslaOar(text)
  const oppen = valda.length === 0 && !stangd && forslag.length > 0

  // Listan ska synas ovanför tangentbordet när den öppnas eller växer, men fältet får inte åka upp under toppraden.
  // Bottenmenyn räknas bara när den syns: på telefon göms den medan man skriver.
  useEffect(() => {
    if (!oppen || !listan.current || !faltet.current) return
    const v = window.visualViewport
    const meny = window.innerWidth < 1024 && !document.body.classList.contains('skriver-i-telefon') ? 88 : 16
    const under = listan.current.getBoundingClientRect().bottom + meny - (v ? v.offsetTop + v.height : window.innerHeight)
    const plats = faltet.current.getBoundingClientRect().top - (v?.offsetTop ?? 0) - 110
    if (under > 0 && plats > 0) window.scrollBy({ top: Math.min(under, plats) })
  }, [oppen, forslag.length])

  function valj(slug: string) {
    setText('')
    setAktiv(-1)
    onValj(slug)
    // Fältet försvinner: lämna fokus kvar här, men inte på en knapp som nästa Enter skulle trycka på.
    rutan.current?.focus({ preventScroll: true })
  }
  function skriv(v: string) {
    setText(v)
    setAktiv(-1)
    setStangd(false)
    const o = oMedNamn(v)
    if (o?.fardig) valj(o.slug)
  }
  /** Den som skrivit Ven och går vidare har valt Ven. Väntar tills trycket som flyttade fokus har räknats. */
  function lamna() {
    const o = oMedNamn(text)
    if (o) setTimeout(() => { if (faltet.current && document.activeElement !== faltet.current) { setText(''); onValj(o.slug) } }, 200)
  }
  function tangent(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault() // Enter väljer ö, det skickar inte frågan
      const o = oppen && aktiv >= 0 ? forslag[aktiv] : oppen && forslag.length === 1 ? forslag[0] : oMedNamn(text)
      if (o) valj(o.slug)
      else faltet.current?.blur() // "Klar" på telefonen stänger tangentbordet, listan står kvar
    } else if (e.key === 'Escape' && oppen) {
      setStangd(true)
      setAktiv(-1)
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && forslag.length > 0) {
      e.preventDefault()
      setStangd(false)
      setAktiv(a => e.key === 'ArrowDown' ? (a + 1) % forslag.length : a <= 0 ? forslag.length - 1 : a - 1)
    }
  }

  return (
    <div ref={rutan} tabIndex={-1} style={{ outline: 'none' }}>
      {valda.length > 0 ? (
        <>
          <p className="fo-etikett">Syns också i öns forum</p>
          <div className="fo-o-vald">
            <span><Icon name="pin" size={17} stroke={2} />{valda.map(o => O_NAMN[o]).join(', ')}</span>
            <button type="button" className="fo-knapp fo-knapp--mer" onClick={() => valj('')}>Ändra</button>
          </div>
        </>
      ) : (
        <>
          <label className="fo-etikett" htmlFor={id}>Handlar det om en ö?<span>Valfritt</span></label>
          <input ref={faltet} id={id} className="fo-falt" value={text} onChange={e => skriv(e.target.value)} onKeyDown={tangent} onBlur={lamna}
            placeholder="Skriv namnet på ön" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done"
            role="combobox" aria-autocomplete="list" aria-expanded={oppen} aria-controls={`${id}-l`}
            aria-activedescendant={oppen && aktiv >= 0 ? `${id}-${aktiv}` : undefined} />
          {oppen && (
            <div className="fo-liknande fo-o-lista" ref={listan}>
              <ul id={`${id}-l`} role="listbox" aria-label="Öar">
                {forslag.map((o, i) => (
                  // onMouseDown: annars tappar fältet fokus och listan hinner flytta sig innan trycket räknas
                  <li key={o.slug} id={`${id}-${i}`} role="option" aria-selected={i === aktiv} onMouseDown={e => e.preventDefault()} onClick={() => valj(o.slug)}>
                    <div className="fo-lank-rad"><Icon name="pin" size={17} stroke={2} /><span>{o.namn}</span></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {text.trim().length > 1 && forslag.length === 0 && <p className="fo-hjalp" role="status">Vi hittar ingen ö med det namnet. Du kan ställa frågan ändå.</p>}
        </>
      )}
    </div>
  )
}

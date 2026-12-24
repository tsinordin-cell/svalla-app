'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { hittaHamn, KUSTER, kustForHamn, normaliseraHamn, sokHamn, vik, type HamnPost, type HamnTyp, type KustId } from '@/lib/hamnval'

/**
 * Hemmahamnen i guiden (2026-12-24): sök bland Svallas hamnar, öar och orter, välj en
 * genväg eller skriv fritt. Fritext finns kvar med flit: hemmahamnen är ofta en
 * brygga eller klubbhamn som ingen lista har.
 *
 * Kan hamnlistan inte hämtas fungerar genvägarna och fritexten ändå.
 */

const IKON = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
function Ankare() {
  return <svg {...IKON}><circle cx="12" cy="5" r="2.4" /><path d="M12 7.4V21M8 11h8M4.5 13.5c.4 4.4 3.4 7 7.5 7.5 4.1-.5 7.1-3.1 7.5-7.5" /></svg>
}
function Nal() {
  return <svg {...IKON}><path d="M12 21.5c4.4-4.6 6.8-8.2 6.8-11.6A6.8 6.8 0 0 0 5.2 9.9c0 3.4 2.4 7 6.8 11.6Z" /><circle cx="12" cy="9.9" r="2.4" /></svg>
}
function Penna() {
  return <svg {...IKON}><path d="M4 20l1-4.2L16.4 4.4a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.2 19 4 20Z" /></svg>
}
function Lupp() {
  return <svg {...IKON}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
}
const TYPIKON: Record<HamnTyp, () => React.JSX.Element> = { hamn: Ankare, ort: Nal, kommun: Nal }

/** Delen av namnet som matchar i fetstil. */
function Markerat({ namn, q }: { namn: string; q: string }) {
  const i = vik(namn).length === namn.length ? vik(namn).indexOf(vik(q)) : -1
  if (i < 0) return <>{namn}</>
  const slut = i + vik(q).length
  return <>{namn.slice(0, i)}<b>{namn.slice(i, slut)}</b>{namn.slice(slut)}</>
}

export type Hamnlista = { poster: HamnPost[]; lage: 'laddar' | 'klar' | 'fel' }

/** Hämtar hamnlistan en gång, redan när guiden öppnas, så att den är klar när steget visas. */
export function useHamnlista(): Hamnlista {
  const [lista, setLista] = useState<Hamnlista>({ poster: [], lage: 'laddar' })
  useEffect(() => {
    let avbruten = false
    const hamta = async (forsok: number): Promise<void> => {
      try {
        const svar = await fetch('/api/hamnval')
        if (!svar.ok) throw new Error(String(svar.status))
        const poster = (await svar.json()) as HamnPost[]
        if (!avbruten) setLista({ poster, lage: 'klar' })
      } catch {
        if (avbruten) return
        if (forsok < 2) { await new Promise(r => setTimeout(r, 2000)); return hamta(forsok + 1) }
        setLista({ poster: [], lage: 'fel' })
      }
    }
    void hamta(0)
    return () => { avbruten = true }
  }, [])
  return lista
}

interface Props {
  lista: Hamnlista
  varde: string
  onVarde: (v: string) => void
  /** Sant medan fältet används på telefon: steget gömmer då bilden och ingressen så att träffarna får plats ovanför tangentbordet. */
  onSoker: (soker: boolean) => void
  onEnter: () => void
}

export default function HamnVal({ lista, varde, onVarde, onSoker, onEnter }: Props) {
  const id = useId()
  const [skriver, setSkriver] = useState(false)
  const [kust, setKust] = useState<KustId>(() => kustForHamn(varde))
  const [aktiv, setAktiv] = useState(-1)
  const faltRef = useRef<HTMLInputElement>(null)

  // Utan hamnlista söks genvägarna, så att fältet aldrig blir helt tomt på förslag.
  const poster = useMemo<HamnPost[]>(
    () => lista.poster.length > 0 ? lista.poster : KUSTER.flatMap(k => k.genvagar.map(n => ({ n, t: 'ort' as const, u: k.namn }))),
    [lista.poster],
  )
  const q = varde.trim()
  const traffar = useMemo(() => skriver ? sokHamn(poster, q, 6) : [], [skriver, poster, q])
  const vald = useMemo(() => hittaHamn(poster, q), [poster, q])
  // "Använd det jag skrev" visas när inget i listan heter exakt så.
  const egen = skriver && q.length >= 2 && !vald ? normaliseraHamn(q) : ''
  const antalRader = traffar.length + (egen ? 1 : 0)
  const visaTraffar = skriver && q.length > 0 && antalRader > 0

  const valj = (namn: string) => {
    onVarde(namn)
    // Är valet en genväg på en annan sträcka öppnas den, så att valet syns markerat.
    if (KUSTER.some(k => k.genvagar.some(g => vik(g) === vik(namn)))) setKust(kustForHamn(namn))
    setSkriver(false)
    setAktiv(-1)
    onSoker(false)
    faltRef.current?.blur()
  }
  const rensa = () => {
    onVarde('')
    setSkriver(false)
    setAktiv(-1)
    faltRef.current?.focus()
  }

  const tangent = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!visaTraffar) return
      e.preventDefault()
      const steg = e.key === 'ArrowDown' ? 1 : -1
      setAktiv(a => (a + steg + antalRader + (a < 0 && steg < 0 ? 1 : 0)) % antalRader)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (visaTraffar) valj(aktiv >= 0 && aktiv < traffar.length ? traffar[aktiv]!.n : vald?.n ?? normaliseraHamn(q))
      else if (q.length >= 2) onEnter()
    } else if (e.key === 'Escape' && visaTraffar) {
      setSkriver(false); setAktiv(-1)
    }
  }

  const status = skriver
    ? ''
    : q.length >= 2
      ? vald ? [vald.t === 'hamn' ? 'Hamn' : null, vald.u].filter(Boolean).join(' · ') : 'Sparas så som du skrev det'
      : ''
  const kustNu = KUSTER.find(k => k.id === kust)!

  return (
    <div>
      <label htmlFor={`${id}-falt`} className="ob-dold">Hemmahamn</label>
      <div className="ob-sok">
        <span className="ob-sok-ikon">{!skriver && q.length >= 2 ? <Ankare /> : <Lupp />}</span>
        <input ref={faltRef} id={`${id}-falt`} type="text" value={varde} className="ob-falt"
          placeholder="Sök hamn, ö eller ort" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} maxLength={60} enterKeyHint="done"
          role="combobox" aria-expanded={visaTraffar} aria-controls={`${id}-lista`} aria-autocomplete="list"
          aria-activedescendant={visaTraffar && aktiv >= 0 ? `${id}-${aktiv}` : undefined}
          onFocus={() => onSoker(true)}
          // Väntar ett ögonblick, annars flyttas knappen man just tryckt på innan trycket hinner räknas.
          onBlur={() => setTimeout(() => { if (document.activeElement !== faltRef.current) onSoker(false) }, 200)}
          onChange={e => { onVarde(e.target.value); setSkriver(true); setAktiv(-1) }}
          onKeyDown={tangent} />
        {varde && (
          <button type="button" className="ob-sok-rensa" onClick={rensa} aria-label="Rensa hemmahamn">
            <svg {...IKON} width={16} height={16} strokeWidth={2.6}><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </div>

      <p className="ob-dold" role="status">
        {visaTraffar ? `${traffar.length} förslag` : status}
      </p>

      {visaTraffar ? (
        <ul id={`${id}-lista`} role="listbox" aria-label="Förslag på hemmahamn" className="ob-traffar">
          {traffar.map((p, i) => {
            const Ikon = TYPIKON[p.t]
            return (
              <li key={`${p.t}-${p.n}-${p.u ?? ''}`} id={`${id}-${i}`} role="option" aria-selected={i === aktiv} className="ob-traff"
                onMouseDown={e => e.preventDefault()} onClick={() => valj(p.n)}>
                <Ikon />
                <span><span className="ob-traff-namn"><Markerat namn={p.n} q={q} /></span>{p.u && <small>{p.u}</small>}</span>
              </li>
            )
          })}
          {egen && (
            <li id={`${id}-${traffar.length}`} role="option" aria-selected={aktiv === traffar.length} className="ob-traff"
              onMouseDown={e => e.preventDefault()} onClick={() => valj(egen)}>
              <Penna />
              <span><span className="ob-traff-namn">Använd ”<b>{egen}</b>”</span><small>Din hamn behöver inte finnas i listan</small></span>
            </li>
          )}
        </ul>
      ) : (
        <>
          <p className="ob-sok-status" aria-hidden>
            {status || (lista.lage === 'klar' ? `${lista.poster.length} hamnar, öar och orter att söka bland` : ' ')}
          </p>
          <div role="group" aria-label="Kuststräcka" className="ob-kuster">
            {KUSTER.map(k => (
              <button key={k.id} type="button" aria-pressed={k.id === kust} aria-label={k.namn} onClick={() => setKust(k.id)}>{k.kort}</button>
            ))}
          </div>
          <div role="group" aria-label={kustNu.namn} className="ob-genvagar">
            {kustNu.genvagar.map(g => (
              <button key={g} type="button" onClick={() => valj(g)} aria-pressed={vik(g) === vik(q)} className="ob-chip">{g}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

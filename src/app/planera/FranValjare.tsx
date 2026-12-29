'use client'
/**
 * Sökbar FRÅN-väljare för Färja och buss (2026-12-28). Filtrerar AVGANGSPLATSER
 * i webbläsaren. Öppning och skrift ger inga extra ResRobot-anrop.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/components/Icon'
import {
  FRAN_RENSA,
  FRAN_SOK_PLATSHALLARE,
  FRAN_TOM_SOK,
  filtreraFranLista,
  plattaFranLista,
} from '@/lib/avgangsplatser'

const RAD: React.CSSProperties = {
  position: 'relative', display: 'flex', alignItems: 'center', gap: 14,
  padding: '8px 14px', cursor: 'text',
}

export default function FranValjare({
  fran,
  onFran,
  mal,
  hamnEtikett,
  visatVarde,
  tom,
  position,
}: {
  fran: string
  onFran: (v: string) => void
  mal: { destStopId?: string; originStopId?: string } | null
  hamnEtikett: string
  visatVarde: string
  tom: boolean
  position: boolean
}) {
  const id = useId()
  const listaId = `${id}-lista`
  const [oppen, setOppen] = useState(false)
  const [sok, setSok] = useState('')
  const [aktiv, setAktiv] = useState(-1)
  const rot = useRef<HTMLDivElement>(null)
  const falt = useRef<HTMLInputElement>(null)
  const listaNod = useRef<HTMLUListElement>(null)
  const [monterad, setMonterad] = useState(false)
  const [listaRuta, setListaRuta] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)

  const filtrerad = useMemo(() => filtreraFranLista(mal, sok, hamnEtikett), [mal, sok, hamnEtikett])
  const rader = useMemo(() => plattaFranLista(filtrerad), [filtrerad])

  function oppna() {
    setOppen(true)
    setSok('')
    const i = plattaFranLista(filtreraFranLista(mal, '', hamnEtikett)).findIndex(r => r.varde === fran)
    setAktiv(i)
  }

  function stang() {
    setOppen(false)
    setSok('')
    setAktiv(-1)
  }

  function valj(varde: string) {
    onFran(varde)
    stang()
    falt.current?.blur()
  }

  useEffect(() => { setMonterad(true) }, [])

  useEffect(() => {
    if (!oppen) return
    function utanfor(e: PointerEvent) {
      const malNod = e.target as Node
      if (rot.current?.contains(malNod) || listaNod.current?.contains(malNod)) return
      setOppen(false)
      setSok('')
      setAktiv(-1)
    }
    document.addEventListener('pointerdown', utanfor)
    return () => document.removeEventListener('pointerdown', utanfor)
  }, [oppen])

  // Hero på Planera har overflow:hidden, så listan ritas i body och läggs under fältet.
  useEffect(() => {
    if (!oppen) { setListaRuta(null); return }
    function placera() {
      const el = rot.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const top = r.bottom + 4
      setListaRuta({
        top,
        left: r.left + 6,
        width: Math.max(0, r.width - 12),
        maxHeight: Math.max(120, Math.min(280, window.innerHeight - top - 16)),
      })
    }
    placera()
    window.addEventListener('resize', placera)
    window.addEventListener('scroll', placera, true)
    return () => {
      window.removeEventListener('resize', placera)
      window.removeEventListener('scroll', placera, true)
    }
  }, [oppen])

  useEffect(() => {
    if (!oppen || aktiv < 0) return
    document.getElementById(`${id}-o-${aktiv}`)?.scrollIntoView({ block: 'nearest' })
  }, [oppen, aktiv, id])

  useEffect(() => {
    if (aktiv >= rader.length) setAktiv(rader.length > 0 ? 0 : -1)
  }, [aktiv, rader.length])

  function tangent(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!oppen) { oppna(); return }
      if (rader.length === 0) return
      const steg = e.key === 'ArrowDown' ? 1 : -1
      setAktiv(a => {
        if (a < 0) return steg > 0 ? 0 : rader.length - 1
        return (a + steg + rader.length) % rader.length
      })
    } else if (e.key === 'Enter') {
      if (!oppen) return
      e.preventDefault()
      const rad = aktiv >= 0 ? rader[aktiv] : rader.length === 1 ? rader[0] : null
      if (rad) valj(rad.varde)
    } else if (e.key === 'Escape' && oppen) {
      e.preventDefault()
      stang()
      falt.current?.blur()
    }
  }

  const visadText = oppen ? sok : visatVarde
  let radIndex = 0

  return (
    <div ref={rot} style={{ position: 'relative' }}>
      <div style={RAD} onClick={() => falt.current?.focus()}>
        {position ? (
          <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={3} strokeLinecap="round" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="5" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
          </svg>
        ) : (
          <span aria-hidden style={{ width: 13, height: 13, borderRadius: '50%', flexShrink: 0, border: '2.5px solid var(--sea)', background: 'var(--white)', boxSizing: 'border-box' }} />
        )}
        <span style={{ flex: 1, minWidth: 0 }}>
          <label htmlFor={`${id}-falt`} style={{ display: 'block', fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>Från</label>
          <input
            ref={falt}
            id={`${id}-falt`}
            type="text"
            role="combobox"
            aria-label="Från"
            aria-autocomplete="list"
            aria-expanded={oppen}
            aria-controls={listaId}
            aria-activedescendant={oppen && aktiv >= 0 ? `${id}-o-${aktiv}` : undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            placeholder={oppen ? FRAN_SOK_PLATSHALLARE : undefined}
            value={visadText}
            onFocus={oppna}
            onChange={e => { setSok(e.target.value); setOppen(true); setAktiv(0) }}
            onKeyDown={tangent}
            style={{
              display: 'block', width: '100%', border: 'none', outline: 'none', padding: 0, margin: 0,
              background: 'transparent', fontFamily: 'inherit', fontSize: 16, fontWeight: tom && !oppen ? 500 : 700,
              color: tom && !oppen ? 'var(--txt3)' : 'var(--txt)',
            }}
          />
        </span>
        {oppen && sok ? (
          <button
            type="button"
            aria-label={FRAN_RENSA}
            onMouseDown={e => e.preventDefault()}
            onClick={() => { setSok(''); setAktiv(0); falt.current?.focus() }}
            style={{
              flexShrink: 0, width: 44, height: 44, marginRight: -8, border: 'none', borderRadius: 14,
              background: 'transparent', color: 'var(--txt2)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon name="x" size={16} stroke={2.4} />
          </button>
        ) : (
          <span aria-hidden style={{ flexShrink: 0, color: 'var(--txt3)', display: 'flex' }}>
            <Icon name="search" size={16} stroke={2.2} />
          </span>
        )}
      </div>

      {monterad && oppen && listaRuta && createPortal(
        <ul
          ref={listaNod}
          id={listaId}
          role="listbox"
          aria-label="Startpunkter"
          className="planera-yta"
          style={{
            position: 'fixed', left: listaRuta.left, top: listaRuta.top, width: listaRuta.width, zIndex: 80,
            margin: 0, padding: 6, listStyle: 'none',
            maxHeight: listaRuta.maxHeight, overflowY: 'auto',
            background: 'var(--white)', borderRadius: 14,
            border: '1px solid var(--hairline-strong)',
            boxShadow: '0 12px 32px rgba(0,0,0,0.18)',
            boxSizing: 'border-box',
          }}
        >
          {filtrerad.tom ? (
            <li role="status" style={{ padding: '12px 10px', fontSize: 14, color: 'var(--txt2)' }}>{FRAN_TOM_SOK}</li>
          ) : (
            <>
              {filtrerad.genvagar.map(g => {
                const i = radIndex++
                return (
                  <ValRad
                    key={g.varde}
                    id={`${id}-o-${i}`}
                    namn={g.namn}
                    vald={fran === g.varde}
                    aktiv={aktiv === i}
                    onValj={() => valj(g.varde)}
                    onPeka={() => setAktiv(i)}
                  />
                )
              })}
              {filtrerad.grupper.map(g => (
                <li key={`g-${g.grupp}`} role="presentation">
                  <div style={{ padding: '8px 10px 4px', fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>{g.grupp}</div>
                  <ul role="group" aria-label={g.grupp} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                    {g.platser.map(p => {
                      const i = radIndex++
                      return (
                        <ValRad
                          key={p.slug}
                          id={`${id}-o-${i}`}
                          namn={p.namn}
                          vald={fran === p.slug}
                          aktiv={aktiv === i}
                          onValj={() => valj(p.slug)}
                          onPeka={() => setAktiv(i)}
                        />
                      )
                    })}
                  </ul>
                </li>
              ))}
            </>
          )}
        </ul>,
        document.body,
      )}
    </div>
  )
}

function ValRad({
  id, namn, vald, aktiv, onValj, onPeka,
}: {
  id: string
  namn: string
  vald: boolean
  aktiv: boolean
  onValj: () => void
  onPeka: () => void
}) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={aktiv}
      onMouseDown={e => e.preventDefault()}
      onMouseEnter={onPeka}
      onClick={onValj}
      style={{
        minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
        fontSize: 16, fontWeight: vald ? 700 : 600, color: 'var(--txt)',
        background: aktiv ? 'var(--teal-12)' : 'transparent',
      }}
    >
      <span>{namn}</span>
      {vald ? <span style={{ color: 'var(--sea)', display: 'flex' }}><Icon name="check" size={16} stroke={2.4} /></span> : null}
    </li>
  )
}

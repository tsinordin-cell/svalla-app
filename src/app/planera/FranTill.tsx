'use client'
/**
 * Från och Till direkt på Planera (2026-12-15, Tom: "Kör" på punkt 2).
 * Samma hamnar som guiden för ny rutt, grupperade per region i samma ordning.
 * Hamnar utan sjöförbindelse finns inte med. Knappen tar dig till guiden med
 * start och mål ifyllda, så att bara intressena återstår.
 *
 * Väljaren är telefonens egen (select under raden), så på iPhone får man
 * hjulet man är van vid.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { DEPARTURES, hamnMedId, isLandlocked, requiresLock, sortRegions } from '@/lib/planner-client'
import { vaderortForHamn } from '@/lib/vaderort'
import { useSatt } from './sattKontext'

const BLA = '#1e5c82'

const KNAPP: React.CSSProperties = {
  marginTop: 6, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '11px 16px', borderRadius: 14, textDecoration: 'none', border: 'none', cursor: 'pointer',
  color: '#fff', fontSize: 15, fontWeight: 800, fontFamily: 'inherit',
  boxShadow: '0 4px 12px rgba(30,92,130,0.24)', boxSizing: 'border-box',
  // Bakgrunden sist och inte bredvid color: regeln D1 i globals.css gör annars knappen
  // orange i ljust läge (den matchar "background:#1e5c82;color:#fff"). Tom valde blå här.
  background: BLA,
}

export default function FranTill() {
  const [fran, setFran] = useState('')
  const [till, setTill] = useState('')
  const franRef = useRef<HTMLSelectElement>(null)
  const tillRef = useRef<HTMLSelectElement>(null)

  // Knappen är blå från början (2026-12-15, Tom 👍 på punkt 1): saknas start eller
  // mål öppnar den väljaren som fattas, i stället för att se avstängd ut.
  function oppna(el: HTMLSelectElement | null) {
    if (!el) return
    el.focus()
    try { el.showPicker?.() } catch { /* äldre webbläsare: fokus räcker, telefonen öppnar väljaren */ }
  }

  const grupper = useMemo(() => {
    const valbara = DEPARTURES.filter(d => !isLandlocked(d))
    return sortRegions(Array.from(new Set(valbara.map(d => d.region)))).map(r => ({
      region: r,
      hamnar: valbara.filter(d => d.region === r),
    }))
  }, [])

  const a = fran ? hamnMedId(fran) : null
  const b = till ? hamnMedId(till) : null
  const klar = !!a && !!b && a.id !== b.id

  // Väderraden ovanför följer starthamnen.
  const { setVaderort } = useSatt()
  useEffect(() => {
    setVaderort(vaderortForHamn(a))
    return () => setVaderort(null)
  }, [a, setVaderort])
  const sluss = klar && requiresLock(a!, b!)
  const href = klar ? `/planera/ny?fran=${encodeURIComponent(a!.id)}&till=${encodeURIComponent(b!.id)}` : '/planera/ny'

  return (
    <div className="planera-yta" style={{
      background: 'var(--white)', borderRadius: 20, padding: 6,
      boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
    }}>
      <div style={{ position: 'relative' }}>
        <Rad etikett="Från" tom="Välj starthamn" varde={a?.name ?? null} punkt="tom"
          value={fran} onChange={setFran} grupper={grupper} spärrad={till} valjare={franRef} />
        <div style={{ height: 1, background: 'rgba(10,30,50,0.08)', margin: '0 52px 0 44px' }} />
        <Rad etikett="Till" tom="Välj mål" varde={b?.name ?? null} punkt="fylld"
          value={till} onChange={setTill} grupper={grupper} spärrad={fran} valjare={tillRef} />
        {/* Linjen mellan punkterna, som i en kartapp. */}
        <span aria-hidden style={{ position: 'absolute', left: 20, top: 33, height: 32, borderLeft: '2px dotted rgba(30,92,130,0.35)' }} />
        <button
          type="button"
          aria-label="Byt plats på start och mål"
          className="planera-yta"
          onClick={() => { setFran(till); setTill(fran) }}
          disabled={!fran && !till}
          style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            width: 32, height: 32, borderRadius: 16, border: '1px solid rgba(10,30,50,0.10)',
            background: 'var(--white)', color: BLA, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 2,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 4v16M7 4 3.5 7.5M7 4l3.5 3.5M17 20V4m0 16-3.5-3.5M17 20l3.5-3.5" />
          </svg>
        </button>
      </div>

      {klar ? (
        <Link href={href} style={KNAPP}>
          <Icon name="route" size={18} stroke={2.1} />
          Visa stopp längs vägen
        </Link>
      ) : (
        <button type="button" onClick={() => oppna(a ? tillRef.current : franRef.current)} style={KNAPP}>
          <Icon name="route" size={18} stroke={2.1} />
          {a ? 'Välj mål' : 'Välj start och mål'}
        </button>
      )}
      {sluss && (
        <p style={{ margin: '8px 6px 2px', fontSize: 12.5, color: 'var(--txt3)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="info" size={14} /> Slussning krävs mellan de här hamnarna.
        </p>
      )}
    </div>
  )
}

function Rad({ etikett, tom, varde, punkt, value, onChange, grupper, spärrad, valjare }: {
  etikett: string
  tom: string
  varde: string | null
  punkt: 'tom' | 'fylld'
  value: string
  onChange: (v: string) => void
  grupper: { region: string; hamnar: { id: string; name: string }[] }[]
  spärrad: string
  valjare: React.RefObject<HTMLSelectElement | null>
}) {
  return (
    <label style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, padding: '8px 56px 8px 14px', cursor: 'pointer' }}>
      <span aria-hidden style={{
        width: 13, height: 13, borderRadius: 7, flexShrink: 0,
        border: `2.5px solid ${punkt === 'tom' ? BLA : 'var(--acc)'}`,
        background: punkt === 'tom' ? 'var(--white)' : 'var(--acc)',
      }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>{etikett}</span>
        <span style={{
          display: 'block', fontSize: 15, fontWeight: varde ? 700 : 500, marginTop: 0,
          color: varde ? 'var(--txt)' : 'var(--txt3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{varde ?? tom}</span>
      </span>
      <select
        ref={valjare}
        aria-label={etikett}
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', fontSize: 16 }}
      >
        <option value="">{tom}</option>
        {grupper.map(g => (
          <optgroup key={g.region} label={g.region}>
            {g.hamnar.map(h => <option key={h.id} value={h.id} disabled={h.id === spärrad}>{h.name}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

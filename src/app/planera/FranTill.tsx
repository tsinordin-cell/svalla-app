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
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { DEPARTURES, hamnMedId, isLandlocked, requiresLock, sortRegions } from '@/lib/planner-client'

const BLA = '#1e5c82'

export default function FranTill() {
  const [fran, setFran] = useState('')
  const [till, setTill] = useState('')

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
  const sluss = klar && requiresLock(a!, b!)
  const href = klar ? `/planera/ny?fran=${encodeURIComponent(a!.id)}&till=${encodeURIComponent(b!.id)}`
    : a ? `/planera/ny?fran=${encodeURIComponent(a.id)}` : '/planera/ny'

  return (
    <div className="planera-yta" style={{
      background: 'var(--white)', borderRadius: 22, padding: 8,
      boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
    }}>
      <div style={{ position: 'relative' }}>
        <Rad etikett="Från" tom="Välj starthamn" varde={a?.name ?? null} punkt="tom"
          value={fran} onChange={setFran} grupper={grupper} spärrad={till} />
        <div style={{ height: 1, background: 'rgba(10,30,50,0.08)', margin: '0 52px 0 44px' }} />
        <Rad etikett="Till" tom="Välj mål" varde={b?.name ?? null} punkt="fylld"
          value={till} onChange={setTill} grupper={grupper} spärrad={fran} />
        {/* Linjen mellan punkterna, som i en kartapp. */}
        <span aria-hidden style={{ position: 'absolute', left: 20, top: 40, height: 42, borderLeft: '2px dotted rgba(30,92,130,0.35)' }} />
        <button
          type="button"
          aria-label="Byt plats på start och mål"
          onClick={() => { setFran(till); setTill(fran) }}
          disabled={!fran && !till}
          style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            width: 36, height: 36, borderRadius: 18, border: '1px solid rgba(10,30,50,0.10)',
            background: 'var(--white)', color: BLA, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 2,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 4v16M7 4 3.5 7.5M7 4l3.5 3.5M17 20V4m0 16-3.5-3.5M17 20l3.5-3.5" />
          </svg>
        </button>
      </div>

      <Link
        href={href}
        aria-disabled={!a}
        onClick={e => { if (!a) e.preventDefault() }}
        style={{
          marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          padding: '15px 18px', borderRadius: 16, textDecoration: 'none',
          background: a ? BLA : 'rgba(30,92,130,0.12)', color: a ? '#fff' : 'rgba(30,92,130,0.55)',
          fontSize: 15.5, fontWeight: 800, cursor: a ? 'pointer' : 'default',
          transition: 'background 160ms ease, color 160ms ease',
        }}
      >
        <Icon name="route" size={18} stroke={2.1} />
        {klar ? 'Visa stopp längs vägen' : a ? 'Välj mål' : 'Välj start och mål'}
      </Link>
      {sluss && (
        <p style={{ margin: '8px 6px 2px', fontSize: 12.5, color: 'var(--txt3)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="info" size={14} /> Slussning krävs mellan de här hamnarna.
        </p>
      )}
    </div>
  )
}

function Rad({ etikett, tom, varde, punkt, value, onChange, grupper, spärrad }: {
  etikett: string
  tom: string
  varde: string | null
  punkt: 'tom' | 'fylld'
  value: string
  onChange: (v: string) => void
  grupper: { region: string; hamnar: { id: string; name: string }[] }[]
  spärrad: string
}) {
  return (
    <label style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, padding: '12px 56px 12px 14px', cursor: 'pointer' }}>
      <span aria-hidden style={{
        width: 14, height: 14, borderRadius: 7, flexShrink: 0,
        border: `2.5px solid ${punkt === 'tom' ? BLA : 'var(--acc)'}`,
        background: punkt === 'tom' ? 'var(--white)' : 'var(--acc)',
      }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>{etikett}</span>
        <span style={{
          display: 'block', fontSize: 16, fontWeight: varde ? 700 : 500, marginTop: 1,
          color: varde ? 'var(--txt)' : 'var(--txt3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{varde ?? tom}</span>
      </span>
      <select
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

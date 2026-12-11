'use client'

/**
 * Vinden längs rutten på en rad (2026-12-10, ruttsidan med kartan först).
 *
 * Raden visar vindstyrkan och tre små pilar (start, mitten, mål). Ett tryck
 * fäller ut samma uppgifter som förut stod i rutan "Vind längs rutten": namn,
 * riktning och m/s per punkt, medelvind i knop och källan (SMHI).
 *
 * Under raden (2026-12-10): vinden över dagen mitt på rutten, varannan timme,
 * alltid synlig, så man ser om det blåser upp under turen. Källa SMHI.
 */

import { useState } from 'react'
import Icon from '@/components/Icon'

export type VindData = {
  band: 'calm' | 'moderate' | 'fresh' | 'strong' | 'unknown'
  medelMs: number
  medelKnop: number
  byarMs: number | null
  punkter: Array<{ namn: string; ms: number | null; grad: number | null; kompass: string | null }>
  /** Vinden över dagen mitt på rutten, varannan timme (SMHI). Tom lista = ingen remsa. */
  timmar?: Array<{ klocka: string; ms: number; grad: number; band: 'calm' | 'moderate' | 'fresh' | 'strong' }>
}

const BAND = {
  calm:     { txt: '#15803d', label: 'Lugnt' },
  moderate: { txt: '#1d4ed8', label: 'Måttligt' },
  fresh:    { txt: '#c05010', label: 'Friskt' },
  strong:   { txt: '#c02020', label: 'Hårt' },
  unknown:  { txt: '#666',    label: 'Okänt' },
} as const

const dec = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',')

function Pil({ grad, farg, storlek }: { grad: number; farg: string; storlek: number }) {
  // Pilen pekar dit vinden blåser, alltså motsatt håll mot där den kommer ifrån.
  return (
    <svg viewBox="0 0 24 24" width={storlek} height={storlek} style={{ transform: `rotate(${(grad + 180) % 360}deg)` }} aria-label={`Vindriktning ${Math.round(grad)}°`}>
      <path d="M12 3 L18 17 L12 14 L6 17 Z" fill={farg} />
    </svg>
  )
}

export default function VindRad({ vind }: { vind: VindData }) {
  const [oppen, setOppen] = useState(false)
  const b = BAND[vind.band]
  const okand = vind.band === 'unknown'

  return (
    <div style={{ borderTop: '1px solid rgba(0,30,50,0.07)', borderBottom: '1px solid rgba(0,30,50,0.07)' }}>
      <button
        type="button"
        onClick={() => setOppen(o => !o)}
        aria-expanded={oppen}
        style={{
          all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%',
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0',
        }}
      >
        <span style={{
          width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
          background: 'rgba(30,92,130,0.08)', color: b.txt,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name="wind" size={17} stroke={2} />
        </span>
        <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: 'var(--txt)' }}>
          {okand ? (
            <span style={{ color: 'var(--txt2)' }}>Ingen vindprognos just nu</span>
          ) : (
            <>
              <strong style={{ color: b.txt }}>{b.label}</strong>
              <span style={{ color: 'var(--txt2)' }}> · {dec(vind.medelMs)} m/s{vind.byarMs != null && `, byar ${dec(vind.byarMs)}`}</span>
            </>
          )}
        </span>
        {!okand && (
          <span style={{ display: 'flex', gap: 6 }} aria-hidden>
            {vind.punkter.map(p => p.grad != null && <Pil key={p.namn} grad={p.grad} farg={b.txt} storlek={14} />)}
          </span>
        )}
        <span style={{ color: 'var(--txt3)', display: 'inline-flex', transform: oppen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
          <Icon name="chevronRight" size={16} />
        </span>
      </button>

      {!okand && vind.timmar && vind.timmar.length >= 3 && (
        <div style={{ paddingBottom: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vind.timmar.length}, 1fr)` }}>
            {vind.timmar.map(t => (
              <div key={t.klocka} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--txt3)', fontWeight: 600 }}>{t.klocka}</div>
                <div style={{ margin: '3px 0 1px', display: 'flex', justifyContent: 'center' }}>
                  <Pil grad={t.grad} farg={BAND[t.band].txt} storlek={16} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: BAND[t.band].txt, fontVariantNumeric: 'tabular-nums' }}>{Math.round(t.ms)}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 6, textAlign: 'center' }}>
            Vind mitt på rutten i m/s, varannan timme · Källa: SMHI
          </div>
        </div>
      )}

      {oppen && (
        <div style={{ paddingBottom: 12 }}>
          {!okand && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(vind.punkter.length, 1)}, 1fr)` }}>
                {vind.punkter.map((p, i) => (
                  <div key={p.namn} style={{
                    textAlign: 'center', padding: '6px 6px 4px',
                    borderLeft: i ? '1px solid rgba(0,30,50,0.07)' : 'none',
                  }}>
                    <div style={{ fontSize: 11, color: 'var(--txt3)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.namn}</div>
                    {p.grad != null && p.ms != null ? (
                      <>
                        <div style={{ margin: '6px 0 2px' }}><Pil grad={p.grad} farg={b.txt} storlek={24} /></div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>
                          {p.kompass} {dec(p.ms)}<span style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)' }}> m/s</span>
                        </div>
                      </>
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--txt3)', padding: '8px 0' }}>–</div>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 10, textAlign: 'center' }}>
                Medelvind {dec(vind.medelMs)} m/s ({dec(vind.medelKnop)} knop)
                {vind.byarMs != null && <> · byar till {dec(vind.byarMs)} m/s</>}
              </div>
            </>
          )}
          <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 6, textAlign: 'center' }}>
            Källa: SMHI · prognos ~6 h fram · uppdateras varje halvtimme
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { ROST_TEXT, rostLageText } from '@/lib/thorkel/rost'
import type { RostFas } from '@/lib/thorkel/rostMotor'

const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'
const SAND = '#efe4cc'

function Vagor({ fas }: { fas: RostFas }) {
  const fart = fas === 'pratar' ? '1.15s' : fas === 'lyssnar' ? '1.7s' : '2.2s'
  const hojd = fas === 'pratar' ? 18 : fas === 'lyssnar' ? 14 : 10
  return (
    <svg viewBox="0 0 28 24" width={28} height={24} fill="none" stroke={SAND} strokeWidth={2.1}
      strokeLinecap="round" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      {[4, 9, 14, 19, 24].map((x, i) => (
        <path
          key={x}
          d={`M${x} ${12 - hojd / 2} v${hojd}`}
          style={{
            transformOrigin: `${x}px 12px`,
            animation: `thorkel-rostvag ${fart} ease-in-out ${i * 0.14}s infinite`,
            opacity: fas === 'kopplar' || fas === 'tanker' ? 0.7 : 1,
          }}
        />
      ))}
    </svg>
  )
}

function TangentIkon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke={SAND} strokeWidth={1.9}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="3" y="6" width="18" height="12" rx="2.2" />
      <path d="M7 10h.01M12 10h.01M17 10h.01M7 14h10" />
    </svg>
  )
}

function KryssIkon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="#fff" strokeWidth={2.2}
      strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  )
}

export default function ThorkelRostFalt({
  fas, onSkriv, onAvsluta,
}: {
  fas: RostFas
  onSkriv: () => void
  onAvsluta: () => void
}) {
  const text = rostLageText(fas)
  const [visad, setVisad] = useState(text)
  const [synlig, setSynlig] = useState(true)

  useEffect(() => {
    if (text === visad) return
    setSynlig(false)
    const timer = window.setTimeout(() => {
      setVisad(text)
      setSynlig(true)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [text, visad])

  return (
    <div
      className="thorkel-rostfalt"
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        minHeight: 48, padding: '5px 5px 5px 14px',
        borderRadius: 24, background: HAV, color: SAND,
        boxShadow: '0 8px 22px rgba(19,32,47,0.22)',
      }}
    >
      <Vagor fas={fas} />
      <span
        aria-hidden="true"
        style={{
          flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.3,
          letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          opacity: synlig ? 1 : 0, transition: 'opacity 180ms ease',
        }}
      >
        {visad}
      </span>
      <button
        type="button"
        onClick={onSkriv}
        aria-label={ROST_TEXT.skriv}
        title={ROST_TEXT.skriv}
        style={{
          width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
          background: 'rgba(239,228,204,0.14)', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <TangentIkon />
      </button>
      <button
        type="button"
        onClick={onAvsluta}
        aria-label={ROST_TEXT.avsluta}
        title={ROST_TEXT.avsluta}
        style={{
          width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
          background: 'rgba(255,255,255,0.16)', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <KryssIkon />
      </button>
      <style>{`
        @keyframes thorkel-rostvag {
          0%, 100% { transform: scaleY(0.55) }
          50% { transform: scaleY(1) }
        }
        @media (prefers-reduced-motion: reduce) {
          .thorkel-rostfalt span { transition: none }
          @keyframes thorkel-rostvag {
            0%, 100% { transform: none }
          }
        }
      `}</style>
    </div>
  )
}

'use client'

import { ROST_TEXT } from '@/lib/thorkel/rost'
import type { RostFas } from '@/lib/thorkel/rostMotor'

export type { RostFas }

const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'

function VagIkon({ aktiv, fas }: { aktiv: boolean; fas: RostFas }) {
  const fart = fas === 'pratar' ? '0.55s' : fas === 'lyssnar' ? '0.9s' : '1.3s'
  return (
    <svg viewBox="0 0 24 24" width={19} height={19} fill="none" stroke="#fff" strokeWidth={2.2}
      strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
      {[5, 9, 13, 17].map((x, i) => (
        <path
          key={x}
          d={`M${x} ${aktiv ? 8 : 10} v${aktiv ? 8 : 4}`}
          style={aktiv ? {
            transformOrigin: `${x}px 12px`,
            animation: `thorkel-vag ${fart} ease-in-out ${i * 0.12}s infinite`,
          } : undefined}
        />
      ))}
    </svg>
  )
}

export default function ThorkelRostKnapp({
  aktiv, fas, disabled, onClick,
}: {
  aktiv: boolean
  fas: RostFas
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={aktiv ? ROST_TEXT.avsluta : ROST_TEXT.knapp}
      aria-pressed={aktiv}
      title={aktiv ? ROST_TEXT.avsluta : ROST_TEXT.knapp}
      style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: aktiv ? HAV : 'rgba(30,92,130,0.12)',
        border: 'none', cursor: disabled ? 'default' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <span style={{ display: 'flex', filter: aktiv ? undefined : 'none' }}>
        {aktiv
          ? <VagIkon aktiv fas={fas} />
          : (
            <svg viewBox="0 0 24 24" width={19} height={19} fill="none" stroke="var(--sea)" strokeWidth={2.2}
              strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
              <path d="M5 10v4" /><path d="M9 7v10" /><path d="M13 4v16" /><path d="M17 8v8" /><path d="M21 11v2" />
            </svg>
          )}
      </span>
      <style>{`
        @keyframes thorkel-vag {
          0%, 100% { transform: scaleY(0.45) }
          50% { transform: scaleY(1) }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes thorkel-vag {
            0%, 100% { transform: none }
          }
        }
      `}</style>
    </button>
  )
}

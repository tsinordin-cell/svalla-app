'use client'
// Kopia av dagens ruta (före 2026-12-16), bara för före-bilder på förhandsvisningssidan.
import { useState, type CSSProperties, type ReactNode, type MouseEvent } from 'react'
import { MapPin, MessageCircle } from '@/components/icons/LucideIcons'
import { IconAnchor, IconMotorboat } from '@/components/icons/SvallaIcons'
import { BOAT_TYPES } from '@/lib/supabase'
import { PINNAR } from '@/components/RedigeraTurArk'

export default function Gammal({ onClose }: { onClose: () => void }) {
  const [location, setLocation] = useState('Test')
  const [caption, setCaption] = useState('Test')
  const [pinnar, setPinnar] = useState<number | null>(3)
  const [boatType, setBoatType] = useState('Segelbåt')
  const [isPrivate, setIsPrivate] = useState(true)
  const saving = false
  return (
        <Backdrop onClick={() => !saving && onClose()}>
          <Sheet label="Redigera tur" onClick={e => e.stopPropagation()}>
            <Handle />
            <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '0 0 18px', textAlign: 'center' }}>
              Redigera tur
            </h3>

            {/* Location */}
            <label htmlFor="trip-edit-location" style={labelStyle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={11} strokeWidth={2} /> Plats
              </span>
            </label>
            <input
              id="trip-edit-location"
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="t.ex. Sandhamn, Grinda…"
              maxLength={100}
              style={inputStyle}
            />

            {/* Caption */}
            <label htmlFor="trip-edit-caption" style={{ ...labelStyle, marginTop: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MessageCircle size={11} strokeWidth={2} /> Berätta om turen
              </span>
            </label>
            <textarea
              id="trip-edit-caption"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              placeholder="Vad hände? Vad var bäst?"
              maxLength={280}
              rows={3}
              style={{ ...inputStyle, resize: 'none', fontFamily: 'inherit' }}
            />
            <div style={{ fontSize: 10, color: 'var(--txt3)', textAlign: 'right', marginBottom: 12 }}>{caption.length}/280</div>

            {/* Pinnar */}
            <div role="group" aria-labelledby="trip-edit-pinnar-label">
              <span id="trip-edit-pinnar-label" style={labelStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <IconAnchor size={11} strokeWidth={2} /> Hur var turen?
                </span>
              </span>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {PINNAR.map(p => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPinnar(pinnar === p.value ? null : p.value)}
                  style={{
                    flex: 1, padding: '10px 4px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: pinnar === p.value
                      ? p.value === 3 ? 'var(--grad-acc)' : 'var(--grad-sea)'
                      : 'rgba(10,123,140,0.07)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    {Array.from({ length: p.anchors }).map((_, i) => (
                      <IconAnchor
                        key={i}
                        size={13}
                        style={{ color: pinnar === p.value ? '#fff' : 'var(--sea)' }}
                      />
                    ))}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: pinnar === p.value ? '#fff' : 'var(--txt3)' }}>{p.label}</span>
                </button>
              ))}
              </div>
            </div>

            {/* Boat type */}
            <div role="group" aria-labelledby="trip-edit-boat-type-label">
              <span id="trip-edit-boat-type-label" style={labelStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <IconMotorboat size={11} strokeWidth={2} /> Båttyp
                </span>
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 18 }}>
                {BOAT_TYPES.map(bt => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => setBoatType(bt === boatType ? '' : bt)}
                  style={{
                    padding: '8px 4px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
                    background: boatType === bt ? 'var(--sea-knapp)' : 'rgba(10,123,140,0.07)',
                    color: boatType === bt ? '#fff' : 'var(--txt2)',
                  }}
                >
                  {bt}
                </button>
                ))}
              </div>
            </div>

            {/* Synlighet — samma växel som på /spara */}
            <button
              type="button"
              onClick={() => setIsPrivate(v => !v)}
              // På när turen syns för alla, som SynlighetVaxel (granskningen 2026-11-22).
              role="switch"
              aria-checked={!isPrivate}
              aria-label="Synlig för alla"
              className="press-feedback"
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: 12, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', marginBottom: 18,
                background: 'var(--bg)', border: '1.5px solid rgba(10,123,140,0.15)', borderRadius: 14,
              }}
            >
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                  {isPrivate ? 'Privat tur' : 'Synlig för alla'}
                </span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--txt3)', marginTop: 2 }}>
                  {isPrivate
                    ? 'Bara du ser turen. Den visas inte i flödet eller på din profil för andra.'
                    : 'Turen visas i flödet och på din profil. Växla för att hålla den privat.'}
                </span>
              </span>
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0, width: 46, height: 26, borderRadius: 13, position: 'relative',
                  background: !isPrivate ? 'var(--sea)' : 'rgba(10,123,140,0.18)',
                  transition: 'background 0.15s ease',
                }}
              >
                <span style={{
                  position: 'absolute', top: 3, left: !isPrivate ? 23 : 3,
                  width: 20, height: 20, borderRadius: '50%', background: '#fff',
                  boxShadow: '0 1px 3px rgba(0,20,35,0.25)', transition: 'left 0.15s ease',
                }} />
              </span>
            </button>

            {/* Save */}
            <button
              onClick={() => {}}
              disabled={saving}
              className="press-feedback"
              style={{
                width: '100%', padding: '14px', borderRadius: 16, border: 'none',
                background: saving ? 'rgba(10,123,140,0.15)' : 'var(--grad-sea)',
                color: saving ? 'var(--txt3)' : '#fff', fontSize: 15, fontWeight: 600,
                cursor: saving ? 'default' : 'pointer', marginBottom: 10,
              }}
            >
              {saving ? 'Sparar…' : 'Spara ändringar'}
            </button>
            <button
              onClick={() => onClose()}
              disabled={saving}
              className="press-feedback"
              style={{
                width: '100%', padding: '13px', borderRadius: 16,
                background: 'rgba(10,123,140,0.07)', border: 'none',
                color: 'var(--txt2)', fontSize: 15, fontWeight: 700, cursor: 'pointer',
              }}
            >
              Avbryt
            </button>
          </Sheet>
        </Backdrop>
  )
}

function Backdrop({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,20,35,0.5)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  )
}

function Sheet({ onClick, children, label }: { onClick?: (e: MouseEvent<HTMLDivElement>) => void; children: ReactNode; label?: string }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClick}
      style={{
        background: 'var(--white)', borderRadius: '24px',
        padding: '20px 20px 24px',
        width: '100%', maxWidth: 480,
        margin: '0 16px',
        boxShadow: '0 -4px 40px rgba(0,20,35,0.15)',
        maxHeight: '88svh', overflowY: 'auto',
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  )
}

function Handle() {
  return <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(10,123,140,0.15)', margin: '0 auto 18px' }} />
}

const labelStyle: CSSProperties = {
  display: 'block', fontSize: 10, fontWeight: 600,
  color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px',
  marginBottom: 6,
}

const inputStyle: CSSProperties = {
  width: '100%', padding: '12px 14px', borderRadius: 14,
  border: '1.5px solid rgba(10,123,140,0.15)',
  background: 'var(--bg)', fontSize: 14, color: 'var(--txt)',
  outline: 'none', boxSizing: 'border-box', marginBottom: 4,
  fontFamily: 'inherit',
}

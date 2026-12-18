'use client'
import { useState } from 'react'

type Bild = { path: string; url: string | null }

async function posta(body: object): Promise<string | null> {
  try {
    const res = await fetch('/api/admin/agarbidrag', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    if (res.ok) return null
    const d = await res.json().catch(() => ({}))
    return d.error || 'Något gick fel'
  } catch {
    return 'Ingen kontakt med servern'
  }
}

export default function AgarBidragAtgarder({ bidragId, hanterad, bilder }: {
  bidragId: string
  hanterad: boolean
  bilder: Bild[]
}) {
  const [klar, setKlar] = useState(hanterad)
  const [publicerade, setPublicerade] = useState<Record<string, 'bild' | 'topp'>>({})
  const [upptagen, setUpptagen] = useState<string | null>(null)
  const [fel, setFel] = useState<string | null>(null)

  async function publicera(path: string, toppbild: boolean) {
    setUpptagen(path); setFel(null)
    const f = await posta({ bidragId, atgard: 'publicera', path, toppbild })
    if (f) setFel(f); else setPublicerade(p => ({ ...p, [path]: toppbild ? 'topp' : 'bild' }))
    setUpptagen(null)
  }

  async function markera() {
    setUpptagen('hanterad'); setFel(null)
    const f = await posta({ bidragId, atgard: 'hanterad' })
    if (f) setFel(f); else setKlar(true)
    setUpptagen(null)
  }

  const knapp: React.CSSProperties = {
    minHeight: 36, padding: '0 12px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer',
    border: '1.5px solid rgba(10,123,140,0.35)', background: 'transparent', color: 'var(--sea)', fontFamily: 'inherit',
  }

  return (
    <div style={{ marginTop: 12 }}>
      {bilder.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
          {bilder.map((b, i) => (
            <li key={b.path} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {b.url
                // eslint-disable-next-line @next/next/no-img-element
                ? <a href={b.url} target="_blank" rel="noopener noreferrer"><img src={b.url} alt={`Bild ${i + 1}`} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 10, display: 'block' }} /></a>
                : <div style={{ aspectRatio: '4 / 3', borderRadius: 10, background: 'rgba(10,123,140,0.08)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Kunde inte visas</div>}
              {publicerade[b.path]
                ? <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ok)' }}>{publicerade[b.path] === 'topp' ? 'Publicerad som toppbild' : 'Publicerad'}</span>
                : (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" style={knapp} disabled={!!upptagen} onClick={() => publicera(b.path, true)}>Toppbild</button>
                    <button type="button" style={knapp} disabled={!!upptagen} onClick={() => publicera(b.path, false)}>Lägg till</button>
                  </div>
                )}
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
        {klar
          ? <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ok)' }}>Hanterad</span>
          : <button type="button" style={knapp} disabled={!!upptagen} onClick={markera}>Markera som hanterad</button>}
        {fel && <span role="alert" style={{ fontSize: 12.5, color: '#b42318', fontWeight: 600 }}>{fel}</span>}
      </div>
    </div>
  )
}

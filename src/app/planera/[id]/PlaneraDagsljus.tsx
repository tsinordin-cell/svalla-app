'use client'

/**
 * PlaneraDagsljus — när solen går ner vid målet och senaste avgång per båttyp
 * för att vara framme i dagsljus. Lagt till 2026-12-10 (Tom valde punkt 9):
 * i december är det mörkt vid tre, och det avgör en tur mer än vinden ibland.
 *
 * Restiden är samma uppskattning som korten ovanför (routeTime.ts, med 15 %
 * marginal). Soltiderna är uträknade (solTider.ts), inte hämtade.
 */

import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'
import { solTider, svensktDatum, klockslag } from '@/lib/solTider'

const BATAR: Array<{ profil: BoatProfile; namn: string }> = [
  { profil: 'segel', namn: 'Segelbåt' },
  { profil: 'motor', namn: 'Motorbåt' },
  { profil: 'kajak', namn: 'Kajak' },
]

export default function PlaneraDagsljus({ routeKm, endLat, endLng, endName }: {
  routeKm: number; endLat: number; endLng: number; endName: string
}) {
  // Klockan sätts först i webbläsaren, så server och klient aldrig visar olika tider.
  const [nu, setNu] = useState<Date | null>(null)
  useEffect(() => { setNu(new Date()) }, [])
  if (!nu || !(routeKm > 0)) return null

  const idag = svensktDatum(nu)
  let sol = solTider(idag.y, idag.m, idag.d, endLat, endLng)
  let imorgon = false
  if (sol && nu > sol.ner) {
    const dag = svensktDatum(new Date(nu.getTime() + 24 * 3600 * 1000))
    sol = solTider(dag.y, dag.m, dag.d, endLat, endLng)
    imorgon = true
  }
  if (!sol) return null
  const { upp, ner } = sol

  const rader = BATAR.map(({ profil, namn }) => {
    const t = estimateTravelTime(routeKm, profil)
    const senast = new Date(ner.getTime() - (t.hours * 60 + t.minutes) * 60000)
    const varde = senast < upp
      ? 'inte i dagsljus'
      : !imorgon && senast < nu
        ? 'hinns inte idag'
        : klockslag(senast)
    return { namn, varde, ok: varde.includes(':') }
  })

  return (
    <section
      aria-label="Dagsljus vid målet"
      style={{
        background: 'var(--white)', borderRadius: 12,
        border: '1px solid rgba(10,123,140,0.1)',
        padding: '12px 14px', marginTop: -6, marginBottom: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--txt)' }}>
        <span style={{ color: '#d97706', display: 'inline-flex', flexShrink: 0 }}>
          <Icon name="sun" size={16} stroke={2} />
        </span>
        <span>
          Solen går ner <strong>{klockslag(ner)}</strong> {imorgon ? 'i morgon ' : ''}i {endName}.
        </span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--txt3)', margin: '8px 0 6px' }}>
        Avgå senast för att vara framme i dagsljus{imorgon ? ' i morgon' : ''}:
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {rader.map(r => (
          <div key={r.namn} style={{ textAlign: 'center' }}>
            <div style={{
              fontSize: 10, fontWeight: 700, color: 'var(--sea)',
              textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2,
            }}>
              {r.namn}
            </div>
            <div style={{
              fontSize: r.ok ? 15 : 12, fontWeight: r.ok ? 800 : 600,
              color: r.ok ? 'var(--txt)' : '#a4561e',
            }}>
              {r.varde}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

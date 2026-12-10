'use client'

import { useState } from 'react'
import { SEA_DATA_VERSION, SEA_DATA_SOURCE } from '@/lib/seaWaypoints-meta'

/**
 * RouteDisclaimer — juridisk + säkerhets-markering på rutt-sidor.
 *
 * Visa alltid när vi presenterar en navigerbar rutt. Detta är inte
 * frivilligt — utan tydlig disclaimer riskerar Svalla skadeståndsanspråk
 * om en användare förlitar sig på rutten och kör på grund.
 *
 * Komponenten innehåller även versionsinfo så användaren ser att rutterna
 * uppdateras kontinuerligt.
 *
 * Sedan 2026-12-10 (ruttsidan med kartan först) står kärnan på en rad,
 * "Förslag, inte navigationsanvisning. Följ sjökort.", och hela texten med
 * sjödatans version bakom "Läs mer". Texten är oförändrad.
 */
export default function RouteDisclaimer() {
  const [oppen, setOppen] = useState(false)
  return (
    <aside
      role="note"
      aria-label="Säkerhetsinformation om rutten"
      style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--txt3)', textAlign: 'center' }}
    >
      {!oppen ? (
        <p style={{ margin: 0 }}>
          Förslag, inte navigationsanvisning. Följ sjökort.{' '}
          <button
            type="button"
            onClick={() => setOppen(true)}
            style={{ all: 'unset', cursor: 'pointer', textDecoration: 'underline', fontWeight: 600 }}
          >
            Läs mer
          </button>
        </p>
      ) : (
        <div style={{ textAlign: 'left', color: 'var(--txt2)' }}>
          <div style={{ fontWeight: 700, marginBottom: 3, color: 'var(--txt)' }}>
            Rutten är ett förslag: inte en navigationsanvisning
          </div>
          <p style={{ margin: '0 0 4px' }}>
            Använd alltid uppdaterat sjökort, GPS, VHF och kontrollera väder innan
            avgång. Svalla tar inte ansvar för navigationsbeslut. Brohöjder,
            djupförhållanden och farledsändringar kan avvika.
          </p>
          <p style={{ margin: 0, fontSize: 11, color: 'var(--txt3)' }}>
            Sjödata: {SEA_DATA_VERSION} · {SEA_DATA_SOURCE}
          </p>
        </div>
      )}
    </aside>
  )
}

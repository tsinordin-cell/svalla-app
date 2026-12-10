import Icon from '@/components/Icon'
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
 */
export default function RouteDisclaimer() {
  return (
    <aside
      role="note"
      aria-label="Säkerhetsinformation om rutten"
      style={{
        // Lugnare ruttsida (2026-12-10): samma text som förut, men som en
        // lugn notering längst ner i stället för en orange ruta mitt bland
        // öarna och stoppen. Texten är oförändrad.
        borderTop: '1px solid rgba(10,123,140,0.12)',
        padding: '16px 2px 0',
        marginTop: 24,
        display: 'flex', alignItems: 'flex-start', gap: 10,
        fontSize: 12, lineHeight: 1.55, color: 'var(--txt2)',
      }}
    >
      <span style={{ flexShrink: 0, color: 'var(--txt3)', marginTop: 1 }}>
        <Icon name="compass" size={16} stroke={2} />
      </span>
      <div style={{ flex: 1 }}>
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
    </aside>
  )
}

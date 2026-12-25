import Image from 'next/image'

export interface VantandeAnnons { id: string; titel: string; pris: string; bild: string | null; datum: string }

/** Säljarens annonser som väntar på granskning. Ingen länk: annonsens sida ger 404 tills den är godkänd. */
export default function VantandeAnnonser({ annonser }: { annonser: VantandeAnnons[] }) {
  if (!annonser.length) return null
  return (
    <section style={{ marginBottom: 24 }}>
      <h2 style={{ fontSize: 12, fontWeight: 700, color: 'var(--txt3)', letterSpacing: '0.6px', textTransform: 'uppercase', margin: '0 0 8px' }}>
        Väntar på granskning
      </h2>
      <p style={{ margin: '0 0 12px', fontSize: 14, lineHeight: 1.5, color: 'var(--txt2)' }}>
        Bara du ser {annonser.length === 1 ? 'den här annonsen' : 'de här annonserna'}. Vi granskar bilder och länkar från nya säljare innan de visas för andra.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {annonser.map(a => (
          <div key={a.id} style={{ display: 'flex', gap: 12, padding: 12, background: 'var(--white)', border: '1px solid var(--hairline-strong)', borderRadius: 14 }}>
            <div style={{ position: 'relative', width: 96, height: 72, flexShrink: 0, borderRadius: 8, overflow: 'hidden', background: 'var(--bg)' }}>
              {a.bild && <Image src={a.bild} alt="" fill sizes="96px" style={{ objectFit: 'cover' }} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--acc)' }}>{a.pris}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--sea)', whiteSpace: 'nowrap' }}>Väntar</span>
              </div>
              <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600, lineHeight: 1.3, color: 'var(--txt)', overflowWrap: 'anywhere' }}>{a.titel}</div>
              <div style={{ marginTop: 4, fontSize: 12, color: 'var(--txt3)' }}>{a.datum}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

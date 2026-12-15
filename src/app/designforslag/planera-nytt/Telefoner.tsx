'use client'

const SIDOR = [
  { id: 'idag', titel: 'I dag', src: '/designforslag/planera-lista' },
  { id: '1', titel: '1. Kartan först', src: '/designforslag/planera-karta' },
  { id: '2', titel: '2. Upptäck turer', src: '/designforslag/planera-turer' },
  { id: '3', titel: '3. Läget i dag', src: '/designforslag/planera-laget' },
]

export default function Telefoner({ app, visa }: { app: boolean; visa: string | null }) {
  const sidor = visa ? SIDOR.filter(s => s.id === 'idag' || s.id === visa) : SIDOR
  function laddad(e: React.SyntheticEvent<HTMLIFrameElement>) {
    if (!app) return
    try {
      const d = e.currentTarget.contentDocument
      if (!d) return
      d.documentElement.style.setProperty('padding-top', '47px', 'important')
      const st = d.createElement('style')
      st.textContent = '.planera-flikar::before{height:47px!important}'
      d.head.appendChild(st)
    } catch { /* samma ursprung */ }
  }
  return (
    <div style={{ background: '#e9e6df', minHeight: '100vh', padding: 24, fontFamily: 'system-ui, sans-serif', color: '#13202f' }}>
      <h1 style={{ fontSize: 20, margin: '0 0 16px' }}>Planera: dagens sida och tre förslag, 390 × 844 px{app ? ', med appens statusrad' : ''}</h1>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {sidor.map(s => (
          <figure key={s.id} style={{ margin: 0 }}>
            <figcaption style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{s.titel}</figcaption>
            <iframe title={s.titel} src={s.src} onLoad={laddad}
              style={{ width: 390, height: 844, border: '1px solid rgba(0,0,0,0.15)', borderRadius: 22, background: '#fff', display: 'block' }} />
          </figure>
        ))}
      </div>
    </div>
  )
}

'use client'

/** Två telefoner bredvid varandra per rad: före (med toppraden) och efter (utan). */
export default function Jamforelse({ bredd, app, sida = null }: { bredd: number; app: boolean; sida?: string | null }) {
  const hojd = 844
  const rader: { rubrik: string; skroll: number }[] = [
    { rubrik: 'Överst', skroll: 0 },
    { rubrik: 'Skrollat 300 px', skroll: 300 },
  ]
  function laddad(e: React.SyntheticEvent<HTMLIFrameElement>, skroll: number) {
    const f = e.currentTarget
    try {
      const d = f.contentDocument
      if (d && app) {
        // Telefonens statusrad, ritad: html:s safe area-padding och banden bakom klockan.
        d.documentElement.style.setProperty('padding-top', '47px', 'important')
        const st = d.createElement('style')
        st.textContent = '.planera-flikar::before,.app-topbar--hav:not(.app-topbar--genomskinlig)::before{height:47px!important}'
        d.head.appendChild(st)
      }
      if (skroll) setTimeout(() => f.contentWindow?.scrollTo(0, skroll), 300)
    } catch { /* samma ursprung, ska inte hända */ }
  }
  return (
    <div style={{ background: '#e9e6df', minHeight: '100vh', padding: 24, fontFamily: 'system-ui, sans-serif', color: '#13202f' }}>
      <h1 style={{ fontSize: 20, margin: '0 0 4px' }}>Planera: före och efter, {bredd} px{app ? ', med appens statusrad (47 px, ritad)' : ''}</h1>
      <p style={{ margin: '0 0 20px', fontSize: 13, opacity: 0.7 }}>Vänster: i dag, med toppraden. Höger: utan toppraden.</p>
      {rader.map(r => (
        <div key={r.rubrik} data-rad={r.skroll} style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>{r.rubrik}</h2>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {(sida ? [{ t: `Efter: ${sida}`, q: '' }] : [{ t: 'Före', q: '?fore=1' }, { t: 'Efter', q: '' }]).map(v => (
              <figure key={v.t} style={{ margin: 0 }}>
                <figcaption style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>{v.t}</figcaption>
                <iframe
                  title={`${v.t} ${r.rubrik}`}
                  src={sida ?? `/designforslag/planera-lista${v.q}`}
                  onLoad={e => laddad(e, r.skroll)}
                  style={{ width: bredd, height: hojd, border: '1px solid rgba(0,0,0,0.15)', borderRadius: 18, background: '#fff', display: 'block' }}
                />
              </figure>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

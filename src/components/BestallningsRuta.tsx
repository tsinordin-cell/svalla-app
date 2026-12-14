import { bestallningFor, datumText, idagISverige, type BestallningsLage } from '@/lib/bestallning'

/**
 * Beställningsrutan (Toms ja 2026-12-14): överst bland färdsätten på öns sida och komma-dit, så att den som ska resa
 * direkt ser om resan måste beställas, senast när och var. Datan kommer från src/lib/bestallning.ts.
 * Efter tabellens sista giltighetsdag visas en neutral uppmaning i stället för gamla regler.
 */
export default function BestallningsRuta({ slug, idag, niva = 2 }: { slug: string; idag?: string; niva?: 2 | 3 }) {
  const lagen = bestallningFor(slug, idag ?? idagISverige())
  if (lagen.length === 0) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
      {lagen.map((l, i) => <Ruta key={`${l.post.linje}-${i}`} lage={l} niva={niva} />)}
    </div>
  )
}

function Ikon() {
  return (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  )
}

const etikett = { color: 'var(--txt3)', fontWeight: 600, fontSize: 14 } as const

function Ruta({ lage, niva }: { lage: BestallningsLage; niva: 2 | 3 }) {
  const p = lage.post
  const H = niva === 3 ? 'h3' : 'h2'
  const rubrikId = `bestall-${p.linje.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`
  const ram = {
    background: 'var(--white)',
    border: '1.5px solid var(--amber)',
    borderRadius: 16,
    padding: '18px 20px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 14,
  }

  if (lage.lage === 'utgangen') {
    return (
      <section aria-labelledby={rubrikId} style={ram}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Ikon />
          <H id={rubrikId} style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.3, color: 'var(--txt)' }}>
            Kontrollera om resan måste beställas
          </H>
        </div>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--txt2)' }}>
          {p.linje}: våra uppgifter om beställning gäller inte i dag. Kontrollera hos {p.operator} om turen du vill ta måste
          beställas i förväg.
        </p>
        <a href={p.operatorUrl} target="_blank" rel="noopener noreferrer" style={knapp}>
          Till {p.operator} →
        </a>
      </section>
    )
  }

  const rubrik = p.rubrik ?? (p.krav === 'alla' ? 'Alla turer måste beställas i förväg' : 'Vissa turer måste beställas i förväg')
  const utom = (p.utom ?? []).map(u => `${datumText(u.fran).replace(/ \d{4}$/, '')} till ${datumText(u.till)}`).join(' och ')
  const tel = p.telefon
  return (
    <section aria-labelledby={rubrikId} style={ram}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Ikon />
        <div>
          <H id={rubrikId} style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.3, color: 'var(--txt)' }}>{rubrik}</H>
          <div style={{ fontSize: 13, color: 'var(--txt3)', marginTop: 2 }}>{p.linje}</div>
        </div>
      </div>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: '76px minmax(0, 1fr)', rowGap: 10, columnGap: 12, fontSize: 15, lineHeight: 1.5, color: 'var(--txt)' }}>
        <dt style={etikett}>Gäller</dt>
        <dd style={{ margin: 0 }}>{p.galler}</dd>
        {/* Trafikverkets kallelse säger "tidigast … senast", så där heter raden Regel (Kontrollantens fynd 2026-12-14). */}
        <dt style={etikett}>{p.utanTabell ? 'Regel' : 'Senast'}</dt>
        <dd style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {p.senast.map(r => (
            <span key={r.kod} style={{ fontWeight: 600 }}>
              {p.senast.length > 1 ? <span style={{ fontWeight: 500, color: 'var(--txt3)' }}>Turer märkta {r.kod}: </span> : null}
              {r.text}
            </span>
          ))}
        </dd>
        <dt style={etikett}>{p.utanTabell ? 'Kontakt' : 'Beställ'}</dt>
        <dd style={{ margin: 0 }}>
          {tel ? <TelText via={p.via} telefon={tel} /> : p.via}
        </dd>
      </dl>
      {p.tabell && (
        <a href={p.tabell.url} target="_blank" rel="noopener noreferrer" style={knapp}>
          Se vilka turer i {p.tabell.namn} →
        </a>
      )}
      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'var(--txt3)' }}>
        {p.utanTabell
          ? <>Enligt {p.operator}. Kontrollerad {datumText(p.kontrollerad)}, kontrolleras igen senast {datumText(p.giltigTill)}.</>
          : <>Enligt {p.operator}s tabell som gäller {datumText(p.giltigFran)} till {datumText(p.giltigTill)}{utom ? `, utom ${utom}` : ''}. Kontrollerad {datumText(p.kontrollerad)}.</>}
      </p>
    </section>
  )
}

/** Gör telefonnumret i `via` klickbart (numret står som läsaren ska se det, tel:-länken i internationellt format). */
function TelText({ via, telefon }: { via: string; telefon: string }) {
  const m = via.match(/0\d[\d -]{5,}\d/)
  if (!m || m.index === undefined) return <>{via}</>
  return (
    <>
      {via.slice(0, m.index)}
      <a href={`tel:${telefon}`} style={{ color: 'var(--sea)', fontWeight: 600 }}>{m[0]}</a>
      {via.slice(m.index + m[0].length)}
    </>
  )
}

const knapp = {
  alignSelf: 'flex-start' as const,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  padding: '0 18px',
  borderRadius: 999,
  background: 'var(--sea-knapp)',
  color: '#fff',
  fontSize: 15,
  fontWeight: 600,
  textDecoration: 'none',
}

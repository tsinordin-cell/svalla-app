import Link from 'next/link'
import Icon from '@/components/Icon'
import ShareButton from '@/components/ShareButton'
import GuideUppskattning from '@/components/GuideUppskattning'
import { Avsnittsvy, BlockVy, Slut, Veckor, bakgrund } from './delar'
import { Bildbok, avsnittsfoto, rubrikVeckor, veckorUr, type Underlag } from './underlag'

/** A, Ösidans stil: foto överst, svaret direkt, sedan fotokort in i texten. Samma språk som /o/sandhamn. */
export default function VyA({ u }: { u: Underlag }) {
  const bok = new Bildbok()
  const topp = bok.ta('Överst på sidan', u.topp)
  const forsta = u.avsnitt[0]
  const veckor = forsta?.block.map(veckorUr).find(Boolean) ?? null
  const kort = u.avsnitt.filter(a => a !== forsta || !veckor).map(a => ({ a, foto: avsnittsfoto(a) }))
  // Varje foto en gång: samma bild på tre kort säger ingenting om vart man kommer.
  const sedda = new Set<string>()
  const unika = kort.filter(k => k.foto && !sedda.has(k.foto.url) && !!sedda.add(k.foto.url)).slice(0, 6)
  const medFoto = unika.length > 1 ? unika : []
  const utan = kort.filter(k => !medFoto.includes(k))
  return (
    <div className="gd gd-a">
      <header className={topp ? 'gd-a-topp' : 'gd-a-topp gd-utanfoto'} style={bakgrund(topp)}>
        <div className="gd-a-rad">
          <Link href={u.hem.href} className="gd-glas"><Icon name="chevronLeft" size={16} stroke={2.4} />{u.hem.text}</Link>
          <ShareButton title={u.guide.title} description={u.guide.excerpt} surface="designforslag" variant="bild" />
        </div>
        <div className="gd-a-text">
          <p className="gd-a-meta">{u.guide.category} · {u.guide.readTime}{u.guide.datum && ` · ${u.guide.datum}`}</p>
          <h1>{u.rubrik}{u.underrubrik && <small>{u.underrubrik.charAt(0).toUpperCase() + u.underrubrik.slice(1)}</small>}</h1>
          <p className="gd-a-ingress">{u.guide.excerpt}</p>
        </div>
      </header>
      <div className="gd-a-ark">
        {veckor && forsta && (
          <section id={forsta.id}>
            <h2 className="gd-h2">{forsta.rubrik}</h2>
            <Veckor veckor={veckor} />
          </section>
        )}
        <div className="gd-text"><GuideUppskattning slug={u.guide.slug} />{u.ingress.map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</div>
        {veckor && forsta && <div className="gd-text">{forsta.block.filter(b => !veckorUr(b)).map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</div>}
        <nav aria-label="Innehåll">
          <h2 className="gd-h2">{u.hem.hitta}</h2>
          {medFoto.length > 0 && (
            <div className={medFoto.length % 2 ? 'gd-valgrid gd-udda' : 'gd-valgrid'}>
              {medFoto.map(({ a, foto }) => {
                const v = rubrikVeckor(a.rubrik)
                const namn = a.rubrik.replace(/,? vecka .*$/i, '')
                return (
                  <a key={a.id} href={`#${a.id}`} className="gd-valkort" style={bakgrund(foto)}>
                    <b>{namn}</b>{v.length > 0 && <span>Vecka {v.join(' och ')}</span>}
                  </a>
                )
              })}
            </div>
          )}
          {utan.length > 0 && <div className="gd-piller">{utan.map(({ a }) => <a key={a.id} href={`#${a.id}`}>{a.rubrik}</a>)}</div>}
        </nav>
        {kort.map(({ a }) => (
          <section key={a.id} id={a.id} className="gd-avsnitt">
            <h2 className="gd-h2">{a.rubrik}</h2>
            <Avsnittsvy block={a.block} bok={bok} utanFoto={/stängt/i.test(a.rubrik)} />
          </section>
        ))}
        <Slut u={u} bok={bok} />
      </div>
    </div>
  )
}

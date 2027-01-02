import Link from 'next/link'
import Icon from '@/components/Icon'
import ShareButton from '@/components/ShareButton'
import GuideUppskattning from '@/components/GuideUppskattning'
import Foto from './Foto'
import { Avsnittsvy, BlockVy, Slut, Veckor } from './delar'
import { Bildbok, avsnittsfoto, rubrikVeckor, sidokort, veckorUr, type Underlag } from '@/lib/guide/underlag'
import './guide.css'

/** Så många rubriker visas som knappar direkt. Resten ligger bakom "Visa fler rubriker". */
const SYNLIGA = 6

/**
 * Guidesidan i ösidans stil (Toms val 2027-01-02): foto överst, svaret direkt, sedan fotokort in i texten.
 * All text kommer ur guide-content.ts och guides-data.ts. Här bestäms bara hur den visas.
 */
export default function GuideVy({ u }: { u: Underlag }) {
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
  const piller = (rad: typeof utan) => <div className="gd-piller">{rad.map(({ a }) => <a key={a.id} href={`#${a.id}`}>{a.rubrik}</a>)}</div>
  // Textavsnitten får ett foto var, aldrig samma två gånger och aldrig ett som kommer under "Fler guider".
  const visade = new Set([topp, ...medFoto.map(k => k.foto), ...u.relaterade.map(r => r.foto)].flatMap(f => (f ? [f.url] : [])))
  const bredvid = new Map(kort.map(({ a }) => {
    const k = sidokort(a, u.guide.slug, visade)
    if (k) visade.add(k.foto.url)
    return [a.id, k] as const
  }))
  return (
    <div className="gd">
      <header className={topp ? 'gd-topp' : 'gd-topp gd-utanfoto'}>
        <Foto bild={topp} storlek="topp" />
        <div className="gd-topprad">
          <Link href={u.hem.href} className="bild-knapp bild-knapp-text"><Icon name="chevronLeft" size={16} stroke={2.4} />{u.hem.text}</Link>
          <ShareButton title={u.guide.title} description={u.guide.excerpt} url={u.adress} surface="guide-hero" entityId={u.guide.slug} variant="bildtext" />
        </div>
        <div className="gd-topptext">
          <p className="gd-meta">{u.guide.category} · {u.guide.readTime}</p>
          <h1>{u.rubrik}{u.underrubrik && <><i className="gd-dolt">: </i><small>{u.underrubrik.charAt(0).toUpperCase() + u.underrubrik.slice(1)}</small></>}</h1>
          <p className="gd-ingress">{u.guide.excerpt}</p>
        </div>
      </header>
      <div className="gd-ark">
        {veckor && forsta && (
          <section id={forsta.id}>
            <h2 className="gd-h2">{forsta.rubrik}</h2>
            <Veckor veckor={veckor} />
          </section>
        )}
        <div className="gd-text"><GuideUppskattning slug={u.guide.slug} />{u.ingress.map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</div>
        {veckor && forsta && <div className="gd-text">{forsta.block.filter(b => !veckorUr(b)).map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</div>}
        {kort.length > 1 && (
          <nav aria-label="Innehåll" className="gd-hitta">
            <h2 className="gd-h2">{u.hem.hitta}</h2>
            {medFoto.length > 0 && (
              <div className={medFoto.length % 2 ? 'gd-valgrid gd-udda' : 'gd-valgrid'}>
                {medFoto.map(({ a, foto }) => {
                  const v = rubrikVeckor(a.rubrik)
                  return (
                    <a key={a.id} href={`#${a.id}`} className="gd-valkort">
                      <Foto bild={bok.ta(a.rubrik, foto)} />
                      <b>{a.rubrik.replace(/,? vecka .*$/i, '')}</b>{v.length > 0 && <span>Vecka {v.join(' och ')}</span>}
                    </a>
                  )
                })}
              </div>
            )}
            {utan.length > 0 && piller(utan.length > SYNLIGA + 1 ? utan.slice(0, SYNLIGA) : utan)}
            {utan.length > SYNLIGA + 1 && (
              <details className="gd-fleravsnitt"><summary>Visa fler rubriker</summary>{piller(utan.slice(SYNLIGA))}</details>
            )}
          </nav>
        )}
        {kort.map(({ a }) => {
          const sida = bredvid.get(a.id)
          const text = <Avsnittsvy block={a.block} bok={bok} guide={u.guide.slug} utanFoto={/stängt/i.test(a.rubrik)} />
          // Ett enda avsnitt med samma namn som guiden: rubriken står redan i fotot, så den visas bara för skärmläsare.
          const samma = kort.length === 1 && a.rubrik.trim().toLowerCase() === u.rubrik.trim().toLowerCase()
          return (
            <section key={a.id} id={a.id} className={samma ? 'gd-avsnitt gd-ensam' : 'gd-avsnitt'}>
              <h2 className={samma ? 'gd-dolt' : 'gd-h2'}>{a.rubrik}</h2>
              {sida ? (
                <div className="gd-bredvid">
                  <div>{text}</div>
                  <Link href={sida.href} className="gd-sidokort"><Foto bild={bok.ta(sida.text, sida.foto)} /><b>{sida.text}</b><Icon name="arrowRight" size={18} stroke={2.2} /></Link>
                </div>
              ) : text}
            </section>
          )
        })}
        <Slut u={u} bok={bok} />
      </div>
    </div>
  )
}

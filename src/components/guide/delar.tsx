import Link from 'next/link'
import Icon from '@/components/Icon'
import { emojiToIcon } from '@/lib/iconMap'
import FAQSection from '@/components/FAQSection'
import EmailSignup from '@/components/EmailSignup'
import BilderOchFotografer from '@/components/BilderOchFotografer'
import ShareButton from '@/components/ShareButton'
import Foto from './Foto'
import type { Block, Punkt } from '@/lib/guide/delaGuide'
import { type Bildbok, TID_PA_ON, lanknamn, oFoto, oRubrik, stalleFoto, veckorUr, type Underlag, type Vecka } from '@/lib/guide/underlag'

export function Html({ h, klass }: { h: string; klass?: string }) {
  return <span className={klass} dangerouslySetInnerHTML={{ __html: h }} />
}
/** Stor begynnelsebokstav, men aldrig på en mejladress. */
const stor = (t: string) => (/^\S+@/.test(t) ? t : t.charAt(0).toUpperCase() + t.slice(1))

/** Lovveckorna som kalenderblad: numret stort, datum och kommuner bredvid. */
export function Veckor({ veckor }: { veckor: Vecka[] }) {
  return (
    <ul className="gd-veckor">
      {veckor.map(v => (
        <li key={v.nr}>
          <span className="gd-blad"><small>Vecka</small><b>{v.nr}</b></span>
          <span className="gd-veckotext"><b>{v.datum}</b><Html h={v.kommuner} /></span>
        </li>
      ))}
    </ul>
  )
}

/** Stapeln: mörk del är kortaste besöket, ljus del är hur länge man kan stanna. Skalan är 0 till 8 timmar. */
export function Stapel({ tid }: { tid: [number, number] }) {
  const [kort, lang] = tid
  return (
    <span className="gd-stapel" aria-hidden="true">
      <i style={{ width: `${(lang / 8) * 100}%` }} />
      {kort !== lang && <b style={{ width: `${(kort / 8) * 100}%` }} />}
    </span>
  )
}

/** Förklaringen till stapeln: en mörk och en ljus prick med ord. */
export function Skala() {
  return <p className="gd-skala"><b>Tid på ön</b><span><i />Kortast</span><span className="gd-skala-lang"><i />Längst</span></p>
}

const RADIKON: Record<string, 'phone' | 'utensils'> = { 'Beställ': 'phone', 'Mat': 'utensils' }

function DagRad({ p, tid }: { p: Punkt; tid?: [number, number] }) {
  const bast = /\s*Passar bäst\.\s*$/.test(p.text)
  const text = p.text.replace(/\s*Passar bäst\.\s*$/, '')
  return (
    <li>
      <span className="gd-dag"><b>{p.ren}</b>{bast && <em>Passar bäst</em>}</span>
      {tid && <Stapel tid={tid} />}
      <Html h={text.charAt(0).toUpperCase() + text.slice(1)} />
    </li>
  )
}

/** Ett ökort: foto, namn, varifrån båten går, tiden på ön dag för dag, och sist beställning och mat. */
export function OKort({ slug, rubrik, block, bok, guide }: { slug: string; rubrik: string; block: Block[]; bok: Bildbok; guide: string }) {
  const [namn, ...rest] = rubrik.split(': ')
  const foto = bok.ta(namn ?? rubrik, oFoto(slug))
  const under = rest.join(': ')
  const tider = TID_PA_ON[guide]?.[slug] ?? {}
  return (
    <article className="gd-okort">
      <Link href={`/o/${slug}`} className="gd-okort-foto">
        <Foto bild={foto} />
        <h3><span>{namn}</span>{under && <><i className="gd-dolt">: </i><small>{under.charAt(0).toUpperCase() + under.slice(1)}</small></>}</h3>
        <span className="gd-okort-pil" aria-hidden="true"><Icon name="arrowRight" size={18} stroke={2.2} /></span>
      </Link>
      <div className="gd-okort-kropp">
        {block.map((b, i) => {
          if (b.typ !== 'lista' || !b.punkter.every(p => p.titel)) return <BlockVy key={i} b={b} bok={bok} niva={4} />
          const dagar = b.punkter.filter(p => !RADIKON[p.ren])
          const praktiskt = b.punkter.filter(p => RADIKON[p.ren])
          return (
            <div key={i}>
              {Object.keys(tider).length > 0 && <Skala />}
              <ul className="gd-dagar">{dagar.map((p, j) => <DagRad key={j} p={p} tid={tider[p.ren]} />)}</ul>
              {praktiskt.length > 0 && (
                <ul className="gd-prakt">
                  {praktiskt.map((p, j) => (
                    <li key={j}><Icon name={RADIKON[p.ren] ?? 'info'} size={20} stroke={1.8} linje /><span><b>{p.ren}: </b><Html h={p.text} /></span></li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </article>
  )
}

/** Listor där varje punkt börjar med ett namn. Ställen med eget foto får bild, övriga blir rena rader. */
function Namnlista({ punkter, bok, utanFoto, niva }: { punkter: Punkt[]; bok: Bildbok; utanFoto?: boolean; niva: Niva }) {
  const Rubrik = niva === 3 ? 'h3' : 'h4'
  const foton = punkter.map(p => {
    if (utanFoto) return null
    const namn = p.ren.split(',')[0] ?? p.ren
    if (p.lank?.startsWith('/o/')) return bok.ta(namn, oFoto(p.lank.slice(3)))
    if (bok.stallen.has(namn)) return null
    bok.stallen.add(namn)
    return bok.ta(namn, stalleFoto(namn))
  })
  // Minst hälften ska ha foto, annars blir det ett ensamt foto bland tomma kort.
  const medFoto = foton.filter(Boolean).length * 2 >= punkter.length
  return (
    <ul className={medFoto ? 'gd-stallen' : 'gd-rader'}>
      {punkter.map((p, i) => {
        // Det efter kommat är en ort bara när det börjar med stor bokstav: "Havets Hus, Lysekil".
        const m = /^(.+?), (\p{Lu}.*)$/u.exec(p.ren)
        const namn = m?.[1] ?? p.ren
        const plats = m?.[2] ? [m[2]] : []
        const f = medFoto ? foton[i] : null
        return (
          <li key={i} className={f ? 'gd-medfoto' : undefined}>
            {f && <span className="gd-stallefoto"><Foto bild={f} /></span>}
            <div>
              <Rubrik className="gd-namn">{p.lank ? <Link href={p.lank}>{namn}</Link> : namn}{plats.length > 0 && <><i className="gd-dolt">, </i><small>{plats.join(', ')}</small></>}</Rubrik>
              <p><Html h={stor(p.text)} /></p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Rubriknivån på namnen i en lista: h3 direkt under avsnittets h2, h4 under en egen h3. */
type Niva = 3 | 4
export function BlockVy({ b, bok, utanFoto, niva = 3 }: { b: Block; bok: Bildbok; utanFoto?: boolean; niva?: Niva }) {
  if (b.typ === 'p') return <p className="gd-p"><Html h={b.html} /></p>
  if (b.typ === 'h3') return <h3 className="gd-h3"><Html h={b.html} /></h3>
  if (b.typ === 'ra') return <div className="gd-ra" dangerouslySetInnerHTML={{ __html: b.html }} />
  const veckor = veckorUr(b)
  if (veckor) return <Veckor veckor={veckor} />
  if (b.punkter.every(p => p.titel)) return <Namnlista punkter={b.punkter} bok={bok} utanFoto={utanFoto} niva={niva} />
  return <ul className="gd-lista">{b.punkter.map((p, i) => <li key={i}>{p.titel && <b>{p.ren}: </b>}<Html h={p.text} /></li>)}</ul>
}

/** Ett krog- eller ställekort: foto när sajten har ett exakt, namnet som länk, och hela texten under. */
function Stallekort({ b, block, bok }: { b: Extract<Block, { typ: 'h3' }>; block: Block[]; bok: Bildbok }) {
  const namn = lanknamn(b.html)
  const rest = b.ren.replace(namn, '').replace(/^[:,\s]+/, '')
  bok.stallen.add(namn)
  const foto = bok.ta(namn, stalleFoto(namn))
  return (
    <article className="gd-stallekort">
      {foto && <Link href={b.lank ?? '#'} className="gd-stallefoto" aria-hidden="true" tabIndex={-1}><Foto bild={foto} /></Link>}
      <div>
        <h3><Link href={b.lank ?? '#'}>{namn}</Link>{rest && <small>{rest.charAt(0).toUpperCase() + rest.slice(1)}</small>}</h3>
        {block.map((x, i) => <BlockVy key={i} b={x} bok={bok} niva={4} />)}
      </div>
    </article>
  )
}

/** Avsnittets block, där varje ö-rubrik med sina rader blir ett ökort. Öar i följd ligger i samma rutnät. */
export function Avsnittsvy({ block, bok, guide, utanFoto }: { block: Block[]; bok: Bildbok; guide: string; utanFoto?: boolean }) {
  let niva: Niva = 3
  const ut: React.ReactNode[] = []
  let oar: React.ReactNode[] = []
  let stallen: React.ReactNode[] = []
  const tom = (k: number) => { if (stallen.length) { ut.push(<div className="gd-stallerad" key={`s${k}`}>{stallen}</div>); stallen = [] } if (oar.length) { ut.push(<div className="gd-oar" key={`o${k}`}>{oar}</div>); oar = [] } }
  for (let i = 0; i < block.length; i++) {
    const b = block[i]
    if (!b) continue
    const oslug = oRubrik(b, block[i + 1])
    if (b.typ === 'h3' && oslug) {
      let j = i + 1
      while (j < block.length && block[j]?.typ !== 'h3') j++
      oar.push(<OKort key={i} slug={oslug} rubrik={b.ren} block={block.slice(i + 1, j)} bok={bok} guide={guide} />)
      i = j - 1
      continue
    }
    if (b.typ === 'h3' && b.lank?.startsWith('/upptack/') && b.html.trim().startsWith('<a')) {
      let j = i + 1
      while (j < block.length && block[j]?.typ !== 'h3') j++
      stallen.push(<Stallekort key={i} b={b} block={block.slice(i + 1, j)} bok={bok} />)
      i = j - 1
      continue
    }
    tom(i)
    if (b.typ === 'h3') niva = 4
    ut.push(<BlockVy key={i} b={b} bok={bok} utanFoto={utanFoto} niva={niva} />)
  }
  tom(block.length)
  return <>{ut}</>
}

/** Sidans slut: grannguider i säsongen, frågor, öarna, fler guider med foto, dela, nyhetsbrevet och fotograferna. */
export function Slut({ u, bok }: { u: Underlag; bok: Bildbok }) {
  for (const r of u.relaterade) bok.ta(r.titel, r.foto)
  return (
    <div className="gd-slut">
      {u.grannar.length > 0 && (
        <nav aria-label="Genom säsongen" className="gd-grannar">
          {u.grannar.map(l => <Link key={l.href} href={l.href}><small>{l.etikett}</small><b>{l.titel}</b></Link>)}
        </nav>
      )}
      {u.faq.length > 0 && <div className="gd-faq"><FAQSection items={u.faq} schemaUrl={u.adress} /></div>}
      {u.vidare.lankar.length > 0 && (
        <>
          <h2 className="gd-h2">{u.vidare.rubrik}</h2>
          <div className="gd-vidare">
            {u.vidare.lankar.map(l => <Link key={l.href} href={l.href}>{l.foto && <i><Foto bild={bok.ta(l.text, l.foto)} storlek="liten" /></i>}{l.text}</Link>)}
          </div>
        </>
      )}
      <h2 className="gd-h2">{u.hem.fler}</h2>
      <div className="gd-fler">
        {u.relaterade.map(r => (
          <Link key={r.href} href={r.href} className={r.foto ? 'gd-flerkort' : 'gd-flerkort gd-flerkort-ljus'}>
            {r.foto ? <Foto bild={r.foto} /> : <Icon name={emojiToIcon(r.emoji)} size={28} />}
            <b>{r.titel}</b><small>{r.readTime}</small>
          </Link>
        ))}
      </div>
      <div className="gd-knappar">
        <Link href={u.hem.href}>{u.hem.alla}</Link>
        <ShareButton title={u.guide.title} description={u.guide.excerpt} url={u.adress} surface="guide-page" entityId={u.guide.slug} variant="ljus" etikett={u.hem.dela} />
      </div>
      <div className="gd-brev">
        <EmailSignup source={`guide-${u.guide.slug}-bottom`} variant="inline" title="Få nya guider som denna i inkorgen" description="Nya guider om skärgårdsöar och insidertips du inte hittar på TripAdvisor. Gratis." buttonLabel="Skriv upp mig" />
      </div>
      <BilderOchFotografer bilder={bok.rader} ort="skärgården" />
    </div>
  )
}

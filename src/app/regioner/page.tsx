import type { Metadata } from 'next'
import Link from 'next/link'
import SidHuvud from '@/components/SidHuvud'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { bildFor } from '@/lib/omraden'
import { RadKort, Fotokrediter, ListRubrik, KORT_CSS, type KortBild } from '@/components/SvallaKort'

/**
 * Foton som sidan annars hämtar från Wikimedia, sparade under public/regioner
 * så webbläsaren inte anropar Wikimedia innan cookievalet.
 * Fotograf, licens, beskärning och länk till Commons är oförändrade.
 */
const SPEGLAD_BILD: Record<string, string> = {
  'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/LemlandReefs.jpg/500px-LemlandReefs.jpg': '/regioner/lemland-reefs.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/9/96/Kl%C3%A4desholmen1.jpg': '/regioner/kladesholmen.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/5/5b/Vinga.jpg': '/regioner/vinga.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Nidingen_-_KMB_-_16000700003133.jpg/500px-Nidingen_-_KMB_-_16000700003133.jpg': '/regioner/nidingen.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Sandhamn_Island_-_typical_street_view_with_a_midsommarst%C3%A5ng_or_Midsummer_Pole..jpg/1280px-Sandhamn_Island_-_typical_street_view_with_a_midsommarst%C3%A5ng_or_Midsummer_Pole..jpg': '/regioner/sandhamn.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Excursion_to_Stora_Karls%C3%B6.jpg/1280px-Excursion_to_Stora_Karls%C3%B6.jpg': '/regioner/stora-karlso.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/0012R%C3%A5g%C3%B6.jpg/1280px-0012R%C3%A5g%C3%B6.jpg': '/regioner/rago.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Br%C3%A4nn%C3%B6_%2C_husIMG_7236_%2B.JPG/1280px-Br%C3%A4nn%C3%B6_%2C_husIMG_7236_%2B.JPG': '/regioner/branno.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/HanoFyr20150724-10.JPG/1280px-HanoFyr20150724-10.JPG': '/regioner/hano.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/09A_Sandvikens_forna_fiskel%C3%A4ge_p%C3%A5_norra_Ulv%C3%B6n.jpg/1280px-09A_Sandvikens_forna_fiskel%C3%A4ge_p%C3%A5_norra_Ulv%C3%B6n.jpg': '/regioner/ulvon.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Kungsh%C3%B6garna_Adels%C3%B6_48_4_September_2013_04.jpg/1280px-Kungsh%C3%B6garna_Adels%C3%B6_48_4_September_2013_04.jpg': '/regioner/adelso.jpg',
}

function bildPaVarSida(bild: KortBild): KortBild {
  const url = SPEGLAD_BILD[bild.url]
  return url ? { ...bild, url } : bild
}

/**
 * FÖRHANDSVISNING 2026-11-19: översikten bakom menypunkten Regioner.
 * Regionerna är grupperade efter de fyra kusterna, samma indelning som menyn.
 * Fem delar, samma som kartan på startsidan: fyra kuster och de stora sjöarna. Åland under Ostkusten.
 * Antal öar och foton räknas ur island-data och obilder.generated. Tre regioner saknar
 * öfoto i obilder och har ett eget fritt foto från Wikimedia Commons (fotograf och licens visas).
 */
export const metadata: Metadata = {
  title: 'Regioner: Sveriges skärgårdar och kuster',
  alternates: { canonical: 'https://svalla.se/regioner' },
  description: 'Alla regioner på Svalla, från Höga Kusten till Bohuslän och Blekinge, med öar, guider, krogar, boende och gästhamnar per region.',
}

type Region = { namn: string; href: string; etiketter: string[]; bildSlug?: string; bildEtiketter?: string[]; egenBild?: KortBild & { motiv: string } }
type Kust = { kust: string; regioner: Region[] }

const KUSTER: Kust[] = [
  { kust: 'Ostkusten', regioner: [
    { namn: 'Stockholms skärgård', href: '/stockholms-skargard', etiketter: ['Innerskärgården', 'Norra skärgården', 'Norra ytterskärgården', 'Mellersta skärgården', 'Mellersta ytterskärgården', 'Södra skärgården', 'Södra ytterskärgården', 'Roslagen'] },
    // Foto: https://commons.wikimedia.org/wiki/File:LemlandReefs.jpg (Clem23, CC BY-SA 3.0), skär vid Lemland på Åland.
    { namn: 'Åland', href: '/aland', etiketter: [], egenBild: { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/LemlandReefs.jpg/500px-LemlandReefs.jpg', fotograf: 'Clem23', licens: 'CC BY-SA 3.0', kalla: 'https://commons.wikimedia.org/wiki/File:LemlandReefs.jpg', motiv: 'skär vid Lemland' } },
    { namn: 'Gotland', href: '/gotland', etiketter: ['Gotland'] },
    { namn: 'Öland', href: '/oland', etiketter: ['Öland', 'Kalmarsund', 'Kalmar läns skärgård'] },
  ] },
  { kust: 'Västkusten', regioner: [
    { namn: 'Bohuslän', href: '/bohuslan', etiketter: ['Bohuslän'], bildSlug: 'kladesholmen' },
    { namn: 'Göteborgs skärgård', href: '/goteborg-skargard', etiketter: ['Göteborgs norra skärgård', 'Göteborgs skärgård', 'Göteborgs södra skärgård'] },
    // Foto: https://commons.wikimedia.org/wiki/File:Nidingen_-_KMB_-_16000700003133.jpg (Jan Norrman, Riksantikvarieämbetet, CC BY 2.5), Nidingen i Kungsbacka kommun.
    { namn: 'Halland', href: '/halland', etiketter: ['Hallands skärgård'], egenBild: { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Nidingen_-_KMB_-_16000700003133.jpg/500px-Nidingen_-_KMB_-_16000700003133.jpg', fotograf: 'Jan Norrman', licens: 'CC BY 2.5', kalla: 'https://commons.wikimedia.org/wiki/File:Nidingen_-_KMB_-_16000700003133.jpg', motiv: 'Nidingen' } },
    { namn: 'Västerhavet', href: '/vasterhav', etiketter: [], bildEtiketter: ['Göteborgs södra skärgård', 'Göteborgs norra skärgård', 'Göteborgs skärgård', 'Bohuslän'] },
  ] },
  { kust: 'Sydkusten', regioner: [
    { namn: 'Blekinge skärgård', href: '/blekinge-skargard', etiketter: ['Blekinge'], bildSlug: 'hano' },
  ] },
  { kust: 'Norrlandskusten', regioner: [
    { namn: 'Höga Kusten', href: '/hoga-kusten', etiketter: ['Höga Kusten'] },
  ] },
  { kust: 'Insjöarna', regioner: [
    { namn: 'Mälaren', href: '/malaren', etiketter: ['Mälaren'] },
  ] },
]

/** Ankare som kartan på startsidan länkar till, t.ex. /regioner#vastkusten. */
const ANKARE: Record<string, string> = { Ostkusten: 'ostkusten', Västkusten: 'vastkusten', Sydkusten: 'sydkusten', Norrlandskusten: 'norrlandskusten', Insjöarna: 'insjoarna' }

export default function RegionerPage() {
  const anvanda = new Set<string>()
  const grupper = KUSTER.map(k => ({
    kust: k.kust,
    rader: k.regioner.map(r => {
      const oar = ALL_ISLANDS.filter(i => i.regionLabel && r.etiketter.includes(i.regionLabel))
      let bild: KortBild | undefined
      let motiv = ''
      if (r.egenBild) { bild = r.egenBild; motiv = r.egenBild.motiv }
      else {
        const kandidater = r.bildEtiketter ? ALL_ISLANDS.filter(i => i.regionLabel && r.bildEtiketter!.includes(i.regionLabel)) : oar
        const forsta = (r.bildSlug && kandidater.find(o => o.slug === r.bildSlug))
          || kandidater.find(o => { const b = bildFor(o.slug, o.name); return b && !anvanda.has(b.url) })
        const b = forsta ? bildFor(forsta.slug, forsta.name) : undefined
        if (b && forsta) { bild = b; motiv = forsta.name }
      }
      if (bild) anvanda.add(bild.url)
      return { ...r, antal: oar.length, bild: bild ? bildPaVarSida(bild) : bild, motiv }
    }),
  }))
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <style>{KORT_CSS}</style>
      <SidHuvud />
      <div style={{ background: 'var(--grad-sea-hero)', padding: '56px 24px 64px', color: '#fff' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <nav aria-label="Brödsmulor" style={{ fontSize: 13, marginBottom: 16, color: 'rgba(255,255,255,0.8)', display: 'flex', gap: 6 }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Hem</Link><span aria-hidden>›</span><span style={{ color: '#fff', fontWeight: 600 }}>Regioner</span>
          </nav>
          <h1 style={{ fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700, margin: '0 0 12px', lineHeight: 1.05, fontFamily: "'Playfair Display', Georgia, serif", letterSpacing: '-0.5px' }}>
            Sveriges skärgårdar <em style={{ color: '#f4b06a', fontStyle: 'italic' }}>på en sida</em>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: 16, margin: 0, maxWidth: 620, lineHeight: 1.55 }}>
            Fyra kuster och de stora sjöarna. Välj en region, så finns öar, guider, gästhamnar, krogar och boende samlade där.
          </p>
        </div>
      </div>
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '40px 16px 64px' }}>
        {grupper.map(g => (
          <section key={g.kust} id={ANKARE[g.kust]} style={{ marginBottom: 36, scrollMarginTop: 90 }}>
            <ListRubrik titel={g.kust} antal={g.rader.length} enhet={g.rader.length === 1 ? 'region' : 'regioner'} />
            <div className="sk-grid">
              {g.rader.map(r => (
                <RadKort key={r.href} href={r.href} titel={r.namn} text={r.antal > 0 ? `${r.antal} ${r.antal === 1 ? 'ösida' : 'ösidor'} på Svalla` : 'Regionsida'} bild={r.bild} />
              ))}
            </div>
            <Fotokrediter poster={g.rader.map(r => ({ namn: r.motiv && r.motiv !== r.namn ? `${r.namn} (${r.motiv})` : r.namn, bild: r.bild }))} />
          </section>
        ))}
      </main>
    </div>
  )
}

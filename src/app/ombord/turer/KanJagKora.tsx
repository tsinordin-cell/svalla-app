'use client'

/**
 * Får jag köra turister? Kraven för den som tar betalt, efter båt och fart.
 * KÄLLA: Transportstyrelsen, If och Skatteverket. Läst 2026-12-30. Underlag, inte juridisk rådgivning.
 */
import { useState } from 'react'
import Icon from '@/components/Icon'

const TS = 'https://www.transportstyrelsen.se/'
const START = `${TS}sv/sjofart/fartyg/tillsyn-besiktning-och-egenkontroll-av-fartyg-och-rederier/egenkontroll-av-fartyg-i-nationell-sjofart/starta-ny-verksamhet/`
const TOLV = `${TS}sv/sjofart/fartyg/fartygstyper-och-konstruktion/fartyg-med-upp-till-12-passagerare/`
const SMA = `${TS}globalassets/global/sjofart/ombordanstallda/bemanning/yrkesmassig-tjanstgoring-pa-mindre-fartyg-i-inre-fart.pdf`

type Langd = 'under5' | '5till6' | 'over6'
type Krav = [namn: string, text: string, url: string, kalla: string]
const LANGDER: Array<[Langd, string]> = [['under5', 'Under 5 m'], ['5till6', '5 till 6 m'], ['over6', 'Från 6 m']]

export default function KanJagKora() {
  const [langd, setLangd] = useState<Langd>('over6')
  const [snabb, setSnabb] = useState(false)
  const [fler, setFler] = useState(false)
  const krav: Krav[] = fler
    ? [['Över 12 passagerare', 'Då gäller andra regler än för små båtar. Det ryms inte i det här förslaget.', TOLV, 'Transportstyrelsen']]
    : [
      langd === 'over6'
        ? ['Behörighet', 'Lägst skepparexamen eller fartygsbefäl klass VIII. Gäller mindre båtar i inre fart.', TOLV, 'Transportstyrelsen']
        : ['Behörighet', 'Inget formellt krav under 6 meter. Vi föreslår att Svalla ändå kräver det.', SMA, 'Transportstyrelsen'],
      ['Läkarintyg', 'Krävs när man kör yrkesmässigt, oavsett hur lång båten är.', SMA, 'Transportstyrelsen'],
      langd === 'under5'
        ? ['Egenkontroll', 'Ägaren kontrollerar och rapporterar att båten uppfyller kraven.', START, 'Transportstyrelsen']
        : ['Registrering och egenkontroll', 'Båten registreras, och ägaren kontrollerar och rapporterar att den uppfyller kraven.', START, 'Transportstyrelsen'],
      ...(snabb ? [['Snabb båt', 'Särskild utbildning för den som kör, när båten gör 35 knop eller mer.', TOLV, 'Transportstyrelsen'] satisfies Krav] : []),
      ['Försäkring', 'En vanlig båtförsäkring kan sakna skydd. Ifs gäller till exempel inte i förvärvsverksamhet.', 'https://www.if.se/globalassets/se/dokument/privat/batforsakring-villkor.pdf', 'Ifs villkor'],
      ['Skatt', 'Plattformen ska normalt anmäla sig och rapportera förarnas ersättning till Skatteverket.', 'https://www.skatteverket.se/plattformsekonomi', 'Skatteverket'],
    ]
  return (
    <>
      <div className="ob-val">
        <Val namn="Hur lång är båten?" varde={langd} satt={setLangd} alt={LANGDER} />
        <Val namn="Gör den 35 knop eller mer?" varde={snabb ? 'ja' : 'nej'} satt={v => setSnabb(v === 'ja')} alt={[['nej', 'Nej'], ['ja', 'Ja']]} />
        <Val namn="Hur många passagerare?" varde={fler ? 'fler' : 'tolv'} satt={v => setFler(v === 'fler')} alt={[['tolv', 'Högst 12'], ['fler', 'Fler än 12']]} />
      </div>
      <ul className="ob-krav" aria-live="polite">
        {krav.map(([namn, text, url, kalla]) => (
          <li key={namn}><Icon name="check" size={20} stroke={2.6} linje /><div><strong>{namn}</strong>{text} <a href={url} target="_blank" rel="noopener noreferrer">{kalla}</a></div></li>
        ))}
      </ul>
    </>
  )
}

function Val<V extends string>({ namn, varde, satt, alt }: { namn: string; varde: V; satt: (v: V) => void; alt: Array<[V, string]> }) {
  return (
    <div role="group" aria-label={namn}><p>{namn}</p>
      <div className="ob-seg">{alt.map(([v, t]) => <button key={v} type="button" aria-pressed={v === varde} onClick={() => satt(v)}>{t}</button>)}</div>
    </div>
  )
}

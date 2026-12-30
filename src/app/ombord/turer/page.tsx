import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import Flikar from '../Flikar'
import { OB_CSS } from '../stil'
import KanJagKora from './KanJagKora'

/** Förslag 2026-12-30. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Guidade turer med lokala skeppare',
  description: 'Skepparen kör, Thorkel berättar. Ett förslag på guidade turer i små båtar.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/turer' },
}

const SKILLNAD = [
  ['Man köper', 'Att komma fram', 'En upplevelse med början och slut'],
  ['Vägen', 'Den snabbaste', 'Den med flest historier'],
  ['Skepparen', 'Kör', 'Kör och bjuder på sin egen skärgård'],
] as const

const STEG = [
  ['Skepparen visar sina papper', 'Behörighet, läkarintyg, försäkring och båtens registrering. Ingen syns på Svalla innan allt är kontrollerat.'],
  ['Vi väljer en slinga ihop', 'Vatten som skepparen kan utan och innan, och platser där Thorkel har något att berätta.'],
  ['Gästen bokar en tid', 'Högst 12 gäster, fast pris och tydligt vad som ingår.'],
  ['Skepparen kör, Thorkel berättar', 'Han känner av var båten är. Skepparen behöver inte vara guide, men får gärna fylla i med egna minnen.'],
] as const

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div className="ob ob-iden">
      <style>{OB_CSS}</style>
      <div className="ob-iden-topp">
        <div className="ob-glas">
          <Link href="/ombord/iden" prefetch={false} className="ob-rund" aria-label="Till idén"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
          <Flikar vald="iden" />
        </div>
        <div className="ob-hav" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ob-hav-sol" src="/kreativ/scen-sol.webp" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ob-hav-o" src="/kreativ/scen-o.webp" alt="" />
          <span className="ob-hav-vag" />
          <div className="ob-hav-bat"><div className="ob-gung">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kreativ/scen-eka.webp" alt="" style={{ objectFit: 'contain' }} /></div></div>
          <span className="ob-hav-vag ob-hav-vag-2" />
        </div>
      </div>
      <div className="ob-iden-text">
        <div className="ob-topp">
          <span className="ob-figur"><ThorkelAvatar size={60} priority /></span>
          <div><h1>Skepparen kör, Thorkel berättar</h1><p className="ob-under">Guidade turer i små båtar, med folk som kan sitt vatten</p></div>
        </div>
        <div className="ob-smal">
          <h2>En tur är inte en skjuts</h2>
          <table className="ob-par">
            <thead><tr><td /><th scope="col">Skjuts</th><th scope="col">Guidad tur</th></tr></thead>
            <tbody>{SKILLNAD.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
          </table>
          <h2>Så går det till</h2>
          <ol className="ob-steg">{STEG.map(([a, b]) => <li key={a}><span><strong>{a}</strong><br />{b}</span></li>)}</ol>
          <Link href="/ombord/egen" prefetch={false} className="ob-start" style={{ textDecoration: 'none' }}>Prova Thorkel utan linje<Icon name="arrowRight" size={18} stroke={2.4} /></Link>
          <h2>Får jag köra turister med min båt?</h2>
          <p className="ob-text" style={{ minHeight: 0 }}>Inte med en vanlig fritidsbåt som den är. När man tar betalt av passagerare gäller andra regler. Välj din båt, så ser du vad som krävs.</p>
          <KanJagKora />
          <p className="ob-fin">Förslag från Svalla. Inga skeppare är med än, och inget går att boka. Listan är ett underlag och inte juridisk rådgivning. Fråga Transportstyrelsen innan du börjar. Läst 30 december 2026.</p>
        </div>
      </div>
    </div>
  )
}

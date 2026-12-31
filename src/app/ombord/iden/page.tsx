import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import Flikar from '../Flikar'
import Koder from '../Koder'
import { OB_CSS } from '../stil'

/** Förslag 2026-12-29. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel ombord, idén',
  description: 'Så hänger Thorkel på kartan, på båten och på bryggan ihop. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/iden' },
}

const DELAR = [
  { ikon: 'map', namn: 'Thorkel på varje ö', vem: 'Max idé', text: 'Zooma in på en ö i kartan eller reseplaneraren, så står Thorkel där. Ett tryck ger enklaste vägen dit och en kort historia.', lank: ['/ombord/oar', 'Prova på öarna'] },
  { ikon: 'ship', namn: 'Guiden ombord', vem: 'Max idé', text: 'Skanna en QR kod på ryggstödet, landgången eller biljetten. Thorkel berättar om det som åker förbi, i takt med båten, och är tyst emellan. Svenska, engelska och tyska finns redan i förslaget.', lank: ['/ombord', 'Åk provturen'] },
  { ikon: 'pin', namn: 'Koden på bryggan', vem: 'Claes idé', text: 'Samma kod på anslagstavlan vid bryggan, för den som missade den på båten. Den som kliver i land får öns historia direkt.', lank: ['/ombord/grinda', 'Kliv i land på Grinda'] },
  { ikon: 'tag', namn: 'Tre annonser per ö', vem: 'Claes idé', text: 'När Thorkel har berättat om ön säger han vad man kan boka där: hyra kajak, gå en guidad tur eller basta på en flotte. Tre platser per ö, tydligt märkta som annons.', lank: ['/ombord/grinda', 'Se hur det ser ut'] },
  { ikon: 'sailboat', namn: 'I vilken båt som helst', vem: 'Max idé', text: 'Ingen linje och ingen tidtabell. Thorkel känner av var du är och vart du är på väg. För egna båtar, hyrbåtar och båttaxi.', lank: ['/ombord/egen', 'Prova i egen båt'] },
  { ikon: 'compass', namn: 'Guidade turer', vem: 'Max idé', text: 'Lokala skeppare med rätt papper kör, och Thorkel berättar. En upplevelse, inte en skjuts.', lank: ['/ombord/turer', 'Se förslaget'] },
  { ikon: 'child', namn: 'Barnen spanar', vem: 'Lärt av andra', text: 'Ett eget spår med korta historier och något att leta efter på varje plats. Den som ser det får en stämpel.', lank: ['/ombord', 'Välj Barn och starta'] },
  { ikon: 'ship', namn: 'Resan 1719', vem: 'Max idé', text: 'Samma båt till Sandhamn, men sommaren då ryssarna brände skärgården. För den som vill höra mer, från 12 år.', lank: ['/ombord?l=resan1719', 'Res till 1719'] },
  { ikon: 'flag', namn: 'Skärgårdspasset', vem: 'Claes idé', text: 'Stämplarna följer med från resa till resa. Från landkrabba till skeppare, och en anledning att åka nästa linje också.', lank: ['/ombord', 'Börja samla'] },
  { ikon: 'users', namn: 'Lyssna ihop', vem: 'Lärt av andra', text: 'En startar, de andra skannar koden. Då berättar Thorkel samma sak i allas hörlurar samtidigt.', lank: ['/ombord', 'Starta en gemensam tur'] },
  { ikon: 'lifebuoy', namn: 'När tekniken strular', vem: 'Lärt av andra', text: 'Rösterna sparas i telefonen och hörs utan täckning, även med låst skärm. Tappar telefonen sin position följer Thorkel tidtabellen. Nästa steg: en enda telefon hos besättningen styr alla, så att ingen passagerare behöver dela sin position.', lank: ['/ombord/ficka', 'Prova med telefonen i fickan'] },
  { ikon: 'handshake', namn: 'Vem betalar', vem: 'Max och Claes', text: 'Båtbolag kan hyra guiden till sina linjer. Företag på öarna kan köpa annonsplatserna. För den som åker är det gratis.', lank: null },
] as const

const STEG = ['Välj en linje: Strömkajen till Vaxholm', 'Åk den med telefonen och kolla att Thorkel berättar på rätt ställe', 'Visa den för ett båtbolag', 'Sätt upp den första koden']

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div className="ob ob-iden">
      <style>{OB_CSS}</style>
      <div className="ob-iden-topp">
        <div className="ob-glas">
          <Link href="/" prefetch={false} className="ob-rund" aria-label="Till startsidan"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
          <Flikar vald="iden" />
        </div>
        <div className="ob-hav" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ob-hav-sol" src="/kreativ/scen-sol.webp" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ob-hav-o" src="/kreativ/scen-o.webp" alt="" />
          <span className="ob-hav-vag" />
          <div className="ob-hav-bat"><div className="ob-gung"><b /><b /><b />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kreativ/scen-angbat.webp" alt="" /></div></div>
          <span className="ob-hav-vag ob-hav-vag-2" />
        </div>
      </div>
      <div className="ob-iden-text">
        <div className="ob-topp">
          <span className="ob-figur"><ThorkelAvatar size={60} priority /></span>
          <div><h1>Skärgården berättar</h1><p className="ob-under">En guide på kartan, på båten och på bryggan</p></div>
        </div>
        <div className="ob-iden-kort">
          {DELAR.map(d => (
            <section key={d.namn} className="ob-ide">
              <header><span className="ob-ikon"><Icon name={d.ikon} size={34} malad /></span><div><h2>{d.namn}</h2><small>{d.vem}</small></div></header>
              <p>{d.text}</p>
              {d.lank && <Link href={d.lank[0]} prefetch={false} className="ob-lank">{d.lank[1]}<Icon name="arrowRight" size={16} stroke={2.4} /></Link>}
            </section>
          ))}
        </div>
        <h2>En kod för varje plats</h2>
        <p className="ob-under">Koderna fungerar här i förslaget. Varje kod räknas för sig, så att vi ser var folk skannar.</p>
        <Koder />
        <h2>Så börjar vi</h2>
        <ol className="ob-steg">{STEG.map(s => <li key={s}>{s}</li>)}</ol>
        <p className="ob-fin">Förslag från Svalla. Inget båtbolag och inget företag är med än. Thorkels röst är gjord med AI.</p>
      </div>
    </div>
  )
}

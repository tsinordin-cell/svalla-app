import Image from 'next/image'
import Icon from '@/components/Icon'
import { YRKE_IKON, bildRad, ikonYrke } from '@/lib/hantverkarBild'
import {
  synligaYrken, visadEpost, YRKE_ETIKETT,
  type Hantverkare, type Kallniva, type Yrke,
} from '@/app/o/hantverkare-data'
import './hantverkarkort.css'

/**
 * HantverkarKort — en företagspost, med sin källa synlig.
 *
 * Den bärande regeln: kortet påstår aldrig mer än vi vet. Varje post visar
 * varifrån uppgiften kommer och vilket datum vi läste den, och ingen post får
 * en grön markering utan att en människa faktiskt pratat med företaget.
 *
 * Bakgrund: kontrollen av Möjas tretton företag mot deras egna webbplatser
 * 2026-09-22 gav sju fel — fem placerade på fel ö, ett med två olika
 * telefonnummer på sin egen sida, en död länk och en sida från 2014. Utan
 * källraden hade besökaren inte haft en chans att bedöma något av det.
 *
 * Utseendet är förslag 1, Firmaskylten (Toms val 2026-12-28): företagets logga
 * till vänster, eller en ikon för yrket när logga saknas, och bilden bara när
 * företaget har skickat en. Listan ska se hel ut även när ingen har gjort det.
 */

const KALL_TEXT: Record<Kallniva, string> = {
  'egen-sajt': 'Enligt företagets egen webbplats',
  forening: 'Enligt öns företagarförening',
  register: 'Enligt kommunens näringslivsregister',
  elregister: 'Enligt Elsäkerhetsverkets register',
}

function skrivDatum(iso: string): string {
  const [ar, man, dag] = iso.split('-')
  const manader = ['januari', 'februari', 'mars', 'april', 'maj', 'juni',
    'juli', 'augusti', 'september', 'oktober', 'november', 'december']
  const m = manader[Number(man) - 1]
  return m ? `${Number(dag)} ${m} ${ar}` : iso
}

/**
 * Nås ön med bil eller buss utan båt eller färja? Då kör ingen "hit med båt":
 * Vaxholm har fast landsförbindelse (2026-11-02, mall-0074–0075 omarbete).
 * Färdsätt som bara tar en till hamnen ("Bil till Långedrag", "Buss från Göteborg")
 * eller börjar med flyg räknas inte.
 */
export function nasUtanBat(gettingThere: { method: string; desc: string }[], namn = ''): boolean {
  // En bro eller fast förbindelse i beskrivningen väger tyngre än att färjor också nämns
  // (Orust: "Fasta broförbindelser finns åt båda hållen, och dessutom två färjelinjer").
  // Ett färjeläge med ortens eget namn är en hållplats på orten, ingen överfart: bussen till Furusund
  // stannar vid "Furusunds färjeläge" (2026-11-03, mall-0166 omarbete 3). Yxlans och Tynningös bussar
  // går över med färjan från ett annat färjeläge och räknas fortfarande som färja.
  const namnRe = namn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const egetFarjelage = namn ? new RegExp(`${namnRe}s? färjeläge[a-zåäö]*`, 'gi') : null
  return gettingThere.some(t => /bil|buss/i.test(t.method) && !/ till | från |flyg|båt|färj/i.test(t.method)
    && (/broförbindelse|landsförbindelse|vägförbindelse|bron\b|broarna/i.test(t.desc) || !/båt|färj|bilfri/i.test(egetFarjelage ? t.desc.replace(egetFarjelage, '') : t.desc)))
}

export default function HantverkarKort({ h, oSlug, utanBat = false, behov, visaBild = true }: {
  h: Hantverkare
  oSlug?: string
  utanBat?: boolean
  /** Yrkena i listan som kortet står i, så att ikonen visar rätt yrke. */
  behov?: Yrke[]
  /** Falskt när samma företag redan visats med bild högre upp på sidan. */
  visaBild?: boolean
}) {
  const yrken = synligaYrken(h)
  // GDPR alt 1: namngivna mejladresser visas aldrig (2026-12-01, kort 217201d7).
  const epost = visadEpost(h)
  // Grönt märke bara när en människa ringt, dvs. när verifierad är ett objekt (2026-11-02, mall-0071).
  const uppringd = typeof h.verifierad === 'object' && h.verifierad !== null
  const bild = visaBild ? h.bild : undefined
  const yrke = ikonYrke(yrken, behov)
  const fran = bildRad(Boolean(bild), Boolean(h.logga), bild?.foto)

  // Sitter de på den ö besökaren tittar på, eller kör de hit? Skillnaden finns
  // bara för att vi kontrollerat den — registret hade dem alla som lokala.
  // Sluggen saknar å, ä, ö: "Södermöja, Möja" ska matcha "moja" (2026-11-02, mall-0074). Intervallet är de
  // kombinerande diakritiska tecknen efter NFD, skrivet med \u så att det syns i koden (2026-11-03, moja-0478).
  const utanDiakrit = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const basAnnanstans = Boolean(
    oSlug && h.bas && !utanDiakrit(h.bas).includes(oSlug.toLowerCase().replace(/-/g, ' '))
  )

  // Mejlen är bredast och ligger sist när det finns ett nummer, så att numret och
  // webbplatsen delar rad på en telefon. Utan nummer är mejlen huvudknappen.
  const mejlknapp = epost && (
    <a className={h.telefon ? 'hk-knapp' : 'hk-knapp hk-forst'} href={`mailto:${epost}`}>
      <Icon name="mail" size={16} stroke={2} /><span>{epost}</span>
    </a>
  )

  return (
    <li className={bild ? 'hk-kort hk-med-bild' : 'hk-kort'}>
      <span className={h.logga ? 'hk-marke hk-logga' : 'hk-marke'}>
        {h.logga
          ? <Image src={h.logga.url} alt={`${h.namn}, logga`} width={64} height={64} />
          : yrke && <Icon name={YRKE_IKON[yrke]} size={38} />}
      </span>

      <div className="hk-topp">
        <span className="hk-namn">{h.namn}</span>
        {yrken.length > 0 && <span className="hk-yrken">{yrken.map(y => YRKE_ETIKETT[y]).join(' · ')}</span>}
        {basAnnanstans && (
          <span className="hk-bas">
            <Icon name="ship" size={14} stroke={2} /> Baserade i {h.bas}{utanBat ? '' : ', kör hit med båt'}
          </span>
        )}
        {uppringd && (
          <span className="hk-bevis hk-uppringd">
            <Icon name="check" size={12} stroke={2.4} />
            Bekräftad av Svalla
          </span>
        )}
        {h.behorighet === 'bekraftad' && h.behorighetKalla && (
          <a className="hk-bevis" href={h.behorighetKalla} target="_blank" rel="nofollow noopener noreferrer">
            <Icon name="award" size={12} stroke={2} />
            Registrerad hos Elsäkerhetsverket
          </a>
        )}
        {h.sakerVatten && <span className="hk-bevis">Auktoriserat VVS-företag, Säker Vatten</span>}
      </div>

      {bild && (
        <span className="hk-bild">
          <Image src={bild.url} alt={bild.alt} fill sizes="(min-width: 700px) 272px, calc(100vw - 66px)" style={{ objectPosition: `50% ${bild.fokus ?? 50}%` }} />
        </span>
      )}

      {(h.telefon || epost || h.webb) && (
        <div className="hk-knappar">
          {h.telefon && (
            <a className="hk-knapp hk-forst" href={`tel:${h.telefon.replace(/\s/g, '')}`}>
              <Icon name="phone" size={16} stroke={2} /><span>{h.telefon}</span>
            </a>
          )}
          {!h.telefon && mejlknapp}
          {h.webb && (
            <a className="hk-knapp" href={h.webb} target="_blank" rel="nofollow noopener noreferrer" aria-label={`${h.namn}, webbplats`}>
              <Icon name="globe" size={16} stroke={2} /><span>Webbplats</span>
            </a>
          )}
          {h.telefon && mejlknapp}
        </div>
      )}

      {/* kalla.reservation visas INTE för besökaren (Max 2026-09-23).
          Fältet är vår interna anteckning om varför en uppgift utelämnats —
          motstridiga telefonnummer, en sida som inte uppdaterats på år. Att
          skriva ut det gör tvivlet till besökarens problem i stället för
          vårt. Konsekvensen tas i datat: håller uppgiften inte, tar vi bort
          den. Håller hela posten inte, tar vi bort posten. */}

      <p className="hk-kalla">
        {KALL_TEXT[h.kalla.niva]}
        {h.kalla.niva === 'egen-sajt' ? ' ' : ', '}
        {h.kalla.niva === 'egen-sajt' && (
          <a href={h.kalla.url} target="_blank" rel="nofollow noopener noreferrer">
            ({h.kalla.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]})
          </a>
        )}
        {h.kalla.niva === 'egen-sajt' ? ', ' : ''}
        läst {skrivDatum(h.kalla.last)}{fran && `. ${fran}`}
      </p>
    </li>
  )
}

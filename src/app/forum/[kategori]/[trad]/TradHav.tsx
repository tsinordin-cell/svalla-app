import Link from 'next/link'
import Startinlagg from '@/components/Startinlagg'
import { SvallaSegel } from '@/components/SvallaLogo'
import Icon from '@/components/Icon'
import { formatForumDate, radbrytRubrik } from '@/lib/forum-utils'
import { O_NAMN } from '@/lib/oNamn'
import type { ReactNode } from 'react'
import '../../forum.css'

/**
 * Trådens huvud i havet (Tom 2026-12-24, riktning B Havet): bara rubriken och vem som skrev.
 * Ingen <header>: globals.css ger rubriker där 32 px, och då blir en vanlig rubrik tre rader på en telefon.
 * Själva frågan står på ljus botten under vågen, så att det första svaret kommer snabbt.
 */
export default function TradHav({ kategori, titel, lost, vem, datum, oar = [], knappar }: {
  kategori: { id: string; name: string }
  titel: string
  lost: boolean
  /** null när tråden är borttagen: då visas inget namn alls. */
  vem: { namn: string | null; bild: string | null; startinlagg: boolean } | null
  datum: string
  /** Öarna frågan handlar om, som vägar till öns forum */
  oar?: string[]
  /** Dela, spara och bevaka */
  knappar?: ReactNode
}) {
  const person = vem && (
    <>
      <Avatar namn={vem.namn} bild={vem.bild} svalla={vem.startinlagg} />
      <span className="fo-hav-namn">{vem.namn ?? 'Borttagen användare'}</span>
    </>
  )
  return (
    <div className="fo-hav under-klockan under-klockan--mork">
      <svg className="fo-hav-stjarnor" viewBox="0 0 390 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
        {[[52, 18, .35], [118, 60, .2], [176, 12, .3], [228, 44, .22], [292, 74, .3], [340, 22, .25], [372, 96, .2]].map(([x, y, o], i) =>
          <circle key={i} cx={x} cy={y} r=".9" fill="white" fillOpacity={o} />)}
      </svg>
      <div className="fo-hav-in">
        <div className="fo-hav-topp">
          <nav className="fo-stig" aria-label="Var du är i forumet">
            <Link href="/forum" className="fo-stig-forum">Forum</Link>
            <Link href={`/forum/${kategori.id}`} className="fo-stig-kat">
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5.5L8.5 12L15 18.5" /></svg>
              <span>{kategori.name}</span>
            </Link>
          </nav>
          {knappar && <div className="fo-hav-knappar">{knappar}</div>}
        </div>
        {lost && (
          <span className="fo-lost">
            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17L4 12" /></svg>
            Löst
          </span>
        )}
        <h1 className="fo-hav-titel">{radbrytRubrik(titel)}</h1>
        <div className="fo-hav-vem">
          {vem?.namn ? <Link href={`/u/${encodeURIComponent(vem.namn)}`} className="fo-hav-person">{person}</Link>
            : person && <span className="fo-hav-person">{person}</span>}
          <span className="fo-hav-meta">
            <span>{datum}</span>
            {vem?.startinlagg && <Startinlagg text="Skrivet av oss för att starta forumet" />}
          </span>
        </div>
        {oar.length > 0 && (
          <div className="fo-hav-oar">
            {oar.map(o => (
              <Link key={o} href={`/forum/o/${o}`} className="fo-hav-o"><Icon name="pin" size={15} stroke={2} />{O_NAMN[o]}</Link>
            ))}
          </div>
        )}
      </div>
      {/* Sidans egen botten som våg, så att den passar vilken bredd som helst */}
      <div className="fo-hav-vag" aria-hidden="true">
        <span className="fo-hav-segel"><SvallaSegel size={26} color="white" /></span>
        <svg viewBox="0 0 390 40" preserveAspectRatio="none" focusable="false">
          <path d="M0 18C58 8 120 9 188 16S306 30 390 10V40H0Z" fillOpacity=".4" />
          <path d="M0 26C58 16 120 17 188 23S306 36 390 18V40H0Z" />
        </svg>
      </div>
    </div>
  )
}

/** Bilden, första bokstaven eller seglet när det är vi själva. Används i huvudet och på varje svar. */
export function Avatar({ namn, bild, svalla = false }: { namn: string | null; bild: string | null; svalla?: boolean }) {
  if (svalla) return <span className="fo-ava fo-ava--svalla" aria-hidden><SvallaSegel size={21} color="white" /></span>
  if (!bild) return <span className="fo-ava" aria-hidden>{(namn ?? '?').charAt(0).toUpperCase()}</span>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={bild} alt="" width={36} height={36} className="fo-ava" />
}

/** Namn, datum och märkning på ett svar. */
export function SvarHuvud({ namn, datum, startinlagg, nummer, id }: {
  namn: string | null; datum: string; startinlagg: boolean; nummer: number; id: string
}) {
  return (
    <div className="fo-svar-huvud">
      <span className="fo-svar-namn">{namn ?? 'Borttagen användare'}</span>
      <span className="fo-svar-meta">
        <span>{formatForumDate(datum)}</span>
        <a href={`#post-${id}`} title="Länk till det här svaret">#{nummer}</a>
        {/* Heter kontot Svalla och har seglet är det redan sagt vem som skrev */}
        {startinlagg && namn !== 'Svalla' && <Startinlagg />}
      </span>
    </div>
  )
}

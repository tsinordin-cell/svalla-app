import Link from 'next/link'
import { SvallaSegel } from '@/components/SvallaLogo'
import type { ReactNode } from 'react'
import './forum.css'
import './forum-sidor.css'

/**
 * Havet överst på forumets listor och formulär (Tom 2026-12-24, riktning B Havet): vägen tillbaka, sidans knappar,
 * rubriken och vågen ner mot ljus botten.
 * Ingen <header>: globals.css ger rubriker där 32 px, och då blir en vanlig rubrik tre rader på en telefon.
 */
export default function Hav({ till, knappar, children }: {
  /** Dit vägen tillbaka leder */
  till: { href: string; namn: string }
  knappar?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="fo-hav under-klockan under-klockan--mork">
      <svg className="fo-hav-stjarnor" viewBox="0 0 390 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
        {[[52, 18, .35], [118, 60, .2], [176, 12, .3], [228, 44, .22], [292, 74, .3], [340, 22, .25], [372, 96, .2]].map(([x, y, o], i) =>
          <circle key={i} cx={x} cy={y} r=".9" fill="white" fillOpacity={o} />)}
      </svg>
      <div className="fo-hav-in">
        <div className="fo-hav-topp">
          <nav className="fo-stig" aria-label="Var du är i forumet">
            <Link href={till.href} className="fo-stig-kat fo-stig-en">
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5.5L8.5 12L15 18.5" /></svg>
              <span>{till.namn}</span>
            </Link>
          </nav>
          {knappar && <div className="fo-hav-knappar">{knappar}</div>}
        </div>
        {children}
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

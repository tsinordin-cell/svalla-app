import { SvallaSegel } from '@/components/SvallaLogo'
import { REDAKTIONELL_ETIKETT, REDAKTIONELL_FORKLARING } from '@/lib/redaktionellt'

/** Märkningen av forumets startinlägg som en lugn rad (Tom 2026-12-24, B Havet). Samma ord som RedaktionellEtikett. */
export default function Startinlagg() {
  return (
    <span className="fo-start" title={REDAKTIONELL_FORKLARING}>
      <SvallaSegel size={11} color="currentColor" />
      {REDAKTIONELL_ETIKETT}
    </span>
  )
}

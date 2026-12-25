import { SvallaSegel } from '@/components/SvallaLogo'
import { REDAKTIONELL_ETIKETT, REDAKTIONELL_FORKLARING } from '@/lib/redaktionellt'

/** Märkningen av forumets startinlägg som en lugn rad (Tom 2026-12-24, B Havet). Samma ord som RedaktionellEtikett om inget annat anges. */
export default function Startinlagg({ text = REDAKTIONELL_ETIKETT }: { text?: string }) {
  return (
    <span className="fo-start" title={REDAKTIONELL_FORKLARING}>
      <SvallaSegel size={11} color="currentColor" />
      {text}
    </span>
  )
}

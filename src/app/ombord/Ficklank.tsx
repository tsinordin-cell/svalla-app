import Link from 'next/link'
import Icon from '@/components/Icon'
import type { Riktning, Sprak, Tur } from './data'
import type { Linje } from './linjetyp'

const T = {
  sv: { titel: 'Telefonen i fickan', text: 'Thorkel hörs även när skärmen är låst.' },
  en: { titel: 'Phone in your pocket', text: 'You hear Thorkel with the screen locked too.' },
  de: { titel: 'Telefon in der Tasche', text: 'Du hörst Thorkel auch bei gesperrtem Bildschirm.' },
} as const

/** Adressen till läget med telefonen i fickan. `gatt` är minuter sedan båten lade ut. */
export const fickvag = (linje: Linje, riktning: Riktning, tur: Tur, sprak: Sprak, barn: boolean, gatt?: number) =>
  `/ombord/ficka?l=${linje.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}${gatt === undefined ? '' : `&n=${Math.round((Date.now() - gatt * 60_000) / 1000).toString(36)}`}`

/** Vägen till läget där hela turen är ett enda ljud. Mitt i en resa följer klockslaget för avgången med, `gatt` är minuter sedan dess. */
export default function Ficklank({ linje, riktning, tur, sprak, barn, gatt }: { linje: Linje; riktning: Riktning; tur: Tur; sprak: Sprak; barn: boolean; gatt?: number }) {
  const t = T[sprak]
  return (
    <Link href={fickvag(linje, riktning, tur, sprak, barn, gatt)} prefetch={false} className="ob-missad ob-hem" style={{ marginTop: 14 }}>
      <Icon name="lock" size={22} /><span>{t.titel}<b>{t.text}</b></span><Icon name="chevronRight" size={18} stroke={2.2} />
    </Link>
  )
}

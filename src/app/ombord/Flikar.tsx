import Link from 'next/link'
import type { Sprak } from './data'

const FLIKAR = [['ombord', '/ombord'], ['oar', '/ombord/oar'], ['grinda', '/ombord/grinda'], ['iden', '/ombord/iden']] as const
type Flik = (typeof FLIKAR)[number][0]

const NAMN: Record<Sprak, Record<Flik, string>> = {
  sv: { ombord: 'Ombord', oar: 'Öarna', grinda: 'Bryggan', iden: 'Idén' },
  en: { ombord: 'On board', oar: 'Islands', grinda: 'Jetty', iden: 'The idea' },
  de: { ombord: 'An Bord', oar: 'Inseln', grinda: 'Steg', iden: 'Die Idee' },
}

/** Förslagets fyra delar. Överst på varje sida, så att allt går att nå från en länk. */
export default function Flikar({ vald, sprak = 'sv' }: { vald: Flik; sprak?: Sprak }) {
  // Den som åker båt behöver inte se förslagets andra delar. De nås från sidan om idén, för möten.
  if (vald === 'ombord') return null
  return (
    <nav className="ob-flikar" aria-label="Thorkel ombord">
      {FLIKAR.map(([id, href]) => <Link key={id} href={href} prefetch={false} aria-current={id === vald ? 'page' : undefined}>{NAMN[sprak][id]}</Link>)}
    </nav>
  )
}

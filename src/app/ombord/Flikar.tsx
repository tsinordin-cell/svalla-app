import Link from 'next/link'

const FLIKAR = [['ombord', 'Ombord', '/ombord'], ['oar', 'Öarna', '/ombord/oar'], ['grinda', 'Bryggan', '/ombord/grinda'], ['iden', 'Idén', '/ombord/iden']] as const

/** Förslagets fyra delar. Överst på varje sida, så att allt går att nå från en länk. */
export default function Flikar({ vald }: { vald: (typeof FLIKAR)[number][0] }) {
  return (
    <nav className="ob-flikar" aria-label="Thorkel ombord">
      {FLIKAR.map(([id, namn, href]) => <Link key={id} href={href} prefetch={false} aria-current={id === vald ? 'page' : undefined}>{namn}</Link>)}
    </nav>
  )
}

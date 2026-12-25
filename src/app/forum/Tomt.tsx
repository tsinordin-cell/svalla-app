import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import './forum.css'
import './forum-sidor.css'

/** Forumets tomma lägen: vad som saknas, och nästa steg som en knapp. */
export default function Tomt({ ikon, rubrik, text, children }: { ikon: IconName; rubrik: string; text: ReactNode; children?: ReactNode }) {
  return (
    <div className="fo-tom">
      <span className="fo-rad-ikon" aria-hidden><Icon name={ikon} size={32} malad /></span>
      <h2>{rubrik}</h2>
      <p>{text}</p>
      {children && <div className="fo-tom-knappar">{children}</div>}
    </div>
  )
}

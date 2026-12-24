'use client'

import Icon from '@/components/Icon'
import { buildQuotePrefix } from '@/lib/forum-render'
import { useForumViewer } from './ForumViewer'

interface Props {
  username: string
  body: string
}

/** Utloggade har inget svarsformulär. Knapparna leder dem till inloggningen längst ner i stället för att inte göra något. */
export function tillSvara() {
  document.getElementById('svara')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/**
 * Citera-knapp på ett forum-inlägg.
 * Vid klick skickar ett custom event som ForumReplyForm lyssnar på och
 * preflyller textareat med ett citatblock + scrollar dit.
 */
export default function ForumQuoteButton({ username, body }: Props) {
  const { viewerId } = useForumViewer()
  function handleClick() {
    if (viewerId === null) { tillSvara(); return }
    const quote = buildQuotePrefix(username, body)
    window.dispatchEvent(new CustomEvent('forum-quote', { detail: { quote } }))
  }

  return (
    <button
      onClick={handleClick}
      type="button"
      title={`Citera ${username}`}
      className="fo-knapp"
    >
      <Icon name="quote" size={15} stroke={1.9} />
      Citera
    </button>
  )
}

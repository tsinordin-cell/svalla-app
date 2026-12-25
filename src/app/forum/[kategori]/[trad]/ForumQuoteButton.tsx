'use client'

import Icon from '@/components/Icon'
import { buildQuotePrefix } from '@/lib/forum-render'

interface Props {
  username: string
  body: string
}

/** Gilla kräver ett konto: utloggade leds till svarsrutan, där det går att skapa ett. */
export function tillSvara() {
  document.getElementById('svara')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/**
 * Citera-knapp på ett forum-inlägg.
 * Vid klick skickar ett custom event som ForumReplyForm lyssnar på och
 * preflyller textareat med ett citatblock + scrollar dit.
 */
export default function ForumQuoteButton({ username, body }: Props) {
  function handleClick() {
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

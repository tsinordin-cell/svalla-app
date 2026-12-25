'use client'
import { useEffect, useRef } from 'react'
import { useForumViewer } from './ForumViewer'

/**
 * Säger till servern att personen har varit inne, så att nästa svar får ge ett nytt mejl.
 * Länken i mejlet bär en kod (?m=) som räcker även när mejlappens webbläsare inte är inloggad.
 * Koden tas bort ur adressen direkt, så att den inte följer med när någon delar länken.
 */
export default function SeddMarkor({ threadId }: { threadId: string }) {
  const { viewerId } = useForumViewer()
  const senast = useRef(0)

  useEffect(() => {
    const sag = (m?: string) => {
      senast.current = Date.now()
      void fetch(`/api/forum/threads/${threadId}/sedd`, {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ m }),
      }).catch(() => {})
    }
    const url = new URL(window.location.href)
    const m = url.searchParams.get('m')
    if (m) {
      url.searchParams.delete('m')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
      sag(m)
    }
    if (!viewerId) return
    if (!m) sag()
    // Fliken kan ligga öppen länge: att komma tillbaka till den räknas också.
    const tillbaka = () => { if (document.visibilityState === 'visible' && Date.now() - senast.current > 60_000) sag() }
    document.addEventListener('visibilitychange', tillbaka)
    return () => document.removeEventListener('visibilitychange', tillbaka)
  }, [threadId, viewerId])

  return null
}

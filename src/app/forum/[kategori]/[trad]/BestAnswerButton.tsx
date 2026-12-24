'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'
import { useForumViewer } from './ForumViewer'

interface Props {
  threadId: string
  postId: string
  /** True om denna post redan är markerad som bästa svar */
  isBest: boolean
}

/**
 * Knapp för OP att markera ett svar som "bästa svar".
 * Toggle: klick på markerad post → ta bort markering.
 *
 * "Är jag trådägaren?" kommer från ForumViewerProvider i stället för
 * server-props — servern renderar samma HTML för alla så att tråden kan cachas. Se ForumViewer.tsx.
 */
export default function BestAnswerButton({ threadId, postId, isBest }: Props) {
  const { isThreadOwner } = useForumViewer()
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  // Märket "Bästa svar" som alla ser ligger i ForumPostList. På det valda svaret står "Ångra" bredvid märket.
  if (!isThreadOwner) return null

  async function toggle() {
    setSaving(true)
    try {
      const res = await fetch(`/api/forum/threads/${threadId}/best-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: isBest ? null : postId }),
      })
      if (res.ok) router.refresh()
    } finally {
      setSaving(false)
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={saving}
      type="button"
      className="fo-knapp"
      aria-label={isBest ? 'Ångra bästa svar' : 'Välj som bästa svar'}
    >
      {!isBest && <Icon name="check" size={15} stroke={2.2} />}
      {isBest ? 'Ångra' : 'Välj som bästa'}
    </button>
  )
}

'use client'
import { useEffect, useState } from 'react'
import { useForumViewer } from './ForumViewer'
import { tillSvara } from './ForumQuoteButton'

interface Props {
  postId: string
  initialCount: number
}

/**
 * Vem som gillat vad kommer numera från ForumViewerProvider (en batchfråga
 * för hela tråden) i stället för server-props — servern renderar samma HTML
 * för alla så att tråden kan cachas. Räknaren är opersonlig och förblir
 * server-renderad. Se ForumViewer.tsx.
 */
export default function ForumLikeButton({
  postId,
  initialCount,
}: Props) {
  const { viewerId, likedPostIds } = useForumViewer()
  const currentUserId = viewerId ?? null
  const [count, setCount]   = useState(initialCount)
  const [liked, setLiked]   = useState(false)
  const [loading, setLoading] = useState(false)

  // Synka in besökarens likes när batchsvaret kommer (och bara då —
  // därefter äger knappens egen optimistiska state).
  useEffect(() => {
    setLiked(likedPostIds.has(postId))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [likedPostIds])

  async function toggle() {
    if (viewerId === null) { tillSvara(); return }
    if (!currentUserId || loading) return
    setLoading(true)
    // Optimistisk uppdatering
    const optimisticLiked = !liked
    setLiked(optimisticLiked)
    setCount(c => optimisticLiked ? c + 1 : Math.max(0, c - 1))
    try {
      const res = await fetch(`/api/forum/likes/${postId}`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        setLiked(data.liked)
        setCount(data.count)
      } else {
        // Rulla tillbaka
        setLiked(liked)
        setCount(initialCount)
      }
    } catch {
      setLiked(liked)
      setCount(initialCount)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      aria-pressed={liked}
      aria-label={currentUserId ? (liked ? 'Ta bort gillamarkeringen' : 'Gilla svaret') : 'Logga in för att gilla'}
      className={`fo-knapp fo-gilla${liked ? ' fo-gilla--ja' : ''}`}
    >
      <svg
        width={18} height={18}
        viewBox="0 0 24 24"
        fill={liked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
      {count > 0 && <span>{count}</span>}
    </button>
  )
}

'use client'
import { useEffect, useState } from 'react'
import { useForumViewer } from './ForumViewer'

interface Props {
  threadId: string
}

/** Bevakningsstatus kommer från ForumViewerProvider — se ForumViewer.tsx. */
export default function ForumSubscribeButton({ threadId }: Props) {
  const { viewerId, isSubscribed, setIsSubscribed } = useForumViewer()
  const [subscribed, setSubscribed] = useState(false)
  const [loading,    setLoading]    = useState(false)
  useEffect(() => { setSubscribed(isSubscribed) }, [isSubscribed])

  if (!viewerId) return null

  async function toggle() {
    if (loading) return
    setLoading(true)
    try {
      const res  = await fetch(`/api/forum/subscribe/${threadId}`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) { setSubscribed(data.subscribed); setIsSubscribed(data.subscribed) }
    } catch {
      // tyst fel — state oförändrat
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      type="button"
      className="fo-hav-knapp press-feedback"
      data-pa={subscribed}
      aria-pressed={subscribed}
      aria-label={subscribed ? 'Sluta bevaka tråden' : 'Bevaka tråden'}
    >
      {/* Bell icon */}
      <svg
        width={17} height={17}
        viewBox="0 0 24 24"
        fill={subscribed ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
      {loading ? '…' : subscribed ? 'Bevakar' : 'Bevaka'}
    </button>
  )
}

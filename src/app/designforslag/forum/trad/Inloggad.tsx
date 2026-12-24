'use client'
import type { ReactNode } from 'react'
import { ForumViewerCtx } from '@/app/forum/[kategori]/[trad]/ForumViewer'

/** Låtsas att den som skrev tråden tittar, så att alla knappar syns. Inget sparas: provsidans id finns inte. */
export default function Inloggad({ id, gillat, children }: { id: string; gillat: string[]; children: ReactNode }) {
  return (
    <ForumViewerCtx.Provider value={{
      viewerId: id, isThreadOwner: true, likedPostIds: new Set(gillat), isSubscribed: true, isSaved: false,
      setIsSubscribed: () => {}, setIsSaved: () => {},
    }}>
      {children}
    </ForumViewerCtx.Provider>
  )
}

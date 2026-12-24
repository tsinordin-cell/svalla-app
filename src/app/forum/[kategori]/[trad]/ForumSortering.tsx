'use client'

import { useEffect } from 'react'
import type { ForumSort } from '@/lib/forum'

const VAL: { id: ForumSort; label: string }[] = [
  { id: 'aldst',      label: 'Äldst först' },
  { id: 'nyast',      label: 'Nyast först' },
  { id: 'hjalpsamma', label: 'Mest hjälpsamma' },
]

interface Props {
  current: ForumSort
  onChange: (s: ForumSort) => void
}

/**
 * Controlled: föräldern (ForumPostList) äger sorteringen och ordnar om lokalt. ?sort= läses i
 * klienten, aldrig på servern, eftersom searchParams gör hela tråden dynamisk (CLAUDE.md p27).
 * URL:en hålls i synk med replaceState så att sorteringen går att dela. Telefonens egen väljare
 * i stället för tre knappar i rad (B Havet, 2026-12-24).
 */
export default function ForumSortering({ current, onChange }: Props) {
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('sort')
    if (VAL.some(v => v.id === s)) onChange(s as ForumSort)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function valj(s: ForumSort) {
    onChange(s)
    const params = new URLSearchParams(window.location.search)
    if (s === 'aldst') params.delete('sort')
    else params.set('sort', s)
    const query = params.toString()
    window.history.replaceState(null, '', query ? `${window.location.pathname}?${query}` : window.location.pathname)
  }

  return (
    <span className="fo-sortera">
      <select aria-label="Sortera svaren" value={current} onChange={e => valj(e.target.value as ForumSort)}>
        {VAL.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 9L12 15.5L18.5 9" /></svg>
    </span>
  )
}

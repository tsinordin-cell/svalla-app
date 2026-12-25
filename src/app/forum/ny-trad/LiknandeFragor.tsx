'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import type { Forumsvar, Forumtraff } from '@/lib/forumHitta'
import { sokord } from '@/lib/forumSok'
import { Pil } from '../Ikoner'

/**
 * Frågor som redan finns, medan rubriken skrivs (Tom 2026-12-25): svaret kanske redan står där. Syns bara när
 * något verkligen liknar. Ett fel visas inte, för det här är en hjälp och inget man väntar på.
 */
export default function LiknandeFragor({ rubrik }: { rubrik: string }) {
  const [traffar, setTraffar] = useState<Forumtraff[]>([])
  const q = rubrik.trim()
  const nog = q.length >= 8 && sokord(q).length >= 2

  useEffect(() => {
    if (!nog) { setTraffar([]); return }
    const avbryt = new AbortController()
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/forum/search?liknande=1&q=${encodeURIComponent(q)}`, { signal: avbryt.signal })
        if (res.ok) setTraffar(((await res.json()) as Forumsvar).results)
      } catch { /* ny bokstav eller inget nät */ }
    }, 600)
    return () => { clearTimeout(t); avbryt.abort() }
  }, [q, nog])

  return (
    <div aria-live="polite">
      {traffar.length > 0 && (
        <div className="fo-liknande">
          <p>Svaret kanske redan finns</p>
          <ul>
            {traffar.map(t => (
              <li key={t.id}>
                <Link href={`/forum/${t.category_id}/${t.id}`} className="fo-lank-rad">
                  <Icon name="messageCircle" size={18} stroke={1.9} /><span>{t.title}</span><Pil />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

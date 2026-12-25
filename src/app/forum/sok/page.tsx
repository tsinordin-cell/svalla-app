'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import Icon from '@/components/Icon'
import Hav from '../Hav'
import ListaLaddar from '../ListaLaddar'
import type { Forumsvar } from '@/lib/forumHitta'
import SokTraffar from './SokTraffar'

type Lage = { typ: 'start' } | { typ: 'soker' } | { typ: 'klar'; q: string; svar: Forumsvar } | { typ: 'fel'; text: string }
const FEL = 'Sökningen gick inte att göra just nu. Försök igen om en stund.'

export default function ForumSokPage() {
  const [query, setQuery] = useState('')
  const [lage, setLage] = useState<Lage>({ typ: 'start' })
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Bara den senaste sökningen får svara: ett långsamt svar på "Sand" ska inte ersätta träffarna på "Sandhamn".
  const nummer = useRef(0)
  const falt = useRef<HTMLInputElement>(null)

  const search = useCallback(async (text: string) => {
    const q = text.trim()
    const denna = ++nummer.current
    // Sökningen följer med i adressen, så att den står kvar när man går tillbaka från en träff
    window.history.replaceState(window.history.state, '', q ? `/forum/sok?q=${encodeURIComponent(q)}` : '/forum/sok')
    if (q.length < 2) { setLage({ typ: 'start' }); return }
    setLage({ typ: 'soker' })
    let nytt: Lage
    try {
      const res = await fetch(`/api/forum/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      nytt = res.ok ? { typ: 'klar', q, svar: data as Forumsvar } : { typ: 'fel', text: data.error ?? FEL }
    } catch {
      nytt = { typ: 'fel', text: FEL }
    }
    if (denna === nummer.current) setLage(nytt)
  }, [])

  // Sökfältet på forumets startsida skickar hit med ?q=. Läses i klienten så att sidan förblir cachad (CLAUDE.md p27).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')?.slice(0, 100) ?? ''
    if (!q.trim()) { falt.current?.focus(); return }
    setQuery(q)
    void search(q)
  }, [search])

  function andra(v: string) {
    setQuery(v)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(v), 350)
  }

  function skicka(e: React.FormEvent) {
    e.preventDefault()
    if (debounceRef.current) clearTimeout(debounceRef.current)
    falt.current?.blur() // tangentbordet ska inte ligga över träffarna
    void search(query)
  }

  return (
    <div className="fo-sida">
      <Hav till={{ href: '/forum', namn: 'Forum' }}>
        <h1 className="fo-hav-titel">Sök i forumet</h1>
        <div className="fo-hav-sok">
          <form className="fo-sok" onSubmit={skicka} role="search">
            <Icon name="search" size={19} stroke={2} />
            <input
              ref={falt}
              type="search"
              value={query}
              onChange={e => andra(e.target.value)}
              placeholder="Önamn, båt eller fråga"
              aria-label="Sök i forumet"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={100}
            />
            {query && (
              <button type="button" className="fo-sok-rensa" aria-label="Rensa sökningen" onClick={() => { andra(''); falt.current?.focus() }}>
                <Icon name="x" size={18} stroke={2.2} />
              </button>
            )}
          </form>
        </div>
      </Hav>

      <div className="fo-sidan" aria-live="polite" aria-busy={lage.typ === 'soker'}>
        {lage.typ === 'soker' && <><span className="sr-only">Söker</span><ListaLaddar /></>}
        {lage.typ === 'fel' && <p role="alert" className="fo-tom">{lage.text}</p>}
        {lage.typ === 'klar' && <SokTraffar q={lage.q} svar={lage.svar} />}
        {lage.typ === 'start' && (
          <>
            <p className="fo-hjalp">Skriv minst två tecken, till exempel ett önamn eller vad du undrar över. Eller välj en kategori:</p>
            <ul className="fo-lista">
              {STATIC_CATEGORIES.map(k => (
                <li key={k.id}>
                  <Link href={`/forum/${k.id}`} className="fo-rad">
                    <span className="fo-rad-ikon" aria-hidden><Icon name={k.iconName} size={25} malad /></span>
                    <span className="fo-rad-text">
                      <span className="fo-rad-titel">{k.name}</span>
                      <span className="fo-rad-under" style={{ display: 'block' }}>{k.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

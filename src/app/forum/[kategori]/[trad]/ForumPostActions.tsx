'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForumViewer } from './ForumViewer'

interface Props {
  postId: string
  authorId: string | null
  initialBody: string
  /** Om det är en tråd (OP) — skickar till threads-API och omdirigerar vid delete */
  isThread?: boolean
  threadId?: string
  categoryId?: string
  initialTitle?: string
}

/** Vem som tittar kommer från ForumViewerProvider — se ForumViewer.tsx. */
export default function ForumPostActions({
  postId,
  authorId,
  initialBody,
  isThread = false,
  threadId,
  categoryId,
  initialTitle = '',
}: Props) {
  const { viewerId } = useForumViewer()
  const currentUserId = viewerId ?? null
  const router = useRouter()
  const [mode, setMode] = useState<'idle' | 'edit'>('idle')
  const [body, setBody]   = useState(initialBody)
  const [title, setTitle] = useState(initialTitle)
  const [saving, setSaving] = useState(false)
  const [tarBort, setTarBort] = useState(false)
  const [err, setErr]     = useState('')
  const [deleted, setDeleted] = useState(false)

  // Visa ingenting om inte inloggad eller inte ägaren
  if (!currentUserId || currentUserId !== authorId) return null
  if (deleted) {
    return (
      <div className="fo-borttaget">
        Borttaget
      </div>
    )
  }

  const apiBase = isThread
    ? `/api/forum/threads/${threadId ?? postId}`
    : `/api/forum/posts/${postId}`

  async function save() {
    setSaving(true)
    setErr('')
    try {
      const payload = isThread
        ? { title: title.trim(), body: body.trim() }
        : { body: body.trim() }
      const res = await fetch(apiBase, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Något gick fel.'); return }
      setMode('idle')
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  async function del() {
    const fraga = !isThread
      ? 'Ta bort svaret? Det går inte att ångra.'
      : categoryId === 'loppis'
        ? 'Ta bort annonsen? Text, uppgifter och bilder försvinner. Har andra svarat ligger svaren kvar, även dina egna. Det går inte att ångra.'
        : 'Ta bort tråden? Rubrik, text och bilder försvinner. Har andra svarat ligger svaren kvar, även dina egna. Det går inte att ångra.'
    if (!confirm(fraga)) return
    setSaving(true)
    setTarBort(true)
    setErr('')
    try {
      const res = await fetch(apiBase, { method: 'DELETE' })
      if (res.ok) {
        if (isThread && categoryId) {
          // Riktig sidladdning: routerns egen cache kan annars visa listan som den såg ut nyss.
          window.location.assign(`/forum/${categoryId}`)
          return
        }
        setDeleted(true)
        router.refresh()
        return
      }
      const data = await res.json().catch(() => null)
      setErr(data?.error ?? 'Det gick inte att ta bort just nu. Försök igen om en stund.')
    } catch {
      setErr('Ingen kontakt med Svalla just nu. Ladda om sidan och se om det ligger kvar.')
    } finally {
      setSaving(false)
      setTarBort(false)
    }
  }

  if (mode === 'edit') {
    return (
      <div className="fo-redigera">
        {isThread && (
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            maxLength={200}
            aria-label="Rubrik"
            className="fo-falt fo-falt--rubrik"
          />
        )}
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          rows={5}
          aria-label="Text"
          className="fo-falt"
        />
        {err && <p role="alert" className="fo-fel">{err}</p>}
        <div className="fo-redigera-knappar">
          <button
            onClick={save}
            disabled={saving}
            className="fo-skicka"
          >
            {saving ? 'Sparar …' : 'Spara'}
          </button>
          <button
            onClick={() => { setMode('idle'); setBody(initialBody); setTitle(initialTitle); setErr('') }}
            disabled={saving}
            className="fo-knapp"
          >
            Avbryt
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <span className="fo-egna">
        <button
          onClick={() => { setErr(''); setMode('edit') }}
          className="fo-knapp"
        >
          Redigera
        </button>
        <button
          onClick={del}
          disabled={saving}
          className="fo-knapp fo-knapp--bort"
        >
          {tarBort ? 'Tar bort …' : 'Ta bort'}
        </button>
      </span>
      {err && <p role="alert" className="fo-fel">{err}</p>}
    </>
  )
}

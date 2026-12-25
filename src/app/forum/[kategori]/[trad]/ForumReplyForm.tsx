'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Icon from '@/components/Icon'
import MentionAutocomplete, { type MentionUser } from './MentionAutocomplete'
import TripPickerModal from './TripPickerModal'
import { bildUtanMetadata, FEL_BILD } from '@/lib/komprimeraBild'
import { lasUtkast, rensaUtkast, sparaUtkast } from '@/lib/forumUtkast'

interface Props {
  threadId: string
  categoryId: string
  /**
   * Utan konto går det att skriva klart och skapa kontot sist (Tom 2026-12-25). Förut stod bara två knappar
   * här, så ingen fick börja. Texten sparas i webbläsaren och ligger kvar när man kommer tillbaka.
   */
  utloggad?: boolean
  ingress?: string
}

const MAX_LEN = 10000

export default function ForumReplyForm({ threadId, categoryId, utloggad = false, ingress }: Props) {
  const router = useRouter()
  const [body, setBody]       = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr]         = useState('')
  const [vantar, setVantar]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [tripPickerOpen, setTripPickerOpen] = useState(false)
  const [tillbaka, setTillbaka] = useState(false)
  const lagtTillbaka          = useRef(false)
  const utkast                = `svar:${threadId}`
  const honeypotRef           = useRef<HTMLInputElement>(null)
  const textareaRef           = useRef<HTMLTextAreaElement>(null)
  const fileInputRef          = useRef<HTMLInputElement>(null)
  const wrapRef               = useRef<HTMLDivElement>(null)

  // Mention-autocomplete state
  const [mentionState, setMentionState] = useState<{
    open: boolean
    query: string
    anchor: { top: number; left: number } | null
    /** Index i body där @ börjar */
    atIndex: number
  }>({ open: false, query: '', anchor: null, atIndex: -1 })

  // Lägg tillbaka det som skrevs, och visa det för den som just har skapat konto för att kunna svara
  useEffect(() => {
    const u = lasUtkast(utkast)
    if (u?.text) {
      setBody(u.text)
      if (u.vantar && !utloggad) {
        setTillbaka(true)
        sparaUtkast(utkast, { text: u.text })
        setTimeout(() => wrapRef.current?.scrollIntoView({ block: 'center' }), 100)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bara när formuläret öppnas
  }, [])

  useEffect(() => {
    if (!lagtTillbaka.current) { lagtTillbaka.current = true; return } // första gången är fältet tomt
    sparaUtkast(utkast, { text: body })
  }, [body, utkast])

  function tillKonto(ny: boolean) {
    sparaUtkast(utkast, { text: body, vantar: true })
    window.location.href = `/logga-in?mode=${ny ? 'ny' : 'login'}&returnTo=${encodeURIComponent(`/forum/${categoryId}/${threadId}`)}`
  }

  // Lyssna på Citera-events från andra inlägg
  useEffect(() => {
    function onQuote(e: Event) {
      const evt = e as CustomEvent<{ quote: string }>
      const quote = evt.detail?.quote ?? ''
      setBody(prev => (prev.trim() ? prev + '\n\n' + quote : quote))
      setTimeout(() => {
        wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        textareaRef.current?.focus()
        const ta = textareaRef.current
        if (ta) {
          ta.selectionStart = ta.selectionEnd = ta.value.length
        }
      }, 50)
    }
    window.addEventListener('forum-quote', onQuote)
    return () => window.removeEventListener('forum-quote', onQuote)
  }, [])

  /** Återbestäm mention-state vid varje text-ändring och cursor-flytt */
  const detectMention = useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return
    const cursor = ta.selectionStart ?? 0
    const before = ta.value.slice(0, cursor)
    // Hitta sista @ som inte är efter blanksteg → kollar för giltig mention-trigger
    const m = before.match(/(?:^|\s)@([a-zA-Z0-9_]{0,30})$/)
    if (m) {
      const query = m[1] ?? ''
      const atIndex = cursor - query.length - 1
      // Beräkna anchor-position relativ till textarea
      // Vi använder en simpel approach: under textareat, vänsterjusterad
      const rect = ta.getBoundingClientRect()
      setMentionState({
        open: true,
        query,
        anchor: { top: rect.bottom + window.scrollY + 4, left: rect.left + window.scrollX + 12 },
        atIndex,
      })
    } else {
      setMentionState(s => s.open ? { open: false, query: '', anchor: null, atIndex: -1 } : s)
    }
  }, [])

  function onSelectMention(user: MentionUser) {
    const ta = textareaRef.current
    if (!ta) return
    const before = body.slice(0, mentionState.atIndex)
    const after = body.slice(ta.selectionStart ?? 0)
    const next = `${before}@${user.username} ${after}`
    setBody(next)
    setMentionState({ open: false, query: '', anchor: null, atIndex: -1 })
    setTimeout(() => {
      ta.focus()
      const pos = before.length + user.username.length + 2
      ta.selectionStart = ta.selectionEnd = pos
    }, 0)
  }

  async function handleImageUpload(file: File) {
    if (!file.type.startsWith('image/')) {
      setErr('Endast bilder kan laddas upp.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setErr('Bilden är för stor (max 8 MB).')
      return
    }
    setUploading(true)
    setErr('')
    try {
      const fd = new FormData()
      const klar = await bildUtanMetadata(file).catch(() => null)
      if (!klar) { setErr(FEL_BILD); return }
      fd.append('file', klar)
      const res = await fetch('/api/forum/upload-image', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) {
        setErr(data.error ?? 'Kunde inte ladda upp bilden.')
        return
      }
      const tag = `\n[img:${data.url}]\n`
      setBody(prev => prev + tag)
      setTimeout(() => {
        const ta = textareaRef.current
        if (ta) {
          ta.focus()
          ta.selectionStart = ta.selectionEnd = ta.value.length
        }
      }, 0)
    } catch {
      setErr('Nätverksfel vid uppladdning.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setVantar(false)

    if (honeypotRef.current?.value) return
    if (utloggad) { tillKonto(true); return }

    const trimmed = body.trim()
    if (trimmed.length < 2)  { setErr('Svaret är för kort.'); return }
    if (trimmed.length > MAX_LEN) { setErr(`Svaret är för långt (max ${MAX_LEN.toLocaleString('sv-SE')} tecken).`); return }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { tillKonto(false); return }

      const res = await fetch('/api/forum/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, body: trimmed }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Något gick fel.'); setLoading(false); return }

      setBody('')
      setTillbaka(false)
      rensaUtkast(utkast)
      if (data.in_spam_queue) { setVantar(true); return } // syns inte förrän det är godkänt
      router.refresh()
    } catch {
      setErr('Nätverksfel. Försök igen.')
    } finally {
      setLoading(false)
    }
  }

  const isReady = !loading && !uploading && body.trim().length >= 2

  return (
    <div ref={wrapRef} className="fo-svara">
      <h2>Skriv ett svar</h2>
      {ingress && <p className="fo-hjalp">{ingress}</p>}
      {tillbaka && <p role="status" className="fo-klart fo-klart--ovan">Ditt svar ligger kvar här. Tryck på Svara för att publicera det.</p>}
      <form onSubmit={handleSubmit}>
        {/* Honeypot */}
        <input
          ref={honeypotRef}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }}
        />

        <div style={{ position: 'relative' }}>
          <textarea
            ref={textareaRef}
            value={body}
            onChange={e => { setBody(e.target.value); setTimeout(detectMention, 0) }}
            onKeyUp={detectMention}
            onClick={detectMention}
            aria-label="Ditt svar"
            placeholder="Dela med dig av din kunskap eller erfarenhet"
            rows={utloggad ? 3 : 5}
            className="fo-falt"
            onBlur={() => { setTimeout(() => setMentionState(s => s.open ? { ...s, open: false } : s), 200) }}
          />
          {mentionState.open && (
            <MentionAutocomplete
              query={mentionState.query}
              anchor={mentionState.anchor}
              onSelect={onSelectMention}
              onDismiss={() => setMentionState({ open: false, query: '', anchor: null, atIndex: -1 })}
            />
          )}
        </div>

        {err && <p role="alert" className="fo-fel">{err}</p>}
        {vantar && (
          <p role="status" className="fo-klart">
            Svaret är skickat. Det innehåller en länk, en bild eller ett ord som vi kontrollerar först, och syns när vi har läst det.
          </p>
        )}

        {!utloggad && <div className="fo-verktyg">
          <button type="button" className="fo-verktyg-knapp" onClick={() => fileInputRef.current?.click()} disabled={uploading || loading}>
            <Icon name="image" size={17} stroke={1.9} />
            {uploading ? 'Laddar upp…' : 'Bild'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={e => { const f = e.target.files?.[0]; if (f) handleImageUpload(f) }}
          />
          <button
            type="button"
            className="fo-verktyg-knapp"
            onClick={() => {
              const ta = textareaRef.current
              if (!ta) return
              const pos = ta.selectionStart ?? body.length
              const next = body.slice(0, pos) + '@' + body.slice(pos)
              setBody(next)
              setTimeout(() => { ta.focus(); ta.selectionStart = ta.selectionEnd = pos + 1; detectMention() }, 0)
            }}
          >
            <Icon name="atSign" size={17} stroke={1.9} />
            Tagga
          </button>
          <button type="button" className="fo-verktyg-knapp" onClick={() => setTripPickerOpen(true)}>
            <Icon name="route" size={17} stroke={1.9} />
            Bifoga rutt
          </button>
        </div>}
        <div className="fo-svara-fot">
          {/* Räknaren behövs först när det börjar bli trångt */}
          {body.length > MAX_LEN * 0.9 && (
            <span className={body.length > MAX_LEN ? 'fo-fel' : 'fo-antal'}>
              {body.length.toLocaleString('sv-SE')} av {MAX_LEN.toLocaleString('sv-SE')} tecken
            </span>
          )}
          {utloggad ? (
            <>
              <p className="fo-notis">Kontot är gratis, och det du har skrivit ligger kvar. Med ett konto kan du också gilla och bevaka.</p>
              <button type="submit" className="fo-skicka press-feedback">{body.trim() ? 'Skapa konto och svara' : 'Skapa konto'}</button>
              <button type="button" className="fo-knapp fo-knapp--mer" onClick={() => tillKonto(false)}>Har du redan ett konto? Logga in</button>
            </>
          ) : (
            <button type="submit" disabled={!isReady} className="fo-skicka press-feedback">
              {loading ? 'Skickar…' : <><Icon name="send" size={16} stroke={2.1} />Svara</>}
            </button>
          )}
        </div>
      </form>

      <TripPickerModal
        open={tripPickerOpen}
        onClose={() => setTripPickerOpen(false)}
        onSelect={(tripId) => {
          setBody(prev => (prev.trim() ? prev + '\n\n' : '') + `[trip:${tripId}]\n`)
          setTimeout(() => {
            const ta = textareaRef.current
            if (ta) {
              ta.focus()
              ta.selectionStart = ta.selectionEnd = ta.value.length
            }
          }, 0)
        }}
      />
    </div>
  )
}

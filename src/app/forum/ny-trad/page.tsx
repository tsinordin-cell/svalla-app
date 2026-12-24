'use client'
import { useState, useRef, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient, getViewer } from '@/lib/supabase'
import { analytics } from '@/lib/analytics'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import Icon from '@/components/Icon'
import { O_NAMN } from '@/lib/oNamn'
import Hav from '../Hav'

/** Utkastet ligger bara i den här fliken, så att texten finns kvar efter inloggningen. */
const UTKAST = 'forum-utkast'

function NyTradForm() {
  const router       = useRouter()
  const sp           = useSearchParams()
  const preCategory  = sp.get('kategori') ?? ''
  const preIsland    = sp.get('island') ?? ''
  const preTitel     = sp.get('titel') ?? ''

  const [kategori, setKategori]   = useState(preCategory)
  const [title, setTitle]         = useState(preTitel)
  const [body, setBody]           = useState('')
  const [loading, setLoading]     = useState(false)
  const [err, setErr]             = useState('')
  const [pendingKategori, setPendingKategori] = useState('')
  const [utloggad, setUtloggad]   = useState(false)
  const honeypotRef               = useRef<HTMLInputElement>(null)
  const oNamn                     = preIsland ? O_NAMN[preIsland] : undefined
  const vald                      = STATIC_CATEGORIES.find(c => c.id === preCategory)

  useEffect(() => {
    if (preCategory) setKategori(preCategory)
  }, [preCategory])

  // Lägg tillbaka det som skrevs före inloggningen. Kom man hit med en färdig rubrik gäller den.
  useEffect(() => {
    try {
      const u = JSON.parse(sessionStorage.getItem(UTKAST) ?? 'null') as { kategori?: string; title?: string; body?: string } | null
      if (u) {
        if (u.kategori && !preCategory) setKategori(u.kategori)
        if (u.title && !preTitel) setTitle(u.title)
        if (u.body) setBody(u.body)
      }
    } catch { /* inget utkast */ }
    void getViewer(createClient()).then(({ data }) => setUtloggad(!data.user))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bara när sidan öppnas
  }, [])

  useEffect(() => {
    try {
      if (!title.trim() && !body.trim()) sessionStorage.removeItem(UTKAST)
      else sessionStorage.setItem(UTKAST, JSON.stringify({ kategori, title, body }))
    } catch { /* privat läge */ }
  }, [kategori, title, body])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (honeypotRef.current?.value) return
    if (!kategori)                  { setErr('Välj en kategori.'); return }
    if (title.trim().length < 5)    { setErr('Rubriken är för kort (minst 5 tecken).'); return }
    if (title.trim().length > 200)  { setErr('Rubriken är för lång (max 200 tecken).'); return }
    if (body.trim().length < 10)    { setErr('Texten är för kort (minst 10 tecken).'); return }
    if (body.trim().length > 10000) { setErr('Texten är för lång (max 10 000 tecken).'); return }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = `/logga-in?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`; return }

      const res = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: kategori, title: title.trim(), body: body.trim(), ...(preIsland ? { islandSlug: preIsland } : {}) }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Något gick fel.'); setLoading(false); return }
      analytics.forumPostCreated({ category: kategori })
      try { sessionStorage.removeItem(UTKAST) } catch { /* privat läge */ }
      if (data.in_spam_queue) {
        // Ny användare: tråden granskas innan den publiceras.
        // Navigera INTE till tråd-sidan (den är osynlig och ger 404).
        // Visa ett bekräftelsemeddelande och skicka sedan till kategorisidan.
        setPendingKategori(kategori)
        setLoading(false)
        setTimeout(() => router.push(`/forum/${kategori}`), 3500)
      } else {
        router.push(`/forum/${kategori}/${data.id}`)
      }
    } catch {
      setErr('Nätverksfel. Försök igen.')
      setLoading(false)
    }
  }

  // ── Bekräftelseskärm för spam-köade trådar ──────────────────────────────
  if (pendingKategori) {
    const catName = STATIC_CATEGORIES.find(c => c.id === pendingKategori)?.name ?? pendingKategori
    return (
      <div style={{
        minHeight: '100vh', background: 'var(--bg)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '40px 24px', textAlign: 'center',
      }}>
        <div style={{
          background: 'var(--card-bg, #fff)', borderRadius: 20, padding: '36px 28px',
          border: '1px solid rgba(10,123,140,0.12)', boxShadow: '0 4px 24px rgba(10,123,140,0.10)',
          maxWidth: 380,
        }}>
          <div style={{marginBottom: 16}} aria-hidden><Icon name="star" size={48} /></div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '0 0 10px' }}>
            Tråden är inskickad!
          </h2>
          <p style={{ fontSize: 14, color: 'var(--txt3)', lineHeight: 1.6, margin: '0 0 20px' }}>
            Den granskas kort av en moderator innan den visas i <strong>{catName}</strong>. Det brukar gå snabbt, tack för ditt tålamod!
          </p>
          <Link href={`/forum/${pendingKategori}`} style={{
            display: 'inline-block', padding: '12px 24px',
            background: 'var(--grad-sea)', color: '#fff',
            borderRadius: 12, textDecoration: 'none',
            fontSize: 14, fontWeight: 600,
          }}>
            Tillbaka till {catName}
          </Link>
        </div>
      </div>
    )
  }

  const efterInloggning = encodeURIComponent(`/forum/ny-trad${sp.toString() ? `?${sp}` : ''}`)

  return (
    <div className="fo-sida">
      <Hav till={preIsland && oNamn ? { href: `/forum/o/${preIsland}`, namn: oNamn } : vald ? { href: `/forum/${vald.id}`, namn: vald.name } : { href: '/forum', namn: 'Forum' }}>
        <h1 className="fo-hav-titel">Ny diskussion</h1>
        <p className="fo-hav-om">{oNamn ? `Din fråga eller ditt tips om ${oNamn}` : 'Din fråga eller din erfarenhet'}</p>
      </Hav>

      <form onSubmit={handleSubmit} className="fo-sidan fo-form">
        {/* Honeypot */}
        <input ref={honeypotRef} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
          style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />

        {/* Sägs före skrivandet: förut fick man veta det när man tryckte på Publicera, och då var texten borta. */}
        {utloggad && (
          <div className="fo-konto">
            <h2>Du behöver ett konto för att publicera</h2>
            <p>Det du har skrivit ligger kvar i den här fliken när du kommer tillbaka.</p>
            <div>
              <Link href={`/logga-in?mode=ny&returnTo=${efterInloggning}`} className="fo-ny">Skapa konto</Link>
              <Link href={`/logga-in?returnTo=${efterInloggning}`} className="fo-ny fo-ny--ljus">Logga in</Link>
            </div>
          </div>
        )}

        <div className="fo-del">
          <div>
            <label className="fo-etikett" htmlFor="nt-kategori">Kategori</label>
            <div className="fo-valj">
              <select id="nt-kategori" className="fo-falt" value={kategori} onChange={e => setKategori(e.target.value)}>
                <option value="">Välj kategori</option>
                {STATIC_CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </div>
          </div>

          <div>
            <label className="fo-etikett" htmlFor="nt-rubrik">
              Rubrik
              {title.length > 160 && <span>{title.length} av 200 tecken</span>}
            </label>
            <input
              id="nt-rubrik"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={oNamn ? `Vad undrar du om ${oNamn}?` : 'Vad handlar det om?'}
              maxLength={200}
              className="fo-falt"
            />
            {/* Snabbförslag visas bara om man kom via en ö-sida och rubriken är tom */}
            {oNamn && !title && (
              <div className="fo-chippar" style={{ marginTop: 10 }}>
                {[
                  'Bästa restaurangen?',
                  'Tips för nybörjare?',
                  'Barnvänlig ö?',
                  'Hur tar man sig dit?',
                  'Vad ska man inte missa?',
                  'Bästa badplatsen?',
                ].map(s => (
                  <button key={s} type="button" className="fo-chip" onClick={() => setTitle(s)}>{s}</button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="fo-etikett" htmlFor="nt-text">
              Text
              {body.length > 9000 && <span>{body.length.toLocaleString('sv-SE')} av 10 000 tecken</span>}
            </label>
            <textarea
              id="nt-text"
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Berätta mer: ju fler detaljer, desto bättre svar"
              rows={7}
              maxLength={10000}
              className="fo-falt"
            />
          </div>
        </div>

        {err && <p role="alert" className="fo-fel">{err}</p>}

        <button type="submit" disabled={loading} className="fo-skicka press-feedback">
          {loading ? 'Publicerar…' : <><Icon name="send" size={17} stroke={2.1} />Publicera diskussion</>}
        </button>

        <p className="fo-notis">
          <Icon name="messageCircle" size={16} stroke={1.9} />
          Håll en trevlig ton. Nya användares inlägg granskas kort innan publicering.
        </p>
      </form>
    </div>
  )
}

export default function NyTradPage() {
  return (
    <Suspense>
      <NyTradForm />
    </Suspense>
  )
}

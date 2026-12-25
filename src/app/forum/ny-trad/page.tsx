'use client'
import { useState, useRef, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient, getViewer } from '@/lib/supabase'
import { analytics } from '@/lib/analytics'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import { foreslaKategori } from '@/lib/forumForslag'
import { oarIText, ofragor } from '@/lib/forumO'
import { lasUtkast, rensaUtkast, sparaUtkast } from '@/lib/forumUtkast'
import { bildUtanMetadata, FEL_BILD } from '@/lib/komprimeraBild'
import Icon from '@/components/Icon'
import { O_NAMN } from '@/lib/oNamn'
import Hav from '../Hav'
import InlaggVantar from '../InlaggVantar'
import LiknandeFragor from './LiknandeFragor'
import OVal from './OVal'

const UTKAST = 'ny-trad'
const MAX_BILDER = 4
/** Loppis har ett eget formulär med pris och bilder. Härifrån gick en annons aldrig att publicera. */
const KATEGORIER = STATIC_CATEGORIES.filter(c => c.id !== 'loppis')

/**
 * Ställ en fråga (Tom 2026-12-25). Rubriken först, för det är den man har i huvudet. Kategorin och ön föreslås
 * ur texten, och kontot kommer sist: förut mötte en ny besökare "Du behöver ett konto" innan första fältet.
 */
function NyTradForm() {
  const router       = useRouter()
  const sp           = useSearchParams()
  const preCategory  = KATEGORIER.some(c => c.id === sp.get('kategori')) ? sp.get('kategori')! : ''
  const preIsland    = Object.hasOwn(O_NAMN, sp.get('island') ?? '') ? sp.get('island')! : null
  const preTitel     = sp.get('titel')?.slice(0, 200) ?? ''

  /** Det skribenten själv har valt. Tomt: förslaget gäller. */
  const [valdKategori, setValdKategori] = useState(preCategory)
  const [o, setO]                 = useState<string | null>(preIsland)
  const [title, setTitle]         = useState(preTitel)
  const [body, setBody]           = useState('')
  const [bilder, setBilder]       = useState<string[]>([])
  const [laddarUpp, setLaddarUpp] = useState(false)
  const [loading, setLoading]     = useState(false)
  const [err, setErr]             = useState('')
  const [pendingKategori, setPendingKategori] = useState('')
  const [tillbaka, setTillbaka]   = useState(false)
  /** undefined tills svaret kommer */
  const [inloggad, setInloggad]   = useState<boolean | undefined>(undefined)
  const honeypotRef               = useRef<HTMLInputElement>(null)
  const filRef                    = useRef<HTMLInputElement>(null)
  const redo                      = useRef(false)

  const valdaOar = o === null ? oarIText(title).slice(0, 3) : o ? [o] : []
  const forslag  = foreslaKategori(title, body, valdaOar.length > 0)
  const kategori = valdKategori || forslag || ''
  const vald     = KATEGORIER.find(c => c.id === preCategory)

  // Lägg tillbaka det som skrevs. Kom man hit med en ny färdig rubrik gäller den, om man inte just har loggat in.
  useEffect(() => {
    const u = lasUtkast(UTKAST)
    if (u && (u.vantar || !preTitel || u.titel === preTitel)) {
      if (u.titel) setTitle(u.titel)
      if (u.text) setBody(u.text)
      if (u.kategori && (u.vantar || !preCategory)) setValdKategori(u.kategori)
      if (u.o !== undefined && (u.vantar || !preIsland)) setO(u.o)
    }
    void getViewer(createClient()).then(({ data }) => {
      setInloggad(!!data.user)
      setTillbaka(!!data.user && !!u?.vantar)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bara när sidan öppnas
  }, [])

  useEffect(() => {
    if (!redo.current) { redo.current = true; return } // första gången är fälten tomma
    sparaUtkast(UTKAST, { titel: title, text: body, kategori: valdKategori, o })
  }, [title, body, valdKategori, o])

  function tillKonto(ny: boolean) {
    sparaUtkast(UTKAST, { titel: title, text: body, kategori: valdKategori, o, vantar: true })
    window.location.href = `/logga-in?mode=${ny ? 'ny' : 'login'}&returnTo=${encodeURIComponent('/forum/ny-trad')}`
  }

  async function laggTillBild(fil: File) {
    setErr('')
    setLaddarUpp(true)
    try {
      const klar = await bildUtanMetadata(fil).catch(() => null)
      if (!klar) { setErr(FEL_BILD); return }
      const fd = new FormData()
      fd.append('file', klar)
      const res = await fetch('/api/forum/upload-image', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) { setErr(data.error ?? 'Bilden gick inte att ladda upp. Försök igen.'); return }
      setBilder(b => [...b, data.url as string])
    } catch {
      setErr('Bilden gick inte att ladda upp. Kontrollera nätet och försök igen.')
    } finally {
      setLaddarUpp(false)
      if (filRef.current) filRef.current.value = ''
    }
  }

  /** Säger vad som saknas och ställer sig i det fältet. */
  function stopp(text: string, falt: string) {
    setErr(text)
    document.getElementById(falt)?.focus()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (honeypotRef.current?.value) return
    const text = [body.trim(), ...bilder.map(b => `[img:${b}]`)].join('\n\n')
    if (title.trim().length < 5)    { stopp('Skriv din fråga som en rubrik, minst 5 tecken.', 'nt-rubrik'); return }
    if (body.trim().length < 10)    { stopp('Berätta lite mer, minst 10 tecken.', 'nt-text'); return }
    if (text.length > 10000)        { stopp('Texten är för lång (max 10 000 tecken).', 'nt-text'); return }
    if (!kategori)                  { stopp('Välj en kategori.', 'nt-kategori'); return }
    if (inloggad === false)         { tillKonto(true); return }

    setLoading(true)
    try {
      const { data: { user } } = await createClient().auth.getUser()
      if (!user) { tillKonto(false); return }

      const res = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: kategori, title: title.trim(), body: text, ...(o !== null && { islandSlug: o }) }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Något gick fel.'); setLoading(false); return }
      analytics.forumPostCreated({ category: kategori })
      rensaUtkast(UTKAST)
      if (data.in_spam_queue) {
        // Tråden granskas innan den syns (lib/forumRegel.ts). Navigera INTE till trådsidan, den ger 404.
        setPendingKategori(kategori)
        setLoading(false)
      } else {
        router.push(`/forum/${kategori}/${data.id}?ny=1`)
      }
    } catch {
      setErr('Nätverksfel. Försök igen.')
      setLoading(false)
    }
  }

  // ── Kvittot när tråden väntar på granskning ──────────────────────────────
  if (pendingKategori) {
    const catName = STATIC_CATEGORIES.find(c => c.id === pendingKategori)?.name ?? pendingKategori
    return (
      <InlaggVantar rubrik="Din fråga är inskickad!" href={`/forum/${pendingKategori}`} knapp={`Tillbaka till ${catName}`}>
        Den innehåller en länk, en bild eller ett ord som vi kontrollerar först. När vi har läst den visas den i <strong>{catName}</strong>.
      </InlaggVantar>
    )
  }

  const oNamn = preIsland ? O_NAMN[preIsland] : undefined
  return (
    <div className="fo-sida">
      <Hav till={preIsland && oNamn ? { href: `/forum/o/${preIsland}`, namn: oNamn } : vald ? { href: `/forum/${vald.id}`, namn: vald.name } : { href: '/forum', namn: 'Forum' }}>
        <h1 className="fo-hav-titel">{oNamn ? `Fråga om ${oNamn}` : 'Ställ en fråga'}</h1>
        <p className="fo-hav-om">Eller berätta något du själv har lärt dig</p>
      </Hav>

      <form onSubmit={handleSubmit} className="fo-sidan fo-form" noValidate>
        {/* Honeypot */}
        <input ref={honeypotRef} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
          style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />

        {tillbaka && (
          <p role="status" className="fo-tillbaka"><Icon name="check" size={18} stroke={2.4} />Välkommen! Det du skrev ligger kvar. Läs igenom det och tryck på Publicera.</p>
        )}

        <div className="fo-del">
          <div>
            <label className="fo-etikett" htmlFor="nt-rubrik">
              Vad undrar du?
              {title.length > 160 && <span>{title.length} av 200 tecken</span>}
            </label>
            <input
              id="nt-rubrik"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={oNamn ? `Till exempel resan till ${oNamn}` : 'Skriv frågan i en mening'}
              maxLength={200}
              autoComplete="off"
              className="fo-falt"
            />
            {/* Färdiga frågor visas bara om man kom via en ö och rubriken är tom */}
            {preIsland && !title && (
              <div className="fo-chippar" style={{ marginTop: 10 }}>
                {ofragor(preIsland).map(s => (
                  <button key={s} type="button" className="fo-chip fo-chip--lang" onClick={() => setTitle(s)}>{s}</button>
                ))}
              </div>
            )}
            <LiknandeFragor rubrik={title} />
          </div>

          <div>
            <label className="fo-etikett" htmlFor="nt-text">
              Berätta lite mer
              {body.length > 9000 && <span>{body.length.toLocaleString('sv-SE')} av 10 000 tecken</span>}
            </label>
            <textarea
              id="nt-text"
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Vilken båt, när på året och vad du redan har provat"
              rows={5}
              maxLength={10000}
              className="fo-falt"
            />
            {inloggad && (
              <>
                {bilder.length > 0 && (
                  <div className="fo-bilder fo-bilder--fraga">
                    {bilder.map((b, i) => (
                      <div key={b}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={b} alt={`Bild ${i + 1}`} />
                        <button type="button" className="fo-bild-knapp" aria-label={`Ta bort bild ${i + 1}`} onClick={() => setBilder(alla => alla.filter(x => x !== b))}>
                          <Icon name="x" size={17} stroke={2.4} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {bilder.length < MAX_BILDER && (
                  <div className="fo-verktyg">
                    <button type="button" className="fo-verktyg-knapp" disabled={laddarUpp || loading} onClick={() => filRef.current?.click()}>
                      <Icon name="image" size={17} stroke={1.9} />
                      {laddarUpp ? 'Laddar upp…' : 'Lägg till en bild'}
                    </button>
                    <input ref={filRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) void laggTillBild(f) }} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="fo-del">
          <div>
            <label className="fo-etikett" htmlFor="nt-kategori">Kategori{!valdKategori && forslag && <span>Vårt förslag</span>}</label>
            <div className="fo-valj">
              <select id="nt-kategori" className="fo-falt" value={kategori} onChange={e => setValdKategori(e.target.value)}>
                <option value="" disabled>Välj kategori</option>
                {KATEGORIER.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
              <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </div>
            <p className="fo-hjalp">Ska du sälja något? <Link href="/forum/loppis/ny-annons" className="fo-textlank">Lägg upp en annons</Link></p>
          </div>
          <OVal valda={valdaOar} onValj={setO} />
        </div>

        {err && <p role="alert" className="fo-fel">{err}</p>}

        <button type="submit" disabled={loading || laddarUpp} className="fo-skicka press-feedback">
          {loading ? 'Publicerar…' : inloggad === false ? 'Skapa konto och publicera' : <><Icon name="send" size={17} stroke={2.1} />Publicera</>}
        </button>
        {inloggad === false && (
          <button type="button" className="fo-knapp fo-knapp--mer fo-knapp--mitt" onClick={() => tillKonto(false)}>Har du redan ett konto? Logga in</button>
        )}

        <p className="fo-notis">
          <Icon name="messageCircle" size={16} stroke={1.9} />
          {inloggad === false
            ? 'Det du har skrivit ligger kvar när kontot är klart. Då kan du också lägga till en bild.'
            : 'Håll en trevlig ton. Länkar och bilder från nya användare granskas innan de syns.'}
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

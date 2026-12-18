'use client'
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase'
import {
  AGAR_BUCKET, delarAttLaggaTill, JPEG_KVALITET, MAX_BILDER, skalaMatt, type ProfilDel,
} from '@/lib/agarBidrag'

/**
 * Ruta för den som driver stället (Toms beslut D 2026-12-05, formulär 2026-12-14).
 *
 * Vi mejlar verksamheter och länkar till deras profil med ?fran=mejl. Då visas
 * den här rutan. Andra besökare ser den aldrig. Parametern läses i
 * webbläsaren, så att platssidan kan ligga kvar färdigbyggd i cachen.
 *
 * Rutan visar vad ägaren kan lägga till (inte vad som "saknas") och har ett
 * formulär för bilder och text. Bilderna skalas ned och görs om till JPEG här
 * i webbläsaren innan de laddas upp; det tar också bort platsdata ur bilden.
 * Inget publiceras automatiskt: teamet går igenom allt i /admin/agarbidrag.
 */

type Bild = { id: string; fil: File; url: string }
type Lage = 'stangd' | 'oppen' | 'skickar' | 'klar'

function rapportera(placeId: string, handelse: 'visad' | 'oppnad') {
  try {
    void fetch('/api/agare/handelse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placeId, handelse }),
      keepalive: true,
    }).catch(() => undefined)
  } catch { /* mätningen får aldrig stoppa rutan */ }
}

async function tillJpeg(fil: File): Promise<Blob> {
  let kalla: ImageBitmap | HTMLImageElement
  try {
    kalla = await createImageBitmap(fil, { imageOrientation: 'from-image' })
  } catch {
    kalla = await new Promise<HTMLImageElement>((ok, fel) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = () => fel(new Error('bild'))
      img.src = URL.createObjectURL(fil)
    })
  }
  const { w, h } = skalaMatt(kalla.width, kalla.height)
  if (!w || !h) throw new Error('bild')
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('bild')
  ctx.drawImage(kalla, 0, 0, w, h)
  return new Promise((ok, fel) => canvas.toBlob(b => (b ? ok(b) : fel(new Error('bild'))), 'image/jpeg', JPEG_KVALITET))
}

export default function PlaceAgarRuta({ placeId, namn, delar }: {
  placeId: string
  namn: string
  delar: ProfilDel[]
}) {
  const [visa, setVisa] = useState(false)
  const [lage, setLage] = useState<Lage>('stangd')
  const [bilder, setBilder] = useState<Bild[]>([])
  const [fel, setFel] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const filRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const fran = new URLSearchParams(window.location.search).get('fran') === 'mejl'
      setVisa(fran)
      if (fran) rapportera(placeId, 'visad')
    } catch { /* ingen ruta */ }
  }, [placeId])

  // Förhandsbilderna släpps när rutan försvinner (och en i taget i taBort).
  const bilderRef = useRef<Bild[]>([])
  bilderRef.current = bilder
  useEffect(() => () => bilderRef.current.forEach(b => URL.revokeObjectURL(b.url)), [])

  if (!visa) return null

  const { finns, kan } = delarAttLaggaTill(delar)

  function oppna() {
    setLage('oppen')
    rapportera(placeId, 'oppnad')
  }

  function laggTill(e: React.ChangeEvent<HTMLInputElement>) {
    const nya = Array.from(e.target.files ?? []).filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    e.target.value = ''
    const plats = Math.max(0, MAX_BILDER - bilder.length)
    setFel(nya.length > plats ? `Högst ${MAX_BILDER} bilder åt gången.` : null)
    const tillagda = nya.slice(0, plats).map(fil => ({ id: `${fil.name}-${fil.size}-${Math.random()}`, fil, url: URL.createObjectURL(fil) }))
    setBilder(gamla => [...gamla, ...tillagda])
  }

  function taBort(id: string) {
    const b = bilder.find(x => x.id === id)
    if (b) URL.revokeObjectURL(b.url)
    setBilder(gamla => gamla.filter(x => x.id !== id))
  }

  async function skicka(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const omStallet = String(fd.get('omStallet') ?? '')
    const sasong = String(fd.get('sasong') ?? '')
    const epost = String(fd.get('epost') ?? '').trim()
    if (bilder.length === 0 && !omStallet.trim() && !sasong.trim()) {
      setFel('Lägg till minst en bild eller några rader.')
      return
    }
    if (!epost) {
      setFel('Skriv en e-postadress så att vi kan svara er.')
      return
    }
    setFel(null)
    setLage('skickar')
    try {
      setStatus('Förbereder…')
      const start = await fetch('/api/agare/bidrag/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placeId, antal: bilder.length }),
      })
      const s = await start.json().catch(() => ({}))
      if (!start.ok) throw new Error(s.error || 'Något gick fel. Prova igen.')

      const supabase = createClient()
      const klara: string[] = []
      for (let i = 0; i < bilder.length; i++) {
        setStatus(`Laddar upp bild ${i + 1} av ${bilder.length}…`)
        const u = s.uppladdningar?.[i] as { path: string; token: string } | undefined
        const bild = bilder[i]
        if (!u || !bild) throw new Error('Något gick fel. Prova igen.')
        const jpeg = await tillJpeg(bild.fil).catch(() => null)
        if (!jpeg) throw new Error(`Bild ${i + 1} gick inte att läsa. Prova en annan bild.`)
        const { error } = await supabase.storage.from(AGAR_BUCKET).uploadToSignedUrl(u.path, u.token, jpeg, { contentType: 'image/jpeg' })
        if (error) throw new Error(`Bild ${i + 1} kunde inte laddas upp. Prova igen.`)
        klara.push(u.path)
      }

      setStatus('Skickar…')
      const svar = await fetch('/api/agare/bidrag/skicka', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: s.id, omStallet, sasong, epost,
          namn: String(fd.get('namn') ?? ''),
          fotograf: String(fd.get('fotograf') ?? ''),
          bilder: klara,
        }),
      })
      const d = await svar.json().catch(() => ({}))
      if (!svar.ok) throw new Error(d.error || 'Något gick fel. Prova igen.')
      setLage('klar')
    } catch (err) {
      setFel(err instanceof Error ? err.message : 'Något gick fel. Prova igen.')
      setLage('oppen')
    } finally {
      setStatus('')
    }
  }

  return (
    <section className="agar-ruta" aria-labelledby="agar-ruta-rubrik">
      <div className="agar-ruta-topp">
        <span className="agar-ruta-etikett">Till er som driver stället</span>
        <span className="agar-ruta-not">Syns bara via länken i vårt mejl</span>
      </div>

      {lage === 'klar' ? (
        <div role="status">
          <h2 id="agar-ruta-rubrik" className="agar-ruta-rubrik">Tack, vi har fått det</h2>
          <p className="agar-ruta-text">Vi går igenom bilderna och texten och lägger in dem på profilen. Ni får ett mejl när det är gjort, oftast inom ett par vardagar.</p>
        </div>
      ) : (
        <>
          <h2 id="agar-ruta-rubrik" className="agar-ruta-rubrik">Er profil på Svalla</h2>
          <p className="agar-ruta-text">Båtfolk som planerar sina turer hittar {namn} här. Med era egna bilder och några rader i er ton blir profilen er skylt mot sjön. Det kostar ingenting.</p>

          {kan.length > 0 && (
            <>
              <div className="agar-ruta-underrubrik">Det här kan ni lägga till</div>
              <ul className="agar-ruta-lista">
                {kan.map(t => (
                  <li key={t}><span className="agar-plus" aria-hidden="true">+</span><span>{t}</span></li>
                ))}
              </ul>
            </>
          )}
          {finns.length > 0 && (
            <p className="agar-ruta-finns">Redan med: {finns.map(f => f.toLowerCase()).join(', ')}.</p>
          )}

          {lage === 'stangd' ? (
            <button type="button" className="agar-ruta-knapp" onClick={oppna}>Lägg till bilder och text</button>
          ) : (
            <form className="agar-form" onSubmit={skicka} noValidate>
              <div className="agar-falt">
                <span className="agar-etikett" id="agar-bilder-etikett">Bilder <span className="agar-valfri">högst {MAX_BILDER}</span></span>
                {bilder.length > 0 && (
                  <ul className="agar-tummar" aria-labelledby="agar-bilder-etikett">
                    {bilder.map((b, i) => (
                      <li key={b.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={b.url} alt={`Vald bild ${i + 1}`} />
                        <button type="button" onClick={() => taBort(b.id)} aria-label={`Ta bort bild ${i + 1}`} disabled={lage === 'skickar'}>×</button>
                      </li>
                    ))}
                  </ul>
                )}
                {bilder.length < MAX_BILDER && (
                  <button type="button" className="agar-valj" onClick={() => filRef.current?.click()} disabled={lage === 'skickar'}>
                    {bilder.length === 0 ? 'Välj bilder' : 'Lägg till fler'}
                  </button>
                )}
                <input ref={filRef} id="agar-filer" type="file" accept="image/*" multiple hidden onChange={laggTill} />
              </div>

              <label className="agar-falt">
                <span className="agar-etikett">Några rader om stället</span>
                <textarea id="agar-om" name="omStallet" rows={4} maxLength={2500} placeholder="Vad serverar ni, vad gör stället speciellt, var lägger man till?" />
              </label>
              <label className="agar-falt">
                <span className="agar-etikett">Säsong och öppettider <span className="agar-valfri">valfritt</span></span>
                <textarea id="agar-sasong" name="sasong" rows={2} maxLength={1200} placeholder="Till exempel: midsommar till mitten av augusti, varje dag 11–22" />
              </label>
              <div className="agar-rad">
                <label className="agar-falt">
                  <span className="agar-etikett">Ert namn</span>
                  <input id="agar-namn" name="namn" type="text" autoComplete="name" maxLength={120} />
                </label>
                <label className="agar-falt">
                  <span className="agar-etikett">E-post</span>
                  <input id="agar-epost" name="epost" type="email" autoComplete="email" inputMode="email" maxLength={200} required />
                </label>
              </div>
              <label className="agar-falt">
                <span className="agar-etikett">Fotograf <span className="agar-valfri">så skriver vi ut namnet vid bilderna</span></span>
                <input id="agar-fotograf" name="fotograf" type="text" maxLength={120} />
              </label>

              {fel && <p className="agar-fel" role="alert">{fel}</p>}

              <button type="submit" className="agar-ruta-knapp" disabled={lage === 'skickar'} aria-busy={lage === 'skickar'}>
                {lage === 'skickar' ? (status || 'Skickar…') : 'Skicka till Svalla'}
              </button>
              <p className="agar-ruta-fot">Inget publiceras innan vi har gått igenom det. Genom att skicka intygar ni att ni får använda bilderna. Vi använder e-posten bara för att svara er.</p>
            </form>
          )}
        </>
      )}
    </section>
  )
}

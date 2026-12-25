'use client'
/**
 * Annonsformuläret på /forum/loppis/ny-annons. Inloggningen kontrolleras i page.tsx.
 *
 * Bygger en `listing_data` JSONB istället för ren markdown-body. Resultatet
 * rendras av LoppisListingCard på trådsidan.
 */
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Icon from '@/components/Icon'
import Hav from '../../Hav'
import InlaggVantar from '../../InlaggVantar'
import AnnonsFalt, { type Skick, type Slag, type Spec } from '../AnnonsFalt'
import { analytics } from '@/lib/analytics'
import { bildUtanMetadata, FEL_BILD } from '@/lib/komprimeraBild'

export default function NyAnnonsForm() {
  const router = useRouter()

  // Formulärtillstånd
  const [title, setTitle]         = useState('')
  const [price, setPrice]         = useState('')
  const [condition, setCondition] = useState<Skick>('Bra')
  const [category, setCategory]   = useState<Slag>('Båt')
  const [location, setLocation]   = useState('')
  const [body, setBody]           = useState('')
  const [externalLink, setExternalLink] = useState('')
  const [images, setImages]       = useState<string[]>([])
  const [specs, setSpecs]         = useState<Spec[]>([
    { label: 'Modell', value: '' },
    { label: 'Årsmodell', value: '' },
  ])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [vantar, setVantar]       = useState(false)
  const [err, setErr]             = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (vantar) {
    return (
      <InlaggVantar rubrik="Annonsen är inskickad!" href="/loppis/mina-annonser" knapp="Till Mina annonser">
        Bilder och länkar från nya säljare granskas först. När vi har godkänt annonsen visas den i <strong>Loppis</strong>. Du ser den redan nu under Mina annonser.
      </InlaggVantar>
    )
  }

  async function handleImageUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    setErr('')
    if (images.length + files.length > 8) {
      setErr('Max 8 bilder per annons.')
      return
    }
    setUploading(true)
    try {
      const uploadedUrls: string[] = []
      for (const file of Array.from(files)) {
        if (file.size > 8 * 1024 * 1024) {
          setErr(`${file.name} är för stor (max 8 MB).`)
          continue
        }
        const fd = new FormData()
        const klar = await bildUtanMetadata(file).catch(() => null)
        if (!klar) { setErr(FEL_BILD); continue }
        fd.append('file', klar)
        const res = await fetch('/api/forum/upload-image', { method: 'POST', body: fd })
        const data = await res.json()
        if (!res.ok) {
          setErr(data.error ?? 'Uppladdning misslyckades.')
          continue
        }
        uploadedUrls.push(data.url)
      }
      setImages(prev => [...prev, ...uploadedUrls])
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function moveImage(idx: number, dir: -1 | 1) {
    setImages(prev => {
      const copy = [...prev]
      const ni = idx + dir
      if (ni < 0 || ni >= copy.length) return prev
      const tmp = copy[idx]!
      copy[idx] = copy[ni]!
      copy[ni] = tmp
      return copy
    })
  }

  function removeImage(idx: number) {
    setImages(prev => prev.filter((_, i) => i !== idx))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')

    // Validering
    if (title.trim().length < 5)    { setErr('Rubrik måste vara minst 5 tecken.'); return }
    if (title.trim().length > 200)  { setErr('Rubrik är för lång (max 200 tecken).'); return }
    const priceNum = price.trim() === '' ? null : Number(price.replace(/\s/g, ''))
    if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
      setErr('Ogiltigt pris.'); return
    }
    if (images.length < 1) { setErr('Lägg till minst en bild.'); return }
    if (externalLink.trim() && !/^https?:\/\//i.test(externalLink.trim())) {
      setErr('Extern länk måste börja med http:// eller https://'); return
    }

    setSubmitting(true)
    try {
      const cleanedSpecs = specs
        .map(s => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter(s => s.label && s.value)

      const listingData = {
        price:         priceNum,
        currency:      'SEK',
        condition,
        category,
        images,
        specs:         cleanedSpecs,
        location:      location.trim() || null,
        external_link: externalLink.trim() || null,
        status:        'aktiv',
      }

      const res = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: 'loppis',
          title: title.trim(),
          body: body.trim() || ' ', // tillåts vara tom; min 1 tecken för loppis
          listingData,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Kunde inte spara annonsen.'); setSubmitting(false); return }
      analytics.forumPostCreated({ category: 'loppis' })
      // Väntar annonsen på granskning finns ingen sida att visa ännu: den gav förut 404.
      if (data.in_spam_queue) { setVantar(true); window.scrollTo(0, 0); return }
      router.push(`/forum/loppis/${data.id}`)
    } catch {
      setErr('Nätverksfel. Försök igen.')
      setSubmitting(false)
    }
  }

  return (
    <div className="fo-sida">
      <Hav till={{ href: '/forum/loppis', namn: 'Loppis & köp/sälj' }}>
        <h1 className="fo-hav-titel">Lägg upp annons</h1>
      </Hav>

      <form onSubmit={handleSubmit} className="fo-sidan fo-form">
        {/* Bilderna är viktigast och står först */}
        <div className="fo-del">
          <div className="fo-etikett">Bilder<span>{images.length} av 8</span></div>
          <p className="fo-hjalp">Minst en bild, gärna tagen i dagsljus. Den första visas störst.</p>
          {images.length > 0 && (
            <div className="fo-bilder">
              {images.map((url, i) => (
                <div key={url}>
                  <Image src={url} alt={`Bild ${i + 1}`} fill sizes="240px" style={{ objectFit: 'cover' }} />
                  {i === 0 && <span className="fo-annons-marke">Första bilden</span>}
                  <button type="button" className="fo-bild-knapp" style={{ top: 6, right: 6 }} onClick={() => removeImage(i)} aria-label={`Ta bort bild ${i + 1}`}>
                    <Icon name="x" size={17} stroke={2.3} />
                  </button>
                  <button type="button" className="fo-bild-knapp" style={{ bottom: 6, left: 6 }} onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label={`Flytta bild ${i + 1} framåt`}>
                    <Icon name="chevronLeft" size={17} stroke={2.4} />
                  </button>
                  <button type="button" className="fo-bild-knapp" style={{ bottom: 6, right: 6 }} onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} aria-label={`Flytta bild ${i + 1} bakåt`}>
                    <Icon name="chevronRight" size={17} stroke={2.4} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {images.length < 8 && (
            <button type="button" className="fo-lagg-till" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Icon name="image" size={19} stroke={1.9} />
              {uploading ? 'Laddar upp…' : images.length === 0 ? 'Lägg till bilder' : 'Lägg till fler bilder'}
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            onChange={(e) => handleImageUpload(e.target.files)}
            style={{ display: 'none' }}
          />
        </div>

        <AnnonsFalt
          title={title} setTitle={setTitle} price={price} setPrice={setPrice}
          category={category} setCategory={setCategory} condition={condition} setCondition={setCondition}
          location={location} setLocation={setLocation} specs={specs} setSpecs={setSpecs}
          body={body} setBody={setBody} externalLink={externalLink} setExternalLink={setExternalLink}
        />

        {err && <p role="alert" className="fo-fel">{err}</p>}

        <button type="submit" disabled={submitting || uploading} className="fo-skicka press-feedback">
          {submitting ? 'Publicerar…' : 'Publicera annons'}
        </button>
        <p className="fo-notis">Du ansvarar själv för innehållet i annonsen.</p>
      </form>
    </div>
  )
}

'use client'
/**
 * LoppisEditForm — client form för att uppdatera titel/pris/specs/beskrivning
 * /plats/skick/kategori/extern länk på en publicerad Loppis-annons.
 * PATCH:ar /api/forum/threads/[id]/listing och routar tillbaka till annonsen.
 */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Hav from '../../../Hav'
import AnnonsFalt, { CATEGORIES, CONDITIONS, type Skick, type Slag, type Spec } from '../../AnnonsFalt'

interface Props {
  threadId: string
  initial: {
    title: string
    body: string
    price: string
    condition: string
    category: string
    location: string
    externalLink: string
    specs: Spec[]
  }
}

export default function LoppisEditForm({ threadId, initial }: Props) {
  const router = useRouter()
  const [title, setTitle]         = useState(initial.title)
  const [price, setPrice]         = useState(initial.price)
  const [condition, setCondition] = useState<Skick>(
    (CONDITIONS as readonly string[]).includes(initial.condition) ? initial.condition as Skick : 'Bra'
  )
  const [category, setCategory]   = useState<Slag>(
    (CATEGORIES as readonly string[]).includes(initial.category) ? initial.category as Slag : 'Båt'
  )
  const [location, setLocation]   = useState(initial.location)
  const [body, setBody]           = useState(initial.body)
  const [externalLink, setExternalLink] = useState(initial.externalLink)
  const [specs, setSpecs]         = useState<Spec[]>(initial.specs)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr]             = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (title.trim().length < 5)   { setErr('Rubrik minst 5 tecken.'); return }
    if (title.trim().length > 200) { setErr('Rubrik max 200 tecken.'); return }
    const priceNum = price.trim() === '' ? null : Number(price.replace(/\s/g, ''))
    if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
      setErr('Ogiltigt pris.'); return
    }
    if (externalLink.trim() && !/^https?:\/\//i.test(externalLink.trim())) {
      setErr('Extern länk måste börja med http:// eller https://'); return
    }

    setSubmitting(true)
    try {
      const cleanedSpecs = specs
        .map(s => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter(s => s.label && s.value)

      const res = await fetch(`/api/forum/threads/${threadId}/listing`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          body:  body.trim(),
          listingData: {
            price:         priceNum,
            condition,
            category,
            specs:         cleanedSpecs,
            location:      location.trim() || null,
            external_link: externalLink.trim() || null,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErr(data.error ?? 'Kunde inte spara ändringarna.')
        setSubmitting(false)
        return
      }
      router.push(`/forum/loppis/${threadId}`)
      router.refresh()
    } catch {
      setErr('Nätverksfel.')
      setSubmitting(false)
    }
  }

  return (
    <div className="fo-sida">
      <Hav till={{ href: `/forum/loppis/${threadId}`, namn: 'Annonsen' }}>
        <h1 className="fo-hav-titel">Redigera annons</h1>
        <p className="fo-hav-om">Bilder, status och boost ändrar du direkt på annonsen.</p>
      </Hav>

      <form onSubmit={handleSubmit} className="fo-sidan fo-form">
        <AnnonsFalt
          title={title} setTitle={setTitle} price={price} setPrice={setPrice}
          category={category} setCategory={setCategory} condition={condition} setCondition={setCondition}
          location={location} setLocation={setLocation} specs={specs} setSpecs={setSpecs}
          body={body} setBody={setBody} externalLink={externalLink} setExternalLink={setExternalLink}
        />

        {err && <p role="alert" className="fo-fel">{err}</p>}

        <div className="fo-form-knappar">
          <Link href={`/forum/loppis/${threadId}`} className="fo-ny fo-ny--ljus">Avbryt</Link>
          <button type="submit" disabled={submitting} className="fo-skicka press-feedback">
            {submitting ? 'Sparar…' : 'Spara ändringar'}
          </button>
        </div>
      </form>
    </div>
  )
}

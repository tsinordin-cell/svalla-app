'use client'
import { useId } from 'react'
import Icon from '@/components/Icon'

/** Fälten i en annons. Samma i Lägg upp annons och Redigera annons, så att de inte glider isär. */
export const CONDITIONS = ['Nyskick', 'Mycket bra', 'Bra', 'Acceptabelt', 'Renoveringsobjekt'] as const
export const CATEGORIES = ['Båt', 'Motor', 'Tillbehör', 'Säkerhet', 'Övrigt'] as const
export type Skick = typeof CONDITIONS[number]
export type Slag = typeof CATEGORIES[number]
export interface Spec { label: string; value: string }

const MAX_SPECS = 12

export default function AnnonsFalt(p: {
  title: string; setTitle: (v: string) => void
  price: string; setPrice: (v: string) => void
  category: Slag; setCategory: (v: Slag) => void
  condition: Skick; setCondition: (v: Skick) => void
  location: string; setLocation: (v: string) => void
  specs: Spec[]; setSpecs: (f: (forut: Spec[]) => Spec[]) => void
  body: string; setBody: (v: string) => void
  externalLink: string; setExternalLink: (v: string) => void
}) {
  const id = useId()
  const andraSpec = (i: number, falt: keyof Spec, v: string) => p.setSpecs(f => f.map((s, n) => n === i ? { ...s, [falt]: v } : s))
  return (
    <>
      <div className="fo-del">
        <div>
          <label className="fo-etikett" htmlFor={`${id}-rubrik`}>Rubrik</label>
          <input id={`${id}-rubrik`} type="text" className="fo-falt" value={p.title} onChange={e => p.setTitle(e.target.value)}
            placeholder="Comfort 32 från 1979" maxLength={200} required />
        </div>
        <div>
          <label className="fo-etikett" htmlFor={`${id}-pris`}>Pris i kronor</label>
          <input id={`${id}-pris`} type="text" inputMode="numeric" className="fo-falt" value={p.price}
            onChange={e => p.setPrice(e.target.value.replace(/[^0-9 ]/g, ''))} placeholder="150 000" aria-describedby={`${id}-prishjalp`} />
          <p className="fo-hjalp" id={`${id}-prishjalp`}>Lämna tomt för ”Pris på förfrågan”. Skriv 0 om du skänker bort det.</p>
        </div>
      </div>

      <div className="fo-del">
        <Val rubrik="Kategori" alla={CATEGORIES} vald={p.category} valj={p.setCategory} />
        <Val rubrik="Skick" alla={CONDITIONS} vald={p.condition} valj={p.setCondition} />
        <div>
          <label className="fo-etikett" htmlFor={`${id}-plats`}>Plats</label>
          <input id={`${id}-plats`} type="text" className="fo-falt" value={p.location} onChange={e => p.setLocation(e.target.value)}
            placeholder="Halmstad" maxLength={80} />
        </div>
      </div>

      <div className="fo-del" role="group" aria-labelledby={`${id}-spec`}>
        <div className="fo-etikett" id={`${id}-spec`}>Uppgifter<span>{p.specs.length} av {MAX_SPECS}</span></div>
        <p className="fo-hjalp">Modell, årsmodell, längd, motor och annat som köparen frågar om.</p>
        {p.specs.map((s, i) => (
          <div key={i} className="fo-spec">
            <input type="text" className="fo-falt" value={s.label} onChange={e => andraSpec(i, 'label', e.target.value)}
              placeholder="Vad" aria-label={`Uppgift ${i + 1}, vad`} maxLength={40} />
            <input type="text" className="fo-falt" value={s.value} onChange={e => andraSpec(i, 'value', e.target.value)}
              placeholder="Svar" aria-label={`Uppgift ${i + 1}, svar`} maxLength={200} />
            <button type="button" onClick={() => p.setSpecs(f => f.filter((_, n) => n !== i))} aria-label={`Ta bort uppgift ${i + 1}`}>
              <Icon name="x" size={18} stroke={2.1} />
            </button>
          </div>
        ))}
        {p.specs.length < MAX_SPECS && (
          <button type="button" className="fo-verktyg-knapp" style={{ marginTop: 6 }} onClick={() => p.setSpecs(f => [...f, { label: '', value: '' }])}>
            <Icon name="plus" size={17} stroke={2.2} />Lägg till en uppgift
          </button>
        )}
      </div>

      <div className="fo-del">
        <div>
          <label className="fo-etikett" htmlFor={`${id}-text`}>
            Beskrivning
            {p.body.length > 9000 && <span>{p.body.length.toLocaleString('sv-SE')} av 10 000 tecken</span>}
          </label>
          <textarea id={`${id}-text`} className="fo-falt" value={p.body} onChange={e => p.setBody(e.target.value)}
            placeholder="Historik, utrustning och varför du säljer" rows={6} maxLength={10000} aria-describedby={`${id}-texthjalp`} />
          <p className="fo-hjalp" id={`${id}-texthjalp`}>Skriv **så här** för fet text och börja raden med ett minustecken för en lista.</p>
        </div>
        <div>
          <label className="fo-etikett" htmlFor={`${id}-lank`}>Länk till annons på annan sajt<span>Valfritt</span></label>
          <input id={`${id}-lank`} type="url" className="fo-falt" value={p.externalLink} onChange={e => p.setExternalLink(e.target.value)}
            placeholder="https://" maxLength={500} />
        </div>
      </div>
    </>
  )
}

function Val<T extends string>({ rubrik, alla, vald, valj }: { rubrik: string; alla: readonly T[]; vald: T; valj: (v: T) => void }) {
  return (
    <div role="group" aria-label={rubrik}>
      <div className="fo-etikett" aria-hidden="true">{rubrik}</div>
      <div className="fo-chippar">
        {alla.map(v => <button key={v} type="button" className="fo-chip" aria-pressed={vald === v} onClick={() => valj(v)}>{v}</button>)}
      </div>
    </div>
  )
}

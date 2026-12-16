'use client'
import { KATEGORIER, katFarg, katIkon, Svg, type Kat } from './delar'

/**
 * Samma val som rullgardinen "Alla kategorier" i dag: flera kategorier, antal
 * per kategori, rensa. Utseendet sätts av förslagets egen CSS via klassnamnet.
 */
export default function FilterPanel({ klass, valda, vaxla, antalPerKat, antalSynliga, totalt, stang }: {
  klass: string
  valda: Set<Kat>
  vaxla: (k: Kat | 'allt') => void
  antalPerKat: Map<Kat, number>
  antalSynliga: number
  totalt: number
  stang: () => void
}) {
  return (
    <div className={`fp ${klass}`} role="dialog" aria-label="Kategorier">
      <div className="fp-topp">
        <span className="fp-rubrik">Kategorier</span>
        <button type="button" className="fp-rensa" onClick={() => vaxla('allt')} disabled={valda.size === 0}>Rensa</button>
      </div>
      <div className="fp-lista">
        <button type="button" className={`fp-rad ${valda.size === 0 ? 'vald' : ''}`} onClick={() => vaxla('allt')}>
          <span className="fp-ikon fp-ikon-allt" />
          <span className="fp-namn">Alla kategorier</span>
          <span className="fp-antal">{totalt}</span>
          <span className="fp-bock" aria-hidden="true" />
        </button>
        {KATEGORIER.map(k => (
          <button key={k.id} type="button" className={`fp-rad ${valda.has(k.id) ? 'vald' : ''}`} onClick={() => vaxla(k.id)} aria-pressed={valda.has(k.id)}>
            <span className="fp-ikon" style={{ background: katFarg(k.id) }}><Svg html={katIkon(k.id, 15)} /></span>
            <span className="fp-namn">{k.label}</span>
            <span className="fp-antal">{antalPerKat.get(k.id) ?? 0}</span>
            <span className="fp-bock" aria-hidden="true" />
          </button>
        ))}
      </div>
      <button type="button" className="fp-visa" onClick={stang}>Visa {antalSynliga} platser</button>
    </div>
  )
}

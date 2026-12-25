'use client'
/**
 * LoppisFilters — filter-rad ovanför grid på /forum/loppis.
 *
 * - Kategori-chips: Alla, Båt, Motor, Tillbehör, Säkerhet, Övrigt
 * - Pris-range: Min – Max kr (tomt = ingen gräns)
 * - Plats: fritext (substring-match)
 * - "Rensa"-knapp om något filter är aktivt
 *
 * Styrd komponent (rester efter revisionen, 2026-10-07): filtret ägs av
 * LoppisGrid, som också håller URL:en i synk så att filter går att dela och
 * bokmärka. Tidigare läste den här komponenten useSearchParams() och
 * navigerade med router.replace — det tvingade hela kategorisidan att
 * renderas om vid varje besök (CLAUDE.md p27). Nu läser servern aldrig
 * query-strängen, och sidan kan cachas.
 */
import { useEffect, useState } from 'react'

const CATEGORIES = ['Alla', 'Båt', 'Motor', 'Tillbehör', 'Säkerhet', 'Övrigt'] as const

export type LoppisFilter = {
  cat: string | null
  priceMin: number | null
  priceMax: number | null
  location: string | null
}

export const TOMT_FILTER: LoppisFilter = { cat: null, priceMin: null, priceMax: null, location: null }

interface Props {
  filter: LoppisFilter
  onChange: (next: LoppisFilter) => void
  totalCount: number
  filteredCount: number
}

export default function LoppisFilters({ filter, onChange, totalCount, filteredCount }: Props) {
  const currentCat      = filter.cat ?? 'Alla'
  const currentMinStr   = filter.priceMin === null ? '' : String(filter.priceMin)
  const currentMaxStr   = filter.priceMax === null ? '' : String(filter.priceMax)
  const currentLocation = filter.location ?? ''

  const [minStr, setMinStr] = useState(currentMinStr)
  const [maxStr, setMaxStr] = useState(currentMaxStr)
  const [locStr, setLocStr] = useState(currentLocation)

  // Synka lokal state om filtret ändras utifrån (t.ex. läst från URL:en)
  useEffect(() => { setMinStr(currentMinStr) }, [currentMinStr])
  useEffect(() => { setMaxStr(currentMaxStr) }, [currentMaxStr])
  useEffect(() => { setLocStr(currentLocation) }, [currentLocation])

  function setCategory(cat: string) {
    onChange({ ...filter, cat: cat === 'Alla' ? null : cat })
  }

  function applyPriceRange() {
    const sanitize = (s: string) => {
      const cleaned = s.replace(/[^0-9]/g, '')
      return cleaned === '' ? null : Number(cleaned)
    }
    onChange({ ...filter, priceMin: sanitize(minStr), priceMax: sanitize(maxStr) })
  }

  function applyLocation() {
    const trimmed = locStr.trim()
    onChange({ ...filter, location: trimmed === '' ? null : trimmed })
  }

  function clearAll() {
    setMinStr(''); setMaxStr(''); setLocStr('')
    onChange(TOMT_FILTER)
  }

  const hasFilters = currentCat !== 'Alla' || currentMinStr || currentMaxStr || currentLocation

  const faltFilter = !!(currentMinStr || currentMaxStr || currentLocation)
  const [oppen, setOppen] = useState(false)
  // Ett delat filter på pris eller plats ska synas, inte ligga gömt bakom knappen.
  useEffect(() => { if (faltFilter) setOppen(true) }, [faltFilter])

  return (
    <div>
      <div className="fo-val">
        {CATEGORIES.map(c => (
          <button key={c} type="button" className="fo-chip" onClick={() => setCategory(c)} aria-pressed={currentCat === c}>{c}</button>
        ))}
      </div>

      <div className="fo-filter-rad">
        <span aria-live="polite">
          {filteredCount === totalCount
            ? `${totalCount} ${totalCount === 1 ? 'annons' : 'annonser'}`
            : `${filteredCount} av ${totalCount} annonser`}
        </span>
        <div>
          {hasFilters && <button type="button" className="fo-filter-knapp" onClick={clearAll}>Rensa</button>}
          <button type="button" className="fo-filter-knapp fo-filter-knapp--visa" aria-expanded={oppen} aria-controls="loppis-falt" onClick={() => setOppen(o => !o)}>
            Pris och plats
            <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </div>
      </div>

      <div className="fo-filter-falt" id="loppis-falt" data-oppen={oppen}>
        <input
          type="text"
          inputMode="numeric"
          value={minStr}
          onChange={(e) => setMinStr(e.target.value.replace(/[^0-9 ]/g, ''))}
          onBlur={applyPriceRange}
          onKeyDown={(e) => { if (e.key === 'Enter') applyPriceRange() }}
          placeholder="Lägst kr"
          aria-label="Lägsta pris i kronor"
          className="fo-falt"
        />
        <input
          type="text"
          inputMode="numeric"
          value={maxStr}
          onChange={(e) => setMaxStr(e.target.value.replace(/[^0-9 ]/g, ''))}
          onBlur={applyPriceRange}
          onKeyDown={(e) => { if (e.key === 'Enter') applyPriceRange() }}
          placeholder="Högst kr"
          aria-label="Högsta pris i kronor"
          className="fo-falt"
        />
        <input
          type="text"
          value={locStr}
          onChange={(e) => setLocStr(e.target.value)}
          onBlur={applyLocation}
          onKeyDown={(e) => { if (e.key === 'Enter') applyLocation() }}
          placeholder="Plats, till exempel Halmstad"
          aria-label="Plats"
          maxLength={80}
          className="fo-falt"
        />
      </div>
    </div>
  )
}

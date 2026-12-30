'use client'

/** Östämplar: en för varje plats man har sett. Sparas i den här telefonen, inte hos oss. */
import { useCallback, useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import type { Klipp, Sprak } from './data'
import { STAMPEL } from './fler'
import { ord } from './linje'

const NYCKEL = 'ob-stamplar'
const ikon = (id: string) => STAMPEL[id as keyof typeof STAMPEL] ?? 'pin'

export function useStamplar() {
  const [har, setHar] = useState<string[]>([])
  useEffect(() => {
    try {
      const l: unknown = JSON.parse(localStorage.getItem(NYCKEL) ?? '[]')
      if (Array.isArray(l)) setHar(l.filter((x): x is string => typeof x === 'string'))
    } catch { /* privat läge */ }
  }, [])
  const ge = useCallback((id: string) => setHar(f => {
    if (f.includes(id)) return f
    const ny = [...f, id]
    try { localStorage.setItem(NYCKEL, JSON.stringify(ny)) } catch { /* stämpeln finns kvar tills sidan stängs */ }
    return ny
  }), [])
  /** På ett blad med stämplar går det att ångra ett tryck. */
  const vand = useCallback((id: string) => setHar(f => {
    const ny = f.includes(id) ? f.filter(x => x !== id) : [...f, id]
    try { localStorage.setItem(NYCKEL, JSON.stringify(ny)) } catch { /* privat läge */ }
    return ny
  }), [])
  return { har, ge, vand }
}

const T = {
  sv: { ser: 'Jag ser den!', din: 'Stämpeln är din', titel: 'Dina stämplar', av: 'av', tips: 'Hann du inte trycka? Såg du platsen får du stämpla nu.', saknas: 'inte stämplad än' },
  en: { ser: 'I can see it!', din: 'The stamp is yours', titel: 'Your stamps', av: 'of', tips: 'No time to tap? If you saw the place, stamp it now.', saknas: 'not stamped yet' },
  de: { ser: 'Ich sehe es!', din: 'Der Stempel gehört dir', titel: 'Deine Stempel', av: 'von', tips: 'Keine Zeit gehabt? Wenn du den Ort gesehen hast, stemple jetzt.', saknas: 'noch nicht gestempelt' },
} as const

export function SerDen({ klipp, sprak, har, ge }: { klipp: Klipp; sprak: Sprak; har: boolean; ge: (id: string) => void }) {
  return (
    <button type="button" className={har ? 'ob-ser ob-ser-klar' : 'ob-ser'} aria-pressed={har} onClick={() => ge(klipp.id)}>
      <span className="ob-stampel" data-har={har}><Icon name={ikon(klipp.id)} size={20} stroke={2.2} linje /></span>
      <span>{har ? T[sprak].din : T[sprak].ser}<small>{ord(klipp.namn, sprak)}</small></span>
      <Icon name={har ? 'check' : 'binoculars'} size={20} stroke={2.4} linje />
    </button>
  )
}

export default function Stamplar({ har, sprak, klipp, vand }: { har: string[]; sprak: Sprak; klipp: Klipp[]; vand: (id: string) => void }) {
  const alla = klipp.filter(k => k.lat !== undefined), t = T[sprak]
  const antal = alla.filter(k => har.includes(k.id)).length
  return (
    <section aria-label={t.titel}>
      <h2>{t.titel} <span className="ob-antal">{antal} {t.av} {alla.length}</span></h2>
      <ul className="ob-stamplar">
        {alla.map((k, i) => {
          const f = har.includes(k.id)
          return (
            <li key={k.id}>
              <button type="button" aria-pressed={f} onClick={() => vand(k.id)}>
                <span className="ob-stampel" data-har={f} style={{ rotate: `${[-7, 5, -3, 8, -5][i % 5]}deg` }}><Icon name={ikon(k.id)} size={26} stroke={2} linje /></span>
                <span>{ord(k.namn, sprak)}{!f && <span className="ob-dold">, {t.saknas}</span>}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {antal < alla.length && <p className="ob-under ob-stampeltips">{t.tips}</p>}
    </section>
  )
}

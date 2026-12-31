'use client'

/**
 * Fyra val strax före gåtans svar (Max 2026-12-30). Frivilligt: trycker ingen går Thorkel vidare som vanligt.
 * Rätt svar är det Thorkel själv säger på turen. De andra är påhittade och ska vara tydligt fel.
 */
import Icon from '@/components/Icon'
import type { Sprak } from './data'
import { fragaFor, FRAGOR } from './fragor'
import type { LinjeId } from './linjetyp'

const T = {
  sv: { gissa: 'Gissa om du vill. Thorkel svarar snart.', gissat: 'Bra. Nu får vi se vad Thorkel säger.', ratt: 'Du gissade rätt!', fel: 'Du gissade' },
  en: { gissa: 'Guess if you like. Thorkel will answer soon.', gissat: 'Good. Now let us see what Thorkel says.', ratt: 'You guessed right!', fel: 'You guessed' },
  de: { gissa: 'Rate, wenn du magst. Thorkel antwortet bald.', gissat: 'Gut. Mal sehen, was Thorkel sagt.', ratt: 'Richtig geraten!', fel: 'Dein Tipp' },
} as const

export default function Fragan({ linje, sprak, vald, valj }: { linje: LinjeId; sprak: Sprak; vald: number | null; valj: (i: number) => void }) {
  const f = fragaFor(linje, sprak)
  return (
    <div className="ob-gissa" role="group" aria-label={f.fraga}>
      <strong>{f.fraga}</strong>
      <div>{f.val.map((v, i) => <button key={v} type="button" aria-pressed={vald === i} onClick={() => valj(i)}>{v}</button>)}</div>
      <p role="status">{vald === null ? T[sprak].gissa : T[sprak].gissat}</p>
    </div>
  )
}

/** Efter svaret: hur gick det? Den som inte gissade ser ingenting. */
export function Facit({ linje, sprak, vald }: { linje: LinjeId; sprak: Sprak; vald: number | null }) {
  if (vald === null) return null
  const ratt = vald === FRAGOR[linje].ratt
  return <p className="ob-facit"><Icon name={ratt ? 'check' : 'info'} size={16} stroke={2.6} />{ratt ? T[sprak].ratt : `${T[sprak].fel}: ${fragaFor(linje, sprak).val[vald]}`}</p>
}

/**
 * Öppettiden på en rad, för listan på /upptack. Bara för KONTROLLERADE tider (verified_at).
 * "Stängt för säsongen" sägs bara när texten själv säger det eller anger en ren säsong som
 * månaden ligger utanför. Allt tveksamt visas ordagrant: hellre operatörens text än en gissning.
 */
import { oppetManader, manadsnamn } from '@/lib/thorkel/fakta'

export type OppettidKort = { stangt: boolean; text: string }

const MANAD = 'januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december'
/** "1 maj–31 augusti" blir "maj–augusti", annars hittas inte intervallet. */
const utanDatum = (s: string) => s.replace(new RegExp(`\\b\\d{1,2}\\s+(?=(?:${MANAD})\\b)`, 'gi'), '')
/** Ord som betyder att något kan vara öppet utanför säsongen, eller att bara en del av platsen avses. */
const TVEKSAMT = /året|övrig|även|vecka|v\d|\bca\b|lov|jul(?!i)|helger|bokning|hamnkontor|hamnkapten|servicehus|ställplats|automat|obemanna|sjömack|vinter|höst/i

export function oppettidKort(tider: string | null | undefined, manad: number): OppettidKort | null {
  const text = (tider ?? '').replace(/\s+/g, ' ').trim()
  if (!text) return null
  const vinterhalvar = manad >= 10 || manad <= 3

  const uttryckligt = /^(?:Säsongsöppet\. )?Stängt för (?:säsongen|vintern)([^.]*)(?:\. (Öppnar[^.]*))?/i.exec(text)
  if (uttryckligt) {
    const period = oppetManader(utanDatum(/öppnar/i.test(uttryckligt[1]!) ? '' : uttryckligt[1]!))
    if (period ? period.has(manad) : vinterhalvar) {
      const oppnar = /öppnar.*/i.exec(uttryckligt[1]!)?.[0] ?? uttryckligt[2]
      return { stangt: true, text: oppnar ? `Stängt för säsongen, ${oppnar.charAt(0).toLowerCase()}${oppnar.slice(1)}` : 'Stängt för säsongen' }
    }
    return { stangt: false, text }
  }

  const ren = utanDatum(text)
  const harIntervall = new RegExp(`(?:${MANAD})\\s*(?:[-–]|till)\\s*(?:(?:mitten|slutet|början) av )?(?:${MANAD})`, 'i').test(ren)
  // Första meningen måste själv ange säsongen; annars kan den gälla något som är öppet hela året.
  const oppna = harIntervall && !TVEKSAMT.test(ren) && !/stängt/i.test(ren) && oppetManader(ren.split(/\. |; /)[0]) ? oppetManader(ren) : null
  if (oppna && !oppna.has(manad)) {
    let forsta = manad
    while (!oppna.has(forsta)) forsta = forsta % 12 + 1
    let sista = forsta
    for (let i = 0; i < 12 && oppna.has(sista % 12 + 1); i++) sista = sista % 12 + 1
    return { stangt: true, text: `Stängt för säsongen. Öppet ${forsta === sista ? 'i ' + manadsnamn(forsta) : `${manadsnamn(forsta)} till ${manadsnamn(sista)}`}` }
  }
  return { stangt: false, text }
}

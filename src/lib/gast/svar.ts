/**
 * Bygger korta svenska svar bara från verifierade fält.
 * Saknade uppgifter sägs rakt ut. Inga påhittade öppettider eller vindlägen.
 */

import { decimal } from '@/lib/gps'
import type { FragaSvar, GastKontext, GastPlats, GastRutt, TidtabellSvar, TolkaFraga } from './typer'

const SASONG_TEXT: Record<string, string> = {
  summer_only: 'sommarsäsong',
  year_round: 'året runt',
  extended_season: 'förlängd säsong',
  seasonal_unknown: '',
  closed: 'stängd enligt Svalla',
}

export function sasongText(sasong: string | null): string | null {
  if (!sasong) return null
  const text = SASONG_TEXT[sasong]
  return text ? text : null
}

function kmText(km: number | null): string {
  if (km === null) return 'avstånd saknas'
  if (km < 0.1) return 'alldeles intill'
  return `${decimal(km)} km`
}

function platsRad(p: GastPlats): string {
  const delar = [p.namn, p.typEtikett]
  if (p.o) delar.push(p.o)
  delar.push(kmText(p.avstandKm))
  if (!p.oppettider) delar.push('öppettider saknas i Svallas data')
  const sasong = sasongText(p.sasong)
  if (sasong) delar.push(sasong)
  if (p.endastMedlemmar) delar.push('endast för medlemmar')
  return delar.join(', ')
}

export function saknadeFranPlatser(platser: GastPlats[]): string[] {
  const ut: string[] = []
  for (const p of platser) {
    if (!p.oppettider) ut.push(`Öppettider saknas för ${p.namn}.`)
    if (!p.beskrivning) ut.push(`Beskrivning saknas för ${p.namn}.`)
  }
  return ut
}

export function byggSvar(opts: {
  tolkning: TolkaFraga
  kontext: GastKontext
  platser: GastPlats[]
  rutt: GastRutt | null
  tidtabell: TidtabellSvar | null
}): string {
  const { tolkning, kontext, platser, rutt, tidtabell } = opts
  const vader = vaderMening(kontext)

  if (tolkning.lage === 'tidtabell') {
    if (!tidtabell) {
      return `Jag kan bara visa båttider för öar som Svalla har tidtabellskoppling för. ${vader}`
    }
    if (tidtabell.saknas) {
      return `${tidtabell.skal ?? 'Tidtabellen kunde inte hämtas.'} ${vader}`
    }
    if (tidtabell.turer.length === 0) {
      return `Trafiklab svarade, men jag hittar ingen kommande avgång till ${tidtabell.oNamn ?? tidtabell.oSlug} just nu. ${vader}`
    }
    const forsta = tidtabell.turer[0]!
    return `Nästa avgång mot ${tidtabell.destination ?? tidtabell.oSlug} går ${forsta.avgang} från ${tidtabell.ursprung ?? 'fastlandet'}. ${vader}`
  }

  if (tolkning.lage === 'rutt') {
    if (!rutt || rutt.stopp.length === 0) {
      return `Jag hittar inga platser med koordinater i Svallas data som räcker till en rutt. ${vader}`
    }
    const namn = rutt.stopp.map(s => s.plats.namn).join(', ')
    return `Här är en rutt med ${rutt.stopp.length} stopp från Svallas platser: ${namn}. Fågelvägen är ungefär ${decimal(rutt.totalKm)} km. Öppna varje stopp för källsidan. ${vader}`
  }

  if (platser.length === 0) {
    if (tolkning.villHaSkydd) {
      return `Jag hittar ingen plats där Svallas beskrivning säger något om skydd eller lä. Jag gissar inte lä utifrån vinden. ${vader}`
    }
    return `Jag hittar ingen plats i Svallas data som matchar frågan. ${vader}`
  }

  if (platser.length === 1) {
    const p = platser[0]!
    return `${platsRad(p)}. Läs mer på Svallas platssida. ${vader}`
  }

    const topp = platser.slice(0, 3).map(p => p.namn).join(', ')
  return `Jag hittar ${platser.length} platser i Svallas data, bland annat ${topp}. Närmast är ${platsRad(platser[0]!)}. Öppna platskortet för mer. ${vader}`
}

export function vaderMening(k: GastKontext): string {
  if (k.vader.kalla === 'saknas') {
    return 'Aktuell vind saknas just nu, så jag använder ingen vinduppgift.'
  }
  const kalla = k.vader.kalla === 'smhi' ? 'SMHI' : 'manuellt angiven vind'
  const vind = k.vader.vindMs === null
    ? 'vindstyrka saknas'
    : `${decimal(k.vader.vindMs)} m/s`
  const rikt = k.vader.vindFranText
    ? ` från ${k.vader.vindFranText}`
    : ', vindriktning saknas'
  return `Just nu ${k.tidText} vid ${k.platsEtikett}. Vind enligt ${kalla}: ${vind}${rikt}.`
}

export function tomtFragaSvar(kontext: GastKontext, svar: string): FragaSvar {
  return {
    svar,
    lage: 'sok',
    platser: [],
    oppenPlats: null,
    rutt: null,
    tidtabell: null,
    kontext,
    saknadeUppgifter: [],
  }
}

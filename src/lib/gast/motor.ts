/**
 * Sätter ihop kontext, platssök, rutt och tidtabell.
 * All fakta kommer från verifierade rader eller livekällor. Saknas data sägs det.
 */

import { ISLAND_TRANSIT } from '@/lib/transit-stops'
import { FORVALD_PLATS, byggKontext } from './kontext'
import { tolkaFraga } from './fraga'
import { hamtaPublikaPlatser } from './platser'
import { rankaPlatser, tillGastPlats } from './ranka'
import { byggRutt } from './rutt'
import { byggSvar, saknadeFranPlatser } from './svar'
import { gissaOSlugFranText, hamtaGastTidtabell } from './tidtabell'
import { hamtaGastVader, manuellVader } from './vader'
import type { FragaSvar, GastKontext, VaderLage } from './typer'

export async function hamtaKontext(opts: {
  lat: number
  lng: number
  platsEtikett: string
  gpsKalla: GastKontext['gpsKalla']
  manuellVindGrader: number | null
}): Promise<GastKontext> {
  let vader: VaderLage = await hamtaGastVader(opts.lat, opts.lng)
  if (vader.kalla === 'saknas' && opts.manuellVindGrader !== null) {
    vader = manuellVader(opts.manuellVindGrader)
  }
  return byggKontext({
    lat: opts.lat,
    lng: opts.lng,
    platsEtikett: opts.platsEtikett,
    gpsKalla: opts.gpsKalla,
    vader,
  })
}

export async function besvaraFraga(opts: {
  text: string
  lat: number
  lng: number
  platsEtikett: string
  gpsKalla: GastKontext['gpsKalla']
  manuellVindGrader: number | null
}): Promise<FragaSvar> {
  const kontext = await hamtaKontext(opts)
  const tolkning = tolkaFraga(opts.text)
  const { rader, fel } = await hamtaPublikaPlatser()
  if (fel) {
    return {
      svar: 'Platsdatabasen svarade inte. Jag visar inga platser förrän Svallas data går att läsa.',
      lage: tolkning.lage,
      platser: [],
      oppenPlats: null,
      rutt: null,
      tidtabell: null,
      kontext,
      saknadeUppgifter: ['Platsdatabasen kunde inte läsas.'],
    }
  }

  let tidtabell = null
  if (tolkning.lage === 'tidtabell') {
    const slug = gissaOSlugFranText(opts.text, Object.keys(ISLAND_TRANSIT))
    if (!slug) {
      return {
        svar: `Säg vilken ö du vill åka till, till exempel Sandhamn eller Möja. Då kan jag slå upp Svallas tidtabell. ${kontext.vader.kalla === 'saknas' ? 'Aktuell vind saknas just nu.' : ''}`.trim(),
        lage: 'tidtabell',
        platser: [],
        oppenPlats: null,
        rutt: null,
        tidtabell: null,
        kontext,
        saknadeUppgifter: ['Önamn saknas i frågan.'],
      }
    }
    tidtabell = await hamtaGastTidtabell(slug)
  }

  const platser = rankaPlatser(rader, kontext, tolkning, tolkning.lage === 'rutt' ? 24 : 6)
  const rutt = tolkning.lage === 'rutt'
    ? byggRutt(platser, { lat: kontext.lat, lng: kontext.lng }, tolkning.kategorier)
    : null
  const visade = rutt ? rutt.stopp.map(s => s.plats) : platser.slice(0, 6)
  const saknade = saknadeFranPlatser(visade)
  if (kontext.vader.kalla === 'saknas') saknade.push('Aktuell vind saknas.')

  return {
    svar: byggSvar({ tolkning, kontext, platser: visade, rutt, tidtabell }),
    lage: tolkning.lage,
    platser: visade,
    oppenPlats: visade[0] ?? null,
    rutt,
    tidtabell,
    kontext,
    saknadeUppgifter: saknade,
  }
}

export async function hamtaPlatsKort(idEllerSlug: string, kontext: GastKontext) {
  const { rader, fel } = await hamtaPublikaPlatser()
  if (fel) return { plats: null, fel }
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idEllerSlug)
  const rad = rader.find(r => uuid ? r.id === idEllerSlug : (r.slug === idEllerSlug || r.id === idEllerSlug))
  if (!rad) return { plats: null, fel: null }
  return { plats: tillGastPlats(rad, kontext), fel: null }
}

export { FORVALD_PLATS }

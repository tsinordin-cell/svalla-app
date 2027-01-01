/**
 * Kuststräckan Landsort till Västervik: Sörmlands, Östergötlands och norra
 * Smålands skärgård (2026-12-31).
 *
 * Underlaget ligger i src/lib/data/strackor/landsort-vastervik/ och byggs i
 * den här ordningen:
 *   node scripts/bygg-stracka-raster.mjs --id=landsort-vastervik --s=57.55 --w=16.15 --n=58.95 --e=18.45
 *   node scripts/bygg-finmask.mjs --stracka=landsort-vastervik
 *   node scripts/bygg-tilltradesforbud.mjs --stracka=landsort-vastervik --kalla=<mapp> --hamtad=ÅÅÅÅ-MM-DD
 *   node scripts/bygg-strandmask.mjs --stracka=landsort-vastervik
 *   npx tsx scripts/bygg-skarv.ts && npx tsx scripts/bygg-skarvben.ts   (se skriptens huvuden)
 *
 * Sträckan överlappar Stockholms mellan 58,70 och 58,95° N, 17,20 och
 * 18,45° O. En rutt mellan de två sträckorna läggs ihop där (src/lib/skarv.ts).
 * Östkanten ligger så långt ut att en rutt från Stockholms ytterskärgård mot
 * sydväst korsar 58,70° N inne i kartan: fågelvägen från Svenska Högarna
 * till Västervik gör det vid 18,25° O.
 *
 * VAD SOM FINNS: land och hav i rutor om 25 m ur kartan Svalla visar, bryggor
 * som hinder, områdena med tillträdesförbud, och strandmasken (vatten i
 * landrutor intill en hamn) för de hamnar som ligger i sträckans yta. I dag
 * är det Stockholms hamnar i överlappet. Bara havet är farbart: insjöar, åar
 * och hamnbassänger är land i rastret.
 *
 * Kartans brodelar över sträckans vatten finns också (broar-i-kartan.json),
 * så att en rutt under en bro alltid får en rad om den. Broregistret
 * (broregister.json) har de tio broar som har segelfri höjd i sjökortet,
 * lästa 2026-12-31.
 *
 * Sträckans egna hamnar står i hamnlagen.json, 26 stycken, med källa,
 * kartobjektets punkt och läge (src/lib/strackaHamnar.test.ts). De står inte
 * i planerarens lista (DEPARTURES) förrän sträckan tas i drift, och så länge
 * räknas de inte in i Stockholms strandmask ("iDrift" i filens _meta).
 * Strandmasken här är byggd kring dem.
 *
 * VAD SOM INTE FINNS ÄN: öppnade passager med mittlinjer, och kända grund.
 * Djup finns inte i någon sträcka.
 */
import type { LandmaskData, Omfang } from '../landMask'
import type { Omradesfil } from '../skyddsomraden'
import type { Brofil } from '../broar'
import type { Passage } from '../farbaraPassager'

export const ID = 'landsort-vastervik'
export const NAMN = 'Landsort till Västervik'

/**
 * Allt vatten i rastret är hav: insjöar, åar och kanaler är land. Därför kan
 * inlandsspärren för ruttens ändar fråga kartan (baraHav i kuststrackor.ts).
 * strackaLandsortVastervik.test.ts håller i det med Glan och Yxningen.
 */
export const BARA_HAV = true

/**
 * Sträckans yta: rastrets egen (bbox i land-raster.json). Står här som tal,
 * så att sträckan kan väljas utan att underlaget läses. Stämmer talen inte
 * med rastret kastar registret när kartan byggs, och
 * strackaLandsortVastervik.test.ts fäller bygget.
 */
export const OMFANG: Omfang = { s: 57.55, w: 16.15, n: 58.9500179662235, e: 18.45034640645734 }

/**
 * Underlaget till skapaLandmask. De lager som inte finns än är tomma, i
 * rastrets mått.
 *
 * FILERNA LÄSES FÖRST HÄR, inte när modulen laddas. Med en karta per
 * kuststräcka ska en funktion som svarar på en rutt i Stockholm inte läsa
 * varje annan sträckas raster när den startar. Därför `require` i funktionen
 * i stället för `import` överst: filerna följer med i bygget men tolkas
 * första gången sträckan används.
 */
/**
 * Sträckans trånga sund. Inga än: en passage läggs bara in när någon som
 * känner vattnen har bekräftat den (regeln står överst i
 * src/lib/data/farbara-passager.json). Kartan och raderna en rutt får läser
 * samma lista.
 */
const PASSAGER: Passage[] = []

/** Sträckans trånga sund, för raderna en rutt får (farbaraPassager.ts). */
export function passager(): Passage[] {
  return PASSAGER
}

export function underlag(): LandmaskData {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const raster = require('../data/strackor/landsort-vastervik/land-raster.json') as LandmaskData['raster']
  const finmask = require('../data/strackor/landsort-vastervik/land-finmask.json') as LandmaskData['finmask']
  const forbud = require('../data/strackor/landsort-vastervik/tilltradesforbud-rutor.json') as LandmaskData['forbud']
  const strandmask = require('../data/strackor/landsort-vastervik/land-strandmask.json') as LandmaskData['strandmask']
  /* eslint-enable @typescript-eslint/no-require-imports */
  return {
    raster,
    passager: { passager: PASSAGER },
    zoner: { land: [], vatten: [] },
    finmask,
    strandmask,
    forbud,
    grund: { grund: [] },
  }
}

/** Områdena med tillträdesförbud, med gränser, för det planeraren ritar (skyddsomraden.ts). Läses först här. */
export function skyddsomraden(): Omradesfil {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../data/strackor/landsort-vastervik/tilltradesforbud.json') as Omradesfil
}

/** Kartans brodelar över sträckans vatten, sträckans broregister och luftledningarna över vattnet (broar.ts). Läses först här. */
export function broar(): Brofil {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const karta = require('../data/strackor/landsort-vastervik/broar-i-kartan.json') as Pick<Brofil, 'karta' | 'delar'>
  const register = (require('../data/strackor/landsort-vastervik/broregister.json') as { broar: Brofil['register'] }).broar
  const ledningar = (require('../data/strackor/landsort-vastervik/ledningar.json') as { ledningar: Brofil['ledningar'] }).ledningar
  /* eslint-enable @typescript-eslint/no-require-imports */
  return { karta: karta.karta, delar: karta.delar, register, ledningar }
}

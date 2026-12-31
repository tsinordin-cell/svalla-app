/**
 * Kuststräckan Landsort till Västervik: Sörmlands, Östergötlands och norra
 * Smålands skärgård (2026-12-31).
 *
 * Underlaget ligger i src/lib/data/strackor/landsort-vastervik/ och byggs i
 * den här ordningen:
 *   node scripts/bygg-stracka-raster.mjs --id=landsort-vastervik --s=57.55 --w=16.15 --n=58.95 --e=18.05
 *   node scripts/bygg-finmask.mjs --stracka=landsort-vastervik
 *   node scripts/bygg-tilltradesforbud.mjs --stracka=landsort-vastervik --kalla=<mapp> --hamtad=ÅÅÅÅ-MM-DD
 *
 * Sträckan överlappar Stockholms mellan 58,70 och 58,95° N, 17,20 och
 * 18,05° O. En rutt mellan de två sträckorna läggs ihop där (src/lib/skarv.ts).
 *
 * VAD SOM FINNS: land och hav i rutor om 25 m ur kartan Svalla visar, bryggor
 * som hinder, och områdena med tillträdesförbud. Bara havet är farbart:
 * insjöar, åar och hamnbassänger är land i rastret.
 *
 * VAD SOM INTE FINNS ÄN, och som läggs in tillsammans med sträckans hamnar:
 * strandmasken (vatten i landrutor intill en hamn), öppnade passager med
 * mittlinjer, och kända grund. Djup finns inte i någon sträcka.
 */
import type { LandmaskData, Omfang } from '../landMask'

export const ID = 'landsort-vastervik'
export const NAMN = 'Landsort till Västervik'

/**
 * Sträckans yta: rastrets egen (bbox i land-raster.json). Står här som tal,
 * så att sträckan kan väljas utan att underlaget läses. Stämmer talen inte
 * med rastret kastar registret när kartan byggs, och
 * strackaLandsortVastervik.test.ts fäller bygget.
 */
export const OMFANG: Omfang = { s: 57.55, w: 16.15, n: 58.9500179662235, e: 18.05002638247645 }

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
export function underlag(): LandmaskData {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const raster = require('../data/strackor/landsort-vastervik/land-raster.json') as LandmaskData['raster']
  const finmask = require('../data/strackor/landsort-vastervik/land-finmask.json') as LandmaskData['finmask']
  const forbud = require('../data/strackor/landsort-vastervik/tilltradesforbud-rutor.json') as LandmaskData['forbud']
  /* eslint-enable @typescript-eslint/no-require-imports */
  const tomt = { rows: raster.rows, cols: raster.cols, data: '' }
  return {
    raster,
    passager: { passager: [] },
    zoner: { land: [], vatten: [] },
    finmask,
    strandmask: tomt,
    forbud,
    grund: { grund: [] },
  }
}

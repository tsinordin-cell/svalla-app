// Lås på hamnarnas lägen i planeraren.
//
// Bakgrund 2026-12-27: 54 av 80 hamnar låg mer än 30 m från vattnet, 15 mer än
// 300 m (ofta öns mitt, Vaxholm 1,4 km från kajen, "Söderarm fyr" på Tjockö).
// Rutten slutade då vid närmaste strand, ibland flera kilometer från hamnen.
// MÄTT mot OpenStreetMap, se _meta i data/hamnlagen.json.
//
// Kartan finns inte i repot, så testet kan inte mäta mot strandlinjen. Det
// håller i stället fast det som går att räkna här:
//   1. hamnens koordinat är den som står i datafilen ("lage"), så att en hamn
//      inte flyttas på ett ställe utan att någon tar ställning till det,
//   2. hamnen ligger kvar vid den punkt som mättes mot kartan ("vid"),
//   3. vägsökningen börjar rutten i hamnens egen punkt, inte en bit därifrån,
//   4. en hamn känns igen även på det läge den hade före flytten, för sparade
//      rutter bär de gamla koordinaterna (data/hamnar-tidigare-lagen.json).
import { describe, expect, it } from 'vitest'
import lagen from './data/hamnlagen.json'
import tidigare from './data/hamnar-tidigare-lagen.json'
import { pointOnLand, ruttensAndpunkt } from './landMask'
import { DEPARTURES, hamnIPunkten, hamnensLagen, isLandlocked, planeraHamnForO, requiresLock, slussMellanHamnar } from './planner-client'
import { ALL_ISLANDS } from '../app/o/island-data'
import { ISLAND_COORD_MAP } from './islandCoords'

type Lage = { kalla?: string; vid?: number[]; lage?: number[]; osaker?: boolean; not?: string; vantar?: string }
const LAGEN = (lagen as unknown as { hamnar: Record<string, Lage> }).hamnar
const TIDIGARE = (tidigare as unknown as { hamnar: Record<string, Array<[number, number]>> }).hamnar

const meter = (aLat: number, aLng: number, bLat: number, bLng: number) =>
  Math.hypot((aLat - bLat) * 111320, (aLng - bLng) * 111320 * Math.cos((aLat * Math.PI) / 180))

/**
 * Hamnar som inte är flyttade, med skälet i datafilen. Listan ska bara krympa:
 * varje hamn här har en rutt som börjar en bit från hamnens punkt.
 */
const VANTAR: string[] = []

/**
 * Så långt från sitt objekt i kartan får en hamn ligga. MÄTT 2026-12-27, sedan
 * en rutt får börja i en fri delruta på 5 m intill bryggan (STRANDMASKEN i
 * landMask.ts): 71 av 78 hamnar ligger inom 10 m och längst bort ligger Ingarö
 * och Landsort med 14 m. Före det låg 50 hamnar 13 till 153 m från sitt objekt,
 * för rutten fick bara börja i en ruta på 25 m som är vatten i sin helhet, och
 * gränsen här var 80 m.
 *
 * Läget är den närmaste punkten med minst 10 m till land där en rak sträcka
 * går ut till farbart vatten och rutten inte börjar med en krok.
 *
 * Samma dag, med bryggorna som hinder: 44 av 80 hamnar ligger inom 10 m,
 * 19 på 11 till 15 m och 17 längre bort (LANGRE_FRAN_OBJEKT_M).
 */
const MAX_FRAN_OBJEKT_M = 15
/**
 * Hamnar där rutten börjar längre från objektet än så. Skälet står mätt i
 * varje hamns "not" i data/hamnlagen.json. Listan ska bara krympa. En ny hamn
 * får stå här från början om dess närmaste läge är mätt och skälet står i "not".
 *
 * 2026-12-27, sedan bryggorna i kartan lades in som hinder: 17 hamnar mot 2.
 * En rutt börjar inte på en brygga och korsar ingen. De hamnar som flyttades
 * fick den närmaste punkten med minst 6 m till en brygga och 10 m till land i
 * väljarens mått (i ett nät på en meter ligger tre hamnar 4,9 till 5,5 m
 * från en brygga, se _meta.bryggor i data/hamnlagen.json). Hamnens punkt i kartan ligger ofta inne bland
 * bryggorna, och förut började rutten där och gick tvärs över dem. Gränsen
 * per hamn är det mätta avståndet plus 3 m.
 */
const LANGRE_FRAN_OBJEKT_M: Record<string, number> = {
  birka: 19,
  boson: 32,
  // Tillagd 2026-12-28. Punkten är bryggan själv. Närmaste läge utan krok ligger 21 m bort.
  bullero: 24,
  // Tillagd 2026-12-28. Gästhamnens punkt ligger inne bland bryggorna. Läget är bassängens mynning, 29 m bort.
  djuro: 32,
  // Tillagd 2026-12-28. Gästhamnens punkt ligger på strandkanten, närmaste läge utan krok 16,5 m bort.
  gallno: 20,
  haringe: 29,
  // Tillagd 2026-12-28. Punkten är bryggan själv, närmaste läge utan krok 17 m bort.
  huvudskar: 20,
  'hasselby-strand': 59,
  ingaro: 23,
  ingmarso: 23,
  kungsangen: 20,
  ljustero: 20,
  loka: 35,
  'nacka-strand': 31,
  // Tillagd 2026-12-28. Punkten är färjeläget på stranden, närmaste läge 25 m bort.
  // Tillagd 2026-12-28. En naturhamn: punkten är ön Gummaskärs mitt, och rutten slutar i vattnet öster om ön.
  norrpada: 122,
  oaxen: 28,
  resaroe: 41,
  runmaro: 19,
  saltsjobaden: 19,
  sigtuna: 40,
  slagsta: 27,
  smadalaroe: 22,
  // Tillagd 2026-12-28. En naturhamn: punkten är ön Bäckskärets mitt, och rutten slutar mitt i sundet väster om ön,
  // 100 m från stranden. MÄTT 312 m mellan öns mitt och ruttens ände.
  'stora-nassa': 315,
  // Tillagd 2026-12-28. Sundet vid Ytterhamnens brygga är 17 till 21 m brett. Rutten slutar i sundets mynning,
  // 84 m norr om bryggan: det närmaste läget som håller.
  'svenska-hogarna': 87,
  trosa: 56,
}

describe('hamnarnas lägen', () => {
  it('varje hamn har en källa, och varje källa hör till en hamn', () => {
    const iListan = DEPARTURES.map(d => d.id).sort()
    expect(Object.keys(LAGEN).sort()).toEqual(iListan)
    const utanKalla = DEPARTURES.filter(d => !LAGEN[d.id]!.vantar && !(LAGEN[d.id]!.kalla && LAGEN[d.id]!.vid?.length === 2)).map(d => d.id)
    expect(utanKalla).toEqual([])
  })

  it('listan över hamnar som väntar är den i datafilen', () => {
    expect(Object.keys(LAGEN).filter(id => LAGEN[id]!.vantar).sort()).toEqual([...VANTAR].sort())
  })

  it('hamnens koordinat är den som står i datafilen, även för hamnar som väntar', () => {
    // Flyttas en hamn: mät det nya läget mot kartan, skriv in "lage", "vid" och källa i
    // data/hamnlagen.json och lägg det gamla läget i data/hamnar-tidigare-lagen.json.
    const olika = DEPARTURES.filter(d => LAGEN[d.id]!.lage?.[0] !== d.lat || LAGEN[d.id]!.lage?.[1] !== d.lng).map(d => d.id)
    expect(olika).toEqual([])
  })

  it('en bedömning eller ett undantag har en förklaring', () => {
    const utan = Object.keys(LANGRE_FRAN_OBJEKT_M).filter(id => !LAGEN[id]!.not)
    expect(utan).toEqual([])
  })

  it('hamnen ligger vid sitt objekt i kartan', () => {
    const forLangt: string[] = []
    for (const d of DEPARTURES) {
      const l = LAGEN[d.id]!
      if (l.vantar) continue
      const m = meter(d.lat, d.lng, l.vid![0]!, l.vid![1]!)
      if (m > (LANGRE_FRAN_OBJEKT_M[d.id] ?? MAX_FRAN_OBJEKT_M)) forLangt.push(`${d.id}: ${Math.round(m)} m`)
    }
    // Har en hamn flyttats med flit: mät det nya läget mot kartan och skriv in källa och "vid" i data/hamnlagen.json.
    expect(forLangt).toEqual([])
  })

  it('rutten börjar i hamnens egen punkt', () => {
    const fel: string[] = []
    for (const d of DEPARTURES) {
      if (LAGEN[d.id]!.vantar || isLandlocked(d)) continue
      if (pointOnLand(d.lat, d.lng)) { fel.push(`${d.id}: på land i rastret`); continue }
      const e = ruttensAndpunkt(d.lat, d.lng)
      if (!e) { fel.push(`${d.id}: inget farbart vatten`); continue }
      if (e[0] !== d.lat || e[1] !== d.lng) fel.push(`${d.id}: rutten börjar ${Math.round(meter(d.lat, d.lng, e[0], e[1]))} m från hamnen`)
    }
    expect(fel).toEqual([])
  })

  it('en hamn som väntar har fortfarande felet, annars ska den strykas ur listan', () => {
    const lagade: string[] = []
    for (const id of VANTAR) {
      const d = DEPARTURES.find(x => x.id === id)!
      const e = ruttensAndpunkt(d.lat, d.lng)
      if (e && e[0] === d.lat && e[1] === d.lng) lagade.push(id)
    }
    expect(lagade).toEqual([])
  })
})

/**
 * Sparade rutter fryser sina koordinater. MÄTT 2026-12-27, före den här
 * spärren: av hamnarnas gamla lägen kändes 54 inte igen inom 80 m och 23 inte
 * inom 600 m, gamla Tjockö togs för Söderarm, och 494 av 1 160 slusspar
 * tappade slussbeskedet och söktes igenom i upp till 15 sekunder.
 */
describe('hamnarnas tidigare lägen', () => {
  it('filen hör till hamnar som finns, och ett tidigare läge är inte dagens', () => {
    const okanda = Object.keys(TIDIGARE).filter(id => !DEPARTURES.some(d => d.id === id))
    expect(okanda).toEqual([])
    const samma = DEPARTURES.filter(d => (TIDIGARE[d.id] ?? []).some(p => p[0] === d.lat && p[1] === d.lng)).map(d => d.id)
    expect(samma).toEqual([])
    expect(Object.keys(TIDIGARE).length).toBeGreaterThanOrEqual(71)
  })

  it('varje hamn känns igen på sitt läge i dag och på varje läge den har haft', () => {
    const fel: string[] = []
    for (const d of DEPARTURES) {
      for (const [lat, lng] of hamnensLagen(d)) {
        const h = hamnIPunkten(lat, lng)
        if (h?.id !== d.id) fel.push(`${d.id} (${lat}, ${lng}) → ${h?.id ?? 'ingen'}`)
      }
    }
    expect(fel).toEqual([])
  })

  it('en rutt mellan Mälaren och Saltsjön får slussbeskedet direkt, också på gamla koordinater', () => {
    let par = 0
    const utan: string[] = []
    for (const a of DEPARTURES) for (const b of DEPARTURES) {
      if (a.id === b.id || !requiresLock(a, b)) continue
      par++
      const ga = hamnensLagen(a).at(-1)!, gb = hamnensLagen(b).at(-1)!
      if (!slussMellanHamnar(ga[0], ga[1], gb[0], gb[1])) utan.push(`${a.id}→${b.id}`)
    }
    // 21 hamnar i Mälaren gånger 77 i Saltsjön, åt båda håll. Var 2 320 (20 gånger 58) före 2026-12-28,
    // och 3 192 (21 gånger 76) innan Stora Nassa lades till samma dag.
    expect(par).toBe(3234)
    expect(utan).toEqual([])
  })
})

/**
 * Länken "Planera en rutt hit" på ösidan (planeraHamnForO) kräver att hamnen
 * ligger inom en gräns från öns mittpunkt. En flytt får inte tyst ta bort
 * länken. Listan är de öar som hade länken 2026-12-27, MÄTT över alla ösidor.
 */
describe('ösidans länk till planeraren', () => {
  const MED_LANK = [
    'arholma', 'birka', 'blido', 'dalaroe', 'fejan', 'finnhamn', 'fjaderholmarna', 'fjardlang', 'furusund', 'galo',
    'graddo', 'grinda', 'husaro', 'ingaro', 'ingmarso', 'landsort', 'lido', 'ljustero', 'morko', 'möja', 'namdo',
    'nattaro', 'orno', 'resaroe', 'rindo', 'rodloga', 'runmaro', 'sandhamn', 'singo', 'smadalaroe', 'svartso', 'uto',
    'vaxholm', 'yxlan',
    // 2026-12-28: de 17 nya hamnarna, och två öar vars hamn bär ett annat namn (Torö, Vindö).
    // Väddö har Grisslehamns västra hamn.
    'adelso', 'ankarudden', 'bullero', 'djuro', 'ekno', 'gallno', 'grasko', 'grisslehamn-vastra', 'hasselo',
    'huvudskar', 'kymmendo', 'musko', 'norrora', 'norrpada', 'oaxen',
    'sollenkroka', 'storholmen', 'svartloga', 'svenska-hogarna', 'tranholmen', 'tynningo',
    // 2026-12-28: Stora Nassa, den andra naturhamnen.
    'stora-nassa',
  ]
  it('ingen ö har tappat sin hamn', () => {
    const lankar = new Set<string>()
    for (const o of ALL_ISLANDS) {
      const c = o.lat != null && o.lng != null ? { lat: o.lat, lng: o.lng } : ISLAND_COORD_MAP[o.slug] ?? null
      const h = planeraHamnForO(o.name, c?.lat, c?.lng)
      if (h) lankar.add(h.id)
    }
    expect(MED_LANK.filter(id => !lankar.has(id))).toEqual([])
  })
})

// Lås på hamnarnas lägen i planeraren.
//
// Bakgrund 2026-12-27: 54 av 80 hamnar låg mer än 30 m från vattnet, 15 mer än
// 300 m (ofta öns mitt, Vaxholm 1,4 km från kajen, "Söderarm fyr" på Tjockö).
// Rutten slutade då vid närmaste strand, ibland flera kilometer från hamnen.
// MÄTT mot OpenStreetMap, se _meta i data/hamnlagen.json.
//
// Kartan finns inte i repot, så testet kan inte mäta mot strandlinjen. Det
// håller i stället fast två saker som går att räkna här:
//   1. hamnen ligger kvar vid den punkt som mättes mot kartan ("vid"), och
//   2. vägsökningen börjar rutten i hamnens egen punkt, inte en bit därifrån.
import { describe, expect, it } from 'vitest'
import lagen from './data/hamnlagen.json'
import { pointOnLand, ruttensAndpunkt } from './landMask'
import { DEPARTURES, isLandlocked } from './planner-client'

type Lage = { kalla?: string; vid?: number[]; osaker?: boolean; not?: string; vantar?: string }
const LAGEN = (lagen as unknown as { hamnar: Record<string, Lage> }).hamnar

const meter = (aLat: number, aLng: number, bLat: number, bLng: number) =>
  Math.hypot((aLat - bLat) * 111320, (aLng - bLng) * 111320 * Math.cos((aLat * Math.PI) / 180))

/**
 * Hamnar som inte är flyttade, med skälet i datafilen. Listan ska bara krympa:
 * varje hamn här har en rutt som börjar en bit från hamnens punkt.
 */
const VANTAR = ['ekero', 'lambaro', 'lovo', 'maelaren-skarven', 'soderarm']

/** Längsta mätta avståndet mellan punkten vid objektet och där rutten börjar är 71 m (Landsort, där hamnviken är smalare än rastrets ruta). */
const MAX_FRAN_OBJEKT_M = 80
/**
 * Hamnar där rutten börjar längre från objektet än så, med skäl. Listan ska bara krympa.
 *   grisslehamn: östra hamnens bassäng ligger bakom en pir som rastret (25 m)
 *     inte har öppen. Rutten börjar 153 m utanför, i hamninloppet.
 */
const LANGRE_FRAN_OBJEKT_M: Record<string, number> = { grisslehamn: 160 }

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

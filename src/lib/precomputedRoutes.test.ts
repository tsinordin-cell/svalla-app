// Lås på precomputed-routes.json — datan som /planera levererar som
// "verifierad sjöled" (confidence 5, före all sökning).
//
// Bakgrund 2026-09-13: rutterna var A*-sökta mot ett raster där Skurusundet
// och Baggensstäket var avskurna. Passagerna öppnades 2026-08-14 men
// precompute räknades aldrig om, så Strömkajen→Dalarö låg kvar på 77 km
// (sjövägen genom Baggensstäket är 42) i en månad. Det här testet gör att
// en sådan glidning mellan raster och precompute syns i CI nästa gång.
import { describe, expect, it } from 'vitest'
import kanda from './data/kanda-landtraffar.json'
import data from './data/precomputed-routes.json'
import { inMaskCoverage, validatePathLand, vagIRastervatten } from './landMask'

type Route = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; distanceKm: number; waypoints?: number[][] }
const ROUTES = (data as { routes: Route[] }).routes
const by = Object.fromEntries(ROUTES.map(r => [r.id, r]))

const gcKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371.0088, toR = (x: number) => x * Math.PI / 180
  const h = Math.sin(toR(b.lat - a.lat) / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(toR(b.lng - a.lng) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

type P = [number, number]
const KANDA = (kanda as unknown as { strackor: Array<[P, P, number]> }).strackor

/** Kortaste avståndet i meter mellan delsträckorna p-q och a-b. Plan räkning kring a, duger på hundra meters håll. */
function avstandMellan(p: P, q: P, a: P, b: P): number {
  const k = Math.cos((a[0] * Math.PI) / 180) * 111320
  const plan = (v: P): P => [(v[1] - a[1]) * k, (v[0] - a[0]) * 111320]
  const p1 = plan(p), q1 = plan(q), a1: P = [0, 0], b1 = plan(b)
  const sida = (u: P, v: P, w: P): number => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])
  if (sida(p1, q1, a1) * sida(p1, q1, b1) < 0 && sida(a1, b1, p1) * sida(a1, b1, q1) < 0) return 0 // de korsar varandra
  const tillStracka = (u: P, v: P, w: P): number => {
    const dx = w[0] - v[0], dy = w[1] - v[1], l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((u[0] - v[0]) * dx + (u[1] - v[1]) * dy) / l2))
    return Math.hypot(u[0] - v[0] - t * dx, u[1] - v[1] - t * dy)
  }
  return Math.min(tillStracka(p1, a1, b1), tillStracka(q1, a1, b1), tillStracka(a1, p1, q1), tillStracka(b1, p1, q1))
}

describe('precomputed-routes', () => {
  it('varje rutt inom rastrets täckning klarar produktionens landkontroll', () => {
    const fel: string[] = []
    for (const r of ROUTES) {
      if (!r.waypoints || r.waypoints.length < 2) continue
      if (!inMaskCoverage(r.from.lat, r.from.lng) || !inMaskCoverage(r.to.lat, r.to.lng)) continue
      const v = validatePathLand(r.waypoints as Array<[number, number]>)
      if (!v.ok) fel.push(`${r.id} korsar land vid ${v.crossesAt}`)
    }
    expect(fel).toEqual([])
  })

  it('varje rutt klarar vägsökningens fulla kontroll, ruta för ruta', () => {
    // Fram till 2026-12-26 var rutterna räknade i augusti på ett 50 m-raster
    // och drogs längs stränderna. MÄTT den dagen: 82 av 724 klarade den här
    // kontrollen, och mot kartan låg 405 korta landsträckor kvar. Då byttes
    // alla mot vägsökningens egna vägar (scripts/regenerera-precompute-mot-
    // raster.ts). Kontrollen kräver att varje ruta vägen går genom är vatten
    // i rastret, och att den inte går genom en delruta som kartan har land i
    // (finmasken). seaPathfinder lämnar inte ut en rutt som faller här, så ett
    // fel i filen ger annars en rutt som tyst räknas om vid varje anrop.
    const fel: string[] = []
    for (const r of ROUTES) {
      if (!r.waypoints || r.waypoints.length < 2) continue
      // Åt båda håll: uppslaget lämnar ut rutten bakvänd när någon frågar åt andra hållet.
      const fram = r.waypoints as Array<[number, number]>
      for (const vag of [fram, [...fram].reverse()]) {
        const v = vagIRastervatten(vag)
        if (!v.ok) { fel.push(`${r.id}: ${v.landVid}`); break }
      }
    }
    expect(fel).toEqual([])
  })

  it('ingen rutt går närmare än 20 m från en känd landsträcka', () => {
    // kanda-landtraffar.json listar sträckor där en färdigräknad rutt har gått
    // över land enligt OpenStreetMaps kustlinje. MÄTT 2026-12-24 med
    // scripts/kontrollera-rutter-mot-kustlinje.ts, som också lade om de 103
    // rutter som gick över eller tätt intill det landet. Kartan går inte att
    // läsa i CI, men listan gör det: en rutt som läggs tillbaka över samma
    // udde fälls här. Före rättningen låg 86 rutter närmare än 20 m från någon
    // av sträckorna, efter den ligger den närmaste 24 m ifrån.
    //
    // Testet ser bara känt land. Nytt land hittar bara skriptet, som behöver
    // nätet och därför körs för hand. Listan ska bara växa: skriptet lägger
    // till rader och tar aldrig bort någon.
    expect(KANDA.length).toBeGreaterThanOrEqual(31)
    const fel: string[] = []
    for (const r of ROUTES) {
      const w = r.waypoints as P[] | undefined
      if (!w || w.length < 2) continue
      let narmast = Infinity, vid: P | null = null
      for (const [a, b] of KANDA) {
        for (let i = 0; i < w.length - 1; i++) {
          const p = w[i]!, q = w[i + 1]!
          // Grovt först: delsträckor drygt 200 m bort eller mer räknas inte.
          if (Math.min(p[0], q[0]) - 0.002 > Math.max(a[0], b[0]) || Math.max(p[0], q[0]) + 0.002 < Math.min(a[0], b[0])) continue
          if (Math.min(p[1], q[1]) - 0.004 > Math.max(a[1], b[1]) || Math.max(p[1], q[1]) + 0.004 < Math.min(a[1], b[1])) continue
          const m = avstandMellan(p, q, a, b)
          if (m < narmast) { narmast = m; vid = a }
        }
      }
      if (narmast < 20) fel.push(`${r.id}: ${Math.round(narmast)} m från landsträckan vid [${vid}]`)
    }
    expect(fel).toEqual([])
  })

  it('rutterna genom Skurusundet/Baggensstäket är omräknade (2026-09-13)', () => {
    // MÄTT med findRasterPath på rastret byggt 2026-08-14 med passagerna öppna.
    expect(by['stromkajen_to_dalaroe']!.distanceKm).toBeLessThan(45)      // var 77,4
    expect(by['nacka-strand_to_ingaro']!.distanceKm).toBeLessThan(28)     // var 67,3
    expect(by['stromkajen_to_ingaro']!.distanceKm).toBeLessThan(33)       // var 72,1
    expect(by['stromkajen_to_uto']!.distanceKm).toBeLessThan(70)          // var 101,0
    expect(by['stromkajen_to_nynashamn']!.distanceKm).toBeLessThan(85)    // var 116,8
    expect(by['stromkajen_to_gustavsberg']!.distanceKm).toBeLessThan(25)  // var 87,1 → 56,5 → 22,6 (Farstaviken öppnad)
    // Öppet vatten, orörda — sidorna citerar dem som källa (KÄLLA-kommentarer).
    // 2026-12-26: alla rutter räknades om med vägsökningen, som håller en halv
    // ruta till land (Vaxholm 20,3 → 20,2 km, Sandhamn 58,9 → 59,8, Möja 55,5 →
    // 55,4). Sandhamn går nu söder om Rindö i stället för norr om, och låg före
    // omräkningen 1,7 m från land som närmast. Ändras ett tal här ska
    // kommentarerna på sidorna som citerar det ändras med.
    // Samma dag: sökningen tar den billigaste vägen (vikt 1,0) och linjen dras
    // åt (Vaxholm 20,2 → 20,1 km, Sandhamn 59,8 → 58,2, Möja 55,4 → 54,9).
    expect(by['stromkajen_to_vaxholm']!.distanceKm).toBe(20.1)
    expect(by['stromkajen_to_sandhamn']!.distanceKm).toBe(58.2)
    // 2026-12-13: Möja slutar vid Möjaström brygga i stället för öns mitt (58,7 → 55,5 km).
    expect(by['stromkajen_to_moja']!.distanceKm).toBe(54.9)
  })

  it('kända omvägar > 2,5× fågelvägen: listan ska bara krympa', () => {
    // 2026-09-13 kväll: Farstavikens inlopp öppnat (farbara-passager.json, Tom),
    // Gustavsberg snappar nu till gästhamnen. Strömkajen–Gustavsberg 56,5 → 22,6.
    // Kvar: Gustavsberg–Grinda 39 km mot 14 fågelvägen — rutten går ut via
    // Baggensfjärden och Skurusundet. Om det finns en kortare väg österut
    // (Kolström/Torsbyfjärden) är den inte undersökt; ingen passage får läggas
    // till utan att någon som känner vattnen bekräftat den.
    //
    // 2026-09-29: Färentuna (Skarven)–Birka 30,5 km mot 9,8 fågelvägen.
    // Fågelvägen går rakt över Färingsö; sjövägen går ut ur Skarven, runt
    // Färingsös nordspets och ner till Björkö. Det är geografi, inte en
    // stängd passage — rutten lades till med lagg-till-precompute.ts.
    //
    // 2026-12-13: Gustavsbergs mål flyttat till Kattholmen (Lantmäteriets
    // Min karta), 2,4 km närmare Vaxholm fågelvägen. Vaxholm–Gustavsberg är
    // samma led som förut (25,5 → 25,1 km) men kvoten passerar 2,5 eftersom
    // fågelvägen krympte, inte för att leden blev längre.
    const kvar = ROUTES
      .filter(r => gcKm(r.from, r.to) > 0.5 && r.distanceKm / gcKm(r.from, r.to) > 2.5)
      .map(r => r.id)
      .sort()
    expect(kvar).toEqual([
      'grinda_to_gustavsberg', 'gustavsberg_to_grinda', 'gustavsberg_to_vaxholm',
      'maelaren-skarven_to_birka', 'vaxholm_to_gustavsberg',
    ])
  })
})

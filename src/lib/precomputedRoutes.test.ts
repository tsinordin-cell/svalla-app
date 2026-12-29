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
import { DEPARTURES, requiresLock } from './planner-client'
import { findSeaPathWithQuality } from './seaPathfinder'
import { ruttunderlag } from '../../scripts/ruttunderlag'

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
    // 2026-12-27: Ingarös mål flyttat från öns mitt till Björkviks brygga,
    // 5,2 km längre ut. Samma led genom Baggensstäket: 25,0 → 30,9 och 30,1 → 36,0.
    expect(by['nacka-strand_to_ingaro']!.distanceKm).toBeLessThan(33)     // var 67,3
    expect(by['stromkajen_to_ingaro']!.distanceKm).toBeLessThan(38)       // var 72,1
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
    // 2026-12-27: hamnarna flyttade till sina bryggor (data/hamnlagen.json).
    // Vaxholm slutar i gästhamnen i stället för 1,4 km väster om kajen
    // (20,1 → 19,9 km). Sandhamn slutar i vattnet vid Kvarnberget, väster om
    // Sandhamnssundet som är stängt i rastret (58,2 → 58,4 km). Möja slutar
    // 41 m längre ut vid samma brygga (54,9 → 55,0 km), och rutten heter nu
    // efter hamnens id.
    // Samma dag: ruttens första och sista ben dras rakt från bryggan (UTFARTEN
    // i landMask.ts). Vaxholm 19,87 → 19,84 km och Möja 54,96 → 54,93, så båda
    // avrundas nu nedåt (19,9 → 19,8 och 55,0 → 54,9). Sandhamn är oförändrad.
    // Samma dag: hamnarna flyttade intill sina bryggor (STRANDMASKEN i
    // landMask.ts). Möja slutar 4 m från Möjaström brygga i stället för 28 m
    // (54,9 → 55,0 km). Vaxholm och Sandhamn är oförändrade.
    // Samma dag: bryggorna i kartan är hinder (scripts/lib/kartvatten.mjs).
    // Rutten till Vaxholm gick rakt över gästhamnens tre bryggor i
    // Västerhamnen. Nu rundar den yttersta pontonen och går in i hamnen
    // österifrån (19,8 → 20,0 km). Strömkajen ligger 8 m från kajen i
    // stället för 3 och rutten lämnar den rakt (Sandhamn 58,42 → 58,39 km,
    // som avrundas 58,4 → 58,3). Möja är oförändrad.
    // 2026-12-29: linjen håller avstånd till land där det finns plats
    // (AVSTÅND TILL LAND i landMask.ts). Vaxholm 20,0 → 20,3 km, Sandhamn
    // 58,3 → 59,2 och Möja 55,0 → 56,2. MÄTT: samma led som förut, den nya
    // linjen ligger som mest 99, 254 och 225 m från den gamla. Sandhamn är nu
    // 32,0 sjömil i stället för 31,5. Texten på /stockholms-skargard står
    // kvar på 31 sjömil: den vilar på Båtturistguidens distanstabell (31 nm
    // längs utprickad led, KÄLLA vid Sandhamnskortet), och bara källraderna
    // är ändrade.
    expect(by['stromkajen_to_vaxholm']!.distanceKm).toBe(20.3)
    expect(by['stromkajen_to_sandhamn']!.distanceKm).toBe(59.2)
    // 2026-12-13: Möja slutar vid Möjaström brygga i stället för öns mitt (58,7 → 55,5 km).
    expect(by['stromkajen_to_möja']!.distanceKm).toBe(56.2)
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
    //
    // 2026-12-27: filen fick alla hamnpar som vägsökningen räknar (se
    // "hamn till hamn" nedan), och med dem 19 par över gränsen. Ingen rutt
    // blev längre: det är samma svar som planeraren gav dagen före, nu synliga
    // här. MÄTT samma dag, läget för varje par avläst på Svallas landraster:
    //   - Mörkö (6 par, 2,5 till 2,9 gånger): från Stockholm och Häringe går
    //     vägen ut genom skärgården, runt Landsort och norrut igen på andra
    //     sidan Södertörn. Vägen genom Mälaren kräver slussar.
    //   - Boo och Gustavsberg (4 par): Boos punkt ligger 1,8 km in på land och
    //     rutten slutar på östra stranden, mot Baggensfjärden. Dit och till
    //     Gustavsberg går vägen norrifrån genom Skurusundet och Baggensstäket.
    //   - Strömkajen till Frihamnen och Värtahamnen (2 par): runt Djurgården.
    //     Djurgårdsbrunnskanalen är stängd i rastret och inte undersökt.
    //   - Ekerö, Tappström, Lovö, Slagsta, Birka (5 par): runt Ekerön. Ekerö
    //     till Slagsta är 22,4 km mot 4,1 fågelvägen. Om Tappströmskanalen går
    //     att ta sig igenom österut är inte undersökt.
    //   - Blidö till Yxlan, 18,0 km mot 3,6: Yxlans punkt ligger mitt på ön
    //     och rutten slutar på öns västra sida, 760 m därifrån. Vägen dit går
    //     runt Blidös nordspets. Varför inte genom Blidösund är inte undersökt.
    //   - Tjockö till Söderarm fyr, 5,2 km mot 0,5: båda punkterna ligger på
    //     samma ö i rastret. Söderarms punkt är med stor sannolikhet fel.
    //
    // 2026-12-27, senare samma dag: hamnarna flyttade till sina bryggor
    // (data/hamnlagen.json). Sju par föll bort och fem kom till:
    //   - Borta: Boo (3 par). Boo ligger vid Boo brygga i Baggensstäket i
    //     stället för 1,8 km in på land. Grinda och Vaxholm till Gustavsberg
    //     stod åt båda håll (spegelrutter) och står nu en gång var, åt det
    //     håll filen har. Blidö till Yxlan är
    //     3,7 km mot 18,0: båda ligger nu vid sina bryggor i Blidösund.
    //     Tjockö till Söderarm fyr: Tjockö ligger vid ångbåtsbryggan.
    //     Söderarms punkt är fortfarande fel, se "vantar" i hamnlagen.json.
    //   - Nya, Mörkö (4 par, 2,6 till 2,8 gånger): Mörkös punkt ligger vid
    //     Skansholmen på öns nordspets, 5,6 km närmare Stockholm fågelvägen.
    //     Vägen är densamma runt Landsort.
    //   - Ny, Kungsängen till Stäket, 6,5 km mot 2,6: samma väg som förut
    //     (6,5 km). Stäkets punkt flyttades 77 m och fågelvägen krympte.
    // 2026-12-27, senare samma dag: Lovö, Färentuna och Lambarö flyttade från
    // land till belagda lägen (data/hamnlagen.json).
    //   - Borta: Färentuna–Birka. Hamnen ligger nu vid gästbryggan i Karlskär
    //     på Färingsös nordsida, 23,1 km mot 12,0 fågelvägen.
    // 2026-12-27, kvällen: Tappströmskanalen öppnad (Toms ja, Trafikverket:
    // allmän farled). Fem par borta ur listan:
    //   - Lovö–Ekerö och Lovö–Tappström, 14,7 km → 6,9 och 7,0.
    //   - Ekerö–Slagsta och Tappström–Slagsta, 22,2 km → 5,2 och 5,4.
    //   - Ekerö–Birka, 42,1 km → 25,1.
    // INTE UNDERSÖKT för något av paren: om en kortare väg finns genom ett
    // sund som rastret har stängt. Inget sund får öppnas utan att någon som
    // känner vattnen har bekräftat det (CLAUDE.md p38).
    //
    // 2026-12-27, sedan bryggorna lades in som hinder: Singö–Grisslehamn
    // kom in i listan och gick ur den igen samma dag. MÄTT: rastret hade en
    // korridor på en enda ruta under Singöbron, och rutan där korridoren
    // svängde har en brygga genom mitten och räknas därför som land. 56
    // rutter till och från Singö gick då norr om ön, 14 km längre (11,6 km →
    // 25,6). Sundet ligger nu i farbara-passager.json med en mittlinje mitt
    // emellan land och bryggor (Toms ja samma dag), och vägen är 11,5 km.
    // Brons segelfria höjd är inte känd, och planeraren säger det.
    //
    // 2026-12-28: 17 nya hamnar (data/hamnlagen.json, "fler"), 1 052 nya rutter.
    // Tre gamla rutter lades om med högst 10 m sedan sökningens andra försök
    // vidgades, ingen blev längre. Tio av de nya ligger över gränsen. MÄTT
    // samma dag:
    //   - Gustavsberg till Tynningö (25,5 km mot 7,6) och till Gällnö (44,3
    //     mot 17,2): samma väg som Gustavsberg till Vaxholm, Rindö och Grinda,
    //     ut genom Farstavikens inlopp och Baggensstäket och norrut genom
    //     Skurusundet (avläst på rutterna). Fågelvägen går tvärs över
    //     Värmdölandet.
    //   - Mörkö från Tranholmen (125,0 mot 43,1), Storholmen (128,0 mot 46,6)
    //     och Muskö (66,4 mot 25,5): runt Landsort, som de övriga Mörköparen
    //     (rutternas sydligaste punkt ligger på 58,79° N).
    //   - Oaxen från Häringe (3,1 gånger), Nynäshamn, Saltsjöqvarn och
    //     Strömkajen: Oaxen ligger i Himmerfjärden intill Mörkö, och vägen
    //     går runt Landsort som Mörköparens.
    //   - Grisslehamn till Grisslehamns västra hamn: 0,7 km fågelvägen över
    //     udden och 15,1 km sjövägen runt den, genom sundet vid Singö. Paret
    //     fick ingen väg alls förrän sökningens andra försök vidgades
    //     (findRasterPath, 2026-12-28).
    // MÄTT 2026-12-28 för Mörkö- och Oaxenparen: kartan har Dragets kanal vid
    // Nynäshamn (58,849° N, 17,891° O), och rastret har den som land.
    // INTE UNDERSÖKT: hur mycket kortare vägen blir genom den, och hur djup
    // och bred den är. Den får inte öppnas utan att någon som känner vattnen
    // har bekräftat den (CLAUDE.md p38).
    // INTE UNDERSÖKT för Gustavsbergsparen: om en kortare väg finns genom
    // ett sund som rastret har stängt.
    //
    // 2026-12-29, sedan sökningen fick långa steg i öppet vatten och tar den
    // kortaste av två linjer (kortasteVag i landMask.ts): Kungsängen till
    // Stäket gick ur listan. MÄTT: 6,46 km blev 6,42, och kvoten mot
    // fågelvägen (2,58 km) gick från 2,507 till 2,491. Vägen är densamma:
    // 24 av linjens 25 punkter står kvar, och den fjärde har blivit två.
    // Ingen rutt kom till i listan.
    //
    // 2026-12-29, sedan linjen håller avstånd till land (AVSTÅND TILL LAND i
    // landMask.ts): två par kom in i listan för att linjen blev längre, inte
    // för att vägen är en annan. MÄTT: den nya linjen ligger som mest 76 och
    // 87 m från den gamla.
    //   - Kungsängen till Stäket, 6,4 → 6,5 km mot 2,58 fågelvägen (2,484 →
    //     2,523 gånger). Paret gick ur listan samma dag, se ovan.
    //   - Gustavsberg till Resarö, 27,8 → 28,2 km mot 11,28 (2,465 → 2,501):
    //     samma väg som de övriga Gustavsbergsparen.
    expect(kvar).toEqual([
      'boson_to_morko', 'fjaderholmarna_to_morko',
      'frihamnen_to_morko', 'gashaga_to_morko',
      'grisslehamn_to_grisslehamn-vastra',
      'gustavsberg_to_gallno', 'gustavsberg_to_grinda', 'gustavsberg_to_resaroe', 'gustavsberg_to_rindo',
      'gustavsberg_to_tynningo', 'gustavsberg_to_vaxholm',
      'haringe_to_morko', 'haringe_to_oaxen', 'kappala_to_morko',
      'kungsangen_to_staket',
      'morko_to_musko', 'nacka-strand_to_morko', 'nynashamn_to_oaxen',
      'saltsjoqvarn_to_morko', 'saltsjoqvarn_to_oaxen',
      'storholmen_to_morko',
      'stromkajen_to_frihamnen', 'stromkajen_to_morko', 'stromkajen_to_oaxen', 'stromkajen_to_vartahamnen',
      'tranholmen_to_morko', 'vartahamnen_to_morko',
    ])
  })
})

/**
 * HAMN TILL HAMN SVARAR DIREKT (2026-12-27).
 *
 * Sedan vägsökningen tar den kortaste vägen (2026-12-26) kostar en sökning
 * mer tid. MÄTT i produktion (route_metrics sedan 2026-09-27, sökningar
 * mellan två hamnar ur planerarens lista): 78 sökningar före, median 98 ms
 * och som värst 4,9 s. 8 sökningar dagen efter, median 332 ms. 86 av 103
 * rutnätssökningar under de tre månaderna var hamn till hamn.
 * Därför ligger varje hamnpar som vägsökningen räknar färdigt i filen, med
 * exakt den väg som annars hade räknats (scripts/lagg-till-precompute.ts
 * --alla). En färdig rutt slås upp på under en millisekund.
 *
 * Det som kan gå fel med en fil är att den blir gammal. Testerna nedan håller
 * den i takt med hamnlistan, med underlaget och med vägsökningen.
 */
describe('hamn till hamn svarar ur filen', () => {
  const TOL = 0.0008 // samma som lookupPrecomputed i seaPathfinder.ts
  type Punkt = { lat: number; lng: number }
  const nara = (a: Punkt, b: Punkt) => Math.abs(a.lat - b.lat) < TOL && Math.abs(a.lng - b.lng) < TOL
  const samma = (a: Punkt, b: Punkt) => a.lat === b.lat && a.lng === b.lng
  const medVag = ROUTES.filter(r => r.waypoints && r.waypoints.length >= 2)
  /** Rutten uppslaget lämnar ut för paret: den första i filen inom toleransen, åt endera hållet. */
  const iFilen = (a: Punkt, b: Punkt) =>
    medVag.find(r => (nara(r.from, a) && nara(r.to, b)) || (nara(r.from, b) && nara(r.to, a)))

  /**
   * Hamnar utan färdiga rutter, och varför. Listan ska bara krympa.
   *   tullinge-*: Tullingesjön är en insjö, ingen sjöväg dit.
   *   hammarby-sjostad: linjen tar ett sidsteg i Danvikskanalens mynning, se
   *     VANTAR i scripts/lagg-till-precompute.ts. Räknas vid varje fråga
   *     tills mynningen är rättad.
   */
  const UTAN_FIL = new Set(['tullinge-batsallskap', 'tullinge-segelsallskap', 'hammarby-sjostad'])
  /**
   * Hamnpar utan sluss emellan där vägsökningen ändå inte ger någon väg.
   * Tom sedan 2026-12-27: Ekerö–Jungfrusund och Jungfrusund–Tappström saknade
   * väg för att Tappströmskanalens östra del var stängd. Nu 3,9 och 4,0 km.
   * Listan ska förbli tom.
   */
  const INGEN_VAG = new Set<string>([])

  it('varje hamnpar utan sluss finns i filen, utom de som står här med skäl', () => {
    const saknas: string[] = []
    const overflodiga: string[] = []
    const flyttade: string[] = []
    for (let i = 0; i < DEPARTURES.length; i++) {
      for (let j = i + 1; j < DEPARTURES.length; j++) {
        const a = DEPARTURES[i]!, b = DEPARTURES[j]!
        if (requiresLock(a, b)) continue
        const nyckel = [a.id, b.id].sort().join('|')
        const undantag = UTAN_FIL.has(a.id) || UTAN_FIL.has(b.id) || INGEN_VAG.has(nyckel)
        const r = iFilen(a, b)
        if (!r && !undantag) saknas.push(nyckel)
        if (r && INGEN_VAG.has(nyckel)) overflodiga.push(nyckel)
        // Uppslaget har 80 m tolerans. Flyttas en hamn kortare än så träffar
        // det fortfarande den gamla rutten, som slutar där hamnen låg förut
        // (granskningen 2026-12-27: en punkt 65 m från hamnen fick en väg som
        // började upp till 4 km från den räknade). Rutten ska därför ha
        // hamnarnas koordinater på siffran.
        if (r && !((samma(r.from, a) && samma(r.to, b)) || (samma(r.from, b) && samma(r.to, a)))) flyttade.push(`${nyckel}: ${r.id}`)
      }
    }
    // Saknas ett par: kör  npx tsx scripts/lagg-till-precompute.ts --alla
    expect(saknas).toEqual([])
    // Har ett par i INGEN_VAG fått en väg ska det strykas ur listan.
    expect(overflodiga).toEqual([])
    // Har en hamn flyttats: ta bort hamnens gamla rutter ur filen och kör --alla.
    expect(flyttade).toEqual([])
  })

  it('par som inte ska ha en färdig rutt har ingen', () => {
    // /api/route/calculate stoppar slusspar före uppslaget, men /api/route/via
    // och turLinje.ts gör det inte: de hade lämnat ut filens rutt. Detsamma
    // gäller hamnarna i UTAN_FIL.
    const fel: string[] = []
    for (let i = 0; i < DEPARTURES.length; i++) {
      for (let j = i + 1; j < DEPARTURES.length; j++) {
        const a = DEPARTURES[i]!, b = DEPARTURES[j]!
        if (!(requiresLock(a, b) || UTAN_FIL.has(a.id) || UTAN_FIL.has(b.id))) continue
        const r = iFilen(a, b)
        if (r) fel.push(`${a.id}|${b.id}: ${r.id}`)
      }
    }
    expect(fel).toEqual([])
  })

  it('varje rutt har ett eget id', () => {
    expect(new Set(ROUTES.map(r => r.id)).size).toBe(ROUTES.length)
  })

  it('filen är räknad på dagens underlag (raster, strandkanter, passager, zoner, tillträdesförbud)', () => {
    // Skiljer det har en datafil ändrats sedan rutterna räknades. Kör då
    // scripts/regenerera-precompute-mot-raster.ts (se KÖR i skriptets huvud):
    // det räknar om varje rutt och skriver det nya fingeravtrycket.
    const meta = (data as { _meta?: { underlag?: Record<string, string> } })._meta
    expect(meta?.underlag).toEqual(ruttunderlag())
  })

  // Urvalet som räknas om i varje bygge. Fast, så testet ger samma svar varje
  // gång. Tre delar, i filens ordning:
  //   1. var 25:e hamnrutt upp till 60 km,
  //   2. var 150:e mellan 60 och 100 km och var 100:e över 100 km (de tar
  //      sekunder att räkna, därför är de få),
  //   3. den kortaste rutten för varje hamn som ännu inte är ände i urvalet,
  //      så att ingen hamn står utanför.
  // MÄTT 2026-12-27, sedan hamnarna flyttats till sina bryggor och filen
  // räknats om: 1 784 hamnrutter, inget par ligger dubbelt längre (förut 276).
  // Urvalet är 65 rutter (45 + 3 + 2 + 15), 0 till 117 km. Den kortaste är
  // Tappström till Ekerö, 25 m: Ekerö väntar på flytt (data/hamnlagen.json).
  // Över 100 km finns 217 rutter, och urvalet tar två av dem.
  const arHamn = (p: Punkt) => DEPARTURES.some(d => samma(d, p))
  const hamnrutter = medVag.filter(r => arHamn(r.from) && arHamn(r.to))
  const URVAL = (() => {
    const ut = new Set(hamnrutter.filter((r, i) => i % 25 === 7 && r.distanceKm <= 60))
    hamnrutter.filter(r => r.distanceKm > 60 && r.distanceKm <= 100).forEach((r, i) => { if (i % 150 === 75) ut.add(r) })
    hamnrutter.filter(r => r.distanceKm > 100).forEach((r, i) => { if (i % 100 === 50) ut.add(r) })
    const ande = (d: Punkt) => [...ut].some(r => samma(r.from, d) || samma(r.to, d))
    for (const d of DEPARTURES) {
      if (ande(d)) continue
      const kortast = hamnrutter.filter(r => samma(r.from, d) || samma(r.to, d))
        .sort((x, y) => x.distanceKm - y.distanceKm || x.id.localeCompare(y.id))[0]
      if (kortast) ut.add(kortast)
    }
    return [...ut]
  })()

  it('urvalet täcker varje hamn och alla längder', () => {
    // 1 784 hamnpar har en väg. Före 2026-12-27 låg 276 av dem dubbelt i filen, en gång åt varje håll.
    expect(hamnrutter.length).toBeGreaterThan(1700)
    expect(URVAL.length).toBeGreaterThan(55)
    expect(URVAL.filter(r => r.distanceKm > 60 && r.distanceKm <= 100).length).toBeGreaterThanOrEqual(3)
    expect(URVAL.filter(r => r.distanceKm > 100).length).toBeGreaterThanOrEqual(2)
    const utan = DEPARTURES.filter(d => hamnrutter.some(r => samma(r.from, d) || samma(r.to, d))
      && !URVAL.some(r => samma(r.from, d) || samma(r.to, d))).map(d => d.id)
    expect(utan).toEqual([])
  })

  it('filens väg är den väg vägsökningen räknar i dag (urval)', () => {
    // Ändras vägsökningen så att linjerna blir andra ska filen räknas om,
    // annars visar planeraren gårdagens linje mellan hamnarna och dagens
    // överallt annars. Faller testet: kör regenerera-precompute-mot-raster.ts.
    const olika: string[] = []
    for (const r of URVAL) {
      const svar = findSeaPathWithQuality(r.from.lat, r.from.lng, r.to.lat, r.to.lng, { utanFardiga: true })
      if (svar.quality !== 'grid' || JSON.stringify(svar.path) !== JSON.stringify(r.waypoints)) olika.push(r.id)
    }
    expect(olika).toEqual([])
  }, 240_000)

  it('produktionen svarar ur filen åt båda håll', () => {
    // Att hemvägen är samma linje baklänges följer här av att uppslaget
    // vänder filens väg. Att RÄKNINGEN ger samma väg åt båda håll prövas i
    // sammaVag.test.ts.
    for (const r of URVAL.filter((_, i) => i % 4 === 0)) {
      const dit = findSeaPathWithQuality(r.from.lat, r.from.lng, r.to.lat, r.to.lng)
      const hem = findSeaPathWithQuality(r.to.lat, r.to.lng, r.from.lat, r.from.lng)
      expect(dit.quality, r.id).toBe('precomputed')
      expect(hem.quality, r.id).toBe('precomputed')
      expect(dit.path, r.id).toEqual(r.waypoints)
      expect(hem.path, r.id).toEqual([...r.waypoints!].reverse())
    }
  })
})

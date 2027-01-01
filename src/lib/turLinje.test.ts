import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { raknaLinjer, segelLinje, turLinje, turLinjer } from './turLinje'
import { turForBat } from './turBat'
import { TUR_HAMNAR, turStopp, type TurAnde } from './turVisning'
import { hamnMedId } from './planner-client'
import { validatePathLand, vagIRastervatten } from './landMask'
import { passagerLangsRutt } from './farbaraPassager'
import { haversineKm } from './viaRutt'
import { broarLangsRutt } from './broar'
import { forLagaPaVagen } from './hojdsokning'
import { FORVALD_HOJD_M } from './batHojd'

const kalla = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')
const langdKm = (v: [number, number][]) => v.slice(1).reduce((s, p, i) => s + haversineKm(v[i]!, p), 0)

/**
 * Turernas linjer så som de såg ut när de provades mot kartans vattenytor
 * (OpenFreeMap, zoom 14, karta 2026-12-20) var halv meter, ändarna inräknade:
 * 0 m över land på alla tre. MÄTT 2026-12-26.
 *
 * Fjäderholmarna och Vaxholm är provade om samma dag, efter att ruttmotorns
 * förenkling fick ett tredje steg som spänner linjen (spannLinjen i
 * landMask.ts). Linjerna blev kortare och fick färre punkter: 6,6 km och 15
 * punkter blev 6,5 och 9, och 19,9 km och 20 punkter blev 19,8 och 15. Som
 * närmast land går de 17,5 och 17,3 m.
 *
 * Sandhamn är provad om 2026-12-26, efter att alla färdigräknade rutter
 * byttes mot vägsökningens egna vägar: 58,9 km och 36 punkter blev 59,7 och
 * 40, linjen går söder om Rindö i stället för norr om, och som närmast land
 * går den 12,5 m (förut 1,7 m). Fjäderholmarna och Vaxholm är provade om
 * samma dag och är oförändrade. 0 m över land på alla tre.
 *
 * Alla tre är provade om en gång till 2026-12-26, efter att sökningen började
 * ta den billigaste vägen och linjen dras åt (vikt 1,0 och draAt i
 * landMask.ts): 6,5 km och 9 punkter blev 6,5 och 11, 59,7 km och 40 punkter
 * blev 58,2 och 53, och 19,8 km och 15 punkter blev 19,7 och 15. 0 prov på
 * land på alla tre. Som närmast land går de 17,5, 13,4 och 16,5 m.
 *
 * Alla tre är provade om 2026-12-27, efter att hamnarna flyttades till sina
 * bryggor (data/hamnlagen.json): linjerna börjar vid Strömkajens kaj och
 * slutar vid Fjäderholmarnas brygga, i Vaxholms gästhamn och i vattnet vid
 * Kvarnberget på Sandhamn. 6,5 km och 11 punkter blev 6,5 och 12, 58,2 km och
 * 53 punkter blev 58,4 och 50, och 19,7 km och 15 punkter blev 19,7 och 16.
 * 0 prov på land på alla tre. Som närmast land går de 9,4, 9,4 och 9,8 m, alla
 * tre vid Strömkajens kaj där de börjar.
 *
 * Vaxholm är provad om samma dag, sedan turen bytte sitt eget läge mot
 * planerarens hamn Vaxholm (85 m därifrån, samma gästhamn): 19,7 km blev 19,9,
 * 16 punkter. 0 prov på land, som närmast land 9,4 m vid Strömkajens kaj.
 *
 * Fjäderholmarna och Vaxholm är provade om 2026-12-27 en gång till, sedan
 * ruttens första och sista ben dras rakt från bryggan (UTFARTEN i landMask.ts).
 * Fjäderholmarna: 6,5 km, 12 punkter blev 11. Vaxholm: 19,9 km blev 19,8, 16
 * punkter. Sandhamn är oförändrad. 0 prov på land på alla tre, provade var
 * halv meter. Som närmast land går de 10,1 m, vid Strömkajens kaj.
 *
 * Alla tre är provade om samma dag en tredje gång, sedan hamnarna flyttades
 * intill sina bryggor (STRANDMASKEN i landMask.ts): Strömkajen 4 m, till en
 * punkt med fri väg ut, och Fjäderholmarna från 18 till 12 m från bryggan.
 * 11, 50 och 16 punkter blev 10, 49 och 15, längderna är desamma. 0 prov på
 * land på alla tre, provade var halv meter. Som närmast land går de 12,9 m,
 * vid Strömkajens kaj.
 *
 * Och en fjärde gång samma dag, sedan bryggorna i kartan lades in som hinder
 * (scripts/lib/kartvatten.mjs). Vaxholm gick rakt över gästhamnens tre
 * bryggor i Västerhamnen och rundar nu yttersta pontonen: 19,8 km blev 20,0
 * och 15 punkter 20. Fjäderholmarna 6,5 blev 6,6 km, Sandhamn 58,4 blev 58,3
 * och 49 punkter 46. 0 prov på land på alla tre, provade var halv meter, och
 * ingen av dem korsar en brygga (scripts/kontrollera-rutter-mot-bryggor.mjs).
 * Som närmast land går de 13,4 m, vid Strömkajens kaj. Närmast en brygga går
 * linjen till Vaxholm, 5,5 m inne i gästhamnen.
 *
 * Sandhamn är provad om 2026-12-28, sedan områden med tillträdesförbud
 * spärrades i ruttsökningen (TILLTRÄDESFÖRBUD i landMask.ts). Linjen gick
 * inte genom något område och inget ligger inom 400 m från den. Sökningen
 * kostar lika mycket som förut (2463,312 båda gångerna), men den har valt en
 * annan av flera vägar som kostar lika: två punkter, 700 och 1 100 m från
 * Strömkajen, ligger 5 m från den nya linjen, och 46 punkter blev 47. Längden
 * är densamma, 58,3 km. 0 prov på land, provad var halv meter, som närmast
 * land 13,0 m vid Strömkajens kaj. Fjäderholmarna och Vaxholm är oförändrade.
 *
 * Alla tre är provade om 2026-12-29, sedan sökningen gjordes snabbare
 * (SNABBARE SÖKNING i landMask.ts). Reglerna för var en väg får gå är
 * desamma, men mellan vägar som kostar lika väljs en annan än förut. Linjerna
 * ligger som mest 10, 36 och 36 m från de gamla. Fjäderholmarna: 6 552 m och
 * 10 punkter blev 6 554 och 9. Sandhamn: 58 332 m och 47 punkter blev 58 340
 * och 42. Vaxholm: 20 000 m och 20 punkter blev 19 984 och 17. 0 prov på land
 * på alla tre, provade var halv meter (13 139, 116 946 och 40 065 prov), och
 * ingen korsar en brygga. Som närmast land går Fjäderholmarna och Vaxholm
 * 13,4 m, vid Strömkajens kaj, och Sandhamn 12,5 m, vid Skarpö nordost om
 * Vaxholm (59,40776 N, 18,36876 E).
 *
 * Alla tre är provade om 2026-12-29 en gång till, sedan linjen håller
 * avstånd till land där det finns plats (AVSTÅND TILL LAND i landMask.ts).
 * Samma led som förut: linjerna ligger som mest 97, 254 och 99 m från de
 * gamla. Fjäderholmarna: 6,6 km och 9 punkter blev 6,7 och 16. Sandhamn:
 * 58,3 km och 42 punkter blev 59,2 och 90. Vaxholm: 20,0 km och 17 punkter
 * blev 20,3 och 29. Punkterna är fler för att en udde som rundas på avstånd
 * ger en båge där det förut var ett hörn. 0 prov på land på alla tre,
 * provade var halv meter (13 474, 118 679 och 40 658 prov), och ingen korsar
 * en brygga. Mer än 300 m från hamnarna går Fjäderholmarna som närmast
 * 91,5 m från land och Vaxholm 90,9 m. Sandhamn går 17,5 m från land under
 * Skarpöbron nordost om Vaxholm (59,40776 N, 18,36994 E), i sundets
 * trängsta del. Förut 12,5 m på samma ställe.
 *
 * Fjäderholmarna och Sandhamn är provade om samma dag en tredje gång, sedan
 * det raka benet från bryggan (utfarten) håller avståndet till land som
 * resten av linjen gör. Bara linjernas sista stycke är ändrat: Fjäderholmarna
 * 16 punkter blev 17, och sista benet in mot bryggan 197 m i stället för
 * 270. Sandhamn 90 punkter blev 93. Längderna är desamma på hundra meter när
 * (6,7 och 59,2 km), och linjerna ligger lika långt från dem som fanns före
 * dagens ändringar (97 och 254 m). Vaxholm är oförändrad. 0 prov på land,
 * provade var halv meter (13 501 och 118 709 prov), och ingen korsar en
 * brygga. Sandhamn går som närmast land på samma ställe som ovan (17,5 m).
 * Fjäderholmarna går 65,6 m från land i inloppet till hamnen, cirka 240 m
 * från bryggan (59,32970 N, 18,17188 E). Det är samma mått som gav 91,5 m
 * ovan: måttet räknar med benet som börjar 303 m från bryggan, och det benet
 * slutar nu i den punkten. Linjen fram till 303 m från bryggan är oförändrad.
 *
 * Sandhamn är provad om 2026-12-30, sedan turernas linjer läggs för en
 * segelbåt (src/lib/turLinje.ts). Förut gick linjen under bron på Skarpövägen
 * mellan Rindö och Skarpö, 3,5 m segelfri höjd. Nu går den förbi Vaxholm,
 * norr om Skarpö, och inte under någon bro: 59,2 km och 93 punkter blev 59,8 och 80. 0 prov
 * på land, provad var halv meter (119 994 prov), ingen brygga korsas och
 * inget område med tillträdesförbud ligger inom 100 m. Mer än 300 m från
 * hamnarna går linjen som närmast 32,5 m från land, vid Vaxholm (59,40330 N,
 * 18,35721 E), mot förut 17,5 m under bron. Fjäderholmarna och Vaxholm går
 * inte under någon bro och är oförändrade.
 *
 * Ändras ett tal här har linjen ändrats, och då är den inte längre provad.
 * Prova den nya linjen mot kartan innan talet skrivs om.
 */
const PROVADE: Record<string, { km: number; punkter: number; avtryck: string }> = {
  'stockholm-fjaderholmarna': { km: 6.7, punkter: 17, avtryck: 'ca91ee315ef0b891' },
  'stockholm-sandhamn': { km: 59.8, punkter: 80, avtryck: '1d16ad773876a963' },
  'stockholm-vaxholm': { km: 20.3, punkter: 29, avtryck: 'bfbdcbd62f07951c' },
}

/**
 * Turens vanliga väg (den sökningen föredrar) där den inte är segelbåtens:
 * den ritas för en båt som går under bron. Sandhamn: vägen som provades mot kartan 2026-12-29 (se
 * ovan) och provades om 2026-12-30: 0 prov på land av 118 709 prov var
 * halv meter, ingen brygga korsas, inget område med tillträdesförbud inom
 * 100 m. Den går under bron på Skarpövägen mellan Rindö och Skarpö, 3,5 m.
 */
const PROVADE_VANLIG: Record<string, { km: number; punkter: number; avtryck: string; broar: string[] }> = {
  'stockholm-sandhamn': { km: 59.2, punkter: 93, avtryck: 'e4afcc4516b39abd', broar: ['Bron på Skarpövägen mellan Rindö och Skarpö'] },
}

/**
 * Trånga sund och broar en turs linje går genom fast tursidan inte visar dem.
 * Tom i dag. En rad här ska ha skälet, och vad som är läst om passagen.
 */
const KANDA_BROAR: Record<string, string[]> = {}

/** Lägets koordinat, så som turLinje läser den. */
function lage(ande: TurAnde): [number, number] {
  if (typeof ande !== 'string') return [ande[0], ande[1]]
  const hamn = hamnMedId(ande)!
  return [hamn.lat, hamn.lng]
}

describe('turLinje: turförslagens sjöväg', () => {
  it('varje tur med hamnar har en provad linje, och tvärtom', () => {
    expect(Object.keys(TUR_HAMNAR).sort()).toEqual(Object.keys(PROVADE).sort())
  })

  for (const [slug, ids] of Object.entries(TUR_HAMNAR)) {
    describe(slug, () => {
      const linje = turLinje(slug)

      it('hamnarna finns i ruttplaneraren, och egna lägen ligger i Stockholms skärgård', () => {
        expect(ids.length).toBeGreaterThanOrEqual(2)
        for (const id of ids) {
          if (typeof id === 'string') { expect(hamnMedId(id), id).not.toBeNull(); continue }
          expect(id[0]).toBeGreaterThan(58.6); expect(id[0]).toBeLessThan(60.3)
          expect(id[1]).toBeGreaterThan(17.5); expect(id[1]).toBeLessThan(19.7)
        }
      })

      it('har en linje som landkontrollen godkänner, helt inom rastrets täckning', () => {
        expect(linje).not.toBeNull()
        const k = validatePathLand(linje!)
        expect(k.ok).toBe(true)
        expect(k.coverage).toBe('full')
      })

      it('börjar och slutar vid turens hamnar', () => {
        expect(haversineKm(linje![0]!, lage(ids[0]!))).toBeLessThan(0.4)
        expect(haversineKm(linje![linje!.length - 1]!, lage(ids[ids.length - 1]!))).toBeLessThan(0.4)
      })

      it('är samma linje som provades mot kartan', () => {
        // Längd och antal punkter säger vad som ändrats. Avtrycket är det som
        // håller linjen: en flyttad linje med samma längd och lika många
        // punkter syntes inte förut (hittat av en oberoende granskning 2026-12-27).
        const avtryck = createHash('sha256').update(JSON.stringify(linje)).digest('hex').slice(0, 16)
        expect({ km: Math.round(langdKm(linje!) * 10) / 10, punkter: linje!.length, avtryck }).toEqual(PROVADE[slug])
      })

      it('går inte genom något av de trånga sunden', () => {
        // Sundens mittlinjer är sedan 2026-12-26 räknade ur kartan och provade
        // mot den (src/lib/passagezoner.test.ts), så linjen i sig håller. Men
        // ett sund har begränsningar (djupgående, bro), och delningsbilden,
        // som ritar den här linjen, visar dem inte. Tursidan skriver sedan
        // 2026-12-30 ut broar och sund på den väg den ritar (TurKarta.tsx).
        // En tur genom ett sund ska ändå vänta tills någon har tagit
        // ställning till den.
        //
        // 2026-12-29 syntes det här att turen till Sandhamn gick under bron
        // på Skarpövägen (3,5 m). Sedan 2026-12-30 läggs linjen för en
        // segelbåt och går inte där.
        expect(passagerLangsRutt(linje!).map(p => p.namn)).toEqual(KANDA_BROAR[slug] ?? [])
      })

      it('går inte under någon bro som en segelbåt inte går under, och inte under någon bro vi inte känner', () => {
        // Delningsbilden och platserna längs turen följer den här linjen
        // utan att säga vilken båt den är räknad för och utan att visa
        // några broar, så den ska gå att segla som den är ritad. Regeln i
        // sig (segelLinje ger ingen linje alls när det inte går) prövas i
        // 'segelLinje' längre ner och i turLinjeUtanVag.test.ts.
        const broar = broarLangsRutt(linje!)
        expect(broar.filter(t => !t.bro).length).toBe(0)
        expect(forLagaPaVagen(linje!, FORVALD_HOJD_M.segel).map(b => b.namn)).toEqual([])
      })

      it('den vanliga vägen är den som provades mot kartan', () => {
        const linjer = turLinjer(slug)!
        const prov = PROVADE_VANLIG[slug]
        if (!prov) {
          // Utan steg är den vanliga vägen också segelbåtens, och den är provad ovan.
          expect(linjer.steg).toEqual([])
          expect(linjer.vanlig.path).toEqual(linje)
          return
        }
        expect(linjer.vanlig.km).toBe(prov.km)
        expect(linjer.vanlig.path.length).toBe(prov.punkter)
        expect(createHash('sha256').update(JSON.stringify(linjer.vanlig.path)).digest('hex').slice(0, 16)).toBe(prov.avtryck)
        expect(linjer.vanlig.passager.map(p => p.namn)).toEqual(prov.broar)
      })

      it('varje båt får en väg den går under, och varje bro på den vägen står utskriven', () => {
        const linjer = turLinjer(slug)!
        expect(linjer.steg.map(s => s.over)).toEqual([...linjer.steg.map(s => s.over)].sort((a, b) => a - b))
        for (const steg of linjer.steg) {
          // Ett steg utan väg betyder att någon båt inte kommer fram: det ska
          // någon ha tagit ställning till innan turen läggs ut.
          expect(steg.path, `väg runt bron på ${steg.over} m`).not.toBeNull()
          const kontroll = validatePathLand(steg.path!)
          expect(kontroll.ok && kontroll.coverage === 'full').toBe(true)
          expect(vagIRastervatten(steg.path!).ok).toBe(true)
        }
        for (const [profil, hojd] of Object.entries(FORVALD_HOJD_M)) {
          const v = turForBat(linjer, hojd)
          expect(v.forLaga, profil).toEqual([])
          expect(v.besked?.ton ?? 'info', profil).toBe('info')
          // Broarna tursidan skriver ut är precis de som linjen korsar.
          expect(v.passager.filter(p => p.bro).map(p => p.namn).sort(), profil)
            .toEqual([...new Set(broarLangsRutt(v.path).map(t => t.bro?.namn ?? 'okänd'))].sort())
        }
        // Segelbåtens väg är den som delningsbilden ritar.
        expect(turForBat(linjer, FORVALD_HOJD_M.segel).path).toEqual(linje)
      })

      it('ingen delsträcka är ett långt rakt streck', () => {
        // Det längsta öppna vattnet på vägen till Sandhamn är Kanholmsfjärden.
        // Ett streck på flera mil vore en genväg över land, inte en sjöväg.
        for (let i = 1; i < linje!.length; i++) expect(haversineKm(linje![i - 1]!, linje![i]!)).toBeLessThan(9)
      })
    })
  }

  it('Vaxholm går till gästhamnen i staden, inte till stranden på öns andra sida', () => {
    // Fram till 2026-12-27 gav planerarens hamn Vaxholm en rutt som slutade
    // 1,5 km väster om staden, och turen hade ett eget läge. Nu ligger hamnen
    // vid gästhamnen i Västerhamnen och turen använder den. Punkten är
    // gästhamnskaféet (OpenStreetMap n282186126, läst 2026-12-26).
    const slut = turLinje('stockholm-vaxholm')!.at(-1)!
    expect(haversineKm(slut, [59.40059, 18.35032])).toBeLessThan(0.15)
    expect(TUR_HAMNAR['stockholm-vaxholm']).toEqual(['stromkajen', 'vaxholm'])
  })

  it('en tur utan väg i tabellen får ingen linje', () => {
    expect(turLinje('uto-runt')).toBeNull()
    expect(turLinje('finns-inte')).toBeNull()
    expect(turLinje('')).toBeNull()
  })
})

describe('turStopp: vad kartan visar som stopp', () => {
  it('behåller bara namngivna punkter med giltigt läge', () => {
    const ut = turStopp([
      { lat: 59.3285, lng: 18.0726, name: 'Strömkajen' },
      { lat: 59.338, lng: 18.3 },
      { lat: 59.3, lng: 18.5, name: '  ' },
      { lat: Number.NaN, lng: 18.6, name: 'Trasig' },
      { lat: '59.3', lng: 18.6, name: 'Text i stället för tal' },
      null,
      { lat: 59.2878, lng: 18.9178, name: 'Sandhamn' },
    ])
    expect(ut.map(w => w.name)).toEqual(['Strömkajen', 'Sandhamn'])
  })

  it('tål att kolumnen saknas eller inte är en lista', () => {
    expect(turStopp(null)).toEqual([])
    expect(turStopp(undefined)).toEqual([])
    expect(turStopp('x')).toEqual([])
    expect(turStopp({})).toEqual([])
  })
})

describe('stegen på riktiga vägar med andra broar än turernas', () => {
  // VARFÖR: turerna har en enda låg bro. De här två hamnparen prövar det
  // turerna inte gör (granskningen 2026-12-30): en bro som öppnas, och en
  // väg runt som är kortare än den vanliga.
  const hamn = (id: string): [number, number] => {
    const h = hamnMedId(id)!
    return [h.lat, h.lng]
  }

  it('en bro som öppnas ger inget steg: Hammarby sjöstad till Strömkajen, under Danviksbron', () => {
    const linjer = raknaLinjer([hamn('hammarby-sjostad'), hamn('stromkajen')])!
    expect(broarLangsRutt(linjer.vanlig.path).map(t => t.bro?.namn)).toContain('Danviksbron')
    expect(linjer.steg).toEqual([])
    expect(segelLinje(linjer)).toEqual(linjer.vanlig.path)
  })

  it('Strömkajen till Bosön: ett steg för Lidingöbroarna, och vägen runt går inte under någon för låg bro', () => {
    const linjer = raknaLinjer([hamn('stromkajen'), hamn('boson')])!
    expect(linjer.steg.map(s => s.over)).toEqual([4.3])
    const runt = linjer.steg[0]!.path!
    expect(forLagaPaVagen(runt, FORVALD_HOJD_M.segel)).toEqual([])
    expect(validatePathLand(runt).ok).toBe(true)
    // En motorbåt på 3 m går under broarna, en på 4 m gör det inte.
    expect(turForBat(linjer, 3).path).toBe(linjer.vanlig.path)
    expect(turForBat(linjer, 4).path).toBe(runt)
    expect(forLagaPaVagen(turForBat(linjer, 4).path, 4)).toEqual([])
  })
})

describe('segelLinje', () => {
  // En kort linje tvärs över en bro som finns i kartan men inte i registret
  // (58,7436 N 17,3877 E, MÄTT 2026-12-30: en bro på linjen, okänd).
  const UNDER_OKAND_BRO: [number, number][] = [[58.7441, 17.38648], [58.74313, 17.38894]]
  const FRITT: [number, number][] = [[59.30, 18.90], [59.31, 18.92]]

  it('ger ingen linje när segelbåtens väg går under en bro vi inte känner', () => {
    expect(broarLangsRutt(UNDER_OKAND_BRO).filter(t => t.bro === null).length).toBe(1)
    expect(segelLinje({ vanlig: { path: UNDER_OKAND_BRO, km: 0.2, passager: [] }, steg: [] })).toBeNull()
    // Också när det är vägen runt en låg bro som går under den okända.
    expect(segelLinje({ vanlig: { path: FRITT, km: 1.6, passager: [] }, steg: [{ over: 3.5, path: UNDER_OKAND_BRO, km: 0.2, passager: [] }] })).toBeNull()
  })

  it('ger vägen runt när den vanliga går under en för låg bro, och den vanliga när inget steg finns', () => {
    expect(broarLangsRutt(FRITT)).toEqual([])
    expect(segelLinje({ vanlig: { path: UNDER_OKAND_BRO, km: 0.2, passager: [] }, steg: [{ over: 3.5, path: FRITT, km: 1.6, passager: [] }] })).toBe(FRITT)
    expect(segelLinje({ vanlig: { path: FRITT, km: 1.6, passager: [] }, steg: [] })).toBe(FRITT)
    expect(segelLinje({ vanlig: { path: FRITT, km: 1.6, passager: [] }, steg: [{ over: 3.5, path: null, km: null, passager: [] }] })).toBeNull()
    expect(segelLinje(null)).toBeNull()
  })
})

describe('turens karta och delningsbild ritar bara den kontrollerade linjen', () => {
  const karta = kalla('src/components/RouteMap.tsx')
  const sida = kalla('src/app/rutter/[id]/page.tsx')
  const bild = kalla('src/app/api/og/rutt/[id]/route.tsx')

  it('kartan ritar varje linje ur egenskapen linje, aldrig ur stoppen', () => {
    const anrop = karta.match(/L\.polyline\(\s*(\w+)/g) ?? []
    expect(anrop.length).toBeGreaterThanOrEqual(1)
    // Linjen ritas ur linjeRef, som bara får sitt värde ur egenskapen linje:
    // så kan linjen bytas (vald båt) utan att kartan ritas om.
    for (const a of anrop) expect(a.replace(/\s+/g, '')).toBe('L.polyline(nu')
    expect(karta).toMatch(/const linjeRef = useRef\(linje\)/)
    expect(karta).toMatch(/const nu = linjeRef\.current/)
    expect(karta.match(/linjeRef\.current = \w+/g)).toEqual(['linjeRef.current = linje'])
    const flyttar = karta.match(/setLatLngs\(\w+\)/g) ?? []
    expect(flyttar.length).toBe(2)
    for (const a of flyttar) expect(a).toBe('setLatLngs(linje)')
  })

  it('kartan flyttar sig bara när besökaren själv har bytt båt eller höjd', () => {
    // MÄTT 2026-12-30 av en granskning: med sparad motorbåt zoomade kartan in
    // på Skarpö av sig själv vid andra besöket, eftersom den sparade
    // båttypen läses in efter första ritningen.
    expect(karta.match(/flyToBounds/g)?.length).toBe(1)
    expect(karta).toMatch(/if \(visaByte && ruta && kartanSitterKvar\(map\)\)/)
    expect(karta).toMatch(/visaByte = false/)
    const val = kalla('src/app/rutter/[id]/TurKarta.tsx')
    expect(val).toMatch(/visaByte=\{bytt\}/)
    expect(val).toMatch(/const \[bytt, setBytt\] = useState\(false\)/)
    // bytt sätts bara i ett tryck: på en båtknapp eller på plus och minus.
    const satter = val.match(/setBytt\(\w+\)/g) ?? []
    expect(satter).toEqual(['setBytt(true)', 'setBytt(true)', 'setBytt(true)'])
    for (const rad of val.split('\n').filter(r => r.includes('setBytt(true)'))) expect(rad).toMatch(/onClick=\{|tryck=\{/)
  })

  it('kartan har ingen streckad skiss kvar', () => {
    expect(karta).not.toMatch(/dashArray/)
    expect(karta).not.toMatch(/Skiss längs vägpunkter/)
  })

  it('sidan räknar vägarna med turLinjer, och kartan ritar bara en av dem', () => {
    expect(sida).toMatch(/const linjer = turLinjer\(t\.slug\)/)
    expect(sida).toMatch(/<TurKarta stopp=\{stopp\} linjer=\{linjer\}/)
    expect(sida).not.toMatch(/<RouteMap/)
    const val = kalla('src/app/rutter/[id]/TurKarta.tsx')
    const kartor = val.match(/<RouteMap [^>]*>/g) ?? []
    expect(kartor.length).toBe(2)
    for (const k of kartor) expect(k).toMatch(/linje=\{(?:null|visas\.path)\}/)
    expect(val).toMatch(/const visas = turForBat\(linjer, batHojd\)/)
    // Båten och höjden väljs av valdBat (prövad i turBat.test.ts), och höjden
    // sparas på den båttyp som visas.
    expect(val).toMatch(/const \{ profil, batHojdM: batHojd \} = valdBat\(batar, sparad, hojd\)/)
    expect(val.match(/sattHojd\(\w+,/g)).toEqual(['sattHojd(profil,', 'sattHojd(profil,'])
    expect(val.match(/sattBattyp\([^)]*\)/g)).toEqual(['sattBattyp(b.profil)'])
    expect(val).not.toMatch(/waypoints=/)
  })

  it('delningsbilden hämtar linjen från turLinje och läser inte turens handsatta punkter', () => {
    expect(bild).toMatch(/turLinje\(data\.slug\)/)
    expect(bild).not.toMatch(/waypoints/)
  })
})

describe('turLinje körs bara på servern', () => {
  // turLinje drar in landrastret (6,6 MB) och de färdigräknade rutterna. En
  // klientkomponent som importerar filen skickar allt det till besökarens
  // webbläsare. Ny importör: kontrollera att filen körs på servern och lägg
  // till den här.
  const FAR_IMPORTERA = ['src/app/api/og/rutt/[id]/route.tsx', 'src/app/rutter/[id]/page.tsx']

  function filer(mapp: string): string[] {
    return readdirSync(join(process.cwd(), mapp), { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? filer(`${mapp}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${mapp}/${e.name}`] : [])
  }

  it('bara tursidan och turens delningsbild importerar filen, och ingen av dem är en klientkomponent', () => {
    const importorer = filer('src')
      .filter(f => !/\.test\.tsx?$/.test(f) && f !== 'src/lib/turLinje.ts')
      .filter(f => /from ['"](?:@\/lib|\.|\.\.\/lib)\/turLinje['"]/.test(kalla(f)))
      .sort()
    expect(importorer).toEqual(FAR_IMPORTERA)
    for (const f of importorer) expect(kalla(f)).not.toMatch(/^\s*['"]use client['"]/m)
  })
})


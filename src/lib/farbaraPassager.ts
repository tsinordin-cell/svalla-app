/**
 * Verifierade farbara passager: smala sund som rutten går igenom längs sin
 * mittlinje därför att de är smalare än rastrets rutor.
 *
 * Datat ligger i src/lib/data/farbara-passager.json för Stockholms sträcka,
 * och varje annan kuststräcka bär sina egna passager (passager i
 * src/lib/kuststrackor.ts). Det läses av TRE håll:
 *   src/lib/landMask.ts                   rutten följer mittlinjen genom sundet
 *   scripts/oppna-passager-i-raster.mjs   provar mittlinjen mot kartan
 *   den här filen                         visar begränsningarna för användaren
 *
 * VARFÖR DET HÄR BEHÖVS: rasteriseringen kan bara säga vatten eller land. Den
 * kan inte säga "farbar men bara till 2 meters djupgående". När vi öppnade
 * Baggensstäket och Knapens hål (PR #139) började vi rita en sjöled genom ett
 * trångt sund utan att säga något om begränsningen. Rutten såg alltså MER
 * pålitlig ut än den var, vilket är precis det fel vi försöker bort ifrån.
 *
 * OCH DET RÄCKTE INTE. Granskningen 2026-08-15 visade att begränsningen vi
 * SEDAN skrev ut var fel åt farligt håll: 3 m djupgående, hämtat ur en mening
 * som handlade om sundets vattendjup, i ett sund som är skyltat 2 m. Att säga
 * något är inte samma sak som att säga något sant. Se _maxDjupM i
 * data/farbara-passager.json.
 */
import { allaBroar, broarLangsRutt } from './broar'
import { kuststrackor, type Kuststracka } from './kuststrackor'

/**
 * Öppningsbar bro över passagen.
 *
 * VARFÖR EGET FÄLT: utan det blir segelfriHojdM lögnaktig åt andra hållet.
 * Stäketbron har 2,7 m segelfri höjd vid STÄNGD bro, men den är en svängbro
 * som öppnas varje hel timme hela säsongen. Skrev vi bara "segelfri höjd
 * 2,7 m" skulle varje segelbåt tro att Stäketsundet är stängt för dem — och
 * då hade vi bytt ut ett för optimistiskt påstående mot ett för pessimistiskt.
 * Båda är fel. Höjden gäller, men bara tills man ringer brovakten.
 */
export type OppningsbarBro = {
  namn: string
  oppettider: string
  kontakt: string
}

export type Passage = {
  namn: string
  kalla: string
  /**
   * Största tillåtna DJUPGÅENDE i meter. null = ingen känd begränsning.
   *
   * INTE sundets vattendjup. Granskningen 2026-08-15 hittade att de två
   * Baggensstäket-passagerna förväxlat dem: källan sa "sundet är tre meter
   * djupt" och vi publicerade "max 3 m djupgående". En båt som går lika djupt
   * som vattnet är på grund. Sätt aldrig fältet till ett lodat djup.
   */
  maxDjupM: number | null
  /**
   * Är maxDjupM den SKYLTADE gränsen på plats, snarare än ett uppmätt djup?
   * Då säger gränssnittet "skyltat max X m", vilket är både mer korrekt och
   * mer användbart — skylten är det som gäller, oavsett vad lodningen visar.
   */
  skyltad?: boolean
  /** Segelfri höjd i meter. null = ingen känd begränsning. */
  segelfriHojdM: number | null
  /** Finns bron? Då gäller segelfriHojdM bara vid stängd bro. */
  oppningsbarBro?: OppningsbarBro | null
  /**
   * Namnet på en fast bro över passagen vars segelfria höjd vi inte har någon
   * läst källa för. segelfriHojdM är då null, och null betyder annars "ingen
   * känd begränsning": utan det här fältet skulle planeraren tiga om bron och
   * en segelbåt skulle få en rutt under den utan ett ord. Med fältet säger
   * planeraren rakt ut att höjden inte är känd (Tom 2026-12-27, Singöbron).
   * Ta bort fältet och sätt segelfriHojdM när höjden är läst i sjökort eller
   * hos Sjöfartsverket.
   */
  broMedOkandHojd?: string
  /**
   * Punkter INNE i passagen som avgör om rutten går igenom den. Saknas fältet
   * används mittlinjens punkter, som förut.
   *
   * VARFÖR (2026-12-16, Danvikskanalen): mittlinjen måste sticka ut i öppet
   * vatten för att kanalen ska kopplas ihop med havet i rastret. Med 250 m
   * tröskel mot mittlinjens ändpunkt fick då rutten Strömkajen → Saltsjöqvarn,
   * som slutar vid kanalmynningen men aldrig går in, en varning om Danviksbron.
   * Avståndet mäts här mot ruttens SEGMENT, inte bara dess punkter, eftersom
   * en förenklad rutt kan gå rakt igenom kanalen utan en enda punkt i den.
   *
   * SEDAN 2026-12-26 har fyra passager fältet. Mittlinjerna räknas ur kartan
   * och går från öppet vatten till öppet vatten, så att rutten följer dem
   * genom allt trångt vatten. Ändarna ligger alltså ute i fjärden. Utan
   * varningspunkter skulle en rutt som bara passerar mynningen få beskedet om
   * 2 m djupgående eller om bron. Punkterna ska ligga på mittlinjen i det
   * trånga stycket. Testet src/lib/passagezoner.test.ts kräver att de ligger
   * inom 5 m från mittlinjen och att en rutt förbi mynningen inte får
   * beskedet. Att stycket är det trånga är valt för hand, mot kartan.
   */
  varningspunkter?: Array<[number, number]>
  /** Raden är en bro rutten går under (broarSomPassager), inte en passage ur filen. */
  arBro?: boolean
  /** Raden gäller en luftledning över vattnet (arBro är också satt). Styr radens ord. */
  arLedning?: boolean
  /** En mening till på raden, ur broregistret: två öppningar med olika höjd, en luftledning intill. */
  anmarkning?: string
  mittlinje: Array<[number, number]>
}

// ─── EN FIL PER KUSTSTRÄCKA (2026-12-31) ─────────────────────────────────────
// Varje sträcka bär sina passager (passager i kuststrackor.ts), samma rader
// som sträckans karta är byggd med. Här slås de ihop för sträckorna i listan.
// Ett namn står bara i en sträcka: broregistrets fält passage pekar på namnet.
let _alla: { for: readonly Kuststracka[]; passager: Passage[] } | null = null

/** Passagerna för varje sträcka i listan som gäller nu, i listans ordning. */
export function allaPassager(): Passage[] {
  const lista = kuststrackor()
  if (!_alla || _alla.for !== lista) _alla = { for: lista, passager: lista.flatMap(s => s.passager()) }
  return _alla.passager
}

/**
 * Passagerna för sträckorna i drift, som listan såg ut när filen lästes in.
 * Kod som ska följa en lista satt med medStrackor använder allaPassager().
 */
export const PASSAGER: Passage[] = allaPassager()

/** Meter mellan två punkter. */
function meter(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000, rad = Math.PI / 180
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/**
 * Vilka passager med kända begränsningar passerar rutten, och vilka broar
 * går den under (se broarSomPassager)?
 *
 * Tröskeln 250 m är generös med flit: hellre visa en varning för en rutt som
 * går strax förbi, än att tiga om en som går rakt igenom. Passager utan
 * NÅGON känd begränsning (maxDjupM och segelfriHojdM båda null) rapporteras
 * inte — det finns inget att varna för. En passage med en bro vars höjd
 * inte är känd (broMedOkandHojd) rapporteras: där är det okända varningen. OBS: Skurusundet HAR segelfri höjd
 * satt och rapporteras alltså; en äldre version av den här kommentaren
 * påstod motsatsen (hittat av haverikommissionen 2026-08-16).
 */
export function passagerLangsRutt(
  path: Array<[number, number]> | null,
): Passage[] {
  if (!path || path.length < 2) return []
  const TROSKEL_M = 250
  const traffar: Passage[] = []
  for (const p of allaPassager()) {
    if (p.maxDjupM == null && p.segelfriHojdM == null && !p.broMedOkandHojd) continue
    const nara = p.varningspunkter
      ? p.varningspunkter.some(([mLat, mLng]) => meterTillVag(mLat, mLng, path) < VARNING_INNE_M)
      : p.mittlinje.some(([mLat, mLng]) =>
        path.some(([lat, lng]) => meter(lat, lng, mLat, mLng) < TROSKEL_M))
    if (nara) traffar.push(p)
  }
  return [...traffar, ...broarSomPassager(path, traffar)]
}

/**
 * Broarna rutten går under, i samma form som passagerna (2026-12-29).
 *
 * Förut kom en bro bara med om den låg över en passage i filen. Rutter under
 * Västerbron, Lidingöbron eller Farstabron fick ingen rad alls. Nu korsas
 * ruttens linje med kartans broar (se src/lib/broar.ts):
 *
 *  - En bro vars uppgifter redan står i en passage (Stäketbron, Tappströmsbron)
 *    ger den passagens rad, också när passagen inte träffades av reglerna ovan.
 *  - En bro med läst höjd ger höjden.
 *  - En bro utan läst höjd ger beskedet att höjden inte är känd. Ingen bro i
 *    registret är sådan i dag, och broar.test.ts håller det så.
 *  - En bro i kartan som saknas i registret ger också det beskedet, med läget
 *    i stället för namnet.
 *  - En luftledning över vattnet ger en rad som en fast bro, med ledningens
 *    höjd, eller beskedet att höjden inte är känd (2026-12-31).
 *
 * redan: passagerna som reglerna i passagerLangsRutt redan har hittat, så att
 * ingen passage kommer två gånger. Exporterad för testerna.
 */
export function broarSomPassager(path: Array<[number, number]>, redan: Passage[]): Passage[] {
  const ut: Passage[] = []
  for (const t of broarLangsRutt(path)) {
    const bro = t.bro
    if (!bro) {
      const namn = `Bro som saknas i vårt register (${komma(t.lat)}° N, ${komma(t.lng)}° O)`
      ut.push({ namn, kalla: 'Kartans brodel, se src/lib/broar.ts.', maxDjupM: null, segelfriHojdM: null, broMedOkandHojd: namn, arBro: true, mittlinje: [] })
      continue
    }
    const passage = bro.passage ? allaPassager().find(p => p.namn === bro.passage) : undefined
    if (passage) {
      if (!redan.includes(passage) && !ut.includes(passage)) ut.push(passage)
      continue
    }
    ut.push({
      namn: bro.namn, kalla: bro.kalla, maxDjupM: null,
      segelfriHojdM: bro.segelfriHojdM,
      ...(bro.hojdOkand ? { broMedOkandHojd: bro.namn } : {}),
      ...(bro.oppningsbarBro ? { oppningsbarBro: bro.oppningsbarBro } : {}),
      ...(bro.anmarkning ? { anmarkning: bro.anmarkning } : {}),
      arBro: true,
      ...(bro.ledning ? { arLedning: true } : {}),
      mittlinje: [],
    })
  }
  return ut
}

/** Tre decimaler med kommatecken, cirka 100 m: nog för att hitta bron i sjökortet. */
const komma = (x: number): string => x.toFixed(3).replace('.', ',')

/**
 * Tröskel för varningspunkter. De ligger mitt i passagen, så en rutt som går
 * igenom passerar inom några tiotal meter. 100 m ger marginal för att rastret
 * och färjeleden inte ligger exakt i kanalens mitt.
 */
const VARNING_INNE_M = 100

/** Kortaste avstånd i meter från en punkt till någon av vägens sträckor. */
function meterTillVag(lat: number, lng: number, path: Array<[number, number]>): number {
  const kx = 111_320 * Math.cos(lat * Math.PI / 180), ky = 111_320
  let bast = Infinity
  for (let i = 0; i + 1 < path.length; i++) {
    const ax = (path[i]![1] - lng) * kx, ay = (path[i]![0] - lat) * ky
    const bx = (path[i + 1]![1] - lng) * kx, by = (path[i + 1]![0] - lat) * ky
    const dx = bx - ax, dy = by - ay
    const len2 = dx * dx + dy * dy
    const t = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0
    bast = Math.min(bast, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return bast
}

/**
 * Den slimmade form som skickas till klienten.
 *
 * Hela Passage innehåller mittlinjen — 27 koordinatpar bara för Skurusundet —
 * plus källhänvisningen. Inget av det behöver webbläsaren, och /api/route/
 * calculate anropas vid varje ruttvisning. Skicka bara det gränssnittet ska
 * visa.
 */
export type PassageForKlient = {
  namn: string
  maxDjupM: number | null
  skyltad: boolean
  segelfriHojdM: number | null
  oppningsbarBro: OppningsbarBro | null
  /** Namnet på en bro vars segelfria höjd inte är känd, annars null. */
  broMedOkandHojd: string | null
  /** En bro eller luftledning rutten går under, inte en trång passage. Styr radens rubrik (src/lib/passageText.ts). */
  bro: boolean
  /** Raden gäller en luftledning över vattnet, inte en bro. */
  ledning: boolean
  /** En mening till på raden, annars null. */
  anmarkning: string | null
  /** Brons namn när raden är en passage som bär en bros uppgifter, annars null. Används i beskedet om båtens höjd. */
  broNamn: string | null
}

/** Bron som en passage bär uppgifterna för (broregistrets fält passage). */
const broIPassage = (namn: string): string | null => allaBroar().find(b => b.passage === namn)?.namn ?? null

export function tillKlient(p: Passage): PassageForKlient {
  return {
    namn: p.namn,
    maxDjupM: p.maxDjupM,
    skyltad: p.skyltad ?? false,
    segelfriHojdM: p.segelfriHojdM,
    oppningsbarBro: p.oppningsbarBro ?? null,
    broMedOkandHojd: p.broMedOkandHojd ?? null,
    bro: p.arBro ?? false,
    ledning: p.arLedning ?? false,
    anmarkning: p.anmarkning ?? null,
    broNamn: broIPassage(p.namn),
  }
}

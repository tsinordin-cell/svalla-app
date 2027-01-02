'use client'

/**
 * Thorkel ombord (förslag 2026-12-29, Max idé). En guide för skärgårdsbåten
 * mellan Strömkajen och Vaxholm, till Sandhamn och till Vrångö: kartan först, som på ruttsidan, och Thorkel
 * i panelen. Han berättar när båten passerar en plats och är tyst emellan.
 *
 * Två sätt att åka: en provtur som kör båten själv, snabbare än i verkligheten,
 * och telefonens position för den som sitter på båten.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import { trackEvent } from '@/lib/analytics'
import { GRINDA, GRINDA_FRAN, GRINDA_PLATS, GRINDA_TILL, SPRAK, type Klipp, type Riktning, type Sprak, type Tur } from './data'
import { LINJER, linjeMed, LJUD, VARIANTER } from './linjer'
import { ljudnyckel, type Linje, type LinjeId } from './linjetyp'
import Kod from './Kod'
import { Facit } from './Fragan'
import { FragaKort, FragaPaKartan, Resultat, SPORT_CSS, Stallning, useKvar, useSpel } from './Fragesport'
import { GATA, klar as besvarad, kortFor, type Kort } from './sport'
import { FRAGA_FORE, FRAGOR } from './fragor'
import Klockval from './Klockval'
import Resekort from './Resekort'
import Samling from './Samling'
import Skargardspass, { PASS_CSS } from './Skargardspass'
import Betyg from './Betyg'
import Landat from './Landat'
import Ficklank, { fickvag } from './Ficklank'
import { hamtaIForvag } from './ficka/lager'
import { nyckelFor, planForVal, type Val as FickVal } from './ficka/val'
import { avbrutenResa, fickaPagar, glomResa, nyligenHort, sparaHort, sparaResa, baraPa, sattBara, sattPlats, type Resa } from './minne'
import { ljusUte } from './ljus'
import Stamplar, { SerDen, useStamplar } from './Stamplar'
import { BARA_OMBORD, fotoUrl, gissaTur, hoppaOver, kannetecken, kvarAtSidan, LANGT_BORT_KM, borjan, dagsFor, efterKlockan, felHall, klippHar, klivitAv, kmVid, meningar, meningVid, minutVid, motLinjen, omTid, ord, pilen, rimligt, SAKER_SEK, sidaFor, skrift, storText, framat, svaret, turMin, vartTitta, vykortUrl } from './linje'
import { byggTakt } from './takt'
import { dagsAttPrata, FORE_O, KLOCKSNACK, LANG_TYST, medSnack, baraOarna, planFor, flyttaIhop, grundForst, IHOP_VARV, mitten, sagIgenOm, snackFor, tystFore, valjSnack } from './fardplan'
import Nedrakning from './Nedrakning'
import Stillbild from './Stillbild'
import { bakat, forbered, forslag, klang, KLOCKA_LANG_MS, KLOCKA_MS, klockanPa, laget, las, tyst, vack } from './rost'
import { OB_CSS } from './stil'
import { IgenIkon, Laddar, LjudIkon, NastaIkon, PausIkon, PlayIkon } from './ikoner'
import Flikar from './Flikar'
import type { Nal, Vy } from './scen'
import type { Bat } from './typer'

const OmbordKarta = dynamic(() => import('./OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

/** Provturen: så här snabbt åker båten till historien man har valt, i millisekunder. */
const GLID_MS = 1300
const RESAN = {
  sv: { mitt: 'Du var mitt i en resa.', fortsatt: 'Fortsätt resan', hort: 'Du hörde historierna på vägen ut', igen: 'Hör dem igen', lugnt: 'Bara kartan', morkt: 'Det är mörkt ute nu. Titta på kartan, så ser du var öarna ligger.' },
  en: { mitt: 'You were in the middle of a trip.', fortsatt: 'Continue the trip', hort: 'You heard the stories on the way out', igen: 'Hear them again', lugnt: 'Just the map', morkt: 'It is dark outside now. Look at the map to see where the islands are.' },
  de: { mitt: 'Du warst mitten in einer Fahrt.', fortsatt: 'Fahrt fortsetzen', hort: 'Du hast die Geschichten schon auf dem Hinweg gehört', igen: 'Noch einmal hören', lugnt: 'Nur die Karte', morkt: 'Es ist jetzt dunkel draußen. Auf der Karte siehst du, wo die Inseln liegen.' },
} as const
/** Startsidan: vad det är på en rad, och de två sätten att lyssna. Resten ligger under Fler sätt. */
const START = {
  sv: {
    rubrik: 'Hör historierna om öarna du åker förbi', under: 'Thorkel berättar medan båten går',
    sport: 'Lyssna noga! Thorkel ställer frågor på vägen, och du samlar poäng.', tavla: 'Är ni flera? Tävla mot varandra',
    starta: 'Starta', last2: 'Fungerar även när telefonen är låst.', karta: 'Stor karta', kartaText: 'Vill du bara titta på kartan?',
    plats: 'Telefonen frågar var du är, så att Thorkel vet vilken ö ni passerar.', smak: 'Hör hur han låter', stopp: 'Stoppa', las: 'Läs utan ljud', fler: 'Fler sätt att lyssna',
    last: 'Skärmen var släckt, och då hör du inte Thorkel. Vill du låsa telefonen? Byt här.', behall: 'Nej, jag har skärmen tänd', mangd: 'Hur mycket ska han berätta?', allt: 'Allt', oar: 'Bara öarna', annan: 'Åker du en annan båt?', onska: 'Önska den',
    kallor: 'Historierna bygger på källor, bland annat',
  },
  en: {
    rubrik: 'Hear the stories of the islands you pass', under: 'Thorkel tells them while the boat is moving',
    sport: 'Listen carefully! Thorkel asks questions on the way, and you collect points.', tavla: 'More than one? Compete',
    starta: 'Start', last2: 'Works with your phone locked too.', karta: 'Big map', kartaText: 'Just want to watch the map?',
    plats: 'Your phone asks where you are, so that Thorkel knows which island you are passing.', smak: 'Hear his voice', stopp: 'Stop', las: 'Read without sound', fler: 'More ways to listen',
    last: 'The screen was off, and then you do not hear Thorkel. Do you want to lock your phone? Switch here.', behall: 'No, I keep the screen on', mangd: 'How much should he tell?', allt: 'Everything', oar: 'Just the islands', annan: 'Are you on another boat?', onska: 'Ask for it',
    kallor: 'The stories are based on sources, among them',
  },
  de: {
    rubrik: 'Hör die Geschichten der Inseln am Weg', under: 'Thorkel erzählt, während das Boot fährt',
    sport: 'Hör gut zu! Thorkel stellt unterwegs Fragen, und du sammelst Punkte.', tavla: 'Seid ihr mehrere? Spielt gegeneinander',
    starta: 'Start', last2: 'Funktioniert auch mit gesperrtem Telefon.', karta: 'Große Karte', kartaText: 'Nur auf die Karte schauen?',
    plats: 'Dein Telefon fragt, wo du bist, damit Thorkel weiß, an welcher Insel ihr vorbeifahrt.', smak: 'Hör seine Stimme', stopp: 'Stopp', las: 'Ohne Ton lesen', fler: 'Mehr Möglichkeiten',
    last: 'Der Bildschirm war aus, dann hörst du Thorkel nicht. Willst du das Telefon sperren? Wechsle hier.', behall: 'Nein, der Bildschirm bleibt an', mangd: 'Wie viel soll er erzählen?', allt: 'Alles', oar: 'Nur die Inseln', annan: 'Fährst du mit einem anderen Boot?', onska: 'Wünsch es dir',
    kallor: 'Die Geschichten beruhen auf Quellen, darunter',
  },
} as const
/** Några av källorna, med sina egna namn. Hela listan med citat finns i underlaget till manusen. */
const KALLOR: Partial<Record<LinjeId, string>> = {
  vaxholm: 'Sjöhistoriska museet, Statens fastighetsverk, Stockholmskällan, Lidingö stad',
  sandhamn: '1719.se, Sveriges Digitala Lotsmuseum, Värmdö kommun',
  vrango: 'Sveriges Digitala Lotsmuseum',
}
/** Var skärmen borta så här länge mitt i en resa hann man missa något, i millisekunder. */
const BORTA_MS = 30_000
/** När han märker att något inte stämmer med resan. */
const VILA = {
  sv: { fraga: 'Har du klivit av?', ja: 'Ja, avsluta', nej: 'Nej, fortsätt', bytt: 'Vi åker visst mot' },
  en: { fraga: 'Have you left the boat?', ja: 'Yes, end the trip', nej: 'No, continue', bytt: 'We seem to be going to' },
  de: { fraga: 'Bist du ausgestiegen?', ja: 'Ja, beenden', nej: 'Nein, weiter', bytt: 'Wir fahren wohl nach' },
} as const
/** En historia som börjat för så här många minuter sedan är missad när positionen styr. */
const MISSAD_EFTER = 2.5
/** Så länge utan ny position innan tidtabellen tar över. */
const POSITION_GAMMAL_MS = 20_000

const T = {
  sv: {
    linjebat: 'Åker du med linjebåten?', hemma: 'Provlyssna hemma', sallskap: 'Har ni inget nät?', egenFraga: 'Har du egen båt?', arDu: 'Är du på båten nu?', ja: 'Ja, ombord', nej: 'Nej, hemma', ombord: 'Jag är på båten nu', riktning: 'Vart ska du?', bat: 'Hur lång är turen?', sprak: 'Språk',
    valjTur: 'Vilken tur?', fran: 'från', till: 'till', ratt: (a: string, b: string) => `Gäller båten från ${a} till ${b}. Går din båt från en annan brygga kommer historierna vid fel öar.`, provtur: 'Provtur', annan: (a: string, b: string) => `Du är inte vid båten mellan ${a} och ${b}. Åker du en annan väg passar inte historierna, men du kan provlyssna.`, andra: 'Ändra', fragaTur: 'Jag ser inte vilken båt du är på. Välj tur och håll, och tryck igen.', fragaHall: 'Vart är du på väg?', baraSvenska: 'Den här turen finns bara på svenska än så länge.', langs: 'Längs vägen', tystRubrik: 'Tyst en stund', harnast: 'Härnäst', kvar: 'min kvar', nasta: 'Nästa brygga', framme: 'Framme',
    paus: 'Pausa', spela: 'Fortsätt', hoppa: 'Nästa historia', igenSag: 'Säg det igen', ljudAv: 'Stäng av ljudet', ljudPa: 'Sätt på ljudet', avsluta: 'Avsluta', stang: 'Stäng',
    folj: 'Följ båten', hela: 'Visa hela turen', nu: 'Berättar nu', hort: 'Hörd', lyssna: 'Lyssna', omMin: 'min in på turen',
    klarRubrik: 'Tack för sällskapet!', klarText: 'Resan är slut, men skärgården fortsätter', hemat: 'Ska du hem igen? Kolla sista båten i tid.', tiderna: 'Tidtabeller hos', igen: 'Åk en gång till',
    vantar: 'Letar efter båten', nekad: 'Telefonen delar inte sin position. Det gör inget, Thorkel kan följa tidtabellen.',
    vem: 'Vem lyssnar?', vuxna: 'Vuxna', barnen: 'Barn', ihop: 'Lyssna ihop', egen: 'Egen båt',
    ihopText: 'Låt de andra skanna koden. Då spelar era telefoner samtidigt.', dela: 'Dela länken', delad: 'Länken är kopierad',
    bjuden: 'Du är bjuden att lyssna ihop', hang: 'Häng med', ihopKod: 'Kod för att lyssna ihop', tystStund: 'Thorkel är tyst en stund. Klockan ringer när det är dags.', ihopSnart: 'Thorkel börjar om en liten stund. Låt de andra skanna koden så länge.', svaret: 'Gåtans svar', horSvaret: 'Hör svaret',
    borta: 'Du är inte på linjen än. Tryck när båten lägger ut, så följer Thorkel tidtabellen.',
    ladeUt: 'Båten lade ut nu', missade: 'Du missade', lyssnaNu: 'Lyssna nu', sparat: 'Klart, du behöver inget nät',
    horlurar: 'Ta fram hörlurarna. Har du inga, håll telefonen mot örat.', tyckte: 'Berätta vad du tyckte', karta: 'Karta över båtturen',
    visaKarta: 'Visa hela kartan', visaPanel: 'Visa Thorkel', tillbaka: 'Till startsidan', upptack: 'Nu när du är framme', foton: 'Foton: ',
    fin: 'Förslag från Svalla, inte ett samarbete med något båtbolag. Thorkels röst är gjord med AI. Provturen går snabbare än båten. Din position stannar i telefonen.',
    finNy: 'Förslag från Svalla, inte ett samarbete med något båtbolag. Thorkels röst är gjord med AI. Båtens väg är ritad efter kartan och inte provåkt än. Provturen går snabbare än båten. Din position stannar i telefonen.',
  },
  en: {
    linjebat: 'Are you taking the ferry?', hemma: 'Try it at home', sallskap: 'No network?', egenFraga: 'Do you have your own boat?', arDu: 'Are you on the boat now?', ja: 'Yes, on board', nej: 'No, at home', ombord: 'I am on the boat now', riktning: 'Where are you going?', bat: 'How long is the trip?', sprak: 'Language',
    valjTur: 'Which trip?', fran: 'from', till: 'to', ratt: (a: string, b: string) => `For the boat from ${a} to ${b}. If your boat leaves from another jetty, the stories come at the wrong islands.`, provtur: 'Trial trip', annan: (a: string, b: string) => `You are not near the boat between ${a} and ${b}. On another route the stories do not fit, but you can try them.`, andra: 'Change', fragaTur: 'I cannot see which boat you are on. Choose trip and direction, and tap again.', fragaHall: 'Where are you heading?', baraSvenska: 'This trip is only in Swedish so far.', langs: 'Along the way', tystRubrik: 'Quiet for a while', harnast: 'Next', kvar: 'min left', nasta: 'Next stop', framme: 'Arrived',
    paus: 'Pause', spela: 'Resume', hoppa: 'Next story', igenSag: 'Say that again', ljudAv: 'Turn sound off', ljudPa: 'Turn sound on', avsluta: 'End', stang: 'Close',
    folj: 'Follow the boat', hela: 'Show the whole trip', nu: 'Playing now', hort: 'Heard', lyssna: 'Listen', omMin: 'min into the trip',
    klarRubrik: 'Thanks for coming along!', klarText: 'The trip is over, but the archipelago goes on', hemat: 'Going back? Check the last boat in good time.', tiderna: 'Timetables at', igen: 'Take the trip again',
    vantar: 'Looking for the boat', nekad: 'Your phone is not sharing its position. No problem, Thorkel can follow the timetable.',
    vem: 'Who is listening?', vuxna: 'Adults', barnen: 'Children', ihop: 'Listen together', egen: 'Your own boat',
    ihopText: 'Let the others scan the code. Then your phones play at the same time.', dela: 'Share the link', delad: 'Link copied',
    bjuden: 'You are invited to listen together', hang: 'Join in', ihopKod: 'Code for listening together', tystStund: 'Thorkel is quiet for a while. The bell rings when it is time.', ihopSnart: 'Thorkel starts in a moment. Let the others scan the code in the meantime.', svaret: 'The answer to the riddle', horSvaret: 'Hear the answer',
    borta: 'You are not on the route yet. Tap when the boat leaves, and Thorkel will follow the timetable.',
    ladeUt: 'The boat just left', missade: 'You missed', lyssnaNu: 'Listen now', sparat: 'All set, you need no connection',
    horlurar: 'Get your headphones out. If you have none, hold the phone to your ear.', tyckte: 'Tell us what you thought', karta: 'Map of the boat trip',
    visaKarta: 'Show the whole map', visaPanel: 'Show Thorkel', tillbaka: 'To the start page', upptack: 'Now that you are here', foton: 'Photos: ',
    fin: 'A proposal from Svalla, not a partnership with any boat company. The voice of Thorkel is made with AI. The demo trip runs faster than the boat. Your position stays on your phone.',
    finNy: 'A proposal from Svalla, not a partnership with any boat company. The voice of Thorkel is made with AI. The route is drawn from the map and has not been tested on board yet. The demo trip runs faster than the boat. Your position stays on your phone.',
  },
  de: {
    linjebat: 'Fährst du mit der Fähre?', hemma: 'Zu Hause testen', sallskap: 'Kein Netz?', egenFraga: 'Hast du ein eigenes Boot?', arDu: 'Bist du gerade auf dem Boot?', ja: 'Ja, an Bord', nej: 'Nein, zu Hause', ombord: 'Ich bin jetzt auf dem Boot', riktning: 'Wohin fährst du?', bat: 'Wie lang ist die Fahrt?', sprak: 'Sprache',
    valjTur: 'Welche Fahrt?', fran: 'ab', till: 'nach', ratt: (a: string, b: string) => `Gilt für das Schiff von ${a} nach ${b}. Legt dein Schiff woanders ab, kommen die Geschichten bei den falschen Inseln.`, provtur: 'Probefahrt', annan: (a: string, b: string) => `Du bist nicht beim Schiff zwischen ${a} und ${b}. Auf einer anderen Strecke passen die Geschichten nicht, aber du kannst sie testen.`, andra: 'Ändern', fragaTur: 'Ich sehe nicht, auf welchem Boot du bist. Wähle Fahrt und Richtung und tippe noch einmal.', fragaHall: 'Wohin fährst du gerade?', baraSvenska: 'Diese Fahrt gibt es bisher nur auf Schwedisch.', langs: 'Unterwegs', tystRubrik: 'Kurz still', harnast: 'Als Nächstes', kvar: 'Min übrig', nasta: 'Nächster Anleger', framme: 'Angekommen',
    paus: 'Pause', spela: 'Weiter', hoppa: 'Nächste Geschichte', igenSag: 'Noch einmal', ljudAv: 'Ton aus', ljudPa: 'Ton an', avsluta: 'Beenden', stang: 'Schließen',
    folj: 'Dem Boot folgen', hela: 'Ganze Fahrt zeigen', nu: 'Erzählt gerade', hort: 'Gehört', lyssna: 'Anhören', omMin: 'Min nach Abfahrt',
    klarRubrik: 'Danke für die Gesellschaft!', klarText: 'Die Fahrt ist vorbei, aber die Schären gehen weiter', hemat: 'Fährst du zurück? Schau rechtzeitig nach dem letzten Boot.', tiderna: 'Fahrpläne bei', igen: 'Noch einmal fahren',
    vantar: 'Sucht das Boot', nekad: 'Dein Telefon teilt seinen Standort nicht. Das macht nichts, Thorkel kann dem Fahrplan folgen.',
    vem: 'Wer hört zu?', vuxna: 'Erwachsene', barnen: 'Kinder', ihop: 'Zusammen hören', egen: 'Eigenes Boot',
    ihopText: 'Lass die anderen den Code scannen. Dann spielen eure Telefone gleichzeitig.', dela: 'Link teilen', delad: 'Link kopiert',
    bjuden: 'Du bist eingeladen, zusammen zu hören', hang: 'Mitmachen', ihopKod: 'Code zum gemeinsamen Hören', tystStund: 'Thorkel ist eine Weile still. Die Glocke läutet, wenn es so weit ist.', ihopSnart: 'Thorkel fängt gleich an. Lass die anderen so lange den Code scannen.', svaret: 'Die Lösung des Rätsels', horSvaret: 'Lösung anhören',
    borta: 'Du bist noch nicht auf der Strecke. Tippe, wenn das Boot ablegt, dann folgt Thorkel dem Fahrplan.',
    ladeUt: 'Das Boot hat gerade abgelegt', missade: 'Du hast verpasst:', lyssnaNu: 'Jetzt anhören', sparat: 'Fertig, du brauchst kein Netz',
    horlurar: 'Hol die Kopfhörer raus. Hast du keine, halt das Telefon ans Ohr.', tyckte: 'Sag uns, wie es war', karta: 'Karte der Bootsfahrt',
    visaKarta: 'Ganze Karte zeigen', visaPanel: 'Thorkel zeigen', tillbaka: 'Zur Startseite', upptack: 'Jetzt, wo du da bist', foton: 'Fotos: ',
    fin: 'Ein Vorschlag von Svalla, keine Zusammenarbeit mit einer Reederei. Thorkels Stimme ist mit KI gemacht. Die Probefahrt läuft schneller als das Boot. Dein Standort bleibt in deinem Telefon.',
    finNy: 'Ein Vorschlag von Svalla, keine Zusammenarbeit mit einer Reederei. Thorkels Stimme ist mit KI gemacht. Die Strecke ist nach der Karte gezeichnet und noch nicht an Bord getestet. Die Probefahrt läuft schneller als das Boot. Dein Standort bleibt in deinem Telefon.',
  },
} as const

const GRINDA_FOTO = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Grinda_V%C3%A4rdshuset.jpg/1280px-Grinda_V%C3%A4rdshuset.jpg'

type Fas = 'start' | 'resa' | 'klar'
/** Så många sekunder före en plats börjar kartan vridas. Den kortaste tystnaden på provturen är tre. */
const VRID_FORE = 4
type Satt = 'prov' | 'gps' | 'ihop'
/** Betänketiden på provturen, och hur länge facit syns innan han fortsätter. I millisekunder. */
const SVARSTID = 20_000, FACIT_PROV = 2500
type Lyssna = { klocka?: boolean; fran?: number; takt?: () => number; vanta?: number; km?: number }
/** Står i länken i stället för en starttid tills alla är samlade. */
const SAMLAS = 'samlas'

export default function OmbordVy() {
  const router = useRouter()
  /** Hela resan i ett enda ljud är förvalet: det fungerar med tänd och släckt skärm. `karta` är det gamla läget, bara på skärmen. */
  const vill = useRef<'ficka' | 'karta'>('ficka')
  /** När båten lade ut, om positionen visar att man redan är på väg. */
  const gatt = useRef<number | undefined>(undefined)
  /** Var på linjen man var när man tryckte. Hållet kan komma efteråt, när man har svarat på frågan. */
  const sedd = useRef<{ km: number; linje: Linje } | null>(null)
  /** Vid kajen vet ingen om båten har lagt ut. Längre fram vet vi det, och ungefär när. */
  const raknaGatt = (r: Riktning) => {
    const x = sedd.current
    gatt.current = x && (r === 'ut' ? x.km : x.linje.langdKm - x.km) > 0.6 ? minutVid(x.km, x.linje.turer.find(y => y === tur) ?? x.linje.turer[0], r, x.linje) : undefined
  }
  const [linjeId, setLinjeId] = useState<LinjeId>('vaxholm')
  const [valtSprak, setSprak] = useState<Sprak>('sv')
  const [riktning, setRiktning] = useState<Riktning>('ut')
  const [valdTur, setTur] = useState<Tur>('55')
  const [fas, setFas] = useState<Fas>('start')
  const [satt, setSatt] = useState<Satt>('prov')
  const [kor, setKor] = useState(false)
  const [ljud, setLjud] = useState(true)
  const [akt, setAkt] = useState<string | null>(null)
  /** Kartan ligger kvar vriden tills historien är slut, annars svänger den två gånger. */
  const [vriden, setVriden] = useState<string | null>(null)
  const [mening, setMening] = useState(0)
  const [horda, setHorda] = useState<string[]>([])
  const [minut, setMinut] = useState(0)
  const [gps, setGps] = useState<'vantar' | 'nekad' | 'borta' | 'ok' | 'tabell'>('vantar')
  const [sparat, setSparat] = useState(false)
  /** Småfotona väntar tills kartan syns. På ett långsamt nät stod de annars i vägen för startknappen. */
  const [bilder, setBilder] = useState(false)
  /** Linjen är vald ur adressen. Först då är det rätt bild av kartan som hämtas. */
  const [still, setStill] = useState(false)
  const [folj, setFolj] = useState(0)
  /** Turen och hållet är valda för hand eller genom en kod vid bryggan. Då gissar vi inte. */
  const [sjalv, setSjalv] = useState(false)
  const [andra, setAndra] = useState(false)
  const [letar, setLetar] = useState(false)
  /** Det positionen inte räckte till för att svara på. */
  const [fraga, setFraga] = useState<'hall' | 'mal' | 'bat' | 'annan' | null>(null)
  /** Startar så fort den gissade turen har ritats. */
  const [startaNu, setStartaNu] = useState<Satt | null>(null)
  /** Är telefonen nära någon av linjerna? null: det vet vi inte förrän någon har tryckt. */
  const [nara, setNara] = useState<boolean | null>(null)
  /** Thorkelansiktet man har tryckt på, utan att åka. */
  const [o, setO] = useState<{ id: string; mening: number; pratar: boolean } | null>(null)
  const [valtBarn, setBarn] = useState(false)
  /** Lyssna ihop: när den som bjöd in tryckte på start, i millisekunder. */
  const [inbjudan, setInbjudan] = useState<number | null>(null)
  /** Innan man lyssnar ihop: värden visar koden, gästerna väntar på att räknas in. */
  const [samling, setSamling] = useState<'vard' | 'gast' | null>(null)
  /** Han undrar om man har klivit av. */
  const [vilar, setVilar] = useState(false)
  /** Man är kvar ombord. Då börjar väntan om. */
  const nollaVila = useRef(false)
  /** Han märkte att båten åker åt andra hållet. */
  const [bytt, setBytt] = useState(false)
  /** Resan man var mitt i när sidan laddades om. */
  const [avbruten, setAvbruten] = useState<Resa | null>(null)
  const fortsatt = useRef<Resa | null>(null)
  /** En resa pågår på sidan som går att låsa. */
  const [fickan, setFickan] = useState(false)
  /** Hem utan historier: man har redan hört dem på vägen ut. */
  const [lugnt, setLugnt] = useState(false)
  /** Det är mörkt ute. Då syns inte det han pekar på. */
  const [morkt, setMorkt] = useState(false)
  /** Bara öarna och gåtan, inget småprat emellan. */
  const [bara, setBara] = useState(false)
  useEffect(() => setBara(baraPa()), [])
  /** Smakprovet på startsidan spelar. */
  const [smakar, setSmakar] = useState(false)
  /** Skärmen var släckt mitt i resan. Då är det bättre att ha telefonen i fickan. */
  const [varLast, setVarLast] = useState(false)
  /** Så länge väntar provturen på svaret, räknat som performance.now(). */
  const svarstid = useRef(0)
  /** Frågorna som provturen har väntat på. Gåtan kommer i flera pauser, men en väntan räcker. */
  const vantat = useRef(new Set<string>())
  /** Historien som nyss tog slut. */
  const [senaste, setSenaste] = useState<string | null>(null)
  const [lank, setLank] = useState('')
  const [delad, setDelad] = useState(false)
  const [senasteId, setSenasteId] = useState<string | null>(null)
  const { har: stamplar, ge: geStampel, vand: vandStampel } = useStamplar()
  const L = linjeMed(linjeId)
  /** Båten man åker med. Resan 1719 är en annan berättelse på samma båt. */
  const bas = L.variantAv ? linjeMed(L.variantAv) : L, variant = VARIANTER.find(v => v.variantAv === bas.id)
  /** Positionen säger vilken båt det är, men väljer inte om berättelsen. */
  const taLinje = (id: LinjeId) => setLinjeId(nu => (linjeMed(nu).variantAv === id ? nu : id))
  // Språket och barnspåret följer med när man byter tur, men gäller bara där de finns inspelade.
  const sprak: Sprak = L.sprak.includes(valtSprak) ? valtSprak : 'sv'
  const barn = valtBarn && L.barn.includes(sprak)
  /** Barnspåret har egna inspelningar av turens historier. Mellansnacket är gemensamt. */
  const klippId = useCallback((id: string) => (barn && !id.startsWith('snack-') ? `barn-${id}` : id), [barn])
  const tur = L.turer.includes(valdTur) ? valdTur : L.turer[0]
  const slutMin = turMin(tur, riktning, L)
  const hitta = useCallback((id: string) => [...L.klipp, ...L.mer ?? [], ...L.snack ?? []].find(k => k.id === id), [L])
  const platser = useMemo(() => L.klipp.filter(k => k.lat !== undefined), [L])
  const { spel, svar: svaraFraga, namnge, omigen: nyttLag } = useSpel(`${L.id}-${riktning}${barn ? '-barn' : ''}`)
  /** Vad man tror att svaret på gåtan är, som nummer i listan. Är man flera gäller den första. */
  const gissning = spel.svar[GATA]?.[0] ?? null, flera = spel.namn.length > 1
  /** Det man hörde på vägen ut de senaste dagarna. */
  const hort = useMemo(() => (fas === 'start' && riktning === 'hem' ? nyligenHort(bas.id) : []), [fas, riktning, bas.id])
  const svar = useMemo(() => svaret(L, sprak, riktning, barn), [L, sprak, riktning, barn])
  const t = T[sprak]
  /** Ansiktena på startsidans karta. Grinda är bara inspelad på svenska. */
  const ansikten = fas === 'start' && L.ansikten
    ? [...platser.filter(k => L.ansikten!.includes(k.id)).map(k => ({ id: k.id, namn: ord(k.namn, sprak), lat: k.lat!, lng: k.lng! })), ...(sprak === 'sv' ? [{ id: 'grinda', namn: 'Grinda', ...GRINDA_PLATS }] : [])]
    : null
  const oplats = o ? ansikten?.find(a => a.id === o.id) : undefined

  const bat = useRef<Bat>({ km: 0, riktning: 'ut' })
  /** Det som ändras under resan och läses varje bildruta. */
  const m = useRef({ tid: 0, sek: 0, akt: null as string | null, horda: new Set<string>(), kor: false, ljud: true, ringt: '', ringtVid: 0, tystnade: 0 })
  /** Båten är på väg till en historia som någon har valt. */
  const glid = useRef<{ fran: number; vid: number; km: number } | null>(null)
  /** När resan började, i millisekunder. */
  const avgick = useRef(0)
  /** När man kom med på turen, i minuter. null tills positionen är känd. */
  const franMin = useRef<number | null>(null)
  /** Senast kända läge i minuter på turen. Härifrån räknar tidtabellen när positionen saknas. */
  const ankare = useRef<{ tid: number; vid: number } | null>(null)
  /** Någon har valt själv, eller startat. En sen gissning får inte ändra under fingret. */
  const rort = useRef(false)
  const knappRef = useRef<HTMLButtonElement>(null)
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)
  // Panelen är olika hög före, under och efter resan. Mäts den inte om hamnar frågan och kartans källor för högt.
  useEffect(() => { sattArk('start') }, [fas, sattArk])
  const [ringer, setRinger] = useState(true)
  useEffect(() => setRinger(klockanPa()), [])

  const startNamn = riktning === 'ut' ? L.start : L.mal
  const malNamn = riktning === 'ut' ? L.mal : L.start
  /** Allt han berättar på turen, i ordning. Mellansnacket är inte med: på provturen finns ingen tystnad att fylla. */
  const helaPlanen = planFor(L, riktning, tur, sprak, barn)
  // Lyssnar man ihop måste alla telefoner ha samma program.
  const plan = bara && !barn && satt !== 'ihop' ? baraOarna(helaPlanen, L) : helaPlanen
  /** Berättelserna mellan öarna: de hör till en tid på turen och inte till en plats. */
  const mellan = useMemo(() => plan.map(p => hitta(p[0])!).filter(k => k.lat === undefined && k.id !== 'hej'), [plan, hitta])
  /** Det han hoppar över när ön inte ligger där han pekar. */
  const over = useCallback((k: Klipp, km: number) =>
    hoppaOver(k, meningar(k, sprak, riktning, barn), L.ljud[ljudnyckel(L, sprak, klippId(k.id), riktning)]?.tider, km, riktning, L), [L, sprak, riktning, barn, klippId])
  const takt = useMemo(() => byggTakt(L, tur, riktning, id =>
    L.ljud[ljudnyckel(L, sprak, klippId(id), riktning)]!.sek - over(hitta(id)!, kmVid(plan.find(p => p[0] === id)![1], tur, riktning, L)), plan), [L, tur, riktning, sprak, klippId, over, plan, hitta])

  // Vilken kod man skannade, och om någon har bjudit in till att lyssna ihop.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    // Visningsläget för scenen är en egen sida, så att det inte tynger den här.
    if (q.get('visa') === '1') { window.location.replace(`/ombord/visa${q.get('ljus') ? `?ljus=${q.get('ljus')}` : ''}`); return }
    const plats = q.get('q')
    if (plats && /^[a-z]{2,12}$/.test(plats)) trackEvent('ombord_kod', { plats })
    const l = linjeMed(q.get('l'))
    setLinjeId(l.id)
    setStill(true)
    if (q.get('l')) setSjalv(true)
    // Telefonens språk. Har den varken svenska, engelska eller tyska blir det engelska.
    const tele = (navigator.languages ?? [navigator.language]).map(x => x.slice(0, 2).toLowerCase())
    setSprak(tele.map(x => SPRAK.find(([s]) => s === x)?.[0]).find(Boolean) ?? 'en')
    // Det som står i länken går före: från fickan tillbaka hit, eller från den som bjöd in.
    if (q.get('h')) setRiktning(q.get('h') === 'hem' ? 'hem' : 'ut')
    const t = l.turer.find(x => x === q.get('t')), s = SPRAK.find(([x]) => x === q.get('s'))?.[0]
    if (t) setTur(t)
    if (s) setSprak(s)
    if (q.get('b') === '1') setBarn(true)
    const nar = parseInt(q.get('ihop') ?? '', 36)
    if (q.get('ihop') === SAMLAS) setSamling('gast')
    else if (Number.isFinite(nar) && Date.now() - nar <= 85 * 60_000 && nar - Date.now() <= 60 * 60_000) setInbjudan(nar)
  }, [])

  // Har telefonen redan sagt ja till positionen väljs turen direkt. Annars frågar den först vid trycket.
  // En dator utan position står hemma på bordet. Där börjar provturen direkt.
  useEffect(() => {
    const dator = window.matchMedia('(hover:hover) and (pointer:fine)').matches, valdILanken = new URLSearchParams(window.location.search).has('l')
    if (dator) setNara(false)
    if (!('geolocation' in navigator) || !navigator.permissions) return
    let borta = false
    navigator.permissions.query({ name: 'geolocation' }).then(r => {
      if (r.state !== 'granted' || borta) return
      navigator.geolocation.getCurrentPosition(p => {
        if (borta) return
        const g = gissaTur(p.coords)
        setNara(g !== null)
        if (!g || valdILanken) return
        setLinjeId(nu => (rort.current ? nu : g.linje.id))
        if (g.riktning) { const r2 = g.riktning; setRiktning(nu => (rort.current ? nu : r2)) }
      }, () => {}, { enableHighAccuracy: true, maximumAge: 30_000, timeout: 8000 })
    }).catch(() => {})
    return () => { borta = true }
  }, [])

  // Båten står vid rätt kaj innan turen har börjat.
  useEffect(() => {
    if (fas === 'start') bat.current = { km: riktning === 'ut' ? 0 : L.langdKm, riktning }
  }, [fas, riktning, L])

  const sattKor = useCallback((v: boolean) => { m.current.kor = v; m.current.tystnade = Date.now(); setKor(v) }, [])

  const beratta = useCallback((k: Klipp, hur: Lyssna = {}) => {
    m.current.akt = k.id
    m.current.horda.add(k.id)
    setHorda([...m.current.horda])
    setAkt(k.id)
    if (k.lat !== undefined) setSenasteId(k.id)
    setMening(-1)
    const bort = over(k, hur.km ?? bat.current.km), { takt: gemensam, ...resten } = hur
    las({
      nyckel: ljudnyckel(L, sprak, klippId(k.id), riktning),
      rader: meningar(k, sprak, riktning, barn), sprak, ljud: m.current.ljud, ...resten, fran: (hur.fran ?? 0) + bort,
      takt: gemensam && (() => gemensam() + bort), vidMening: setMening,
      klar: () => {
        m.current.akt = null; m.current.tystnade = Date.now(); setAkt(null)
        if (k.id !== 'hej' && k.id !== 'gata' && !k.id.startsWith('snack-')) setSenaste(k.id)
      },
      // Samma sak som ett tryck på Pausa: historien börjar om när man fortsätter.
      stoppad: () => { m.current.horda.delete(k.id); setHorda([...m.current.horda]); m.current.akt = null; setAkt(null); sattKor(false) },
    })
  }, [L, riktning, sprak, barn, klippId, over, sattKor])

  const tystna = useCallback(() => { tyst(); m.current.akt = null; setAkt(null) }, [])
  /** Har klockan redan ringt för den här historien ska den inte ringa igen. */
  const harRingt = useCallback((id: string) => m.current.ringt === id && Date.now() - m.current.ringtVid < 2 * KLOCKA_LANG_MS, [])
  const ringFor = useCallback((id: string) => { m.current.ringt = id; m.current.ringtVid = Date.now(); klang() }, [])
  const sluta = useCallback((till: Fas) => {
    tystna(); sattKor(false); setFas(till); glomResa()
    if (fas === 'resa') trackEvent('ombord_slut', { linje: L.id, satt, riktning, sprak, barn, framme: till === 'klar', horda: m.current.horda.size, ljud: m.current.ljud })
    // På vägen hem ska han inte dra samma historier en gång till utan att fråga.
    if (satt !== 'prov' && riktning === 'ut' && m.current.horda.size > 3) sparaHort(L.variantAv ?? L.id, [...m.current.horda])
  }, [sattKor, tystna, satt, riktning, L, fas, sprak, barn])

  /** Han pausar själv. Resan finns kvar, och den som bara låg still trycker på Fortsätt. */
  const vila = useCallback(() => {
    // Är det redan pausat finns inget att fråga om. Positionen kommer varje sekund.
    if (!m.current.kor) return
    trackEvent('ombord_vila', { linje: L.id }); tystna(); sattKor(false); setVilar(true)
  }, [L, tystna, sattKor])
  /** Samma resa åt andra hållet. Hälsningen är sagd, resten börjar om. */
  const bytHall = useCallback(() => {
    trackEvent('ombord_bytte_hall', { linje: L.id })
    m.current.horda = new Set(['hej']); setHorda(['hej']); ankare.current = null; franMin.current = null
    const andra: Riktning = riktning === 'ut' ? 'hem' : 'ut'
    setBytt(true); setRiktning(andra); setSparat(false)
    // Rösterna för det valda hållet är sparade, inte de här.
    void forbered(planFor(L, andra, tur, sprak, barn).map(p => ljudnyckel(L, sprak, klippId(p[0]), andra))).then(setSparat).catch(() => {})
  }, [L, riktning, tur, sprak, barn, klippId])

  const tillTid = useCallback((tid: number) => {
    m.current.tid = tid
    m.current.sek = 0
    glid.current = null
    bat.current = { km: kmVid(tid, tur, riktning, L), riktning }
    setMinut(tid)
  }, [L, riktning, tur])

  const tillToppen = () => {
    setFolj(n => n + 1)
    sattArk('start')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    if (arkRef.current) arkRef.current.scrollTop = 0
  }

  const ihopLank = (nar: string) => `${window.location.origin}/ombord?ihop=${nar}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}${L.id === 'vaxholm' ? '' : `&l=${L.id}`}`
  const samlas = () => {
    rort.current = true
    // Den som nyss läste utan ljud ska höra det som alla andra hör.
    tyst(); setSmakar(false); m.current.ljud = true; setLjud(true)
    trackEvent('ombord_samling', { linje: L.id, sprak })
    setLank(ihopLank(SAMLAS)); setDelad(false); setSamling('vard')
    // Rösterna hämtas medan man väntar på varandra, så att alla börjar lika snabbt.
    void forbered(plan.map(p => ljudnyckel(L, sprak, klippId(p[0]), riktning))).catch(() => {})
    tillToppen()
  }

  const borja = (s: Satt, fran = Date.now()) => {
    setSamling(null); setVriden(null); setVilar(false); setBytt(false); setSmakar(false); setVarLast(false); setSenaste(null)
    const forra = fortsatt.current
    if (!forra) nyttLag()
    // Valet gäller bara linjen man har hört. En fortsatt resa där allt räknas som sagt var redan tyst.
    const tyst_ = riktning === 'hem' && s === 'gps' && (forra ? plan.every(p => forra.horda.includes(p[0])) : lugnt && nyligenHort(bas.id).length > 3)
    setLugnt(tyst_)
    fortsatt.current = null; setAvbruten(null)
    // Fortsätter man, eller åker hem i lugn och ro, räknas det redan hörda som sagt.
    m.current.horda = new Set<string>(forra ? forra.horda : tyst_ ? [...plan.map(p => p[0]), KLOCKSNACK] : []); m.current.ringt = ''
    avgick.current = fran
    ankare.current = s === 'ihop' ? { tid: 0, vid: fran } : null
    tillTid(s === 'ihop' ? Math.min(slutMin, Math.max(0, (Date.now() - fran) / 60_000)) : 0)
    franMin.current = s === 'gps' ? null : m.current.tid
    setSenasteId(null)
    setDelad(false)
    setLank(s === 'ihop' ? ihopLank(fran.toString(36)) : '')
    vack(s === 'ihop' ? L.ljud[ljudnyckel(L, 'sv', 'hej', 'ut')]?.src : undefined)
    trackEvent('ombord_start', { satt: s, riktning, sprak, barn, linje: L.id, ljud: m.current.ljud, bara })
    setSparat(false)
    // Hälsningen spelas redan. Den sparas sist.
    const turens = plan.map(p => p[0]), linje = L
    const prat = snackFor(L, riktning, sprak, barn)
    forbered([...turens.slice(1), turens[0]!, ...(s === 'prov' ? [] : [KLOCKSNACK, ...prat.kvar, ...prat.smaprat])].map(id => ljudnyckel(linje, sprak, klippId(id), riktning))).then(alla => {
      setSparat(alla)
      // Sedan vykorten, så att även de finns utan täckning.
      if (alla) for (const k of linje.klipp) if (k.foto) new Image().src = vykortUrl(k.foto.url)
    }).catch(() => {})
    rort.current = true; setFraga(null)
    setHorda([...m.current.horda]); setGps('vantar'); setSatt(s); setFas('resa'); sattKor(true)
    tillToppen()
    // Direkt i trycket: iPhone släpper bara fram ljud som startas av ett finger.
    if (s !== 'ihop' && !forra && !tyst_) beratta(hitta('hej')!)
  }

  const valj = () => { rort.current = true; setSjalv(true); setFraga(f => (f === 'annan' ? null : f)) }
  // Medan telefonen letar efter båten hinner turen ofta bli klar. Väljer positionen en annan tur hämtas den i stället.
  useEffect(() => {
    if (fas !== 'start' || vill.current !== 'ficka' || !(letar || (nara && sjalv))) return
    const v: FickVal = { l: L, r: riktning, t: tur, s: sprak, barn: barn && L.barn.includes(sprak), ringer: klockanPa(), bara: !barn && bara }
    hamtaIForvag(nyckelFor(v), planForVal(v))
  }, [fas, letar, nara, sjalv, L, riktning, tur, sprak, barn, bara])
  /** Gåtan, med hans egen röst. Den som undrar vad det här är hör det på en gång. */
  const smaka = () => {
    if (smakar) { tyst(); setSmakar(false); return }
    // Resan 1719 har ingen gåta. Där hälsar han välkommen.
    const k = hitta('gata') ?? hitta('hej')
    if (!k) return
    trackEvent('ombord_smak', { linje: L.id, sprak })
    setSmakar(true)
    const klar = () => setSmakar(false)
    las({ nyckel: ljudnyckel(L, sprak, klippId(k.id), riktning), rader: meningar(k, sprak, riktning, barn), sprak, ljud: true, vidMening: () => {}, klar, stoppad: klar })
  }
  /** Vilka båtar folk saknar honom på. */
  const onska = () => {
    trackEvent('ombord_onska', { linje: L.id, sprak })
    window.dispatchEvent(new CustomEvent('svalla:openFeedback', { detail: { type: 'tips' } }))
  }
  const sattLjud = (pa: boolean) => { m.current.ljud = pa; setLjud(pa) }
  // Byter man språk eller tur mitt i smakprovet ska han inte fortsätta på det gamla.
  useEffect(() => {
    if (smakar) { tyst(); setSmakar(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, sprak, riktning, barn])
  /** Ett tryck till Thorkels första ord. Nära linjen följer han båten, annars börjar provturen. Ingen ska sitta hemma och vänta i riktig tid. */
  const lyssnaSjalv = () => {
    if (letar) return
    if (nara === false) { borja('prov'); return }
    rort.current = true; gatt.current = undefined; sedd.current = null
    if (!('geolocation' in navigator)) { setFraga('bat'); return }
    // I trycket, annars är ljudet stängt på iPhone när positionen har kommit.
    if (vill.current === 'karta') vack(L.ljud[ljudnyckel(L, sprak, 'hej', riktning)]?.src)
    setLetar(true)
    navigator.geolocation.getCurrentPosition(p => {
      const g = gissaTur(p.coords)
      sattPlats(true)
      setLetar(false)
      // Den som själv har valt en tur men är någon annanstans kan sitta på en båt som går en annan väg. Säg det först.
      if (sjalv && g?.linje.id !== bas.id) { setFraga('annan'); return }
      setNara(g !== null)
      if (!g) { setStartaNu('prov'); return }
      taLinje(g.linje.id)
      sedd.current = { km: motLinjen(p.coords.latitude, p.coords.longitude, g.linje).km, linje: g.linje }
      if (!g.riktning && !sjalv) { setFraga('hall'); setSjalv(true); return }
      if (g.riktning) setRiktning(g.riktning)
      raknaGatt(g.riktning ?? riktning)
      setStartaNu('gps')
    }, e => { if (e.code === 1) sattPlats(false); setLetar(false); setFraga('bat') }, { enableHighAccuracy: true, maximumAge: 30_000, timeout: 8000 })
  }
  useEffect(() => {
    if (!startaNu) return
    setStartaNu(null)
    // Den som har hört allt på vägen ut och bara vill ha kartan får den stora.
    const baraKartan = riktning === 'hem' && lugnt && nyligenHort(bas.id).length > 3
    if (startaNu === 'gps' && vill.current === 'ficka' && !baraKartan && !fortsatt.current) { router.push(`${fickvag(L, riktning, tur, sprak, barn, gatt.current)}&spara=1`); return }
    if (startaNu === 'ihop') borja('ihop', fortsatt.current?.fran)
    else borja(startaNu)
  // Turen och hållet är redan ritade när det här körs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startaNu])

  // Provturen: rösten bestämmer takten. Båten glider hela tiden och är framme när nästa historia börjar, se takt.ts.
  useEffect(() => {
    if (fas !== 'resa' || satt !== 'prov') return
    let raf = 0, sen = performance.now(), visad = -1
    const steg = (nu: number) => {
      raf = requestAnimationFrame(steg)
      const dt = Math.min(0.1, Math.max(0, (nu - sen) / 1000))
      sen = nu
      const l = m.current
      if (!l.kor) return
      const i = l.akt ? takt.start.findIndex(p => p[0] === l.akt) : -1
      const nasta = i >= 0 ? takt.start[i + 1] : takt.start.find(p => !l.horda.has(p[0]))
      const har = i >= 0 ? laget() : null, forst = i >= 0 ? over(hitta(l.akt!)!, takt.km(takt.start[i]![1])) : 0
      // Hör man något en gång till sackar båten av i stället för att backa.
      const fart = har === null ? 1 : Math.min(3, Math.max(0.15, 1 + (takt.start[i]![1] + har - forst - l.sek) * 0.6))
      const vantar = !l.akt && nu < svarstid.current
      const stopp = nasta && (l.akt || vantar) ? nasta[1] - forslag() / 1000 : takt.slut
      l.sek = Math.max(l.sek, Math.min(stopp, l.sek + dt * fart))
      let km = takt.km(l.sek)
      const g = glid.current
      if (g) {
        const f = Math.min(1, (nu - g.vid) / GLID_MS), mjuk = f * f * (3 - 2 * f)
        km = g.fran + (km - g.fran) * mjuk
        if (f >= 1) glid.current = null
      }
      l.tid = minutVid(km, tur, riktning, L)
      bat.current = { km, riktning }
      const hel = Math.ceil(slutMin - l.tid)
      if (hel !== visad) { visad = hel; setMinut(l.tid) }
      if (l.akt || vantar) return
      if (nasta && l.sek >= nasta[1] - forslag() / 1000) beratta(hitta(nasta[0])!, { klocka: true, km: takt.km(nasta[1]) })
      else if (!nasta && l.sek >= takt.slut) sluta('klar')
    }
    raf = requestAnimationFrame(steg)
    return () => cancelAnimationFrame(raf)
  }, [fas, satt, tur, riktning, takt, over, beratta, sluta, L, hitta, slutMin])

  // På båten: telefonens position flyttar båten och väljer historia. Positionen lämnar aldrig telefonen.
  useEffect(() => {
    if (fas !== 'resa' || satt === 'prov') return
    const ihop = satt === 'ihop'
    // Tillsammans ska alla telefoner säga samma sak samtidigt. Då ligger även mellansnacket på fasta tider.
    const program = ihop ? medSnack(L, riktning, tur, sprak, barn) : plan
    let senast = 0
    let forsta: number | null = null
    let bra: { km: number; vid: number } | null = null, konstiga = 0
    const forstaKm: number[] = []
    let felSedan = 0, stilla: { km: number; vid: number } | null = null, bortaSedan = 0
    // Den som har valt fel håll står redan vid slutet. Resan är över först när båten har åkt en bit.
    const framme = (tid: number) => {
      forsta ??= tid
      if (tid < slutMin - 0.2 || tid - forsta <= 3) return
      // Det sista han säger ligger precis vid bryggan. Positionen kan vara framme före klockan.
      const sista = plan.at(-1)![0]
      if (m.current.horda.has(sista)) sluta('klar')
      else beratta(hitta(sista)!)
    }
    const id = ihop ? null : 'geolocation' in navigator ? navigator.geolocation.watchPosition(p => {
      const har = motLinjen(p.coords.latitude, p.coords.longitude, L, bra ? framat(bra.km, riktning) : undefined)
      // Ett hopp räknas inte förrän det har kommit fyra gånger i rad. Då är det båten som är där, inte telefonen som gissar.
      const vid = Date.now()
      if (!rimligt(bra, har.km, vid, p.coords.accuracy) && ++konstiga < 4) { if (!ankare.current && konstiga > 2) setGps('borta'); return }
      konstiga = 0
      if (nollaVila.current) { nollaVila.current = false; stilla = null; bortaSedan = 0 }
      if (har.bortKm > LANGT_BORT_KM) {
        if (!ankare.current) { setGps('borta'); return }
        bortaSedan ||= vid
        if (klivitAv({ stillaMin: 0, bortaMin: (vid - bortaSedan) / 60_000, km: har.km, riktning, l: L })) vila()
        return
      }
      bortaSedan = 0
      setGps('ok')
      bra = { km: har.km, vid }
      senast = vid
      const tid = minutVid(har.km, tur, riktning, L)
      forstaKm.push(har.km)
      const start = borjan(forstaKm)
      if (start !== null && felHall(start, har.km, tur, riktning, L)) {
        felSedan ||= vid
        // Säger han hej får han prata klart. Sedan byter han håll, utan att fråga.
        if (vid - felSedan > SAKER_SEK * 1000 && !m.current.akt) { bytHall(); return }
        ankare.current = { tid, vid: senast }
        bat.current = { km: har.km, riktning }
        return
      }
      felSedan = 0
      if (!stilla || Math.abs(har.km - stilla.km) > 0.12) stilla = { km: har.km, vid }
      if (klivitAv({ stillaMin: (vid - stilla.vid) / 60_000, bortaMin: 0, km: har.km, riktning, l: L })) { vila(); return }
      ankare.current = { tid, vid: senast }
      bat.current = { km: har.km, riktning }
      setMinut(tid)
      if (!m.current.kor || m.current.akt) return
      const k = platser.find(x => !m.current.horda.has(x.id) && dagsFor(x, meningar(x, sprak, riktning, barn), har.km, riktning, L))
      const grund = k ? undefined : grundForst(plan, id => m.current.horda.has(id), tid, slutMin, MISSAD_EFTER)
      const emellan = grund ? hitta(grund) : mellan.find(x => {
        const start = plan.find(q => q[0] === x.id)![1]
        return !m.current.horda.has(x.id) && tid >= start && tid < start + MISSAD_EFTER
      })
      if (k ?? emellan) beratta((k ?? emellan)!, { klocka: !harRingt((k ?? emellan)!.id), km: efterKlockan(har.km, riktning) })
      else framme(tid)
    }, () => { if (!ankare.current) setGps('nekad') }, { enableHighAccuracy: true, maximumAge: 5000 }) : null
    if (id === null) setGps(ihop ? 'tabell' : 'nekad')
    // Telefoner tappar positionen: tunnlar, kameran, batterisparläge. Då räknar tidtabellen vidare.
    const klocka = window.setInterval(() => {
      const a = ankare.current
      if (!a || Date.now() - senast < POSITION_GAMMAL_MS) return
      const tid = Math.min(slutMin, Math.max(0, a.tid + (Date.now() - a.vid) / 60_000))
      setGps('tabell')
      bat.current = { km: kmVid(tid, tur, riktning, L), riktning }
      setMinut(tid)
      // Är telefonen långt från linjen ska han inte berätta om öar som inte syns.
      if (!m.current.kor || m.current.akt || bortaSedan) return
      // Tillsammans börjar historien på slaget. Då ringer klockan före, lika för alla.
      // Efter en lång paus ringer den tidigare. Har han lovat att klockan ringer gör den det före allt han säger.
      const strax = ihop && m.current.ljud ? program.find((x, i) => {
        const snack = x[0].startsWith('snack-')
        if (x[0] === 'hej' || x[0] === KLOCKSNACK || m.current.horda.has(x[0]) || (snack && !m.current.horda.has(KLOCKSNACK))) return false
        const fore = !snack && tystFore(program, i, L, riktning, sprak, barn) > LANG_TYST ? KLOCKA_LANG_MS : KLOCKA_MS
        return x[1] > tid && x[1] - tid <= fore / 60_000
      }) : undefined
      if (strax && m.current.ringt !== strax[0]) ringFor(strax[0])
      const p = program.find(x => !m.current.horda.has(x[0]) && tid >= x[1] && tid < x[1] + (x[0].startsWith('snack-') ? 0.1 : MISSAD_EFTER))
      // Tillsammans hoppar alla in på samma sekund. Då spelar telefonerna lika, även för den som kom sent.
      if (p?.[0] === KLOCKSNACK && !klockanPa()) {
        // Utan klocka stämmer inte det han säger. Då tar den här telefonen något annat som ingen annan säger.
        m.current.horda.add(KLOCKSNACK)
        const annat = snackFor(L, riktning, sprak, barn).kvar.find(x => !program.some(y => y[0] === x) && !m.current.horda.has(x))
        if (annat) beratta(hitta(annat)!)
        return
      }
      if (p) beratta(hitta(p[0])!, ihop ? { fran: (tid - p[1]) * 60, takt: () => (Date.now() - a.vid) / 1000 + (a.tid - p[1]) * 60 } : { klocka: !harRingt(p[0]) })
      else framme(tid)
    }, ihop ? 100 : 1000)
    return () => { if (id !== null) navigator.geolocation.clearWatch(id); window.clearInterval(klocka) }
  }, [fas, satt, tur, riktning, sprak, barn, plan, beratta, sluta, L, hitta, platser, mellan, slutMin, harRingt, ringFor, vila, bytHall])

  // Lyssnar man ihop styr klockan. Trycker alla på Nu innan båten har lagt ut, eller är den sen, flyttar telefonerna tiden lika mycket.
  // Bara den som redan har sagt ja till positionen: en fråga just när man räknar in skulle förstöra starten.
  useEffect(() => {
    if (fas !== 'resa' || satt !== 'ihop' || !('geolocation' in navigator) || !navigator.permissions) return
    let id: number | null = null, klocka = 0, borta = false, bra: { km: number; vid: number } | null = null, matt: number[] = []
    // Avgången är densamma för alla: när någon räknade in. Därför slår varven samtidigt i alla telefoner.
    const nollan = ankare.current?.vid ?? Date.now()
    let varv = 0
    navigator.permissions.query({ name: 'geolocation' }).then(r => {
      if (borta || r.state !== 'granted') return
      id = navigator.geolocation.watchPosition(p => {
        const vid = Date.now(), har = motLinjen(p.coords.latitude, p.coords.longitude, L, bra ? framat(bra.km, riktning) : undefined), a = ankare.current
        if (har.bortKm > LANGT_BORT_KM || !rimligt(bra, har.km, vid, p.coords.accuracy)) return
        bra = { km: har.km, vid }
        if (a) matt.push(minutVid(har.km, tur, riktning, L) - (a.tid + (vid - a.vid) / 60_000))
      }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 })
      klocka = window.setInterval(() => {
        const nu = Math.floor((Date.now() - nollan) / 1000 / IHOP_VARV), a = ankare.current
        if (nu === varv) return
        varv = nu
        const flytt = matt.length > 2 ? flyttaIhop(mitten(matt)) : 0
        matt = []
        if (flytt && a && !m.current.akt) ankare.current = { tid: a.tid + flytt, vid: a.vid }
      }, 200)
    }).catch(() => {})
    return () => { borta = true; window.clearInterval(klocka); if (id !== null) navigator.geolocation.clearWatch(id) }
  }, [fas, satt, L, tur, riktning])

  // Telefonen kan stänga sidan till havs. Då går det att fortsätta där man var.
  useEffect(() => { setAvbruten(avbrutenResa()); setFickan(fickaPagar()) }, [])
  useEffect(() => {
    if (fas !== 'resa' || satt === 'prov') return
    const spara = () => sparaResa({ l: L.id, r: riktning, t: tur, s: sprak, barn, satt, fran: avgick.current, horda: [...m.current.horda] })
    spara()
    const id = window.setInterval(spara, 30_000)
    return () => window.clearInterval(id)
  }, [fas, satt, L, riktning, tur, sprak, barn, horda])
  useEffect(() => { setMorkt(ljusUte(new Date(), L.lat0, L.rutt[0]![1]) === 'kvall') }, [L])

  // Han får aldrig verka trasig. Blir det tyst för länge på båten säger han något kort.
  useEffect(() => {
    if (fas !== 'resa' || satt !== 'gps' || (bara && !barn) || (lugnt && riktning === 'hem')) return
    const alla = snackFor(L, riktning, sprak, barn), sagtVid = new Map<string, number>()
    let sagt = 0
    const id = window.setInterval(() => {
      const l = m.current, a = ankare.current
      if (!a || !l.kor || l.akt) return
      // Positionen kommer ryckvis. Mellan gångerna räknar klockan vidare.
      const tid = a.tid + (Date.now() - a.vid) / 60_000, nasta = plan.find(p => !l.horda.has(p[0]) && p[1] > tid - 0.3)
      const tystMin = (Date.now() - l.tystnade) / 60_000, kvarMin = (nasta?.[1] ?? slutMin) - tid
      // I början av den första långa pausen säger han att klockan ringer när han är tillbaka.
      if (nasta && !l.horda.has(KLOCKSNACK) && tystMin > 0.15 && tystMin < 1 && tystMin + kvarMin > LANG_TYST && kvarMin > FORE_O + 0.4) {
        l.horda.add(KLOCKSNACK)
        const forsta = klockanPa() ? KLOCKSNACK : alla.kvar.find(x => !l.horda.has(x))
        if (forsta) { beratta(hitta(forsta)!); return }
      }
      if (!alla.smaprat.length || !dagsAttPrata(tystMin, kvarMin)) return
      const nyss = (id: string) => { const v = sagtVid.get(id); return v === undefined ? null : (Date.now() - v) / 60_000 }
      // Det första efter en historia, när det är långt kvar, säger att han är kvar.
      const har = plan.filter(p => l.horda.has(p[0])).length, forst = sagt !== har && kvarMin > 3
      const snack = valjSnack(alla, x => l.horda.has(x), forst, nasta && hitta(nasta[0])?.lat !== undefined ? kvarMin : null) ?? sagIgenOm(alla, nyss)
      if (!snack) return
      sagt = har
      sagtVid.set(snack, Date.now())
      // Har han lovat att klockan ringer gör den det före allt han säger.
      beratta(hitta(snack)!, { klocka: l.horda.has(KLOCKSNACK) })
    }, 1000)
    return () => window.clearInterval(id)
  }, [fas, satt, L, riktning, sprak, barn, plan, slutMin, hitta, beratta, lugnt, bara])
  const ladeUt = () => { ankare.current = { tid: 0, vid: Date.now() }; setGps('tabell') }

  // Låser man telefonen får sidan varken position eller klocka. Säg det, och visa vägen till fickan.
  useEffect(() => {
    if (fas !== 'resa' || satt !== 'gps') return
    let slackt = 0
    const byt = () => {
      if (document.visibilityState === 'hidden') { slackt = Date.now(); return }
      if (slackt && Date.now() - slackt > BORTA_MS) { setVarLast(true); trackEvent('ombord_slackt', { linje: L.id }) }
      slackt = 0
    }
    document.addEventListener('visibilitychange', byt)
    return () => document.removeEventListener('visibilitychange', byt)
  }, [fas, satt, L])

  // Skärmen ska inte slockna mitt i en historia.
  useEffect(() => {
    if (fas !== 'resa' || !('wakeLock' in navigator)) return
    let vaken: WakeLockSentinel | null = null, borta = false
    const be = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(l => { if (borta) void l.release(); else vaken = l }).catch(() => {})
    }
    be()
    // Telefonen släpper låset när man byter app. Be om det igen när man kommer tillbaka.
    document.addEventListener('visibilitychange', be)
    return () => { borta = true; document.removeEventListener('visibilitychange', be); void vaken?.release().catch(() => {}) }
  }, [fas])

  useEffect(() => tyst, [])
  useEffect(() => { const t = window.setTimeout(() => setBilder(true), 8000); return () => window.clearTimeout(t) }, [])

  const forbi = (start: number) => satt !== 'prov' && minut > start + MISSAD_EFTER
  const nastaId = plan.find(p => !horda.includes(p[0]) && !forbi(p[1]))?.[0]

  // Nästa plats foto hämtas i förväg, så att vykortet är färdigt när Thorkel börjar.
  useEffect(() => {
    const url = fas === 'resa' && nastaId ? hitta(nastaId)?.foto?.url : undefined
    if (url) new Image().src = vykortUrl(url)
  }, [fas, nastaId, hitta])

  const paus = () => {
    if (vilar) nollaVila.current = true
    setVilar(false)
    if (!kor) { sattKor(true); return }
    // En avbruten historia börjar om när man fortsätter.
    if (m.current.akt) { m.current.horda.delete(m.current.akt); setHorda([...m.current.horda]) }
    tystna()
    sattKor(false)
  }
  const vaxlaLjud = () => {
    sattLjud(!ljud)
    const k = akt && hitta(akt)
    if (k) beratta(k)
  }
  const stangO = useCallback(() => { tyst(); setO(null) }, [])
  /** Ett ansikte på en ö: han berättar direkt. Ett tryck till, så tystnar han. */
  const tryckO = (id: string) => {
    if (o?.id === id) { stangO(); return }
    const grinda = id === 'grinda'
    const nyckel = grinda ? 'sv-grinda' : ljudnyckel(L, sprak, id, 'ut')
    // Den första meningen säger vänster eller höger, och det stämmer bara på båten.
    const fran = grinda ? GRINDA_FRAN : meningVid(hitta(id)!, sprak, 'ut', false, 1), rader = oRader(id), tider = LJUD[nyckel]?.tider ?? []
    const hopp = rader.flatMap((r, i): Array<[number, number]> => (BARA_OMBORD.test(r) && tider[i] !== undefined ? [[tider[i]!, tider[i + 1] ?? Infinity]] : []))
    if (grinda) hopp.push([tider[GRINDA_TILL]!, Infinity])
    const satt = (mening: number, pratar: boolean) => setO(nu => (nu?.id === id ? { id, mening: Math.max(fran, mening), pratar } : nu))
    setO({ id, mening: fran, pratar: true })
    setFolj(n => n + 1)
    if (lage !== 'karta') window.scrollTo({ top: 0, behavior: 'smooth' })
    vack()
    las({
      nyckel, fran: tider[fran], hopp, sprak, ljud: true, rader,
      vidMening: n => satt(n, true), klar: () => setO(nu => (nu?.id === id ? { ...nu, pratar: false } : nu)),
    })
  }
  const oRader = (id: string) => (id === 'grinda' ? GRINDA : meningar(hitta(id)!, sprak, 'ut'))
  // Ett tryck utanför stänger, innan det som trycktes på gör sitt. Den som drar i kartan får lyssna vidare.
  const oppen = o !== null
  useEffect(() => {
    if (!oppen) return
    let ner = { x: 0, y: 0 }
    const tryck = (e: PointerEvent) => { ner = { x: e.clientX, y: e.clientY } }
    const klick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.ob-okort,.ob-nal')) return
      if (e.detail > 0 && Math.hypot(e.clientX - ner.x, e.clientY - ner.y) > 8) return
      stangO()
    }
    const knapp = (e: KeyboardEvent) => { if (e.key === 'Escape') stangO() }
    document.addEventListener('pointerdown', tryck, true)
    document.addEventListener('click', klick, true)
    document.addEventListener('keydown', knapp)
    return () => { document.removeEventListener('pointerdown', tryck, true); document.removeEventListener('click', klick, true); document.removeEventListener('keydown', knapp) }
  }, [oppen, stangO])
  /** Under resan får ett tryck på kartan aldrig avbryta honom mitt i en historia. */
  const vidNal = (id: string) => {
    if (ansikten) tryckO(id)
    else if (fas !== 'resa' || !m.current.akt) till(id)
  }

  /** Flyttar provturen till en historia och börjar berätta. */
  const till = (id: string) => {
    const k = hitta(id), start = plan.find(p => p[0] === id)?.[1]
    if (!k || start === undefined) return
    const prov = fas !== 'resa' || satt === 'prov'
    if (prov) {
      m.current.horda = new Set(plan.filter(p => p[1] < start).map(p => p[0]))
      const fran = bat.current.km, vanta = Math.max(GLID_MS, forslag())
      m.current.sek = Math.max(0, takt.start.find(p => p[0] === id)![1] - vanta / 1000)
      glid.current = { fran, vid: performance.now(), km: kmVid(start, tur, riktning, L) }
      if (fas !== 'resa') { setSatt('prov'); setFas('resa') }
      vack(L.ljud[ljudnyckel(L, sprak, klippId(id), riktning)]?.src)
      sattKor(true)
      tillToppen()
      beratta(k, { klocka: true, vanta, km: kmVid(start, tur, riktning, L) })
      return
    }
    sattKor(true)
    tillToppen()
    beratta(k)
  }
  const hoppa = () => {
    // På båten hoppar man till nästa plats framför sig, inte till en som redan har passerats.
    if (nastaId) till(nastaId)
    else { if (satt === 'prov') tillTid(slutMin); sluta('klar') }
  }

  /** Vad sa han? Meningen en gång till, eller hela den senaste historien om han redan är tyst. */
  const sagIgen = () => {
    const id = m.current.akt ?? horda[horda.length - 1], k = id && hitta(id)
    if (!k) return
    if (m.current.akt && bakat(ljudnyckel(L, sprak, klippId(k.id), riktning))) return
    if (!kor) sattKor(true)
    beratta(k)
  }

  const delaLank = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Thorkel ombord', url: lank })
      else { await navigator.clipboard.writeText(lank); setDelad(true) }
    } catch { /* avbruten delning */ }
  }
  const horSvaret = () => {
    vack()
    const nyckel = ljudnyckel(L, sprak, klippId(L.svar.id), riktning)
    las({ nyckel, fran: L.ljud[nyckel]?.tider[svar.fran], rader: meningar(hitta(L.svar.id)!, sprak, riktning, barn), sprak, ljud: m.current.ljud, vidMening: () => {}, klar: () => {} })
  }

  const nu = akt ? hitta(akt) ?? null : null
  /** Minuter in på turen just nu, även mellan två positioner. */
  const tidNu = useCallback(() => { const a = ankare.current; return a ? a.tid + (Date.now() - a.vid) / 60_000 : m.current.tid }, [])
  /** Åt vilket håll ön ligger just nu. Pilen försvinner när båten har åkt förbi. */
  const [pil, setPil] = useState<ReturnType<typeof pilen>>(null)
  useEffect(() => {
    setPil(null)
    if (!nu || fas !== 'resa') return
    setVriden(v => (v === nu.id ? v : null))
    const kolla = () => {
      const km = glid.current?.km ?? bat.current.km
      const p = pilen(nu, km, riktning, L)
      // Pilen ligger kvar en stund till, så länge ön fortfarande är åt det hållet.
      setPil(forra => p ?? (forra && forra !== 'fram' && kvarAtSidan(nu, km, riktning, L) ? forra : null))
      // En del öar kommer i rätt läge först en stund in i historien. Då ska kartan också vara färdigvriden när pilen kommer.
      const snart = glid.current ? km : satt === 'prov' ? takt.km(m.current.sek + VRID_FORE) : ankare.current ? kmVid(tidNu() + VRID_FORE / 60, tur, riktning, L) : km
      if (p || pilen(nu, snart, riktning, L)) setVriden(nu.id)
    }
    kolla()
    const id = window.setInterval(kolla, 250)
    return () => window.clearInterval(id)
  }, [nu, fas, riktning, L, satt, takt, tidNu, tur])
  // Kartan vrids redan i tystnaden, så att ön ligger på rätt sida när han börjar peka.
  useEffect(() => {
    if (fas !== 'resa' || akt) return
    const id = window.setInterval(() => {
      const l = m.current
      if (!l.kor || l.akt) return
      const ohord = (p: string) => !l.horda.has(p)
      let km: number, sen: number, nasta: string | undefined
      if (satt === 'prov') {
        const n = takt.start.find(p => ohord(p[0]))
        if (!n || n[1] - l.sek > VRID_FORE) return
        nasta = n[0]; km = takt.km(n[1]); sen = takt.km(l.sek + VRID_FORE)
      } else {
        if (!ankare.current) return
        // Efter en lång paus på båten ringer klockan tio sekunder före. Lyssnar man ihop sköter programmet klockan.
        const tystSek = (Date.now() - l.tystnade) / 1000, lang = tystSek + KLOCKA_LANG_MS / 1000 > LANG_TYST * 60
        const tid = tidNu() + (lang ? KLOCKA_LANG_MS / 1000 : VRID_FORE) / 60
        km = sen = kmVid(tid, tur, riktning, L)
        nasta = gps === 'ok' ? platser.find(x => ohord(x.id) && klippHar(km, riktning, x, L))?.id : undefined
        nasta ??= plan.find(p => ohord(p[0]) && tid >= p[1] && tid < p[1] + MISSAD_EFTER && (gps !== 'ok' || hitta(p[0])?.lat === undefined))?.[0]
        if (nasta && lang && satt === 'gps' && l.ljud && !harRingt(nasta)) ringFor(nasta)
      }
      const k = nasta && hitta(nasta)
      if (k && (pilen(k, km, riktning, L) || pilen(k, sen, riktning, L))) setVriden(k.id)
    }, 200)
    return () => window.clearInterval(id)
  }, [fas, akt, satt, gps, takt, tidNu, tur, riktning, L, platser, plan, hitta, harRingt, ringFor])
  // Hörlurarnas knappar och låsskärmen styr Thorkel, så att telefonen kan ligga i knät.
  const knappar = useRef({ paus, hoppa, sagIgen })
  useEffect(() => { knappar.current = { paus, hoppa, sagIgen } })
  useEffect(() => {
    if (fas !== 'resa' || !('mediaSession' in navigator)) return
    const s = navigator.mediaSession
    const val: Array<[MediaSessionAction, () => void]> = [
      ['play', () => knappar.current.paus()], ['pause', () => knappar.current.paus()],
      ['nexttrack', () => knappar.current.hoppa()], ['previoustrack', () => knappar.current.sagIgen()],
    ]
    const satt = (a: MediaSessionAction, f: (() => void) | null) => { try { s.setActionHandler(a, f) } catch { /* knappen finns inte här */ } }
    val.forEach(([a, f]) => satt(a, f))
    return () => { val.forEach(([a]) => satt(a, null)); s.metadata = null }
  }, [fas])
  useEffect(() => {
    if (!nu || !('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: ord(nu.namn, sprak), artist: 'Thorkel', album: 'Svalla', artwork: nu.foto ? [{ src: fotoUrl(nu.foto.url, 330) }] : [],
    })
  }, [nu, sprak])
  const rader = useMemo(() => (nu ? meningar(nu, sprak, riktning, barn) : []), [nu, sprak, riktning, barn])
  const missadId = fas === 'resa' && !nu ? plan.filter(p => hitta(p[0])?.lat !== undefined && !horda.includes(p[0]) && forbi(p[1])).pop()?.[0] : undefined
  const missad = missadId ? hitta(missadId) : undefined
  const nasta = nastaId ? hitta(nastaId) : undefined
  const synlig = fas === 'resa' && !missad ? (nu?.lat !== undefined ? nu : !nu && senasteId ? hitta(senasteId) : undefined) : undefined
  const kvar = Math.max(0, Math.ceil(slutMin - minut))
  const km = kmVid(minut, tur, riktning, L)
  const nastaBrygga = riktning === 'ut' ? L.bryggor.find(b => b.km > km + 0.05) : [...L.bryggor].reverse().find(b => b.km < km - 0.05)

  const svarMin = plan.find(p => p[0] === L.svar.id)?.[1] ?? Infinity
  const ordnade = riktning === 'ut' ? platser : [...platser].reverse()
  const nalar: Nal[] = ansikten ? ansikten.map(a => ({ ...a, lage: a.id === o?.id ? 'nu' : 'vantar' })) : platser.map(k => ({
    id: k.id, namn: ord(k.namn, sprak), lat: k.lat!, lng: k.lng!, liten: k.liten,
    lage: k.id === akt ? 'nu' : fas === 'resa' && horda.includes(k.id) ? 'klar' : fas === 'resa' && k.id === nastaId && !(k.id === L.svar.id && minut >= svarMin - FRAGA_FORE) ? 'nasta' : 'vantar',
  }))
  /** Medan Thorkel säger svaret visar kartan vad som ligger i vattnet där han pekar. */
  const sjunker = L.sankt && fas === 'resa' && nu?.id === L.svar.id ? L.sankt[barn ? 'barn' : 'vuxna'].map(s => meningVid(nu, sprak, riktning, barn, s)) : null
  const sankt = L.sankt && sjunker && mening >= sjunker[0]! && mening < sjunker[2]! ? { lat: L.sankt.lat, lng: L.sankt.lng, skepp: mening >= sjunker[1]! } : null
  /** Nästa plats, när kartan redan har börjat vridas mot den. */
  const strax = fas === 'resa' && !nu && vriden && !horda.includes(vriden) ? hitta(vriden) : undefined
  const mot = nu ?? strax
  const vy: Vy = sankt ? { typ: 'plats', lat: sankt.lat, lng: sankt.lng, zoom: 14.7 } : fas === 'klar' ? { typ: 'runt' } : fas === 'start' ? (oplats ? { typ: 'plats', lat: oplats.lat, lng: oplats.lng } : { typ: 'allt' })
    : mot?.lat !== undefined && mot.lng !== undefined ? { typ: 'plats', lat: mot.lat, lng: mot.lng, sida: sidaFor(mot, riktning), fram: vriden === mot.id }
      : { typ: 'bat', sida: nasta?.sida ? sidaFor(nasta, riktning) : 'v' }

  const gpsText = satt === 'gps' && !nu && gps !== 'ok' && gps !== 'tabell' ? (gps === 'nekad' ? t.nekad : gps === 'borta' ? t.borta : t.vantar) : null
  const vantaText = gpsText ?? (satt === 'ihop' && !nu && minut < (plan[0]?.[1] ?? 0) ? t.ihopSnart : null)
  /** I tystnaden syns alltid hur länge det är kvar. Utan känd tid, när båten inte är hittad, går det inte att säga. */
  // När positionen styr och båten redan har passerat platsen kommer den historien inte av sig själv.
  const vantasId = kor && gps === 'ok' ? plan.find(p => !horda.includes(p[0]) && p[1] > minut - 0.3)?.[0] : nastaId
  const vantas = vantasId ? hitta(vantasId) : undefined
  const nastaStart = plan.find(p => p[0] === vantasId)?.[1]
  const tystnad = gpsText ? t.tystRubrik : nastaStart === undefined ? omTid(slutMin - minut, sprak, 'framme') : omTid(satt === 'prov' ? 0 : nastaStart - minut, sprak)
  /** På båten är han tyst mellan historierna. Då dåsar han, så att det syns att han är kvar. */
  const slumrar = fas === 'resa' && satt !== 'prov' && kor && !nu && !gpsText && gps !== 'vantar'
  const harnast = `${t.harnast}: ${vantas ? ord(vantas.namn, sprak) : malNamn}`
  /** Under pausen står det att han är tyst med flit. Då flyttar nästa historia upp under tiden. */
  const stund = slumrar && ljud && ringer && !!vantas && !vantaText
  /** Frågan syns i tystnaden strax före svaret. Trycker ingen går Thorkel vidare som vanligt. */
  const svarStart = plan.find(p => p[0] === L.svar.id)?.[1] ?? Infinity
  /** Frågesporten: en fråga om det han nyss berättade. Öarna på kartan och småpratet har inga. */
  const kortTill = (id: string) => kortFor(L.id, id, sprak, barn)
  const sport = [...plan.filter(p => horda.includes(p[0]) && p[0] !== akt && p[0] !== GATA).map(p => kortTill(p[0])), kortTill(GATA)].filter((k): k is Kort => k !== null)
  const fragar = fas === 'resa' && !nu && !gpsText && !horda.includes(L.svar.id) && minut >= svarStart - FRAGA_FORE && minut < svarStart + 1
  const [fragehojd, setFragehojd] = useState(0)
  const nyss = fas === 'resa' && !nu && senaste && !fragar ? kortTill(senaste) : null
  const pakarta = useKvar(nyss, fas === 'resa' && !fragar)
  // Provturen har bara några sekunder mellan historierna. Där väntar båten på svaret, en stund.
  const fragaId = fragar ? GATA : nyss?.id, besvaradNu = !!fragaId && besvarad(spel, fragaId)
  useEffect(() => {
    if (!fragaId) svarstid.current = 0
    else if (besvaradNu) svarstid.current = Math.min(svarstid.current, performance.now() + FACIT_PROV)
    else if (!vantat.current.has(fragaId)) { vantat.current.add(fragaId); svarstid.current = performance.now() + SVARSTID }
  }, [fragaId, besvaradNu])
  useEffect(() => { if (fas !== 'resa') vantat.current.clear() }, [fas])
  useEffect(() => { if (fas === 'resa' && !gpsText && gps !== 'vantar') franMin.current ??= minut }, [fas, gpsText, gps, minut])
  /** Platserna man har åkt förbi hittills. De går att stämpla i efterhand. */
  const kmFran = kmVid(franMin.current ?? 0, tur, riktning, L)
  const passerade = ordnade.filter(k => (riktning === 'ut' ? k.km! >= kmFran - 0.5 && k.km! <= km + 0.3 : k.km! <= kmFran + 0.5 && k.km! >= km - 0.3))
  /** Språket delar rad med ett val till: barnspåret eller en annan berättelse. */
  const tvaVal = L.barn.includes(sprak) || !!variant?.sprak.includes(sprak)
  const vart = nu && pil ? vartTitta(nu, sprak, riktning) : ''

  const valjHall = <Val namn={t.riktning} varde={riktning} satt={v => { valj(); setRiktning(v) }} val={[['ut', L.mal], ['hem', L.hemOrt]]} />

  return (
    <div className="ob" lang={sprak} data-fas={fas}>
      <style>{OB_CSS + PASS_CSS + SPORT_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={{ ...(tackt === null ? {} : { '--lyft': `${tackt}px` }), '--fraga': `${fragehojd ? fragehojd - 12 : 0}px` } as CSSProperties}>
          <div className="ob-kartyta">
            {still && <Stillbild linje={L} topp={60} botten={tackt ?? 0} />}
            <OmbordKarta sprak={sprak} linje={L} nalar={nalar} bat={bat} vy={vy} tackt={(tackt ?? 0) + (fragehojd ? fragehojd + 46 : 0)} luftTopp={o && window.innerWidth < 900 ? 280 : nu?.foto ? 96 : 60} luftHoger={nu?.foto && window.innerWidth < 900 ? 104 : 0}
              onNal={vidNal} onKlar={() => setBilder(true)} sankt={sankt} folj={folj} foljText={fas === 'resa' ? t.folj : t.hela} etikett={t.karta} />
          </div>
          {fragar && <FragaPaKartan key="gatan" kort={kortTill(GATA)!} spel={spel} sprak={sprak} svar={svaraFraga} dold hojd={setFragehojd} gomd={() => { svarstid.current = 0 }} />}
          {pakarta && <FragaPaKartan key={pakarta.id} kort={pakarta} spel={spel} sprak={sprak} svar={svaraFraga} hojd={setFragehojd} gomd={() => { svarstid.current = 0 }} />}
          <div className="ob-glas">
            {fas === 'start'
              ? <Link href="/" prefetch={false} className="ob-rund" aria-label={t.tillbaka}><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
              : <button type="button" className="ob-rund" aria-label={t.avsluta} onClick={() => { sluta('start'); setFolj(n => n + 1); setMinut(0); setHorda([]) }}><Icon name="x" size={18} stroke={2.4} /></button>}
            {fas === 'resa'
              ? <span className="ob-pill"><Icon name="clock" size={16} stroke={2.2} linje />{kvar > 0 ? `${kvar} ${t.kvar}` : t.framme}</span>
              : <Flikar vald="ombord" sprak={sprak} />}
          </div>
          {o && oplats && (
            <section className="ob-okort" key={o.id} aria-label={oplats.namn}>
              <span className={o.pratar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={48} talking={o.pratar} /><span aria-hidden><i /><i /><i /><i /></span></span>
              <div><h2>{oplats.namn}</h2><p>{skrift(oRader(o.id)[Math.min(o.mening, oRader(o.id).length - 1)] ?? '', sprak)}</p></div>
              <button type="button" className="ob-rund" aria-label={t.stang} onClick={stangO}><Icon name="x" size={18} stroke={2.4} /></button>
            </section>
          )}
          {vart && (
            <p className="ob-pil" data-hall={pil} data-trang={fragehojd > 0 || undefined} key={`${akt}${pil}`} aria-hidden><Icon name="arrowRight" size={26} stroke={2.6} /><b>{vart}</b></p>
          )}
          {nu?.foto && (
            <figure className="ob-vykort" key={nu.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vykortUrl(nu.foto.url)} alt="" />
              <figcaption>{ord(nu.namn, sprak)}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={lage === 'karta' ? t.visaPanel : t.visaKarta}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(lage === 'karta' ? 'start' : 'karta') }} />

          <div className="ob-topp" ref={titelRef}>
            <span className={nu && kor ? 'ob-figur ob-pratar' : slumrar ? 'ob-figur ob-slumrar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!nu && kor} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            {fas === 'start' ? (
              <div><h1>{START[sprak].rubrik}</h1><p className="ob-under">{L.variantAv ? 'Resan 1719. Tisdagen då ryssarna kom. Från 12 år.' : START[sprak].under}</p></div>
            ) : fas === 'klar' ? (
              <div><h1>{t.klarRubrik}</h1><p className="ob-under">{t.klarText}</p></div>
            ) : (
              <div>
                <h1 className={nu ? undefined : 'ob-h1-tyst'}>{nu ? ord(nu.namn, sprak) : slumrar && nastaStart !== undefined ? <Nedrakning till={nastaStart} nu={tidNu} sprak={sprak} /> : tystnad}</h1>
                <p className="ob-under">{vart && nu ? <><b>{vart}.</b> {kannetecken(nu, sprak, L)}</> : stund ? harnast : satt === 'prov' ? `${t.provtur}. ${nastaBrygga ? `${t.nasta}: ${nastaBrygga.namn}` : t.framme}` : nastaBrygga ? `${t.nasta}: ${nastaBrygga.namn}` : t.framme}</p>
              </div>
            )}
          </div>

          <div className="ob-innehall">
            {fas === 'start' && (
              <>
                {inbjudan !== null && (
                  <div className="ob-bjuden">
                    <p>{t.bjuden}</p>
                    <button type="button" className="ob-start" onClick={() => borja('ihop', inbjudan)}><PlayIkon />{t.hang}</button>
                  </div>
                )}
                <div className="ob-snabb">
                  <Val kort namn={t.valjTur} varde={bas.id} satt={v => { valj(); setLinjeId(v) }} val={LINJER.map(l => [l.id, l.mal, `${riktning === 'ut' ? l.start : l.mal} → ${riktning === 'ut' ? l.mal : l.start}`, `${riktning === 'ut' ? t.fran : t.till} ${l.start}`])} />
                  <div className={tvaVal ? 'ob-tva' : undefined}>
                    {bas.sprak.length > 1
                      ? <Val kort namn={t.sprak} varde={sprak} satt={v => { setSprak(v); if (!L.sprak.includes(v)) setLinjeId(bas.id) }} val={SPRAK.filter(([x]) => bas.sprak.includes(x)).map(([x, namn]) => [x, tvaVal ? x.toUpperCase() : namn, namn])} />
                      : <p className="ob-ruta" style={{ margin: 0, fontWeight: 400 }} lang={valtSprak}>{T[valtSprak].baraSvenska}</p>}
                    {L.barn.includes(sprak) && <Val kort namn={t.vem} varde={barn ? 'barn' : 'vuxna'} satt={v => setBarn(v === 'barn')} val={[['vuxna', t.vuxna], ['barn', t.barnen]]} />}
                    {variant && variant.sprak.includes(sprak) && <Val kort namn="Vilken berättelse?" varde={L.id} satt={v => { valj(); setLinjeId(v) }} val={[[bas.id, 'I dag', 'Dagens tur'], [variant.id, '1719, 12+', 'Resan 1719, från 12 år']]} />}
                  </div>
                </div>
                {avbruten && inbjudan === null && (
                  <div className="ob-bjuden" role="status">
                    <p>{RESAN[sprak].mitt}</p>
                    <button type="button" className="ob-start" onClick={() => {
                      const r = avbruten
                      vack(L.ljud[ljudnyckel(L, sprak, 'hej', riktning)]?.src)
                      rort.current = true; fortsatt.current = r
                      setLinjeId(r.l); setRiktning(r.r); setTur(r.t); setSprak(r.s); setBarn(r.barn); setStartaNu(r.satt)
                    }}><PlayIkon />{RESAN[sprak].fortsatt}</button>
                  </div>
                )}
                {fickan && !avbruten && inbjudan === null && (
                  <div className="ob-bjuden" role="status">
                    <p>{RESAN[sprak].mitt}</p>
                    <Link href="/ombord/ficka?spara=1" prefetch={false} className="ob-start" style={{ textDecoration: 'none' }}><PlayIkon />{RESAN[sprak].fortsatt}</Link>
                  </div>
                )}
                {hort.length > 3 && (
                  <div className="ob-hort"><Val namn={RESAN[sprak].hort} varde={L.variantAv ? 'variant' : lugnt ? 'lugnt' : 'igen'}
                    satt={v => { valj(); setLugnt(v === 'lugnt'); setLinjeId(v === 'variant' && variant ? variant.id : bas.id) }}
                    val={[['igen', RESAN[sprak].igen], ...(variant?.sprak.includes(sprak) ? [['variant', 'Resan 1719'] as ['variant', string]] : []), ['lugnt', RESAN[sprak].lugnt]]} /></div>
                )}
                {morkt && <p className="ob-under">{RESAN[sprak].morkt}</p>}
                {fraga === 'hall' ? (
                  <div className="ob-bjuden" role="status">
                    <p>{t.fragaHall}</p>
                    <div className="ob-tva">
                      {([['ut', L.mal], ['hem', L.hemOrt]] as const).map(([r, namn]) => (
                        <button key={r} type="button" className="ob-start" onClick={() => { vack(L.ljud[ljudnyckel(L, sprak, 'hej', r)]?.src); setRiktning(r); raknaGatt(r); setStartaNu('gps') }}><span>{namn}<small>{t.fran} {r === 'ut' ? L.start : L.mal}</small></span></button>
                      ))}
                    </div>
                  </div>
                ) : fraga === 'mal' ? (
                  <div className="ob-bjuden" role="status">
                    <p>{t.fragaHall}</p>
                    {/* Utan position vet ingen vilken linje det är. Då får man välja bland alla målen. */}
                    <div className="ob-tva">
                      {LINJER.flatMap(l => ([['ut', l.mal], ['hem', l.hemOrt]] as const).map(([r, namn]) => (
                        <button key={l.id + r} type="button" className="ob-start" onClick={() => { taLinje(l.id); setRiktning(r); setStartaNu('gps') }}><span>{namn}<small>{t.fran} {r === 'ut' ? l.start : l.mal}</small></span></button>
                      )))}
                    </div>
                  </div>
                ) : fraga === 'annan' ? (
                  <div className="ob-bjuden" role="status">
                    <p>{t.annan(L.start, L.mal)}</p>
                    <button type="button" className="ob-start" onClick={() => borja('prov')}><PlayIkon />{t.hemma}</button>
                    <button type="button" className="ob-lankknapp" onClick={onska}>{START[sprak].onska}</button>
                  </div>
                ) : fraga === 'bat' ? (
                  <div className="ob-bjuden" role="status">
                    <p>{t.arDu}</p>
                    <div className="ob-tva">
                      <button type="button" className="ob-start" onClick={() => { if (vill.current === 'karta') borja('gps'); else setFraga(sjalv ? 'hall' : 'mal') }}>{t.ja}</button>
                      <button type="button" className="ob-start" onClick={() => borja('prov')}>{t.nej}</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button type="button" className={inbjudan === null ? 'ob-start' : 'ob-start ob-start-ljus'} ref={knappRef} aria-busy={letar} onClick={() => { tyst(); setSmakar(false); sattLjud(true); vill.current = 'ficka'; lyssnaSjalv() }}>
                      <PlayIkon />{letar ? t.vantar : nara === false ? t.hemma : START[sprak].starta}
                    </button>
                    {nara !== false && <p className="ob-under ob-plats">{START[sprak].last2}</p>}
                    {nara === null && <p className="ob-under ob-plats">{START[sprak].plats}</p>}
                    <div className="ob-smala">
                      <button type="button" className="ob-lankknapp" aria-pressed={smakar} onClick={smaka}>{smakar ? <PausIkon /> : <PlayIkon />}{smakar ? START[sprak].stopp : START[sprak].smak}</button>
                      <button type="button" className="ob-lankknapp" onClick={() => { tyst(); setSmakar(false); sattLjud(false); vill.current = 'karta'; lyssnaSjalv() }}>{START[sprak].las}</button>
                    </div>
                  </>
                )}
                {inbjudan === null && !fraga && (
                  <div className="ob-sportkort">
                    <p><Icon name="trophy" size={20} stroke={2.2} />{START[sprak].sport}</p>
                    <Link href={`${fickvag(L, riktning, tur, sprak, barn)}&spara=1&grupp=ny`} prefetch={false} className="ob-lankknapp" onClick={() => { tyst(); setSmakar(false) }}>
                      <Icon name="users" size={18} stroke={2.2} />{START[sprak].tavla}
                    </Link>
                  </div>
                )}
                <div className="ob-vald">
                  <span>{startNamn} → {malNamn}, {slutMin} min</span>
                  <button type="button" className="ob-lankknapp" aria-expanded={andra} onClick={() => setAndra(v => !v)}>{t.andra}</button>
                </div>
                <p className="ob-under ob-galler"><Icon name="info" size={16} stroke={2.2} /><span>{t.ratt(startNamn, malNamn)}</span></p>
                {andra && (
                  <div className="ob-val ob-val-topp">
                    {valjHall}
                    <Val namn={t.bat} varde={tur} satt={setTur} val={L.turer.map(x => [x, `${turMin(x, riktning, L)} min`])} />
                    {!barn && <Val namn={START[sprak].mangd} varde={bara ? 'oar' : 'allt'} satt={v => { setBara(v === 'oar'); sattBara(v === 'oar') }} val={[['allt', START[sprak].allt], ['oar', START[sprak].oar]]} />}
                    <Klockval sprak={sprak} vidByt={setRinger} />
                  </div>
                )}
                <p className="ob-sparat"><Icon name="music" size={15} stroke={2.2} />{t.horlurar}</p>
                <details className="ob-fler">
                  <summary>{START[sprak].fler}<Icon name="chevronRight" size={18} stroke={2.2} /></summary>
                  <div className="ob-egenruta">
                    <span>{t.sallskap}</span>
                    <button type="button" className="ob-start ob-start-ljus" onClick={samlas}>{t.ihop}</button>
                  </div>
                  <div className="ob-egenruta">
                    <span>{t.egenFraga}</span>
                    <Link href={`/ombord/egen?s=${sprak}`} prefetch={false} className="ob-start ob-start-ljus" style={{ textDecoration: 'none' }}><Icon name="sailboat" size={18} stroke={2.2} linje />{t.egen}</Link>
                  </div>
                  {sprak === 'sv' && <div className="ob-egenruta">
                    <span>Inte på båten?</span>
                    <Link href="/ombord/sverige" prefetch={false} className="ob-start ob-start-ljus" style={{ textDecoration: 'none' }}><Icon name="island" size={18} stroke={2.2} linje />Hör om öarna</Link>
                  </div>}
                  <div className="ob-egenruta">
                    <span>{START[sprak].annan}</span>
                    <button type="button" className="ob-start ob-start-ljus" onClick={onska}>{START[sprak].onska}</button>
                  </div>
                  {nara !== false && <div className="ob-egenruta">
                    <span>{START[sprak].kartaText}</span>
                    <button type="button" className="ob-start ob-start-ljus" onClick={() => { tyst(); setSmakar(false); sattLjud(true); vill.current = 'karta'; lyssnaSjalv() }}>{START[sprak].karta}</button>
                  </div>}
                  {nara !== false && <button type="button" className="ob-start ob-start-ljus" onClick={() => { sattLjud(true); borja('prov') }}><PlayIkon />{t.hemma}</button>}
                </details>
                {stamplar.length > 0 && <Skargardspass har={stamplar} sprak={sprak} valj={id => { valj(); setLinjeId(id); tillToppen() }} />}
              </>
            )}

            {fas === 'resa' && (
              <>
                {!nu && <Resa linje={L} platser={platser} km={km} riktning={riktning} horda={horda} />}
                {/* Så länge Thorkel hörs får skärmläsaren vara tyst. Annars talar de i munnen på varandra. */}
                {!fragar && <p className={nu ? storText(skrift(rader[mening] ?? '', sprak)) : `ob-text ob-text-tyst${missad ? ' ob-text-lag' : ''}`} aria-live={nu && ljud ? 'off' : 'polite'}>
                  <span key={nu ? `${nu.id}${mening}` : vantaText ?? vantasId ?? 'mal'}>
                    {nu ? skrift(rader[mening] ?? '\u00a0', sprak) : vantaText ?? (stund ? t.tystStund : harnast)}
                  </span>
                </p>}
                {!nu && !fragar && sparat && <p className="ob-sparat ob-klart" role="status"><Icon name="check" size={15} stroke={2.8} />{t.sparat}</p>}
                {nu && <div className="ob-strack" aria-hidden>{rader.map((_, i) => <i key={i} className={i <= mening ? 'pa' : undefined} />)}</div>}
                {vilar && (
                  <div className="ob-bjuden" role="alert">
                    <p>{VILA[sprak].fraga}</p>
                    <div className="ob-tva">
                      <button type="button" className="ob-start" onClick={() => sluta('klar')}>{VILA[sprak].ja}</button>
                      <button type="button" className="ob-start ob-start-ljus" onClick={paus}>{VILA[sprak].nej}</button>
                    </div>
                  </div>
                )}
                {varLast && (
                  <div className="ob-bjuden" role="status">
                    <p>{START[sprak].last}</p>
                    <Ficklank linje={L} riktning={riktning} tur={tur} sprak={sprak} barn={barn} gatt={minut} />
                    <button type="button" className="ob-lankknapp" onClick={() => setVarLast(false)}>{START[sprak].behall}</button>
                  </div>
                )}
                {bytt && !nu && <p className="ob-sparat" role="status"><Icon name="ship" size={15} stroke={2.2} />{VILA[sprak].bytt} {malNamn}</p>}
                {gpsText && gps !== 'vantar' && <button type="button" className="ob-start" onClick={ladeUt}><Icon name="ship" size={24} />{t.ladeUt}</button>}
                {gpsText && gps !== 'vantar' && <button type="button" className="ob-lankknapp ob-prov" onClick={() => borja('prov')}>{t.hemma}</button>}
                {missad && !fragar && (
                  <button type="button" className="ob-missad" onClick={() => till(missad.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {missad.foto ? <img src={fotoUrl(missad.foto.url, 330)} alt="" /> : <span className="ob-rad-ikon"><Icon name="ship" size={24} stroke={2} linje /></span>}
                    <span>{t.missade} {ord(missad.namn, sprak)}<b>{t.lyssnaNu}</b></span><PlayIkon />
                  </button>
                )}
                <div className="ob-knappar">
                  <button type="button" className="ob-sido" aria-label={ljud ? t.ljudAv : t.ljudPa} onClick={vaxlaLjud}><LjudIkon pa={ljud} /></button>
                  <button type="button" className="ob-sido" aria-label={t.igenSag} title={t.igenSag} disabled={horda.length === 0} onClick={sagIgen}><IgenIkon /></button>
                  <button type="button" className="ob-play" onClick={paus}>{kor ? <PausIkon /> : <PlayIkon />}{kor ? t.paus : t.spela}</button>
                  <button type="button" className="ob-sido" aria-label={t.hoppa} onClick={hoppa}><NastaIkon /></button>
                </div>
                {!nu && horda.includes(L.svar.id) && (!flera ? <Facit linje={L.id} sprak={sprak} vald={gissning} /> : besvarad(spel, GATA) && <FragaKort kort={kortTill(GATA)!} spel={spel} sprak={sprak} svar={svaraFraga} />)}
                {!nu && <Stallning spel={spel} kort={sport} sprak={sprak} />}
                {synlig && <SerDen key={synlig.id} klipp={synlig} sprak={sprak} har={stamplar.includes(synlig.id)} ge={geStampel} />}
                {!nu && senaste && (!nyss || besvarad(spel, nyss.id)) && <Betyg key={`betyg-${senaste}`} linje={L.id} klipp={senaste} plats={hitta(senaste)?.lat !== undefined} sprak={sprak} satt={satt} />}
                <Klockval sprak={sprak} tyst={!!nu || !ljud} vidByt={setRinger} />
                {satt === 'gps' && !nu && !varLast && (gps === 'ok' || gps === 'tabell') && <Ficklank linje={L} riktning={riktning} tur={tur} sprak={sprak} barn={barn} gatt={minut} />}
                {satt === 'ihop' && lank && (
                  <div className="ob-ihop">
                    <Kod text={lank} etikett={t.ihopKod} />
                    <div><strong>{t.ihop}</strong><p>{t.ihopText}</p>
                      <button type="button" className="ob-lankknapp" onClick={() => void delaLank()}><Icon name="send" size={16} stroke={2.4} />{delad ? t.delad : t.dela}</button></div>
                  </div>
                )}
              </>
            )}

            {fas === 'resa' && !nu && passerade.length > 0 && <Stamplar har={stamplar} sprak={sprak} klipp={passerade} vand={vandStampel} />}

            {fas === 'klar' && (
              <>
                {L.tidtabell && riktning === 'ut' && (
                  <a className="ob-missad ob-hem" href={L.tidtabell.url} target="_blank" rel="noopener noreferrer">
                    <Icon name="ship" size={22} /><span>{t.hemat}<b>{t.tiderna} {L.tidtabell.bolag}</b></span><Icon name="chevronRight" size={18} stroke={2.2} />
                  </a>
                )}
                {riktning === 'ut' && <Landat slug={L.vidare[0]![0]} sprak={sprak} />}
                <h2>{t.upptack}</h2>
                <ul className="ob-lista">
                  {L.vidare.map(([slug, namn, id]) => (
                    <li key={slug}>
                      <Link href={`/o/${slug}`} prefetch={false} className="ob-rad">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={(id === 'grinda' ? GRINDA_FOTO : hitta(id)?.foto?.url)?.replace('/1280px-', '/330px-')} alt="" loading="lazy" />
                        <span className="ob-rad-namn">{namn}</span>
                        <Icon name="chevronRight" size={18} stroke={2.2} />
                      </Link>
                    </li>
                  ))}
                </ul>
                <section className="ob-svar">
                  <Icon name="lock" size={22} stroke={2.2} linje />
                  <h2>{t.svaret}</h2>
                  {!flera && <Facit linje={L.id} sprak={sprak} vald={gissning} />}
                  {svar.text.map(r => <p key={r}>{skrift(r, sprak)}</p>)}
                  <button type="button" className="ob-lankknapp" onClick={horSvaret}><PlayIkon />{t.horSvaret}</button>
                </section>
                <Resultat spel={spel} kort={sport} sprak={sprak} svar={svaraFraga} namnge={namnge} />
                <Stamplar har={stamplar} sprak={sprak} klipp={L.klipp} vand={vandStampel} />
                <Resekort linje={L} sprak={sprak} fran={startNamn} till={malNamn} kmFran={kmFran} kmTill={km} oar={passerade.map(k => ord(k.namn, sprak))} lost={gissning === FRAGOR[L.id].ratt} prov={satt === 'prov'} />
                <Skargardspass har={stamplar} sprak={sprak} />
                <button type="button" className="ob-start" onClick={() => window.dispatchEvent(new CustomEvent('svalla:openFeedback', { detail: { type: 'tips' } }))}>{t.tyckte}</button>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => borja('prov')}><PlayIkon />{t.igen}</button>
              </>
            )}

            {fas !== 'klar' && (
              <>
                <h2>{t.langs}</h2>
                <ol className="ob-lista">
                  {ordnade.map((k, i) => (
                    <li key={k.id}>
                      <button type="button" className="ob-rad" onClick={() => till(k.id)} aria-label={`${t.lyssna}: ${ord(k.namn, sprak)}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {k.foto ? <img src={bilder ? fotoUrl(k.foto.url, 330) : undefined} alt="" loading="lazy" /> : <span className="ob-rad-ikon"><Icon name="ship" size={24} stroke={2} linje /></span>}
                        <span className="ob-rad-namn">{i + 1}. {ord(k.namn, sprak)}
                          <small className={k.id === akt ? 'nu' : undefined}>
                            {k.id === akt ? t.nu : fas === 'resa' && horda.includes(k.id) ? t.hort : `${Math.round(plan.find(p => p[0] === k.id)?.[1] ?? 0)} ${t.omMin}`}
                          </small>
                        </span>
                        <Icon name="chevronRight" size={18} stroke={2.2} />
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}

            <p className="ob-fin">
              {L.id === 'vaxholm' ? t.fin : t.finNy}{L.variantAv ? ' Källor till Resan 1719: 1719.se och Stockholms läns museum.' : ` ${START[sprak].kallor} ${KALLOR[L.id]}.`}<br />{t.foton}
              {platser.filter(k => k.foto).map((k, i) => k.foto && (
                <span key={k.id}>{i > 0 && ', '}<a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{ord(k.namn, sprak)}</a> {k.foto.fotograf} ({k.foto.licens})</span>
              ))}{fas === 'klar' && L.id === 'vaxholm' && <>, <a href="https://commons.wikimedia.org/wiki/File:Grinda_V%C3%A4rdshuset.jpg" target="_blank" rel="noopener noreferrer">Grinda</a> Brion VIBBER (CC BY 2.5)</>}.
            </p>
          </div>
        </div>
      </div>
      {fas === 'start' && samling && (
        <Samling roll={samling} sprak={sprak} tur={`${startNamn} → ${malNamn}, ${slutMin} min`} lank={lank} delad={delad}
          vack={() => vack(L.ljud[ljudnyckel(L, sprak, 'hej', riktning)]?.src)} nu={() => borja('ihop')} avbryt={() => setSamling(null)} dela={() => void delaLank()} />
      )}
    </div>
  )
}

/** Resan i en rad: färjan åker mellan kajerna och historierna tänds när de har berättats. */
function Resa({ linje, platser, km, riktning, horda }: { linje: Linje; platser: Klipp[]; km: number; riktning: Riktning; horda: string[] }) {
  const andel = (k: number) => `${(100 * (riktning === 'ut' ? k : linje.langdKm - k)) / linje.langdKm}%`
  return (
    <div className="ob-resa" aria-hidden style={{ '--har': andel(km) } as CSSProperties}>
      <span className="ob-resa-gjord" />
      {platser.map(k => <i key={k.id} className={horda.includes(k.id) ? 'klar' : undefined} style={{ left: andel(k.km ?? 0) }} />)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kreativ/scen-angbat.webp" alt="" />
    </div>
  )
}

function Val<V extends string>({ namn, varde, satt, val, kort }: { namn: string; varde: V; satt: (v: V) => void; val: Array<[varde: V, text: string, namn?: string, under?: string]>; kort?: boolean }) {
  return (
    <div role="group" aria-label={namn}>
      {!kort && <p>{namn}</p>}
      <div className="ob-seg">
        {val.map(([v, text, helt, under]) => <button key={v} type="button" aria-pressed={v === varde} aria-label={helt} onClick={() => satt(v)}>{under ? <span>{text}<small>{under}</small></span> : text}</button>)}
      </div>
    </div>
  )
}

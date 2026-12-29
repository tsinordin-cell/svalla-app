#!/usr/bin/env node
/**
 * hamta-obilder.mjs — hämtar ett representativt foto per ö från Wikimedia Commons.
 *
 * Bakgrunden: i september 2026 hade svalla.se noll bilder. Inte bilder som
 * misslyckades ladda — det fanns inga bildelement alls på någon ösida, och på
 * /oar hade alla 103 öar samma platshållarillustration. En destinationssajt
 * utan bilder av destinationerna saknar det besökaren tittar på först.
 *
 * Varför Commons och inte Google Places:
 *   - Fungerar utan API-nyckel och utan konto. Google Places-anropen har legat
 *     på 403 sedan 16 sep och kräver åtgärd i Google Cloud console.
 *   - Fria licenser. Google Places bildlicens kräver att bilderna visas genom
 *     deras egen komponent och begränsar cachning; Commons kräver bara att vi
 *     anger fotograf och licens, vilket vi ändå vill göra.
 *   - upload.wikimedia.org, commons.wikimedia.org och thumb.wikimedia.org låg
 *     redan i CSP:n i next.config.ts. Vägen fanns, den användes bara inte.
 *
 * Hur bilden väljs, i fallande ordning:
 *   1. Wikidata P18 — artikelns UTPEKADE huvudbild. Den är vald av en människa
 *      som skrivit om platsen, och är därför nästan alltid representativ.
 *   2. Commons-kategorin för platsen, första bilden i kategorin.
 * Fritextsökning används INTE. En sökning på "Utö" gav "Scots Pin Utö" — en
 * tall. Ett foto av fel sak är sämre än ingen bild alls, för det ser ut som
 * om vi valt det.
 *
 * Licensspärr: allt som inte är CC0, public domain eller CC BY/BY-SA avvisas.
 * Ingen bild publiceras utan fotografens namn.
 *
 *   node scripts/hamta-obilder.mjs              # hämtar och skriver filen
 *   node scripts/hamta-obilder.mjs --kontroll   # ändrar inget, faller om inaktuell
 *   node scripts/hamta-obilder.mjs --o=uto      # bara en ö, för felsökning
 *   node scripts/hamta-obilder.mjs --stada     # inga nätanrop: kör om spärrarna
 *                                                mot filen som redan finns
 *   node scripts/hamta-obilder.mjs --handplock # hämtar bara de handplockade
 *                                                bilderna och skriver in dem
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const KONTROLL = process.argv.includes('--kontroll')
const ENDAST = (process.argv.find(a => a.startsWith('--o=')) || '').slice(4)
const STADA = process.argv.includes('--stada')
const HANDPLOCK = process.argv.includes('--handplock')

const UTFIL = 'src/app/o/obilder.generated.ts'

/**
 * Wikimedia ber om en User-Agent som säger vem som anropar och hur man når dem.
 * Anrop utan den blockeras. https://meta.wikimedia.org/wiki/User-Agent_policy
 */
const UA = { 'User-Agent': 'Svalla/1.0 (https://svalla.se; info@svalla.se) node-fetch' }

/** Licenser vi får publicera. Allt annat avvisas, även om bilden är bra. */
const FRIA = [
  /^cc0/i, /^public domain/i, /^pd[- ]/i, /^cc[- ]by([- ]sa)?[- ]?\d/i,
  /^cc[- ]by([- ]sa)?$/i, /^attribution/i,
]

const arFri = (licens) => !!licens && FRIA.some(r => r.test(licens.trim()))

/**
 * Commons attributionsfalt ar rorigt. Namnet finns dar, men inbakat i
 * boilerplate: "No machine-readable author provided. Brion VIBBER assumed
 * (based on copyright claims)." blir "Brion VIBBER". "Unknown authorUnknown
 * author" ar samma ord dubblerat av mallen. Vi maste ange fotograf for att fa
 * publicera bilden, sa strangen ska vara lasbar for en manniska.
 */
/** Commons ger ibland http://creativecommons.org, som svarar 500. https svarar 200 (granskningen 2026-11-27). */
function stadaLicensUrl(url) {
  if (!url) return null
  return url.replace(/^http:\/\/creativecommons\.org\//, 'https://creativecommons.org/')
}

function stadaFotograf(ra) {
  if (!ra) return ''
  let n = ra.trim()
  // "No machine-readable author provided. X assumed (based on ...)" -> X
  const m = n.match(/no machine-readable author provided\.?\s*(.+?)\s*(?:assumed|~commonswiki|\(based)/i)
  if (m) n = m[1].replace(/~commonswiki.*$/i, '').trim()
  // mallen upprepar sig sjalv: "Unknown authorUnknown author"
  const halva = n.slice(0, Math.floor(n.length / 2))
  if (halva.length > 3 && n === halva + halva) n = halva
  if (/^unknown author$/i.test(n)) n = 'Okänd upphovsperson'
  // "User Tor Svensson on sv.wikipedia" -> "Tor Svensson (sv.wikipedia)"
  const u = n.match(/^user[: ]+(.+?)(?:\s+on\s+(\S+))?$/i)
  if (u) n = u[2] ? `${u[1]} (${u[2]})` : u[1]
  // Hela upphovsrättstexten i fältet: "This image was produced by me, David Castor (user:dcastor). The pictures I
  // submit … are released to the public domain …" -> "David Castor". Licensen står i eget fält och visas för sig
  // (Lilla Karlsö, full-28 k013, mall-0059; mallarnas runda 5, 2026-11-10).
  const jag = n.match(/(?:produced|taken|created|photographed|made)\s+by\s+(?:me,\s*)?(\p{Lu}[\p{L}.'-]+(?:\s+\p{Lu}[\p{L}.'-]+){0,3})/u)
  if (jag && n.length > 60) n = jag[1]
  return n.replace(/\s+/g, ' ').trim()
}

/** Ar fotot fran en arkivsamling snarare an en resenars kamera? */
function arArtal(extmetadata) {
  const ra = (extmetadata?.DateTimeOriginal?.value || extmetadata?.DateTime?.value || '')
    .replace(/<[^>]*>/g, '')
  const m = ra.match(/(1[89]\d\d|20[0-2]\d)/)
  return m ? Number(m[1]) : null
}

/** Wikimedia vill inte ha parallella anrop i hög takt. En i taget, med paus. */
const paus = (ms) => new Promise(r => setTimeout(r, ms))

/**
 * Wikimedia svarar 429 nar man gar for fort. Forsta korningen tappade hela
 * Bohuslan-uppsattningen pa det — oar som bevisligen HAR artiklar. Ett fel som
 * ser ut som "ingen bild finns" ar varre an ett som ser ut som ett fel, sa
 * 429 backar av och forsoker igen i stallet for att tolkas som tomt.
 */
async function json(url, forsok = 0) {
  const r = await fetch(url, { headers: UA })
  if (r.status === 429 || r.status === 503) {
    if (forsok >= 4) throw new Error(`HTTP ${r.status} efter ${forsok} forsok`)
    const vanta = 2000 * Math.pow(2, forsok)
    await paus(vanta)
    return json(url, forsok + 1)
  }
  if (!r.ok) throw new Error(`HTTP ${r.status} för ${url.slice(0, 80)}`)
  return r.json()
}

/** Hittar Wikidata-id för en artikel på svenska Wikipedia. */
async function wikidataId(titel) {
  const d = await json('https://sv.wikipedia.org/w/api.php?action=query&format=json&prop=pageprops'
    + '&titles=' + encodeURIComponent(titel) + '&redirects=1')
  const sida = Object.values(d.query?.pages || {})[0]
  if (!sida || sida.missing !== undefined) return null
  return sida.pageprops?.wikibase_item ?? null
}

/** P18 är egenskapen "bild" på ett Wikidata-objekt — artikelns huvudbild. */
async function p18(qid) {
  const d = await json('https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json'
    + '&entity=' + qid + '&property=P18')
  return d.claims?.P18?.[0]?.mainsnak?.datavalue?.value ?? null
}

/** Första bilden i en Commons-kategori, som reserv när P18 saknas. */
async function forstaIKategori(kategori) {
  const d = await json('https://commons.wikimedia.org/w/api.php?action=query&format=json'
    + '&list=categorymembers&cmtype=file&cmlimit=6'
    + '&cmtitle=' + encodeURIComponent('Category:' + kategori))
  const m = d.query?.categorymembers?.[0]
  return m ? m.title.replace(/^File:/, '') : null
}

/** Hämtar licens, fotograf, mått och en thumbnail-URL för en Commons-fil. */
async function filinfo(filnamn) {
  const d = await json('https://commons.wikimedia.org/w/api.php?action=query&format=json'
    + '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200'
    + '&titles=' + encodeURIComponent('File:' + filnamn))
  const sida = Object.values(d.query?.pages || {})[0]
  const ii = sida?.imageinfo?.[0]
  if (!ii) return null
  const em = ii.extmetadata || {}
  const rensa = (v) => (v?.value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
  return {
    fil: filnamn,
    url: ii.thumburl || ii.url,
    bredd: ii.thumbwidth || ii.width,
    hojd: ii.thumbheight || ii.height,
    licens: rensa(em.LicenseShortName),
    licensUrl: stadaLicensUrl(rensa(em.LicenseUrl)),
    fotograf: stadaFotograf(rensa(em.Artist)),
    ar: arArtal(em),
    beskrivningssida: ii.descriptionurl,
  }
}

/**
 * Kandidatnamn för artikeln. Ösidans `name` räcker sällan — "Utö" är en
 * grenordssida — så vi provar med kommun och region som förtydligande.
 */
/**
 * Handplockade bilder.
 *
 * P18 och kategorins första träff ger en bild som *stämmer*, men inte alltid
 * en bild någon vill resa efter. Utö fick en närbild på kvarnmaskineri, Singö
 * ett kalt vinterfält, Marstrand ett ankare framför en modern byggnad,
 * Smådalarö en hund i förgrunden. Inget av det är fel — det är bara trist, och
 * på en sida där folk väljer resmål genom att titta på bilden är trist ett
 * sämre resultat än det behöver vara.
 *
 * Varje rad här är vald genom att faktiskt titta på hela kategorin: alla fria,
 * daterade liggande bilder lades i ett kontaktark och en valdes. Licensen och
 * fotografen hämtas som vanligt från Commons — bara *vilken* fil det är står
 * här.
 *
 * Spärrarna i AVVISADE gäller fortfarande. En handplockad bild som visar sig
 * vara fel hör hemma där, inte här.
 */
const HANDPLOCKADE = {
  arholma: '1076 Arholma August 2014 - panoramio.jpg',
  // 2026-10-08: tolv öar som saknade bild. Valda ur kontaktark över hela
  // Commons-kategorin för ön; bilden visar ön själv, inte en granne.
  'aspo-blekinge': 'Gäraviken, Aspö, Karlskrona.jpg',
  asperon: 'Asperö July 2025 01.jpg',
  bjorko: 'Björkö (powi) 3.jpg',
  // 2026-12-01: Björkö i Öckerö kommun (slug bjorko-ockero). Kategorin Bohus-Björkö, hamnen sedd över vattnet.
  'bjorko-ockero': 'Björkö hamn ca 2021.jpg',
  // 2026-12-01, omgång 2: Fotö, Källö-Knippla, Hyppeln och Kalvsund. Valda ur Commons-kategorin för varje ö.
  foto: 'Fotö sedd från Hönö Klåva.jpg',
  'kallo-knippla': 'View, Källö-Knipplan, Sweden - panoramio.jpg',
  hyppeln: 'Hyppeln med belyst holme (PICT9719k).jpg',
  kalvsund: 'Björkö-widok na Kalvsund.jpg',
  // 2026-12-01, omgång 3: Malmön (Sotenäs) och Väderöarna. Valda ur Commons-kategorin Malmön, Sotenäs och ur Väderöarna-bilderna; motivet står i bildbeskrivningen.
  malmon: 'Malmön Häuser Hafen.JPG',
  vaderoarna: 'Hamnen, Väderöarna, Bohuslän.jpg',
  // 2026-12-01, omgång 4: Lyr (Orust) och Stora Nassa. Lyr: Bryggvingen vid hamnen på Lyr. Stora Nassa: Commons-kategorin Stora Nassa.
  lyr: 'Bryggvingen Lyr Äng Orust Sweden 01.jpg',
  'stora-nassa': 'Sommar på Stora Nassa.jpg',
  // 2026-12-01, omgång 5: Vinön och Arnö. Vinön: färjan M/S Sedna mellan Hampetorp och Vinön (inga andra fria bilder av ön på Commons). Arnö: Utö hus på södra Arnö.
  vinon: 'MS Sedna 02.JPG',
  arno: 'Utö hus, juli 2018b.jpg',
  // 2026-12-29, omgång 14.
  bassholmen: 'Bassholmen.jpg',
  tjornekalv: 'Tjörnekalv 01.jpg',
  'lilla-bratton': 'Lilla Brattön från nordväst.JPG',
  vidinge: 'Vidinge02.jpg',
  sparo: 'Spårö Båk IMG 8450.jpg',
  'angso-vasteras': 'Ängsö slott med parken i förgrunden.jpg',
  // 2026-12-29, omgång 13.
  gronskar: 'Grönskär February 2013 01.jpg',
  hogmarso: '154 Furusundsslipen Högmarsö.jpg',
  'trasko-storo': 'DIMG 6191 (5934442613).jpg',
  aspoja: 'Aspöja - KMB - 16001000092424.jpg',
  angeson: 'Shoreline at Ängesön, Holmöarna nature reserve.jpg',
  getteron: 'Stora Trälviken.jpg',
  vardo: 'Vårdö kyrka 2011-06-26 image01.jpg',
  sottunga: 'Sottunga view.jpg',
  // 2026-12-29, omgång 12.
  eckero: 'Visit Åland (11945959246).jpg',
  'kobba-klintar': 'Kobba klintar 2012-07-04 image46.jpg',
  rodhamn: 'Rödhamn 2011-08-06 image110.jpg',
  aston: 'Skeppshamn 6.JPG',
  'ekeron-munson': 'Ekebyhovs slott 2012.jpg',
  faringso: 'Svartsjö slott August 2012 03.jpg',
  helgo: 'Kaggeholms slott 3.jpg',
  'karlshamns-kastell': '0440Karlshamns kastell.jpg',
  dragso: 'Brändaholm, kolonistugor.jpg',
  halso: 'Hälsö Island, Northern Archipelago, Gothenburg - panoramio - Alexey Komarov.jpg',
  groto: 'Väg på Grötö.JPG',
  kokar: 'Kökar Hafen 1.JPG',
  foglo: 'Degerby Föglö lotsstugan 2022-06-28.jpg',
  kumlinge: 'Kumlinge, Åland Islands - panoramio (9).jpg',
  brando: 'RoyLindmanBrändöBH.JPG',
  lappo: 'Lappo gästhamn.jpg',
  jurmo: 'Jurmo panorama.jpg',
  baro: 'Bärö hamn, Kumlinge, Åland.jpg',
  // 2026-12-29, omgång 11.
  hallo: 'Hållö fyr 1.jpg',
  hasslo: 'Hasslö fiske.jpg',
  'hasselo-vastervik': 'Hasselö - eiland (7418854244).jpg',
  sydkoster: 'Sillsalteriet Sibirien at the harbour of Långegärde, 17.08.2016.jpg',
  skafto: 'Fiskebäckskil 03.jpg',
  'sandon-lulea': 'Klubbviken Lulea2.JPG',
  hinderson: 'Hindersön - KMB - 16000300022549.jpg',
  brandoskar: 'Old fishing huts at Brändöskär.JPG',
  'pite-ronnskar': 'Pite Ronnskar.jpg',
  'stora-fjaderagg': 'Stora Fjäderägg July 2023 03.jpg',
  bramon: 'Brämön - KMB - 16000300022994.jpg',
  alnon: 'Spikarna Alnö.JPG',
  rano: 'Rånö 20250802 10.jpg',
  alo: 'Ålö Stora Sand och SAT 20250805 01.jpg',
  ladna: 'DIMG 6196 (5935011362).jpg',
  siarofortet: 'Siarofortet20040717-2.JPG',
  tjocko: 'Tjockö fyr.jpg',
  ridon: 'Ridö gård Mälaren 02.jpg',
  haradskar: 'Häradskär hamn.jpg',
  utlangan: 'Utsikt från Urlängans fyr.jpg',
  karon: 'Ronnebyfjärden.jpg',
  tjurko: 'Tjurkö Herrgårdsviken 4208.jpg',
  nordkoster: 'Huts at the Västra Bryggan, Nordkoster, 17.08.2016.jpg',
  haron: 'Härön June 2026 03.jpg',
  'stor-rabben': 'Stor Rabben.jpg',
  rataskar: 'Rataskär fyr båk lots.jpg',
  eggegrund: 'Eggegrund48EsbjHillberg.jpg',
  vato: 'Cloudberry fotosafari 2011-HM-DSC 6062.jpg',
  stavsudda: 'Stavsudda1.JPG',
  'stora-kalholmen': 'Stora Kalholmen 2003-07-16 09.JPG',
  varmdo: 'Fredriksborgs fästning.jpg',
  lovon: 'Drottningholm Palace (by Pudelek) 1.jpg',
  elba: 'Elba restaurangen.JPG',
  femore: 'Femöre naturreservat panorama vid Femörefortet.jpg',
  ungskar: 'Ungskär - KMB - 16000700000299.jpg',
  langoren: 'Långören - KMB - 16000700000310.jpg',
  'kungsholmen-karlskrona': 'Kungsholms fort - donjon.JPG',
  handelop: 'Händelöp - panoramio - Jan Walldén (2).jpg',
  tjarno: 'Tjärnö marinbiologiska laboratorium 01.JPG',
  salto: 'Saltö Sweden 01.png',
  rosso: 'Rossö Hamn.jpg',
  reso: 'Lexö på Resö (front).jpg',
  hamburgo: 'Tanum Hamburgsunds kapell BBR id 2130000000304 IMG 8232.JPG',
  ursholmen: 'Ursholmen lighthouses and houses.jpg',
  // 2026-12-01, omgång 6: Flatön, Malön och Ängön (en sida). Ängön och färjeläget sett från Fruvik.
  flaton: 'Uddevalla Ängöleden Ängön and ferry Malin seen from Fruvik 01.jpg',
  // 2026-12-01, omgång 7: Otterön (ön sedd från vattnet, kategori Otterön) och Älgön (kategori Älgöns naturreservat).
  otteron: 'Ottero.JPG',
  algon: 'Älgön från öst.JPG',
  // 2026-12-01, omgång 8: Högbonden sedd från väster och Aludden på Seskarö (båda i öns kategori på Commons).
  hogbonden: 'Högbonden.jpg',
  seskaro: 'Seskaro Aludden.jpg',
  // 2026-12-01, omgång 9: Torsö (bron till Torsö, kategori Torsö), Fångö (flygbild från Riksantikvarieämbetet, motiv Fångö) och Norrbyskär (kägelbanan).
  torso: 'Torsöbron.JPG',
  fango: 'Fångö - KMB - 16000300022257.jpg',
  norrbyskar: 'Kägelbanan Norrbyskär 01.JPG',
  'bla-jungfrun': '0047Blå Jungfruns nationalpark.jpg',
  djuro: 'DIMG 1020 (6001707836).jpg',
  dyron: 'Stora Dyrön July 2023 04.jpg',
  ekno: 'Eknö brygga.jpg',
  galo: 'Gålö.jpg',
  'gotska-sandon': 'Bredsandsudde Gotska Sandön.jpg',
  graddo: 'Gräddö Marina (14568186667).jpg',
  morko: 'Mörkö kyrka 2021.jpg',
  vaddo: 'Rönnskärs udde 5.jpg',
  ingaro: 'Ingarö varv.jpg',
  ingmarso: 'Ingsmarsö2.jpg',
  kymmendo: 'Kymmendö2010b.jpg',
  marstrand: 'Marstrand 32-1 RA 10157700320001 IMG 9631.jpg',
  'pater-noster': '150810-1 Pater Noster Marstrand.JPG',
  rindo: 'Oskar Fredrikson - panoramio.jpg',
  singo: 'NZ7 0575 (52270337265).jpg',
  smadalaro: 'Smådalarö, 2016z.jpg',
  uto: 'Utö Rävstaviken September 2012 02.jpg',
  // 2026-11-17: Gräsö och Örskär, nya ösidor. Bägge bilderna granskade med ögonen: inga människor.
  graso: 'Gräsö1801.jpg',
  orskar: 'Uppland Örskär Lighthouse (14164387552).jpg',
  // 2026-11-17: Harstena, flygfoto 1991 från Riksantikvarieämbetet. Granskad med ögonen: inga människor.
  harstena: 'Harstena - KMB - 16000300022260.jpg',
  // 2026-11-17: Ringsö (flygfoto 1997, RAÄ) och Stendörren. Bägge granskade med ögonen: inga människor.
  ringso: 'Ringsö - KMB - 16000700011323.jpg',
  stendorren: 'Stendörrens naturreservat utsikt över skärgården.jpg',
  // 2026-11-17: Gränsö (2007). Granskad med ögonen: inga människor.
  granso: 'Gränsö - panoramio.jpg',
  // 2026-11-17: flygfoton 1994 från Riksantikvarieämbetet. Granskade med ögonen: inga människor.
  smaskar: 'Småskären - KMB - 16000300023835.jpg',
  sandskar: 'Sandskär - KMB - 16000300023797.jpg',
  maloren: 'Malören - KMB - 16000300023810.jpg',
  // 2026-11-19: 24 öar som saknade bild. Valda ur sv.wikipedias artikelbilder, Commons-kategorin
  // och Commons-sökning, och granskade med ögonen i kontaktark: bilden visar ön (eller, för
  // Misterhults skärgård, Furön i reservatet; för Hästholmen och Ytterön, utsikten mot Ytterön),
  // inga personer i bild, fri licens. Rågö kontrollerad mot koordinaterna (57.86 N, 16.73 E, Tjust).
  arkosund: 'Arkösund.jpg',
  furon: 'Furo lotsstuga.jpg',
  misterhult: 'Furon.JPG',
  runno: 'Runnö 1.jpg',
  limon: 'Limön23.JPG',
  agon: 'Agöhamn21500001410679.jpg',
  kuggorarna: 'Kuggörarna.jpg',
  rodkallen: 'Rödkallen.jpg',
  'hallands-vadero': '0133Hallands Väderö naturreservat.jpg',
  nidingen: 'Nidingen.jpg',
  vendelso: 'Vendelsö 2011 - Från havet.jpg',
  'djuro-nationalpark': 'Utsikt mot Timmerholmarna Djurö.jpg',
  brommo: 'Brommö från Torsö.JPG',
  luro: 'Skulptur lurö.jpg',
  kallandso: 'Läckö slott, den 13 juli 2006, bild 1.JPG',
  utklippan: 'Kustbilder för LST Utklippan345.jpg',
  tarno: 'Tarno2.JPG',
  'hastholmen-ytteron': 'Senoren - Gåsefjärden - Ytterön.JPG',
  'stora-karlso': 'Excursion to Stora Karlsö.jpg',
  furilden: 'Abandoned limestone quarry on Furilden Gotland 1.jpg',
  asunden: 'Asunden 02.jpg',
  langviksskaret: 'Hummelskär-Söderö.jpg',
  rago: '0012Rågö.jpg',
  sturko: 'Sturkö kyrka Exteriör 005.jpg',
}

/**
 * Manuellt avvisade träffar.
 *
 * Bakgrunden: hämtaren kördes, 91 öar fick ett foto, och allt såg rätt ut i
 * loggen — fri licens, namngiven fotograf, modernt årtal. Först när alla 91
 * bilderna lades bredvid varandra och någon faktiskt tittade på dem syntes
 * att fem av dem inte föreställde det de påstod. En spärr som bara läser
 * metadata kan inte se vad bilden visar. Därför finns den här listan, och
 * därför ska ett nytt urval alltid granskas med ögonen innan det publiceras.
 *
 * Varje rad säger vad som var fel. Raderna får inte tas bort utan att någon
 * har tittat på den nya bilden.
 */
/**
 * En rad i AVVISADE gäller den fil som avvisades. Har ön sedan fått en
 * handplockad fil som någon tittat på, är det den som gäller. Därför jämförs
 * filnamnet: AVVISADE spärrar allt UTOM den handplockade filen.
 */
function arHandplockad(slug, b) {
  const fil = HANDPLOCKADE[slug]
  if (!fil || !b?.kalla) return false
  const ur = decodeURIComponent(b.kalla.split('/File:').pop() || '').replace(/_/g, ' ')
  return ur === fil
}

const AVVISADE = {
  vaddo: 'Väddö och Häverö skeppslag.jpg är en konturkarta, inte ett foto',
  morko: 'Mörkö location.png är en lägeskarta, inte ett foto',
  graddo: 'närbild på blommor; filnamnet anger dessutom Fejan, inte Gräddö',
  galo: 'svartvitt arkivfoto — Commons saknar datum, så årtalsspärren släppte igenom det',
  langskar: 'samma fil som storskar (D810 0321); vilken ö bilden visar går inte att avgöra',
  storskar: 'samma fil som langskar (D810 0321); vilken ö bilden visar går inte att avgöra',
}

/**
 * Originalfil till miniatyr på 1280 px. När originalet är litet svarar Commons API med
 * originalets egen adress (upload.wikimedia.org/…/Fil.jpg). Wikimedia nekar direktlänkar till
 * originalen (429, se src/lib/commonsTumme.ts), och commonsThumb kan inte byta storlek på dem:
 * 21 öar låg så till 2026-12-25. Miniatyren finns även för små original (alla 21 provade).
 */
function miniatyr(url) {
  const m = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/)
  return m ? `https://thumb.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/1280px-${m[3]}` : url
}

/**
 * Kör spärrarna mot ett färdigt urval. Samma funktion används både efter en
 * hämtning och av --stada, så regeln finns på ett ställe.
 *
 * Dubblettspärren: två öar får aldrig dela bild. Då är minst en av dem fel,
 * och vi vet inte vilken — alltså bort med båda. Tomt är alltid tillåtet.
 */
function sallaBort(urval) {
  const kvar = {}
  const bort = []

  for (const [slug, b] of Object.entries(urval)) {
    if (AVVISADE[slug] && !arHandplockad(slug, b)) { bort.push([slug, AVVISADE[slug]]); continue }
    /**
     * Commons API:et hänger på sina egna kampanjparametrar
     * (?utm_source=commons.wikimedia.org&utm_campaign=imageinfo) på varje
     * thumburl. Bilden svarar likadant utan dem. Vi skickar inte någon annans
     * spårningsparametrar från våra sidor.
     */
    // Fotografen städas också i ett färdigt urval (--stada), inte bara vid hämtning (mallarnas runda 5).
    kvar[slug] = { ...b, fotograf: stadaFotograf(b.fotograf), licensUrl: stadaLicensUrl(b.licensUrl), url: miniatyr((b.url || '').split('?')[0]) }
  }

  const perUrl = {}
  for (const [slug, b] of Object.entries(kvar)) {
    const nyckel = (b.url || '').split('?')[0]
    ;(perUrl[nyckel] = perUrl[nyckel] || []).push(slug)
  }
  for (const [nyckel, slugs] of Object.entries(perUrl)) {
    if (slugs.length < 2) continue
    for (const slug of slugs) {
      delete kvar[slug]
      bort.push([slug, `delade bild med ${slugs.filter(s => s !== slug).join(', ')} (${nyckel.split('/').pop()})`])
    }
  }

  return { kvar, bort }
}

function kandidater(o) {
  const n = o.name
  const ut = [n]
  if (o.region === 'bohuslan') ut.push(`${n}, Bohuslän`, `${n} (ö)`)
  else ut.push(`${n}, Stockholms skärgård`, `${n} (ö)`, `${n}ön`)
  return [...new Set(ut)]
}

/** Läser slug, namn och region ur datafilerna utan att importera TypeScript. */
function lasOar() {
  const oar = []
  for (const fil of ['src/app/o/island-data.ts', 'src/app/o/bohuslan-data.ts']) {
    const rader = readFileSync(resolve(ROT, fil), 'utf8').split('\n')
    let nu = null
    for (const rad of rader) {
      const s = rad.match(/^\s{4}slug:\s*'([^']+)'/)
      if (s) { nu = { slug: s[1] }; oar.push(nu); continue }
      if (!nu) continue
      const n = rad.match(/^\s{4}name:\s*'([^']+)'/)
      if (n && !nu.name) nu.name = n[1]
      const r = rad.match(/^\s{4}region:\s*'([^']+)'/)
      if (r && !nu.region) nu.region = r[1]
    }
  }
  return oar.filter(o => o.name)
}

const oar = lasOar().filter(o => !ENDAST || o.slug === ENDAST)

const resultat = {}
const utan = []
let avvisadLicens = 0

/**
 * --stada gör inga nätanrop. Den läser urvalet som redan ligger i filen och
 * kör bara spärrarna mot det. Skälet: en omhämtning är ~100 anrop mot
 * Wikimedia och kan ge ett helt annat urval, vilket gör det omöjligt att se
 * vad just spärren ändrade.
 */
if (STADA || HANDPLOCK) {
  const nu = readFileSync(resolve(ROT, UTFIL), 'utf8')
  const i = nu.indexOf('Obild> = ') + 'Obild> = '.length
  const j = nu.indexOf('\n\n/** Öar med')
  Object.assign(resultat, JSON.parse(nu.slice(i, j)))
  console.log(`läste ${Object.keys(resultat).length} öar ur ${UTFIL}.\n`)
}

/**
 * --handplock hämtar bara de filer som står i HANDPLOCKADE. Ett anrop per fil,
 * inte hundra: resten av urvalet ligger redan i filen och ska inte röras.
 */
if (HANDPLOCK) {
  for (const [slug, fil] of Object.entries(HANDPLOCKADE)) {
    try {
      const b = await filinfo(fil)
      if (!b) { console.log(`  !  ${slug.padEnd(20)} hittade inte "${fil}"`); continue }
      if (!arFri(b.licens)) { console.log(`  ✗  ${slug.padEnd(20)} avvisad licens: ${b.licens || '(okänd)'}`); continue }
      if (!b.fotograf) { console.log(`  ✗  ${slug.padEnd(20)} fotograf saknas — publiceras inte`); continue }
      resultat[slug] = {
        url: b.url, bredd: b.bredd, hojd: b.hojd, ar: b.ar ?? null,
        fotograf: b.fotograf, licens: b.licens, licensUrl: b.licensUrl,
        kalla: b.beskrivningssida,
      }
      console.log(`  ✓  ${slug.padEnd(20)} ${b.licens.padEnd(14)} ${b.fotograf.slice(0, 28).padEnd(30)} handplockad`)
    } catch (e) {
      console.warn(`  !  ${slug}: ${e.message}`)
    }
    await paus(500)
  }
}

if (!STADA && !HANDPLOCK) console.log(`Söker foto för ${oar.length} öar. Wikidata P18 först, Commons-kategori som reserv.\n`)

for (const o of ((STADA || HANDPLOCK) ? [] : oar)) {
  let bild = null
  let via = null

  // Handplockad bild vinner over bade P18 och kategorin. Se HANDPLOCKADE.
  if (HANDPLOCKADE[o.slug]) {
    try { bild = await filinfo(HANDPLOCKADE[o.slug]); via = 'handplockad' }
    catch (e) { console.warn(`  ! ${o.slug}: handplockad bild gick inte att hämta — ${e.message}`) }
  }

  for (const titel of (bild ? [] : kandidater(o))) {
    try {
      const qid = await wikidataId(titel)
      if (!qid) continue
      const fil = await p18(qid)
      if (fil) {
        bild = await filinfo(fil)
        via = `Wikidata P18 (${qid}, "${titel}")`
        /**
         * Grado fick ett svartvitt arkivfoto av en angbat fran 1910. Sant ar
         * korrekt men inte vad nagon vill se nar de valjer resmal. Ar P18 ett
         * arkivfoto, prova kategorin efter nagot modernare.
         */
        if (bild && bild.ar && bild.ar < 1995) {
          const alt = await forstaIKategori(titel)
          if (alt) {
            const b2 = await filinfo(alt)
            if (b2 && arFri(b2.licens) && b2.fotograf && (!b2.ar || b2.ar >= 1995)) {
              bild = b2
              via = `Commons-kategori "${titel}" (P18 var arkivfoto fran ${b2.ar ? '' : ''}${bild.ar || 'okant ar'})`
            }
          }
        }
        break
      }
      // Ingen P18 — prova Commons-kategorin med samma namn
      const katFil = await forstaIKategori(titel)
      if (katFil) { bild = await filinfo(katFil); via = `Commons-kategori "${titel}"`; break }
    } catch (e) {
      console.warn(`  ! ${o.slug}: ${e.message}`)
    }
    await paus(400)
  }

  if (!bild) { utan.push(o.slug); console.log(`  –  ${o.slug.padEnd(20)} ingen bild`); continue }

  if (!arFri(bild.licens)) {
    avvisadLicens++
    utan.push(o.slug)
    console.log(`  ✗  ${o.slug.padEnd(20)} avvisad licens: ${bild.licens || '(okänd)'}`)
    continue
  }
  if (!bild.fotograf) {
    utan.push(o.slug)
    console.log(`  ✗  ${o.slug.padEnd(20)} fotograf saknas — publiceras inte`)
    continue
  }

  resultat[o.slug] = {
    url: bild.url,
    bredd: bild.bredd,
    hojd: bild.hojd,
    ar: bild.ar ?? null,
    fotograf: bild.fotograf,
    licens: bild.licens,
    licensUrl: bild.licensUrl,
    kalla: bild.beskrivningssida,
  }
  console.log(`  ✓  ${o.slug.padEnd(20)} ${bild.licens.padEnd(14)} ${bild.fotograf.slice(0, 28).padEnd(30)} ${via}`)
  await paus(400)
}

const { kvar: godkanda, bort: avvisade } = sallaBort(resultat)
for (const [slug, skal] of avvisade) {
  if (!utan.includes(slug)) utan.push(slug)
  console.log(`  ✗  ${slug.padEnd(20)} spärrad: ${skal}`)
}

const innehall = `// GENERERAD AV scripts/hamta-obilder.mjs — REDIGERA INTE FÖR HAND.
//
// Ett representativt foto per ö från Wikimedia Commons, valt via Wikidatas
// P18 ("bild") där den finns och Commons-kategorin annars. Fritextsökning
// används inte: den ger fel motiv, och ett foto av fel sak är sämre än inget.
//
// Alla bilder har fri licens och namngiven fotograf. Bägge MÅSTE stå på sidan
// där bilden visas, med länk till licens och original. En samlad lista som
// säger vilken bild det gäller räcker (BilderOchFotografer, Bildkallor).

export type Obild = {
  url: string
  bredd: number
  hojd: number
  /** Fotoår enligt Commons, när det finns. Arkivbilder undviks. */
  ar: number | null
  /** Fotografens namn. Ska visas. Licensvillkor, inte artighet. */
  fotograf: string
  /** T.ex. "CC BY-SA 4.0". Ska visas. */
  licens: string
  licensUrl: string | null
  /** Bildens sida på Wikimedia Commons */
  kalla: string
}

export const OBILDER: Record<string, Obild> = ${JSON.stringify(godkanda, null, 2)}

/** Öar med ett publicerbart foto. */
export const OAR_MED_BILD = ${Object.keys(godkanda).length}
`

const utvag = resolve(ROT, UTFIL)

if (KONTROLL) {
  let nuvarande = ''
  try { nuvarande = readFileSync(utvag, 'utf8') } catch { /* saknas */ }
  if (nuvarande !== innehall) {
    console.error(
      STADA
        ? '\n✗ obilder.generated.ts innehåller något spärrarna avvisar.'
          + '\n  Kör: npm run obilder:stada  (inga nätanrop)'
        : '\n✗ obilder.generated.ts är inaktuell. Kör: node scripts/hamta-obilder.mjs',
    )
    process.exit(1)
  }
} else if (!ENDAST) {
  writeFileSync(utvag, innehall)
  console.log(`\n✓ skrev ${UTFIL}`)
}

console.log(`\n  öar med foto:  ${Object.keys(godkanda).length} av ${oar.length}`)
console.log(`  utan foto:     ${oar.length - Object.keys(godkanda).length}`)
if (avvisadLicens) console.log(`  avvisade pga licens: ${avvisadLicens}`)
if (utan.length) console.log(`\n  denna körning tog bort: ${utan.join(', ')}`)

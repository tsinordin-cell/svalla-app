#!/usr/bin/env node
/**
 * Tidtabellsvakten (2026-11-29, Toms ja: "Bygg vakten").
 *
 * Varför: giltighetsdatumen för tidtabellerna står för hand i koden, i
 * KÄLLA-raderna och i texten under dem. När en tabell gick ut märkte ingen
 * det förrän någon läste sidan (Adelsö buss 312, PR 843). Planen finns i
 * Claude-dokumentet "Plan: tidtabellerna håller sig uppdaterade", steg 1.
 *
 * Vad: läser alla KÄLLA-rader i src/ som citerar en giltighetsperiod hos ett
 * trafikbolag. För varje källa vars senast citerade period slutar inom 21
 * dagar skapas (eller uppdateras) ett kort på /team, ett kort per slutdatum.
 * Kortet säger var källan citeras och om nästa tabell för samma linje redan
 * citeras någon annanstans i koden. Dessutom körs utgangna-datum.mjs, och
 * guidemeningar med passerade datum samlas på ett eget kort.
 *
 * Vakten ÄNDRAR INGET på sajten och skriver aldrig om text. Den läser bara
 * koden och skriver kort på /team. Rättelsen görs av en människa eller Claude,
 * mot operatörens egen tabell, med förhandsvisning och Toms ja.
 *
 * Körs av .github/workflows/tidtabellsvakt.yml varje måndag.
 * Kräver SUPABASE_URL och SUPABASE_SERVICE_ROLE_KEY (samma GitHub-hemligheter
 * som hälsovakten och backupen). Inga hemligheter loggas.
 *
 *   node scripts/tidtabellsvakt.mjs --torr              # bara rapport, skriver inget
 *   node scripts/tidtabellsvakt.mjs --torr --idag=2026-12-01
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, dirname, relative, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const ROT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const DAGAR_VARSEL = 21
// Toms användar-id. Toms regel 2026-11-23: alla kort Claude skriver står på honom.
export const TOM = '9520b990-4818-45aa-88bc-c21081fdb05a'
export const DATUM_TITEL = 'DATUM: Guider med datum som har passerat eller passerar inom 21 dagar'

export const MANADER = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

// Trafikbolagens domäner. Andra källor (myndigheter, verksamheter) räknas bara
// om citatet själv säger tidtabell.
const TRAFIKDOMANER = [
  'printhuset-sthlm.se', 'waxholmsbolaget.se', 'linjetidtabeller.se', 'sl.se', 'styrsobolaget.se',
  'vasttrafik.se', 'vtstorage002.blob.core.windows.net', 'marstrandsfarja.se', 'ventrafiken.se',
  'destinationgotland.se', 'blekingetrafiken.se', 'kalmarlanstrafik.se', 'stromma.com', 'stromma.se',
]

const iso = (d) => d.toISOString().slice(0, 10)

/** Alla fullständiga datum i en text, som ISO-strängar. Datum utan år hoppas över. */
export function datumI(text) {
  const ut = []
  const ord = new RegExp(`(\\d{1,2})\\s+(${MANADER.join('|')})\\s+(20\\d\\d)`, 'gi')
  for (const m of text.matchAll(ord)) {
    ut.push(`${m[3]}-${String(MANADER.indexOf(m[2].toLowerCase()) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`)
  }
  for (const m of text.matchAll(/(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)/g)) ut.push(`${m[1]}-${m[2]}-${m[3]}`)
  for (const m of text.matchAll(/(?<!\d)(20\d\d)(\d\d)(\d\d)(?!\d)/g)) ut.push(`${m[1]}-${m[2]}-${m[3]}`)
  return ut.filter(d => /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d))
}

/**
 * Tolkar en KÄLLA-rad. Ger null om raden inte citerar en giltighetsperiod hos
 * ett trafikbolag. Bara texten inom citattecknen räknas, inte "(läst ...)".
 */
export function tolkaKallrad(rad) {
  const m = rad.match(/KÄLLA:\s*(https?:\/\/\S+)\s+—\s+(.*)$/)
  if (!m) return null
  const url = m[1]
  const citat = [...m[2].matchAll(/"([^"]*)"/g)].map(c => c[1]).join(' ')
  if (!citat) return null
  const vardnamn = (() => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } })()
  const trafik = TRAFIKDOMANER.some(d => vardnamn === d || vardnamn.endsWith(`.${d}`))
  if (!trafik && !/tidtabell/i.test(citat)) return null
  if (!/gäller|giltig|tidtabell|(?<!\d)20\d{6}\s*-\s*20\d{6}(?!\d)/i.test(citat)) return null
  const datum = datumI(citat).sort()
  if (datum.length === 0) return null
  return { url, vardnamn, start: datum[0], slut: datum[datum.length - 1] }
}

/**
 * Nyckel för "samma linje" hos tryckeriet: /wa/h11.pdf och /wa/w11.pdf är
 * Waxholmsbolagets tabell 11 i två perioder (h, s och w som prefix, MÄTT
 * 2026-11-29 i 56 adresser). Andra källor har adressen som nyckel.
 */
export function linjenyckel(url) {
  const m = url.match(/printhuset-sthlm\.se\/(wa|sl)\/[a-z](\d+[a-z]?)\.pdf/i)
  return m ? `${m[1].toLowerCase()}:${m[2].toLowerCase()}` : url
}

export function filer(katalog) {
  const ut = []
  for (const namn of readdirSync(katalog)) {
    const vag = join(katalog, namn)
    const st = statSync(vag)
    if (st.isDirectory()) ut.push(...filer(vag))
    else if (/\.(ts|tsx|mjs|js)$/.test(namn) && !/\.test\./.test(namn)) ut.push(vag)
  }
  return ut
}

/** Läser alla källrader i src/. Varje träff: { fil, rad, url, vardnamn, start, slut }. */
export function lasKallor(rot = ROT) {
  const ut = []
  for (const fil of filer(join(rot, 'src'))) {
    const rader = readFileSync(fil, 'utf8').split('\n')
    rader.forEach((text, i) => {
      if (!text.includes('KÄLLA:')) return
      const t = tolkaKallrad(text)
      if (t) ut.push({ fil: relative(rot, fil), rad: i + 1, ...t })
    })
  }
  return ut
}

/**
 * Svallas egna sista giltighetsdagar (2026-12-14, punkt 2 efter resvägssidorna).
 * Beställningsrutan (src/lib/bestallning.ts) och resvägsfakta (src/lib/resvagFakta.ts)
 * har fältet giltigTill. Efter den dagen visar beställningsrutan bara en neutral
 * uppmaning, och resvägssidan döljer pris, biljett och frågor. Det är säkert men
 * sidan blir tunnare, så vakten varnar 21 dagar innan, precis som för tabellerna.
 * Varje fält blir en egen "källa" med adressen svalla:<fil>#<ö>:<rad>.
 */
export function lasGiltigTill(rot = ROT) {
  const ut = []
  for (const fil of filer(join(rot, 'src'))) {
    const text = readFileSync(fil, 'utf8')
    if (!/giltigTill["']?\s*:\s*["']20\d\d-/.test(text)) continue
    const rader = text.split('\n')
    let o = ''
    rader.forEach((rad, i) => {
      const nyckel = rad.match(/^ {2}["']?([a-z0-9-]+)["']?\s*:\s*[[{]\s*$/)
      if (nyckel) o = nyckel[1]
      const m = rad.match(/giltigTill["']?\s*:\s*["'](20\d\d-\d\d-\d\d)["']/)
      if (!m) return
      const rel = relative(rot, fil)
      ut.push({ fil: rel, rad: i + 1, url: `svalla:${rel}#${o || '?'}:${i + 1}`, vardnamn: 'svalla (giltigTill)', start: m[1], slut: m[1], egen: true })
    })
  }
  return ut
}

/**
 * Källor vars senast citerade period slutar mellan idag och idag + dagar.
 * Källor som redan gått ut räknas inte: de citeras oftast med avsikt, till
 * exempel förra sommarens tabell som jämförelse.
 */
export function utgaende(kallor, idag, dagar = DAGAR_VARSEL) {
  const grans = iso(new Date(new Date(`${idag}T00:00:00Z`).getTime() + dagar * 86400000))
  const perUrl = new Map()
  for (const k of kallor) (perUrl.get(k.url) ?? perUrl.set(k.url, []).get(k.url)).push(k)
  const perNyckel = new Map()
  for (const k of kallor) (perNyckel.get(linjenyckel(k.url)) ?? perNyckel.set(linjenyckel(k.url), []).get(linjenyckel(k.url))).push(k)

  const ut = []
  for (const [url, rader] of perUrl) {
    const slut = rader.map(r => r.slut).sort().at(-1)
    if (slut < idag || slut > grans) continue
    const nasta = (perNyckel.get(linjenyckel(url)) || [])
      .filter(r => r.url !== url && r.start > slut)
      .sort((a, b) => a.start.localeCompare(b.start))[0] || null
    const filerna = [...new Set(rader.map(r => r.fil))]
    ut.push({ url, slut, antal: rader.length, filer: filerna, rader, nasta })
  }
  return ut.sort((a, b) => a.slut.localeCompare(b.slut) || a.url.localeCompare(b.url))
}

export function tabellTitel(slut) {
  const d = new Date(`${slut}T00:00:00Z`)
  return `TIDTABELL: Tabeller som går ut ${d.getUTCDate()} ${MANADER[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** Kortets text för ett slutdatum. Bara adresser och filnamn från koden, inga tider. */
export function tabellText(slut, poster, stampel) {
  const delar = [
    `${stampel} (tidtabellsvakten): MÄTT i koden: ${poster.length} källor citerar en tabell som går ut ${slut}.`,
    'Gör så här: läs operatörens nya tabell, rätta raderna nedan mot den, förhandsvisning och Toms ja innan det går live. Vakten ändrar inget själv.',
    '',
  ]
  for (const p of poster) {
    if (p.url.startsWith('svalla:')) {
      const traff = p.url.match(/^svalla:(.+)#([^:]+):\d+$/)
      const fil = traff?.[1] ?? p.filer[0]
      const o = traff?.[2] ?? '?'
      const foljd = /resvagFakta/.test(fil)
        ? 'Efter den dagen döljs pris, biljett och vanliga frågor på resvägssidan'
        : /bestallning/.test(fil)
          ? 'Efter den dagen visar beställningsrutan bara en uppmaning att kontrollera hos operatören'
          : 'Efter den dagen visas uppgiften inte längre'
      delar.push(`- ${fil} rad ${p.rader[0].rad} (${o}): giltigTill ${p.slut}. ${foljd}. Mät om mot operatörens nya tabell, uppdatera uppgifterna och flytta giltigTill.`)
      continue
    }
    const var_ = p.filer.map(f => {
      const nr = p.rader.filter(r => r.fil === f).map(r => r.rad)
      return `${f} (rad ${nr.slice(0, 8).join(', ')}${nr.length > 8 ? ` och ${nr.length - 8} till` : ''})`
    }).join('; ')
    const nasta = p.nasta
      ? `Nästa tabell för samma linje citeras redan: ${p.nasta.url} (${p.nasta.start} till ${p.nasta.slut}) i ${p.nasta.fil}.`
      : 'Ingen nästa tabell för samma linje citeras i koden.'
    delar.push(`- ${p.url}: ${p.antal} rader. ${var_}. ${nasta}`)
  }
  return delar.join('\n')
}

function guidedatum(idag) {
  try {
    const ut = execFileSync(process.execPath, [join(ROT, 'scripts/utgangna-datum.mjs'), `--dagar=${DAGAR_VARSEL}`, `--idag=${idag}`], { encoding: 'utf8' })
    const m = ut.match(/(\d+) meningar i (\d+) guider\./)
    return { antal: m ? Number(m[1]) : 0, guider: m ? Number(m[2]) : 0, rapport: ut.trim() }
  } catch (e) {
    return { antal: 0, guider: 0, rapport: '', fel: e instanceof Error ? e.message : String(e) }
  }
}

export async function supabase(vag, init = {}) {
  const url = process.env.SUPABASE_URL
  const nyckel = process.env.SUPABASE_SERVICE_ROLE_KEY
  const r = await fetch(`${url}/rest/v1/${vag}`, {
    ...init,
    headers: { apikey: nyckel, authorization: `Bearer ${nyckel}`, 'content-type': 'application/json', prefer: 'return=representation', ...(init.headers || {}) },
  })
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`)
  return r.json()
}

/** Skapar kortet, eller uppdaterar texten på ett öppet kort med samma titel. */
export async function skrivKort({ titel, text, prioritet, forfaller }) {
  const oppna = await supabase(`team_tasks?select=id&title=eq.${encodeURIComponent(titel)}&status=neq.done`)
  if (oppna.length > 0) {
    await supabase(`team_tasks?id=eq.${oppna[0].id}`, { method: 'PATCH', body: JSON.stringify({ description: text, updated_at: new Date().toISOString() }) })
    return 'uppdaterat'
  }
  await supabase('team_tasks', {
    method: 'POST',
    body: JSON.stringify({ title: titel, description: text, status: 'todo', priority: prioritet, due_date: forfaller, created_by: TOM, assignee_id: TOM }),
  })
  return 'skapat'
}

export function stampel() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', hour12: false }).slice(0, 16)
}

async function main() {
  const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1]
  const torr = process.argv.includes('--torr')
  const idag = arg('idag') || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date())

  const kallor = [...lasKallor(), ...lasGiltigTill()]
  const poster = utgaende(kallor, idag)
  const perSlut = new Map()
  for (const p of poster) (perSlut.get(p.slut) ?? perSlut.set(p.slut, []).get(p.slut)).push(p)
  const guider = guidedatum(idag)

  console.log(`Tidtabellsvakten ${idag}: ${kallor.length} källrader med giltighetsperiod. ${poster.length} källor går ut inom ${DAGAR_VARSEL} dagar, fördelat på ${perSlut.size} slutdatum. Guider: ${guider.antal} meningar i ${guider.guider} guider.`)
  const kort = []
  for (const [slut, p] of perSlut) {
    const dagarKvar = Math.round((new Date(`${slut}T00:00:00Z`) - new Date(`${idag}T00:00:00Z`)) / 86400000)
    kort.push({ titel: tabellTitel(slut), text: tabellText(slut, p, stampel()), prioritet: dagarKvar <= 7 ? 'high' : 'normal', forfaller: slut })
  }
  if (guider.antal > 0) {
    kort.push({
      titel: DATUM_TITEL,
      text: `${stampel()} (tidtabellsvakten): MÄTT med scripts/utgangna-datum.mjs --dagar=${DAGAR_VARSEL}: ${guider.antal} meningar i ${guider.guider} guider har datum som har passerat eller passerar inom ${DAGAR_VARSEL} dagar, skrivna som om de låg framåt. Skriv om dem mot källan. Vakten ändrar inget själv.\n\n${guider.rapport.slice(0, 6000)}`,
      prioritet: 'normal',
      forfaller: null,
    })
  }
  for (const k of kort) console.log(`\n== ${k.titel}\n${k.text}`)

  if (torr) { console.log('\nTorrkörning: inga kort skrivna.'); return }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Samma mönster som hälsovakten: ett rött kryss i GitHub betyder att något
    // behöver göras och att kortet inte kunde skrivas.
    if (kort.length > 0) { console.error('\nKorten kunde inte skrivas: SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY saknas i GitHub.'); process.exit(1) }
    console.log('Inget att varna för. Kort kontrolleras inte, eftersom Supabase-hemligheterna saknas i GitHub.')
    return
  }
  for (const k of kort) console.log(`${k.titel}: ${await skrivKort(k)}`)
  if (guider.antal === 0) {
    const oppna = await supabase(`team_tasks?select=id,description&title=eq.${encodeURIComponent(DATUM_TITEL)}&status=neq.done`)
    for (const k of oppna) {
      await supabase(`team_tasks?id=eq.${k.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done', description: `${stampel()} (tidtabellsvakten): KLART. MÄTT: inga guidemeningar med passerade datum.\n${k.description ?? ''}` }) })
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(e => { console.error(e instanceof Error ? e.message : String(e)); process.exit(1) })
}

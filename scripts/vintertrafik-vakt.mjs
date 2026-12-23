#!/usr/bin/env node
/**
 * Vintertrafikvakten. Samlar båt- och färjestörningar på ett kort på /team.
 *
 * Läser SL:s öppna störnings-API (ingen nyckel) för transportslagen SHIP och
 * FERRY, inklusive meddelanden som publiceras framåt i tiden. Vakten ändrar
 * inget på sajten. Tom står som skapare när kortet skapas, via skrivKort.
 *
 * Redan sedda ärenden sparas på en egen rad längst ner. Den raden kortas
 * inte bort när loggen når 8 000 tecken, så ett gammalt ärende inte kommer
 * tillbaka som nytt. En ändrad text, eller en ny version med samma text,
 * skrivs som en uppdatering. Meddelanden utan ärendenummer jämförs var för
 * sig, med en kort igenkänning av innehållet.
 *
 * Är kortet markerat klart skrivs nya rader på samma kort, och markeringen
 * får stå kvar. Då blir det inget andra kort, och den gamla loggen ligger
 * kvar. skrivKort används bara när inget kort finns, så de andra vakterna
 * påverkas inte.
 *
 * Finns inget kort och inga meddelanden skapas inget kort.
 *
 *   node scripts/vintertrafik-vakt.mjs --torr
 *   node scripts/vintertrafik-vakt.mjs --fil=prov.json --torr
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { skrivKort, stampel, supabase } from './tidtabellsvakt.mjs'

export const SL_URL = 'https://deviations.integration.sl.se/v1/messages?transport_mode=SHIP&transport_mode=FERRY&future=true'
export const TITEL = 'VINTERTRAFIK: störningar i båttrafiken, insamling'
export const MAX = 8000

const TIDIGARE = 'Tidigare körningar:'
const KANDA = 'Kända ärenden:'
const INSTRUKTION = 'Källan är trafikbolagets eget meddelande. Tiderna på raden är publicering, från och till, alltså när meddelandet är publicerat. Vakten ändrar inget på sajten. Gör så här: läs meddelandet, och om det gäller en ö på sajten och varar mer än någon dag, notera det här så att vi kan visa det på ösidan när den delen är byggd.'
// Linjelistan lästes 18 december 2026 mot transport.integration.sl.se, utan nyckel.
// Vägverket (myndighet 6): fyra FERRY. Waxholmsbolaget (8): 39 SHIP.
// SL (1): fem SHIP, ingen FERRY. Trafikverket (74): tåg, ingen färja.
// Roslagens sjötrafik (632): inga linjer. Västtrafiks API och Trafikverkets
// trafikinfo svarade 401 utan nyckel, så de är inte med.
const TACKNING = [
  `Täckning: Vakten läser SL:s öppna störnings-API, utan nyckel, och ber om båt (SHIP) och färja (FERRY), även meddelanden som publiceras framåt i tiden. Bara det svaret samlas här. Adressen är ${SL_URL}.`,
  'Täckning: Linjelistan lästes 18 december 2026. Waxholmsbolaget har 39 båtlinjer, de numrerade och även Cinderellabåt och Emelie. SL har fem egna båtlinjer: 8, 80, 82 Djurgårdsfärjan, 84 och 89. Färjor hos myndigheten Vägverket är fyra, alla FERRY: Östanå-Ljusterö, Vaxholm-Rindö, Rindö-Värmdö och Adelsö-Munsö. Trafikverket har tåg i samma lista, inte färjor. Roslagens sjötrafik har inga linjer där just nu.',
  'Täckning: Saknas: Västtrafik, deras API kräver inloggning. Trafikverkets egen trafikinfo kräver en nyckel. Vägfärjor utanför de fyra, till exempel Furusund-Yxlan, ingår inte.',
].join('\n')
const IGENKANNING = 'Igenkänning: Raderna under är ärenden vakten redan har sett. De ligger kvar när loggen kortas, så att samma störning inte kommer tillbaka som ny. Får en rad inte plats står numret ändå kvar här.'
const KLART_RAD = 'Kortet är markerat klart. Vakten skriver vidare på samma kort och låter markeringen stå, så att loggen inte delas på två kort.'

function norm(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim()
}

function svensk(m) {
  const varianter = Array.isArray(m?.message_variants) ? m.message_variants : []
  return varianter.find(x => x?.language === 'sv') ?? varianter[0] ?? {}
}

function arendeId(m) {
  const id = m?.deviation_case_id
  if (id == null || id === '') return null
  return String(id)
}

function lasVersion(m) {
  const v = m?.version
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return Number(v)
  return null
}

/** Kort igenkänning av det vi visar. Versionen ingår inte, så en ny version med samma text syns som just det. */
export function innehallHash(m) {
  const v = svensk(m)
  const grund = {
    header: norm(v.header),
    details: norm(v.details),
    alias: norm(v.scope_alias),
    lank: norm(v.weblink),
    linjer: (m?.scope?.lines ?? []).map(l => [norm(l.group_of_lines), norm(l.designation), norm(l.name), norm(l.transport_mode)].join('|')).sort(),
    bryggor: (m?.scope?.stop_areas ?? []).map(s => norm(s?.name)).filter(Boolean).sort(),
    fran: m?.publish?.from ?? '',
    till: m?.publish?.upto ?? '',
  }
  return createHash('sha256').update(JSON.stringify(grund)).digest('hex').slice(0, 10)
}

function sortera(meddelanden) {
  return [...(meddelanden ?? [])].sort((a, b) => {
    const tid = String(a?.publish?.from ?? '').localeCompare(String(b?.publish?.from ?? ''))
    if (tid) return tid
    return String(arendeId(a) ?? '').localeCompare(String(arendeId(b) ?? ''), undefined, { numeric: true })
  })
}

/** "2026-11-29T16:00:00+01:00" -> "29 nov 16:00", i svensk tid. */
export function svTid(iso) {
  if (!iso) return '?'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '?'
  const f = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
  return f.format(d).replace('.', '').replace(' kl', '')
}

function linjeEtikett(m) {
  const linjer = (m?.scope?.lines ?? []).map(l => {
    const gruppad = [l?.group_of_lines, l?.designation].map(norm).filter(Boolean).join(' ')
    return gruppad || norm(l?.name)
  }).filter(Boolean)
  return [...new Set(linjer)].join(', ')
}

function arendeMarkning(m, opt = {}) {
  const id = arendeId(m)
  const version = lasVersion(m)
  if (!id) return `(ärende saknas, igenkänning ${innehallHash(m)})`
  const delar = [`ärende ${id}`]
  if (version != null) delar.push(`version ${version}`)
  if (opt.tidigareVersion != null && opt.tidigareVersion !== version) delar.push(`tidigare version ${opt.tidigareVersion}`)
  if (opt.textAndrad && (opt.tidigareVersion == null || opt.tidigareVersion === version)) delar.push('texten är ändrad')
  return `(${delar.join(', ')})`
}

/** Ett meddelande ur SL:s svar till en rad på kortet. Tar bara det svenska. */
export function rad(m, opt = {}) {
  if (opt.baraVersion) return `- Uppdatering. Texten är densamma. ${arendeMarkning(m, opt)}`
  const v = svensk(m)
  const bryggor = [...new Set((m?.scope?.stop_areas ?? []).map(s => norm(s?.name)).filter(Boolean))]
  const inledning = opt.uppdatering ? '- Uppdatering. ' : '- '
  const delar = [
    `${inledning}[${linjeEtikett(m) || norm(v.scope_alias) || 'okänd linje'}] ${norm(v.header) || '(rubrik saknas)'}.`,
    `Publicering: ${svTid(m?.publish?.from)} till ${svTid(m?.publish?.upto)}.`,
  ]
  if (bryggor.length) delar.push(`Bryggor: ${bryggor.join(', ')}.`)
  const detaljer = norm(v.details)
  if (detaljer) delar.push(`Trafikbolaget skriver: "${detaljer.slice(0, 300)}${detaljer.length > 300 ? '…' : ''}"`)
  if (v.weblink) delar.push(`Länk: ${norm(v.weblink)}`)
  delar.push(arendeMarkning(m, opt))
  return delar.join(' ')
}

/** Läser igenkänningsraden, och ärendenummer som redan står i äldre kort utan den raden. */
export function lasKanda(text) {
  const map = new Map()
  const t = String(text ?? '')
  for (const raden of t.split('\n')) {
    const s = raden.trim()
    if (!s.startsWith(KANDA)) continue
    for (const del of s.slice(KANDA.length).trim().split(/\s+/)) {
      if (!del) continue
      const utan = del.match(/^u:([0-9a-f]+)$/)
      if (utan) {
        map.set(`u:${utan[1]}`, { utanId: true, hash: utan[1], version: null })
        continue
      }
      const med = del.match(/^(\d+)(?:@(\d+))?(?:#([0-9a-f]+))?$/)
      if (!med) continue
      map.set(med[1], { utanId: false, version: med[2] != null ? Number(med[2]) : null, hash: med[3] ?? null })
    }
  }
  for (const m of t.matchAll(/\(ärende (\d+)(?:, version (\d+))?/g)) {
    const id = m[1]
    const ver = m[2] != null ? Number(m[2]) : null
    const cur = map.get(id)
    if (!cur) map.set(id, { utanId: false, version: ver, hash: null })
    else if (!cur.utanId && cur.hash == null && ver != null && (cur.version == null || ver > cur.version)) cur.version = ver
  }
  for (const m of t.matchAll(/\(ärende saknas, igenkänning ([0-9a-f]+)\)/g)) {
    const key = `u:${m[1]}`
    if (!map.has(key)) map.set(key, { utanId: true, hash: m[1], version: null })
  }
  return map
}

function innehallSyns(m, text) {
  const id = arendeId(m)
  if (!id) return false
  const v = svensk(m)
  const header = norm(v.header).slice(0, 60)
  const detalj = norm(v.details).slice(0, 160)
  const traff = String(text ?? '').split('\n').find(r => r.includes(`(ärende ${id}`))
  if (!traff) return false
  if (header && !traff.includes(header)) return false
  if (detalj && !String(text).includes(detalj)) return false
  return true
}

/**
 * Delar svaret i nya ärenden, ändrad text och ny version med samma text.
 * Kartan behåller ärenden som inte längre finns i svaret.
 */
export function klassa(meddelanden, tidigareText) {
  const text = String(tidigareText ?? '')
  const nasta = lasKanda(text)
  const nyaM = []
  const uppdateringar = []
  const sammaVersion = []
  for (const m of sortera(meddelanden)) {
    const hash = innehallHash(m)
    const version = lasVersion(m)
    const id = arendeId(m)
    if (!id) {
      const key = `u:${hash}`
      if (nasta.has(key)) continue
      nasta.set(key, { utanId: true, hash, version: null })
      nyaM.push(m)
      continue
    }
    const prev = nasta.get(id)
    if (!prev || prev.utanId) {
      nasta.set(id, { utanId: false, version, hash })
      nyaM.push(m)
      continue
    }
    const sammaHash = prev.hash != null && prev.hash === hash
    const syns = prev.hash == null && innehallSyns(m, text)
    const versionAndrad = prev.version != null && version != null && version !== prev.version
    if ((prev.hash != null && prev.hash !== hash) || (prev.hash == null && !syns)) {
      const tidigareVersion = prev.version
      nasta.set(id, { utanId: false, version: version ?? prev.version, hash })
      uppdateringar.push({ m, tidigareVersion })
      continue
    }
    if (versionAndrad && (sammaHash || syns)) {
      nasta.set(id, { utanId: false, version, hash })
      sammaVersion.push({ m, tidigareVersion: prev.version })
      continue
    }
    nasta.set(id, { utanId: false, version: version ?? prev.version, hash })
  }
  return { nya: nyaM, uppdateringar, sammaVersion, nasta }
}

/** Meddelanden vars ärende inte redan är känt. */
export function nya(meddelanden, tidigareText) {
  return klassa(meddelanden, tidigareText).nya
}

export function skaSkriva(meddelanden, tidigareText) {
  const b = klassa(meddelanden, tidigareText)
  return b.nya.length + b.uppdateringar.length + b.sammaVersion.length > 0
}

function formateraKanda(kanda, medVersion, medHash) {
  const ids = []
  const utan = []
  for (const [key, post] of kanda) {
    if (post.utanId) {
      if (post.hash) utan.push(`u:${post.hash}`)
      continue
    }
    let s = key
    if (medVersion && post.version != null) s += `@${post.version}`
    if (medHash && post.hash) s += `#${post.hash}`
    ids.push(s)
  }
  ids.sort((a, b) => Number(a.split(/[@#]/)[0]) - Number(b.split(/[@#]/)[0]))
  utan.sort()
  return [...ids, ...utan].join(' ')
}

function indexBlock(kanda, budget) {
  const varianter = [
    [true, true],
    [true, false],
    [false, false],
  ]
  let vald = ''
  for (const [medVersion, medHash] of varianter) {
    vald = `${IGENKANNING}\n${KANDA} ${formateraKanda(kanda, medVersion, medHash)}`.trim()
    if (vald.length <= budget) return vald
  }
  return vald
}

function montera(stam, rader, loggRader, index) {
  const huvud = [...stam, ...(rader.length ? [rader.join('\n')] : [])].join('\n\n').trim()
  const logg = loggRader.join('\n').trim()
  const delar = []
  if (huvud) delar.push(huvud)
  if (logg) delar.push(`${TIDIGARE}\n${logg}`)
  delar.push(index)
  return delar.join('\n\n')
}

/** Förra körningens text, utan rubriker som bara ska stå en gång. */
export function gammalLogg(tidigareText) {
  const t = String(tidigareText ?? '').trim()
  if (!t) return ''
  return t.split('\n').filter(r => {
    const s = r.trim()
    if (s === TIDIGARE) return false
    if (s.startsWith(INSTRUKTION)) return false
    if (s.startsWith('Täckning:')) return false
    if (s.startsWith('Igenkänning:')) return false
    if (s.startsWith(KANDA)) return false
    if (s.startsWith('Kortet är markerat klart.')) return false
    return true
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

function sammanfatta(beslut) {
  const delar = []
  if (beslut.nya.length === 1) delar.push('1 nytt meddelande')
  else if (beslut.nya.length) delar.push(`${beslut.nya.length} nya meddelanden`)
  if (beslut.uppdateringar.length === 1) delar.push('1 uppdatering')
  else if (beslut.uppdateringar.length) delar.push(`${beslut.uppdateringar.length} uppdateringar`)
  if (beslut.sammaVersion.length === 1) delar.push('1 ny version med samma text')
  else if (beslut.sammaVersion.length) delar.push(`${beslut.sammaVersion.length} nya versioner med samma text`)
  if (!delar.length) return 'Inget nytt sedan förra körningen.'
  return `${delar.join(' och ')} sedan förra körningen.`
}

/** Kortets text. Igenkänningsraden lämnas hel när loggen kortas. */
export function kortText(meddelanden, tidigareText, nu, extra = {}) {
  const beslut = klassa(meddelanden, tidigareText)
  const stam = [
    `${nu} (vintertrafikvakten): MÄTT i SL:s öppna störningsdata. ${sammanfatta(beslut)}`,
    TACKNING,
    INSTRUKTION,
  ]
  if (extra.lamnaKlar) stam.push(KLART_RAD)
  const rader = [
    ...beslut.nya.map(m => rad(m)),
    ...beslut.uppdateringar.map(u => rad(u.m, { uppdatering: true, textAndrad: true, tidigareVersion: u.tidigareVersion })),
    ...beslut.sammaVersion.map(u => rad(u.m, { baraVersion: true, tidigareVersion: u.tidigareVersion })),
  ]
  let logg = gammalLogg(tidigareText) ? gammalLogg(tidigareText).split('\n') : []
  let kvar = rader.slice()
  let index = indexBlock(beslut.nasta, MAX)
  while (logg.length && montera(stam, kvar, logg, index).length > MAX) logg.pop()
  while (kvar.length && montera(stam, kvar, logg, index).length > MAX) kvar.shift()
  let text = montera(stam, kvar, logg, index)
  if (text.length <= MAX) return text
  const stamText = stam.join('\n\n').trim()
  index = indexBlock(beslut.nasta, Math.max(1, MAX - stamText.length - 2))
  text = montera(stam, [], [], index)
  return text
}

/**
 * Vilket kort som ska bära loggen. Listan ska vara nyast först.
 * Ett klart kort uppdateras på plats. Status skickas inte med.
 */
export function malForSkrivning(kort) {
  const lista = Array.isArray(kort) ? kort : []
  const oppna = lista.filter(k => k && k.status !== 'done')
  if (oppna[0]) return { handling: 'uppdatera', id: oppna[0].id, behallStatus: oppna[0].status ?? null }
  if (lista[0]) return { handling: 'uppdatera', id: lista[0].id, behallStatus: 'done' }
  return { handling: 'skapa', id: null, behallStatus: null }
}

/** Synlig text från kortet vi skriver på, plus igenkänning från alla kort med samma titel. */
export function tidigareTillKort(kort, malId) {
  const lista = Array.isArray(kort) ? kort : []
  const kanda = lasKanda(lista.map(k => k?.description ?? '').join('\n'))
  const mal = lista.find(k => k?.id === malId) ?? lista[0]
  const utanIndex = String(mal?.description ?? '').split('\n').filter(r => !r.trim().startsWith(KANDA)).join('\n').trim()
  const index = formateraKanda(kanda, true, true)
  if (!index) return utanIndex
  return `${utanIndex}\n${KANDA} ${index}`.trim()
}

export function korplan(meddelanden, kort) {
  const mal = malForSkrivning(kort)
  const tidigare = Array.isArray(kort) && kort.length ? tidigareTillKort(kort, mal.id) : ''
  if (!skaSkriva(meddelanden, tidigare)) return { skriv: false, handling: 'hoppa', id: mal.id, behallStatus: mal.behallStatus }
  return { skriv: true, handling: mal.handling, id: mal.id, behallStatus: mal.behallStatus }
}

/** Det som skickas vid uppdatering. Status finns inte med, så en klar-markering står kvar. */
export function uppdateringskropp(text, nuIso) {
  return { description: text, updated_at: nuIso }
}

async function hamta() {
  const r = await fetch(SL_URL, { headers: { accept: 'application/json' } })
  if (!r.ok) throw new Error(`SL:s störnings-API svarade ${r.status}`)
  const data = await r.json()
  if (!Array.isArray(data)) throw new Error('SL:s störnings-API svarade inte med en lista')
  return data
}

async function spara(mal, text) {
  if (mal.handling === 'skapa') return skrivKort({ titel: TITEL, text, prioritet: 'normal', forfaller: null })
  await supabase(`team_tasks?id=eq.${mal.id}`, {
    method: 'PATCH',
    body: JSON.stringify(uppdateringskropp(text, new Date().toISOString())),
  })
  return mal.behallStatus === 'done' ? 'uppdaterat, fortfarande klart' : 'uppdaterat'
}

async function main() {
  const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1]
  const torr = process.argv.includes('--torr')
  const fil = arg('fil')
  const meddelanden = fil ? JSON.parse(readFileSync(fil, 'utf8')) : await hamta()
  if (!Array.isArray(meddelanden)) throw new Error('Störningsdatan är inte en lista')
  const kanSkriva = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
  let kort = []
  if (kanSkriva) {
    const svar = await supabase(`team_tasks?select=id,description,status,updated_at&title=eq.${encodeURIComponent(TITEL)}&order=updated_at.desc`)
    kort = Array.isArray(svar) ? svar : []
  }
  const mal = malForSkrivning(kort)
  const tidigare = kort.length ? tidigareTillKort(kort, mal.id) : ''
  const beslut = klassa(meddelanden, tidigare)
  console.log(`== ${TITEL}: ${meddelanden.length} meddelanden i SL:s data, ${beslut.nya.length} nya, ${beslut.uppdateringar.length} med ändrad text, ${beslut.sammaVersion.length} med ny version och samma text.`)
  if (!skaSkriva(meddelanden, tidigare)) {
    console.log(kort.length
      ? 'Inget nytt sedan förra körningen: kortet lämnas som det är.'
      : 'Inga meddelanden och inget kort sedan tidigare: inget kort skapas.')
    return
  }
  const text = kortText(meddelanden, tidigare, stampel(), { lamnaKlar: mal.handling === 'uppdatera' && mal.behallStatus === 'done' })
  console.log(text)
  if (text.length > MAX) console.log(`\nVarning: kortet är ${text.length} tecken. Igenkänningen är kvar i sin helhet, så kortet fick bli längre än ${MAX}.`)
  if (torr) { console.log('\nTorrkörning: inget kort skrivet.'); return }
  if (!kanSkriva) {
    console.error('Kortet kunde inte skrivas: SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY saknas i GitHub.')
    process.exit(1)
  }
  console.log(`${TITEL}: ${await spara(mal, text)}`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(e => { console.error(e instanceof Error ? e.message : String(e)); process.exit(1) })
}

#!/usr/bin/env node
/**
 * Trafiklab-larmet (2026-11-29, Toms "Ja, båda": Trafiklab som larm).
 *
 * Steg 4 i planen "Plan: tidtabellerna håller sig uppdaterade". Läser
 * Samtrafikens GTFS Regional (statisk data, nyckel TRAFIKLAB_KEY) och jämför
 * flödets trafikdagar med perioderna som sajten citerar i sina KÄLLA-rader.
 * Larmet ÄNDRAR INGET på sajten. Det skriver bara ett kort per flöde på /team
 * när flödet och sajten inte stämmer, med Tom som skapare och ansvarig.
 *
 * Tre slags fynd per linje, bara inom flödets horisont (i dag till flödets
 * sista trafikdag):
 *   1. Flödet har turer på dagar som ingen citerad period på sajten täcker.
 *   2. Sajten citerar en period med trafik, men flödet har inga turer då.
 *   3. Flödet har en linje som sajten inte citerar alls (bara för bolag där
 *      sajten citerar linjerna en och en).
 *
 *   node scripts/trafiklab-larm.mjs --larm --flode=sl --katalog=gtfs --torr
 *   node scripts/trafiklab-larm.mjs --utforska --katalog=gtfs
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { createInterface } from 'node:readline'
import { readFileSync } from 'node:fs'
import { MANADER, filer, linjenyckel, skrivKort, stampel, supabase } from './tidtabellsvakt.mjs'

/** Delar en CSV-rad, med citattecken enligt GTFS. */
export function csvRad(rad) {
  const ut = []
  let falt = ''
  let inom = false
  for (let i = 0; i < rad.length; i++) {
    const c = rad[i]
    if (inom) {
      if (c === '"' && rad[i + 1] === '"') { falt += '"'; i++ }
      else if (c === '"') inom = false
      else falt += c
    } else if (c === '"') inom = true
    else if (c === ',') { ut.push(falt); falt = '' }
    else falt += c
  }
  ut.push(falt)
  return ut
}

/** Läser en GTFS-fil rad för rad och anropar fn med ett objekt per rad. */
export async function lasGtfs(fil, fn) {
  if (!existsSync(fil)) return false
  const rl = createInterface({ input: createReadStream(fil), crlfDelay: Infinity })
  let rubrik = null
  for await (const r of rl) {
    if (!r) continue
    const v = csvRad(r)
    if (!rubrik) { rubrik = v.map(x => x.replace(/^\uFEFF/, '').trim()); continue }
    const o = {}
    rubrik.forEach((k, i) => { o[k] = v[i] ?? '' })
    fn(o)
  }
  return true
}

const BATTYPER = new Set(['4', '1000', '1200'])
const isoAv = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`

const csvFalt = (v) => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v)
function skrivCsv(fil, rader) {
  if (rader.length === 0) { writeFileSync(fil, ''); return }
  const k = Object.keys(rader[0])
  writeFileSync(fil, [k.join(','), ...rader.map(r => k.map(x => csvFalt(r[x] ?? '')).join(','))].join('\n') + '\n')
}

async function utforska(katalog, ut) {
  const bolag = new Map()
  await lasGtfs(join(katalog, 'agency.txt'), a => bolag.set(a.agency_id, { namn: a.agency_name, linjer: 0, typer: new Map() }))
  const linjer = new Map()
  await lasGtfs(join(katalog, 'routes.txt'), r => {
    linjer.set(r.route_id, r)
    const b = bolag.get(r.agency_id)
    if (b) { b.linjer++; b.typer.set(r.route_type, (b.typer.get(r.route_type) || 0) + 1) }
  })

  const fi = []
  await lasGtfs(join(katalog, 'feed_info.txt'), f => fi.push(f))
  console.log('feed_info:', fi.map(f => `${f.feed_publisher_name} ${f.feed_version || ''} ${f.feed_start_date || ''}-${f.feed_end_date || ''}`).join(' | ') || '(saknas)')
  console.log(`\n${bolag.size} bolag i agency.txt, ${linjer.size} linjer i routes.txt.\n`)
  for (const [id, b] of [...bolag].sort((x, y) => x[1].namn.localeCompare(y[1].namn, 'sv'))) {
    const typer = [...b.typer].map(([t, n]) => `${t}:${n}`).join(' ')
    console.log(`${id}\t${b.namn}\t${b.linjer} linjer\t${typer}`)
  }

  // Trafikdagar per service_id, för båtlinjernas datumspann.
  const dagar = new Map()
  const lagg = (s, d) => { const x = dagar.get(s) || { min: d, max: d, n: 0 }; if (d < x.min) x.min = d; if (d > x.max) x.max = d; x.n++; dagar.set(s, x) }
  const harKalender = await lasGtfs(join(katalog, 'calendar.txt'), c => { lagg(c.service_id, c.start_date); lagg(c.service_id, c.end_date) })
  const harDatum = await lasGtfs(join(katalog, 'calendar_dates.txt'), c => { if (c.exception_type === '1') lagg(c.service_id, c.date) })
  console.log(`\ncalendar.txt ${harKalender ? 'finns' : 'saknas'}, calendar_dates.txt ${harDatum ? 'finns' : 'saknas'}.`)

  const batTurer = new Map()
  const turRader = []
  await lasGtfs(join(katalog, 'trips.txt'), t => {
    const r = linjer.get(t.route_id)
    if (!r || !BATTYPER.has(r.route_type)) return
    turRader.push(t)
    const x = batTurer.get(t.route_id) || { turer: 0, min: '99999999', max: '00000000' }
    x.turer++
    const s = dagar.get(t.service_id)
    if (s) { if (s.min < x.min) x.min = s.min; if (s.max > x.max) x.max = s.max }
    batTurer.set(t.route_id, x)
  })

  console.log(`\nBåtlinjer (route_type 4, 1000, 1200): ${batTurer.size}\n`)
  const rader = [...batTurer].map(([id, x]) => {
    const r = linjer.get(id)
    return { bolag: bolag.get(r.agency_id)?.namn || r.agency_id, kort: r.route_short_name, lang: r.route_long_name, typ: r.route_type, ...x }
  }).sort((a, b) => a.bolag.localeCompare(b.bolag, 'sv') || a.kort.localeCompare(b.kort, 'sv', { numeric: true }))
  for (const r of rader) {
    console.log(`${r.bolag}\t${r.kort}\t${r.lang}\ttyp ${r.typ}\t${r.turer} turer\t${r.min === '99999999' ? '?' : isoAv(r.min)} till ${r.max === '00000000' ? '?' : isoAv(r.max)}`)
  }

  // Hållplatser på båtturerna: en exempeltur per linje, och en delmängd att spara.
  const batTurId = new Set(turRader.map(t => t.trip_id))
  const tiderRader = []
  await lasGtfs(join(katalog, 'stop_times.txt'), st => { if (batTurId.has(st.trip_id)) tiderRader.push(st) })
  const hpId = new Set(tiderRader.map(r => r.stop_id))
  const hpRader = []
  const hpNamn = new Map()
  await lasGtfs(join(katalog, 'stops.txt'), h => {
    if (hpId.has(h.stop_id) || hpId.has(h.parent_station)) { hpRader.push(h); hpNamn.set(h.stop_id, h.stop_name) }
  })
  console.log(`\n${tiderRader.length} hållplatstider på ${batTurId.size} båtturer, ${hpRader.length} hållplatser.\n`)
  const perTur = new Map()
  for (const r of tiderRader) (perTur.get(r.trip_id) ?? perTur.set(r.trip_id, []).get(r.trip_id)).push(r)
  const sett = new Set()
  for (const t of turRader) {
    if (sett.has(t.route_id)) continue
    sett.add(t.route_id)
    const r = linjer.get(t.route_id)
    const st = (perTur.get(t.trip_id) || []).sort((a, b) => Number(a.stop_sequence) - Number(b.stop_sequence))
    console.log(`${bolag.get(r.agency_id)?.namn || r.agency_id} ${r.route_short_name}: ${st.map(x => `${hpNamn.get(x.stop_id) || x.stop_id} ${x.departure_time.slice(0, 5)}`).join(' – ')}`)
  }

  if (ut) {
    mkdirSync(ut, { recursive: true })
    const linjeId = new Set(turRader.map(t => t.route_id))
    const tjanst = new Set(turRader.map(t => t.service_id))
    const agRader = []
    await lasGtfs(join(katalog, 'agency.txt'), a => agRader.push(a))
    const kal = []; await lasGtfs(join(katalog, 'calendar.txt'), c => { if (tjanst.has(c.service_id)) kal.push(c) })
    const kd = []; await lasGtfs(join(katalog, 'calendar_dates.txt'), c => { if (tjanst.has(c.service_id)) kd.push(c) })
    skrivCsv(join(ut, 'agency.txt'), agRader)
    skrivCsv(join(ut, 'routes.txt'), [...linjer.values()].filter(r => linjeId.has(r.route_id)))
    skrivCsv(join(ut, 'trips.txt'), turRader)
    skrivCsv(join(ut, 'stop_times.txt'), tiderRader)
    skrivCsv(join(ut, 'stops.txt'), hpRader)
    skrivCsv(join(ut, 'calendar.txt'), kal)
    skrivCsv(join(ut, 'calendar_dates.txt'), kd)
    skrivCsv(join(ut, 'feed_info.txt'), fi)
    console.log(`\nDelmängd för båtlinjerna sparad i ${ut}.`)
  }
}


// ---------------------------------------------------------------- jämförelsen

const ROT = new URL('..', import.meta.url).pathname
const MAN = MANADER.join('|')
const manad = (m) => String(MANADER.indexOf(m.toLowerCase()) + 1).padStart(2, '0')
const tva = (d) => String(d).padStart(2, '0')

/** Alla datumintervall i ett citat, som { start, slut } i ISO-form. */
export function perioderI(citat) {
  const ut = []
  const full = new RegExp(`(\\d{1,2})\\s+(${MAN})\\s+(20\\d\\d)\\s*[–-]\\s*(\\d{1,2})\\s+(${MAN})\\s+(20\\d\\d)`, 'gi')
  for (const m of citat.matchAll(full)) ut.push({ start: `${m[3]}-${manad(m[2])}-${tva(m[1])}`, slut: `${m[6]}-${manad(m[5])}-${tva(m[4])}` })
  // "17 augusti – 12 december 2026": året står bara efter slutdatumet.
  const kort = new RegExp(`(\\d{1,2})\\s+(${MAN})\\s*[–-]\\s*(\\d{1,2})\\s+(${MAN})\\s+(20\\d\\d)`, 'gi')
  for (const m of citat.matchAll(kort)) {
    const ar = Number(m[5])
    const startAr = Number(manad(m[2])) > Number(manad(m[4])) ? ar - 1 : ar
    const p = { start: `${startAr}-${manad(m[2])}-${tva(m[1])}`, slut: `${ar}-${manad(m[4])}-${tva(m[3])}` }
    if (!ut.some(x => x.slut === p.slut && x.start === p.start)) ut.push(p)
  }
  for (const m of citat.matchAll(/(?<!\d)(20\d\d-\d\d-\d\d)\s*(?:-|–|till)\s*(20\d\d-\d\d-\d\d)(?!\d)/g)) ut.push({ start: m[1], slut: m[2] })
  for (const m of citat.matchAll(/(?<!\d)(20\d\d)(\d\d)(\d\d)\s*-\s*(20\d\d)(\d\d)(\d\d)(?!\d)/g)) {
    ut.push({ start: `${m[1]}-${m[2]}-${m[3]}`, slut: `${m[4]}-${m[5]}-${m[6]}` })
  }
  return ut.filter(p => p.start <= p.slut)
}

/** Linjenyckeln för en källa: wa:12, sl:80 eller vt:<linje-id>. Null om källan inte är en linje. */
export function sajtnyckel(url) {
  const n = linjenyckel(url)
  if (n !== url) return n
  const vt = url.match(/vasttrafik\.se\/reseplanering\/tidtabeller\/linje\/(\d+)/)
  return vt ? `vt:${vt[1]}` : null
}

/** Delar texten efter KÄLLA: i en del per adress, med citaten som står efter den. */
export function kalldelar(text) {
  const adresser = [...text.matchAll(/https?:\/\/[^\s;,"<>)]+/g)]
  return adresser.map((a, i) => {
    const slut = i + 1 < adresser.length ? adresser[i + 1].index : text.length
    const del = text.slice(a.index + a[0].length, slut)
    return { url: a[0], citat: [...del.matchAll(/"([^"]*)"/g)].map(c => c[1]).join(' ') }
  })
}

/** Sajtens citerade perioder per linje: Map nyckel -> [{ start, slut, fil, rad }]. */
export function sajtensPerioder(rot = ROT) {
  const ut = new Map()
  for (const fil of filer(join(rot, 'src'))) {
    readFileSync(fil, 'utf8').split('\n').forEach((text, i) => {
      const k = text.indexOf('KÄLLA:')
      if (k < 0) return
      // En KÄLLA-rad kan ha flera adresser. Citaten hör till adressen före dem.
      for (const { url, citat } of kalldelar(text.slice(k + 6))) {
        const nyckel = sajtnyckel(url)
        if (!nyckel) continue
        const lista = ut.get(nyckel) ?? ut.set(nyckel, []).get(nyckel)
        for (const p of perioderI(citat)) lista.push({ ...p, fil: relative(rot, fil), rad: i + 1 })
      }
    })
  }
  return ut
}

/**
 * Vilka linjer i varje flöde som jämförs. val(route, bolagsnamn) ger
 * sajtnyckeln eller null. helaBolaget(nyckel) är sant för bolag där sajten
 * citerar linjerna en och en och alla linjerna finns i flödet: då rapporteras
 * både flödeslinjer som sajten inte citerar och sajtlinjer som flödet saknar.
 */
export const FLODEN = {
  sl: {
    namn: 'SL-flödet (Waxholmsbolaget och SL:s pendelbåtar)',
    val: (r, bolag) => {
      if (!BATTYPER.has(r.route_type)) return null
      if (/waxholmsbolaget/i.test(bolag)) return `wa:${r.route_short_name.toLowerCase()}`
      if (/storstockholms lokaltrafik/i.test(bolag)) return `sl:${r.route_short_name.toLowerCase()}`
      return null
    },
    helaBolaget: (n) => n.startsWith('wa:'),
  },
  vt: {
    namn: 'Västtrafik-flödet (båtar och färjor)',
    val: (r) => BATTYPER.has(r.route_type) ? `vt:${r.route_id}` : null,
    helaBolaget: () => false,
  },
}

const dagMs = 86400000
const isoDag = (t) => new Date(t).toISOString().slice(0, 10)
const tidAv = (iso) => Date.parse(`${iso}T00:00:00Z`)
const VECKA = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** Flödets riktiga trafikdagar per linje, ur calendar och calendar_dates. */
export async function trafikdagar(katalog, val) {
  const bolag = new Map()
  await lasGtfs(join(katalog, 'agency.txt'), a => bolag.set(a.agency_id, a.agency_name))
  const linjer = new Map()
  await lasGtfs(join(katalog, 'routes.txt'), r => {
    const n = val(r, bolag.get(r.agency_id) || '')
    if (n) linjer.set(r.route_id, { nyckel: n, kort: r.route_short_name, lang: r.route_long_name, bolag: bolag.get(r.agency_id) || r.agency_id })
  })
  const tjanster = new Map()
  await lasGtfs(join(katalog, 'trips.txt'), t => {
    const l = linjer.get(t.route_id)
    if (l) (tjanster.get(t.service_id) ?? tjanster.set(t.service_id, new Set()).get(t.service_id)).add(l.nyckel)
  })
  const dagar = new Map()
  const lagg = (s, d) => (dagar.get(s) ?? dagar.set(s, new Set()).get(s)).add(d)
  await lasGtfs(join(katalog, 'calendar.txt'), c => {
    if (!tjanster.has(c.service_id)) return
    for (let t = tidAv(isoAv(c.start_date)); t <= tidAv(isoAv(c.end_date)); t += dagMs) {
      if (c[VECKA[new Date(t).getUTCDay()]] === '1') lagg(c.service_id, isoDag(t))
    }
  })
  await lasGtfs(join(katalog, 'calendar_dates.txt'), c => {
    if (!tjanster.has(c.service_id)) return
    const d = isoAv(c.date)
    if (c.exception_type === '1') lagg(c.service_id, d)
    else if (c.exception_type === '2') dagar.get(c.service_id)?.delete(d)
  })
  const perLinje = new Map()
  let sista = ''
  for (const [s, nycklar] of tjanster) {
    for (const d of dagar.get(s) || []) {
      if (d > sista) sista = d
      for (const n of nycklar) (perLinje.get(n) ?? perLinje.set(n, new Set()).get(n)).add(d)
    }
  }
  const info = new Map()
  for (const l of linjer.values()) if (!info.has(l.nyckel)) info.set(l.nyckel, l)
  return { perLinje, info, sista }
}

/** Sammanhängande dagar ur en sorterad lista, som [{ start, slut, dagar }]. */
function spann(dagarLista) {
  const ut = []
  for (const d of dagarLista) {
    const sist = ut[ut.length - 1]
    // Upp till sex dagar utan trafik räknas som samma spann (veckodagslinjer).
    if (sist && tidAv(d) - tidAv(sist.slut) <= 7 * dagMs) { sist.slut = d; sist.dagar++ }
    else ut.push({ start: d, slut: d, dagar: 1 })
  }
  return ut
}

/** Jämför flödet med sajten. Ger en lista fynd, utan att skriva något. */
export function jamfor({ sajt, flode, idag, helaBolaget }) {
  const { perLinje, info, sista } = flode
  const fynd = []
  if (!sista || sista < idag) return fynd
  const nycklar = new Set([...info.keys(), ...[...sajt.keys()].filter(helaBolaget)])
  const utanPeriod = []
  for (const n of [...nycklar].sort((a, b) => a.localeCompare(b, 'sv', { numeric: true }))) {
    const flodesdagar = [...(perLinje.get(n) || [])].filter(d => d >= idag && d <= sista).sort()
    const perioder = sajt.get(n) || []
    const namn = info.get(n) ? `${info.get(n).bolag} linje ${info.get(n).kort}${info.get(n).lang ? ` (${info.get(n).lang})` : ''}` : `Linje ${n}`
    if (perioder.length === 0) {
      if (sajt.has(n) && flodesdagar.length > 0) utanPeriod.push(n)
      if (flodesdagar.length > 0 && sajt.has(n) === false && helaBolaget(n)) {
        fynd.push({ typ: 3, nyckel: n, text: `${namn}: flödet har turer ${flodesdagar[0]} till ${flodesdagar[flodesdagar.length - 1]} (${flodesdagar.length} trafikdagar), men sajten citerar inte linjen i någon KÄLLA-rad.` })
      }
      continue
    }
    const tacks = (d) => perioder.some(p => p.start <= d && d <= p.slut)
    const otackta = spann(flodesdagar.filter(d => !tacks(d))).filter(s => s.dagar >= 3)
    for (const s of otackta) {
      fynd.push({ typ: 1, nyckel: n, start: s.start, text: `${namn}: flödet har turer ${s.start} till ${s.slut} (${s.dagar} trafikdagar) som ingen period på sajten täcker. Sajten citerar: ${[...new Set(perioder.map(p => `${p.start} till ${p.slut}`))].join(', ')}.` })
    }
    const sedda = new Set()
    for (const p of perioder) {
      const fran = p.start > idag ? p.start : idag
      const till = p.slut < sista ? p.slut : sista
      const k = `${fran}..${till}`
      if (sedda.has(k) || (tidAv(till) - tidAv(fran)) / dagMs < 13) continue
      sedda.add(k)
      if (!flodesdagar.some(d => d >= fran && d <= till)) {
        fynd.push({ typ: 2, nyckel: n, start: fran, text: `${namn}: sajten citerar trafik ${p.start} till ${p.slut} (${p.fil} rad ${p.rad}), men flödet har inga turer ${fran} till ${till}.` })
      }
    }
  }
  fynd.utanPeriod = utanPeriod
  return fynd
}

export const larmTitel = (flode) => `TRAFIKLAB: ${FLODEN[flode].namn} och sajten stämmer inte`

export function larmText(flode, fynd, sista, stampel) {
  const rubrik = { 1: 'Turer som sajten inte täcker', 2: 'Perioder på sajten utan turer i flödet', 3: 'Linjer som sajten inte citerar' }
  const delar = [
    `${stampel} (Trafiklab-larmet): MÄTT i Samtrafikens GTFS Regional, flödet ${flode}, som räcker till ${sista}. ${fynd.length} skillnader mot perioderna i sajtens KÄLLA-rader.`,
    'Gör så här: läs operatörens egen tabell för linjen och rätta sajten mot den, eller notera här varför skillnaden är rätt. Flödet är inte operatörens tabell, så det räcker inte som källa. Larmet ändrar inget själv.',
  ]
  for (const t of [1, 2, 3]) {
    const f = fynd.filter(x => x.typ === t)
    if (f.length) delar.push('', `${rubrik[t]}:`, ...f.map(x => `- ${x.text}`))
  }
  if (fynd.utanPeriod?.length) delar.push('', `Kan inte jämföras, för att sajten citerar linjen utan giltighetsperiod: ${fynd.utanPeriod.join(', ')}.`)
  return delar.join('\n').slice(0, 8000)
}

async function larm({ flode, katalog, idag, torr }) {
  const def = FLODEN[flode]
  if (!def) { console.error(`Okänt flöde ${flode}. Kända: ${Object.keys(FLODEN).join(', ')}`); process.exit(2) }
  const sajt = sajtensPerioder()
  const data = await trafikdagar(katalog, def.val)
  const fynd = jamfor({ sajt, flode: data, idag, helaBolaget: def.helaBolaget })
  console.log(`Trafiklab-larmet ${idag}, flödet ${flode}: ${data.perLinje.size} båtlinjer i flödet, sista trafikdag ${data.sista || '?'}. ${fynd.length} skillnader.`)
  for (const [n, l] of [...data.info].sort((a, b) => a[0].localeCompare(b[0], 'sv', { numeric: true }))) {
    const d = [...(data.perLinje.get(n) || [])].sort()
    console.log(`  ${n}\t${l.bolag}\t${l.kort}\t${l.lang}\t${d.length} dagar\t${d[0] || '?'} till ${d[d.length - 1] || '?'}\tsajten: ${(sajt.get(n) || []).length} perioder`)
  }
  const titel = larmTitel(flode)
  const text = larmText(flode, fynd, data.sista, stampel())
  console.log(`\n== ${titel}\n${text}`)
  if (torr) { console.log('\nTorrkörning: inga kort skrivna.'); return }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Kortet kunde inte skrivas: SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY saknas i GitHub.'); process.exit(1)
  }
  if (fynd.length > 0) {
    const narmast = fynd.map(f => f.start).filter(Boolean).sort()[0]
    const bradskande = narmast && (tidAv(narmast) - tidAv(idag)) / dagMs <= 14
    console.log(`${titel}: ${await skrivKort({ titel, text, prioritet: bradskande ? 'high' : 'normal', forfaller: null })}`)
  } else {
    const oppna = await supabase(`team_tasks?select=id,description&title=eq.${encodeURIComponent(titel)}&status=neq.done`)
    for (const k of oppna) {
      await supabase(`team_tasks?id=eq.${k.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done', description: `${stampel()} (Trafiklab-larmet): KLART. MÄTT: flödet och sajten stämmer.\n${k.description ?? ''}` }) })
    }
  }
}

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true] }))
if (import.meta.url === `file://${process.argv[1]}`) {
  const katalog = arg.katalog || 'gtfs'
  const idag = typeof arg.idag === 'string' ? arg.idag : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date())
  if (arg.utforska) await utforska(katalog, typeof arg.ut === 'string' ? arg.ut : null)
  else if (arg.larm) await larm({ flode: String(arg.flode || 'sl'), katalog, idag, torr: Boolean(arg.torr) })
  else { console.error('Ange --larm eller --utforska.'); process.exit(2) }
}

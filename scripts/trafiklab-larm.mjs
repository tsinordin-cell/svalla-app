#!/usr/bin/env node
/**
 * Trafiklab-larmet (2026-11-29, Toms "Ja, båda": Trafiklab som larm).
 *
 * Steg 4 i planen "Plan: tidtabellerna håller sig uppdaterade". Läser
 * Samtrafikens GTFS Sweden 3 (statisk data, nyckel TRAFIKLAB_KEY) och jämför
 * med det sajten citerar. Larmet ÄNDRAR INGET på sajten. Det skriver bara kort
 * på /team när flödet och sajten inte stämmer.
 *
 * Det här första utkastet har bara läget --utforska: det skriver ut vilka
 * bolag och båtlinjer flödet har, så att jämförelsen kan byggas på mätt data.
 * Nyckeln skrivs aldrig ut.
 *
 *   node scripts/trafiklab-larm.mjs --utforska --katalog=gtfs
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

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
    if (!rubrik) { rubrik = v.map(x => x.replace(/^﻿/, '').trim()); continue }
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

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true] }))
if (import.meta.url === `file://${process.argv[1]}`) {
  const katalog = arg.katalog || 'gtfs'
  if (arg.utforska) await utforska(katalog, typeof arg.ut === 'string' ? arg.ut : null)
  else { console.error('Ange --utforska. Jämförelsen byggs när flödet är kartlagt.'); process.exit(2) }
}

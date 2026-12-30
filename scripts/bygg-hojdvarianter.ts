#!/usr/bin/env tsx
/**
 * bygg-hojdvarianter.ts — räknar en annan väg för varje färdigräknad rutt som
 * går under en fast bro, en väg per brohöjd, och skriver dem till
 * src/lib/data/hojdvarianter.json.
 *
 * VARFÖR (2026-12-30): planeraren ska ge en väg som båten går under. Se
 * src/lib/batHojd.ts och src/lib/hojdvarianter.ts.
 *
 * SÅ HÄR RÄKNAS DET
 *   Nivåerna är de fasta broarnas höjder i registret, i stigande ordning, upp
 *   till den högsta båt som går att välja. På nivå t är varje fast bro med
 *   höjd upp till t stängd. En bro som öppnas stängs aldrig.
 *
 *   För varje nivå räknas de rutter om vars väg (den vanliga, eller varianten
 *   från en lägre nivå) går under en bro som nu är stängd. Sökningen är
 *   produktionens egen (findSeaPathWithQuality med utanFardiga). Broarna
 *   stängs när rastret laddas (src/lib/stangtForBygge.ts), därför körs varje
 *   nivå i egna processer.
 *
 *   Varje svar kontrolleras här, oberoende av sökningen: vägen får inte gå
 *   under någon stängd bro och inte under någon bro som saknas i registret.
 *   Går den det skrivs ingen fil. En bro som saknas ska läsas i sjökortet och
 *   föras in i src/lib/data/broregister.json (docs/ARBETSREGLER.md, "Ny hamn,
 *   rutt eller passage"), sedan körs skriptet igen.
 *
 *   Hittar sökningen ingen väg söks det om i en större ruta, först 30 km och
 *   sedan 60 km åt varje håll (STORRE_RUTOR). Sökningens vanliga ruta växer
 *   med avståndet mellan hamnarna, och två hamnar nära varandra på var sin
 *   sida om en stängd bro får då en ruta som vägen runt inte ryms i. MÄTT
 *   2026-12-30 av en oberoende granskning: Grisslehamn till Grisslehamn
 *   västra (840 m isär) fick ingen väg med Singöbron stängd, fast vägen runt
 *   Singö är 33,5 km. Först när den största rutan också är tom sparas null,
 *   och då säger planeraren att vi inte hittar någon väg.
 *
 * KÖR
 *   npx tsx scripts/bygg-hojdvarianter.ts            # räknar och skriver filen (flera minuter)
 *   npx tsx scripts/bygg-hojdvarianter.ts --kontroll # faller om filen är räknad på ett annat underlag
 *   npx tsx scripts/bygg-hojdvarianter.ts --som-rutter=<fil> # skriver varianterna som en ruttfil
 *
 * Den sista är till för handkontrollerna i docs/ARBETSREGLER.md, som läser en
 * ruttfil: kör dem med --fil=<fil> så prövas varianterna mot bryggor och
 * tillträdesförbud på samma sätt som de vanliga rutterna.
 *
 * Filen ska räknas om när rutterna, broregistret, brokartan eller något i
 * ruttunderlaget ändras. Testet i src/lib/hojdvarianter.test.ts fäller bygget
 * annars.
 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STANGT } from '../src/lib/stangtForBygge'
import { BROAR, arFastBro, brodelar, broarLangsRutt, type Bro } from '../src/lib/broar'
import { HOJDSTEG, kravdHojdM } from '../src/lib/batHojd'
import { ruttunderlag } from './ruttunderlag'

const HAR = dirname(fileURLToPath(import.meta.url))
const DATA = join(HAR, '..', 'src', 'lib', 'data')
const UTFIL = join(DATA, 'hojdvarianter.json')
const PROCESSER = 4
/** Sökrutans marginal i rutor (25 m) när den vanliga sökningen inte hittar någon väg: 30 km, sedan 60 km. */
const STORRE_RUTOR = [1200, 2400]

type Vag = Array<[number, number]>
type Rutt = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; validated: boolean; waypoints?: number[][] }
type Steg = { over: number; vag: number[][] | null }

const hash = (fil: string): string => createHash('sha256').update(readFileSync(join(DATA, fil))).digest('hex')

/** Allt varianterna är räknade på. Ändras något av det ska filen räknas om. */
export function hojdunderlag(): Record<string, string> {
  const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: unknown[] }).routes
  return {
    ...ruttunderlag(),
    'broregister.json': hash('broregister.json'),
    'broar-i-kartan.json': hash('broar-i-kartan.json'),
    'precomputed-routes.json (routes)': createHash('sha256').update(JSON.stringify(rutter)).digest('hex'),
  }
}

/** De fasta broarnas höjder, stigande och utan dubbletter. */
export function nivaer(): number[] {
  // En bro som den högsta valbara båten går under behöver aldrig stängas.
  const hogst = kravdHojdM(Math.max(...Object.values(HOJDSTEG).map(s => s.max)))
  return [...new Set(BROAR.filter(b => arFastBro(b) && b.segelfriHojdM != null && b.segelfriHojdM < hogst).map(b => b.segelfriHojdM!))].sort((a, b) => a - b)
}

const stangdPa = (bro: Bro, niva: number): boolean =>
  arFastBro(bro) && (bro.segelfriHojdM == null || bro.segelfriHojdM <= niva)

/** Första bron på vägen som är stängd på nivån, eller null. */
function stangdBroPa(vag: Vag, niva: number): string | null {
  for (const t of broarLangsRutt(vag)) if (t.bro && stangdPa(t.bro, niva)) return t.bro.namn
  return null
}

/** Broar på vägen som saknas i registret, som "lat, lng". */
function oregistreradePa(vag: Vag): string[] {
  return broarLangsRutt(vag).filter(t => t.bro === null).map(t => `${t.lat.toFixed(4)}, ${t.lng.toFixed(4)}`)
}

// ── ARBETAREN: en nivå, en del av rutterna, i en egen process ─────────────
/**
 * Stänger de fasta broar som är för låga på nivån. Ska köras INNAN
 * landMask.ts laddas: rastret läser listan en gång, när det byggs.
 * En punkt var femte meter längs varje stängd brodel: rutorna är 25 m, så
 * ingen ruta under bron blir över.
 */
export function stangBroar(niva: number): void {
  for (const d of brodelar()) {
    if (!d.bro || !stangdPa(d.bro, niva)) continue
    for (let j = 0; j + 3 < d.p.length; j += 2) {
      const lat1 = d.p[j]!, lng1 = d.p[j + 1]!, lat2 = d.p[j + 2]!, lng2 = d.p[j + 3]!
      const m = Math.hypot((lat2 - lat1) * 111_320, (lng2 - lng1) * 111_320 * Math.cos((lat1 * Math.PI) / 180))
      const n = Math.max(1, Math.ceil(m / 5))
      for (let i = 0; i <= n; i++) STANGT.punkter.push([lat1 + ((lat2 - lat1) * i) / n, lng1 + ((lng2 - lng1) * i) / n])
    }
  }
}

type Sok = (lat1: number, lng1: number, lat2: number, lng2: number, val: { utanFardiga: true; marginal?: number }) => { path: Vag | null }

/** Vägen mellan två bryggor med produktionens sökning, och i större ruta när den vanliga är tom. */
export function sokVag(sok: Sok, from: [number, number], to: [number, number]): Vag | null {
  let vag = sok(from[0], from[1], to[0], to[1], { utanFardiga: true }).path
  // Avståndet i rutor, så som sökningen själv räknar sin ruta (marginal = rutor / avstånd).
  const rutor = Math.max(1, Math.abs(from[0] - to[0]) * 111_320 / 25, Math.abs(from[1] - to[1]) * 111_320 * Math.cos((from[0] * Math.PI) / 180) / 25)
  for (const storre of STORRE_RUTOR) {
    if (vag) break
    vag = sok(from[0], from[1], to[0], to[1], { utanFardiga: true, marginal: storre / rutor }).path
  }
  return vag
}

async function arbetare(niva: number, infil: string, utfil: string): Promise<void> {
  stangBroar(niva)
  const { findSeaPathWithQuality } = await import('../src/lib/seaPathfinder')
  const rutter = JSON.parse(readFileSync(infil, 'utf8')) as Array<{ id: string; from: [number, number]; to: [number, number] }>
  const ut: Record<string, number[][] | null> = {}
  for (const r of rutter) {
    const vag = sokVag(findSeaPathWithQuality, r.from, r.to)
    ut[r.id] = vag ? vag.map(([a, b]) => [a, b]) : null
  }
  writeFileSync(utfil, JSON.stringify(ut))
}

function kor(args: string[]): Promise<void> {
  return new Promise((klar, fel) => {
    const p = spawn('npx', ['tsx', fileURLToPath(import.meta.url), ...args], { stdio: ['ignore', 'ignore', 'inherit'] })
    p.on('exit', kod => (kod === 0 ? klar() : fel(new Error(`arbetaren slutade med kod ${kod}: ${args.join(' ')}`))))
  })
}

// ── HUVUDPROCESSEN ────────────────────────────────────────────────────────
async function bygg(): Promise<void> {
  const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: Rutt[] }).routes
    .filter(r => r.validated && r.waypoints && r.waypoints.length >= 2)
  const nu = new Map<string, Vag | null>(rutter.map(r => [r.id, r.waypoints!.map(q => [q[0]!, q[1]!] as [number, number])]))
  const steg = new Map<string, Steg[]>()
  const mapp = mkdtempSync(join(tmpdir(), 'svalla-hojd-'))
  const saknas = new Map<string, string[]>()
  for (const niva of nivaer()) {
    const om = rutter.filter(r => { const v = nu.get(r.id); return v != null && stangdBroPa(v, niva) !== null })
    if (om.length === 0) { console.log(`nivå ${niva} m: inga rutter berörs`); continue }
    const delar = Array.from({ length: Math.min(PROCESSER, om.length) }, (_, k) => om.filter((_, i) => i % PROCESSER === k))
    await Promise.all(delar.map((del, k) => {
      writeFileSync(join(mapp, `in-${niva}-${k}.json`), JSON.stringify(del.map(r => ({ id: r.id, from: [r.from.lat, r.from.lng], to: [r.to.lat, r.to.lng] }))))
      return kor(['--arbetare', `--niva=${niva}`, `--in=${join(mapp, `in-${niva}-${k}.json`)}`, `--ut=${join(mapp, `ut-${niva}-${k}.json`)}`])
    }))
    let utanVag = 0
    for (let k = 0; k < delar.length; k++) {
      const svar = JSON.parse(readFileSync(join(mapp, `ut-${niva}-${k}.json`), 'utf8')) as Record<string, number[][] | null>
      for (const r of delar[k]!) {
        const vag = svar[r.id]
        if (vag === undefined) throw new Error(`nivå ${niva}: inget svar för ${r.id}`)
        if (vag) {
          const fel = stangdBroPa(vag as Vag, niva)
          if (fel) throw new Error(`nivå ${niva}: den nya vägen för ${r.id} går under ${fel}. Stängningen håller inte, filen skrivs inte.`)
          for (const plats of oregistreradePa(vag as Vag)) saknas.set(plats, [...(saknas.get(plats) ?? []), `${r.id} (nivå ${niva})`])
        } else utanVag++
        nu.set(r.id, vag as Vag | null)
        const lista = steg.get(r.id) ?? []
        lista.push({ over: niva, vag })
        steg.set(r.id, lista)
      }
    }
    console.log(`nivå ${niva} m: ${om.length} rutter räknade om, ${utanVag} utan väg`)
  }
  rmSync(mapp, { recursive: true, force: true })
  if (saknas.size > 0) {
    for (const [plats, ids] of saknas) console.error(`bro som saknas i registret vid ${plats}: ${ids.length} varianter, till exempel ${ids.slice(0, 3).join(', ')}`)
    throw new Error(`${saknas.size} ställen där en variant går under en bro som saknas i registret. Läs höjden i sjökortet och för in bron, filen skrivs inte.`)
  }
  const ut = {
    _meta: {
      raknad: new Date().toISOString().slice(0, 10),
      metod: 'scripts/bygg-hojdvarianter.ts: produktionens vägsökning med de för låga fasta broarna stängda. Utan väg (null) först när sökningen i en ruta på 60 km åt varje håll också är tom.',
      nivaer: nivaer(),
      underlag: hojdunderlag(),
    },
    rutter: Object.fromEntries([...steg.entries()].sort(([a], [b]) => (a < b ? -1 : 1))),
  }
  writeFileSync(UTFIL, JSON.stringify(ut) + '\n')
  const alla = [...steg.values()].flat()
  console.log(`skrev ${steg.size} rutter med ${alla.length} steg, varav ${alla.filter(s => s.vag === null).length} utan väg`)
}

const arg = (namn: string): string | undefined => process.argv.find(a => a.startsWith(`--${namn}=`))?.split('=').slice(1).join('=')

async function main(): Promise<void> {
  if (process.argv.includes('--arbetare')) return arbetare(Number(arg('niva')), arg('in')!, arg('ut')!)
  if (process.argv.includes('--kontroll')) {
    const meta = (JSON.parse(readFileSync(UTFIL, 'utf8')) as { _meta: { underlag: Record<string, string> } })._meta
    if (JSON.stringify(meta.underlag) !== JSON.stringify(hojdunderlag())) {
      console.error('hojdvarianter.json är räknad på ett annat underlag. Kör skriptet utan --kontroll.')
      process.exit(1)
    }
    console.log('filen stämmer')
    return
  }
  const somRutter = arg('som-rutter')
  if (somRutter) {
    const steg = (JSON.parse(readFileSync(UTFIL, 'utf8')) as { rutter: Record<string, Steg[]> }).rutter
    const routes = Object.entries(steg).flatMap(([id, lista]) => lista.filter(s => s.vag).map(s => ({
      id: `${id}@${s.over}`, validated: true, waypoints: s.vag,
      from: { name: id.split('_to_')[0], lat: s.vag![0]![0], lng: s.vag![0]![1] },
      to: { name: id.split('_to_')[1], lat: s.vag![s.vag!.length - 1]![0], lng: s.vag![s.vag!.length - 1]![1] },
    })))
    writeFileSync(somRutter, JSON.stringify({ routes }))
    console.log(`skrev ${routes.length} varianter som rutter till ${somRutter}`)
    return
  }
  await bygg()
}

// Körs bara när filen startas som skript, inte när ett test hämtar hojdunderlag.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
}

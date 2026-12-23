#!/usr/bin/env node
/**
 * CI-guard för docs/DESIGNREGLER.md: inga NYA avvikelser från skalan för
 * textstorlek, hörnradie och färg. Gamla avvikelser finns räknade per fil i
 * scripts/guard-design.baseline.json och får stå kvar. En fil får aldrig få
 * fler än den har där, och en ny fil får inga alls.
 *
 * Fälls bygget: använd ett värde ur skalan. Har du tagit bort avvikelser kan
 * du sänka talen med:  node scripts/guard-design.mjs --sank
 * Kommandot höjer aldrig ett tal. Ett medvetet undantag skrivs in för hand i
 * baslinjen, så att det syns i PR:en.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const TEXT = [12, 14, 16, 18, 20, 24, 32, 44]
/** I CSS-text får fotokrediter dessutom vara 10 px. De ska inte ta plats i bilden. */
export const TEXT_CSS = [10, ...TEXT]
export const HORN = [0, 8, 14, 20, 999]
const BASLINJE = 'scripts/guard-design.baseline.json'
const ROTTER = ['src/app', 'src/components']
/** Interna sidor, delningsbilder och mejl följer inte skalan. */
const UNDANTAG = /(^|\/)(admin|designforslag|team|api)\/|opengraph-image|twitter-image/

/** Räknar avvikelser i en källtext. Kommentarer räknas inte. */
export function raknaAvvikelser(kalla) {
  const kod = kalla.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
  const utanfor = (re, skala) => [...kod.matchAll(re)].filter(m => !skala.includes(Number(m[1]))).length
  return {
    text: utanfor(/\bfontSize:\s*['"]?(\d+(?:\.\d+)?)(?:px)?['"]?\s*(?=[,}\n])/g, TEXT)
      + utanfor(/\bfont-size:\s*(\d+(?:\.\d+)?)px/g, TEXT_CSS),
    horn: utanfor(/\bborderRadius:\s*['"]?(\d+(?:\.\d+)?)(?:px)?['"]?\s*(?=[,}\n])/g, HORN)
      + utanfor(/\bborder-radius:\s*(\d+(?:\.\d+)?)px\s*(?=[;}!`\n])/g, HORN),
    farg: [...kod.matchAll(/['"\s(,]#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi)].length,
  }
}

/** Jämför mot baslinjen. Returnerar en rad per fil och sort som har ökat. */
export function jamfor(nu, bas) {
  const fel = []
  for (const [fil, a] of Object.entries(nu)) {
    for (const sort of ['text', 'horn', 'farg']) {
      const tak = bas[fil]?.[sort] ?? 0
      if (a[sort] > tak) fel.push({ fil, sort, antal: a[sort], tak })
    }
  }
  return fel
}

function* filer(dir) {
  for (const namn of readdirSync(dir).sort()) {
    const p = join(dir, namn)
    if (statSync(p).isDirectory()) yield* filer(p)
    else if (/\.tsx$/.test(p) && !/\.test\.tsx$/.test(p) && !UNDANTAG.test(p)) yield p
  }
}

function main() {
  const nu = {}
  for (const rot of ROTTER) for (const f of filer(rot)) {
    const a = raknaAvvikelser(readFileSync(f, 'utf8'))
    if (a.text || a.horn || a.farg) nu[f] = a
  }
  const bas = JSON.parse(readFileSync(BASLINJE, 'utf8'))
  if (process.argv.includes('--sank')) {
    const ny = {}
    for (const f of Object.keys(bas).sort()) {
      if (!nu[f]) continue
      ny[f] = Object.fromEntries(['text', 'horn', 'farg'].map(s => [s, Math.min(bas[f][s], nu[f][s])]))
    }
    writeFileSync(BASLINJE, JSON.stringify(ny, null, 1) + '\n')
    console.log('[guard-design] baslinjen sänkt')
    return
  }
  const fel = jamfor(nu, bas)
  const summa = s => Object.values(nu).reduce((n, a) => n + a[s], 0)
  if (fel.length === 0) {
    console.log(`[guard-design] OK. Kvar att städa: text ${summa('text')}, hörn ${summa('horn')}, färg ${summa('farg')}`)
    return
  }
  const rad = {
    text: `textstorlek utanför ${TEXT.join(', ')}`,
    horn: `hörnradie utanför ${HORN.join(', ')}`,
    farg: 'hårdkodad färg i stället för var(--…)',
  }
  console.error('[guard-design] Nya avvikelser från docs/DESIGNREGLER.md:')
  for (const f of fel) console.error(`  ${f.fil}: ${rad[f.sort]} (${f.antal}, taket är ${f.tak})`)
  process.exit(1)
}

if (import.meta.url === `file://${process.argv[1]}`) main()

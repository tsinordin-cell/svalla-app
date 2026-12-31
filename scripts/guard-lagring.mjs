#!/usr/bin/env node
/**
 * CI-guard: webbläsarens lagring får inte röras utan skydd. Körs som prebuild.
 *
 * BAKGRUND (mätt 2026-12-30 på svalla.se): när webbläsaren blockerar
 * webbplatsdata kastar `localStorage` och `sessionStorage` redan när man rör
 * dem. Ett enda oskyddat ställe i layouten räckte för att varje sida skulle
 * visa "Något gick fel". Felet syns aldrig i våra egna webbläsare, så det
 * måste stoppas här.
 *
 * Regeln: varje åtkomst till `localStorage` eller `sessionStorage` ska ligga
 * i ett try-block i samma funktion. Enklast är att inte röra lagringen själv
 * utan använda `lasLagrat`, `sparaLagrat` och `taBortLagrat` i
 * `src/lib/lagring.ts`.
 *
 * Ett try runt en funktion som körs senare (en återanropsfunktion, en
 * effekt, ett löfte) skyddar inte, och räknas därför inte. Ett try utan catch
 * skyddar inte heller.
 *
 * Också `typeof localStorage` räknas. MÄTT 2026-12-31 i Chromium med
 * webbplatsdata blockerad: det kastar, precis som en vanlig läsning.
 *
 * Spärren ser de vanliga skrivsätten: `localStorage`, `window.localStorage`,
 * `window['localStorage']`, `(window as any).localStorage`, `window!` och
 * `const { localStorage } = window`. Den ser inte ett fönster under annat
 * namn (`const w = window; w.localStorage`). Skyddet i `<head>` täcker
 * läsningarna också där.
 *
 * UNDANTAG står i listan här under, med skäl. Talet är det högsta antal
 * oskyddade åtkomster filen får ha. Sänk det när filen rättas, höj det aldrig.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

const ROT = 'src'

const UNDANTAG = {
  // En annan session har filen öppen i PR 1152. Rättas när den är inne.
  // Lagringsskyddet i layouten täcker läsningarna under tiden.
  'src/app/upptack/UpptackExplorer.tsx': 5,
  // stada() anropas bara inifrån try-blocket i sparaUtkast.
  'src/lib/forumUtkast.ts': 4,
}

const NAMN = new Set(['localStorage', 'sessionStorage'])
const FONSTER = /^(window|globalThis|self)$/

/** Skalar bort parenteser, `as`, `satisfies` och `!`, så att `(window as any)` blir `window`. */
function skala(n) {
  let a = n
  while (ts.isParenthesizedExpression(a) || ts.isAsExpression(a) || ts.isNonNullExpression(a) || ts.isSatisfiesExpression(a) || ts.isTypeAssertionExpression(a)) a = a.expression
  return a
}

function arFonster(n) {
  const a = skala(n)
  return ts.isIdentifier(a) && FONSTER.test(a.text)
}

function filer(mapp, ut = []) {
  for (const e of readdirSync(mapp, { withFileTypes: true })) {
    const p = join(mapp, e.name)
    if (e.isDirectory()) filer(p, ut)
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts')) ut.push(p)
  }
  return ut
}

/** Är identifieraren en verklig åtkomst till lagringen, och inte ett fältnamn eller en typ? */
function arAtkomst(n) {
  const p = n.parent
  if (ts.isPropertyAssignment(p) && p.name === n) return false
  if (ts.isPropertySignature(p) || ts.isShorthandPropertyAssignment(p)) return false
  // `type T = typeof localStorage` är en typ och körs aldrig.
  if (ts.isTypeQueryNode(p)) return false
  if (ts.isBindingElement(p)) {
    // const { localStorage } = window, och const { localStorage: ls } = window.
    const kalla = p.parent.parent
    const urFonster = ts.isObjectBindingPattern(p.parent) && ts.isVariableDeclaration(kalla) && !!kalla.initializer && arFonster(kalla.initializer)
    if (!urFonster) return false
    return (p.propertyName ?? p.name) === n
  }
  if (ts.isPropertyAccessExpression(p) && p.name === n) {
    // window.localStorage räknas, annatObjekt.localStorage gör det inte.
    return arFonster(p.expression)
  }
  return true
}

/** Ligger noden i ett try-block med catch, i samma funktion? */
function skyddad(n) {
  let a = n
  while (a.parent) {
    const f = a.parent
    if (ts.isTryStatement(f) && f.tryBlock === a && f.catchClause) return true
    if (ts.isFunctionLike(f)) return false
    a = f
  }
  return false
}

export function oskyddade(fil, kalla) {
  if (!/localStorage|sessionStorage/.test(kalla)) return []
  const sf = ts.createSourceFile(fil, kalla, ts.ScriptTarget.Latest, true, fil.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const ut = []
  const besok = n => {
    const namngiven = ts.isIdentifier(n) && NAMN.has(n.text) && arAtkomst(n)
    // window['localStorage']
    const medText = ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && NAMN.has(n.argumentExpression.text) && arFonster(n.expression)
    if ((namngiven || medText) && !skyddad(n)) {
      ut.push(sf.getLineAndCharacterOfPosition(n.getStart()).line + 1)
    }
    ts.forEachChild(n, besok)
  }
  besok(sf)
  return ut
}

function kor() {
  const fel = []
  const sedda = new Set()
  for (const f of filer(ROT)) {
    const fil = relative('.', f).split('\\').join('/')
    const rader = oskyddade(fil, readFileSync(f, 'utf8'))
    const tak = UNDANTAG[fil] ?? 0
    if (fil in UNDANTAG) sedda.add(fil)
    if (rader.length > tak) {
      fel.push(`${fil}: ${rader.length} oskyddade åtkomster (högst ${tak} tillåtna), rad ${rader.join(', ')}`)
    } else if (fil in UNDANTAG && rader.length < tak) {
      fel.push(`${fil}: undantaget säger ${tak} men filen har ${rader.length}. Sänk talet i scripts/guard-lagring.mjs.`)
    }
  }
  for (const fil of Object.keys(UNDANTAG)) {
    if (!sedda.has(fil)) fel.push(`${fil}: står som undantag men finns inte längre. Ta bort raden i scripts/guard-lagring.mjs.`)
  }
  if (fel.length) {
    console.error('guard-lagring: lagringen rörs utan skydd.\n')
    for (const f of fel) console.error('  ' + f)
    console.error('\nAnvänd lasLagrat, sparaLagrat och taBortLagrat i src/lib/lagring.ts,')
    console.error('eller lägg åtkomsten i ett try-block i samma funktion.')
    console.error('Varför: blockerar webbläsaren lagringen kastar den, och då kraschar hela sidan.')
    process.exit(1)
  }
  console.log('guard-lagring: ok')
}

if (process.argv[1] && process.argv[1].endsWith('guard-lagring.mjs')) kor()

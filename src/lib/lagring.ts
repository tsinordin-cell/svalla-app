/**
 * Läsa och skriva i webbläsarens lagring utan att sidan kan krascha
 * (2026-12-31).
 *
 * VARFÖR. MÄTT 2026-12-30 på svalla.se: när webbläsaren blockerar
 * webbplatsdata kastar `localStorage` och `sessionStorage` redan när man rör
 * dem, och varje sida visade "Något gick fel". Det räckte med ett enda ställe
 * utan try/catch i layouten. Lagringen är aldrig värd en trasig sida: går den
 * inte att läsa gäller förvalet, går den inte att skriva glöms valet.
 *
 * Två skydd, och båda behövs:
 *  1. `LAGRINGSSKYDD` står först bland våra egna skript i `<head>` (layout.tsx).
 *     Går lagringen inte att läsa byts den mot en som bara lever i minnet. Det
 *     skyddar också kod vi inte äger, som databasklienten. Det är ingen
 *     garanti att det hinner först: Next lägger sina egna skript före i
 *     HTML:en, och de laddas vid sidan av. Sidans komponenter körs först när
 *     hela sidan har lästs in, och då har skriptet körts.
 *  2. Funktionerna här under. De fångar också det skyddet inte ser: att
 *     skrivningen kastar för att lagringen är full.
 *
 * `scripts/guard-lagring.mjs` stoppar bygget om någon rör lagringen utan
 * try/catch i samma funktion. Använd funktionerna här i stället.
 */

export type Lagring = 'local' | 'session'

function lager(slag: Lagring): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return (slag === 'local' ? window.localStorage : window.sessionStorage) ?? null
  } catch {
    return null
  }
}

/** Värdet under `nyckel`, eller null om det saknas eller inte går att läsa. */
export function lasLagrat(slag: Lagring, nyckel: string): string | null {
  try {
    return lager(slag)?.getItem(nyckel) ?? null
  } catch {
    return null
  }
}

/** Sparar värdet. Svarar false om det inte gick, så att anroparen kan minnas det själv. */
export function sparaLagrat(slag: Lagring, nyckel: string, varde: string): boolean {
  try {
    const l = lager(slag)
    if (!l) return false
    l.setItem(nyckel, varde)
    return true
  } catch {
    return false
  }
}

/** Tar bort värdet. Gör ingenting om lagringen inte går att nå. */
export function taBortLagrat(slag: Lagring, nyckel: string): void {
  try {
    lager(slag)?.removeItem(nyckel)
  } catch {
    /* inget att ta bort */
  }
}

/**
 * Skriptet som körs i `<head>`, före våra andra skript. Skrivet för hand i gammal
 * JavaScript och som en sträng, så att exakt den text som testas är den som
 * skickas till webbläsaren.
 *
 * Provet läser bara. Det skriver aldrig: en full lagring ska inte bytas mot
 * minnet, för då försvann det som redan är sparat (temat, båtens höjd).
 * Saknas lagringen helt (null) kastar läsningen, och då byts den också.
 *
 * Ersättaren har samma metoder som den riktiga lagringen. Nycklarna syns inte
 * som egna fält på objektet, så `Object.keys(localStorage)` ger en tom lista.
 */
export const LAGRINGSSKYDD = [
  '(function(w){',
  'function gar(n){try{w[n].getItem("svalla:lagringsprov");return true}catch(e){return false}}',
  'function minne(){var d={};var p={',
  'getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},',
  'setItem:function(k,v){d[String(k)]=String(v)},',
  'removeItem:function(k){delete d[String(k)]},',
  'clear:function(){d={}},',
  'key:function(i){var n=Object.keys(d);return i>=0&&i<n.length?n[i]:null}};',
  'Object.defineProperty(p,"length",{get:function(){return Object.keys(d).length}});',
  'return Object.create(p)}',
  'function byt(n){var m=minne();try{Object.defineProperty(w,n,{configurable:true,get:function(){return m}})}catch(e){}}',
  'var a=["localStorage","sessionStorage"];',
  'for(var i=0;i<a.length;i++){if(!gar(a[i]))byt(a[i])}',
  '})(window)',
].join('')

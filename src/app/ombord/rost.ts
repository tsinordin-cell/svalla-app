import type { Sprak } from './data'
import { LJUD } from './linjer'

/**
 * Rösten. Finns en inspelning spelas den, annars läser telefonens egen röst en
 * mening i taget. Utan ljud går texten i samma takt, så att den går att läsa.
 *
 * Ett enda ljudelement används hela resan: iPhone låter bara det element som
 * startades med ett tryck spela vidare av sig självt.
 */
let gang = 0
const sparade = new Map<string, string>()

let hamtning = 0
/** Tills nätet är tillbaka, eller en stund om telefonen inte säger till. */
const vidNat = () => new Promise<void>(klar => {
  const igen = () => { window.clearTimeout(t); window.removeEventListener('online', igen); klar() }
  const t = window.setTimeout(igen, 15_000)
  window.addEventListener('online', igen)
})

/**
 * Hämtar turens röster till telefonen i den ordning de behövs, så att de hörs även utan täckning.
 * Två i taget: annars slåss de med kartan om nätet. Försvinner nätet fortsätter den när det är tillbaka.
 * Svaret är true när alla är på plats, false om en ny tur har börjat hämta i stället.
 */
export async function forbered(nycklar: string[]): Promise<boolean> {
  const min = ++hamtning
  const kvar = [...new Set(nycklar.map(n => LJUD[n]?.src).filter((s): s is string => !!s))].filter(f => !sparade.has(f))
  if (!nycklar.some(n => LJUD[n])) return false
  const arbeta = async () => {
    for (let f = kvar.shift(); f && min === hamtning; f = kvar.shift()) {
      try {
        const svar = await fetch(f)
        if (!svar.ok) throw new Error(`ljud ${svar.status}`)
        sparade.set(f, URL.createObjectURL(await svar.blob()))
      } catch {
        kvar.unshift(f)
        await vidNat()
      }
    }
  }
  await Promise.all([arbeta(), arbeta()])
  return min === hamtning
}
let spelare: HTMLAudioElement | null = null
let ljudyta: AudioContext | null = null

/** Var i inspelningen han är just nu, i sekunder. Minus medan skeppsklockan klingar ut. null när ingenting spelas. */
let vidare: (() => number) | null = null
export const laget = (): number | null => vidare?.() ?? null

/**
 * Körs i trycket som startar en resa. Telefonen släpper bara fram ljud som ett finger har startat,
 * så spelaren och skeppsklockan väcks här, tyst, innan den första historien.
 */
export function vack(fil?: string) {
  try {
    ljudyta ??= new AudioContext()
    void ljudyta.resume()
  } catch { /* äldre webbläsare får vara utan klocka */ }
  if (!fil || spelare) return
  const a = new Audio(sparade.get(fil) ?? fil)
  spelare = a
  a.muted = true
  a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0 } }).catch(() => {}).finally(() => { a.muted = false })
}

/** Så långt före en historia slår skeppsklockan, så att man hinner titta upp. */
export const KLOCKA_MS = 2000
/** Efter en lång paus slår den tidigare. Då har man kanske lagt undan telefonen. */
export const KLOCKA_LANG_MS = 10_000
const KLOCKVAL = 'ob-klocka'
/** Skeppsklockan är på tills man stänger av den. Valet ligger kvar i telefonen. */
export function klockanPa(): boolean {
  try { return localStorage.getItem(KLOCKVAL) !== 'av' } catch { return true }
}
export function sattKlockan(pa: boolean) {
  try { if (pa) localStorage.removeItem(KLOCKVAL); else localStorage.setItem(KLOCKVAL, 'av') } catch { /* privat läge */ }
}

/** Ringer klockan före nästa historia? Då ska den slå så här många millisekunder innan båten är framme. */
export const forslag = (): number => (ljudyta?.state === 'running' && klockanPa() ? KLOCKA_MS : 0)

/** Ett mjukt slag i skeppsklockan. Tonerna räknas fram här, det finns ingen inspelning. Svaret är hur länge Thorkel ska vänta. */
export function klang(): number {
  const y = ljudyta
  if (!y || y.state !== 'running' || !klockanPa()) return 0
  // iPhone kan inte vibrera från en webbsida. Där hörs bara klockan.
  try { if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(60) } catch { /* avstängt i telefonen */ }
  const nu = y.currentTime
  // Två nästan lika toner ger det långsamma svajet i en riktig klocka.
  for (const [hz, styrka, tid] of [[784, 0.11, 2.4], [786.5, 0.05, 2.4], [1568, 0.045, 1.5], [2116, 0.022, 0.9], [3136, 0.008, 0.45]] as const) {
    const ton = y.createOscillator(), volym = y.createGain()
    ton.frequency.value = hz
    volym.gain.setValueAtTime(0, nu)
    volym.gain.linearRampToValueAtTime(styrka, nu + 0.014)
    volym.gain.exponentialRampToValueAtTime(0.0001, nu + tid)
    ton.connect(volym).connect(y.destination)
    ton.start(nu)
    ton.stop(nu + tid)
  }
  return KLOCKA_MS
}

/** Ett kort slag för varje siffra när man räknar in, och ett ljusare på Nu. */
export function slag(sista: boolean) {
  const y = ljudyta
  if (!y || y.state !== 'running') return
  const ton = y.createOscillator(), volym = y.createGain(), nu = y.currentTime
  ton.frequency.value = sista ? 1046 : 523
  volym.gain.setValueAtTime(0.18, nu)
  volym.gain.exponentialRampToValueAtTime(0.0001, nu + 0.22)
  ton.connect(volym).connect(y.destination)
  ton.start(nu)
  ton.stop(nu + 0.22)
}
let stada: (() => void) | null = null
/** Större skillnad än så här mellan två telefoner hörs som eko, i sekunder. */
const EKO = 0.06

/** Så länge väntar han på att ett samtal ska ta slut innan resan går vidare utan honom. */
const SAMTAL_MS = 90_000

/** Säg det igen: från meningens början, eller meningen innan om den nyss började. Falskt om inget spelas från fil. */
export function bakat(nyckel: string): boolean {
  const fil = LJUD[nyckel], a = spelare
  if (!fil || !a || a.paused || !stada) return false
  let n = 0
  fil.tider.forEach((t, k) => { if (a.currentTime >= t) n = k })
  if (a.currentTime - fil.tider[n]! < 2 && n > 0) n--
  a.currentTime = fil.tider[n]!
  return true
}

export function tyst() {
  gang++
  stada?.()
  stada = null
  vidare = null
  spelare?.pause()
  try { window.speechSynthesis?.cancel() } catch { /* saknas i en del webbvyer */ }
}

/** null = telefonen har ingen röst på språket. undefined = listan är inte läst än. */
function valjRost(sprak: Sprak): SpeechSynthesisVoice | null | undefined {
  const alla = window.speechSynthesis.getVoices()
  if (alla.length === 0) return undefined
  // Thorkel är svensk. Är han inte inspelad ska han i alla fall inte låta som en britt.
  const pa = alla.filter(r => r.lang.toLowerCase().startsWith(sprak))
  return pa.find(r => !/gb|au|ie|za|in/i.test(r.lang.slice(3))) ?? pa[0] ?? null
}

type Uppdrag = {
  nyckel: string
  /** Inspelningen, när den inte hör till någon tur. */
  fil?: Pick<(typeof LJUD)[string], 'src' | 'tider' | 'sek'>
  rader: string[]
  sprak: Sprak
  ljud: boolean
  /** Slå i skeppsklockan först. */
  klocka?: boolean
  /** Vänta minst så här många millisekunder, medan båten åker dit. */
  vanta?: number
  /** Hoppa in så här många sekunder in i historien, så att flera telefoner spelar samtidigt. */
  fran?: number
  /** Bitar som hoppas över, i sekunder. Den sista kan gå till slutet, `Infinity`. */
  hopp?: Array<[fran: number, till: number]>
  /** Var i historien man ska vara just nu, i sekunder. Telefoner är olika snabba att börja spela, så läget rättas en gång. */
  takt?: () => number
  vidMening: (i: number) => void
  klar: () => void
  /** Någon tog ur hörlurarna eller tryckte på paus i telefonen. Då ska han vara tyst tills man själv sätter i gång honom. */
  stoppad?: () => void
}

/** Vart ljudet ska hoppa om det är inne i en bit som inte ska höras. null när det är rätt som det är. */
export const hoppaTill = (sek: number, hopp: Array<[number, number]> = []): number | null =>
  hopp.find(([fran, till]) => sek >= fran - 0.03 && sek < till - 0.01)?.[1] ?? null

/** Meningen som sägs. Den byts en aning före, så att ögat hinner med. */
export function meningNu(tider: number[], sek: number): number {
  let n = 0
  while (n < tider.length - 1 && sek + 0.03 >= tider[n + 1]!) n++
  return n
}

export function las(o: Uppdrag) {
  tyst()
  const min = gang
  const vanta = Math.max(o.ljud && o.klocka ? klang() : 0, o.vanta ?? 0)
  if (vanta) {
    // Texten kommer när han börjar tala, inte före.
    o.vidMening(-1)
    const borjar = performance.now() + vanta
    vidare = () => (performance.now() - borjar) / 1000 + (o.fran ?? 0)
    window.setTimeout(() => { if (min === gang) las({ ...o, klocka: false, vanta: 0 }) }, vanta)
    return
  }
  const fil = o.fil ?? LJUD[o.nyckel]
  if (!o.ljud && fil) {
    // Utan ljud går texten på samma tider som rösten.
    let noll = performance.now() - (o.fran ?? 0) * 1000
    const nu = () => (performance.now() - noll) / 1000
    vidare = nu
    let i = -1
    const visa = () => {
      const till = hoppaTill(nu(), o.hopp)
      if (till !== null) noll -= (Math.min(till, fil.sek) - nu()) * 1000
      const n = till === Infinity ? i : meningNu(fil.tider, nu())
      if (n !== i) { i = n; o.vidMening(n) }
      if (nu() >= fil.sek) { if (min === gang) { stada?.(); stada = null; vidare = null; o.klar() } }
    }
    const id = window.setInterval(visa, 60)
    stada = () => window.clearInterval(id)
    visa()
    return
  }
  if (o.ljud && fil) {
    const a = spelare ?? new Audio()
    spelare = a
    let i = -1
    let bild = 0, borjat = false
    vidare = () => (borjat ? a.currentTime : o.fran ?? 0)
    const visa = () => {
      if (!borjat || min !== gang) return
      const till = hoppaTill(a.currentTime, o.hopp)
      if (till === Infinity) { slut(); if (min === gang) a.pause(); return }
      if (till !== null) { a.currentTime = till; return }
      const n = meningNu(fil.tider, a.currentTime)
      if (n !== i) { i = n; o.vidMening(n) }
    }
    // Varje bildruta: webbläsaren säger annars bara till fyra gånger i sekunden, och då kommer texten efter.
    const folj = () => { visa(); bild = requestAnimationFrame(folj) }
    bild = requestAnimationFrame(folj)
    a.addEventListener('playing', () => { borjat = true }, { once: true })
    const slut = () => { if (min === gang) { stada?.(); stada = null; vidare = null; o.klar() } }
    a.addEventListener('timeupdate', visa)
    a.addEventListener('ended', slut)
    // Ett samtal eller en annan app stoppar ljudet utan att säga till. Utan det här skulle Thorkel vara tyst resten av resan.
    let vantar = 0
    const avbruten = () => {
      if (min !== gang || a.ended || vantar) return
      const sedan = Date.now()
      let samtal = false
      a.currentTime = Math.max(0, a.currentTime - 2)
      vantar = window.setInterval(() => {
        if (Date.now() - sedan > SAMTAL_MS) { window.clearInterval(vantar); slut(); return }
        // Under ett samtal säger telefonen nej. Går det att spela direkt var det hörlurarna som åkte ur, eller någon som tryckte
        // på paus. Då får han inte börja prata högt i högtalaren, så första försöket görs utan ljud.
        samtal ||= (ljudyta?.state as string | undefined) === 'interrupted'
        const prov = !samtal
        a.muted = prov
        a.play().then(() => {
          window.clearInterval(vantar); vantar = 0
          if (!prov || min !== gang) return
          stada?.(); stada = null; vidare = null
          a.pause(); a.muted = false
          ;(o.stoppad ?? o.klar)()
        }).catch(() => { samtal = true; a.muted = false })
      }, 1500)
    }
    a.addEventListener('pause', avbruten)
    stada = () => {
      window.clearInterval(vantar)
      cancelAnimationFrame(bild)
      a.removeEventListener('timeupdate', visa); a.removeEventListener('ended', slut); a.removeEventListener('pause', avbruten)
    }
    a.muted = false
    a.src = sparade.get(fil.src) ?? fil.src
    const fran = o.fran ?? 0
    if (fran > (o.takt ? 0.02 : 0.4)) a.addEventListener('loadedmetadata', () => { if (min === gang) a.currentTime = Math.min(fran, Math.max(0, a.duration - 0.05)) }, { once: true })
    if (o.takt) {
      const takt = o.takt
      a.addEventListener('playing', () => window.setTimeout(() => {
        if (min === gang && Math.abs(takt() - a.currentTime) > EKO) a.currentTime = Math.max(0, takt())
      }, 500), { once: true })
    }
    // Får ljudet inte spela går texten ändå.
    a.play().catch(() => { if (min === gang) las({ ...o, ljud: false }) })
    return
  }
  let i = 0, hopp = o.fran ?? 0
  while (i < o.rader.length && hopp > 1) hopp -= o.rader[i++]!.split(/\s+/).length / 2.2 + 0.35
  const nasta = () => {
    if (min !== gang) return
    if (i >= o.rader.length) { o.klar(); return }
    const rad = o.rader[i]!
    o.vidMening(i++)
    const sek = rad.split(/\s+/).length / 2.2 + 0.35
    let gjord = false
    const vidare = () => { if (!gjord) { gjord = true; nasta() } }
    const rost = o.ljud && 'speechSynthesis' in window ? valjRost(o.sprak) : null
    if (rost === null) { window.setTimeout(vidare, sek * 1000); return }
    const u = new SpeechSynthesisUtterance(rad)
    u.lang = { sv: 'sv-SE', en: 'en-US', de: 'de-DE' }[o.sprak]
    if (rost) u.voice = rost
    u.onend = vidare
    u.onerror = () => window.setTimeout(vidare, sek * 1000)
    window.speechSynthesis.speak(u)
    // En del telefoner säger aldrig till när rösten är klar.
    window.setTimeout(vidare, sek * 2200)
  }
  nasta()
}

import { LJUDFILER, type Sprak } from './data'

/**
 * Rösten. Finns en inspelning spelas den, annars läser telefonens egen röst en
 * mening i taget. Utan ljud går texten i samma takt, så att den går att läsa.
 *
 * Ett enda ljudelement används hela resan: iPhone låter bara det element som
 * startades med ett tryck spela vidare av sig självt.
 */
let gang = 0
const sparade = new Map<string, string>()

/**
 * Hämtar turens röster till telefonen, så att de hörs även utan täckning.
 * Svaret är true när alla är på plats.
 */
export async function forbered(nycklar: string[]): Promise<boolean> {
  const filer = [...new Set(nycklar.map(n => LJUDFILER[n]?.src).filter((s): s is string => !!s))]
  if (filer.length === 0) return false
  await Promise.all(filer.filter(f => !sparade.has(f)).map(async f => {
    const svar = await fetch(f)
    if (!svar.ok) throw new Error(`ljud ${svar.status}`)
    sparade.set(f, URL.createObjectURL(await svar.blob()))
  }))
  return true
}
let spelare: HTMLAudioElement | null = null
let stada: (() => void) | null = null

export function tyst() {
  gang++
  stada?.()
  stada = null
  spelare?.pause()
  try { window.speechSynthesis?.cancel() } catch { /* saknas i en del webbvyer */ }
}

/** null = telefonen har ingen röst på språket. undefined = listan är inte läst än. */
function valjRost(sprak: Sprak): SpeechSynthesisVoice | null | undefined {
  const alla = window.speechSynthesis.getVoices()
  if (alla.length === 0) return undefined
  return alla.find(r => r.lang.toLowerCase().startsWith(sprak)) ?? null
}

type Uppdrag = {
  nyckel: string
  rader: string[]
  sprak: Sprak
  ljud: boolean
  vidMening: (i: number) => void
  klar: () => void
}

export function las(o: Uppdrag) {
  tyst()
  const min = gang
  const fil = LJUDFILER[o.nyckel]
  if (o.ljud && fil) {
    const a = spelare ?? new Audio()
    spelare = a
    let i = -1
    const visa = () => {
      let n = 0
      fil.tider.forEach((t, k) => { if (a.currentTime >= t) n = k })
      if (n !== i) { i = n; o.vidMening(n) }
    }
    const slut = () => { if (min === gang) { stada?.(); stada = null; o.klar() } }
    a.addEventListener('timeupdate', visa)
    a.addEventListener('ended', slut)
    stada = () => { a.removeEventListener('timeupdate', visa); a.removeEventListener('ended', slut) }
    a.src = sparade.get(fil.src) ?? fil.src
    // Får ljudet inte spela går texten ändå.
    a.play().catch(() => { if (min === gang) las({ ...o, ljud: false }) })
    return
  }
  let i = 0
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
    u.lang = o.sprak === 'en' ? 'en-GB' : 'sv-SE'
    if (rost) u.voice = rost
    u.onend = vidare
    u.onerror = () => window.setTimeout(vidare, sek * 1000)
    window.speechSynthesis.speak(u)
    // En del telefoner säger aldrig till när rösten är klar.
    window.setTimeout(vidare, sek * 2200)
  }
  nasta()
}

/**
 * Havsljudet från startsidans hero, mjukt in och ut. iPhone låter inte sidor
 * sänka volymen, och där skulle havet dränka rösten. Då är det tyst.
 */
let havet: HTMLAudioElement | null = null
let toning = 0
export function hav(volym: number) {
  window.clearInterval(toning)
  if (!havet) {
    if (volym === 0) return
    havet = new Audio('/kreativ/hav-ljud.mp3')
    havet.loop = true
    havet.volume = 0
    if (havet.volume !== 0) { havet = null; return }
  }
  const a = havet
  if (volym > 0 && a.paused) a.play().catch(() => {})
  toning = window.setInterval(() => {
    const nytt = a.volume + (volym - a.volume) * 0.12
    if (Math.abs(nytt - volym) < 0.005) {
      a.volume = volym
      window.clearInterval(toning)
      if (volym === 0) a.pause()
    } else a.volume = Math.min(1, Math.max(0, nytt))
  }, 60)
}

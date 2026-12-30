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
let ljudyta: AudioContext | null = null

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
  const a = new Audio(fil)
  spelare = a
  a.muted = true
  a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0 } }).catch(() => {}).finally(() => { a.muted = false })
}

/** Skeppsklockan: ett slag innan Thorkel börjar, så att man hinner titta upp. Svaret är hur länge den låter. */
function klang(): number {
  const y = ljudyta
  if (!y || y.state !== 'running') return 0
  const nu = y.currentTime
  for (const [hz, styrka, tid] of [[1046, 0.16, 1.5], [2093, 0.07, 0.9], [2794, 0.045, 0.6], [4186, 0.02, 0.35]] as const) {
    const ton = y.createOscillator(), volym = y.createGain()
    ton.frequency.value = hz
    volym.gain.setValueAtTime(0, nu)
    volym.gain.linearRampToValueAtTime(styrka, nu + 0.006)
    volym.gain.exponentialRampToValueAtTime(0.0001, nu + tid)
    ton.connect(volym).connect(y.destination)
    ton.start(nu)
    ton.stop(nu + tid)
  }
  return 1100
}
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
  /** Slå i skeppsklockan först. */
  klocka?: boolean
  /** Hoppa in så här många sekunder in i historien, så att flera telefoner spelar samtidigt. */
  fran?: number
  vidMening: (i: number) => void
  klar: () => void
}

export function las(o: Uppdrag) {
  tyst()
  const min = gang
  const vanta = o.ljud && o.klocka ? klang() : 0
  if (vanta) {
    o.vidMening(0)
    window.setTimeout(() => { if (min === gang) las({ ...o, klocka: false }) }, vanta)
    return
  }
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
    a.muted = false
    a.src = sparade.get(fil.src) ?? fil.src
    const fran = o.fran ?? 0
    if (fran > 0.4) a.addEventListener('loadedmetadata', () => { if (min === gang) a.currentTime = Math.min(fran, Math.max(0, a.duration - 0.05)) }, { once: true })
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

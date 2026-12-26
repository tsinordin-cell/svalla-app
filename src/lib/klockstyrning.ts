import { lasFarger, ljushet, MORK_GRANS } from './klockyta'

/**
 * Ytan bakom telefonens klocka i hemskärmsappen. En regel för hela Svalla (Tom 2026-12-25:
 * "blått däruppe, när det ska vara fullscreen"):
 *
 * 1. Ligger en rad eller sidans översta yta precis under klockan får bandet samma färg, så att
 *    de blir en yta.
 * 2. Annars finns inget band. Sidan går ända upp, och telefonen lägger sin egen oskärpa över.
 * 3. Klockan är vit över mörka ytor och foton, annars svart.
 *
 * Telefonen väljer klockans färg efter bodyns background-color, även under skroll (MÄTT i Apples
 * simulator, iOS 27.2). Sidans egen bakgrund ligger som en bild ovanpå, och den läser telefonen inte.
 *
 * Koden läser av sidan själv, så en ny sida behöver inte märkas. Reglerna i globals.css
 * (TOPPLUFT) gäller bara tills koden startat.
 *
 * Äldre iOS än 26 har alltid vit klocka och ingen oskärpa: där gäller det mörkblå bandet i
 * globals.css hela tiden. I en vanlig webbläsare är bandet 0 px högt och koden startar inte.
 */
const HAV = '#13202f'
const HAV_MORKT_TEMA = '#0b1a28'
const VANTA = 100

type Yta = { el: HTMLElement; ljus: number; ritarBakomKlockan: boolean; foto: boolean }

/** Den översta ytan i punkten, eller null. minstBredd: hoppa över smalare ytor. */
function ytaVid(x: number, y: number, minstBredd = 0): Yta | null {
  // Havet under toppraden tar inte emot tryck, så elementsFromPoint ser det inte. 16 px: vågens form.
  const vag = document.querySelector<HTMLElement>('.app-topbar-vag')
  const v = vag?.getBoundingClientRect()
  if (vag && v && v.height > 0 && v.bottom - 16 > y) return { el: vag, ljus: 0, ritarBakomKlockan: false, foto: false }
  for (const el of document.elementsFromPoint(x, y)) {
    if (el instanceof SVGGeometryElement) { // vågor och bågar som är ritade
      const k = getComputedStyle(el), ljus = Number(k.fillOpacity) < 0.6 ? null : ljushet(k.fill)
      if (ljus !== null && !minstBredd) return { el: document.body, ljus, ritarBakomKlockan: false, foto: false }
      continue
    }
    if (!(el instanceof HTMLElement) || el === document.body || el === document.documentElement) continue
    if (minstBredd && el.getBoundingClientRect().width < minstBredd) continue
    const k = getComputedStyle(el)
    if (Number(k.opacity) < 0.6) continue
    // Ett foto kan vara ljust eller mörkt. Vit klocka med telefonens mörka toning går att läsa på båda.
    if (el.tagName === 'IMG' || el.tagName === 'VIDEO') return { el, ljus: 0, ritarBakomKlockan: false, foto: true }
    // Toppraden målar själv bakom klockan, med ett ::before. Skrollad är den genomskinlig med en ljus frostning.
    const fore = el.classList.contains('app-topbar') ? getComputedStyle(el, '::before') : null
    const ritarBakomKlockan = !!fore && fore.content !== 'none' && fore.position === 'absolute'
    const frost = ritarBakomKlockan ? lasFarger(fore.backgroundImage)[0] : undefined
    const ljus = ljushet(k.backgroundColor, k.backgroundImage)
      ?? (frost && frost.a >= 0.6 ? ljushet(`rgb(${frost.r}, ${frost.g}, ${frost.b})`) : null)
    if (ljus !== null) return { el, ljus, ritarBakomKlockan, foto: false }
  }
  return null
}

/** Sidans översta yta, eller en rad som ligger fast, när den börjar precis under klockan. */
function radUnder(hojd: number): Yta | null {
  const bredd = window.innerWidth
  const yta = ytaVid(bredd / 2, hojd + 2, bredd * 0.9)
  if (!yta || yta.foto) return null
  const { top } = yta.el.getBoundingClientRect()
  if (top <= 0 || top > hojd + 1) return null
  const fast = /sticky|fixed/.test(getComputedStyle(yta.el).position)
  return fast || top + window.scrollY <= hojd + 1 ? yta : null
}

/** Ytans färg i överkanten, utan genomskinlighet så att inget syns genom bandet. */
function fargUpptill(el: HTMLElement): string {
  const k = getComputedStyle(el)
  const f = (k.backgroundImage.includes('gradient(') ? lasFarger(k.backgroundImage)[0] : undefined) ?? lasFarger(k.backgroundColor)[0]
  if (!f) return 'var(--bg)'
  const farg = `rgb(${Math.round(f.r)}, ${Math.round(f.g)}, ${Math.round(f.b)})`
  return f.a >= 1 ? farg : `color-mix(in srgb, ${farg} ${Math.round(f.a * 100)}%, var(--bg))`
}

/** Startar avläsningen. Svarar med en funktion som stänger av den och återställer allt, eller undefined. */
export function styrKlockan(band: HTMLElement): (() => void) | undefined {
  const body = document.body
  if (!window.matchMedia('(display-mode: standalone)').matches || !CSS.supports('anchor-name: --a')) return undefined
  let bild = 0, mork = false, senast = '', forsta = true, bytSedan = 0, stoppad = false
  const satt = (bandet: string, klocka: string) => {
    if (senast === bandet + klocka) return
    senast = bandet + klocka
    band.style.background = bandet
    body.style.backgroundColor = klocka
  }
  const uppdatera = () => {
    bild = 0
    if (stoppad) return // en fördröjd koll från sidan man just lämnade
    const hojd = band.offsetHeight
    if (!hojd) return // Utforska: kartan går ända upp (globals.css)
    const tema = document.documentElement.getAttribute('data-theme') === 'dark'
    const hav = tema ? HAV_MORKT_TEMA : HAV
    const rad = radUnder(hojd)
    if (rad) {
      mork = rad.ljus < MORK_GRANS; forsta = false; bytSedan = 0
      const farg = fargUpptill(rad.el)
      satt(rad.ritarBakomKlockan ? 'transparent' : farg, mork ? hav : rad.ritarBakomKlockan ? 'var(--bg)' : farg)
      return
    }
    // Sex punkter på siffrorna och batteriet: flertalet avgör. Svaret måste stå sig i VANTA ms, så
    // att klockan inte blinkar när luften mellan två kort far förbi.
    const bredd = window.innerWidth
    const morka = [0.2, 0.84].flatMap(x => [0.42, 0.53, 0.64].map(y => (ytaVid(bredd * x, hojd * y)?.ljus ?? 1) < MORK_GRANS)).filter(Boolean).length
    const svar = tema || (morka === 3 ? mork : morka > 3)
    if (svar === mork || forsta) { mork = svar; bytSedan = 0 }
    else if (!bytSedan) { bytSedan = performance.now(); setTimeout(snart, VANTA) }
    else if (performance.now() - bytSedan >= VANTA - 5) { mork = svar; bytSedan = 0 }
    forsta = false
    satt('transparent', mork ? hav : 'var(--bg)')
  }
  const snart = () => { bild ||= window.setTimeout(uppdatera, 50) } // högst 20 gånger i sekunden
  // Efter ett tryck eller en svepning kan en meny eller en helskärmsbild ha öppnats eller stängts.
  const efterTryck = () => { snart(); setTimeout(snart, 350) }
  const tema = new MutationObserver(snart)
  tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  const storlek = new ResizeObserver(snart) // innehåll som laddas in efter hand
  storlek.observe(body)
  uppdatera()
  const omkoll = [100, 600].map(ms => setTimeout(snart, ms))
  const tryck = ['click', 'touchend', 'keyup', 'popstate']
  window.addEventListener('scroll', snart, { passive: true, capture: true })
  document.addEventListener('transitionend', snart)
  tryck.forEach(t => window.addEventListener(t, efterTryck, { passive: true, capture: true }))
  return () => {
    stoppad = true
    clearTimeout(bild); omkoll.forEach(clearTimeout); tema.disconnect(); storlek.disconnect()
    window.removeEventListener('scroll', snart, { capture: true })
    document.removeEventListener('transitionend', snart)
    tryck.forEach(t => window.removeEventListener(t, efterTryck, { capture: true }))
    band.style.background = ''; body.style.backgroundColor = ''
  }
}

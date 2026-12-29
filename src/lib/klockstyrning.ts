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
 * (TOPPLUFT) gäller tills koden startat.
 *
 * Äldre iOS än 26 har alltid vit klocka och ingen oskärpa: där gäller det mörkblå bandet i
 * globals.css hela tiden. I en vanlig webbläsare är bandet 0 px högt och koden startar inte.
 */
const HAV = '#13202f'
const HAV_MORKT_TEMA = '#0b1a28'
/** Startsidan, nyhetsbrevet och julkalendern är ljusa även i mörkt läge, där var(--bg) är mörk. */
const LJUST_MORKT_TEMA = '#efe7d6'
const VANTA = 100

type Yta = { el: HTMLElement; ljus: number; ritarBakomKlockan: boolean; foto: boolean; fast?: boolean }

/** Hemskärmsappen på iOS 26 och senare. CSS-ankare kom i samma version; samma villkor som i globals.css. */
export const arNyaHemskarmsappen = () => window.matchMedia('(display-mode: standalone)').matches && CSS.supports('anchor-name: --a')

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
    if (el.tagName === 'IMG' || el.tagName === 'VIDEO' || k.backgroundImage.includes('url(')) return { el, ljus: 0, ritarBakomKlockan: false, foto: true }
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
  return fast || top + window.scrollY <= hojd + 1 ? { ...yta, fast } : null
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
  if (!arNyaHemskarmsappen()) return undefined
  let bild = 0, mork = false, senast = '', forsta = true, bytSedan = 0, stoppad = false
  const satt = (bandet: string, klocka: string, foljerSidan = false) => {
    const nytt = `${bandet} ${klocka} ${foljerSidan}`
    if (senast === nytt) return
    senast = nytt
    band.style.background = bandet
    band.style.position = foljerSidan ? 'absolute' : '' // skrollar bort med ytan den hör till
    body.style.setProperty('background-color', klocka, 'important') // startsidan har en egen !important i mörkt läge
  }
  const uppdatera = () => {
    bild = 0
    if (stoppad) return // en fördröjd koll från sidan man just lämnade
    const hojd = band.offsetHeight
    if (!hojd) { // Utforska och ruttsidan: kartan går ända upp, och globals.css väljer klockans färg.
      // Färgen från sidan man kom ifrån får inte ligga kvar, annars blir klockan vit på ljus karta.
      if (senast) { senast = ''; forsta = true; body.style.removeProperty('background-color') }
      return
    }
    const tema = document.documentElement.getAttribute('data-theme') === 'dark'
    const hav = tema ? HAV_MORKT_TEMA : HAV, ljust = tema ? LJUST_MORKT_TEMA : 'var(--bg)'
    const rad = radUnder(hojd)
    if (rad) {
      mork = rad.ljus < MORK_GRANS; forsta = false; bytSedan = 0
      const farg = fargUpptill(rad.el)
      satt(rad.ritarBakomKlockan ? 'transparent' : farg, mork ? hav : rad.ritarBakomKlockan ? ljust : farg, !rad.fast)
      return
    }
    // Sex punkter på siffrorna och batteriet: flertalet avgör. Svaret måste stå sig i VANTA ms, så
    // att klockan inte blinkar när luften mellan två kort far förbi.
    const bredd = window.innerWidth
    const morka = [0.2, 0.84].flatMap(x => [0.42, 0.53, 0.64].map(y => (ytaVid(bredd * x, hojd * y)?.ljus ?? (tema ? 0 : 1)) < MORK_GRANS)).filter(Boolean).length
    const svar = morka === 3 ? mork : morka > 3
    if (svar === mork || forsta) { mork = svar; bytSedan = 0 }
    else if (!bytSedan) { bytSedan = performance.now(); setTimeout(snart, VANTA) }
    else if (performance.now() - bytSedan >= VANTA - 5) { mork = svar; bytSedan = 0 }
    forsta = false
    satt('transparent', mork ? hav : ljust)
  }
  const snart = () => { bild ||= window.setTimeout(uppdatera, 50) } // högst 20 gånger i sekunden
  // Efter ett tryck eller en svepning kan en meny eller en helskärmsbild ha öppnats eller stängts.
  const efterTryck = () => { snart(); setTimeout(snart, 350) }
  const andrat = new MutationObserver(snart) // temat byts, eller innehåll kommer in sent
  andrat.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  andrat.observe(body, { childList: true, subtree: true })
  const storlek = new ResizeObserver(snart)
  storlek.observe(body)
  uppdatera()
  const rorelse = ['transitionend', 'animationend']
  const tryck = ['click', 'touchend', 'keyup', 'popstate']
  window.addEventListener('scroll', snart, { passive: true, capture: true })
  rorelse.forEach(t => document.addEventListener(t, snart))
  tryck.forEach(t => window.addEventListener(t, efterTryck, { passive: true, capture: true }))
  return () => {
    stoppad = true
    clearTimeout(bild); andrat.disconnect(); storlek.disconnect()
    window.removeEventListener('scroll', snart, { capture: true })
    rorelse.forEach(t => document.removeEventListener(t, snart))
    tryck.forEach(t => window.removeEventListener(t, efterTryck, { capture: true }))
    band.style.background = ''; band.style.position = ''; body.style.removeProperty('background-color')
  }
}

import { describe, expect, it } from 'vitest'
import { arSkrivfalt, foljSkrivlage, VANTA_MS } from './tangentbord'

/** En låtsastelefon: ett dokument, en yta och en klocka som testet själv vrider fram. */
function telefon({ pek = true, hojd = 700, inner = 700, aktiv = null as unknown } = {}) {
  const lyss = new Map<string, Set<(e: unknown) => void>>()
  const pa = (t: string, f: (e: unknown) => void) => { if (!lyss.has(t)) lyss.set(t, new Set()); lyss.get(t)!.add(f) }
  const av = (t: string, f: (e: unknown) => void) => { lyss.get(t)?.delete(f) }
  const sag = (t: string, e: unknown = {}) => [...(lyss.get(t) ?? [])].forEach(f => f(e))
  let klocka = 0, nr = 0
  const koer = new Map<number, { nar: number; f: () => void }>()
  const doc = { activeElement: aktiv, addEventListener: pa, removeEventListener: av }
  const win = {
    innerWidth: 390, innerHeight: inner,
    visualViewport: { height: hojd, scale: 1, addEventListener: pa, removeEventListener: av },
    matchMedia: () => ({ matches: pek }),
    setTimeout: (f: () => void, ms: number) => { koer.set(++nr, { nar: klocka + ms, f }); return nr },
    clearTimeout: (n: number) => { koer.delete(n) },
  }
  const logg: boolean[] = []
  const sluta = foljSkrivlage(doc as unknown as Document, win as unknown as Window, v => logg.push(v))
  return {
    logg, sluta, win, doc,
    lyssnare: () => [...lyss.values()].reduce((n, s) => n + s.size, 0),
    /** Menyn är gömd just nu. */
    gomd: () => logg.at(-1) ?? false,
    ga: (ms: number) => { klocka += ms; for (const [n, k] of [...koer]) if (k.nar <= klocka) { koer.delete(n); k.f() } },
    fokus: (e: unknown) => { doc.activeElement = e; sag('focusin') },
    lamna: () => { doc.activeElement = null; sag('focusout') },
    tryck: (e: unknown, typ = 'touch') => sag('pointerup', { target: e, pointerType: typ }),
    skriv: () => sag('input'),
    yta: (h: number, zoom = 1) => { win.visualViewport.height = h; win.visualViewport.scale = zoom; sag('resize') },
    vrid: (b: number, h: number) => { win.innerWidth = b; win.innerHeight = h; win.visualViewport.height = h; sag('resize') },
  }
}
const falt = (type = 'text') => ({ tagName: 'INPUT', type, closest: () => null as unknown })
const knapp = { tagName: 'BUTTON', closest: () => null }
/** Ett tryck med fingret: fingret lyfts, sedan får fältet markören. */
const tryckIn = (t: ReturnType<typeof telefon>, e: unknown) => { t.tryck(e); t.fokus(e) }

describe('menyn göms medan man skriver på telefon', () => {
  it('direkt vid trycket, utan att ytan har ändrats', () => {
    const t = telefon()
    tryckIn(t, falt())
    expect(t.logg).toEqual([true])
  })
  it('också när trycket är på fältets etikett', () => {
    const t = telefon(), f = falt()
    t.tryck({ tagName: 'LABEL', closest: () => ({ control: f }) })
    t.fokus(f)
    expect(t.gomd()).toBe(true)
  })
  it('kommer tillbaka när fältet lämnas', () => {
    const t = telefon()
    tryckIn(t, falt())
    t.lamna()
    expect(t.gomd()).toBe(true)
    t.ga(VANTA_MS)
    expect(t.logg).toEqual([true, false])
  })
  it('blinkar inte mellan två fält, varken med fingret eller med pilarna på tangentbordet', () => {
    const t = telefon(), a = falt(), b = falt()
    tryckIn(t, a)
    t.tryck(b); t.lamna(); t.ga(40); t.fokus(b); t.ga(500)
    t.lamna(); t.ga(40); t.fokus(a); t.ga(500)
    expect(t.logg).toEqual([true])
  })
  it('kommer tillbaka när fältet försvinner från sidan utan att säga till', () => {
    const t = telefon()
    tryckIn(t, falt())
    t.doc.activeElement = null
    t.tryck(knapp)
    t.ga(VANTA_MS)
    expect(t.gomd()).toBe(false)
  })
  it('Android: tangentbordet stängs med markören kvar, och öppnas igen', () => {
    const t = telefon(), f = falt()
    tryckIn(t, f)
    t.yta(420); t.yta(390); t.yta(700); t.ga(VANTA_MS)
    expect(t.gomd()).toBe(false)
    t.tryck(f); t.yta(390)
    expect(t.logg).toEqual([true, false, true])
  })
  it('ett högre eller lägre tangentbord är fortfarande ett tangentbord', () => {
    const t = telefon()
    tryckIn(t, falt())
    t.yta(390); t.yta(345); t.yta(390); t.ga(500)
    expect(t.logg).toEqual([true])
  })
})

describe('menyn ligger kvar när ingen skriver', () => {
  it('när sidan själv ställer markören i ett fält, tills tangentbordet kommer eller en bokstav skrivs', () => {
    const t = telefon()
    t.tryck(knapp); t.fokus(falt()); t.ga(500)
    expect(t.logg).toEqual([])
    t.yta(390)
    expect(t.gomd()).toBe(true)
    const u = telefon()
    u.fokus(falt()); u.skriv()
    expect(u.gomd()).toBe(true)
  })
  it('när adressfältet fälls ihop, sidan zoomas eller telefonen vrids', () => {
    const t = telefon({ aktiv: falt() })
    t.yta(610); t.yta(700); t.yta(350, 2); t.vrid(844, 330); t.ga(500)
    expect(t.logg).toEqual([])
  })
  it('när man trycker i en kryssruta eller en knapp', () => {
    const t = telefon()
    tryckIn(t, falt('checkbox')); tryckIn(t, knapp); t.ga(500)
    expect(t.logg).toEqual([])
  })
  it('på dator: mus, tangenter och ändrat fönster gömmer aldrig', () => {
    const t = telefon({ pek: false }), f = falt()
    t.tryck(f, 'mouse'); t.fokus(f); t.skriv(); t.yta(300); t.ga(500)
    expect(t.logg).toEqual([])
  })
})

describe('när sidan laddas eller menyn startar om', () => {
  it('göms direkt om tangentbordet redan är framme', () => {
    expect(telefon({ hojd: 390, aktiv: falt() }).logg).toEqual([true])
  })
  it('och kommer tillbaka när tangentbordet stängs', () => {
    const t = telefon({ hojd: 390, aktiv: falt() })
    t.yta(700); t.ga(VANTA_MS)
    expect(t.gomd()).toBe(false)
  })
  it('ligger kvar om markören står i ett fält utan tangentbord, men göms vid trycket', () => {
    const f = falt(), t = telefon({ aktiv: f })
    expect(t.logg).toEqual([])
    t.tryck(f)
    expect(t.gomd()).toBe(true)
  })
  it('visar menyn och slutar lyssna när den tas bort', () => {
    const t = telefon()
    tryckIn(t, falt())
    t.sluta()
    expect(t.gomd()).toBe(false)
    expect(t.lyssnare()).toBe(0)
  })
})

describe('ett skrivfält', () => {
  it('är något man skriver i', () => {
    for (const e of [{ tagName: 'INPUT', type: 'text' }, { tagName: 'INPUT', type: 'search' }, { tagName: 'TEXTAREA' }, { tagName: 'DIV', isContentEditable: true }]) expect(arSkrivfalt(e)).toBe(true)
    for (const e of [{ tagName: 'INPUT', type: 'checkbox' }, { tagName: 'SELECT' }, null]) expect(arSkrivfalt(e)).toBe(false)
  })
})

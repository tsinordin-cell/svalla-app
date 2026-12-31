import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { arMal, etikettFor, gaTillbakaTillRutten, harRuttKnapp, knappText, lasFranRutt, minnsRutten, noteraKlick, noteraSida, tasSkrollForRutt } from './franRutt'

function lagring() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
  }
}

let historik: { length: number; state: unknown; back: ReturnType<typeof vi.fn>; replaceState: (s: unknown) => void }
let rubrik: string | null = null

function sta(path: string, search = '') {
  window.location.pathname = path
  window.location.search = search
  window.location.href = 'https://svalla.se' + path + search
}

beforeEach(() => {
  rubrik = null
  historik = { length: 3, state: { __NA: true }, back: vi.fn(), replaceState(s: unknown) { historik.state = s } }
  // Samma lagring under båda namnen, som i en webbläsare: koden når den både
  // som sessionStorage och som window.sessionStorage (lib/lagring.ts).
  const session = lagring()
  vi.stubGlobal('sessionStorage', session)
  vi.stubGlobal('document', { querySelector: (s: string) => (s === 'h1' && rubrik !== null ? { textContent: rubrik } : null) })
  vi.stubGlobal('window', {
    location: { pathname: '/planera/abc', search: '?via=1,2', href: 'https://svalla.se/planera/abc?via=1,2' },
    scrollY: 640,
    history: historik,
    sessionStorage: session,
  })
})
afterEach(() => { vi.unstubAllGlobals() })

/** Står på `fran`, trycker på en länk till `mal` och landar där (ny historikpost). */
function tryck(mal: string, fran = '/planera/abc', search = '?via=1,2') {
  sta(fran, search)
  noteraSida(fran)
  minnsRutten(mal)
  noteraSida(mal)
  sta(mal)
  historik.state = { __NA: true }
}

describe('tillbaka till rutten', () => {
  it('minns rutten med valda stopp och visar pilen bara på sidan man gick till', () => {
    tryck('/o/fjaderholmarna')
    expect(lasFranRutt('/o/fjaderholmarna')?.tillbaka).toBe('/planera/abc?via=1,2')
    expect(lasFranRutt('/o/vaxholm')).toBeNull()
    expect(knappText(lasFranRutt('/o/fjaderholmarna')!)).toEqual({ text: 'Rutten', namn: 'Tillbaka till rutten' })
  })

  it('går bakåt när man står på posten man landade på', () => {
    tryck('/o/fjaderholmarna')
    lasFranRutt('/o/fjaderholmarna') // sidan visas: posten märks
    expect((historik.state as Record<string, unknown>).__NA).toBe(true)
    const push = vi.fn()
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, push)
    expect(historik.back).toHaveBeenCalledOnce()
    expect(push).not.toHaveBeenCalled()
  })

  it('öppnar ruttens adress när man har gått vidare på sidan', () => {
    tryck('/o/fjaderholmarna')
    const fran = lasFranRutt('/o/fjaderholmarna')!
    historik.state = { eNav: true } // en ny post på samma sida
    const push = vi.fn()
    gaTillbakaTillRutten(fran, push)
    expect(push).toHaveBeenCalledWith('/planera/abc?via=1,2')
    expect(historik.back).not.toHaveBeenCalled()
  })

  it('ger sidan man kom ifrån läget i listan en gång', () => {
    tryck('/o/fjaderholmarna')
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, vi.fn())
    expect(tasSkrollForRutt('/planera/annan')).toBeNull()
    expect(tasSkrollForRutt('/planera/abc')).toEqual({ y: 640, ark: 0 })
    expect(tasSkrollForRutt('/planera/abc')).toBeNull()
  })

  it('säger när pilen syns, utan att märka historiken', () => {
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(false)
    tryck('/o/fjaderholmarna')
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(true)
    expect(harRuttKnapp('/o/fjaderholmarna/komma-dit')).toBe(false)
    expect(historik.state).toEqual({ __NA: true })
  })

  it('minns panelens läge på dator', () => {
    vi.stubGlobal('document', { querySelector: (s: string) => (s === '.rv-ark' ? { scrollTop: 1210 } : null) })
    tryck('/o/yxlan')
    gaTillbakaTillRutten(lasFranRutt('/o/yxlan')!, vi.fn())
    expect(tasSkrollForRutt('/planera/abc')).toEqual({ y: 640, ark: 1210 })
  })

  it('ingen pil om man kom till ön på annat sätt', () => {
    tryck('/o/ingaro')
    expect(harRuttKnapp('/o/ingaro')).toBe(true)
    // Går vidare till en annan sida och sedan till ön igen (ny historikpost).
    noteraSida('/o/ingaro/komma-dit')
    noteraSida('/o/ingaro')
    historik.state = { __NA: true }
    expect(harRuttKnapp('/o/ingaro')).toBe(false)
    expect(lasFranRutt('/o/ingaro')).toBeNull()
  })

  it('ett trasigt sparat värde räknas som inget sparat, och nästa tryck fungerar', () => {
    window.sessionStorage.setItem('svalla:bakat', '{inte json')
    window.sessionStorage.setItem('svalla:sidor', 'inte heller')
    expect(lasFranRutt('/o/fjaderholmarna')).toBeNull()
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(false)
    tryck('/o/fjaderholmarna')
    expect(lasFranRutt('/o/fjaderholmarna')?.tillbaka).toBe('/planera/abc?via=1,2')
  })

  it('ingen pil när man öppnar ön direkt', () => {
    noteraSida('/feed')
    expect(harRuttKnapp('/o/ingaro')).toBe(false)
  })

  it('pilen syns medan sidbytet ännu inte noterats', () => {
    noteraSida('/planera/abc')
    minnsRutten('/o/ingaro')
    expect(harRuttKnapp('/o/ingaro')).toBe(true)
  })
})

describe('tillbaka från varje väg in', () => {
  it('Öar-fliken i Planera ger "Öar" och går tillbaka dit, till samma ställe', () => {
    tryck('/o/resaro', '/rutter', '?vy=oar')
    const fran = lasFranRutt('/o/resaro')!
    expect(fran.tillbaka).toBe('/rutter?vy=oar')
    expect(knappText(fran)).toEqual({ text: 'Öar', namn: 'Tillbaka till öarna' })
    gaTillbakaTillRutten(fran, vi.fn())
    expect(historik.back).toHaveBeenCalledOnce()
    expect(tasSkrollForRutt('/rutter')).toEqual({ y: 640, ark: 0 })
  })

  it.each([
    ['/oar', '', 'Öar'],
    ['/oar/dagstur', '', 'Öar'],
    ['/sok', '?q=bastu', 'Sök'],
    ['/upptack', '', 'Utforska'],
    ['/karta', '', 'Kartan'],
    ['/feed', '', 'Flödet'],
    ['/guide', '', 'Thorkel'],
    ['/', '', 'Start'],
    ['/planera', '', 'Planera'],
    ['/planera/ny', '?till=orno', 'Planera'],
    ['/rutter', '', 'Rutter'],
    ['/rutter', '?vy=farjor', 'Färjor'],
  ])('från %s%s står det "%s"', (fran, search, text) => {
    tryck('/upptack/orno-krog', fran, search)
    expect(lasFranRutt('/upptack/orno-krog')?.etikett).toBe(text)
    expect(lasFranRutt('/upptack/orno-krog')?.tillbaka).toBe(fran + search)
  })

  it('från en ö eller plats står dess namn', () => {
    rubrik = 'Ornö'
    tryck('/upptack/orno-krog', '/o/orno', '')
    expect(knappText(lasFranRutt('/upptack/orno-krog')!)).toEqual({ text: 'Ornö', namn: 'Tillbaka till Ornö' })
  })

  it('långa sidnamn blir "Tillbaka"', () => {
    rubrik = 'Badplatser i Stockholms skärgård och Mälaren'
    tryck('/o/orno', '/bastu-och-bad', '')
    expect(knappText(lasFranRutt('/o/orno')!)).toEqual({ text: 'Tillbaka', namn: 'Tillbaka till sidan innan' })
  })

  it('Öar-listan, sedan en plats på ön: tillbaka till ön visar "Öar" igen', () => {
    tryck('/o/orno', '/rutter', '?vy=oar')
    lasFranRutt('/o/orno') // ösidan visas och märks
    const oPost = historik.state
    rubrik = 'Ornö'
    tryck('/upptack/orno-krog', '/o/orno', '')
    expect(lasFranRutt('/upptack/orno-krog')?.etikett).toBe('Ornö')
    // Pilen på platsen: ett steg bakåt, till öns historikpost.
    gaTillbakaTillRutten(lasFranRutt('/upptack/orno-krog')!, vi.fn())
    expect(historik.back).toHaveBeenCalledOnce()
    sta('/o/orno')
    noteraSida('/o/orno')
    historik.state = oPost
    expect(lasFranRutt('/o/orno')?.etikett).toBe('Öar')
  })

  it('ett kopierat märke från förra sidan ger ingen fel pil', () => {
    tryck('/o/orno', '/rutter', '?vy=oar')
    lasFranRutt('/o/orno')
    const markt = historik.state
    // Utan nytt tryck: ny sida med samma märke i historiken, öppnad på annat sätt.
    noteraSida('/o/dalaro')
    historik.state = markt
    expect(lasFranRutt('/o/dalaro')).toBeNull()
  })

  it('direktlänk: ingen pil från listan, sidan visar sin reservpil', () => {
    tryck('/o/resaro', '/rutter', '?vy=oar')
    noteraSida('/upptack')
    noteraSida('/o/resaro')
    historik.state = { __NA: true }
    expect(lasFranRutt('/o/resaro')).toBeNull()
  })
})

describe('trycket på länkar', () => {
  function klick(href: string, extra: Partial<{ button: number; metaKey: boolean; target: string }> = {}) {
    const a = { getAttribute: () => href, target: extra.target ?? '', hasAttribute: () => false }
    return noteraKlick({ button: extra.button ?? 0, metaKey: extra.metaKey ?? false, ctrlKey: false, shiftKey: false, altKey: false, target: { closest: () => a } })
  }

  it('minns bara länkar till öar och platser', () => {
    sta('/sok', '?q=bad')
    expect(klick('/o/orno')).toBe('/o/orno')
    expect(klick('/upptack/orno-krog?x=1')).toBe('/upptack/orno-krog')
    expect(klick('/o/orno/komma-dit')).toBeNull()
    expect(klick('/feed')).toBeNull()
    expect(klick('https://example.com/o/orno')).toBeNull()
  })

  it('struntar i ny flik och andra knappar', () => {
    sta('/sok')
    expect(klick('/o/orno', { metaKey: true })).toBeNull()
    expect(klick('/o/orno', { button: 1 })).toBeNull()
    expect(klick('/o/orno', { target: '_blank' })).toBeNull()
  })

  it('känner igen ö- och platssidor', () => {
    expect(arMal('/o/orno')).toBe(true)
    expect(arMal('/upptack/abc')).toBe(true)
    expect(arMal('/o/orno/boende')).toBe(false)
    expect(arMal('/upptack')).toBe(false)
    expect(etikettFor('/rutter', '?vy=oar')).toBe('Öar')
  })
})

describe('öns undersidor', () => {
  it('heter som flikarna', () => {
    rubrik = 'Restauranger på Ornö'
    tryck('/upptack/orno-brodbod-deli', '/o/orno/restauranger', '')
    expect(lasFranRutt('/upptack/orno-brodbod-deli')?.etikett).toBe('Restauranger')
    expect(etikettFor('/o/orno/komma-dit')).toBe('Komma dit')
  })
})

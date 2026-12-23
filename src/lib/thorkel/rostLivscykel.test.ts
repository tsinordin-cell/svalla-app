import { describe, expect, it, vi } from 'vitest'
import { lyssnaNarSidanLamnas, sidanArDold, type RostLivscykelMal } from './rostLivscykel'

function fejkMal(start: { visibilityState?: string; hidden?: boolean } = {}) {
  const dokumentLyss = new Map<string, Set<EventListener>>()
  const fonsterLyss = new Map<string, Set<EventListener>>()

  const lagg = (karta: Map<string, Set<EventListener>>, typ: string, lyssnare: EventListener) => {
    const set = karta.get(typ) ?? new Set()
    set.add(lyssnare)
    karta.set(typ, set)
  }
  const taBort = (karta: Map<string, Set<EventListener>>, typ: string, lyssnare: EventListener) => {
    karta.get(typ)?.delete(lyssnare)
  }
  const skicka = (karta: Map<string, Set<EventListener>>, typ: string) => {
    for (const lyssnare of karta.get(typ) ?? []) lyssnare(new Event(typ))
  }

  const dokument = {
    visibilityState: start.visibilityState ?? 'visible',
    hidden: start.hidden ?? false,
    addEventListener: (typ: string, lyssnare: EventListener) => lagg(dokumentLyss, typ, lyssnare),
    removeEventListener: (typ: string, lyssnare: EventListener) => taBort(dokumentLyss, typ, lyssnare),
    skicka: (typ: string) => skicka(dokumentLyss, typ),
    antal: (typ: string) => dokumentLyss.get(typ)?.size ?? 0,
  }
  const fonster = {
    addEventListener: (typ: string, lyssnare: EventListener) => lagg(fonsterLyss, typ, lyssnare),
    removeEventListener: (typ: string, lyssnare: EventListener) => taBort(fonsterLyss, typ, lyssnare),
    skicka: (typ: string) => skicka(fonsterLyss, typ),
    antal: (typ: string) => fonsterLyss.get(typ)?.size ?? 0,
  }

  const mal: RostLivscykelMal = { dokument, fonster }
  return { mal, dokument, fonster }
}

describe('sidanArDold', () => {
  it('är sann när sidan är hidden', () => {
    expect(sidanArDold({ visibilityState: 'hidden' })).toBe(true)
    expect(sidanArDold({ visibilityState: 'visible', hidden: true })).toBe(true)
  })

  it('är falsk när sidan syns', () => {
    expect(sidanArDold({ visibilityState: 'visible', hidden: false })).toBe(false)
  })
})

describe('lyssnaNarSidanLamnas', () => {
  it('stoppar när fliken blir hidden', () => {
    const { mal, dokument } = fejkMal()
    const onLamna = vi.fn()
    lyssnaNarSidanLamnas(onLamna, mal)

    dokument.visibilityState = 'hidden'
    dokument.hidden = true
    dokument.skicka('visibilitychange')
    expect(onLamna).toHaveBeenCalledTimes(1)
  })

  it('stoppar inte när sidan syns igen eller fortfarande syns', () => {
    const { mal, dokument } = fejkMal()
    const onLamna = vi.fn()
    lyssnaNarSidanLamnas(onLamna, mal)

    dokument.skicka('visibilitychange')
    dokument.visibilityState = 'visible'
    dokument.skicka('visibilitychange')
    expect(onLamna).not.toHaveBeenCalled()
  })

  it('stoppar på pagehide och freeze, även om visibility fortfarande är visible', () => {
    const { mal, dokument, fonster } = fejkMal()
    const onLamna = vi.fn()
    lyssnaNarSidanLamnas(onLamna, mal)

    fonster.skicka('pagehide')
    dokument.skicka('freeze')
    expect(onLamna).toHaveBeenCalledTimes(2)
  })

  it('lyssnar inte på blur, så mikrofonfrågan lämnar samtalet igång', () => {
    const { mal, fonster } = fejkMal()
    const onLamna = vi.fn()
    lyssnaNarSidanLamnas(onLamna, mal)

    expect(fonster.antal('blur')).toBe(0)
    fonster.skicka('blur')
    expect(onLamna).not.toHaveBeenCalled()
  })

  it('slutar lyssna efter avregistrering', () => {
    const { mal, dokument, fonster } = fejkMal()
    const onLamna = vi.fn()
    const sluta = lyssnaNarSidanLamnas(onLamna, mal)
    sluta()

    dokument.visibilityState = 'hidden'
    dokument.skicka('visibilitychange')
    fonster.skicka('pagehide')
    dokument.skicka('freeze')
    expect(onLamna).not.toHaveBeenCalled()
    expect(dokument.antal('visibilitychange')).toBe(0)
    expect(fonster.antal('pagehide')).toBe(0)
  })
})

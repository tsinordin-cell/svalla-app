/**
 * Vad ett stopp längs rutten är (2026-12-29).
 *
 * Etiketten följde förut bara intresset som stoppet matchade. En krog med egen
 * brygga matchar "brygga" och stod därför som "Gästhamn": The Old Smokehouse
 * och Fjäderholmarnas Krog på Toms rutt, 17 sparade stopp totalt. Platsens egen
 * typ går nu först, intresset gäller när typen inte säger något annat.
 */
export type StoppSlag = {
  typ: string
  ikon: 'utensils' | 'sun' | 'waves' | 'anchor' | 'leaf' | 'fuel' | 'pin'
  farg: string
}

const KROG: StoppSlag = { typ: 'Krog', ikon: 'utensils', farg: '#e8924a' }
const HAMN: StoppSlag = { typ: 'Gästhamn', ikon: 'anchor', farg: '#1a4a5e' }
const MACK: StoppSlag = { typ: 'Bränsle', ikon: 'fuel', farg: '#c96e2a' }

const PER_TYP: Record<string, StoppSlag> = {
  restaurant: KROG,
  cafe: KROG,
  bar: KROG,
  fuel: MACK,
  pier: { ...HAMN, typ: 'Brygga' },
  pumpout: { ...HAMN, typ: 'Latrintömning' },
  nature_harbor: { ...HAMN, typ: 'Naturhamn' },
}

const PER_INTRESSE: Record<string, StoppSlag> = {
  'Krog längs rutten': KROG,
  'Bastu längs rutten': { typ: 'Bastu', ikon: 'sun', farg: '#d97706' },
  'Badplats längs rutten': { typ: 'Badplats', ikon: 'waves', farg: '#2d7aaa' },
  'Brygga att lägga till vid': HAMN,
  'Naturupplevelse längs rutten': { typ: 'Natur', ikon: 'leaf', farg: '#2a9d5c' },
  'Bränslestopp längs rutten': MACK,
}

export function stoppSlag(stopp: { type?: string | null; reason: string }): StoppSlag {
  return PER_TYP[(stopp.type ?? '').toLowerCase()]
    ?? PER_INTRESSE[stopp.reason]
    ?? { typ: stopp.reason, ikon: 'pin', farg: '#1e5c82' }
}

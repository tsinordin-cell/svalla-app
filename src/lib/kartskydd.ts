/**
 * Skydd runt MapLibre (2026-11-30).
 *
 * Tre fel dök upp efter bytet till MapLibre och OpenFreeMap:
 * WebGL som inte går att skapa, jumpTo mot en karta som aldrig blev till,
 * och ett ritfel när ett streckat lager saknar sin streckdata.
 */

type Behallare = { isConnected?: boolean }

type KartaMedBehallare = {
  getContainer?: () => Behallare | null | undefined
}

type KartaMedFel = {
  on: (typ: string, fn: (handelse?: { error?: unknown }) => void) => void
  _render?: (tid: number) => void
}

/** True när longitud och latitud är vanliga, ändliga tal. */
export function giltigtCentrum(lng: unknown, lat: unknown): boolean {
  return typeof lng === 'number' && typeof lat === 'number'
    && Number.isFinite(lng) && Number.isFinite(lat)
    && lng >= -180 && lng <= 180
    && lat >= -90 && lat <= 90
}

/**
 * Kartan finns och sitter kvar i sidan. Efter remove() är behållaren
 * bortkopplad, och då får kameran inte röras.
 */
export function kartanSitterKvar<T extends KartaMedBehallare>(map: T | null | undefined): map is T {
  if (!map || typeof map.getContainer !== 'function') return false
  try {
    const el = map.getContainer()
    return !!el && el.isConnected !== false
  } catch {
    return false
  }
}

/** WebGL går att skapa. Provet släpps direkt så det inte tar kartans kontext. */
export function webglFinns(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const duk = document.createElement('canvas')
    const gl = duk.getContext('webgl2') || duk.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/** MapLibre kastar det här när WebGL-kontexten inte blir till. */
export function arWebGLFel(fel: unknown): boolean {
  const text = fel instanceof Error ? fel.message : typeof fel === 'string' ? fel : ''
  return text.includes('Failed to initialize WebGL')
    || text.includes('webglcontextcreationerror')
    || text.includes('webglcontextlost')
}

/**
 * MapLibre 5 läser index 0 på ett streckfält som aldrig sattes.
 * Felet är TypeError med just den texten, inne i ritningen.
 */
export function arOdefinieratIndex(fel: unknown): boolean {
  return fel instanceof TypeError
    && typeof fel.message === 'string'
    && fel.message.includes("reading '0'")
}

/**
 * Lyssnar på WebGL-fel och fångar ritfelet med saknad streckdata,
 * så att det inte blir ett ohanterat fel. vidRas anropas en gång.
 */
export function bevakaKartfel(map: KartaMedFel, vidRas: () => void): void {
  let rasat = false
  const ras = () => {
    if (rasat) return
    rasat = true
    vidRas()
  }

  map.on('error', (handelse) => {
    if (arWebGLFel(handelse?.error)) ras()
  })
  map.on('webglcontextlost', () => ras())

  const rita = map._render
  if (typeof rita !== 'function') return
  map._render = function (this: unknown, tid: number) {
    try {
      return rita.call(this, tid)
    } catch (fel) {
      if (arOdefinieratIndex(fel)) {
        ras()
        return undefined
      }
      throw fel
    }
  }
}

/** Minst två ändliga längder, inga hål. Det är det MapLibre kan rita som streck. */
export function streckArHelt(streck: unknown): streck is number[] {
  return Array.isArray(streck)
    && streck.length >= 2
    && streck.every((tal) => typeof tal === 'number' && Number.isFinite(tal) && tal >= 0)
}

/**
 * Konstant line-dasharray i MapLibre 5 använder ett fält som kan vara
 * osatt, och då kraschar ritningen. Samma mönster som ett steg-uttryck
 * ritas likadant men bär med sig talen.
 */
export function streckUttryck(streck: number[]): unknown[] {
  return ['step', ['zoom'], ['literal', streck], 24, ['literal', streck]]
}

/** True när värdet är ett streckUttryck med hela tal. */
export function arSakertStreck(varde: unknown): boolean {
  if (!Array.isArray(varde) || varde.length !== 5) return false
  if (varde[0] !== 'step') return false
  if (!Array.isArray(varde[1]) || varde[1][0] !== 'zoom') return false
  if (varde[3] !== 24) return false
  return arLiteral(varde[2]) && arLiteral(varde[4])
}

function arLiteral(varde: unknown): boolean {
  return Array.isArray(varde) && varde.length === 2 && varde[0] === 'literal' && streckArHelt(varde[1])
}

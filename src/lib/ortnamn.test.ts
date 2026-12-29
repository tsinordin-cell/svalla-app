import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchOrtnamn, fetchPlaceName } from './weatherGrid'

function nominatim(address: Record<string, string>) {
  const f = vi.fn(async () => new Response(JSON.stringify({ address }), { status: 200 }))
  vi.stubGlobal('fetch', f)
  return f
}
afterEach(() => vi.unstubAllGlobals())

describe('ortnamn för en position', () => {
  it('samma uppslag ger gemener på Planera och versaler i Flöde, med ett enda anrop', async () => {
    const f = nominatim({ municipality: 'Orusts kommun', county: 'Västra Götalands län' })
    expect(await fetchOrtnamn(58.21, 11.68)).toBe('Orust')
    expect(await fetchPlaceName(58.21, 11.68)).toBe('ORUST')
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('ett län är ingen ort på Planera, men Flöde visar det som förut', async () => {
    nominatim({ county: 'Stockholms län' })
    expect(await fetchOrtnamn(59.01, 19.51)).toBeNull()
    expect(await fetchPlaceName(59.01, 19.51)).toBe('STOCKHOLMS')
  })
})

import { describe, expect, it } from 'vitest'
import { Databasfel, kastaVidDatabasfel } from './databasfel'
import { hamtaMedOmforsok, PLATSFRAGA_TIMEOUT_MS } from './hamtaMedOmforsok'

const RAD = { id: 'aspero-ostra-brygga' }

function fel504(meddelande: string) {
  return {
    data: null,
    error: { message: meddelande },
    status: 504,
    statusText: 'Gateway Timeout',
  }
}

describe('hamtaMedOmforsok', () => {
  it('använder 10 s som tidsgräns', () => {
    expect(PLATSFRAGA_TIMEOUT_MS).toBe(10_000)
  })

  it('tar raden när andra försöket svarar 200 efter en 504', async () => {
    let gang = 0
    const svar = await hamtaMedOmforsok(async () => {
      gang += 1
      if (gang === 1) return fel504('<html>504 Gateway Timeout</html>')
      return { data: RAD, error: null, status: 200, statusText: 'OK' }
    })
    expect(gang).toBe(2)
    expect(svar.data).toEqual(RAD)
    expect(svar.error).toBeNull()
  })

  it('kastar Databasfel när båda försöken ger 504', async () => {
    let gang = 0
    const svar = await hamtaMedOmforsok(async () => {
      gang += 1
      return fel504(gang === 1 ? 'forsta 504' : 'andra 504')
    })
    expect(gang).toBe(2)
    expect(() => kastaVidDatabasfel(svar.error, 'upptack/[id]')).toThrow(Databasfel)
    expect(() => kastaVidDatabasfel(svar.error, 'upptack/[id]')).toThrow(/upptack\/\[id\]/)
    expect(() => kastaVidDatabasfel(svar.error, 'upptack/[id]')).toThrow(/andra 504/)
  })

  it('avbryter ett hängande försök och försöker en gång till', async () => {
    let gang = 0
    let forsta: AbortSignal | undefined
    const start = Date.now()
    const svar = await hamtaMedOmforsok(async (signal) => {
      gang += 1
      if (gang === 1) {
        forsta = signal
        await new Promise<void>((resolve) => {
          if (signal.aborted) resolve()
          else signal.addEventListener('abort', () => resolve(), { once: true })
        })
        return {
          data: null,
          error: {
            code: '',
            message: 'AbortError: The operation was aborted.',
            hint: 'Request was aborted (timeout or manual cancellation)',
          },
          status: 0,
          statusText: '',
        }
      }
      return { data: RAD, error: null, status: 200, statusText: 'OK' }
    }, 30)
    expect(gang).toBe(2)
    expect(forsta?.aborted).toBe(true)
    expect(Date.now() - start).toBeLessThan(2_000)
    expect(svar.data).toEqual(RAD)
  })

  it('försöker inte om vid PGRST116 eller 22P02 och ger null', async () => {
    for (const kod of ['PGRST116', '22P02']) {
      let gang = 0
      const svar = await hamtaMedOmforsok(async () => {
        gang += 1
        return {
          data: null,
          error: {
            code: kod,
            message: kod === 'PGRST116'
              ? 'JSON object requested, multiple (or no) rows returned'
              : 'invalid input syntax for type uuid',
          },
          status: 400,
          statusText: 'Bad Request',
        }
      })
      expect(gang).toBe(1)
      expect(() => kastaVidDatabasfel(svar.error, 'upptack/[id]')).not.toThrow()
      expect(svar.data).toBeNull()
    }
  })

  it('försöker om när anropet kastar AbortError', async () => {
    let gang = 0
    const svar = await hamtaMedOmforsok(async () => {
      gang += 1
      if (gang === 1) throw new DOMException('The operation was aborted.', 'AbortError')
      return { data: RAD, error: null, status: 200, statusText: 'OK' }
    })
    expect(gang).toBe(2)
    expect(svar.data).toEqual(RAD)
  })

  it('kastar Databasfel utan omförsök när felet har en postgreskod', async () => {
    let gang = 0
    const svar = await hamtaMedOmforsok(async () => {
      gang += 1
      return {
        data: null,
        error: {
          code: '57P01',
          message: 'terminating connection due to administrator command',
        },
        status: 400,
        statusText: 'Bad Request',
      }
    })
    expect(gang).toBe(1)
    expect(() => kastaVidDatabasfel(svar.error, 'upptack/[id]')).toThrow(Databasfel)
  })

  it('frågar bara en gång när första försöket ger en rad', async () => {
    let gang = 0
    const svar = await hamtaMedOmforsok(async () => {
      gang += 1
      return { data: RAD, error: null, status: 200, statusText: 'OK' }
    })
    expect(gang).toBe(1)
    expect(svar.data).toEqual(RAD)
  })
})

import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { HANTVERKARE, YRKE_ETIKETT, type Yrke } from '@/app/o/hantverkare-data'
import { YRKE_IKON, bildRad, ikonYrke } from './hantverkarBild'

describe('ikonen på hantverkarkortet', () => {
  it('visar yrket som listan handlar om, annars det första', () => {
    const oct: Yrke[] = ['totalentreprenad', 'snickare', 'markarbete', 'betong', 'sjotransport']
    expect(ikonYrke(oct, ['sjotransport'])).toBe('sjotransport')
    expect(ikonYrke(oct, ['markarbete', 'brunnsborrning'])).toBe('markarbete')
    expect(ikonYrke(oct, ['batmekaniker'])).toBe('totalentreprenad')
    expect(ikonYrke(oct)).toBe('totalentreprenad')
    expect(ikonYrke([])).toBeUndefined()
  })
  it('har en målad ikon för varje yrke', () => {
    for (const yrke of Object.keys(YRKE_ETIKETT) as Yrke[]) {
      expect(existsSync(join(process.cwd(), 'public/ikoner', `${YRKE_IKON[yrke]}.webp`)), yrke).toBe(true)
    }
  })
})

describe('raden om bild och logga', () => {
  it('nämner bara det som visas', () => {
    expect(bildRad(false, false)).toBe('')
    expect(bildRad(true, true)).toBe('Bild och logga från företaget.')
    expect(bildRad(false, true)).toBe('Logga från företaget.')
    expect(bildRad(true, false, 'Anna Ek')).toBe('Bild från företaget. Foto: Anna Ek.')
    expect(bildRad(false, true, 'Anna Ek')).toBe('Logga från företaget.')
  })
})

describe('bilder och loggor i registret', () => {
  it('ligger i vår egen Storage och har datum för företagets ja', () => {
    for (const h of HANTVERKARE) for (const b of [h.bild, h.logga]) {
      if (!b) continue
      expect(b.url, h.slug).toContain(`/storage/v1/object/public/images/hantverkare/${h.slug}/`)
      expect(b.ja, h.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
})

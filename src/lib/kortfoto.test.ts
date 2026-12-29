import { describe, it, expect } from 'vitest'
import { kortfoto, kallsida } from './kortfoto'
import { OBILDER } from '@/app/o/obilder.generated'

describe('kortfoto', () => {
  it('använder öns valda Commons-foto när det finns', () => {
    const k = kortfoto('sandhamn', 250)!
    expect(k.url).toContain('/250px-')
    expect(k.kalla).toBe(OBILDER.sandhamn!.kalla)
  })
  it('använder toppbilden från ösidan när OBILDER saknar ön', () => {
    for (const s of ['mjalton', 'hasko', 'klaveron', 'kopstadso', 'hartso']) {
      expect(OBILDER[s]).toBeUndefined()
      expect(kortfoto(s)?.url).toBeTruthy()
    }
  })
  it('har fotograf och licens på varje foto', () => {
    for (const s of ['mjalton', 'inlangan', 'gasoren', 'oro-misterhult', 'enskar', 'balgo']) {
      expect(kortfoto(s)!.fotograf).not.toBe('')
      expect(kortfoto(s)!.licens).not.toBe('')
    }
  })
  it('ger inget påhittat foto för en ö som saknar', () => {
    expect(kortfoto('finns-inte')).toBeUndefined()
  })
  it('räknar ut källsidan för Flickr och Riksantikvarieämbetet', () => {
    expect(kallsida('https://live.staticflickr.com/8308/7802957904_718758ef7e_b.jpg')).toBe('https://www.flickr.com/photo.gne?id=7802957904')
    expect(kallsida('https://pub.raa.se/dokumentation/55471543-7795-45a2-914f-1ffec183ff19/visning/1')).toBe('https://pub.raa.se/dokumentation/55471543-7795-45a2-914f-1ffec183ff19')
  })
})

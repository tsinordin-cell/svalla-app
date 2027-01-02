import { describe, expect, it } from 'vitest'
import { GUIDES, PUBLICERADE_GUIDER } from '@/app/guider/guides-data'
import { getGuideContent } from '@/app/guider/[slug]/guide-content'
import { utanHtmlKommentarer } from '@/lib/htmlKommentarer'
import { filbild } from '@/lib/platsbilder'
import { allText, delaGuide, renText } from './delaGuide'
import { TOPPFOTO } from './toppfoto'
import { TID_PA_ON, guideFoto, hamtaUnderlag, oFoto, sidokort } from './underlag'

// Mellanslag och kolon räknas inte: delningen sätter ihop namn och text på nytt.
const jamfor = (t: string) => t.replace(/[\s:]+/g, '')
const lankar = (h: string) => [...h.matchAll(/href="([^"]+)"/g)].map(m => m[1]).sort()

describe('guidernas text faller aldrig bort när den delas i kort och listor', () => {
  it('varje guide har exakt samma ord i samma ordning', () => {
    const fel = GUIDES.filter(g => {
      const html = utanHtmlKommentarer(getGuideContent(g.slug))
      return jamfor(allText(delaGuide(html))) !== jamfor(renText(html))
    }).map(g => g.slug)
    expect(fel).toEqual([])
  })

  it('varje länk finns kvar', () => {
    const fel = GUIDES.filter(g => {
      const html = utanHtmlKommentarer(getGuideContent(g.slug))
      const d = delaGuide(html)
      const efter = [d.ingress, ...d.avsnitt.map(a => a.block)].flat()
        .map(b => b.typ === 'lista' ? b.punkter.map(p => (p.titel ?? '') + p.text).join('') : b.html).join('')
      return lankar(html).join() !== lankar(efter).join()
    }).map(g => g.slug)
    expect(fel).toEqual([])
  })

  it('varje avsnitt har en egen adress på sidan', () => {
    for (const g of GUIDES) {
      const id = hamtaUnderlag(g.slug)!.avsnitt.map(a => a.id)
      expect(new Set(id).size, g.slug).toBe(id.length)
    }
  })
})

describe('guidernas toppfoton', () => {
  it('varje handvalt foto finns i platsbilder.ts och hör till en guide som finns', () => {
    const slugs = new Set(GUIDES.map(g => g.slug))
    for (const [slug, fil] of Object.entries(TOPPFOTO)) {
      expect(slugs.has(slug), slug).toBe(true)
      expect(filbild(fil)?.fotograf, `${slug}: ${fil}`).toBeTruthy()
    }
  })

  it('bara guiderna i listan saknar foto', () => {
    const SAKNAR: string[] = []
    expect(PUBLICERADE_GUIDER.filter(g => !guideFoto(g.slug)).map(g => g.slug).sort()).toEqual(SAKNAR)
  })
})

describe('staplarna med tid på ön', () => {
  it('varje dag i listan finns i guidens text', () => {
    for (const [slug, oar] of Object.entries(TID_PA_ON)) {
      const text = getGuideContent(slug)
      for (const dagar of Object.values(oar)) for (const dag of Object.keys(dagar)) expect(text, dag).toContain(dag)
    }
  })
})

describe('fotot bredvid textavsnitten', () => {
  it('länkar till en guide eller ö som finns, och visas aldrig två gånger', () => {
    const guider = new Set(PUBLICERADE_GUIDER.map(g => `/guider/${g.slug}`))
    for (const g of PUBLICERADE_GUIDER) {
      const visade = new Set<string>()
      for (const a of hamtaUnderlag(g.slug)?.avsnitt ?? []) {
        const k = sidokort(a, g.slug, visade)
        if (!k) continue
        expect(visade.has(k.foto.url), `${g.slug}: ${a.rubrik}`).toBe(false)
        expect(guider.has(k.href) || (k.href.startsWith('/o/') && !!oFoto(k.href.slice(3))), k.href).toBe(true)
        visade.add(k.foto.url)
      }
    }
  })
})

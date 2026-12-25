import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const las = (f: string) => readFileSync(`src/components/${f}`, 'utf8')

/** Toms iPhone 2026-12-25: rutor som inte laddades syntes som stora blå frågetecken på turkorten. */
describe('kartrutor', () => {
  it('turkartan och platskartan i meddelanden ritar rutor bara genom Kartruta', () => {
    expect(las('RouteMapSVG.tsx')).toContain('<KartrutaSvg')
    expect(las('RouteMapSVG.tsx')).not.toMatch(/<image\s/)
    expect(las('meddelanden/Delar.tsx')).toContain('<KartrutaImg')
    expect(las('meddelanden/Delar.tsx')).not.toMatch(/<img[^>]*(openstreetmap|openseamap)/)
  })
  it('en ruta är osynlig tills den laddats och provas bara en gång till', () => {
    const kod = las('Kartruta.tsx')
    expect(kod).toContain('opacity: klar ? 1 : 0')
    expect(kod).toMatch(/if \(forsok === 0\)/)
  })
})

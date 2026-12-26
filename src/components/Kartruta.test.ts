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
  it('en ruta göms bara vid fel, så att kartan aldrig blir tom, och provas bara en gång till', () => {
    const kod = las('Kartruta.tsx')
    expect(kod).toContain('fel ? { opacity: 0 } : undefined')
    expect(kod).not.toContain('onLoad')
    expect(kod).toMatch(/if \(forsok === 0\)/)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { getGuideContent } from './guide-content'

// Raderna från datumrattelser/vecka-52.md som byter till dåtid av sig själva.
const RADER = [
  { slug: 'aspo-sturko-guide', dag: '2027-01-02', fore: 'Från 1 januari 2027 gäller en ny tidtabell för Aspöleden', efter: 'Sedan 1 januari 2027 gäller en ny tidtabell för Aspöleden' },
  { slug: 'host-blekinge-skargard', dag: '2027-01-02', fore: 'Under jullovet har museet extra öppet', efter: 'Under jullovet hade museet extra öppet' },
  { slug: 'nyar-skargarden', dag: '2027-01-01', fore: 'har publicerat nyårsfirande den 31 december 2026', efter: 'hade nyårsfirande den 31 december 2026' },
  { slug: 'nyar-skargarden', dag: '2027-01-02', fore: 'Djurönäset på Djurö har ett nyårspaket', efter: 'Djurönäset på Djurö hade ett nyårspaket' },
  { slug: 'vinter-bohuslan', dag: '2027-01-07', fore: 'Parken har öppet under jullovet', efter: 'Parken hade öppet under jullovet' },
  { slug: 'weekendresa-host-havet', dag: '2027-01-07', fore: 'Under jullovet har parken öppet', efter: 'Under jullovet hade parken öppet' },
]

// 23:59 svensk tid kvällen före bytesdagen, och 00:01 på bytesdagen (vintertid, UTC+1).
function kvallenFore(dag: string) {
  const d = new Date(`${dag}T00:00:00Z`)
  d.setUTCMinutes(d.getUTCMinutes() - 61)
  return d
}
function strax(dag: string) {
  const d = new Date(`${dag}T00:00:00Z`)
  d.setUTCMinutes(d.getUTCMinutes() - 59)
  return d
}

afterEach(() => { vi.useRealTimers() })

describe('guiderna byter till dåtid på rätt dag', () => {
  for (const r of RADER) {
    it(`${r.slug}: framtid kvällen före ${r.dag}`, () => {
      vi.useFakeTimers(); vi.setSystemTime(kvallenFore(r.dag))
      const html = getGuideContent(r.slug)
      expect(html).toContain(r.fore)
      expect(html).not.toContain(r.efter)
    })
    it(`${r.slug}: dåtid från midnatt ${r.dag}`, () => {
      vi.useFakeTimers(); vi.setSystemTime(strax(r.dag))
      const html = getGuideContent(r.slug)
      expect(html).toContain(r.efter)
      expect(html).not.toContain(r.fore)
    })
  }
})

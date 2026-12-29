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
  // Raderna från /team-kortet för vecka 53 (2026-12-28).
  { slug: 'weekendresa-host-havet', dag: '2026-12-31', fore: 'Havets Hus har öppet varje dag', efter: 'Havets Hus hade öppet varje dag' },
  { slug: 'romantisk-skargard', dag: '2026-12-31', fore: 'och har ett nyårspaket med incheckning', efter: '20 december, och ett nyårspaket med incheckning' },
  { slug: 'skargard-pa-budget', dag: '2027-01-11', fore: 'jullovet pågår', efter: 'jullovet var 15 december' },
  { slug: 'vinter-oland', dag: '2027-01-12', fore: 'håller sedan stängt', efter: 'höll sedan stängt' },
  { slug: 'november-skargard', dag: '2027-01-17', fore: 'Kusthotellets restaurang har vintertider', efter: 'Kusthotellets restaurang hade vintertider' },
  { slug: 'weekendresa-host-havet', dag: '2027-01-17', fore: 'Restaurangen har vintertider', efter: 'Restaurangen hade vintertider' },
  { slug: 'wellness-retreat-skargarden', dag: '2027-01-18', fore: 'finns RE:START yogaretreat', efter: 'finns Gnistrande vinterretreat' },
  { slug: 'wellness-retreat-skargarden', dag: '2027-01-25', fore: 'finns Gnistrande vinterretreat', efter: 'finns en yogaretreat med Petra Wireklint' },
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

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DATUMBYTEN, losDatumbyten } from '@/lib/datumbyte'
import { GUIDES } from '../guides-data'

function synligText(html: string) {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('nyårsguiden efter trettondagen', () => {
  // Formuleringar i nutid eller framtid som inte får stå kvar när allt har passerat.
  const KVAR_I_NUTID = [
    'har publicerat', 'vilka har nyårspaket', 'bokningen för nyår 2026 är öppen', 'Nyårssidan har',
    'Bokningen är öppen', 'skjuter själv inte', 'går Strömmas', 'Du kan gå ombord', 'lägger ut klockan',
    'I priset ingår', 'Det kostar från', 'Boka på', 'serverar Grand Hotel', 'Supén börjar', 'du bokar på',
    'här finns inga nyårspaket', 'inte firar nyår', 'Hur går båtarna', 'har redan publicerat',
    'trafiken går som', 'går som en fredag', 'när det närmar sig', 'gäller i mån av plats',
    'Läs mer och boka', 'Djurönäset på Djurö har', 'Seglarhotell på Sandhamn har', 'ingår enligt hotellet',
    'som i år infaller', 'Menyer och slutliga program är', 'som på sin egen webbplats visar',
  ]

  it('sidan har inga nyårsformuleringar kvar i nutid den 8 januari', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-08T08:00:00Z'))
    const text = synligText(getGuideContent('nyar-skargarden'))
    for (const fras of KVAR_I_NUTID) expect(text, fras).not.toContain(fras)
  })

  it('frågor och svar har inga nyårsformuleringar kvar i nutid den 8 januari', () => {
    const nu = new Date('2027-01-08T08:00:00Z')
    const guide = GUIDES.find(g => g.slug === 'nyar-skargarden')!
    const text = guide.faqs!.map(f => `${losDatumbyten(f.q, nu)} ${losDatumbyten(f.a, nu)}`).join(' ')
    for (const fras of ['Var kan man', 'Hur går båtarna', 'går trafiken', 'Hur tar man sig hem', 'går Waxholmsbolagets', 'Vad ingår', 'Det varierar', 'har en nyårshelg', 'serverar Grand', 'går Strömmas', 'är begränsat']) {
      expect(text, fras).not.toContain(fras)
    }
    expect(text).not.toContain('{{fran:')
  })

  it('i dag står sidan kvar som förut', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-27T12:00:00Z'))
    const text = synligText(getGuideContent('nyar-skargarden'))
    expect(text).toContain('vilka har nyårspaket')
    expect(text).toContain('Nyårsafton torsdag 31 december: trafiken går som en lördag.')
    expect(text).not.toContain('gick som')
  })
})

describe('frågor och svar i romantisk-skargard', () => {
  it('byter nyårshelgen till dåtid den 31 december', () => {
    const svar = GUIDES.find(g => g.slug === 'romantisk-skargard')!.faqs!.map(f => f.a).join(' ')
    const fore = losDatumbyten(svar, kvallenFore('2026-12-31'))
    const efter = losDatumbyten(svar, strax('2026-12-31'))
    expect(fore).toContain('20 december 2026 och har en nyårshelg med incheckning 30 december.')
    expect(efter).toContain('20 december 2026 och en nyårshelg med incheckning 30 december.')
    expect(fore + efter).not.toContain('{{fran:')
  })
})

describe('listan över datumbyten stämmer med källfilerna', () => {
  it('varje sida med fran() finns i DATUMBYTEN med rätt dagar, och tvärtom', () => {
    const rot = resolve(__dirname, '../../../..')
    const gc = readFileSync(resolve(rot, 'src/app/guider/[slug]/guide-content.ts'), 'utf8')
    const gd = readFileSync(resolve(rot, 'src/app/guider/guides-data.ts'), 'utf8')
    const funna = new Map<string, Set<string>>()
    const lagg = (slug: string, dag: string) => { const k = `/guider/${slug}`; if (!funna.has(k)) funna.set(k, new Set()); funna.get(k)!.add(dag) }
    const starter = [...gc.matchAll(/\n {2}'([a-z0-9-]+)': `/g)]
    starter.forEach((m, i) => {
      const del = gc.slice(m.index, i + 1 < starter.length ? starter[i + 1]!.index : gc.length)
      for (const d of del.matchAll(/fran\('(\d{4}-\d{2}-\d{2})'/g)) lagg(m[1]!, d[1]!)
    })
    const gdStarter = [...gd.matchAll(/slug: "([a-z0-9-]+)"/g)]
    gdStarter.forEach((m, i) => {
      const del = gd.slice(m.index, i + 1 < gdStarter.length ? gdStarter[i + 1]!.index : gd.length)
      for (const d of del.matchAll(/\{\{fran:(\d{4}-\d{2}-\d{2})\|/g)) lagg(m[1]!, d[1]!)
    })
    const lista = new Map(DATUMBYTEN.map(s => [s.sokvag, new Set(s.dagar)]))
    expect([...funna.keys()].sort()).toEqual([...lista.keys()].sort())
    for (const [k, dagar] of funna) expect([...dagar].sort(), k).toEqual([...lista.get(k)!].sort())
  })
})

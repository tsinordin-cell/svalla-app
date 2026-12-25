import { describe, expect, it } from 'vitest'
import { markera, monster, ordtraff, platt, rangordna, sokord, utdragMedTraff, type SokDok } from './forumSok'

const d = (id: string, titel: string, text = '', svar: string[] = []): SokDok => ({ id, titel, text, svar })
const FRAGOR = [
  d('ankra', 'Ankra vid Möja: vad gäller, och vad ska man kontrollera?', 'Hur länge får man ligga för ankar?', ['Länsstyrelsen lyfter fram Munkhamnen på Granholmen.']),
  d('avgift', 'Vad kostar en helg i Sandhamns gästhamn?', 'Vad ska man räkna med för båtplats och el?'),
  d('smogen', 'Smögens gästhamn i juli: hur får man plats?'),
  d('oring', 'Havsöring i mellersta skärgården: var och när?'),
  d('vader', 'Vilken väderprognos ska man gå på i skärgården?'),
  d('sup', 'Uppblåsbar eller hård SUP: vad skiljer?'),
]
const forst = (q: string) => rangordna(q, FRAGOR)[0]?.id

describe('forumets sökning', () => {
  it('orden behöver inte stå som i frågan: böjning, ordning och prickar spelar ingen roll', () => {
    for (const q of ['ankring möja', 'moja ankra', 'Ankring vid MÖJA']) expect(forst(q), q).toBe('ankra')
    expect(rangordna('ankring möja', FRAGOR)[0]?.alla).toBe(true)
  })
  it('hittar sammansatta ord, ord i svaren och ord som betyder samma sak', () => {
    expect(forst('hamn smögen')).toBe('smogen')
    expect(forst('granholmen')).toBe('ankra')
    expect(forst('båtplats smögen')).toBe('smogen')
    for (const [a, b] of [['ankring', 'ankar'], ['kostar', 'pris'], ['overnattning', 'hotell'], ['paddling', 'kajak'], ['barnen', 'familj'], ['farja', 'waxholmsbat']]) {
      expect(ordtraff(a!, b!), `${a} ${b}`).toBe(0.5)
    }
    expect(ordtraff('motor', 'mot')).toBe(0)
    expect(ordtraff('barn', 'bar')).toBe(0)
  })
  it('klarar små stavfel men gissar inte på korta ord', () => {
    expect(forst('sandhamm')).toBe('avgift')
    expect(forst('möjja')).toBe('ankra')
    expect(ordtraff('uto', 'ute')).toBe(0)
  })
  it('säger nej när inget handlar om det', () => {
    expect(rangordna('sjösättning', FRAGOR)).toEqual([])
    expect(rangordna('', FRAGOR)).toEqual([])
  })
  it('utfyllnadsord räknas inte, så "väder" hittar inte "vad"', () => {
    expect(sokord('vad kostar det på Möja?')).toEqual(['kostar', 'moja'])
    expect(rangordna('väder', FRAGOR).map(t => t.id)).toEqual(['vader'])
  })
  it('märker ut träffen på rätt plats i texten', () => {
    const text = 'Här på Möja får du ankra.'
    expect(markera(text, sokord('ankring moja')).map(([a, b]) => text.slice(a, b))).toEqual(['Möja', 'ankra'])
    expect(platt('Möja ÅÄÖ')).toHaveLength('Möja ÅÄÖ'.length)
  })
  it('utdraget börjar där orden står', () => {
    const u = utdragMedTraff(['', `${'Utfyllnad utan träff. '.repeat(20)}Vid Möja går det att ankra i Munkhamnen. ${'Mer text. '.repeat(20)}`], 'ankra möja')
    expect(u.text.startsWith('…')).toBe(true)
    expect(u.text).toContain('Möja')
    expect(u.mark.length).toBeGreaterThan(1)
  })
  it('mönstren till databasen innehåller bara bokstäver, siffror, _ och %', () => {
    for (const q of ['a),body.ilike.*x', 'möja,or(id.eq.1)', '%_\\*"', "o'brien ankring gästhamn"]) {
      for (const o of sokord(q)) for (const m of monster(o)) expect(m).toMatch(/^%[\p{L}\p{N}_]*%$/u)
    }
  })
})

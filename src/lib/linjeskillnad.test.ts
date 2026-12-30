import { describe, it, expect } from 'vitest'
import { skillnadsruta } from './linjeskillnad'

type Linje = [number, number][]

// En rak väg österut, och en som går en krok norrut på mitten (cirka 1 km).
const RAK: Linje = [[59.4, 18.0], [59.4, 18.1], [59.4, 18.2], [59.4, 18.3]]
const KROK: Linje = [[59.4, 18.0], [59.4, 18.1], [59.409, 18.15], [59.4, 18.2], [59.4, 18.3]]

describe('skillnadsruta', () => {
  it('ger rutan kring kroken, inte kring hela linjen', () => {
    const ruta = skillnadsruta(RAK, KROK)!
    expect(ruta[0][0]).toBeCloseTo(59.409, 3)
    expect(ruta[1][0]).toBeCloseTo(59.409, 3)
    expect(ruta[0][1]).toBeCloseTo(18.15, 3)
    expect(ruta[1][1]).toBeCloseTo(18.15, 3)
  })

  it('är densamma åt båda hållen', () => {
    expect(skillnadsruta(KROK, RAK)).toEqual(skillnadsruta(RAK, KROK))
  })

  it('ger null för samma väg, också när punkterna är andra', () => {
    expect(skillnadsruta(RAK, RAK)).toBeNull()
    const tatare: Linje = [[59.4, 18.0], [59.4, 18.05], [59.4, 18.15], [59.4, 18.25], [59.4, 18.3]]
    expect(skillnadsruta(RAK, tatare)).toBeNull()
  })

  it('räknar inte en avvikelse under 100 m som en annan väg', () => {
    const nara: Linje = [[59.4, 18.0], [59.4005, 18.15], [59.4, 18.3]]
    expect(skillnadsruta(RAK, nara)).toBeNull()
  })

  it('ger null för en linje utan sträcka', () => {
    expect(skillnadsruta([], KROK)).toBeNull()
    expect(skillnadsruta(RAK, [[59.4, 18.0]])).toBeNull()
  })

  it('räknar en avvikelse på 300 m som en annan väg', () => {
    // 0,0027 grader nord är 300 m. Gränsen är 100 m: en gräns på flera hundra
    // meter hade gjort att kartan inte flyttade sig till ett sund.
    const krok300: Linje = [[59.4, 18.0], [59.4027, 18.15], [59.4, 18.3]]
    expect(skillnadsruta(RAK, krok300)).not.toBeNull()
  })

  it('mäter öst och väst i meter, inte i grader', () => {
    // 0,003 grader öst är 170 m på 59,4 N (och 334 m vid ekvatorn). En linje
    // som går 170 m öster om en annan är en annan väg, en som går 60 m
    // öster om (0,00106 grader) är det inte.
    const nord: Linje = [[59.40, 18.1], [59.45, 18.1], [59.50, 18.1]]
    const flyttad = (grader: number): Linje => [[59.40, 18.1], [59.45, 18.1 + grader], [59.50, 18.1]]
    expect(skillnadsruta(nord, flyttad(0.003))).not.toBeNull()
    expect(skillnadsruta(nord, flyttad(0.00106))).toBeNull()
    // 0,0012 grader öst är 68 m på 59,4 N men 134 m utan omräkning.
    expect(skillnadsruta(nord, flyttad(0.0012))).toBeNull()
  })

  it('mäter till linjens sträcka, inte till dess förlängning', () => {
    // KORT slutar vid 18,1. FORTSATT går vidare österut längs samma latitud:
    // den delen ligger på KORTs förlängning men långt från KORT själv.
    const kort: Linje = [[59.4, 18.0], [59.4, 18.1]]
    const fortsatt: Linje = [[59.4, 18.0], [59.4, 18.1], [59.4, 18.2]]
    const ruta = skillnadsruta(kort, fortsatt)!
    expect(ruta).not.toBeNull()
    expect(ruta[1][1]).toBeCloseTo(18.2, 3)
  })
})

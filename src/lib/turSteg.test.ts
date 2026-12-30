/**
 * Ordningen mellan stegen i en turs vägar (2026-12-30).
 *
 * VARFÖR: turen till Sandhamn har en enda låg bro, så den prövar bara det
 * enklaste fallet. En oberoende granskning samma dag bytte lägsta bron mot
 * högsta, tog bort vakten mot en lägre bro på vägen runt och satte taket till
 * ett steg, och inget test föll. Här prövas kedjan med påhittade vägar.
 */
import { describe, it, expect } from 'vitest'
import { FLEST_STEG, byggSteg, lagstaBatSomStoppas } from './turSteg'
import { gaarUnder, valjVag } from './batHojd'

/** En väg är här bara höjderna på broarna den går under. */
type Vag = { namn: string; broar: number[] }
const broarna = (v: Vag): number[] => v.broar

describe('byggSteg', () => {
  it('en väg utan fasta broar ger inga steg, och ingen annan väg efterfrågas', () => {
    let fragad = 0
    expect(byggSteg<Vag>({ namn: 'vanlig', broar: [] }, broarna, () => { fragad++; return null })).toEqual([])
    expect(fragad).toBe(0)
  })

  it('en bro ger ett steg, och vägen runt räknas för den lägsta båt som inte går under', () => {
    const runt: Vag = { namn: 'runt', broar: [] }
    const fragade: number[] = []
    const steg = byggSteg<Vag>({ namn: 'vanlig', broar: [3.5] }, broarna, h => { fragade.push(h); return runt })
    expect(steg).toEqual([{ over: 3.5, vag: runt }])
    expect(fragade).toEqual([3.1])
  })

  it('den lägsta bron ger första steget, och en högre bro på vägen runt ger nästa', () => {
    const runtLaga: Vag = { namn: 'runt den låga', broar: [12] }
    const runtBada: Vag = { namn: 'runt båda', broar: [] }
    const fragade: number[] = []
    const steg = byggSteg<Vag>({ namn: 'vanlig', broar: [12, 3.5] }, broarna, h => { fragade.push(h); return h < 4 ? runtLaga : runtBada })
    expect(steg).toEqual([{ over: 3.5, vag: runtLaga }, { over: 12, vag: runtBada }])
    expect(fragade).toEqual([3.1, 11.6])
    // Varje båt får med de stegen en väg den går under.
    const somSteg = steg.map(s => ({ over: s.over, path: s.vag ? [s.vag, s.vag] : null }))
    expect(valjVag(somSteg, 3).visas).toBeNull()
    expect(valjVag(somSteg, 3.1).visas?.path?.[0]).toBe(runtLaga)
    expect(valjVag(somSteg, 11.5).visas?.path?.[0]).toBe(runtLaga)
    expect(valjVag(somSteg, 11.6).visas?.path?.[0]).toBe(runtBada)
  })

  it('går vägen runt under en lika låg eller lägre bro finns ingen väg för de båtarna', () => {
    for (const lagre of [3.5, 2]) {
      let fragad = 0
      const steg = byggSteg<Vag>({ namn: 'vanlig', broar: [3.5] }, broarna, () => { fragad++; return { namn: 'runt', broar: [lagre] } })
      expect(steg, `bro på ${lagre} m`).toEqual([{ over: 3.5, vag: null }])
      expect(fragad).toBe(1)
    }
  })

  it('finns ingen väg runt bron står steget kvar utan väg, och inga fler steg följer', () => {
    let fragad = 0
    const steg = byggSteg<Vag>({ namn: 'vanlig', broar: [3.5, 12] }, broarna, () => { fragad++; return null })
    expect(steg).toEqual([{ over: 3.5, vag: null }])
    expect(fragad).toBe(1)
  })

  it('slutar efter åtta steg även om varje väg runt går under en ny, högre bro', () => {
    let hojd = 1
    const steg = byggSteg<Vag>({ namn: 'vanlig', broar: [hojd] }, broarna, () => ({ namn: 'runt', broar: [++hojd] }))
    expect(FLEST_STEG).toBe(8)
    expect(steg.map(s => s.over)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
})

describe('lagstaBatSomStoppas', () => {
  it('är den lägsta båt som inte går under bron, för varje brohöjd från 0,6 till 30 m', () => {
    for (let cm = 60; cm <= 3000; cm++) {
      const bro = cm / 100
      const bat = lagstaBatSomStoppas(bro)
      expect(gaarUnder(bro, bat), `bro ${bro} m, båt ${bat} m`).toBe(false)
      expect(gaarUnder(bro, Math.round(bat * 10 - 1) / 10), `bro ${bro} m, en decimeter lägre båt`).toBe(true)
    }
  })

  it('blir aldrig lägre än en decimeter', () => {
    expect(lagstaBatSomStoppas(0.3)).toBe(0.1)
    expect(lagstaBatSomStoppas(0)).toBe(0.1)
  })
})

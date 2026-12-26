import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Tour } from './supabase'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { turTitel } from './turTitel'
import { TUR_MALO, platserLangsTuren, turIngress, turMal, turMeta, visaTur } from './turVisning'
import { MAX_STOPP_KM } from './stoppNara'

const ORNO = {
  id: '1', slug: 'dalarö-ornö', title: 'Dalarö → Ornö', start_location: 'Dalarö hamn', destination: 'Ornö',
  usp: 'Södra skärgårdens vildaste tur – exponerade passager och en öde ö som belöning.',
  insider_tip: 'Ornö har bussar och bilar – man kan faktiskt köra dit landvägen.',
  highlights: ['Vildare natur'], food_stops: [{ namn: 'Ornö Café', nara_bryggan: false, typ: 'kafé' }],
  hamn_profil: ['Ornö gästhamn'], bad_profil: ['Öppet havsbad'], log_suggestions: ['Mät sjögång'],
  best_for: ['par'], transport_types: ['segelbåt'], duration_label: 'Heldag', season: 'Juni', waypoints: [],
} as unknown as Tour

describe('vad som visas av en tur', () => {
  it('visar ösidans rad om målet och ingen av databasens okällade texter', () => {
    const t = visaTur(ORNO)
    expect(t.usp).toBe(ALL_ISLANDS.find(i => i.slug === 'orno')!.tagline)
    expect(t).toMatchObject({ insider_tip: null, highlights: [], food_stops: [], hamn_profil: [], bad_profil: [], log_suggestions: [] })
    expect(JSON.stringify(t)).not.toMatch(/landvägen|öde ö|Ornö Café/)
    // Det som är turens egna uppgifter står kvar.
    expect(t).toMatchObject({ title: 'Dalarö → Ornö', duration_label: 'Heldag', best_for: ['par'], transport_types: ['segelbåt'] })
  })

  it('turer utan ö-mål får en saklig rad', () => {
    expect(turMal('stockholm-kvällstur-nacka')).toBeNull()
    expect(turIngress({ slug: 'x', start_location: 'Ekerö', destination: 'Björkviken' })).toBe('Tur från Ekerö till Björkviken.')
  })

  it('reklamen i två titlar tas bort, övriga titlar rörs inte', () => {
    expect(turTitel('Ekerö → Björkviken – barnens favorit')).toBe('Ekerö → Björkviken')
    expect(turTitel('Ingarö kajaktur – kustlinjens pärlor')).toBe('Ingarö kajaktur')
    expect(turTitel('Stockholms kvällstur – Nacka strand')).toBe('Stockholms kvällstur – Nacka strand')
  })

  it('beskrivningen till Google säger från och till en gång', () => {
    expect(turMeta({ slug: 'ekerö-björkviken', start_location: 'Ekerö hamn', destination: 'Björkviken' })).toBe('Tur från Ekerö hamn till Björkviken.')
    expect(turMeta({ slug: 'dalarö-ornö', start_location: 'Dalarö', destination: 'Ornö' })).toMatch(/^Dalarö till Ornö\. \S/)
  })

  it('varje mål finns som ösida', () => {
    for (const slug of Object.keys(TUR_MALO)) expect(turMal(slug), slug).not.toBeNull()
  })
})

describe('de okällade kolumnerna läses inte av publika sidor', () => {
  const las = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8')
  // Kommentarer får nämna kolumnerna, därför prövas frågorna och användningen.
  it('platssidorna visar inte core_experience', () => {
    for (const f of ['src/app/upptack/[id]/page.tsx', 'src/app/plats/[slug]/page.tsx', 'src/app/rutter/[id]/page.tsx']) {
      expect(las(f), f).not.toMatch(/\.core_experience|select\([^)]*core_experience/)
    }
  })
  it('tursidorna frågar inte efter fritexten', () => {
    for (const f of ['src/app/rutter/page.tsx', 'src/app/rutter/[id]/page.tsx', 'src/app/api/og/rutt/[id]/route.tsx', 'src/app/sok/page.tsx', 'src/lib/platsSidaData.ts']) {
      expect(las(f), f).not.toMatch(/select\([^)]*\b(usp|insider_tip|highlights|food_stops|hamn_profil|bad_profil|log_suggestions)\b/)
    }
  })
})

describe('platserLangsTuren: platserna under kartan', () => {
  // En linje rakt österut, 0,5 grader lång: 28 km på latitud 59,3.
  const linje: [number, number][] = [[59.3, 18.0], [59.3, 18.25], [59.3, 18.5]]
  const KM_PER_LNG = Math.cos((59.3 * Math.PI) / 180) * 111.32
  /** En plats `km` österut längs linjen och `sidan` km norr om den. */
  const plats = (id: string, km: number, sidan = 0) => ({ id, name: id, latitude: 59.3 + sidan / 111.32, longitude: 18.0 + km / KM_PER_LNG })

  it('tar bara med platser inom gränsen från linjen, samma gräns som Planera', () => {
    expect(MAX_STOPP_KM).toBe(2)
    const ut = platserLangsTuren([plats('nara', 5, 1.9), plats('langt', 5, 2.1), plats('pa-linjen', 10)], linje, [])
    expect(ut.map(p => p.id)).toEqual(['nara', 'pa-linjen'])
  })

  it('mäter mot sträckan mellan punkterna, inte bara mot punkterna', () => {
    // Mitt emellan två punkter som ligger 14 km isär.
    expect(platserLangsTuren([plats('mitt', 7, 0.5)], linje, []).map(p => p.id)).toEqual(['mitt'])
  })

  it('en plats bortom linjens ände räknas från änden', () => {
    expect(platserLangsTuren([plats('strax-efter', 28.3 + 1.5), plats('for-langt', 28.3 + 2.6)], linje, []).map(p => p.id)).toEqual(['strax-efter'])
  })

  it('sprider urvalet över hela turen i stället för att ta de första', () => {
    // Tjugo platser vid målet och en i varje femtedel på vägen dit.
    const vidMalet = Array.from({ length: 20 }, (_, i) => plats(`mal-${String(i).padStart(2, '0')}`, 27.5, i * 0.01))
    const langsVagen = [plats('a', 2), plats('b', 8), plats('c', 14), plats('d', 20)]
    const ut = platserLangsTuren([...vidMalet, ...langsVagen], linje, [])
    expect(ut.map(p => p.id)).toEqual(['a', 'b', 'c', 'd', 'mal-00'])
  })

  it('fyller listan med platserna närmast målet när delarna inte räcker, och ordnar den längs turen', () => {
    // Tre delar: en plats i den första, ingen i mitten, tre i den sista.
    const ut = platserLangsTuren([plats('z', 27, 1.0), plats('y', 26, 0.2), plats('x', 25, 0.6), plats('start', 0.5, 0.1)], linje, [], 3)
    // y ligger närmast linjen i sista delen. Den lediga platsen går till z, närmast målet.
    expect(ut.map(p => p.id)).toEqual(['start', 'y', 'z'])
  })

  it('en tur där allt ligger vid målet visar platserna där', () => {
    const vidMalet = Array.from({ length: 8 }, (_, i) => plats(`m${i}`, 28.2, 0.1 + i * 0.1))
    const ut = platserLangsTuren([plats('pa-vagen', 3), ...vidMalet], linje, [])
    expect(ut.map(p => p.id)).toEqual(['pa-vagen', 'm0', 'm1', 'm2', 'm3'])
  })

  it('ger samma svar oavsett i vilken ordning databasen lämnar platserna', () => {
    const alla = [plats('a', 2, 0.3), plats('b', 2, 0.3), plats('c', 9), plats('d', 15, 1), plats('e', 21), plats('f', 27), plats('g', 27.2, 0.4)]
    const fram = platserLangsTuren(alla, linje, []).map(p => p.id)
    const bak = platserLangsTuren([...alla].reverse(), linje, []).map(p => p.id)
    expect(bak).toEqual(fram)
    expect(fram).toHaveLength(5)
  })

  it('utan linje räknas avståndet från turens stopp', () => {
    const stopp = [{ lat: 59.3, lng: 18.0 }, { lat: 59.3, lng: 18.5 }]
    const ut = platserLangsTuren([plats('vid-start', 0.5), plats('mitt-pa-vagen', 14), plats('vid-malet', 28)], null, stopp)
    expect(ut.map(p => p.id)).toEqual(['vid-start', 'vid-malet'])
  })

  it('hoppar över platser utan läge och tål en tom tur', () => {
    const utanLage = [{ id: 'x', latitude: null, longitude: 18.1 }, { id: 'y' }, { id: 'z', latitude: Number.NaN, longitude: 18.1 }]
    expect(platserLangsTuren(utanLage, linje, [])).toEqual([])
    expect(platserLangsTuren([plats('a', 1)], null, [])).toEqual([])
    expect(platserLangsTuren([plats('a', 1)], linje, [], 0)).toEqual([])
  })

  it('sidan hämtar platserna i rutan runt turen, sida för sida, och kastar databasfel', () => {
    const sida = fs.readFileSync(path.join(process.cwd(), 'src/app/rutter/[id]/page.tsx'), 'utf8')
    expect(sida).toMatch(/platserLangsTuren\(iRutan \?\? \[\], linje, stopp\)/)
    // Supabase svarar med högst 1 000 rader per anrop: hämtningen går sida för sida.
    expect(sida).toMatch(/hamtaAllaSidor\(\(fran, till\) => supabase\s+\.from\('restaurants'\)/)
    expect(sida).toMatch(/\.is\('hidden_at', null\)/)
    expect(sida).not.toMatch(/\.from\('restaurants'\)[^;]*\.limit\(/)
    expect(sida).toMatch(/kastaVidDatabasfel\(platsfel, 'rutter\/\[id\] platser'\)/)
    // De handsatta punkterna i tabellen styr inte längre vilka platser som visas.
    expect(sida).not.toMatch(/haversineNM/)
  })
})


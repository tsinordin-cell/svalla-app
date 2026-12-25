import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Tour } from './supabase'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { turTitel } from './turTitel'
import { TUR_MALO, turIngress, turMal, turMeta, visaTur } from './turVisning'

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

import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { taBortProfilbild } from './taBortProfilbild'

const ID = '11111111-1111-4111-8111-111111111111'
const ANNAN = '22222222-2222-4222-8222-222222222222'
const adress = (fil: string) => `https://projekt.supabase.co/storage/v1/object/public/images/avatars/${fil}`

type Lage = { filer: Set<string>; avatar: string | null }
type Fel = { las?: boolean; spara?: boolean | 'ingen rad'; lista?: number; radera?: number | 'tyst'; nat?: number }

/** Den riktiga Supabase-klienten mot en efterbildad server, så att anropen är de som skickas på riktigt. */
function server({ filer, avatar, fel = {}, efterRadering, vidLasning }: { filer: string[]; avatar: string | null; fel?: Fel; efterRadering?: (lage: Lage) => void; vidLasning?: (nr: number, lage: Lage) => void }) {
  const lage = { filer: new Set(filer), avatar, handelser: [] as string[] }
  let lasningar = 0, lista = fel.lista ?? 0, nat = fel.nat ?? 0
  let radera = typeof fel.radera === 'number' ? fel.radera : 0
  const svar = (kropp: unknown, status = 200) => new Response(JSON.stringify(kropp), { status, headers: { 'content-type': 'application/json' } })
  const nej = () => svar({ message: 'nej', statusCode: '500' }, 500)
  const hamta = async (url: RequestInfo | URL, val: RequestInit = {}) => {
    const u = decodeURIComponent(String(url)), m = val.method ?? 'GET'
    if (u.includes('/rest/v1/users')) {
      expect(u).toContain(`id=eq.${ID}`)
      if (m !== 'PATCH') vidLasning?.(++lasningar, lage)
      if (m !== 'PATCH') return fel.las ? nej() : svar([{ avatar: lage.avatar, username: 'elin' }])
      if (fel.spara === true) return nej()
      if (fel.spara === 'ingen rad') return svar([])
      const villkor = /avatar=eq\.([^&]+)/.exec(u)?.[1]
      if (villkor && villkor !== lage.avatar) return svar([])
      expect(JSON.parse(String(val.body))).toEqual({ avatar: null })
      lage.avatar = null; lage.handelser.push('konto')
      return svar([{ id: ID }])
    }
    if (u.includes('/object/list/images')) {
      if (lista-- > 0) return nej()
      const { prefix, search } = JSON.parse(String(val.body))
      expect(prefix).toBe('avatars')
      return svar([...lage.filer].filter(n => n.includes(search)).map(name => ({ name })))
    }
    if (m === 'DELETE') {
      // Kontot får aldrig peka på en fil när den raderas.
      expect(lage.avatar).toBeNull()
      lage.handelser.push('radera')
      if (nat-- > 0) throw new TypeError('fetch failed')
      if (radera-- > 0) return nej()
      if (fel.radera !== 'tyst') {
        for (const p of (JSON.parse(String(val.body)) as { prefixes: string[] }).prefixes) lage.filer.delete(p.replace('avatars/', ''))
      }
      efterRadering?.(lage)
      return svar([])
    }
    throw new Error(`Oväntat anrop: ${m} ${u}`)
  }
  const db = createClient('https://projekt.supabase.co', 'nyckel', { global: { fetch: hamta }, auth: { persistSession: false, autoRefreshToken: false } })
  return { lage, kor: () => taBortProfilbild(db, ID, async () => {}) }
}

const andras = [`${ANNAN}.jpg`, `x${ID}.png`]

describe('taBortProfilbild', () => {
  it('kontot slutar peka på bilden först, sedan raderas alla egna filer och ingen annans', async () => {
    const s = server({ filer: [`${ID}.jpg`, `${ID}.jpeg`, ...andras], avatar: adress(`${ID}.jpg?v=1`) })
    await expect(s.kor()).resolves.toEqual({ filenBorta: true, tidigare: adress(`${ID}.jpg?v=1`), anvandarnamn: 'elin' })
    expect(s.lage.handelser).toEqual(['konto', 'radera'])
    expect(s.lage.avatar).toBeNull()
    expect([...s.lage.filer].sort()).toEqual([...andras].sort())
  })

  it.each([['kontot går inte att läsa', { las: true }], ['kontot går inte att spara', { spara: true }], ['sparandet träffar ingen rad', { spara: 'ingen rad' }]] as [string, Fel][])(
    '%s: inget ändras och ingen fil raderas', async (_, fel) => {
      const s = server({ filer: [`${ID}.jpg`], avatar: adress(`${ID}.jpg`), fel })
      await expect(s.kor()).rejects.toThrow('konto')
      expect(s.lage).toMatchObject({ avatar: adress(`${ID}.jpg`), handelser: [] })
      expect(s.lage.filer.has(`${ID}.jpg`)).toBe(true)
    })

  it.each([['listan', { lista: 2 }], ['raderingen', { radera: 2 }], ['nätet', { nat: 2 }]] as [string, Fel][])(
    'ett tillfälligt fel (%s) klaras med nya försök', async (_, fel) => {
      const s = server({ filer: [`${ID}.jpg`], avatar: adress(`${ID}.jpg`), fel })
      expect((await s.kor()).filenBorta).toBe(true)
      expect(s.lage.filer.size).toBe(0)
    })

  it.each([['nekas', { radera: 99 }], ['nätet är nere', { nat: 99 }], ['lagringen säger ja men filen ligger kvar', { radera: 'tyst' }], ['listan går inte att läsa', { lista: 99 }]] as [string, Fel][])(
    'filen går inte att radera (%s): bilden är ändå dold, och svaret säger att filen finns kvar', async (_, fel) => {
      const s = server({ filer: [`${ID}.jpg`], avatar: adress(`${ID}.jpg`), fel })
      expect((await s.kor()).filenBorta).toBe(false)
      expect(s.lage.avatar).toBeNull()
    })

  it('ett nytt försök efteråt raderar filen fast kontot redan saknar bild', async () => {
    const s = server({ filer: [`${ID}.jpg`], avatar: null })
    expect(await s.kor()).toMatchObject({ filenBorta: true, tidigare: null })
    expect(s.lage.filer.size).toBe(0)
  })

  it('en bild från annat håll (Google) kopplas bort utan att någon fil rörs', async () => {
    const s = server({ filer: andras, avatar: 'https://lh3.googleusercontent.com/a/x' })
    expect((await s.kor()).filenBorta).toBe(true)
    expect(s.lage).toMatchObject({ avatar: null, handelser: ['konto'] })
  })

  it('en ny bild från en annan enhet som följde med i raderingen lämnar ingen trasig adress', async () => {
    const s = server({ filer: [`${ID}.jpg`], avatar: adress(`${ID}.jpg?v=1`), efterRadering: l => { l.avatar = adress(`${ID}.jpg?v=2`) } })
    expect((await s.kor()).filenBorta).toBe(true)
    expect(s.lage.avatar).toBeNull()
  })

  it('en ny bild som hann sparas efter raderingen får vara kvar', async () => {
    const s = server({ filer: [`${ID}.jpg`], avatar: adress(`${ID}.jpg?v=1`), vidLasning: (nr, l) => {
      if (nr === 2) { l.filer.add(`${ID}.jpg`); l.avatar = adress(`${ID}.jpg?v=2`) }
    } })
    expect((await s.kor()).filenBorta).toBe(true)
    expect(s.lage.avatar).toBe(adress(`${ID}.jpg?v=2`))
    expect(s.lage.filer.has(`${ID}.jpg`)).toBe(true)
  })
})

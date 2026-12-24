import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import { FEL_LASA, FEL_SPARA, FEL_UPPLADDNING, lasProfilbild, sparaProfilbild, stadaGamlaProfilbilder } from './sparaProfilbild'

const fil = new File(['x'], 'bild.jpg', { type: 'image/jpeg' })
function klient({ upload = async () => ({ error: null }), spara = async () => ({ error: null }) }: { upload?: () => Promise<{ error: { message: string } | null }>; spara?: () => Promise<{ error: { message: string } | null }> } = {}) {
  const uppladdning = vi.fn(upload)
  const eq = vi.fn(spara)
  const update = vi.fn(() => ({ eq }))
  return {
    uppladdning, update, eq,
    supabase: {
      storage: { from: () => ({ upload: uppladdning, getPublicUrl: (s: string) => ({ data: { publicUrl: `https://exempel/${s}` } }) }) },
      from: () => ({ update }),
    } as unknown as Parameters<typeof sparaProfilbild>[0],
  }
}

describe('sparaProfilbild', () => {
  it('lägger bilden där "Redigera profil" lägger den och skriver adressen på kontot', async () => {
    const k = klient()
    await sparaProfilbild(k.supabase, 'abc', fil)
    expect(k.uppladdning).toHaveBeenCalledWith('avatars/abc.jpg', fil, { upsert: true, contentType: 'image/jpeg' })
    // Ny adress varje gång: annars visas den förra bilden ur cachen när man byter.
    expect(k.update).toHaveBeenCalledWith({ avatar: expect.stringMatching(/^https:\/\/exempel\/avatars\/abc\.jpg\?v=\d+$/) })
    expect(k.eq).toHaveBeenCalledWith('id', 'abc')
  })
  it('rör inte kontot när uppladdningen nekas eller nätet faller bort', async () => {
    for (const upload of [async () => ({ error: { message: 'Payload too large' } }), async () => { throw new TypeError('Failed to fetch') }]) {
      const k = klient({ upload })
      await expect(sparaProfilbild(k.supabase, 'abc', fil)).rejects.toThrow(FEL_UPPLADDNING)
      expect(k.update).not.toHaveBeenCalled()
    }
  })
  it('säger till när bilden laddats upp men kontot inte gick att spara', async () => {
    const k = klient({ spara: async () => ({ error: { message: 'permission denied' } }) })
    await expect(sparaProfilbild(k.supabase, 'abc', fil)).rejects.toThrow(FEL_SPARA)
  })
})

/* Den riktiga Supabase-klienten mot en efterbildad server, så att anropen är de som skickas på riktigt. */
describe('stadaGamlaProfilbilder', () => {
  const ID = '11111111-1111-4111-8111-111111111111'
  const ANNAN = '22222222-2222-4222-8222-222222222222'
  const adress = (fil: string) => `https://projekt.supabase.co/storage/v1/object/public/images/avatars/${fil}`
  function server({ filer, avatar, fel = {} }: { filer: string[]; avatar: string | null; fel?: { spara?: boolean; lista?: boolean; radera?: 'svar' | 'nat'; las?: boolean } }) {
    const lage = { filer: new Set(filer), avatar, handelser: [] as string[], raderat: [] as string[] }
    const svar = (kropp: unknown, status = 200) => new Response(JSON.stringify(kropp), { status, headers: { 'content-type': 'application/json' } })
    const nej = () => svar({ message: 'nej', statusCode: '403' }, 403)
    const hamta = async (url: RequestInfo | URL, val: RequestInit = {}) => {
      const u = String(url), m = val.method ?? 'GET'
      if (u.includes('/rest/v1/users')) {
        if (m === 'PATCH') {
          if (fel.spara) return nej()
          lage.avatar = JSON.parse(String(val.body)).avatar; lage.handelser.push('konto')
          return new Response(null, { status: 204 })
        }
        return fel.las ? nej() : svar([{ avatar: lage.avatar }])
      }
      if (u.includes('/object/list/images')) {
        if (fel.lista) return nej()
        const { prefix, search } = JSON.parse(String(val.body))
        expect(prefix).toBe('avatars')
        return svar([...lage.filer].filter(n => n.includes(search)).map(name => ({ name })))
      }
      if (m === 'DELETE') {
        lage.handelser.push('radera')
        if (fel.radera === 'nat') throw new TypeError('Failed to fetch')
        if (fel.radera === 'svar') return nej()
        const { prefixes } = JSON.parse(String(val.body)) as { prefixes: string[] }
        for (const p of prefixes) { lage.raderat.push(p); lage.filer.delete(p.replace('avatars/', '')) }
        return svar([])
      }
      if (m === 'POST' && u.includes('/object/images/avatars/')) { lage.filer.add(u.split('/').pop()!); lage.handelser.push('uppladdad'); return svar({ Key: 'x' }) }
      throw new Error(`Oväntat anrop: ${m} ${u}`)
    }
    return { lage, supabase: createClient('https://projekt.supabase.co', 'nyckel', { global: { fetch: hamta }, auth: { persistSession: false, autoRefreshToken: false } }) }
  }

  it('tar bort den gamla filen efter bytet, men aldrig den nya eller någon annans', async () => {
    const { lage, supabase } = server({ filer: [`${ID}.jpeg`, `${ID}.png`, `${ANNAN}.jpeg`, `x${ID}.png`], avatar: adress(`${ID}.jpeg`) })
    await sparaProfilbild(supabase, ID, fil)
    await vi.waitFor(() => expect(lage.raderat).toHaveLength(2))
    expect(lage.handelser).toEqual(['uppladdad', 'konto', 'radera'])
    expect([...lage.filer].sort()).toEqual([`${ANNAN}.jpeg`, `${ID}.jpg`, `x${ID}.png`].sort())
    expect(lage.avatar).toContain(`/avatars/${ID}.jpg?v=`)
  })
  it('raderar inget när bytet inte gick att spara', async () => {
    const { lage, supabase } = server({ filer: [`${ID}.jpeg`], avatar: adress(`${ID}.jpeg`), fel: { spara: true } })
    await expect(sparaProfilbild(supabase, ID, fil)).rejects.toThrow(FEL_SPARA)
    await new Promise(r => setTimeout(r, 20))
    expect(lage.raderat).toEqual([])
    expect(lage.filer.has(`${ID}.jpeg`)).toBe(true)
  })
  it.each([['nekad radering', { radera: 'svar' }], ['nätet faller bort', { radera: 'nat' }], ['listan går inte att läsa', { lista: true }], ['kontot går inte att läsa', { las: true }]] as const)(
    'bytet lyckas ändå: %s', async (_, fel) => {
      const { lage, supabase } = server({ filer: [`${ID}.jpeg`], avatar: adress(`${ID}.jpeg`), fel })
      await expect(sparaProfilbild(supabase, ID, fil)).resolves.toBeUndefined()
      await expect(stadaGamlaProfilbilder(supabase, ID)).resolves.toBeUndefined()
      expect(lage.avatar).toContain(`/avatars/${ID}.jpg?v=`)
      expect(lage.filer.has(`${ID}.jpeg`)).toBe(true)
    })
  it('en gammal fil som blivit kvar tas bort senare, utan nytt bildbyte', async () => {
    const { lage, supabase } = server({ filer: [`${ID}.jpeg`, `${ID}.jpg`], avatar: adress(`${ID}.jpg?v=1`) })
    await stadaGamlaProfilbilder(supabase, ID)
    expect(lage.raderat).toEqual([`avatars/${ID}.jpeg`])
  })
  it('rör inget när kontot fortfarande visar den gamla filen, saknar bild eller har en bild från annat håll', async () => {
    for (const avatar of [adress(`${ID}.jpeg`), null, 'https://lh3.googleusercontent.com/a/x', adress(`${ANNAN}.jpg`)]) {
      const { lage, supabase } = server({ filer: [`${ID}.jpeg`, `${ID}.jpg`], avatar })
      await stadaGamlaProfilbilder(supabase, ID)
      expect(lage.handelser).toEqual([])
    }
  })
})

/* Webbläsarens bildläsning finns inte i testmiljön, så Image och canvas är ersatta här.
   Riktig bildläsning provas på /designforslag/redigera-profil i en förhandsversion. */
describe('lasProfilbild', () => {
  let matt = { width: 64, height: 64 }
  let gar = true
  const ctx = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() }
  const duk = { width: 0, height: 0, getContext: () => ctx, toBlob: (f: (b: Blob) => void) => f(new Blob(['x'.repeat(5000)], { type: 'image/jpeg' })) }
  beforeEach(() => {
    matt = { width: 64, height: 64 }; gar = true
    vi.stubGlobal('Image', class {
      width = 0; height = 0; onload?: () => void; onerror?: () => void
      set src(_: string) { queueMicrotask(() => { if (gar) { Object.assign(this, matt); this.onload?.() } else this.onerror?.() }) }
    })
    vi.stubGlobal('document', { createElement: () => duk })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('ger aldrig tillbaka originalet, inte ens när det är mindre än den omritade bilden', async () => {
    const liten = new File(['GPS'], 'IMG_1.jpeg', { type: 'image/jpeg' })
    const klar = await lasProfilbild(liten)
    expect(klar).not.toBe(liten)
    expect(klar.size).toBeGreaterThan(liten.size)
    expect(await klar.text()).not.toContain('GPS')
    expect(klar.type).toBe('image/jpeg')
  })
  it('krymper en mycket stor bild till 512 punkter', async () => {
    matt = { width: 6048, height: 8064 }
    await lasProfilbild(fil)
    expect([duk.width, duk.height]).toEqual([384, 512])
  })
  it('lägger vit botten under genomskinliga bilder', async () => {
    await lasProfilbild(new File(['x'], 'a.png', { type: 'image/png' }))
    expect(ctx.fillStyle).toBe('#fff')
    expect(ctx.fillRect.mock.invocationCallOrder.at(-1)!).toBeLessThan(ctx.drawImage.mock.invocationCallOrder.at(-1)!)
  })
  it('säger till på svenska när filen inte går att läsa', async () => {
    gar = false
    await expect(lasProfilbild(new File(['x'], 'IMG_2.HEIC', { type: 'image/heic' }))).rejects.toThrow(FEL_LASA)
    await expect(lasProfilbild(new File(['x'], 'film.mov', { type: 'video/quicktime' }))).rejects.toThrow(FEL_LASA)
  })
})

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { FEL_LASA, FEL_SPARA, FEL_UPPLADDNING, lasProfilbild, sparaProfilbild } from './sparaProfilbild'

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

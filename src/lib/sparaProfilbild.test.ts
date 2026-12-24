import { describe, it, expect, vi } from 'vitest'
import { FEL_SPARA, FEL_UPPLADDNING, sparaProfilbild } from './sparaProfilbild'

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
    expect(k.update).toHaveBeenCalledWith({ avatar: 'https://exempel/avatars/abc.jpg' })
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

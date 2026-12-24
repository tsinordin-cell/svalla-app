import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import sharp from 'sharp'
import { bildUtanMetadata, FEL_BILD, komprimeraBild } from './komprimeraBild'

/* Webbläsarens bildläsning finns inte i testmiljön: Image och canvas är ersatta,
   men filerna är riktiga bilder. */
let gar = true
let omritadStorlek = 10
beforeEach(() => {
  gar = true; omritadStorlek = 10
  vi.stubGlobal('Image', class {
    width = 100; height = 50; onload?: () => void; onerror?: () => void
    set src(_: string) { queueMicrotask(() => (gar ? this.onload?.() : this.onerror?.())) }
  })
  vi.stubGlobal('document', { createElement: () => ({
    width: 0, height: 0, getContext: () => ({ drawImage() {}, fillRect() {} }),
    toBlob: (f: (b: Blob) => void) => f(new Blob(['x'.repeat(omritadStorlek)], { type: 'image/jpeg' })),
  }) })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const medPlats = async () => new File([(await sharp({ create: { width: 30, height: 20, channels: 3, background: '#1e5c82' } })
  .jpeg().withExif({ IFD0: { Make: 'Provkamera' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '59/1 19/1 0/1' } }).toBuffer()) as BlobPart], 'IMG_1.jpg', { type: 'image/jpeg' })
const heic = () => new File([Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic0000')])], 'IMG_2.HEIC', { type: 'image/heic' })

describe('komprimeraBild', () => {
  it('ger den omritade bilden när den är mindre, som förut', async () => {
    const ut = await komprimeraBild(await medPlats())
    expect(ut.size).toBe(10)
    expect(ut.type).toBe('image/jpeg')
  })
  it('behåller originalets bild utan platsdata när omritningen inte vinner något', async () => {
    omritadStorlek = 50_000
    const fil = await medPlats()
    expect(await fil.text()).toContain('Provkamera')
    const ut = await komprimeraBild(fil)
    expect(ut.size).toBeLessThan(fil.size)
    expect(ut.name).toBe('IMG_1.jpg')
    expect(await ut.text()).not.toContain('Provkamera')
  })
  it('tar den omritade bilden när originalet inte går att rensa', async () => {
    omritadStorlek = 50_000
    expect((await komprimeraBild(heic())).size).toBe(50_000)
  })
  it('stoppar en fil som varken går att läsa eller rensa', async () => {
    gar = false
    await expect(komprimeraBild(heic())).rejects.toThrow(FEL_BILD)
    await expect(komprimeraBild(new File(['x'], 'film.mov', { type: 'video/quicktime' }))).rejects.toThrow(FEL_BILD)
  })
})

describe('bildUtanMetadata', () => {
  it('ritar inte om en JPEG, bara rensar den', async () => {
    const ut = await bildUtanMetadata(await medPlats())
    expect((await sharp(Buffer.from(await ut.arrayBuffer())).metadata()).width).toBe(30)
    expect(await ut.text()).not.toContain('Provkamera')
  })
  it('ritar om HEIC där det går och stoppar den annars', async () => {
    expect((await bildUtanMetadata(heic())).type).toBe('image/jpeg')
    gar = false
    await expect(bildUtanMetadata(heic())).rejects.toThrow(FEL_BILD)
  })
})

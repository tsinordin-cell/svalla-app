import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { grovMitt, kartbildUrl, lasKartbild, latVidY, projektion, utsnittForRutt, varldY } from './kartbild'

const las = (url: string) => lasKartbild(new URL(url, 'https://svalla.se').searchParams)

describe('kartbilden till turkort och platskort', () => {
  const korta = [{ lat: 59.32249, lng: 18.0651 }, { lat: 59.3214, lng: 18.0671 }]
  const lang = [{ lat: 58.75, lng: 17.86 }, { lat: 59.4, lng: 18.9 }, { lat: 60.1, lng: 19.94 }]

  it('hela rutten ligger inom bilden med luft omkring, både kort och lång', () => {
    for (const p of [korta, lang, [{ lat: 59.3, lng: 18.1 }, { lat: 59.3, lng: 18.1 }]]) {
      for (const [w, h] of [[300, 300], [600, 262], [720, 540]] as const) {
        const u = utsnittForRutt(p, w, h), till = projektion(u, w, h)
        for (const q of p) {
          const [x, y] = till(q.lat, q.lng)
          expect(x).toBeGreaterThan(w * 0.12); expect(x).toBeLessThan(w * 0.88)
          expect(y).toBeGreaterThan(h * 0.16); expect(y).toBeLessThan(h * 0.84)
        }
      }
    }
  })
  it('platskortet: adressen säger bara ungefär var, och bilden täcker alltid rutan med platsen under nålen', () => {
    for (let i = 0; i < 400; i++) {
      const lat = 57 + (i * 0.01237) % 4, lng = 11 + (i * 0.03171) % 9
      const mitt = grovMitt(latVidY(varldY(lat, 14) - 10, 14), lng, 14, 32), [px, py] = projektion(mitt, 640, 188)(lat, lng)
      for (const W of [220, 300, 520]) { expect(W / 2 - px).toBeLessThanOrEqual(0); expect(W / 2 - px + 640).toBeGreaterThanOrEqual(W) }
      expect(88 - py).toBeLessThanOrEqual(0.2); expect(88 - py + 188).toBeGreaterThanOrEqual(155.8)
      expect(las(kartbildUrl(mitt, '640x188', 'ljus'))).not.toBeNull()
    }
    // Två platser inom samma ruta i nätet ger samma adress.
    expect(grovMitt(59.3201, 18.0701, 14, 32)).toEqual(grovMitt(59.3202, 18.0702, 14, 32))
  })
  it('på dator: rutten syns hel i en ram som är 360 px hög, från 481 till 2300 px bred', () => {
    for (const p of [korta, lang]) {
      const u = utsnittForRutt(p, 720, 540), till = projektion(u, 2560, 540)
      for (const bredd of [481, 768, 1060, 1700, 2300]) {
        const skala = Math.max(bredd / 2560, 360 / 540), halvB = bredd / skala / 2, halvH = 360 / skala / 2
        for (const q of p) { const [x, y] = till(q.lat, q.lng); expect(Math.abs(x - 1280)).toBeLessThan(halvB - 10); expect(Math.abs(y - 270)).toBeLessThan(halvH - 10) }
      }
    }
  })
  it('servern läser tillbaka exakt det utsnitt som kortet bad om', () => {
    const u = utsnittForRutt(lang, 600, 262)
    expect(las(kartbildUrl(u, '600x262', 'mork'))).toEqual({ ...u, storlek: '600x262', tema: 'mork' })
    expect(latVidY(varldY(59.42, 14), 14)).toBeCloseTo(59.42, 8)
  })
  it('nekar allt som kortet inte själv kan be om', () => {
    const ok = kartbildUrl({ lat: 59.3, lng: 18.1, z: 12 }, '600x262', 'ljus')
    expect(las(ok)).not.toBeNull()
    for (const fel of [ok + '&x=1', ok.replace('600x262', '9000x9000'), ok.replace('600x262', 'toString'), ok.replace('z=12', 'z=12.1'), ok.replace('z=12', 'z=22'),
      ok.replace('lat=59.3', 'lat=abc'), ok.replace('lat=59.3', 'lat=89'), ok.replace('t=ljus', 't=rosa'), ok.replace('v=1', 'v=0'), ok.replace('&t=ljus', '')]) {
      expect(las(fel), fel).toBeNull()
    }
  })
  it('samma färger som den stora kartan', () => {
    const kod = readFileSync('src/app/api/kartbild/rita.tsx', 'utf8')
    for (const [tema, fil] of [['ljus', 'svalla'], ['mork', 'svalla-mork']] as const) {
      const rad = kod.split('\n').find(r => r.startsWith(`  ${tema}: {`))!
      const stil = JSON.parse(readFileSync(`public/kartstil/${fil}.json`, 'utf8')) as { layers: { id: string; paint?: Record<string, unknown> }[] }
      const farg = (id: string, k: string) => stil.layers.find(l => l.id === id)?.paint?.[k]
      for (const [namn, id, k] of [['land', 'background', 'background-color'], ['vatten', 'water', 'fill-color'], ['kust', 'kustlinje', 'line-color'], ['skog', 'landcover_wood', 'fill-color'], ['park', 'park', 'fill-color'], ['hus', 'building', 'fill-color'], ['vag', 'highway_minor', 'line-color'], ['namn', 'label_village', 'text-color']] as const) {
        expect(rad, `${tema} ${namn}`).toContain(` ${namn}: '${farg(id, k)}'`)
      }
    }
  })
  it('miniatyren: hela rutten syns i 78 px och går inte närmare än zoom 13', () => {
    const u = utsnittForRutt(korta, 78, 78, 13), till = projektion(u, 78, 78)
    expect(u.z).toBe(13)
    for (const [x, y] of lang.map(p => projektion(utsnittForRutt(lang, 78, 78, 13), 78, 78)(p.lat, p.lng)).concat(korta.map(p => till(p.lat, p.lng)))) {
      expect(Math.min(x, y)).toBeGreaterThan(6); expect(Math.max(x, y)).toBeLessThan(72)
    }
  })
  it('gamla kartservern finns bara kvar som reserv i den stora kartan, där WebGL saknas', () => {
    const filer = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => /\.tsx?$/.test(f) && !/designforslag|\.test\./.test(f))
    const kvar = filer.filter(f => readFileSync(`src/${f}`, 'utf8').split('\n').some(r => /(https:\/\/tile\.openstreetmap\.org|(CARTO|OSM)_TILE_)/.test(r)))
    expect(kvar.sort()).toEqual(['app/upptack/maplibre.ts', 'lib/baskarta.ts', 'lib/map-tiles.ts'])
  })
  it('ingen karta på korten hämtas längre från OpenStreetMaps server, och källorna syns', () => {
    for (const fil of ['src/components/RouteMapSVG.tsx', 'src/components/meddelanden/Delar.tsx', 'src/app/api/og/share/tur/[id]/rita.tsx']) {
      const kod = readFileSync(fil, 'utf8')
      expect(kod).not.toContain('tile.openstreetmap.org')
      expect(kod).toContain('© OpenMapTiles © OpenStreetMap')
    }
  })
})

describe('utsnittForRutt med text nedtill', () => {
  it('håller rutten mellan toppraden och texten', () => {
    const rutt = [{ lat: 59.418, lng: 18.35 }, { lat: 59.19, lng: 18.63 }, { lat: 59.3, lng: 18.4 }]
    const p = projektion(utsnittForRutt(rutt, 400, 380, undefined, 0.32, 0.22), 400, 380)
    for (const { lat, lng } of rutt) {
      const [x, y] = p(lat, lng)
      expect(x).toBeGreaterThan(20); expect(x).toBeLessThan(380)
      expect(y).toBeGreaterThan(380 * 0.22); expect(y).toBeLessThan(380 * 0.68)
    }
  })
  it('håller hela rutten ovanför texten', () => {
    const soder = [{ lat: 59.418, lng: 18.35 }, { lat: 59.31, lng: 18.44 }, { lat: 59.19, lng: 18.63 }]
    for (const [w, h] of [[720, 540], [300, 300]] as const) {
      const p = projektion(utsnittForRutt(soder, w, h, undefined, 0.34), w, h)
      for (const { lat, lng } of soder) {
        const [x, y] = p(lat, lng)
        expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(h * 0.66)
        expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(w)
      }
    }
  })
})

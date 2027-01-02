import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FRAGA_FORE, FRAGOR } from './fragor'
import { ALLA_TURER, LINJER, VAXHOLM, LJUD, linjeMed } from './linjer'
import { LJUD16 } from './linje16ljud'
import { LJUD281 } from './linje281ljud'
import { byggLjud, inspelade, ljudnyckel } from './linjetyp'
import { GRINDA, GRINDA_FRAN, GRINDA_TILL, KANNETECKEN } from './data'
import { hoppaTill } from './rost'
import { VAXHOLM_DE } from './vaxholmde'
import { VAXHOLM_BARN } from './vaxholmbarn'
import { STAMPEL } from './fler'
import { byggTakt } from './takt'
import { avstand, BARA_OMBORD, gissaTur, hoppaOver, kannetecken, klippHar, kmVid, lagetFor, meningar, meningVid, pekarForst, pekarRatt, pilen, svaret, mjukKurs, mjukPlats, motLinjen, plats, sidaFor, skrift, turMin, vartTitta, framat } from './linje'

const NYA = LINJER.filter(l => l.id !== 'vaxholm').flatMap(l => l.sprak.map(s => ({ l, s, ljud: (l.id === 'sandhamn' ? LJUD16 : LJUD281)[s]! })))
const HALL = ['ut', 'hem'] as const
/** Skeppsklockan slår en gång innan han börjar. */
const KLOCKA = 2 / 60
/** Alla turer åt båda hållen. */
const resor = NYA.flatMap(n => HALL.flatMap(r => n.l.turer.map(t => ({ ...n, r, t, plan: n.l.plan[r][t]!, namn: `${n.l.id} ${n.s} ${r} ${t}` }))))
const sek = (ljud: typeof LJUD16.sv, id: string, r: 'ut' | 'hem') => ljud[id]![r].sek / 60 + KLOCKA

describe('Linjerna till Sandhamn och Vrångö', () => {
  it('öppnar Vaxholm när inget är valt', () => {
    expect(linjeMed(null)).toBe(VAXHOLM)
    expect(linjeMed('finnsinte')).toBe(VAXHOLM)
    expect(linjeMed('vrango').mal).toBe('Vrångö')
  })
  it('har kilometer som stämmer med kursen, och bryggorna i ordning', () => {
    for (const { l } of NYA) {
      let km = 0
      l.rutt.forEach((p, i) => {
        if (i) km += avstand(l.rutt[i - 1]![0], l.rutt[i - 1]![1], p[0], p[1]).km
        expect(Math.abs(p[2] - km), `${l.id} punkt ${i}`).toBeLessThan(0.05)
      })
      expect(l.rutt.at(-1)![2]).toBeCloseTo(l.langdKm, 3)
      expect(l.bryggor.map(b => b.km)).toEqual([...l.bryggor.map(b => b.km)].sort((a, b) => a - b))
    }
  })
  it('åker från början till slut åt båda hållen, utan att backa', () => {
    for (const { l, r, t, namn } of resor) {
      const slut = turMin(t, r, l)
      expect(kmVid(0, t, r, l), namn).toBeCloseTo(r === 'ut' ? 0 : l.langdKm)
      expect(kmVid(slut, t, r, l), namn).toBeCloseTo(r === 'ut' ? l.langdKm : 0)
      for (let m = 1; m <= slut; m++) expect((kmVid(m, t, r, l) - kmVid(m - 1, t, r, l)) * (r === 'ut' ? 1 : -1), `${namn} ${m}`).toBeGreaterThan(0)
    }
  })
  it('har varje historia en gång, i ordningen från manuset', () => {
    const [s16, v281] = [['berghamn', 'runmaro', 'ryssarna', 'kalk', 'kvinnorna', 'strindberg', 'ekno', 'lotsliv', 'sandhamn'], ['aspero', 'kopstadso', 'bratten', 'donso', 'stena', 'vrango']]
    for (const { l, r, plan, namn } of resor) {
      const ids = plan.map(p => p[0])
      const ratt = l.id === 'sandhamn'
        ? ['hej', 'gata', ...(r === 'ut' ? s16 : [...s16].reverse()), 'svar']
        : ['hej', 'gata', ...(r === 'ut' ? v281 : ['vrango', 'donso', 'stena', 'bratten', 'kopstadso', 'aspero']), 'slut']
      expect(ids, namn).toEqual(ratt)
    }
  })
  it('hinner klart med en historia innan nästa börjar, och innan resan är slut', () => {
    for (const { l, ljud, r, t, plan, namn } of resor) plan.forEach(([id, start], i) => {
      expect(start + sek(ljud, id, r), `${namn} ${id}`).toBeLessThanOrEqual(plan[i + 1]?.[1] ?? turMin(t, r, l) + 0.001)
    })
  })
  it('berättar inte medan båten lägger till', () => {
    for (const { l, ljud, r, t, plan, namn } of resor) {
      const stopp = l.bryggor.slice(1, -1).map(b => { const x = l.tider[r][t]!.find(p => p[0] === b.km)![1]; return { namn: b.namn, min: r === 'ut' ? x : turMin(t, r, l) - x } })
      for (const [id, start] of plan) for (const b of stopp) {
        expect(start < b.min && start + sek(ljud, id, r) > b.min, `${namn} ${id} vid ${b.namn}`).toBe(false)
      }
    }
  })
  it('pekar inte alls där ön ligger bakom båten eller bara syns från kajen, och hoppar inte över något', () => {
    for (const [lid, id, hall] of [['vaxholm', 'vaxholm', ['hem']], ['vrango', 'bratten', ['ut', 'hem']]] as const) {
      const l = linjeMed(lid), k = l.klipp.find(x => x.id === id)!
      for (const r of hall) for (const s of l.sprak) {
        const rader = meningar(k, s, r), f = l.ljud[ljudnyckel(l, s, id, r)]!
        expect(pekarForst(rader), `${id} ${r} ${s}`).toBe(false)
        expect(f.tider.length, `${id} ${r} ${s}`).toBe(rader.length)
        expect(vartTitta(k, s, r)).toBe('')
        for (let km = 0; km < l.langdKm; km += 0.1) {
          expect(pilen(k, km, r, l)).toBeNull()
          expect(hoppaOver(k, rader, f.tider, km, r, l)).toBe(0)
        }
      }
    }
  })
  it('pekar bara när ön ligger tvärs, på rätt sida och nära, på alla turer och språk', () => {
    for (const l of ALLA_TURER) for (const r of HALL) for (const t of l.turer) for (const [id, start] of l.plan[r][t]!) {
      const k = l.klipp.find(x => x.id === id)!
      for (const [s, barn] of [...l.sprak.map(x => [x, false] as const), ...l.barn.map(x => [x, true] as const)]) {
        const rader = meningar(k, s, r, barn), namn = `${l.id} ${r} ${t} ${id} ${s}${barn ? ' barn' : ''}`
        // Pekar han senare i historien stämmer varken testet eller hoppet.
        for (const rad of rader.slice(1)) expect(pekarForst([rad]) && k.lat !== undefined, `${namn}: ${rad}`).toBe(false)
        if (k.lat === undefined || !pekarForst(rader)) continue
        const vansterI = /vänster|left|links/i.test(rader[0]!)
        expect(sidaFor(k, r), namn).toBe(vansterI ? 'v' : 'h')
        const f = l.ljud[ljudnyckel(l, s, `${barn ? 'barn-' : ''}${id}`, r)]!
        const km = kmVid(start + KLOCKA + f.tider[0]! / 60, t, r, l), har = lagetFor(k, km, r, l)
        expect(pekarRatt(k, km, r, l), `${namn}: ${har.grader.toFixed(0)} grader, ${(har.km * 1000).toFixed(0)} m`).toBe(true)
        expect(hoppaOver(k, rader, f.tider, km, r, l), namn).toBe(0)
      }
    }
  })
  it('har en färdplan där båten glider hela tiden och är framme när historien börjar', () => {
    for (const l of ALLA_TURER) for (const r of HALL) for (const t of l.turer) {
      const f = byggTakt(l, t, r, id => l.ljud[ljudnyckel(l, 'sv', id, r)]!.sek), namn = `${l.id} ${r} ${t}`
      f.start.forEach(([id, sek], i) => {
        if (i) expect(f.km(sek), `${namn} ${id}`).toBeCloseTo(kmVid(l.plan[r][t]![i]![1], t, r, l), 5)
      })
      for (let w = 2; w < f.slut - 5; w += 0.5) expect((f.km(w + 0.5) - f.km(w)) * (r === 'ut' ? 1 : -1), `${namn} ${w}`).toBeGreaterThan(0.0005)
      expect(f.minut(f.slut)).toBeCloseTo(turMin(t, r, l), 1)
    }
  })
  it('pekar framåt när Sandhamn dyker upp', () => {
    const l = linjeMed('sandhamn'), k = l.klipp.find(x => x.id === 'sandhamn')!
    expect(vartTitta(k, 'sv', 'ut')).toBe('Rakt fram')
    for (const t of l.turer) {
      const km = kmVid(l.plan.ut[t]!.find(p => p[0] === 'sandhamn')![1], t, 'ut', l), [lat, lng] = mjukPlats(km, l)
      expect(Math.cos(avstand(lat, lng, k.lat!, k.lng!).kurs - mjukKurs(km, l)), t).toBeGreaterThan(0.8)
    }
  })
  it('spelar varje plats när telefonens position styr', () => {
    for (const { l, r } of resor) for (const k of l.klipp) {
      if (k.km === undefined) continue
      const [t] = l.turer, start = l.plan[r][t]!.find(p => p[0] === k.id)![1]
      expect(klippHar(kmVid(start + 0.05, t, r, l), r, k, l), `${l.id} ${r} ${k.id}`).toBe(true)
    }
  })
  it('hittar rätt på linjen där båten vänder vid en brygga', () => {
    for (const { l } of NYA) {
      let forra = 0
      for (let km = 0; km <= l.langdKm; km += 0.1) {
        const [lat, lng] = plats(km, l), h = motLinjen(lat, lng, l, forra)
        expect(Math.abs(h.km - km), `${l.id} ${km.toFixed(1)}`).toBeLessThan(0.3)
        forra = h.km
      }
    }
  })
  it('fastnar inte på fel ben där båten går ut samma väg som den kom in', () => {
    for (const { l } of NYA) for (const r of HALL) {
      let forra = r === 'ut' ? 0 : l.langdKm
      for (let gatt = 0; gatt <= l.langdKm; gatt += 0.005) {
        const km = r === 'ut' ? gatt : l.langdKm - gatt, [lat, lng] = plats(km, l)
        const h = motLinjen(lat + Math.sin(gatt * 900) * 0.0001, lng, l, framat(forra, r))
        expect(Math.abs(h.km - km), `${l.id} ${r} ${km.toFixed(2)}`).toBeLessThan(0.15)
        forra = h.km
      }
    }
  })
  it('har en inspelning som finns på disk till varje historia, med en tid per mening', () => {
    for (const { l, s } of NYA) for (const r of HALL) for (const k of l.klipp) {
      const f = LJUD[ljudnyckel(l, s, k.id, r)]
      expect(f?.src, k.id).toContain(`/${s}/`)
      expect(f?.tider.length, `${l.id} ${s} ${k.id} ${r}`).toBe(meningar(k, s, r).length)
      expect(existsSync(join(process.cwd(), 'public', f!.src)), f!.src).toBe(true)
    }
  })
  it('visar bara språk som är helt inspelade', () => {
    expect(LINJER.map(l => l.sprak)).toEqual([['sv', 'en', 'de'], ['sv', 'en', 'de'], ['sv', 'en', 'de']])
    for (const { l } of NYA) expect(l.barn).toEqual([])
    // Ett språk dyker upp av sig självt när allt är inspelat, men inte om en enda historia saknas.
    const { klipp } = linjeMed('vrango'), { hej: _, ...utanHej } = LJUD281.sv
    expect(inspelade('vrango', klipp, byggLjud('vrango', { sv: LJUD281.sv, de: LJUD281.sv }))).toEqual(['sv', 'de'])
    expect(inspelade('vrango', klipp, byggLjud('vrango', { sv: LJUD281.sv, de: utanHej }))).toEqual(['sv'])
  })
  it('har all text på varje språk som visas', () => {
    for (const l of LINJER) for (const s of l.sprak) for (const k of l.klipp) {
      expect(k.namn[s], `${l.id} ${k.id} ${s}: namn`).toBeTruthy()
      expect(k[s]?.length, `${l.id} ${k.id} ${s}: text`).toBeGreaterThan(0)
      if (k.lat !== undefined) expect((l.kannetecken ?? KANNETECKEN)[k.id]?.[s], `${l.id} ${k.id} ${s}: kännetecken`).toBeTruthy()
      for (const r of HALL) expect(l.ljud[ljudnyckel(l, s, k.id, r)]?.tider.length, `${l.id} ${k.id} ${s} ${r}`).toBe(meningar(k, s, r).length)
    }
  })
  it('skriver tyska årtal med siffror, men inte antal och århundraden', () => {
    expect(skrift('im Juli, siebzehnhundertneunzehn. Achtzehnhundertdreißig', 'de')).toBe('im Juli, 1719. 1830')
    expect(skrift('neunzehnhundertsechsundvierzig, neunzehnhunderteins', 'de')).toBe('1946, 1901')
    expect(skrift('in den achtzehnhundertfünfziger Jahren', 'de')).toBe('in den 1850er Jahren')
    expect(skrift('mit sechzehnhundert Fässern Öl, zweitausendeinundzwanzig', 'de')).toBe('mit 1.600 Fässern Öl, 2021')
    for (const s of ['Fünfzehnhundert Leute', 'fünfhundert Gäste', 'im dreizehnten Jahrhundert', 'jahrhundertelang Lotsen']) expect(skrift(s, 'de')).toBe(s)
  })
  it('har text utan rösttaggar och streck, med årtal i siffror', () => {
    for (const { l, s } of NYA) for (const r of HALL) for (const k of l.klipp) for (const rad of meningar(k, s, r)) {
      expect(rad).not.toMatch(/[[\]{}–—]|\w-\w/)
      expect(skrift(rad, s)).not.toMatch(/(seventeen|eighteen|nineteen|twelve) (hundreds|\w+ty|\w+ties|nineteen)/i)
      expect(skrift(rad, s)).not.toMatch(/\w(hundra(?!personer))\w*(ton|tio|sex|talet)\b/)
    }
    expect(skrift('i juli, sjuttonhundranitton. Artonhundratrettio skulle', 'sv')).toBe('i juli, 1719. 1830 skulle')
  })
  it('har foto, kännetecken och stämpel till varje plats', () => {
    for (const { l } of NYA) for (const k of l.klipp) {
      if (k.lat === undefined) continue
      expect(k.foto?.url, k.id).toContain('/1280px-')
      expect(kannetecken(k, 'sv', l), k.id).not.toBe('')
      expect(k.id in STAMPEL, k.id).toBe(true)
    }
  })
  it('har gåtans svar', () => {
    const svar = (id: string) => svaret(linjeMed(id), 'sv', 'ut', false).text.join(' ')
    expect(svar('sandhamn')).toContain('Man tände ett ljus')
    expect(svar('sandhamn')).not.toContain('Tack för sällskapet')
    expect(svar('vrango')).toMatch(/^Då kan jag säga det nu/)
  })
  it('har tyskan till Vaxholm på rätt sida och i tid', () => {
    const l = VAXHOLM
    for (const r of HALL) for (const k of l.klipp) {
      const f = l.ljud[ljudnyckel(l, 'de', k.id, r)]!, text = meningar(k, 'de', r).join(' ')
      expect(existsSync(join(process.cwd(), 'public', f.src)), f.src).toBe(true)
      expect(f.tider.length, `${k.id} ${r}`).toBe(meningar(k, 'de', r).length)
      expect(text, k.id).not.toMatch(/[[\]{}–—]|\w-\w/)
      if (!k.sida || k.id === 'vaxholm') continue
      expect(/\blinks\b/.test(text) ? 'v' : /\brechts\b/.test(text) ? 'h' : null, `${k.id} ${r}`).toBe(sidaFor(k, r))
    }
    for (const r of HALL) for (const t of l.turer) {
      let slut = 0
      for (const [id, start] of [...l.plan[r][t]!, ['mål', turMin(t, r, l)] as [string, number]]) {
        expect(start, `${r} ${t} ${id} börjar innan förra är klar`).toBeGreaterThanOrEqual(slut)
        if (id !== 'mål') slut = start + VAXHOLM_DE[id]![r].sek / 60 + KLOCKA
      }
    }
  })
  it('har olika nycklar för varje linje', () => {
    expect(ljudnyckel(VAXHOLM, 'sv', 'hej', 'ut')).toBe('sv-hej-ut')
    expect(Object.keys(LJUD).length).toBe(ALLA_TURER.reduce((n, l) => n + Object.keys(l.ljud).length, 0))
  })
})

describe('Turen ur telefonens position', () => {
  const vid = (km: number, l = VAXHOLM) => { const [latitude, longitude] = plats(km, l); return { latitude, longitude } }

  it('väljer rätt linje och håll vid varje ändkaj', () => {
    for (const l of LINJER) {
      expect(gissaTur(vid(0, l)), l.id).toEqual({ linje: l, riktning: 'ut' })
      expect(gissaTur(vid(l.langdKm, l)), l.id).toEqual({ linje: l, riktning: 'hem' })
    }
  })
  it('använder kursen mitt på linjen när båten rör sig', () => {
    for (const l of LINJER) {
      const km = l.langdKm / 2, [aLat, aLng] = plats(km - 0.3, l), [bLat, bLng] = plats(km + 0.3, l)
      const kurs = (Math.atan2((bLng - aLng) * Math.cos((aLat * Math.PI) / 180), bLat - aLat) * 180) / Math.PI
      expect(gissaTur({ ...vid(km, l), heading: (kurs + 360) % 360, speed: 6 }), l.id).toEqual({ linje: l, riktning: 'ut' })
      expect(gissaTur({ ...vid(km, l), heading: (kurs + 540) % 360, speed: 6 }), l.id).toEqual({ linje: l, riktning: 'hem' })
      // Tvärs, stillastående eller utan kurs: då frågar sidan.
      expect(gissaTur({ ...vid(km, l), heading: (kurs + 450) % 360, speed: 6 })?.riktning, l.id).toBeNull()
      expect(gissaTur({ ...vid(km, l), heading: (kurs + 360) % 360, speed: 0 })?.riktning, l.id).toBeNull()
      expect(gissaTur(vid(km, l))?.riktning, l.id).toBeNull()
    }
  })
  it('gissar inte långt från linjerna', () => {
    expect(gissaTur({ latitude: 59.8586, longitude: 17.6389 })).toBeNull()
  })
})

describe('Barnspåret till Vaxholm', () => {
  it('går bara att välja på språk där allt är inspelat', () => {
    expect(VAXHOLM.barn).toEqual(['sv'])
  })
  it('har sina ljudfiler, och tiderna ryms i dem', () => {
    for (const [id, v] of Object.entries(VAXHOLM_BARN)) for (const r of HALL) {
      expect(existsSync(join(process.cwd(), 'public', v[r].src)), `${id} ${r}`).toBe(true)
      expect(v[r].tider.at(-1)!, `${id} ${r}`).toBeLessThan(v[r].sek)
      expect(LJUD[ljudnyckel(VAXHOLM, 'sv', `barn-${id}`, r)]?.src, `${id} ${r}`).toBe(v[r].src)
    }
  })
  it('hinner klart innan nästa historia och pekar åt rätt håll', () => {
    for (const r of HALL) for (const t of VAXHOLM.turer) {
      const plan = VAXHOLM.plan[r][t]!
      plan.forEach(([id, start], i) => {
        const nasta = plan[i + 1]?.[1]
        if (nasta !== undefined) expect(start + VAXHOLM_BARN[id]![r].sek / 60 + KLOCKA, `${r} ${t} ${id}`).toBeLessThanOrEqual(nasta)
      })
    }
    for (const k of VAXHOLM.klipp) for (const r of HALL) {
      const text = VAXHOLM_BARN[k.id]![r].text.join(' '), fel = sidaFor(k, r) === 'h' ? /till vänster/i : /till höger/i
      if (k.sida) expect(text, `${k.id} ${r}`).not.toMatch(fel)
    }
  })
})

describe('Thorkelansiktena', () => {
  it('börjar efter meningen som pekar åt ett håll, på alla språk', () => {
    for (const id of VAXHOLM.ansikten!) for (const s of VAXHOLM.sprak) {
      const k = VAXHOLM.klipp.find(x => x.id === id)!
      expect(LJUD[ljudnyckel(VAXHOLM, s, id, 'ut')]!.tider.length, `${s} ${id}`).toBe(meningar(k, s, 'ut').length)
      expect(meningar(k, s, 'ut').slice(meningVid(k, s, 'ut', false, 1)).join(' '), `${s} ${id}`).not.toMatch(/vänster|höger|rakt fram|on your (left|right)|straight ahead|\blinks\b|\brechts\b|geradeaus/i)
    }
  })
})

describe('Ansiktena utan båt', () => {
  it('hoppar över det som bara stämmer ombord', () => {
    for (const s of VAXHOLM.sprak) expect(meningar(VAXHOLM.klipp.find(k => k.id === 'fjader')!, s, 'ut').filter(r => BARA_OMBORD.test(r)), s).toHaveLength(1)
    expect(GRINDA[GRINDA_FRAN]).toBe('Här har det funnits gårdar sedan början av sextonhundratalet.')
    expect(GRINDA.slice(GRINDA_FRAN, GRINDA_TILL).join(' ')).not.toMatch(/partner|klev av/)
    expect([hoppaTill(1, [[2, 4]]), hoppaTill(2, [[2, 4]]), hoppaTill(4, [[2, 4]]), hoppaTill(9, [[8, Infinity]])]).toEqual([null, 4, null, Infinity])
  })
})

describe('fyra val före svaret', () => {
  it('har fyra olika val på alla språk, och rätt svar är det Thorkel säger', () => {
    for (const l of LINJER) for (const s of ['sv', 'en', 'de'] as const) {
      const f = FRAGOR[l.id] as Required<(typeof FRAGOR)['vaxholm']>
      expect(new Set(f[s].val).size).toBe(4)
      expect(f[s].val[f.ratt]).toBeTruthy()
      expect([f[s].fraga, ...f[s].val].join(' ')).not.toMatch(/[-–—]/)
    }
    expect(FRAGOR.vrango.sv.val[FRAGOR.vrango.ratt]).toBe('Donsö')
  })
  it('har fyra val till Resan 1719, bara på svenska', () => {
    const f = FRAGOR.resan1719, l = linjeMed('resan1719')
    expect(f.sv.val[f.ratt]).toBe('Den ligger vid Vaxholm')
    expect(svaret(l, 'sv', 'ut', false).text[0]).toBe('Den låg vid Vaxholm.')
    expect(l.sprak).toEqual(['sv'])
    expect(gissaTur({ latitude: 59.28631, longitude: 18.70476 })?.linje.id).toBe('sandhamn')
    expect(vartTitta(l.klipp.find(k => k.id === 'runmaro')!, 'sv', 'ut')).toBe('Snett bakom, till höger')
    expect(vartTitta(l.klipp.find(k => k.id === 'runmaro')!, 'sv', 'hem')).toBe('Till vänster')
  })
  it('hinner visas i tystnaden före svaret på varje tur', () => {
    for (const l of ALLA_TURER) for (const r of ['ut', 'hem'] as const) for (const t of l.turer) {
      const p = l.plan[r][t]!, i = p.findIndex(x => x[0] === l.svar.id), svar = p[i]![1]
      const langst = Math.max(...p.slice(0, i).map((x, k) => p[k + 1]![1] - Math.max(svar - FRAGA_FORE, x[1] + 0.75)))
      expect(langst, `${l.id} ${r} ${t}`).toBeGreaterThan(0.4)
    }
  })
})

describe('vägen hem', () => {
  it('har en länk till sista båten på varje tur, annars kan man bli kvar på ön', () => {
    for (const l of ALLA_TURER) expect(l.tidtabell?.url, l.id).toMatch(/^https:/)
  })
})

/**
 * Tolkar besökarens fråga till sökning, rutt eller tidtabell.
 * Bara nyckelord. Ingen språkmodell och inga påhittade fakta.
 */

import type { GastKategori, TolkaFraga } from './typer'

const KATEGORI_ORD: { kategori: GastKategori; ord: string[] }[] = [
  { kategori: 'kafé', ord: ['fika', 'kafé', 'kafe', 'café', 'cafe', 'kaffe', 'fik'] },
  { kategori: 'krog', ord: ['krog', 'krogar', 'restaurang', 'restauranger', 'lunch', 'middag', 'äta', 'mat', 'middagstips'] },
  { kategori: 'hamn', ord: ['gästhamn', 'gasthamn', 'gästhamnar', 'hamn', 'hamnar', 'marina'] },
  { kategori: 'naturhamn', ord: ['naturhamn', 'naturhamnar', 'ankarplats', 'svaj'] },
  { kategori: 'bad', ord: ['bad', 'bada', 'badplats', 'badplatser', 'strand', 'stränder'] },
  { kategori: 'bastu', ord: ['bastu', 'bastur', 'sauna'] },
  { kategori: 'bensin', ord: ['bensin', 'diesel', 'mack', 'sjömack', 'bensinmack', 'tank', 'tanka', 'tankning', 'bränsle'] },
  { kategori: 'butik', ord: ['butik', 'butiker', 'affär', 'lanthandel', 'handla'] },
  { kategori: 'boende', ord: ['boende', 'hotell', 'vandrarhem', 'stuga', 'camping', 'sova'] },
  { kategori: 'brygga', ord: ['brygga', 'bryggor', 'ångbåtsbrygga'] },
  { kategori: 'sevardhet', ord: ['sevärdhet', 'sevärdheter', 'museum', 'kyrka'] },
]

const RUTT_ORD = ['rutt', 'runda', 'tur', 'dagsrutt', 'flera stopp', 'hållplatser', 'hållplats']
const TIDTABELL_ORD = ['tidtabell', 'tidtabellen', 'avgång', 'avgångar', 'båttid', 'båttider', 'nästa båt', 'sista båt', 'färja', 'färjan']
const SKYDD_ORD = ['lä', 'skydd', 'skyddad', 'lähamn', 'i lä']

function innehallerOrd(text: string, ord: string): boolean {
  if (ord.endsWith(' ')) return text.includes(ord)
  const escaped = ord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-zåäö])${escaped}(?:$|[^a-zåäö])`, 'i').test(text)
}

export function tolkaFraga(raw: string): TolkaFraga {
  const text = raw.trim()
  const lower = text.toLowerCase()
  const kategorier: GastKategori[] = []
  for (const rad of KATEGORI_ORD) {
    if (rad.ord.some(o => innehallerOrd(lower, o))) kategorier.push(rad.kategori)
  }

  const villHaRutt = RUTT_ORD.some(o => innehallerOrd(lower, o)) || kategorier.length >= 2
  const villHaTidtabell = TIDTABELL_ORD.some(o => innehallerOrd(lower, o) || lower.includes(o))
  const villHaSkydd = SKYDD_ORD.some(o => innehallerOrd(lower, o))

  let lage: TolkaFraga['lage'] = 'sok'
  if (villHaTidtabell) lage = 'tidtabell'
  else if (villHaRutt) lage = 'rutt'

  const arOppenFraga = /^(vad|var|vilken|hitta|visa|finns|ge mig|jag vill)/i.test(text) || text.includes('?')
  const namnSok = text.length >= 3 && kategorier.length === 0 && lage === 'sok' && !arOppenFraga ? text : null

  return {
    lage,
    kategorier,
    namnSok,
    oNamn: null,
    villHaSkydd,
    text,
  }
}

export function kategoriFranTyp(type: string | null, categories: string[] | null, name: string | null, description: string | null): GastKategori {
  const t = (type ?? '').toLowerCase()
  if (t === 'cafe' || t === 'kafe') return 'kafé'
  if (t === 'restaurant' || t === 'bar') return 'krog'
  if (t === 'harbor' || t === 'marina') return 'hamn'
  if (t === 'nature_harbor' || t === 'anchorage') return 'naturhamn'
  if (t === 'beach' || t === 'bad' || t === 'strand') return 'bad'
  if (t === 'sauna' || t === 'bastu') return 'bastu'
  if (t === 'fuel' || t === 'fuel_station') return 'bensin'
  if (t === 'shop' || t === 'butik') return 'butik'
  if (['hotel', 'hostel', 'cabin', 'camping', 'pension'].includes(t)) return 'boende'
  if (t === 'pier' || t === 'brygga') return 'brygga'
  if (t === 'attraction' || t === 'sevardhet') return 'sevardhet'
  const cats = (categories ?? []).map(c => c.toLowerCase())
  if (cats.includes('shop')) return 'butik'
  const n = (name ?? '').toLowerCase()
  const d = (description ?? '').toLowerCase()
  if (n.includes('gästhamn') || d.includes('gästhamn')) return 'hamn'
  return 'annat'
}

export function typEtikett(k: GastKategori): string {
  const map: Record<GastKategori, string> = {
    krog: 'Krog',
    kafé: 'Kafé',
    hamn: 'Gästhamn',
    naturhamn: 'Naturhamn',
    bad: 'Badplats',
    bastu: 'Bastu',
    bensin: 'Bensin',
    butik: 'Butik',
    boende: 'Boende',
    brygga: 'Brygga',
    sevardhet: 'Sevärdhet',
    annat: 'Plats',
  }
  return map[k]
}

export function tidsfonsterKategorier(fonster: 'morgon' | 'lunch' | 'eftermiddag' | 'kvall' | 'natt'): GastKategori[] {
  if (fonster === 'morgon') return ['kafé', 'bad', 'brygga']
  if (fonster === 'lunch') return ['krog', 'kafé']
  if (fonster === 'eftermiddag') return ['bad', 'hamn', 'sevardhet', 'kafé']
  if (fonster === 'kvall') return ['krog', 'hamn']
  return ['hamn', 'boende']
}

/**
 * Reglerna för företagens bilder och loggor (2026-12-28). Ingen databas och ingen
 * server här, så att både adminsidan, rutten och testerna kan använda samma regler.
 */
import type { Hantverkare } from '@/app/o/hantverkare-data'

export type Bildtyp = 'bild' | 'logga'

/** En rad i tabellen hantverkarbilder. */
export type Bildrad = {
  id: string
  slug: string
  typ: Bildtyp
  sokvag: string
  alt: string | null
  foto: string | null
  fokus: number
  ja_datum: string
  dold_at: string | null
  skapad_at: string
}
/** Som adminsidan ser den: med adress i stället för sökväg. */
export type Bildpost = Omit<Bildrad, 'sokvag'> & { url: string }

export const bildUrl = (sokvag: string, bas = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '') =>
  `${bas}/storage/v1/object/public/images/${sokvag}`

export const tillPost = ({ sokvag, ...r }: Bildrad): Bildpost => ({ ...r, url: bildUrl(sokvag) })

/** Nyaste raden per företag och typ, även om den är dold: en dold bild ska inte väcka den äldre. */
export function senaste<T extends { slug: string; typ: Bildtyp; skapad_at: string }>(rader: T[]): Map<string, Partial<Record<Bildtyp, T>>> {
  const ut = new Map<string, Partial<Record<Bildtyp, T>>>()
  for (const r of [...rader].sort((a, b) => b.skapad_at.localeCompare(a.skapad_at))) {
    const del = ut.get(r.slug) ?? {}
    del[r.typ] ??= r
    ut.set(r.slug, del)
  }
  return ut
}

/** Företaget med det som ska synas på kortet. */
export function medBilder(h: Hantverkare, poster?: Partial<Record<Bildtyp, Bildpost>>): Hantverkare {
  const bild = poster?.bild && !poster.bild.dold_at ? poster.bild : undefined
  const logga = poster?.logga && !poster.logga.dold_at ? poster.logga : undefined
  if (!bild && !logga) return h
  return {
    ...h,
    ...(bild && { bild: { url: bild.url, alt: bild.alt ?? `Bild från ${h.namn}`, foto: bild.foto ?? undefined, fokus: bild.fokus, ja: bild.ja_datum } }),
    ...(logga && { logga: { url: logga.url, ja: logga.ja_datum } }),
  }
}

export type Uppgifter = { alt: string | null; foto: string | null; fokus: number; ja_datum: string }

const datumFinns = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
export const idag = (nu = new Date()) => nu.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })

/** Kontrollerar fälten. Samma svar i webbläsaren och på servern. */
export function lasUppgifter(typ: Bildtyp, f: { alt?: unknown; foto?: unknown; fokus?: unknown; ja?: unknown }, dag = idag()): { uppgifter: Uppgifter } | { fel: string } {
  const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
  const alt = text(f.alt), foto = text(f.foto), ja = text(f.ja)
  if (typ === 'bild' && alt.length < 3) return { fel: 'Skriv vad som syns på bilden.' }
  if (alt.length > 160) return { fel: 'Beskrivningen får vara högst 160 tecken.' }
  if (foto.length > 120) return { fel: 'Fotografens namn får vara högst 120 tecken.' }
  if (!datumFinns(ja)) return { fel: 'Fyll i dagen då företaget sa ja.' }
  if (ja > dag) return { fel: 'Dagen då företaget sa ja kan inte ligga framåt i tiden.' }
  const fokus = Number(f.fokus ?? 50)
  if (!Number.isInteger(fokus) || fokus < 0 || fokus > 100) return { fel: 'Välj vilken del av bilden som ska synas.' }
  return { uppgifter: { alt: typ === 'bild' ? alt : null, foto: typ === 'bild' ? foto || null : null, fokus: typ === 'bild' ? fokus : 50, ja_datum: ja } }
}

/** Ny fil, nytt namn, varje gång. Inget i Storage skrivs över. */
export const nySokvag = (slug: string, typ: Bildtyp, slump: string, dag = idag()) =>
  `hantverkare/${slug}/${typ}-${dag.replace(/-/g, '')}-${slump}.${typ === 'bild' ? 'jpg' : 'webp'}`

/** Är alla fyra hörnen vita? Då är det vita luft runt loggan, annars är färgen en del av den. */
export function vitaHorn(p: Uint8ClampedArray, b: number, h: number): boolean {
  return [0, b - 1, (h - 1) * b, h * b - 1].every(i => p[i * 4]! > 244 && p[i * 4 + 1]! > 244 && p[i * 4 + 2]! > 244)
}
/** Rutan runt det som inte är vitt. null när allt är vitt, som en vit logga utan bakgrund. */
export function innehallsruta(p: Uint8ClampedArray, b: number, h: number): { x: number; y: number; b: number; h: number } | null {
  let x0 = b, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const i = (y * b + x) * 4
    if (p[i]! < 240 || p[i + 1]! < 240 || p[i + 2]! < 240) {
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      y1 = y
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, b: x1 - x0 + 1, h: y1 - y0 + 1 }
}

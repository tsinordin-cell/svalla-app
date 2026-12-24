/**
 * TILLFÄLLIG, tas bort innan go-live (2026-12-24). I förhandsvisningen visas två av Svallas egna
 * startinlägg som om de vore borttagna, så att sidorna går att se utan att databasen rörs.
 */
import { TOMD_TRAD } from './forumBorttagen'

const PROV: Record<string, string> = process.env.VERCEL_ENV === 'preview'
  ? { '11111111-0000-4a00-b000-000000000002': 'segling', '11111111-0000-4a00-b000-00000000000f': 'loppis' }
  : {}

export const arProv = (id: string) => id in PROV
export const antalProv = (kategori: string) => Object.values(PROV).filter(k => k === kategori).length
export function somBorttagen<T extends { id: string }>(trad: T): T {
  return arProv(trad.id) ? { ...trad, ...TOMD_TRAD, user_id: null } : trad
}

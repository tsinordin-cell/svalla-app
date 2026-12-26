/**
 * Kartbilden till turkort och platskort. Adressen byggs av kartbildUrl() i src/lib/kartbild.ts.
 * Samma utsnitt ger alltid samma bild, så den cachas i ett år. Ett fel cachas aldrig: kortet
 * visar då en lugn yta och provar en gång till (Kartruta.tsx).
 */
import { NextRequest } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { lasKartbild } from '@/lib/kartbild'
import { ritaKartbild } from './rita'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const FEL = { 'Cache-Control': 'no-store' }

export async function GET(req: NextRequest) {
  const k = lasKartbild(new URL(req.url).searchParams)
  if (!k) return new Response('Ogiltig karta', { status: 400, headers: FEL })
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? req.headers.get('x-real-ip') ?? 'unknown'
  // Bara nya kartor kommer hit, färdiga ligger i cachen. Det andra taket skyddar servern om många hjälps åt.
  if (!(await checkRateLimit(`kartbild:${ip}`, 60, 60_000)) || !(await checkRateLimit('kartbild:alla', 600, 60_000))) {
    return new Response('För många kartor', { status: 429, headers: FEL })
  }
  try {
    const bild = await ritaKartbild(k, k.storlek, k.tema)
    return new Response(new Uint8Array(bild), {
      headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' },
    })
  } catch (e) {
    // Bara feltexten: adressen innehåller ungefär var någon varit.
    console.error(e instanceof Error ? e.message : 'kartbild: okänt fel')
    return new Response('Kartan gick inte att rita', { status: 502, headers: FEL })
  }
}

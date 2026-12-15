import { notFound } from 'next/navigation'
import Forslag from './Forslag'

export const metadata = { title: 'Förslag: steg 3 i Planera', robots: { index: false } }

/**
 * Förhandsvisning av tre förslag på steg 3 i guiden för ny rutt (2026-12-15).
 * ?v=a|b|c väljer förslag, ?val=krog,bad visar valda intressen. Finns inte på svalla.se.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string; val?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v, val } = await searchParams
  const tillatna = ['krog', 'bastu', 'bad', 'brygga', 'natur', 'bensin'] as const
  type Val = typeof tillatna[number]
  const start = (val ?? '').split(',').filter((x): x is Val => (tillatna as readonly string[]).includes(x))
  return <Forslag v={v === 'b' ? 'b' : v === 'c' ? 'c' : 'a'} start={start} />
}

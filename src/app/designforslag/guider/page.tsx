import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SidHuvud from '@/components/SidHuvud'
import { hamtaUnderlag } from './underlag'
import VyA from './VyA'
import VyB from './VyB'
import VyC from './VyC'
import './guider.css'

/**
 * Tre utseenden för guiderna (2026-12-31, Tom: "Se även över det grafiska på dessa sidor, ge något förslag").
 * Samma text som i dag, tre sätt att visa den. ?v=a ösidans stil, ?v=b välj er vecka, ?v=c resemagasinet.
 * ?guide=<slug> visar vilken guide som helst. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: guiderna',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string; guide?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v, guide } = await searchParams
  const u = hamtaUnderlag(guide ?? 'sportlov-skargarden')
  if (!u) notFound()
  const Vy = v === 'b' ? VyB : v === 'c' ? VyC : VyA
  return <><SidHuvud /><Vy u={u} /></>
}

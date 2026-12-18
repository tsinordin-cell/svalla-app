import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VinterIFlodet from '@/components/VinterIFlodet'
import JulkalenderFlodeKort from '@/components/JulkalenderFlodeKort'
import JulkalenderFore from './JulkalenderFore'

/**
 * Förhandsvisning (2026-12-09): julkalendern flyttad in i raden "I vinter"
 * i Flödet. Flödet kräver inloggning, så delen visas här för att kunna
 * granskas och fotograferas. Finns bara i förhandsversioner, aldrig på
 * svalla.se. ?v=fore visar dagens läge (stort kort ovanför raden),
 * ?v=efter (standard) det nya (första kortet i raden).
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: julkalendern i I vinter',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  const fore = v === 'fore'
  return (
    <main className="feed-layout-wrap" style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <p style={{ fontSize: 12, color: 'var(--txt3)', margin: '0 0 12px' }}>
        Förhandsvisning: {fore ? 'före (som i dag)' : 'efter (julkalendern i raden I vinter)'}
      </p>
      {fore ? (
        <>
          <JulkalenderFore />
          <VinterIFlodet manad={12} />
        </>
      ) : (
        <VinterIFlodet manad={12} forst={<JulkalenderFlodeKort />} />
      )}
    </main>
  )
}

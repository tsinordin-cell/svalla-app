'use client'
import { Suspense } from 'react'
import GuideChatt from './GuideChatt'

export default function GuidePage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh', color: 'var(--txt3)' }}>Laddar Thorkel…</div>}>
      <GuideChatt />
    </Suspense>
  )
}

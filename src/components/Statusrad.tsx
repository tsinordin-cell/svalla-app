'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { styrKlockan } from '@/lib/klockstyrning'

/** Bandet bakom telefonens klocka i hemskärmsappen. Regeln och skälen står i klockstyrning.ts. */
export default function Statusrad() {
  const ref = useRef<HTMLDivElement>(null)
  const path = usePathname()
  useEffect(() => (ref.current ? styrKlockan(ref.current) : undefined), [path])
  return <div ref={ref} className="statusrad" aria-hidden="true" />
}

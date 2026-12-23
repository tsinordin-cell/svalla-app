'use client'
import { useEffect, useState } from 'react'
import { stockholmManad } from '@/lib/stockholmManad'

/** Platssidan sparas i upp till en vecka. Besökarens webbläsare avgör därför månaden, så att beskedet byts i tid. */
export default function StangtForSasongen({ manader, start }: { manader: number[]; start: number }) {
  const [manad, setManad] = useState(start)
  useEffect(() => { setManad(stockholmManad(new Date())) }, [])
  if (!manader.includes(manad)) return null
  return <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--acc-text)', margin: '0 0 8px' }}>Stängt för säsongen</p>
}

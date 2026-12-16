'use client'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { startaPlatshamtning } from '@/app/upptack/platsdata'

const UpptackFore = dynamic(() => import('./UpptackFore'), { ssr: false })

export default function Laddare() {
  useEffect(() => { startaPlatshamtning().catch(() => { /* sidan visar felet */ }) }, [])
  return <UpptackFore />
}

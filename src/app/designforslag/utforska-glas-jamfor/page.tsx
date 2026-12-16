import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import Jamfor from './Jamfor'

export const metadata: Metadata = { title: 'Före och efter: Utforska Glas', robots: { index: false, follow: false } }

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <Suspense fallback={null}><Jamfor /></Suspense>
}

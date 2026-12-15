import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/**
 * I dag och de tre utseendeförslagen sida vid sida i telefonstorlek (390 × 844),
 * med appens statusrad ritad (47 px). Finns bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Planera: i dag och tre nya utseenden', robots: { index: false, follow: false } }

const RAMAR = [
  { titel: 'I dag', src: '/designforslag/planera-lista' },
  { titel: 'A. Havsband', src: '/designforslag/planera-lyft?v=a' },
  { titel: 'B. Ljust och luftigt', src: '/designforslag/planera-lyft?v=b' },
  { titel: 'C. Mörkt och samlat', src: '/designforslag/planera-lyft?v=c' },
]

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div style={{ padding: 20, background: '#e8e4dc', minHeight: '100vh' }}>
      <h1 style={{ fontSize: 18, margin: '0 0 14px', color: '#13202f' }}>Planera: i dag och tre nya utseenden, 390 × 844</h1>
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', overflowX: 'auto' }}>
        {RAMAR.map(r => (
          <figure key={r.src} style={{ margin: 0, flex: '0 0 auto' }}>
            <figcaption style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#13202f' }}>{r.titel}</figcaption>
            <iframe src={r.src} title={r.titel} width={390} height={844}
              style={{ border: '1px solid #d4cfc4', borderRadius: 24, background: '#fff', display: 'block' }} />
          </figure>
        ))}
      </div>
    </div>
  )
}

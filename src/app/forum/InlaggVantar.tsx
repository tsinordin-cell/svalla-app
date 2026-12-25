import Link from 'next/link'
import Icon from '@/components/Icon'
import './forum.css'

/** Kvittot när en ny tråd eller annons väntar på granskning. Sidan för själva inlägget ger 404 tills det är godkänt. */
export default function InlaggVantar({ rubrik, children, href, knapp }: {
  rubrik: string
  children: React.ReactNode
  href: string
  knapp: string
}) {
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '40px 24px', textAlign: 'center',
    }}>
      <div role="status" style={{
        background: 'var(--white)', borderRadius: 20, padding: '36px 28px',
        border: '1px solid var(--fo-linje)', boxShadow: 'var(--shadow-card)',
        maxWidth: 380,
      }}>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'center' }} aria-hidden><Icon name="star" size={48} /></div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '0 0 10px' }}>{rubrik}</h2>
        <p style={{ fontSize: 14, color: 'var(--txt3)', lineHeight: 1.6, margin: '0 0 20px' }}>{children}</p>
        <Link href={href} className="fo-vantar-knapp">
          {knapp}
        </Link>
      </div>
    </div>
  )
}

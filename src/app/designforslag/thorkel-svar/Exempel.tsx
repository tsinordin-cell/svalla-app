'use client'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import ThorkelPlatser from '@/components/thorkel/ThorkelPlatser'
import type { Platskort } from '@/lib/thorkel/platskort'

function Fraga({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', marginBottom: 12 }}>
      <div style={{ maxWidth: '82%', padding: '12px 15px', borderRadius: '18px 18px 4px 18px', background: 'var(--thor)', color: '#fff', fontSize: 14, lineHeight: 1.7 }}>{text}</div>
    </div>
  )
}

function Svar({ text, kort }: { text: string; kort: Platskort[] }) {
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
      <div style={{ flexShrink: 0, alignSelf: 'flex-start' }}><ThorkelAvatar size={40} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 'calc(100% - 48px)', minWidth: 0 }}>
        <div style={{ alignSelf: 'flex-start', padding: '12px 15px', borderRadius: '18px 18px 18px 4px', background: 'var(--thor-l)', color: 'var(--txt)', fontSize: 14, lineHeight: 1.7, border: '1px solid rgba(43,62,86,0.12)' }}>{text}</div>
        <ThorkelPlatser kort={kort} />
      </div>
    </div>
  )
}

export default function Exempel({ marstrand, bjorko }: { marstrand: Platskort[]; bjorko: Platskort[] }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
      <header style={{ padding: '12px 14px', background: 'var(--thor)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <ThorkelAvatar size={44} />
        <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>Thorkel</div>
      </header>
      <main style={{ padding: '16px 14px 40px', maxWidth: 720, margin: '0 auto' }}>
        <Fraga text="Var kan jag äta på Marstrand i kväll?" />
        <Svar kort={marstrand} text="Marstrands Wärdshus har stängt till påsk. De här tre krogarna på ön har bra betyg, men vintertider har jag inte, så ring innan du går." />
        <Fraga text="Finns det boende på Björkö i Öckerö?" />
        <Svar kort={bjorko} text="Solhem Björkö har vandrarhem och camping. Öppettiderna har jag inte, så hör med dem innan." />
      </main>
    </div>
  )
}

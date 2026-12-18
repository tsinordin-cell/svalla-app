'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { useTheme } from '@/components/ThemeProvider'
import { Ban, Flag } from '@/components/icons/LucideIcons'
import BlockButton from '@/components/BlockButton'
import ReportButton from '@/components/ReportButton'
import { ProfilMenyArk } from '@/components/ProfileMoreMenu'

const NAMN = 'fredde123567'
const EXEMPEL_ID = '00000000-0000-0000-0000-000000000000'

/** En enkel profilsida bakom arket, bara för bilden. Namnet är ett exempel. */
function Profil() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <div style={{ height: 170, background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)' }} />
      <div style={{ maxWidth: 520, margin: '0 auto', padding: '0 16px' }}>
        <div style={{ width: 88, height: 88, borderRadius: '50%', marginTop: -44, background: 'linear-gradient(140deg, #1e5c82, #2d7d8a)', border: '3px solid var(--white)' }} />
        <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--txt)', margin: '12px 0 20px' }}>{NAMN}</div>
        {[0, 1, 2].map(i => <div key={i} style={{ height: 96, borderRadius: 18, background: 'var(--white)', marginBottom: 12 }} />)}
      </div>
    </div>
  )
}

/** Rutan som den såg ut före 2026-12-14 (kopia av markupen, samma knappar). */
function Fore() {
  const Rad = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 4px' }}>
      <span style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  )
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,20,35,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div role="dialog" aria-modal="true" style={{ background: 'var(--white)', borderRadius: 20, padding: 20, width: '100%', maxWidth: 380, boxShadow: '0 8px 40px rgba(0,20,35,0.25)' }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(10,123,140,0.15)', margin: '0 auto 18px' }} />
        <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', margin: '0 0 16px', textAlign: 'center' }}>@{NAMN}</h3>
        <Rad icon={<Ban size={18} />}><BlockButton targetUserId={EXEMPEL_ID} targetUsername={NAMN} initialBlocked={false} bare /></Rad>
        <div style={{ height: 1, background: 'rgba(10,123,140,0.08)', margin: '4px 0' }} />
        <Rad icon={<Flag size={18} style={{ color: '#dc2626' }} />}><ReportButton targetType="user" targetId={EXEMPEL_ID} label={`Anmäl @${NAMN}`} bare /></Rad>
        <button className="press-feedback" style={{ width: '100%', marginTop: 10, padding: 13, borderRadius: 14, background: 'rgba(10,123,140,0.07)', border: 'none', color: 'var(--txt2)', fontSize: 15, fontWeight: 700 }}>Avbryt</button>
      </div>
    </div>
  )
}

export default function Visning({ vy, t, ram }: { vy?: string; t?: string; ram?: string }) {
  const { setTheme } = useTheme()
  const [anmalOppen, setAnmalOppen] = useState(false)
  useEffect(() => { setTheme(t === 'mork' ? 'dark' : 'light') }, [t]) // eslint-disable-line react-hooks/exhaustive-deps
  // ?ram=390 visar samma vy i en ram som är exakt 390 px bred (iPhone), eftersom
  // webbläsaren som tar bilderna inte kan bli smalare än 500 px.
  if (ram) {
    const q = new URLSearchParams({ ...(vy ? { vy } : {}), ...(t ? { t } : {}) }).toString()
    return (
      <div style={{ minHeight: '100vh', background: '#e8e4dc', display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
        <iframe title="390 px" src={`/designforslag/profilmeny/bygge?${q}`} style={{ width: Number(ram) || 390, height: 844, border: 'none', borderRadius: 40, background: '#fff', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }} />
      </div>
    )
  }
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: '[aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}' }} />
      <Profil />
      {vy === 'fore' ? <Fore /> : (
        <ProfilMenyArk
          namn={NAMN}
          avatar={null}
          onClose={() => {}}
          blockera={<BlockButton targetUserId={EXEMPEL_ID} targetUsername={NAMN} initialBlocked={false} rad />}
          onAnmal={() => setAnmalOppen(true)}
        />
      )}
      {/* Samma anmälningsdialog som på profilen, styrd på samma sätt. Ingen anmälan skickas i förhandsvisningen. */}
      <ReportButton targetType="user" targetId={EXEMPEL_ID} open={anmalOppen} onOpenChange={setAnmalOppen} />
    </>
  )
}

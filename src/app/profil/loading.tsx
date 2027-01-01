import { PROFIL_STIL } from './profilStil'

const yta = (width: number | string, height: number, borderRadius = 8) => ({ width, height, borderRadius, background: 'var(--surface-3)' })

/** Samma ordning och mått som ProfilVy, så att inget hoppar när innehållet kommer. */
export default function ProfilLaddar() {
  return (
    <div className="pv" aria-busy="true">
      <style>{PROFIL_STIL}</style>
      <div className="pv-karta profil-hero" />
      <div className="pv-ark"><div className="pv-inre">
        <div className="pv-vem">
          <div className="pv-avatar" />
          <div className="pv-vem-text">
            <div className="sk" style={{ ...yta('60%', 24), marginBottom: 12 }} />
            <div className="sk" style={{ ...yta('80%', 16) }} />
          </div>
        </div>
        <div className="sk" style={{ ...yta('55%', 16), margin: '14px 0 0' }} />
        <div className="sk" style={{ ...yta('70%', 52, 12), margin: '22px 0 20px' }} />
        <div className="sk" style={{ ...yta('100%', 50, 999) }} />
        <div className="sk" style={{ ...yta('38%', 22), margin: '30px 0 14px' }} />
        <div className="sk" style={{ ...yta('100%', 240, 20) }} />
      </div></div>
      <style>{`.sk{animation:sk-pulse 1.6s ease-in-out infinite}@keyframes sk-pulse{0%,100%{opacity:1}50%{opacity:.45}}`}</style>
    </div>
  )
}

import { PROFIL_STIL } from '@/app/profil/profilStil'

const yta = (width: number | string, height: number, borderRadius = 8) => ({ width, height, borderRadius, background: 'var(--surface-3)' })

/** Samma ordning och mått som PublikProfil, så att inget hoppar när innehållet kommer. */
export default function PublikProfilLaddar() {
  return (
    <div className="pv" aria-busy="true">
      <style>{PROFIL_STIL}</style>
      <div className="u-profil-hero" />
      <div className="pv-inre">
        <div className="pv-topp">
          <div className="pv-avatar" />
        </div>
        <div className="sk" style={{ ...yta('45%', 24), marginTop: 16 }} />
        <div className="sk" style={{ ...yta('60%', 16), marginTop: 14 }} />
        <div className="sk" style={{ ...yta('100%', 78, 14), marginTop: 26 }} />
        <div className="sk" style={{ ...yta('38%', 22), margin: '30px 0 14px' }} />
        <div className="sk" style={{ ...yta('100%', 0, 22), height: 'auto', aspectRatio: '4/3' }} />
        <div className="pv-turer">
          <div className="sk" style={{ ...yta('100%', 0, 16), height: 'auto', aspectRatio: '1/1' }} />
          <div className="sk" style={{ ...yta('100%', 0, 16), height: 'auto', aspectRatio: '1/1' }} />
        </div>
      </div>
      <style>{`.sk{animation:sk-pulse 1.6s ease-in-out infinite}@keyframes sk-pulse{0%,100%{opacity:1}50%{opacity:.45}}`}</style>
    </div>
  )
}

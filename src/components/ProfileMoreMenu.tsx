'use client'
import { useState, useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Flag } from '@/components/icons/LucideIcons'
import { createClient, getViewer } from '@/lib/supabase'
import ReportButton from '@/components/ReportButton'
import BlockButton from '@/components/BlockButton'
import { isBlocked } from '@/lib/blocks'
import Icon from '@/components/Icon'

interface Props {
  targetUserId: string
  targetUsername: string
  /** Profilbild till arkets översta rad. */
  targetAvatar?: string | null
  /** Rund vit knapp över profilens mörka yta (/u/[namn], 2026-11-25). */
  iHero?: boolean
}

/**
 * Arket bakom ⋯ på en annans profil. Riktning A "Ark" i avskalad form
 * (2026-12-14, Tom: "Denna ruta kan bli mer premium", "Vill ha något stilrent
 * och enkelt"): glider upp nerifrån, liten avatar och @namn överst, Blockera
 * och Anmäl som två hela rader i en röd nyans, Avbryt för sig. Inga
 * förklaringsrader: blockeringens bekräftelse och anmälans dialog förklarar
 * redan, så de hade bara upprepat sig här.
 * Knapparna gör samma sak som förut: BlockButton med samma bekräftelse och
 * ReportButton med samma dialog.
 */
export default function ProfileMoreMenu({ targetUserId, targetUsername, targetAvatar = null, iHero = false }: Props) {
  const [me, setMe]               = useState<string | null>(null)
  const [open, setOpen]           = useState(false)
  const [blocked, setBlocked]     = useState(false)
  const [loadedBlocked, setLoadedBlocked] = useState(false)
  const [anmalOppen, setAnmalOppen] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    getViewer(supabase).then(async ({ data: { user } }) => {
      if (!user || user.id === targetUserId) return
      setMe(user.id)
      const b = await isBlocked(supabase, user.id, targetUserId)
      setBlocked(b)
      setLoadedBlocked(true)
    })
  }, [targetUserId])

  // Visa ingenting om vi är på vår egna profil eller ej inloggad
  if (!me) return null

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Fler alternativ"
        className={iHero ? 'hero-rund' : undefined}
        style={iHero ? undefined : {
          width: 36, height: 36, borderRadius: '50%',
          background: 'rgba(10,123,140,0.08)',
          border: '1px solid rgba(10,123,140,0.15)',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {/* 2026-11-27 (Tom): på profilen samma ikonfamilj (Lucide, 22 px) som den egna profilens topprad. */}
        {iHero ? <Icon name="more" size={22} stroke={2} /> : (
          <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 18, height: 18, color: 'var(--sea)' }}>
            <circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>
          </svg>
        )}
      </button>

      {open && createPortal(
        <ProfilMenyArk
          namn={targetUsername}
          avatar={targetAvatar}
          onClose={() => setOpen(false)}
          blockera={loadedBlocked ? (
            <BlockButton
              targetUserId={targetUserId}
              targetUsername={targetUsername}
              initialBlocked={blocked}
              rad
            />
          ) : null}
          onAnmal={() => setAnmalOppen(true)}
        />,
        document.body
      )}

      {/* Samma anmälningsdialog som förut, styrd härifrån så att raden kan vara hel. */}
      <ReportButton
        targetType="user"
        targetId={targetUserId}
        open={anmalOppen}
        onOpenChange={setAnmalOppen}
      />
    </>
  )
}

const ARK_CSS = `
.pm-ark-bak{position:fixed;inset:0;z-index:1000;background:rgba(0,20,35,.5);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);
  display:flex;align-items:flex-end;justify-content:center;padding:0 10px calc(env(safe-area-inset-bottom, 0px) + 10px);animation:pm-tona .18s ease-out}
.pm-ark{--pm-grupp:#f2f4f7;--pm-kort:#ffffff;--pm-txt:#192830;--pm-linje:rgba(25,40,48,.08);--pm-sea:#1e5c82;--pm-fara:#b03a2e;--pm-handtag:rgba(25,40,48,.18);
  width:100%;max-width:420px;background:var(--pm-grupp);border-radius:24px;padding:10px 12px 12px;box-shadow:0 -8px 40px rgba(0,20,35,.25);
  max-height:80dvh;overflow-y:auto;animation:pm-upp .24s cubic-bezier(.2,.8,.2,1)}
[data-theme="dark"] .pm-ark{--pm-grupp:#0b1622;--pm-kort:#132130;--pm-txt:#e6eef4;--pm-linje:rgba(255,255,255,.08);--pm-sea:#4ab8d4;--pm-fara:#f28577;--pm-handtag:rgba(255,255,255,.22);
  box-shadow:0 0 0 1px rgba(255,255,255,.10),0 -8px 40px rgba(0,0,0,.5)}
.pm-handtag{width:36px;height:4px;border-radius:2px;background:var(--pm-handtag);margin:0 auto 14px}
.pm-topp{display:flex;align-items:center;gap:11px;padding:0 6px 14px}
.pm-avatar{width:36px;height:36px;border-radius:50%;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(140deg,#1e5c82,#2d7d8a);color:#fff;font-weight:700;font-size:15px}
.pm-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.pm-namn{margin:0;font-family:inherit;letter-spacing:normal;font-size:17px;font-weight:650;color:var(--pm-txt);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-kort{background:var(--pm-kort);border-radius:16px;overflow:hidden}
.pm-rad{appearance:none;border:none;margin:0;width:100%;min-height:54px;padding:0 16px;display:flex;align-items:center;gap:14px;
  background:none;color:var(--pm-fara);font:inherit;font-size:16px;font-weight:550;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pm-rad:disabled{opacity:.6;cursor:wait}
.pm-rad:active{background:var(--pm-linje)}
.pm-rad:focus-visible,.pm-avbryt:focus-visible{outline:2px solid var(--pm-sea);outline-offset:-2px}
.pm-kort>*+*{border-top:1px solid var(--pm-linje)}
.pm-avbryt{appearance:none;border:none;margin:10px 0 0;width:100%;height:54px;border-radius:16px;background:var(--pm-kort);
  color:var(--pm-sea);font:inherit;font-size:16px;font-weight:650;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pm-avbryt:active{opacity:.7}
@media (min-width:768px){.pm-ark-bak{align-items:center;padding:20px}}
@keyframes pm-upp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@keyframes pm-tona{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.pm-ark,.pm-ark-bak{animation:none}}
`

/** Själva arket. Egen komponent så att förhandsvisningen kan visa det utan inloggning. */
export function ProfilMenyArk({ namn, avatar, onClose, blockera, onAnmal }: {
  namn: string; avatar: string | null; onClose: () => void; blockera: ReactNode; onAnmal: () => void
}) {
  return (
    <div className="pm-ark-bak" onClick={onClose}>
      <style dangerouslySetInnerHTML={{ __html: ARK_CSS }} />
      <div className="pm-ark" role="dialog" aria-modal="true" aria-label={`Alternativ för ${namn}`} onClick={e => e.stopPropagation()}>
        <div className="pm-handtag" aria-hidden="true" />
        <div className="pm-topp">
          <span className="pm-avatar" aria-hidden="true">
            {avatar
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={avatar} alt="" />
              : (namn[0] ?? '?').toUpperCase()}
          </span>
          <h3 className="pm-namn">@{namn}</h3>
        </div>
        <div className="pm-kort">
          {blockera}
          <button type="button" className="pm-rad" onClick={onAnmal} aria-label={`Anmäl ${namn}`}>
            <Flag size={20} />
            <span>Anmäl</span>
          </button>
        </div>
        <button type="button" className="pm-avbryt" onClick={onClose}>Avbryt</button>
      </div>
    </div>
  )
}

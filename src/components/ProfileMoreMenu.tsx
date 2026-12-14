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
 * Rutan bakom ⋯ på en annans profil (2026-12-14, Tom: "Denna ruta kan bli mer
 * premium", "Vill ha något stilrent och enkelt"). Ett kort mitt på skärmen som
 * förut, inte ett ark nerifrån (Tom: "varför hamnar rutan längst ner?"): avatar
 * och @namn centrerat överst, Blockera och Anmäl som centrerade rader i en röd
 * nyans med tunna avdelare, Avbryt sist i lugn grå. Inga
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
.pm-ark-bak{position:fixed;inset:0;z-index:1000;background:rgba(0,20,35,.42);backdrop-filter:blur(10px) saturate(1.1);-webkit-backdrop-filter:blur(10px) saturate(1.1);
  display:flex;align-items:center;justify-content:center;padding:24px;animation:pm-tona .18s ease-out}
.pm-ark{--pm-kort:#ffffff;--pm-txt:#192830;--pm-txt2:#52717f;--pm-linje:rgba(25,40,48,.09);--pm-fara:#b03a2e;--pm-tryck:rgba(25,40,48,.05);
  width:100%;max-width:320px;background:var(--pm-kort);border-radius:24px;overflow:hidden;
  box-shadow:0 24px 60px rgba(0,20,35,.28),0 2px 8px rgba(0,20,35,.08);animation:pm-in .22s cubic-bezier(.2,.8,.2,1)}
[data-theme="dark"] .pm-ark{--pm-kort:#132130;--pm-txt:#e6eef4;--pm-txt2:#9ab3c2;--pm-linje:rgba(255,255,255,.09);--pm-fara:#f28577;--pm-tryck:rgba(255,255,255,.05);
  box-shadow:0 0 0 1px rgba(255,255,255,.10),0 24px 60px rgba(0,0,0,.55)}
.pm-topp{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 24px 22px}
.pm-avatar{width:60px;height:60px;border-radius:50%;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(140deg,#1e5c82,#2d7d8a);color:#fff;font-weight:700;font-size:23px;box-shadow:0 4px 14px rgba(0,20,35,.15)}
.pm-avatar img{width:100%;height:100%;object-fit:cover;display:block}
/* @namn i appens vanliga textfont, inte rubrikfonten (Tom 2026-12-14: "Varför kör du användarnamnen med skrivstil?"). */
.pm-namn{margin:0;font-family:inherit;letter-spacing:normal;font-variant-numeric:lining-nums;font-size:19px;font-weight:600;color:var(--pm-txt);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.pm-kort>.pm-rad{border-top:1px solid var(--pm-linje)}
.pm-rad,.pm-avbryt{appearance:none;border:none;margin:0;width:100%;height:56px;padding:0 20px;display:flex;align-items:center;justify-content:center;gap:10px;
  background:none;font:inherit;font-size:16.5px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .12s}
.pm-rad{color:var(--pm-fara);font-weight:550}
.pm-ark>.pm-avbryt{color:var(--pm-txt2);font-weight:650;border-top:1px solid var(--pm-linje)}
.pm-rad:active,.pm-avbryt:active{background:var(--pm-tryck)}
.pm-rad:disabled{opacity:.6;cursor:wait}
.pm-rad:focus-visible,.pm-avbryt:focus-visible{outline:2px solid #4ab8d4;outline-offset:-3px}
@keyframes pm-in{from{transform:scale(.96);opacity:0}to{transform:none;opacity:1}}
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
            <Flag size={19} />
            <span>Anmäl</span>
          </button>
        </div>
        <button type="button" className="pm-avbryt" onClick={onClose}>Avbryt</button>
      </div>
    </div>
  )
}

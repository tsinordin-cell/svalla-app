/**
 * Delar till Inställningar i riktning B "Förhandsbild" (Tom valde B 2026-12-14:
 * "Kör på B"). Havsbalk överst, ett ljust ark som går upp över den, kort med rader.
 *
 * Färgerna ligger som egna variabler under .inst-sida, så sidans knappar inte
 * fångas av de globala reglerna i globals.css som färgar om knappar med
 * var(--grad-sea) (orange i ljust läge) eller havsytor med vissa gradienter.
 * Inga delade variabler ändras, och bottenmenyn rörs inte.
 * Ingen hook här, så delarna fungerar både på server- och klientsidor.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'

export const INST_CSS = `
.inst-sida{--i-bg:#f2f4f7;--i-kort:#ffffff;--i-txt:#192830;--i-txt2:#52717f;--i-txt3:#8a9ea8;--i-linje:rgba(25,40,48,.08);--i-sea:#1e5c82;--i-fara:#b03a2e;--i-skugga:0 1px 2px rgba(0,0,0,.05);--i-ram:rgba(0,0,0,.08);--i-bock:#ffffff;
  min-height:100vh;background:var(--i-bg);color:var(--i-txt);
  padding-bottom:calc(var(--nav-h, 64px) + env(safe-area-inset-bottom, 0px) + 28px)}
[data-theme="dark"] .inst-sida{--i-bg:#0b1622;--i-kort:#132130;--i-txt:#e6eef4;--i-txt2:#9ab3c2;--i-txt3:#6d8797;--i-linje:rgba(255,255,255,.08);--i-sea:#4ab8d4;--i-fara:#f28577;--i-skugga:none;--i-ram:rgba(255,255,255,.22);--i-bock:#0b1622}
.inst-balk{position:relative;overflow:hidden;color:#fff;padding:calc(env(safe-area-inset-top, 0px) + 10px) 0 46px;
  background:linear-gradient(165deg,#13202f 0%,#22384f 45%,#1e5c82 100%)}
.inst-balk-oar{position:absolute;left:0;right:0;bottom:22px;width:100%;height:26px;pointer-events:none}
.inst-inre{position:relative;max-width:520px;margin:0 auto}
.inst-topp{display:flex;align-items:center;gap:10px;padding:0 12px}
.inst-tillbaka{width:40px;height:40px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;
  background:rgba(255,255,255,.14);color:#fff;text-decoration:none}
.inst-tillbaka:focus-visible,.inst-ruta:focus-visible,.inst-rad:focus-visible,.inst-profilknapp:focus-visible{outline:2px solid #4ab8d4;outline-offset:2px}
.inst-titel{font-family:var(--font-display),Georgia,serif;font-size:22px;font-weight:700;margin:0;color:#fff;line-height:1.2}
.inst-profil{display:flex;align-items:center;gap:13px;padding:18px 18px 0}
.inst-avatar{width:54px;height:54px;border-radius:50%;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(140deg,#1e5c82,#2d7d8a);color:#fff;font-weight:700;font-size:21px;box-shadow:0 0 0 2px rgba(239,228,204,.85)}
.inst-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.inst-namn{font-size:18px;font-weight:650;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inst-epost{font-size:13.5px;color:rgba(239,228,204,.85);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inst-profilknapp{height:34px;padding:0 14px;border-radius:999px;flex-shrink:0;display:flex;align-items:center;
  background:rgba(255,255,255,.14);color:#fff;font-size:13.5px;font-weight:600;text-decoration:none}
.inst-ark{position:relative;margin-top:-24px;background:var(--i-bg);border-radius:24px 24px 0 0}
.inst-ark-inre{max-width:520px;margin:0 auto;padding:22px 16px 0}
/* h2 får annars Playfair från den globala rubrikregeln; skissen B har sidans vanliga typsnitt här. */
.inst-rubrik{font-family:inherit;letter-spacing:normal;font-size:13px;font-weight:650;color:var(--i-txt2);margin:0 4px 9px}
.inst-rutor3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:22px}
.inst-rutor2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px}
.inst-ruta{appearance:none;border:none;margin:0;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;
  background:var(--i-kort);color:var(--i-txt);border-radius:16px;box-shadow:var(--i-skugga);transition:box-shadow .15s,transform .1s}
.inst-ruta:active{transform:scale(.98)}
.inst-ruta[aria-pressed="true"]{box-shadow:0 0 0 2px var(--i-sea)}
.inst-tema{padding:12px 0 10px;display:flex;flex-direction:column;align-items:center;gap:9px}
.inst-mini{border-radius:12px;box-shadow:0 0 0 1px var(--i-ram);display:block;line-height:0}
.inst-etikett{display:flex;align-items:center;gap:5px;font-size:14px;font-weight:600;color:var(--i-txt)}
.inst-radio{width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--i-txt3);box-sizing:border-box}
.inst-ruta[aria-pressed="true"] .inst-radio{border:none;background:var(--i-sea)}
.inst-sprak{height:54px;display:flex;align-items:center;gap:10px;padding:0 14px;text-align:left}
.inst-flagga{flex:none;display:inline-flex;border-radius:3px;overflow:hidden;box-shadow:0 0 0 .5px rgba(0,0,0,.14)}
.inst-sprak-namn{flex:1;font-size:15.5px;font-weight:600;color:var(--i-txt)}
.inst-kort{background:var(--i-kort);border-radius:16px;overflow:hidden;box-shadow:var(--i-skugga)}
.inst-kort+.inst-kort{margin-top:12px}
.inst-rad{appearance:none;border:none;margin:0;font:inherit;width:100%;background:none;cursor:pointer;text-align:left;text-decoration:none;
  display:flex;align-items:center;gap:13px;padding:0 14px;min-height:54px;color:var(--i-txt);-webkit-tap-highlight-color:transparent}
.inst-rad+.inst-rad{border-top:1px solid var(--i-linje)}
.inst-rad:active{background:var(--i-linje)}
.inst-rad-text{flex:1;min-width:0}
.inst-rad-titel{font-size:16px;font-weight:550}
.inst-rad-under{font-size:12.5px;color:var(--i-txt3);margin-top:1px}
.inst-vaxel{flex:none;width:48px;height:28px;border-radius:14px;position:relative;background:var(--i-txt3);transition:background .15s}
.inst-vaxel::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s}
[aria-checked="true"]>.inst-vaxel{background:var(--i-sea)}
[aria-checked="true"]>.inst-vaxel::after{transform:translateX(20px)}
.inst-mejl{margin-bottom:22px}
.inst-mejl .inst-rad{padding-top:12px;padding-bottom:12px}
.inst-mejl .inst-rad-under{color:var(--i-txt2);line-height:1.4;margin-top:3px}
.inst-fara{color:var(--i-fara)}
.inst-dampad{color:var(--i-txt2)}
.inst-not{margin:10px 6px 0;font-size:13px;line-height:1.45;color:var(--i-txt2)}
`

const IK = {
  bak: '<path d="m15 18-6-6 6-6"/>',
  hoger: '<path d="m9 18 6-6-6-6"/>',
  brev: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bock: '<path d="M20 6 9 17l-5-5"/>',
  ladda: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  ut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  soptunna: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
}
export type IkonNamn = keyof typeof IK

export function Ikon({ namn, size = 20, w = 2, color = 'currentColor' }: { namn: IkonNamn; size?: number; w?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={w}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}
      dangerouslySetInnerHTML={{ __html: IK[namn] }} />
  )
}

/** Havsbalken överst: tillbaka, rubrik och valfritt innehåll under (profilen). */
export function Havsbalk({ tillbaka, tillbakaEtikett, titel, children }: {
  tillbaka: string; tillbakaEtikett: string; titel: string; children?: ReactNode
}) {
  return (
    // En div, inte <header>: globals.css ger alla header i mörkt läge en egen bakgrund med !important.
    <div className="inst-balk under-klockan under-klockan--mork">
      <svg className="inst-balk-oar" viewBox="0 0 390 30" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 C 30 16, 70 12, 104 24 C 124 18, 142 19, 160 30 Z" fill="#13202f" fillOpacity=".55" />
        <path d="M214 30 C 250 8, 296 6, 332 20 C 352 14, 374 16, 390 22 L390 30 Z" fill="#13202f" fillOpacity=".5" />
      </svg>
      <div className="inst-inre">
        <div className="inst-topp">
          <Link href={tillbaka} aria-label={tillbakaEtikett} className="inst-tillbaka">
            <Ikon namn="bak" size={22} w={2.4} />
          </Link>
          <h1 className="inst-titel">{titel}</h1>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Innehållet i en rad: ikon, text och pil. Själva länken eller knappen sätts av den som använder raden. */
export function RadInnehall({ ikon, titel, under, ton, pil = true }: {
  ikon: IkonNamn; titel: string; under?: string; ton?: 'fara' | 'dampad'; pil?: boolean
}) {
  const klass = ton === 'fara' ? 'inst-fara' : ton === 'dampad' ? 'inst-dampad' : undefined
  return (
    <>
      <span className={klass} style={ton ? undefined : { color: 'var(--i-sea)' }}><Ikon namn={ikon} size={20} /></span>
      <span className="inst-rad-text">
        <span className={`inst-rad-titel${klass ? ' ' + klass : ''}`} style={{ display: 'block' }}>{titel}</span>
        {under && <span className="inst-rad-under" style={{ display: 'block' }}>{under}</span>}
      </span>
      {pil && <span style={{ color: 'var(--i-txt3)' }}><Ikon namn="hoger" size={17} /></span>}
    </>
  )
}

/** Liten bild av appen i ljust eller mörkt läge, till valet av utseende. */
export function MiniSkarm({ typ }: { typ: 'ljus' | 'mork' }) {
  const mork = typ === 'mork'
  const yta = mork ? '#0b1622' : '#f2f4f7'
  const topp = mork ? '#13202f' : '#1e5c82'
  const kort = mork ? '#1a2b3d' : '#ffffff'
  const streck = mork ? '#3a5068' : '#c7d2da'
  return (
    <svg viewBox="0 0 64 96" width="64" height="96" aria-hidden="true" style={{ borderRadius: 12, display: 'block' }}>
      <rect width="64" height="96" rx="12" fill={yta} />
      <path d="M0 12 A12 12 0 0 1 12 0 H52 A12 12 0 0 1 64 12 V20 H0 Z" fill={topp} />
      <rect x="7" y="28" width="50" height="14" rx="4" fill={kort} />
      <rect x="7" y="46" width="50" height="14" rx="4" fill={kort} />
      <rect x="7" y="64" width="34" height="14" rx="4" fill={kort} />
      <rect x="11" y="33" width="22" height="4" rx="2" fill={streck} />
      <rect x="11" y="51" width="28" height="4" rx="2" fill={streck} />
    </svg>
  )
}

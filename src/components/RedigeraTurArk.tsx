'use client'
import type { Dispatch, SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import { MapPin, MessageCircle, Lock, Globe } from '@/components/icons/LucideIcons'
import { IconAnchor, IconMotorboat } from '@/components/icons/SvallaIcons'
import { BOAT_TYPES } from '@/lib/supabase'

export const PINNAR = [
  { value: 1, anchors: 1, label: 'Okej' },
  { value: 2, anchors: 2, label: 'Bra!' },
  { value: 3, anchors: 3, label: 'Magisk' },
]

type Satt<T> = Dispatch<SetStateAction<T>>

/** Rutan Redigera tur. Används av TripActions (och förhandsvisningssidan /designforslag/redigera-tur). */
export default function RedigeraTurArk({
  location, setLocation, caption, setCaption, pinnar, setPinnar,
  boatType, setBoatType, isPrivate, setIsPrivate, saving, onClose, onSave,
}: {
  location: string; setLocation: Satt<string>
  caption: string; setCaption: Satt<string>
  pinnar: number | null; setPinnar: Satt<number | null>
  boatType: string; setBoatType: Satt<string>
  isPrivate: boolean; setIsPrivate: Satt<boolean>
  saving: boolean
  onClose: () => void
  onSave: () => void
}) {
  // Portal till body: rutan ska ligga över allt (även flytande knappar), oavsett var turkortet sitter.
  if (typeof document === 'undefined') return null
  return createPortal(
  <div className="rt-bak" onClick={() => !saving && onClose()}>
    <style dangerouslySetInnerHTML={{ __html: REDIGERA_TUR_CSS }} />
    <div className="rt-ark" role="dialog" aria-modal="true" aria-label="Redigera tur" onClick={e => e.stopPropagation()}>
      <div className="rt-innehall">
        <div className="rt-handtag" aria-hidden />
        <h3 className="rt-rubrik">Redigera tur</h3>

        {/* Location */}
        <label htmlFor="trip-edit-location" className="rt-etikett">
          <MapPin size={14} strokeWidth={2} /> Plats
        </label>
        <input
          id="trip-edit-location"
          className="rt-falt"
          type="text"
          value={location}
          onChange={e => setLocation(e.target.value)}
          placeholder="t.ex. Sandhamn, Grinda…"
          maxLength={100}
        />

        {/* Caption */}
        <label htmlFor="trip-edit-caption" className="rt-etikett">
          <MessageCircle size={14} strokeWidth={2} /> Berätta om turen
        </label>
        <div className="rt-textruta">
          <textarea
            id="trip-edit-caption"
            className="rt-falt"
            value={caption}
            onChange={e => setCaption(e.target.value)}
            placeholder="Vad hände? Vad var bäst?"
            maxLength={280}
            rows={3}
          />
          <span className="rt-raknare" aria-live="polite">{caption.length}/280</span>
        </div>

        {/* Pinnar */}
        <div role="group" aria-labelledby="trip-edit-pinnar-label">
          <span id="trip-edit-pinnar-label" className="rt-etikett">
            <IconAnchor size={14} strokeWidth={2} /> Hur var turen?
          </span>
          <div className="rt-segment">
            {PINNAR.map(p => (
              <button
                key={p.value}
                type="button"
                className="rt-seg"
                aria-pressed={pinnar === p.value}
                onClick={() => setPinnar(pinnar === p.value ? null : p.value)}
              >
                <span className="rt-ankare" aria-hidden>
                  {Array.from({ length: p.anchors }).map((_, i) => (
                    <IconAnchor key={i} size={15} strokeWidth={2} />
                  ))}
                </span>
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Boat type */}
        <div role="group" aria-labelledby="trip-edit-boat-type-label">
          <span id="trip-edit-boat-type-label" className="rt-etikett">
            <IconMotorboat size={14} strokeWidth={2} /> Båttyp
          </span>
          <div className="rt-batar">
            {BOAT_TYPES.map(bt => (
              <button
                key={bt}
                type="button"
                className="rt-chip"
                aria-pressed={boatType === bt}
                onClick={() => setBoatType(bt === boatType ? '' : bt)}
              >
                {bt}
              </button>
            ))}
          </div>
        </div>

        {/* Synlighet — samma växel som på /spara */}
        <button
          type="button"
          onClick={() => setIsPrivate(v => !v)}
          // På när turen syns för alla, som SynlighetVaxel (granskningen 2026-11-22).
          role="switch"
          aria-checked={!isPrivate}
          aria-label="Synlig för alla"
          className="rt-synlig press-feedback"
        >
          <span className="rt-synlig-ikon" aria-hidden>
            {isPrivate ? <Lock size={19} strokeWidth={2} /> : <Globe size={19} strokeWidth={2} />}
          </span>
          <span className="rt-synlig-text">
            <span className="rt-synlig-titel">{isPrivate ? 'Privat tur' : 'Synlig för alla'}</span>
            <span className="rt-synlig-besk">
              {isPrivate
                ? 'Bara du ser turen. Den visas inte i flödet eller på din profil för andra.'
                : 'Turen visas i flödet och på din profil. Växla för att hålla den privat.'}
            </span>
          </span>
          <span className="rt-vaxel" data-pa={!isPrivate ? 'ja' : 'nej'} aria-hidden="true"><span /></span>
        </button>
      </div>

      {/* Fast knapprad — syns alltid, även när innehållet rullar */}
      <div className="rt-knappar">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rt-avbryt press-feedback"
        >
          Avbryt
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="rt-spara press-feedback"
        >
          {saving ? 'Sparar…' : 'Spara ändringar'}
        </button>
      </div>
    </div>
  </div>,
  document.body,
  )
}

// Redigera tur i glas (Toms val A, 2026-12-16): samma glas som Utforska och bottenmenyn.
// Knappraden ligger utanför det rullande innehållet, så Spara klipps aldrig.
const REDIGERA_TUR_CSS = `
.rt-bak{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;
  padding:calc(env(safe-area-inset-top,0px) + 12px) 12px calc(env(safe-area-inset-bottom,0px) + 12px);box-sizing:border-box;
  background:rgba(10,26,36,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.rt-ark{--rt-glas:rgba(255,253,248,.80);--rt-kant:rgba(255,255,255,.85);--rt-brunn:rgba(255,255,255,.62);
  --rt-brunn-kant:rgba(16,42,67,.09);--rt-linje:rgba(16,42,67,.08);--rt-spar:rgba(16,42,67,.05);
  --rt-orange:linear-gradient(180deg,#c6692b,#a94f15);
  position:relative;width:100%;max-width:440px;max-height:100%;display:flex;flex-direction:column;
  border-radius:34px;overflow:hidden;box-sizing:border-box;background:var(--rt-glas);
  -webkit-backdrop-filter:blur(26px) saturate(160%);backdrop-filter:blur(26px) saturate(160%);
  box-shadow:inset 0 0 0 1px var(--rt-kant);color:var(--txt)}
[data-theme="dark"] .rt-bak{background:rgba(0,8,14,.45)}
[data-theme="dark"] .rt-ark{--rt-glas:rgba(16,28,38,.78);--rt-kant:rgba(255,255,255,.12);--rt-brunn:rgba(255,255,255,.06);
  --rt-brunn-kant:rgba(255,255,255,.10);--rt-linje:rgba(255,255,255,.08);--rt-spar:rgba(255,255,255,.06)}
.rt-innehall{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px 20px 18px}
.rt-handtag{width:36px;height:5px;border-radius:3px;background:rgba(25,40,48,.2);margin:0 auto}
[data-theme="dark"] .rt-handtag{background:rgba(255,255,255,.2)}
.rt-rubrik{font-size:25px;font-weight:600;line-height:1.2;text-align:center;margin:14px 0 18px;color:var(--txt)}
.rt-etikett{display:flex;align-items:center;gap:6px;margin:0 0 8px 2px;font-size:12px;font-weight:600;
  letter-spacing:.075em;text-transform:uppercase;color:var(--txt3)}
.rt-falt{display:block;width:100%;box-sizing:border-box;margin:0 0 18px;padding:13px 16px;border-radius:16px;
  border:1px solid var(--rt-brunn-kant);background:var(--rt-brunn);color:var(--txt);font:inherit;font-size:17px;
  line-height:1.35;outline:none;-webkit-appearance:none;appearance:none}
.rt-falt::placeholder{color:var(--txt3);opacity:.8}
.rt-falt:focus{border-color:rgba(30,92,130,.45);box-shadow:0 0 0 3px rgba(30,92,130,.14)}
.rt-textruta{margin:0 0 18px;border-radius:16px;border:1px solid var(--rt-brunn-kant);background:var(--rt-brunn)}
.rt-textruta:focus-within{border-color:rgba(30,92,130,.45);box-shadow:0 0 0 3px rgba(30,92,130,.14)}
.rt-textruta .rt-falt{resize:none;min-height:72px;margin:0;border:0;background:transparent;padding-bottom:4px;box-shadow:none}
.rt-textruta .rt-falt:focus{border:0;box-shadow:none}
.rt-raknare{display:block;text-align:right;padding:0 14px 10px;font-size:12px;font-weight:500;color:var(--txt3)}
.rt-segment{display:flex;gap:0;padding:4px;margin:0 0 18px;border-radius:20px;background:var(--rt-spar)}
.rt-seg{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:9px 4px 8px;border:0;border-radius:16px;
  background:transparent;cursor:pointer;font:inherit;font-size:14px;font-weight:600;color:var(--txt2);
  transition:background .18s ease,color .18s ease,box-shadow .18s ease}
.rt-seg .rt-ankare{display:flex;gap:2px;color:var(--sea)}
.rt-seg[aria-pressed="true"]{background:var(--rt-orange);color:#fff;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.28),0 4px 14px rgba(181,89,26,.30)}
.rt-seg[aria-pressed="true"] .rt-ankare{color:#fff}
.rt-batar{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 20px}
@media (min-width:420px){.rt-batar{gap:8px}}
.rt-chip{height:38px;padding:0 2px;border-radius:999px;border:1px solid var(--rt-brunn-kant);background:var(--rt-brunn);
  cursor:pointer;font:inherit;font-size:13px;font-weight:500;color:var(--txt2);white-space:nowrap;
  transition:background .15s ease,color .15s ease}
@media (min-width:420px){.rt-chip{font-size:14px}}
.rt-chip[aria-pressed="true"]{background:#b5591a;border-color:#b5591a;color:#fff;font-weight:600}
[data-theme="dark"] .rt-chip[aria-pressed="true"]{background:#a94f15;border-color:#a94f15}
.rt-synlig{width:100%;display:flex;align-items:center;gap:12px;padding:14px;border-radius:20px;cursor:pointer;
  text-align:left;font:inherit;border:1px solid var(--rt-brunn-kant);background:var(--rt-brunn);color:var(--txt)}
.rt-synlig-ikon{flex:none;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;
  background:rgba(30,92,130,.11);color:var(--sea)}
.rt-synlig-text{flex:1;min-width:0}
.rt-synlig-titel{display:block;font-size:16px;font-weight:600;color:var(--txt)}
.rt-synlig-besk{display:block;margin-top:3px;font-size:13.5px;line-height:1.35;color:var(--txt3)}
.rt-vaxel{flex:none;position:relative;width:51px;height:31px;border-radius:16px;background:rgba(120,120,128,.18);transition:background .2s ease}
.rt-vaxel[data-pa="ja"]{background:var(--sea)}
.rt-vaxel span{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;
  box-shadow:0 2px 4px rgba(0,0,0,.18);transition:left .2s ease}
.rt-vaxel[data-pa="ja"] span{left:22px}
.rt-knappar{flex:none;display:flex;gap:10px;padding:14px 20px 18px;border-top:1px solid var(--rt-linje)}
.rt-avbryt,.rt-spara{height:54px;border:0;border-radius:27px;cursor:pointer;font:inherit;font-size:17px;font-weight:600}
.rt-avbryt{flex:0 0 118px;background:var(--rt-spar);color:var(--txt2)}
[data-theme="dark"] .rt-avbryt{background:rgba(255,255,255,.08)}
.rt-spara{flex:1;background:var(--rt-orange);color:#fff;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 6px 18px rgba(181,89,26,.32)}
.rt-spara:disabled,.rt-avbryt:disabled{opacity:.55;cursor:default}
@media (prefers-reduced-transparency:reduce){.rt-ark{--rt-glas:var(--white)}}
`

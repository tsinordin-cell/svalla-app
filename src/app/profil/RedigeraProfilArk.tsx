'use client'
import { useEffect, useState, useRef } from 'react'
import { FEL_LASA, laddaUppProfilbild, lasProfilbild, stadaGamlaProfilbilder } from '@/lib/sparaProfilbild'
import { createClient } from '@/lib/supabase'
import type { User } from '@/lib/supabase'
import { toast } from '@/components/Toast'
import { validateUsername } from '@/lib/username'
import { Camera, Globe, Lock } from '@/components/icons/LucideIcons'
import { IconAnchor, IconCompass } from '@/components/icons/SvallaIcons'

// ── Edit sheet ────────────────────────────────────────────────────────────────
const VESSEL_TYPES = ['Segelbåt', 'Motorbåt', 'RIB', 'Katamaran', 'Segeljolle', 'Kajak', 'SUP', 'Annat']
const COUNTRIES = [
  { flag: '🇸🇪', name: 'Sverige' }, { flag: '🇳🇴', name: 'Norge' },
  { flag: '🇩🇰', name: 'Danmark' }, { flag: '🇫🇮', name: 'Finland' },
  { flag: '🇩🇪', name: 'Tyskland' }, { flag: '🇬🇧', name: 'Storbritannien' },
  { flag: '🇳🇱', name: 'Nederländerna' }, { flag: '🇫🇷', name: 'Frankrike' },
  { flag: '🇪🇸', name: 'Spanien' }, { flag: '🇮🇹', name: 'Italien' },
  { flag: '🇵🇱', name: 'Polen' }, { flag: '🇺🇸', name: 'USA' },
  { flag: '🇦🇺', name: 'Australien' }, { flag: '🇨🇦', name: 'Kanada' },
  { flag: '🇭🇷', name: 'Kroatien' }, { flag: '🇮🇸', name: 'Island' },
]
const PRIVACY_FIELDS = [
  { key: 'bio', label: 'Kort om mig' },
  { key: 'website', label: 'Hemsida' },
  { key: 'nationality', label: 'Land' },
  { key: 'experience_years', label: 'År till havs' },
  { key: 'vessel_name', label: 'Båtnamn' },
  { key: 'vessel_type', label: 'Båttyp' },
  { key: 'vessel_model', label: 'Båtmodell' },
  { key: 'home_port', label: 'Hemmahamn' },
  { key: 'sailing_region', label: 'Hemmafarvatten' },
]
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 13px', borderRadius: 13,
  border: '1.5px solid rgba(10,123,140,0.18)',
  fontSize: 14, color: 'var(--txt)', background: 'var(--bg)',
  outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
}

/** dold: bilden visas inte längre. fel: texten som visas när något inte gick. */
export type BortSvar = { dold: boolean; fel?: string }

async function begarBorttagning(): Promise<BortSvar> {
  try {
    const res = await fetch('/api/profil/bild', { method: 'DELETE' })
    if (res.ok) return { dold: true }
    const svar = await res.json().catch(() => ({})) as { error?: string; doltPaProfilen?: boolean }
    return { dold: !!svar.doltPaProfilen, fel: svar.error ?? 'Profilbilden gick inte att ta bort. Försök igen om en stund.' }
  } catch {
    return { dold: false, fel: 'Det gick inte att nå Svalla. Kolla uppkopplingen och försök igen.' }
  }
}

// "Byt profilbild" och "Ta bort" bredvid den ska alltid vara lika stora.
const bildKnapp: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)',
  background: 'var(--white)', fontSize: 13, fontWeight: 700, color: 'var(--sea)', cursor: 'pointer',
}

/** Frågerutan i arket: nej till vänster, det som inte går att ångra i rött till höger. */
function Fraga({ id, rubrik, text, nej, ja, jaFarg = 'var(--red)', onNej, onJa }: { jaFarg?: string; id: string; rubrik: string; text: string; nej: string; ja: string; onNej: () => void; onJa: () => void }) {
  return (
    <div onClick={onNej} style={{ position: 'absolute', inset: 0, background: 'rgba(0,20,35,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 2 }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby={id} aria-describedby={`${id}-text`} onClick={e => e.stopPropagation()} style={{ background: 'var(--white)', borderRadius: 20, padding: '20px 18px 16px', width: '100%', maxWidth: 320, boxShadow: '0 12px 40px rgba(0,30,50,0.25)' }}>
        <div id={id} style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>{rubrik}</div>
        <div id={`${id}-text`} style={{ fontSize: 13, color: 'var(--txt2)', marginBottom: 16 }}>{text}</div>
        <div style={{ display: 'flex', gap: 10 }}>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button autoFocus onClick={onNej} className="press-feedback" style={{ flex: 1, padding: '12px', borderRadius: 14, border: '1.5px solid rgba(10,123,140,0.15)', background: 'var(--white)', fontSize: 14, fontWeight: 700, color: 'var(--txt2)', cursor: 'pointer' }}>{nej}</button>
          <button onClick={onJa} className="press-feedback" style={{ flex: 1, padding: '12px', borderRadius: 14, border: 'none', background: 'rgba(220,38,38,0.09)', fontSize: 14, fontWeight: 700, color: jaFarg, cursor: 'pointer' }}>{ja}</button>
        </div>
      </div>
    </div>
  )
}

// provlage: kontrollsidan i förhandsversioner (/designforslag/redigera-profil) visar
// samma ark men sparar aldrig något. provBortSvar är svaret den låtsas få när bilden tas bort.
// onBildBorttagen: bilden tas bort direkt, inte vid Spara, så sidan bakom måste få veta det.
export default function EditSheet({ user, onClose, onSaved, onBildBorttagen, provlage = false, provBortSvar }: { user: User; onClose: () => void; onSaved: (u: User) => void; onBildBorttagen?: () => void; provlage?: boolean; provBortSvar?: () => Promise<BortSvar> }) {
  const supabase  = createClient()
  const fileRef   = useRef<HTMLInputElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const u = user as any

  const [username,     setUsername]     = useState(user.username)
  const [avatarPreview,setAvatarPreview]= useState<string | null>(user.avatar)
  const [avatarFile,   setAvatarFile]   = useState<File | null>(null)
  const [laserBild,    setLaserBild]    = useState(false)
  const [bildFel,      setBildFel]      = useState<string | null>(null)
  // Har kontot en sparad bild att ta bort? Står kvar när filen inte gick att radera, så att det går att försöka igen.
  const [harBild,      setHarBild]      = useState(!!user.avatar)
  const [fragaBild,    setFragaBild]    = useState(false)
  const [tarBort,      setTarBort]      = useState(false)
  const [bio,          setBio]          = useState<string>(u.bio ?? '')
  const [nationality,  setNationality]  = useState<string>(u.nationality ?? '')
  const [expYears,     setExpYears]     = useState<string>(u.experience_years?.toString() ?? '')
  const [vesselType,   setVesselType]   = useState<string>(u.vessel_type ?? '')
  const [vesselModel,  setVesselModel]  = useState<string>(u.vessel_model ?? '')
  const [vesselName,   setVesselName]   = useState<string>(u.vessel_name ?? '')
  const [homePort,     setHomePort]     = useState<string>(u.home_port ?? '')
  const [sailingRegion,setSailingRegion]= useState<string>(u.sailing_region ?? '')
  const [website,      setWebsite]      = useState<string>(u.website ?? '')
  const [publicFields, setPublicFields] = useState<string[]>(u.public_fields ?? ['vessel_name', 'nationality', 'home_port', 'sailing_region'])
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState<string | null>(null)

  // Q4: Escape closes sheet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') forsokStangRef.current() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Spara-raden hamnade under mobilens tangentbord: dialogen tog `92dvh` av
  // FÖNSTRETS höjd, men iOS Safari räknar inte om `dvh` tillförlitligt när
  // tangentbordet skjuter upp — den synliga ytan (visualViewport) krymper,
  // dialogens maxHeight gör det inte, så sticky-footern hamnar utanför synligt
  // område så fort man klickar i ett textfält. Håll dialogen istället bunden
  // till `visualViewport.height`, som iOS faktiskt uppdaterar live.
  //
  // 2026-12-15 (Toms bilder): arket följer nu den synliga ytan helt. Det står på
  // den synliga ytans botten (lyfts över tangentbordet där iOS lägger det ovanpå
  // sidan), vet när tangentbordet är uppe och håller fältet man skriver i
  // ovanför Spara-raden.
  const [vy, setVy] = useState<{ h: number; botten: number; tangentbord: boolean } | null>(null)
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null
    if (!vv) return
    let storsta = 0, bredd = window.innerWidth
    const update = () => {
      // Ny bredd = telefonen vreds: börja om jämförelsen.
      if (window.innerWidth !== bredd) { bredd = window.innerWidth; storsta = 0 }
      storsta = Math.max(storsta, vv.height)
      setVy({
        h: vv.height,
        botten: Math.max(0, Math.round(window.innerHeight - (vv.offsetTop + vv.height))),
        // Tangentbordet tar alltid över 120 px; adressfältet som fälls ihop gör det inte.
        tangentbord: storsta - vv.height > 120,
      })
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  const dialogMaxHeight = vy ? `${Math.round(vy.h * 0.92)}px` : '92dvh'

  // Bottenmenyn låg ovanpå arket och skar Avbryt och Spara (Toms bild 1), och med
  // tangentbordet uppe lade den sig mitt i formuläret (bild 2). Den döljs på
  // telefon så länge arket är öppet (globals.css, body.redigerar-profil).
  useEffect(() => {
    document.body.classList.add('redigerar-profil')
    return () => document.body.classList.remove('redigerar-profil')
  }, [])

  // Fältet man skriver i ska synas ovanför Spara-raden, även när tangentbordet
  // nyss krympt ytan.
  const skrollRef = useRef<HTMLDivElement>(null)
  const fotRef = useRef<HTMLDivElement>(null)
  const visaFalt = (el: Element | null) => {
    const sc = skrollRef.current
    if (!sc || !el || !sc.contains(el) || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
    const scR = sc.getBoundingClientRect(), r = el.getBoundingClientRect()
    const overst = scR.top + 12
    const nederst = scR.bottom - (fotRef.current?.offsetHeight ?? 0) - 12
    if (r.bottom > nederst) sc.scrollTop += Math.min(r.bottom - nederst, r.top - overst)
    else if (r.top < overst) sc.scrollTop -= overst - r.top
  }
  useEffect(() => {
    if (!vy) return
    const id = requestAnimationFrame(() => visaFalt(document.activeElement))
    return () => cancelAnimationFrame(id)
  }, [vy])

  // 2026-12-15 (Toms "kör"): ändringar försvann tyst om man råkade trycka
  // utanför arket. Med osparade ändringar frågar arket först.
  const vardenNu = JSON.stringify([username, bio, nationality, expYears, vesselType, vesselModel, vesselName, homePort, sailingRegion, website, [...publicFields].sort()])
  const [vardenFran] = useState(vardenNu)
  const andrat = avatarFile !== null || vardenNu !== vardenFran
  const [fragaSlang, setFragaSlang] = useState(false)
  const forsokStang = () => {
    if (fragaBild) { setFragaBild(false); return } // Escape svarar nej på frågan, stänger inte arket
    if (andrat && !saving) setFragaSlang(true); else onClose()
  }
  const forsokStangRef = useRef(forsokStang)
  forsokStangRef.current = forsokStang

  // Dra ned i handtaget eller rubriken för att stänga, som i iPhones egna ark.
  const [drag, setDrag] = useState<number | null>(null)
  const dragStart = useRef<{ y: number; t: number } | null>(null)
  const dragHandtag = {
    // Pekhändelser täcker både finger och mus, så samma kod går att prova på dator.
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      dragStart.current = { y: e.clientY, t: Date.now() }
      e.currentTarget.setPointerCapture?.(e.pointerId)
      setDrag(0)
    },
    onPointerMove: (e: React.PointerEvent) => { if (dragStart.current) setDrag(Math.max(0, e.clientY - dragStart.current.y)) },
    onPointerUp: (e: React.PointerEvent) => {
      const start = dragStart.current
      dragStart.current = null
      setDrag(null)
      if (!start) return
      const dy = Math.max(0, e.clientY - start.y)
      const fart = dy / Math.max(1, Date.now() - start.t)   // px per ms
      if (dy > 110 || (dy > 40 && fart > 0.6)) forsokStang()
    },
    onPointerCancel: () => { dragStart.current = null; setDrag(null) },
  }

  // Felrutan ligger längst ned i arket. Utan skroll såg det ut som att Spara
  // inte gjorde något när ett fel stoppade sparandet.
  useEffect(() => {
    const sc = skrollRef.current
    if (error && sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' })
  }, [error])

  // Bilden läses när den väljs (2026-12-24), som i guiden för nya konton: en fil som
  // inte går att läsa ger ett fel direkt i stället för vid Spara, och platsdata från
  // telefonen följer aldrig med. Den förra bilden står kvar om den nya inte gick.
  async function valjBild(fil: File | undefined) {
    if (fileRef.current) fileRef.current.value = '' // samma fil ska gå att välja igen
    if (!fil || laserBild) return
    setBildFel(null); setLaserBild(true)
    try {
      const klar = await lasProfilbild(fil)
      setAvatarFile(klar)
      setAvatarPreview(URL.createObjectURL(klar))
    } catch {
      setBildFel(FEL_LASA)
    }
    setLaserBild(false)
  }

  // Bilden tas bort på servern direkt efter frågan (api/profil/bild). Kontot slutar peka på
  // bilden innan filen raderas, så ett stopp på vägen ger aldrig en trasig bild.
  async function taBortBild() {
    setFragaBild(false); setBildFel(null); setTarBort(true)
    const svar = await (provlage && provBortSvar ? provBortSvar() : begarBorttagning())
    setTarBort(false)
    if (svar.dold) {
      setAvatarPreview(null)
      onBildBorttagen?.()
    }
    if (svar.fel) { setBildFel(svar.fel); return }
    setHarBild(false)
    toast('Profilbilden är borttagen')
  }

  function togglePublic(key: string) {
    setPublicFields(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key])
  }

  async function handleSave() {
    const trimmed = username.trim().toLowerCase()
    // Samma regler som vid registrering — en enda källa i src/lib/username.ts.
    // Reglerna fanns bara här förut, vilket är exakt varför signup kunde
    // släppa igenom en hel e-postadress.
    const usernameErr = validateUsername(trimmed)
    if (usernameErr) { setError(usernameErr); return }
    // Hemsida utan https:// blev en trasig länk på profilen (relativ adress).
    // Saknas protokoll läggs https:// till; andra protokoll än http(s) stoppas.
    let hemsida = website.trim()
    if (hemsida && !/^[a-z][a-z0-9+.-]*:/i.test(hemsida)) hemsida = 'https://' + hemsida
    if (hemsida && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(hemsida)) { setError('Hemsidan ser inte ut som en webbadress, t.ex. https://minbat.se'); return }
    if (provlage) { toast('Provläge: inget sparades'); onClose(); return }
    setSaving(true); setError(null)

    let nyBild: string | null = null
    if (avatarFile) {
      // Redan liten och utan platsdata (valjBild).
      try {
        nyBild = await laddaUppProfilbild(supabase, user.id, avatarFile)
      } catch {
        setError('Bilden gick inte att ladda upp. Kolla uppkopplingen och försök igen.'); setSaving(false); return
      }
    }
    if (trimmed !== user.username) {
      // Revision 2026-10-09: jämför utan skiftläge. /u/elin och /u/Elin leder till
      // samma profil (lib/anvandarnamn.ts), så Elin och elin får inte båda finnas.
      // \ % _ är specialtecken i ILIKE och escapas; * kan inte escapas i PostgREST
      // och stoppas redan av validateUsername.
      const monster = trimmed.replace(/[\\%_]/g, '\\$&')
      const { data: existing } = await supabase.from('users').select('id').ilike('username', monster).neq('id', user.id).limit(1)
      if (existing && existing.length > 0) { setError('Användarnamnet är redan taget.'); setSaving(false); return }
    }
    const { error: upErr } = await supabase.from('users').update({
      username: trimmed,
      // Bara när bilden byttes: ett ark som stått öppet skrev annars tillbaka den förra adressen.
      ...(nyBild ? { avatar: nyBild } : {}),
      bio: bio.trim() || null, nationality: nationality.trim() || null,
      experience_years: expYears ? parseInt(expYears) : null,
      vessel_type: vesselType || null, vessel_model: vesselModel.trim() || null,
      vessel_name: vesselName.trim() || null, home_port: homePort.trim() || null,
      sailing_region: sailingRegion.trim() || null,
      website: hemsida || null,
      public_fields: publicFields,
    })
      .eq('id', user.id)
    // Den sparade raden läses tillbaka via min_profil(): UPDATE ... RETURNING
    // kräver läsrätt på kolumnerna, och den har bara den egna funktionen (2026-11-20).
    const { data: updated } = upErr ? { data: null } : await supabase.rpc('min_profil').maybeSingle()
    if (upErr || !updated) { setError('Kunde inte spara. Försök igen.'); setSaving(false); return }
    if (nyBild) void stadaGamlaProfilbilder(supabase, user.id)
    toast('Profil sparad ✓')
    onSaved({ ...updated, email: user.email } as User)
  }

  return (
    <>
      <div onClick={forsokStang} style={{ position: 'fixed', inset: 0, background: 'rgba(0,20,35,0.45)', zIndex: 800, backdropFilter: 'blur(2px)' }} />
      <div role="dialog" aria-modal="true" aria-label="Redigera profil" style={{ position: 'fixed', bottom: vy?.botten ?? 0, left: 0, right: 0, zIndex: 900, background: 'var(--white)', borderRadius: '24px 24px 0 0', maxWidth: 520, margin: '0 auto', boxShadow: '0 -4px 40px rgba(0,45,60,0.18)', maxHeight: dialogMaxHeight, display: 'flex', flexDirection: 'column', overflow: 'hidden', transform: drag ? `translateY(${drag}px)` : undefined, transition: drag === null ? 'transform .25s ease' : 'none' }}>
        <div {...dragHandtag} style={{ padding: '12px 20px 0', flexShrink: 0, touchAction: 'none' }}>
          <div style={{ width: 36, height: 4, background: 'rgba(10,123,140,0.18)', borderRadius: 2, margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 17, fontWeight: 600, color: 'var(--txt)', margin: '0 0 4px' }}>Redigera profil</h2>
        </div>
        <div ref={skrollRef} onFocus={e => { const el = e.target; setTimeout(() => visaFalt(el), 60) }} style={{ overflowY: 'auto', flex: 1, padding: '0 20px', overscrollBehavior: 'contain' }}>
          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, margin: '12px 0' }}>
            <button onClick={() => fileRef.current?.click()} disabled={tarBort} aria-label="Byt profilbild" style={{ width: 72, height: 72, borderRadius: '50%', cursor: 'pointer', background: 'var(--grad-sea)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 600, color: '#fff', overflow: 'hidden', border: '2.5px dashed rgba(10,123,140,0.3)', position: 'relative', padding: 0, flexShrink: 0 }}>
              {avatarPreview
                // eslint-disable-next-line @next/next/no-img-element
                ? <img loading="lazy" decoding="async" src={avatarPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : null /* ingen initial här: kameraikonen ligger mitt i ringen och hamnade ovanpå bokstaven */}
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <Camera size={18} color="#fff" />
              </div>
            </button>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <button onClick={() => fileRef.current?.click()} disabled={tarBort} style={bildKnapp}>
                Byt profilbild
              </button>
              {/* Döljs när en ny bild är vald: då är det oklart vilken av dem som skulle tas bort. */}
              {harBild && !avatarFile && (
                <button onClick={() => setFragaBild(true)} disabled={tarBort || saving || laserBild} aria-label="Ta bort profilbilden" style={{ ...bildKnapp, border: '1.5px solid transparent', background: 'none', color: 'var(--red-text)', padding: '8px 10px' }}>
                  {tarBort ? 'Tar bort…' : 'Ta bort'}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={e => valjBild(e.target.files?.[0])} />
          </div>
          {bildFel && <div role="alert" style={{ padding: '10px 14px', background: 'rgba(220,38,38,0.07)', borderRadius: 12, fontSize: 13, color: 'var(--red-text)', marginBottom: 12 }}>{bildFel}</div>}

          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-username" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>ALIAS</label>
            {/* Ingen autoFocus (2026-12-15): tangentbordet sköt upp direkt när arket öppnades. */}
            <input id="pf-username" type="text" value={username} onChange={e => setUsername(e.target.value)} maxLength={32} style={inputStyle} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-bio" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>KORT OM MIG</label>
            <textarea id="pf-bio" value={bio} onChange={e => setBio(e.target.value)} maxLength={160} rows={3} placeholder="T.ex. Seglare sedan 1998…" aria-describedby="pf-bio-antal" style={{ ...inputStyle, resize: 'none', display: 'block' }} />
            <div id="pf-bio-antal" style={{ fontSize: 11, color: bio.length >= 150 ? 'var(--txt2)' : 'var(--txt3)', textAlign: 'right', marginTop: 4 }}>{bio.length}/160</div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-nationality" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>LAND</label>
            <select id="pf-nationality" value={nationality} onChange={e => setNationality(e.target.value)} style={{ ...inputStyle, appearance: 'none' }}>
              <option value="">Välj land…</option>
              {COUNTRIES.map(c => <option key={c.name} value={`${c.flag} ${c.name}`}>{c.flag} {c.name}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-exp-years" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>ÅR TILL HAVS</label>
            <input id="pf-exp-years" type="number" value={expYears} onChange={e => setExpYears(e.target.value)} min={0} max={80} placeholder="15" style={inputStyle} />
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: '16px 0 10px', display: 'flex', alignItems: 'center', gap: 5 }}><IconAnchor size={11} /> Min båt</div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-vessel-name" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>BÅTNAMN</label>
            <input id="pf-vessel-name" type="text" value={vesselName} onChange={e => setVesselName(e.target.value)} maxLength={60} style={inputStyle} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-vessel-type" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>BÅTTYP</label>
            <select id="pf-vessel-type" value={vesselType} onChange={e => setVesselType(e.target.value)} style={{ ...inputStyle, appearance: 'none' }}>
              <option value="">Välj typ…</option>
              {VESSEL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-vessel-model" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>MODELL</label>
            <input id="pf-vessel-model" type="text" value={vesselModel} onChange={e => setVesselModel(e.target.value)} maxLength={80} style={inputStyle} />
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: '16px 0 10px', display: 'flex', alignItems: 'center', gap: 5 }}><IconCompass size={11} /> Hemmafarvatten</div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-home-port" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>HEMMAHAMN</label>
            <input id="pf-home-port" type="text" value={homePort} onChange={e => setHomePort(e.target.value)} maxLength={80} style={inputStyle} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-region" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>REGION</label>
            <input id="pf-region" type="text" value={sailingRegion} onChange={e => setSailingRegion(e.target.value)} maxLength={80} style={inputStyle} />
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: '16px 0 10px', display: 'flex', alignItems: 'center', gap: 5 }}><Globe size={11} /> Hemsida</div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="pf-website" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--txt2)', marginBottom: 5 }}>URL</label>
            <input id="pf-website" type="url" value={website} onChange={e => setWebsite(e.target.value)} maxLength={200} placeholder="https://…" style={inputStyle} />
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: '16px 0 10px', display: 'flex', alignItems: 'center', gap: 5 }}><Lock size={11} /> Sekretess</div>
          <div style={{ background: 'rgba(10,123,140,0.04)', borderRadius: 16, padding: '4px 12px', marginBottom: 20 }}>
            {PRIVACY_FIELDS.map(({ key, label }) => (
              <button
                key={key}
                role="switch"
                aria-checked={publicFields.includes(key)}
                onClick={() => togglePublic(key)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 0', borderBottom: '1px solid rgba(10,123,140,0.07)', cursor: 'pointer', width: '100%', background: 'none', border: 'none', WebkitTapHighlightColor: 'transparent' }}
              >
                <span style={{ fontSize: 13, color: 'var(--txt)' }}>{label}</span>
                <div style={{ width: 40, height: 22, borderRadius: 11, background: publicFields.includes(key) ? 'var(--sea)' : 'rgba(10,123,140,0.15)', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
                  <div style={{ position: 'absolute', top: 3, left: publicFields.includes(key) ? 21 : 3, width: 16, height: 16, borderRadius: '50%', background: 'var(--white)', boxShadow: '0 1px 4px rgba(0,0,0,0.2)', transition: 'left .2s' }} />
                </div>
              </button>
            ))}
          </div>
          {error && <div style={{ padding: '10px 14px', background: 'rgba(220,38,38,0.07)', borderRadius: 12, fontSize: 13, color: 'var(--red)', marginBottom: 12 }}>{error}</div>}

          {/* Spara-knappar: sticky inuti scroll-containern så att de alltid syns
              oavsett Safari-toolbar, tangentbord eller skärmstorlek. */}
          <div ref={fotRef} style={{
            position: 'sticky', bottom: 0,
            background: 'var(--white)',
            borderTop: '1px solid rgba(10,123,140,0.08)',
            marginLeft: -20, marginRight: -20,
            padding: '12px 20px',
            // Med tangentbordet uppe ligger hemindikatorn under tangentbordet, så
            // ingen extra luft under knapparna.
            paddingBottom: vy?.tangentbord ? 12 : 'max(16px, env(safe-area-inset-bottom, 16px))',
            display: 'flex', gap: 10,
          }}>
            <button onClick={forsokStang} className="press-feedback" style={{ flex: 1, padding: '14px', borderRadius: 16, border: '1.5px solid rgba(10,123,140,0.15)', background: 'var(--white)', fontSize: 14, fontWeight: 700, color: 'var(--txt2)', cursor: 'pointer' }}>Avbryt</button>
            <button onClick={handleSave} disabled={saving || laserBild || tarBort} className="press-feedback" style={{ flex: 2, padding: '14px', borderRadius: 16, border: 'none', background: saving ? 'var(--txt3)' : 'var(--grad-sea)', fontSize: 14, fontWeight: 600, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: saving ? 'none' : '0 3px 12px rgba(30,92,130,0.35)' }}>
              {saving ? 'Sparar…' : 'Spara'}
            </button>
          </div>
        </div>
        {fragaSlang && <Fraga id="pf-slang-rubrik" rubrik="Släng ändringar?" text="Det du har ändrat sparas inte." nej="Fortsätt" ja="Släng" onNej={() => setFragaSlang(false)} onJa={onClose} />}
        {fragaBild && <Fraga id="pf-bild-rubrik" rubrik="Ta bort profilbilden?" text="Bilden raderas direkt och går inte att få tillbaka. I stället visas första bokstaven i ditt alias." nej="Avbryt" ja="Ta bort" jaFarg="var(--red-text)" onNej={() => setFragaBild(false)} onJa={taBortBild} />}
      </div>
    </>
  )
}

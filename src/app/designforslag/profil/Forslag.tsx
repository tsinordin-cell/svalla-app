'use client'
import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import AppTopBar from '@/components/AppTopBar'
import FollowListButton from '@/components/FollowListSheet'
import Icon, { type IconName } from '@/components/Icon'
import { IconSailboat } from '@/components/icons/SvallaIcons'
import { KartrutaSvg } from '@/components/Kartruta'
import RouteMapSVG from '@/components/RouteMapSVG'
import { Manader, Marken, Medalj, Rad, TurKort } from '@/app/profil/ProfilDelar'
import { PROFIL_STIL } from '@/app/profil/profilStil'
import { calcStreak, markenAttVisa } from '@/lib/achievements'
import { kartbildUrl, utsnittForRutt } from '@/lib/kartbild'
import { antalPlatser, platsnamn } from '@/lib/platsnamn'
import { arstid, narmasteMarke, turDatum, turFakta, upplastaSenastForst } from '@/lib/profilVisning'
import type { Trip } from '@/lib/supabase'
import { useMorktTema } from '@/lib/useMorktTema'
import { PROV_ID, TURER, type Konto } from './konton'
import { FORSLAG_STIL } from './forslagStil'

/** Tre utseenden för profilen (Tom 2026-12-30). Samma innehåll, tre huvudidéer: kartan, bilden och loggboken. */
type ForslagNamn = 'kort' | 'foto' | 'logg'

const rutt = (t?: Trip) => ((t?.route_points?.length ?? 0) >= 2 ? t!.route_points! : null)
const plats = (t: Trip) => platsnamn(t.location_name) || 'Tur utan plats'

const LANKAR: { href: string; ikon: IconName; namn: string }[] = [
  { href: '/sparade', ikon: 'heart', namn: 'Sparade platser' },
  { href: '/planera#mina-rutter', ikon: 'route', namn: 'Mina rutter' },
  { href: '/loppis/sparat', ikon: 'bookmark', namn: 'Sparade annonser' },
  { href: '/loppis/mina-annonser', ikon: 'clipboard', namn: 'Mina annonser' },
]

function data(konto: Konto) {
  const trips = TURER[konto]
  const streak = calcStreak(trips)
  const upplasta = upplastaSenastForst(trips, streak)
  const nytt = konto === 'nytt'
  return {
    trips, nytt, upplasta, nasta: narmasteMarke(trips, streak), allaMarken: markenAttVisa(upplasta.map(a => a.id)).length,
    mil: Math.round(trips.reduce((s, t) => s + (t.distance ?? 0), 0)), platser: antalPlatser(trips), folk: nytt ? 0 : 6,
    bio: nytt ? null : 'Seglar helst ut på fredag eftermiddag.', bat: nytt ? null : 'Provbåten', hamn: nytt ? null : 'Vaxholm',
    skargard: nytt ? 'Öarna du har besökt och sparat' : '3 besökta öar · 2 sparade',
  }
}
type D = ReturnType<typeof data>

export default function Forslag({ namn, konto }: { namn: ForslagNamn; konto: Konto }) {
  const d = data(konto)
  const Vy = { kort: Sjokortet, foto: Fotoboken, logg: Loggboken }[namn]
  return (
    <div className={`pv fs fs-${namn}`}>
      <style>{PROFIL_STIL + FORSLAG_STIL}</style>
      <Vy d={d} />
    </div>
  )
}

const Foljer = ({ d, mork = false }: { d: D; mork?: boolean }) => (
  <div className="pv-foljer">
    <FollowListButton rad userId={PROV_ID} mode="followers" count={d.folk} dark={mork} />
    <FollowListButton rad userId={PROV_ID} mode="following" count={d.folk} dark={mork} />
  </div>
)
const Redigera = () => <button type="button" className="pv-knapp"><Icon name="edit" size={15} /> Redigera</button>
const Visa = () => <Link className="pv-knapp" href="/u/provkonto">Visa profil</Link>
const Logga = ({ d }: { d: D }) => (
  <Link className="pv-huvudknapp" href="/logga"><Icon name="plus" size={18} /> {d.trips.length ? 'Logga en tur' : 'Logga din första tur'}</Link>
)
const Del = ({ rubrik, antal, children, klass = '' }: { rubrik: string; antal?: ReactNode; children: ReactNode; klass?: string }) => (
  <section className={`pv-del ${klass}`} aria-label={rubrik}>
    <div className="pv-rubrikrad"><h2 className="pv-rubrik">{rubrik}</h2>{antal !== undefined && <span className="pv-antal">{antal}</span>}</div>
    {children}
  </section>
)
const Tomt = ({ children }: { children: string }) => <p className="fs-tomt">{children}</p>
const Nasta = ({ d }: { d: D }) => d.nasta && (
  <div className="pv-nasta">
    <Medalj ikon={d.nasta.marke.icon} last />
    <div className="pv-nasta-text">
      <div className="pv-nasta-topp"><span>Närmast: {d.nasta.marke.label}</span><span>{d.nasta.text}</span></div>
      <div className="pv-stapel" aria-hidden><div style={{ width: `${Math.round(d.nasta.andel * 100)}%` }} /></div>
    </div>
  </div>
)
const Fler = ({ alla, vaxla, antal, vad }: { alla: boolean; vaxla: () => void; antal: number; vad: string }) => (
  <button type="button" className="pv-bred" aria-expanded={alla} onClick={vaxla}>{alla ? 'Visa färre' : `Visa alla ${antal} ${vad}`}</button>
)
const Statistik = () => (
  <>
    <Rad href="/insikter" ikon="barChart" namn="Insikter" under="Sträcka, tid och trender" />
    <Rad href="/wrapped/provkonto/2026" ikon="sparkles" namn="Ditt 2026 på sjön" />
    <Rad href="/topplista" ikon="trophy" namn="Topplista" />
  </>
)
const Mer = () => (
  <>
    <Rad href="/importera" ikon="navigation" namn="Importera turer" />
    <Rad href="/profil/installningar" ikon="settings" namn="Inställningar" />
  </>
)

/** Skärgården utan rutt, för den som inte har loggat någon med GPS än. */
const SKARGARD = [{ lat: 59.45, lng: 18.3 }, { lat: 59.25, lng: 18.85 }]
function Karta({ tur }: { tur?: Trip }) {
  const mork = useMorktTema()
  const p = rutt(tur)
  if (p) return <RouteMapSVG points={p} w={300} h={300} nederluft={0.3} />
  return (
    <>
    <svg viewBox="0 0 720 540" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <KartrutaSvg href={kartbildUrl(utsnittForRutt(SKARGARD, 720, 540), '720x540', mork ? 'mork' : 'ljus')} x={0} y={0} width={720} height={540} />
    </svg>
    <span className="route-map-attr" aria-hidden="true">© OpenMapTiles © OpenStreetMap</span>
    </>
  )
}

/* 1. Kartan är omslaget. Allt annat ligger på ett ark som dras upp över den. Turerna bläddras i sidled. */
function Sjokortet({ d }: { d: D }) {
  const [alla, setAlla] = useState(false)
  const medKarta = d.trips.find(t => rutt(t))
  return (
    <>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />
      <div className="fs-karta" data-topprad-mork-yta="32">
        <Karta tur={medKarta} />
        {medKarta && <Link className="fs-kartlapp" href={`/tur/${medKarta.id}`}><span><b>{plats(medKarta)}</b>{[turDatum(medKarta), ...turFakta(medKarta).slice(0, 1)].join(' · ')}</span><Icon name="chevronRight" size={16} /></Link>}
      </div>
      <div className="fs-ark">
        <div className="pv-inre">
          <div className="fs-vem">
            <div className="pv-avatar">P</div>
            <div><h1 className="pv-namn">provkonto</h1><Foljer d={d} /></div>
          </div>
          {d.bio && <p className="pv-bio">{d.bio}</p>}
          {d.bat && <p className="fs-bat"><span><IconSailboat size={15} /> {d.bat}</span><span><Icon name="anchor" size={15} linje /> {d.hamn}</span></p>}
          <div className="fs-tva"><Redigera /><Visa /></div>
          {d.trips.length > 0 && (
            <dl className="fs-matt">
              <div><dd>{d.trips.length}</dd><dt>turer</dt></div>
              {d.mil > 0 && <div><dd>{d.mil}</dd><dt>nautiska mil</dt></div>}
              <div><dd>{d.platser}</dd><dt>platser</dt></div>
            </dl>
          )}
        </div>
        <div className="pv-inre">
          <Del rubrik="Mina turer" antal={d.trips.length}>
            {d.nytt && <Tomt>Din första tur ritas på kartan här ovanför.</Tomt>}
            {!d.nytt && !alla && <div className="fs-rad">{d.trips.filter(t => t !== medKarta).slice(0, 8).map(t => <TurKort key={t.id} tur={t} />)}</div>}
            {alla && <div className="pv-turer">{d.trips.map(t => <TurKort key={t.id} tur={t} />)}</div>}
            {d.trips.length > 3 && <Fler alla={alla} vaxla={() => setAlla(!alla)} antal={d.trips.length} vad="turer" />}
            <div className="fs-luft"><Logga d={d} /></div>
          </Del>
          <Del rubrik="Min skärgård"><div className="pv-kort"><Rad href="/min-skargard" ikon="map" namn="Öarna på kartan" under={d.skargard} /></div></Del>
          <Del rubrik="Märken" antal={`${d.upplasta.length} av ${d.allaMarken}`}><div className="pv-kort pv-kort--luft">{d.upplasta.length > 0 && <Marken marken={d.upplasta.slice(0, 3)} />}<Nasta d={d} /></div></Del>
          <Del rubrik="Sparat"><div className="fs-rutor">{LANKAR.map(l => <Link key={l.href} href={l.href}><Icon name={l.ikon} size={22} linje />{l.namn}</Link>)}</div></Del>
          {!d.nytt && <Del rubrik="Statistik"><div className="pv-kort"><Manader trips={d.trips} /><Statistik /></div></Del>}
          <div className="pv-del pv-kort"><Mer /></div>
        </div>
      </div>
    </>
  )
}

/* 2. Den senaste bilden fyller skärmen. Turerna ligger kant i kant, utan kort och ramar. */
function Fotoboken({ d }: { d: D }) {
  const [alla, setAlla] = useState(false)
  const omslag = d.trips.find(t => t.image)
  const visas = alla ? d.trips : d.trips.slice(0, 6)
  return (
    <>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />
      <header className="fs-omslag" data-topprad-mork-yta="32">
        {omslag?.image && <Image src={omslag.image} alt="" fill priority sizes="100vw" style={{ objectFit: 'cover' }} />}
        <div className="fs-omslag-text">
          <h1>provkonto</h1>
          {d.bio && <p>{d.bio}</p>}
          {d.bat && <p className="fs-liten">{d.bat} · {d.hamn}</p>}
          <Foljer d={d} mork />
          {!d.nytt && <p className="fs-mening"><b>{d.trips.length}</b> {d.trips.length === 1 ? 'tur' : 'turer'}{d.mil > 0 && <><b>{d.mil}</b> nautiska mil</>}<b>{d.platser}</b> {d.platser === 1 ? 'plats' : 'platser'}</p>}
          <div className="fs-tva"><Redigera /><Visa /></div>
        </div>
      </header>
      {d.nytt
        ? <div className="pv-inre"><Tomt>Lägg till en bild på din första tur, så blir den omslaget här ovanför.</Tomt></div>
        : <div className="fs-mosaik">{visas.map((t, i) => <TurKort key={t.id} tur={t} stor={i % 3 === 0} />)}</div>}
      <div className="pv-inre">
        {d.trips.length > 6 && <Fler alla={alla} vaxla={() => setAlla(!alla)} antal={d.trips.length} vad="turer" />}
        <div className="fs-luft"><Logga d={d} /></div>
        <Del rubrik="Märken" antal={`${d.upplasta.length} av ${d.allaMarken}`}>
          {d.upplasta.length > 0 && <div className="fs-band"><Marken marken={d.upplasta} /></div>}
          <Nasta d={d} />
        </Del>
        <Del rubrik="Året"><Rad href="/min-skargard" ikon="map" namn="Min skärgård" under={d.skargard} />{!d.nytt && <Statistik />}</Del>
        <Del rubrik="Sparat">{LANKAR.map(l => <Rad key={l.href} {...l} />)}</Del>
        <Del rubrik="Mer"><Mer /></Del>
      </div>
    </>
  )
}

/* 3. Ingen topbild. Turerna är rader under sin månad, som i en loggbok, och går fort att söka igenom. */
function Loggboken({ d }: { d: D }) {
  const [alla, setAlla] = useState(false)
  const grupper = new Map<string, Trip[]>()
  for (const t of alla ? d.trips : d.trips.slice(0, 8)) {
    const m = new Date(t.started_at ?? t.created_at).toLocaleDateString('sv-SE', { month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' })
    grupper.set(m, [...(grupper.get(m) ?? []), t])
  }
  return (
    <>
      <AppTopBar variant="profil" doljPaDesktop titel="Profil" />
      <div className="pv-inre">
        <div className="fs-vem fs-vem--logg">
          <div className="pv-avatar">P</div>
          <div><h1 className="pv-namn">provkonto</h1><p>{d.bat ? `${d.bat} · ${d.hamn}` : 'Ny på Svalla'}</p></div>
          <button type="button" className="pv-knapp" aria-label="Redigera profilen"><Icon name="edit" size={18} /></button>
        </div>
        {d.bio && <p className="pv-bio">{d.bio}</p>}
        <div className="fs-foljrad"><Foljer d={d} /><Link className="pv-textlank" href="/u/provkonto">Visa profil</Link></div>
        {!d.nytt && (
          <div className="fs-tavla">
            <p><b>{d.mil || d.trips.length}</b><span>{d.mil ? 'nautiska mil' : d.trips.length === 1 ? 'tur' : 'turer'}</span></p>
            <p className="fs-tavla-under">{d.mil > 0 && `${d.trips.length} turer · `}{d.platser} {d.platser === 1 ? 'plats' : 'platser'}</p>
            <Manader trips={d.trips} />
          </div>
        )}
        <div className="fs-luft"><Logga d={d} /></div>
        <Del rubrik="Loggbok" antal={d.trips.length}>
          {d.nytt && <Tomt>Här samlas dina turer, månad för månad.</Tomt>}
          {[...grupper].map(([manad, turer]) => (
            <div className="fs-manad" key={manad}>
              <h3>{manad}</h3>
              {turer.map(t => (
                <Link key={t.id} href={`/tur/${t.id}`} className="fs-post">
                  <span className="fs-dag">{new Date(t.started_at ?? t.created_at).toLocaleDateString('sv-SE', { day: 'numeric', timeZone: 'Europe/Stockholm' })}</span>
                  <span className="fs-post-text"><b>{plats(t)}</b><span>{turFakta(t).join(' · ') || 'Utan sträcka'}</span></span>
                  <span className="fs-mini" data-arstid={arstid(t)}>
                    {t.image ? <Image src={t.image} alt="" fill sizes="72px" style={{ objectFit: 'cover' }} /> : rutt(t) ? <RouteMapSVG points={rutt(t)!} w={300} h={300} /> : <IconSailboat size={24} />}
                  </span>
                </Link>
              ))}
            </div>
          ))}
          {/* Kartkällan krävs av licensen. På så små kartor står den en gång, under listan. */}
          {d.trips.some(t => !t.image && rutt(t)) && <p className="fs-kalla">Kartor: © OpenMapTiles © OpenStreetMap</p>}
          {d.trips.length > 8 && <Fler alla={alla} vaxla={() => setAlla(!alla)} antal={d.trips.length} vad="turer" />}
        </Del>
        <Del rubrik="Märken" antal={`${d.upplasta.length} av ${d.allaMarken}`}>
          {d.upplasta.length > 0 && <div className="fs-stapel">{d.upplasta.slice(0, 6).map(a => <Medalj key={a.id} ikon={a.icon} />)}{d.upplasta.length > 6 && <span>+{d.upplasta.length - 6}</span>}</div>}
          <Nasta d={d} />
        </Del>
        <Del rubrik="Genvägar"><Rad href="/min-skargard" ikon="map" namn="Min skärgård" under={d.skargard} />{!d.nytt && <Statistik />}{LANKAR.map(l => <Rad key={l.href} {...l} />)}<Mer /></Del>
      </div>
    </>
  )
}

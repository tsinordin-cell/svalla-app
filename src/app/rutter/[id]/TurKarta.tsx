'use client'
/**
 * Turens karta med val av båt (2026-12-30).
 *
 * Går turens vanliga väg under en fast bro som är för låg för någon båt
 * väljer besökaren båt här, och kartan ritar vägen för den
 * båten: runt bron för en segelbåt, under den för en motorbåt, med brons
 * höjd utskriven. Vägarna är räknade på servern (src/lib/turLinje.ts). Valet
 * görs i webbläsaren, så sidan är densamma för alla och går att cacha (p27).
 * Båttypen är den som senast valdes på en tur (src/lib/egenBattyp.ts), och
 * båtens höjd är den som är sparad i ruttplaneraren (src/lib/egenHojd.ts).
 *
 * En tur utan någon sådan bro har inget val: kartan ritas som förut. Går
 * vägen under en bro som öppnas eller genom ett trångt sund står det på en
 * rad under kartan, också där (nytt 2026-12-30).
 */
import { useState, type CSSProperties } from 'react'
import RouteMap from '@/components/RouteMapClient'
import Icon from '@/components/Icon'
import type { TourWaypoint } from '@/lib/supabase'
import type { BoatProfile } from '@/lib/routeTime'
import { FORVALD_HOJD_M, HOJDMARGINAL_M, HOJDSTEG } from '@/lib/batHojd'
import { useEgenHojd } from '@/lib/egenHojd'
import { useEgenBattyp } from '@/lib/egenBattyp'
import { passageRubrik, passageUppmaning } from '@/lib/passageText'
import { turForBat, valdBat, type TurBat, type TurLinjer } from '@/lib/turBat'

const komma = (n: number): string => String(n).replace('.', ',')
const SIFFROR: CSSProperties = { fontVariantNumeric: 'lining-nums tabular-nums' }
const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }

const SKUGGA = '0 1px 3px color-mix(in srgb, var(--txt) 14%, transparent)'

// !important: knapparnas egen stil börjar med all:unset, som annars tar bort
// bakgrunden och fokusramen (MÄTT 2026-12-30: outline-style none vid Tab).
// Det valda valet: vitt på ljus botten, havsblå ton och ljus text i mörkt
// läge (havsblå text på havsblå ton MÄTTES till 4,8:1).
const CSS = `
.turbat-vald{background:var(--white) !important}
[data-theme="dark"] .turbat-vald{background:color-mix(in srgb,var(--sea) 22%,transparent) !important;color:var(--txt) !important}
.turbat-knapp:focus-visible{outline:2px solid var(--sea) !important;outline-offset:2px !important}
`

export default function TurKarta({ stopp, linjer, batar }: { stopp: TourWaypoint[]; linjer: TurLinjer | null; batar: TurBat[] }) {
  const [sparad, sattBattyp] = useEgenBattyp()
  const [hojd, sattHojd] = useEgenHojd()
  const [andrar, setAndrar] = useState(false)
  // Sant när besökaren själv har bytt båt eller höjd: först då flyttar sig kartan till stället där vägarna skiljer sig.
  const [bytt, setBytt] = useState(false)

  if (!linjer) return <RouteMap stopp={stopp} linje={null} height="280px" />

  // Utan steg går ingen båt annorlunda: då finns inget att välja och inget
  // att säga om höjden. Med steg gäller båten valdBat ger (turBat.ts).
  const harSteg = linjer.steg.length > 0
  const { profil, batHojdM: batHojd } = valdBat(batar, sparad, hojd)
  const visas = turForBat(linjer, batHojd)
  const batnamn = BATT_NAMN[profil]
  // Hela kilometer, så som i ruttplaneraren: beskedet säger hur många km längre vägen runt en bro är.
  const km = Math.round(visas.km)
  const farlig = visas.besked?.ton === 'danger'

  return (
    <div>
      <style>{CSS}</style>
      {harSteg && batar.length > 1 && (
        <div role="group" aria-label="Båttyp" style={{ display: 'flex', padding: 4, borderRadius: 14, gap: 8, marginBottom: 10, background: 'color-mix(in srgb, var(--sea) 9%, transparent)' }}>
          {batar.map(b => {
            const ar = b.profil === profil
            return (
              <button key={b.profil} type="button" className={ar ? 'turbat-knapp turbat-vald' : 'turbat-knapp'} aria-pressed={ar} onClick={() => { setBytt(true); sattBattyp(b.profil); setAndrar(false) }} style={{
                all: 'unset', boxSizing: 'border-box', cursor: 'pointer', flex: 1, textAlign: 'center', minHeight: 44,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '6px 8px', borderRadius: 8, fontSize: 14, fontWeight: 650,
                color: ar ? 'var(--sea)' : 'var(--txt2)',
                boxShadow: ar ? SKUGGA : 'none',
              }}>{b.namn}</button>
            )
          })}
        </div>
      )}

      <RouteMap stopp={stopp} linje={visas.path} height="280px" visaByte={bytt} />

      {harSteg && (
        <div role={farlig ? 'alert' : undefined} style={{
          marginTop: 12, borderRadius: 20, padding: '12px 14px', fontSize: 14, lineHeight: 1.45,
          background: `color-mix(in srgb, var(${farlig ? '--red' : '--sea'}) 8%, transparent)`,
          border: `1px solid color-mix(in srgb, var(${farlig ? '--red' : '--sea'}) 26%, transparent)`,
          color: 'var(--txt)',
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ ...SIFFROR, fontSize: 16, color: farlig ? 'var(--red-text)' : 'var(--sea)' }}>{km} km</strong>
            {/* Båttypen står bara när turen har den: en tur vars färdsätt vi inte har någon höjd för räknas som för en segelbåt, och då säger beskedet höjden. */}
            <span style={{ ...SIFFROR, fontSize: 14, color: 'var(--txt2)' }}>{Math.round(visas.km / 1.852)} nautiska mil{batar.length > 0 ? ` med ${batnamn}` : ''}</span>
          </div>
          <div style={{ marginTop: 4 }}>
            {visas.besked
              ? <><strong style={{ color: farlig ? 'var(--red-text)' : 'var(--txt)' }}>{visas.besked.rubrik}.</strong> {visas.besked.text}</>
              : <>Räknat för en båt som är {komma(batHojd)} m hög, med {komma(HOJDMARGINAL_M)} m till godo under fasta broar.</>}
          </div>
          {/* Egen rad, 44 px hög: knappen ska gå att träffa med tummen. */}
          <button type="button" className="turbat-knapp" onClick={() => setAndrar(o => !o)} aria-expanded={andrar} style={{
            all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44, marginBottom: -10, borderRadius: 8,
            fontWeight: 650, color: 'var(--sea)', textDecoration: 'underline',
          }}>
            {andrar ? 'Klar' : 'Ändra höjd'}
          </button>
          {andrar && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid color-mix(in srgb, var(--txt) 14%, transparent)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1, minWidth: 0, fontWeight: 650 }}>Båtens höjd över vattnet</span>
                <Stegknapp tecken="−" namn="Lägre båt" av={batHojd <= HOJDSTEG[profil].min} tryck={() => { setBytt(true); sattHojd(profil, batHojd - HOJDSTEG[profil].steg) }} />
                <span aria-live="polite" style={{ ...SIFFROR, minWidth: 64, textAlign: 'center', fontSize: 18, fontWeight: 700 }}>
                  {komma(batHojd)} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt2)' }}>m</span>
                </span>
                <Stegknapp tecken="+" namn="Högre båt" av={batHojd >= HOJDSTEG[profil].max} tryck={() => { setBytt(true); sattHojd(profil, batHojd + HOJDSTEG[profil].steg) }} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 6 }}>
                {batHojd === FORVALD_HOJD_M[profil]
                  ? `Höjden är ett förval för ${batnamn}. Ställ in din egen båts, från vattenytan till högsta punkten.`
                  : 'Mät från vattenytan till båtens högsta punkt. Höjden sparas på den här enheten och gäller också i ruttplaneraren.'}
              </div>
            </div>
          )}
        </div>
      )}

      {visas.passager.length > 0 && (
        <div style={{ marginTop: 10, borderRadius: 20, padding: '12px 14px', fontSize: 14, lineHeight: 1.45, background: 'var(--varning-bg)', border: '1px solid color-mix(in srgb, var(--varning) 30%, transparent)', color: 'var(--txt2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--txt)' }}>
            <span style={{ color: 'var(--varning)', display: 'inline-flex' }}><Icon name="warning" size={18} stroke={2.2} /></span>
            {passageRubrik(visas.passager)}
          </div>
          {visas.passager.map(p => {
            const bitar: string[] = []
            if (p.maxDjupM != null) bitar.push(`${p.skyltad ? 'skyltat ' : ''}max ${komma(p.maxDjupM)} m djupgående`)
            // Vid öppningsbar bro gäller höjden bara när bron är stängd.
            if (p.segelfriHojdM != null) bitar.push(`segelfri höjd ${komma(p.segelfriHojdM)} m${p.oppningsbarBro ? ' vid stängd bro' : ''}`)
            return (
              <div key={p.namn} style={{ marginTop: 6 }}>
                <strong style={{ color: 'var(--txt)' }}>{p.namn}</strong>
                {bitar.length > 0 && <>: {bitar.join(', ')}.</>}
                {p.oppningsbarBro && <> {p.oppningsbarBro.namn} öppnas {p.oppningsbarBro.oppettider} ({p.oppningsbarBro.kontakt}).</>}
                {p.broMedOkandHojd && <>: vi känner inte {p.namn.includes(p.broMedOkandHojd) ? 'brons' : `${p.broMedOkandHojd}s`} segelfria höjd. Läs av den i sjökortet innan du går under med mast.</>}
                {p.anmarkning && <> {p.anmarkning}</>}
                {visas.forLaga.includes(p) && <strong style={{ color: 'var(--red-text)' }}> För låg för din båt ({komma(batHojd)} m).</strong>}
              </div>
            )
          })}
          <div style={{ marginTop: 8, fontSize: 12 }}>{passageUppmaning(visas.passager)}</div>
        </div>
      )}
    </div>
  )
}

function Stegknapp({ tecken, namn, av, tryck }: { tecken: string; namn: string; av: boolean; tryck: () => void }) {
  return (
    <button type="button" className="turbat-knapp" aria-label={namn} disabled={av} onClick={tryck} style={{
      all: 'unset', boxSizing: 'border-box', cursor: av ? 'default' : 'pointer', width: 44, height: 44, borderRadius: 14,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      background: 'var(--white)', color: 'var(--sea)', fontSize: 24, fontWeight: 600,
      boxShadow: SKUGGA, opacity: av ? 0.35 : 1,
    }}>{tecken}</button>
  )
}

'use client'
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useTheme, type Theme, type Lang } from '@/components/ThemeProvider'
import LogoutConfirm from '@/components/LogoutConfirm'
import { INST_CSS, Havsbalk, Ikon, MiniSkarm, RadInnehall } from './InstallningarDelar'
import MejlVaxel from './MejlVaxel'
import { FlaggaSverige, FlaggaStorbritannien } from './Flaggor'

/**
 * Inställningar, riktning B "Förhandsbild" (2026-12-14). Tom: "Denna sida behöver
 * snyggas till, ger ingen premium känsla", valde B av tre: "Kör på B".
 * Före: tre kort med pillerknappar (tema, språk, konto) och två understrukna
 * länkar. Nu: havsbalk med profilen, utseende som små bilder av appen, språk som
 * två rutor, och Logga ut plus Konto och data i ett kort.
 *
 * Radera mitt konto ligger ett steg ner under Konto och data (Tom 2026-12-14:
 * "Vill inte ha Radera mitt konto så tillgängligt"). Apples regel 5.1.1(v)
 * kräver att kontot går att radera inifrån appen, så raden finns kvar där.
 *
 * Auto ger i dag ljust läge hela dygnet (ThemeProvider, beslut 2026-11-19), så
 * bilden för Auto visar ljust och inte ett delat ljust/mörkt läge.
 */
export default function InstallningarInnehall({ namn, epost, avatar, forummejl = null, sparaMejl }: {
  namn: string; epost: string | null; avatar: string | null
  /** Mejl om nya svar i forumet: på eller av. null döljer raden. */
  forummejl?: boolean | null
  /** Bara för förhandsvisningen, som inte sparar något. */
  sparaMejl?: (pa: boolean) => Promise<void>
}) {
  const { theme, setTheme, lang, setLang } = useTheme()
  const router = useRouter()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  async function performSignOut() {
    setSigningOut(true)
    await createClient().auth.signOut()
    router.push('/logga-in')
  }

  const teman: { val: Theme; label: string; bild: 'ljus' | 'mork' }[] = [
    { val: 'auto', label: 'Auto', bild: 'ljus' },
    { val: 'light', label: 'Ljust', bild: 'ljus' },
    { val: 'dark', label: 'Mörkt', bild: 'mork' },
  ]
  const sprak: { val: Lang; label: string; flagga: ReactNode }[] = [
    { val: 'sv', label: 'Svenska', flagga: <FlaggaSverige /> },
    { val: 'en', label: 'English', flagga: <FlaggaStorbritannien /> },
  ]
  const initial = (namn.trim()[0] ?? '?').toUpperCase()

  return (
    <div className="inst-sida">
      <style dangerouslySetInnerHTML={{ __html: INST_CSS }} />
      <LogoutConfirm
        open={signOutOpen}
        busy={signingOut}
        onCancel={() => { if (!signingOut) setSignOutOpen(false) }}
        onConfirm={performSignOut}
      />

      <Havsbalk tillbaka="/profil" tillbakaEtikett="Tillbaka till profilen" titel="Inställningar">
        <div className="inst-profil">
          <span className="inst-avatar">
            {avatar
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={avatar} alt="" />
              : initial}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="inst-namn">{namn}</div>
            {epost && <div className="inst-epost">{epost}</div>}
          </div>
          <Link href="/profil" className="inst-profilknapp">Profil</Link>
        </div>
      </Havsbalk>

      <div className="inst-ark">
        <div className="inst-ark-inre">
          <h2 className="inst-rubrik" id="inst-utseende">Utseende</h2>
          <div className="inst-rutor3" role="group" aria-labelledby="inst-utseende">
            {teman.map(t => {
              const vald = theme === t.val
              return (
                <button key={t.val} type="button" className="inst-ruta inst-tema" aria-pressed={vald} onClick={() => setTheme(t.val)}>
                  <span className="inst-mini"><MiniSkarm typ={t.bild} /></span>
                  <span className="inst-etikett">
                    <span className="inst-radio">{vald && <Ikon namn="bock" size={12} w={3} color="var(--i-bock)" />}</span>
                    {t.label}
                  </span>
                </button>
              )
            })}
          </div>

          <h2 className="inst-rubrik" id="inst-sprak">Språk</h2>
          <div className="inst-rutor2" role="group" aria-labelledby="inst-sprak">
            {sprak.map(s => {
              const vald = lang === s.val
              return (
                <button key={s.val} type="button" className="inst-ruta inst-sprak" aria-pressed={vald} onClick={() => setLang(s.val)}>
                  <span className="inst-flagga" aria-hidden="true">{s.flagga}</span>
                  <span className="inst-sprak-namn">{s.label}</span>
                  {vald && <span style={{ color: 'var(--i-sea)' }}><Ikon namn="bock" size={18} w={2.6} /></span>}
                </button>
              )
            })}
          </div>

          {forummejl !== null && <MejlVaxel start={forummejl} spara={sparaMejl} />}

          <div className="inst-kort">
            <button type="button" className="inst-rad" onClick={() => setSignOutOpen(true)}>
              <RadInnehall ikon="ut" titel="Logga ut" />
            </button>
            <Link href="/profil/installningar/konto" className="inst-rad">
              <RadInnehall ikon="data" titel="Konto och data" ton="dampad" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

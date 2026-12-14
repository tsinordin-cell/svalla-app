import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { INST_CSS, Havsbalk, RadInnehall } from '../InstallningarDelar'

export const metadata: Metadata = {
  title: 'Konto och data',
  robots: { index: false, follow: false },
}

/**
 * Konto och data, ett steg ner från Inställningar (2026-12-14). Tom ville inte ha
 * Radera mitt konto så tillgängligt, och Apples regel 5.1.1(v) kräver att kontot
 * går att radera inifrån appen. Själva raderingen är oförändrad på
 * /profil/installningar/radera: den visar vad som raderas och kräver RADERA och
 * en kryssruta (och lösenord eller ny inloggning om inloggningen är gammal).
 */
export default async function KontoOchDataPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/logga-in?returnTo=/profil/installningar/konto')

  return (
    <div className="inst-sida">
      <style dangerouslySetInnerHTML={{ __html: INST_CSS }} />
      <Havsbalk tillbaka="/profil/installningar" tillbakaEtikett="Tillbaka till inställningar" titel="Konto och data" />
      <div className="inst-ark">
        <div className="inst-ark-inre">
          <div className="inst-kort">
            {/* Dataexport (granskningskort cf891314, 2026-11-29), GDPR art. 15 och 20. */}
            <a href="/api/account/export" download className="inst-rad">
              <RadInnehall ikon="ladda" titel="Ladda ner mina uppgifter" under="Allt Svalla har om dig, som en fil" />
            </a>
          </div>
          <div className="inst-kort">
            <Link href="/profil/installningar/radera" className="inst-rad">
              <RadInnehall ikon="soptunna" titel="Radera mitt konto" ton="fara" />
            </Link>
          </div>
          <p className="inst-not">Nästa steg visar vad som raderas, och du skriver RADERA för att bekräfta.</p>
        </div>
      </div>
    </div>
  )
}

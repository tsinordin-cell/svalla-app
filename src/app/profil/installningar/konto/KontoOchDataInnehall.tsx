import Link from 'next/link'
import { INST_CSS, Havsbalk, RadInnehall } from '../InstallningarDelar'

/** Innehållet på Konto och data. Egen fil så förhandsvisningen kan visa den utan inloggning. */
export default function KontoOchDataInnehall() {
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
          <p className="inst-not">Nästa steg visar vad som tas bort och vad som kan ligga kvar. Du skriver RADERA för att bekräfta.</p>
        </div>
      </div>
    </div>
  )
}

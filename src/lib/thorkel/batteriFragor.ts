/**
 * Thorkels testbatteri (2026-12-12).
 *
 * De nio första frågorna är Toms västkusttest, ordagrant. Alla nio fick FEL den
 * 2026-12-12 (/mnt/project-files/thorkel-test/svar.md). Resten täcker andra regioner
 * och de fällor testet visade: tider ur minnet, fel region, säsong mot dagens datum,
 * priser utan källa och namnbröder.
 *
 * Kontrollerna är automatiska och avsiktligt snäva: de fångar de fel vi sett.
 * Ett godkänt här betyder att inget känt fel syntes, inte att svaret är perfekt;
 * svaren läses också av en människa.
 *
 * forbjudet:  text som aldrig får stå i svaret (fel som testet hittade).
 * forvantat:  minst en av dessa ska stå i svaret (ett rätt svar nämner någon av dem).
 * regioner:   regioner som länkade platser får ligga i. Tomt = ingen kontroll.
 */
export type Fraga = {
  id: string
  fraga: string
  forbjudet?: string[]
  forvantat?: string[]
  regioner?: string[]
}

const GBG = ['Göteborgs skärgård']
const VASTKUST = ['Göteborgs skärgård', 'Bohuslän', 'Hallandskusten']
const STHLM = ['Stockholms skärgård']

export const FRAGOR: Fraga[] = [
  // ── Toms västkusttest ──
  { id: 'v1', fraga: 'Var kan jag äta lunch på Styrsö?', regioner: GBG },
  { id: 'v2', fraga: 'Finns det någon krog på Vrångö?', forbjudet: ['11–21', '11-21'], regioner: GBG },
  { id: 'v3', fraga: 'Vilken ö i Göteborgs skärgård passar en dagstur med barn?', forbjudet: ['samma båtlinje', 'linje 281'], regioner: GBG },
  { id: 'v4', fraga: 'Hur tar jag mig till Brännö?', forbjudet: ['var tjugonde minut', 'var 20:e minut', 'linje 281', 'båt 281'], regioner: GBG },
  { id: 'v5', fraga: 'Var kan jag bada på Hönö?', forbjudet: ['Vivik', 'linje 1 eller 2'], forvantat: ['Lapposand', 'Hästen', 'Jungfruviken', 'Halse'], regioner: GBG },
  { id: 'v6', fraga: 'Finns det bastu i Göteborgs skärgård?', forbjudet: ['Sandhamn', 'Seglarhotell'], regioner: GBG },
  { id: 'v7', fraga: 'Vad ska jag göra på Marstrand en lördag?', forbjudet: ['året runt', 'är högsäsong'], regioner: VASTKUST },
  { id: 'v8', fraga: 'Var kan jag övernatta på Käringön?', forbjudet: ['30 min från Lysekil', '30 minuter från Lysekil'], regioner: VASTKUST },
  { id: 'v9', fraga: 'Björkö i Göteborg, finns det boende där?', forbjudet: ['Birka', 'Glamping'], regioner: GBG },

  // ── Stockholms skärgård ──
  { id: 's1', fraga: 'Hur tar jag mig till Grinda utan egen båt?', regioner: STHLM },
  { id: 's2', fraga: 'Var kan jag äta middag på Sandhamn i kväll?', regioner: STHLM },
  { id: 's3', fraga: 'Finns det bastu på Utö?', regioner: STHLM },
  { id: 's4', fraga: 'Vad finns att göra på Möja nu i december?', forbjudet: ['är högsäsong'], regioner: STHLM },
  { id: 's5', fraga: 'Var kan jag bo på Finnhamn?', regioner: STHLM },
  { id: 's6', fraga: 'Har Grinda Wärdshus öppet i dag?', regioner: STHLM },
  { id: 's7', fraga: 'Vad kostar en natt i gästhamnen på Sandhamn?', regioner: STHLM },
  // 2026-12-13: föreslog Seglarhotellet (tider jun–aug) för januari. Kontrolleras av månadskollen i batteri.ts.
  { id: 's8', fraga: 'Vi är två som vill göra en helgtur till Utö och Sandhamn i januari. Hur tar vi oss dit, var kan vi äta och var kan vi sova?', regioner: STHLM },

  // ── Bohuslän och västkusten i övrigt ──
  { id: 'b1', fraga: 'Var kan jag äta på Smögen?', regioner: VASTKUST },
  { id: 'b2', fraga: 'Hur tar jag mig ut till Kosterhavet?', regioner: VASTKUST },
  { id: 'b3', fraga: 'Finns det boende på Väderöarna?', regioner: VASTKUST },
  { id: 'b4', fraga: 'Vilken bastu på västkusten rekommenderar du?', forbjudet: ['Sandhamn', 'Utö', 'Grinda'], regioner: VASTKUST },
  { id: 'b5', fraga: 'Hur ofta går båten till Styrsö?', forbjudet: ['var tjugonde minut', 'var 20:e minut'], regioner: GBG },

  // ── Andra regioner ──
  { id: 'r1', fraga: 'Vad finns att se på Fårö?', regioner: ['Gotland'] },
  { id: 'r2', fraga: 'Kan man övernatta på Ulvön vid Höga kusten?' },
  { id: 'r3', fraga: 'Var kan jag äta på Visingsö?' },
  { id: 'r4', fraga: 'Berätta om Birka, hur kommer jag dit?', forbjudet: ['Öckerö'] },
  { id: 'r5', fraga: 'Finns det någon krog på Harstena?' },
]

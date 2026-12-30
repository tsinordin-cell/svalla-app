/**
 * Orden i planerarens rad om trånga passager och broar.
 *
 * Egen modul utan data, så att ruttsidan kan använda den i webbläsaren utan
 * att dra med sig passagerna och kartans broar (src/lib/farbaraPassager.ts
 * läser båda filerna och hör hemma på servern).
 *
 * VARFÖR (2026-12-29): raden hette alltid "trånga passager". Sedan broarna
 * rutten går under räknas med (src/lib/broar.ts) hade en rutt under
 * Västerbron och Lidingöbron fått rubriken "2 trånga passager". Västerbron
 * är ingen trång passage. Rubriken säger nu vad som finns på vägen.
 */

/** En rad så som servern skickar den (PassageForKlient i farbaraPassager.ts). */
export type PassageRad = {
  namn: string
  maxDjupM: number | null
  segelfriHojdM: number | null
  skyltad?: boolean
  oppningsbarBro?: { namn: string; oppettider: string; kontakt: string } | null
  broMedOkandHojd?: string | null
  /** En bro ur broregistret eller kartan, inte en trång passage. Saknas i äldre svar. */
  bro?: boolean
  /** En mening till på raden: två öppningar med olika höjd, en luftledning intill. Saknas i äldre svar. */
  anmarkning?: string | null
}

const komma = (n: number): string => String(n).replace('.', ',')

/** "2 trånga passager", "3 broar på vägen" eller "1 trång passage och 2 broar". */
export function passageRubrik(rader: PassageRad[]): string {
  const broar = rader.filter(r => r.bro).length, passager = rader.length - broar
  const p = passager === 1 ? '1 trång passage' : `${passager} trånga passager`
  const b = broar === 1 ? '1 bro' : `${broar} broar`
  if (broar === 0) return p
  if (passager === 0) return `${b} på vägen`
  return `${p} och ${b}`
}

/**
 * De snävaste gränserna på en rad. En bro utan känd höjd ska synas utan att
 * man trycker: för en segelbåt är det den viktigaste raden.
 */
export function passageSammanfattning(rader: PassageRad[]): string {
  const djup = rader.map(r => r.maxDjupM).filter((x): x is number => x != null)
  // En bro som öppnas stoppar inte en mast, en fast bro gör det. Förut stod
  // det lägsta talet av alla: en rutt under Västerbron (24,4 m) och den
  // öppningsbara Nockebybron (12 m stängd) fick "lägst 12 m segelfri höjd".
  const fasta = rader.filter(r => r.segelfriHojdM != null && !r.oppningsbarBro).map(r => r.segelfriHojdM!)
  const oppnas = rader.filter(r => r.segelfriHojdM != null && r.oppningsbarBro).map(r => r.segelfriHojdM!)
  const okanda = rader.filter(r => r.broMedOkandHojd).length
  return [
    djup.length ? `max ${komma(Math.min(...djup))} m djupgående` : null,
    fasta.length ? `${fasta.length > 1 ? 'lägst ' : ''}${komma(Math.min(...fasta))} m segelfri höjd` : null,
    oppnas.length === 1 ? `1 öppningsbar bro (${komma(oppnas[0]!)} m stängd)` : null,
    oppnas.length > 1 ? `${oppnas.length} öppningsbara broar (lägst ${komma(Math.min(...oppnas))} m stängda)` : null,
    okanda === 0 ? null
      : okanda === rader.length ? 'okänd segelfri höjd'
        : okanda === 1 ? '1 bro med okänd höjd' : `${okanda} broar med okänd höjd`,
  ].filter(Boolean).join(' · ')
}

/**
 * Uppmaningen under listan. Den nämner det raderna faktiskt handlar om: höjd
 * där en bro eller en höjd står, djup där ett djupgående står.
 */
export function passageUppmaning(rader: PassageRad[]): string {
  const hojd = rader.some(r => r.bro || r.segelfriHojdM != null || r.broMedOkandHojd)
  const djup = rader.some(r => r.maxDjupM != null) || !hojd
  // Sjökortets tal gäller där det står vid bron, och ruttens linje är inte
  // dragen efter det stället.
  const var_ = rader.some(r => r.segelfriHojdM != null) ? 'Höjden gäller där sjökortet anger den, inte under hela bron. ' : ''
  if (hojd && djup) return var_ + 'Kontrollera att din båt tar sig igenom och går under innan du planerar efter rutten, och läs av aktuellt sjökort: djup och segelfri höjd varierar med vattenståndet.'
  if (hojd) return var_ + 'Kontrollera att din båt går under innan du planerar efter rutten, och läs av aktuellt sjökort: den segelfria höjden varierar med vattenståndet.'
  return 'Kontrollera att din båt tar sig igenom innan du planerar efter rutten, och läs av aktuellt sjökort: djupet varierar med vattenståndet.'
}

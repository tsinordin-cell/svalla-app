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
  /** En bro ur broregistret eller kartan, eller en luftledning, inte en trång passage. Saknas i äldre svar. */
  bro?: boolean
  /** Raden gäller en luftledning över vattnet, inte en bro. Saknas i äldre svar. */
  ledning?: boolean
  /** En mening till på raden: två öppningar med olika höjd, en luftledning intill. Saknas i äldre svar. */
  anmarkning?: string | null
  /** Brons namn när raden är en passage ("Sundet under Singöbron" bär Singöbron). Saknas i äldre svar. */
  broNamn?: string | null
}

const komma = (n: number): string => String(n).replace('.', ',')

const och = (d: string[]): string => d.length <= 1 ? (d[0] ?? '') : `${d.slice(0, -1).join(', ')} och ${d[d.length - 1]}`

/** "2 trånga passager", "3 broar på vägen", "1 bro och 1 luftledning på vägen" eller "1 trång passage och 2 broar". */
export function passageRubrik(rader: PassageRad[]): string {
  const ledningar = rader.filter(r => r.bro && r.ledning).length
  const broar = rader.filter(r => r.bro).length - ledningar, passager = rader.length - broar - ledningar
  const p = passager === 1 ? '1 trång passage' : `${passager} trånga passager`
  if (broar === 0 && ledningar === 0) return p
  const delar = [
    passager > 0 ? p : null,
    broar === 0 ? null : broar === 1 ? '1 bro' : `${broar} broar`,
    ledningar === 0 ? null : ledningar === 1 ? '1 luftledning' : `${ledningar} luftledningar`,
  ].filter((x): x is string => x !== null)
  return passager === 0 ? `${och(delar)} på vägen` : och(delar)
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
  const okandaLedningar = rader.filter(r => r.broMedOkandHojd && r.ledning).length, okandaBroar = okanda - okandaLedningar
  return [
    djup.length ? `max ${komma(Math.min(...djup))} m djupgående` : null,
    fasta.length ? `${fasta.length > 1 ? 'lägst ' : ''}${komma(Math.min(...fasta))} m segelfri höjd` : null,
    oppnas.length === 1 ? `1 öppningsbar bro (${komma(oppnas[0]!)} m stängd)` : null,
    oppnas.length > 1 ? `${oppnas.length} öppningsbara broar (lägst ${komma(Math.min(...oppnas))} m stängda)` : null,
    okanda === 0 ? null
      : okanda === rader.length ? 'okänd segelfri höjd'
        : och([
          okandaBroar === 0 ? null : okandaBroar === 1 ? '1 bro' : `${okandaBroar} broar`,
          okandaLedningar === 0 ? null : okandaLedningar === 1 ? '1 luftledning' : `${okandaLedningar} luftledningar`,
        ].filter((x): x is string => x !== null)) + ' med okänd höjd',
  ].filter(Boolean).join(' · ')
}

/**
 * Det raden säger när höjden inte är känd, efter radens namn. En bro läser
 * man av i sjökortet. En ledning hamnar bara här när sjökortet inte anger
 * någon höjd för den, så dit går det inte att hänvisa.
 */
export function okandHojdText(r: PassageRad): string {
  if (r.ledning) return ': vi känner inte ledningens höjd, och sjökortet anger den inte. Gå inte under med mast utan att veta att du går fri.'
  const vems = r.broMedOkandHojd && !r.namn.includes(r.broMedOkandHojd) ? `${r.broMedOkandHojd}s` : 'brons'
  return `: vi känner inte ${vems} segelfria höjd. Läs av den i sjökortet innan du går under med mast.`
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
  const medHojd = rader.filter(r => r.segelfriHojdM != null)
  const under = medHojd.every(r => r.ledning) ? 'ledningen' : medHojd.some(r => r.ledning) ? 'bron eller ledningen' : 'bron'
  const var_ = medHojd.length > 0 ? `Höjden gäller där sjökortet anger den, inte under hela ${under}. ` : ''
  if (hojd && djup) return var_ + 'Kontrollera att din båt tar sig igenom och går under innan du planerar efter rutten, och läs av aktuellt sjökort: djup och segelfri höjd varierar med vattenståndet.'
  if (hojd) return var_ + 'Kontrollera att din båt går under innan du planerar efter rutten, och läs av aktuellt sjökort: den segelfria höjden varierar med vattenståndet.'
  return 'Kontrollera att din båt tar sig igenom innan du planerar efter rutten, och läs av aktuellt sjökort: djupet varierar med vattenståndet.'
}

/** "A (4,3 m)", "A (4,3 m) och B (1,3 m)" eller "A (…), B (…) och C (…)". */
/** Det beskedet behöver veta om en bro: namnet och den segelfria höjden. */
export type Brouppgift = { namn: string; broNamn?: string | null; segelfriHojdM: number | null }

function brolista(rader: Brouppgift[]): string {
  return och(rader.map(r => `${mittIMening(r.broNamn ?? r.namn)} (${komma(r.segelfriHojdM!)} m)`))
}

/** En ledning heter "Luftledningen vid …" eller "Norra luftledningen vid …": inte ett egennamn, så liten bokstav inne i en mening. */
const mittIMening = (namn: string): string =>
  /^(Luftledning|(Norra|Södra|Västra|Östra) luftledning)/.test(namn) ? namn.charAt(0).toLowerCase() + namn.slice(1) : namn

export type Hojdbesked = { ton: 'info' | 'danger'; rubrik: string; text: string }

/**
 * Beskedet om båtens höjd på ruttsidan, eller null när höjden inte spelar
 * någon roll för rutten.
 *
 *   forLaga    fasta broar på den visade vägen som båten inte går under
 *   undvikna   fasta broar på den vanliga vägen som båten inte går under,
 *              när en annan väg visas i stället
 *   ingenVag   vi har letat efter en annan väg och inte hittat någon
 *   kmLangre   hur mycket längre den visade vägen är än den vanliga, i hela
 *              kilometer så som sträckorna står på sidan. Negativt när den
 *              är kortare: den vanliga vägen är den sökningen föredrar, inte
 *              alltid den kortaste.
 *   ejRaknad   vägen skulle räknas om för båtens höjd, och det gick inte:
 *              'fel' (nätet eller servern), 'forManga' (för många anrop på
 *              kort tid) eller 'tid' (servern hann inte). Då sägs det rakt
 *              ut: vägen på sidan är inte räknad för den här höjden.
 *   medStopp   vägen går genom stopp som besökaren har lagt till
 *   okandaBroar  så många broar och luftledningar på den omlagda vägen har okänd höjd.
 *              Då är vägen inte lagd för båtens höjd, bara runt de broar vi
 *              känner, och det sägs.
 */
export function hojdBesked(a: {
  batHojdM: number; marginalM: number; forLaga: Brouppgift[]; undvikna: Brouppgift[]; ingenVag: boolean; kmLangre: number | null
  ejRaknad?: false | 'fel' | 'forManga' | 'tid'; medStopp?: boolean; okandaBroar?: number
}): Hojdbesked | null {
  const bat = `${komma(a.batHojdM)} m`, luft = `${komma(a.marginalM)} m`
  if (a.ejRaknad) {
    return {
      ton: 'danger',
      rubrik: a.forLaga.length > 0 ? `Båten går inte under ${brolista(a.forLaga)}` : 'Vägen är inte räknad för båtens höjd',
      text: a.ejRaknad === 'forManga'
        ? `Vi fick för många frågor på kort tid och räknade inte om vägen för en båt som är ${bat} hög. Vänta en minut och ladda om sidan.`
        : a.ejRaknad === 'tid'
          ? `Vi hann inte räkna om vägen för en båt som är ${bat} hög. Ladda om sidan och försök igen${a.medStopp ? ', eller ta bort ett stopp' : ''}.`
          : `Det gick inte att räkna om vägen för en båt som är ${bat} hög. Ladda om sidan och försök igen.`,
    }
  }
  if (a.forLaga.length > 0) {
    return {
      ton: 'danger',
      rubrik: `Båten går inte under ${brolista(a.forLaga)}`,
      text: `Vi räknar med en båt som är ${bat} hög och ${luft} till godo under fasta broar och luftledningar. `
        + (a.ingenVag ? (a.medStopp ? 'Vi hittar ingen annan väg genom dina stopp.' : 'Vi hittar ingen annan väg dit.') : 'Vi har ingen annan väg uträknad för den här sträckan.'),
    }
  }
  if (a.undvikna.length > 0) {
    const km = a.kmLangre == null ? null : Math.round(a.kmLangre)
    const langre = km == null ? '' : km >= 1 ? ` Den här vägen är ${km} km längre.` : km <= -1 ? ` Den här vägen är ${-km} km kortare.` : ' Den här vägen är ungefär lika lång.'
    const okanda = a.okandaBroar ?? 0
    if (okanda > 0) {
      return {
        ton: 'danger',
        rubrik: `Lagd runt ${brolista(a.undvikna)}`,
        text: `Där kommer en båt som är ${bat} hög inte under med ${luft} till godo.${langre} `
          + `Vägen går ändå under ${okanda === 1 ? 'en bro eller luftledning' : `${okanda} broar eller luftledningar`} där vi inte känner höjden.`,
      }
    }
    return {
      ton: 'info',
      rubrik: `Lagd för en båt som är ${bat} hög`,
      text: `Den vanliga vägen går under ${brolista(a.undvikna)}, och där kommer båten inte under med ${luft} till godo.${langre}`,
    }
  }
  return null
}

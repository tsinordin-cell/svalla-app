/**
 * Resor med lång väntan i avgångsrutan (DepartureWidget) på ösidorna.
 *
 * Toms beslut 2026-11-29 ("Dölj lång väntan"): en resa döljs när den har en väntan på över
 * 2 timmar vid ett byte, vilket också fångar väntan över natten. Det finns ingen gräns på total
 * restid, så långa direktbåtar till yttre öar (Svallas egna tidtabellsuppgifter: Sandhamn linje 15
 * 3 h 45 min till 4 h 55 min från Strömkajen, Möja upp till 6 h 20 min) syns som förut.
 *
 * MÄTT 2026-11-29 kväll på svalla.se/o/sandhamn?bana=dag: rutan visade tre resor 23:19, 23:38 och
 * 23:52, alla framme 06:55, på 7 h 3 min till 7 h 36 min, med väntan över natten i Stavsnäs.
 *
 * Finns ingen resa kvar visas "Ingen båt i kväll" bara när båten på den första dolda resan går
 * efter midnatt (båtens avgångstid är tidigare på dygnet än resans start). Annars säger rutan bara
 * att ingen resa utan lång väntan hittades, så att den aldrig påstår något som datan inte visar.
 */
export const MAX_VANTAN_MIN = 120

export interface ResaBen {
  fromTime: string
  toTime?: string
  isWalk?: boolean
}

export interface Resa {
  durationMin: number
  startTime: string
  endTime: string
  legs: ResaBen[]
}

function minuter(hhmm: string | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

/**
 * Längsta väntan i minuter mellan två ben som följer på varandra (från ett bens ankomst till nästa
 * bens avgång). Går väntan över midnatt räknas dygnet in. Okända tider ger 0, så att resan visas.
 */
export function langstaVantan(resa: Resa): number {
  // Ett svar kan sakna ben (ofullständig tidtabell). Då finns ingen väntan att mäta.
  const ben = Array.isArray(resa.legs) ? resa.legs : []
  let langst = 0
  for (let i = 1; i < ben.length; i++) {
    const ankomst = minuter(ben[i - 1]?.toTime)
    const avgang = minuter(ben[i]?.fromTime)
    if (ankomst === null || avgang === null) continue
    let vantan = avgang - ankomst
    if (vantan < 0) vantan += 24 * 60
    if (vantan > langst) langst = vantan
  }
  return langst
}

/**
 * Resor som får visas: de utan en väntan på över 2 timmar vid något byte.
 * Saknas listan, eller saknar en resa sina ben, hoppas den över i stället för att krascha sidan.
 */
export function utanLangVantan<T extends Resa>(resor: T[] | null | undefined): T[] {
  if (!Array.isArray(resor)) return []
  return resor.filter(r => Array.isArray(r?.legs) && !(langstaVantan(r) > MAX_VANTAN_MIN))
}

/**
 * Sant när den resan först kommer i väg efter midnatt: båtbenet avgår tidigare på dygnet än
 * resan startar. arBat avgör vilket ben som är båten.
 */
export function batenGarEfterMidnatt<T extends Resa>(resa: T, arBat: (ben: T['legs'][number]) => boolean): boolean {
  const start = minuter(resa.startTime)
  if (start === null) return false
  const ben = Array.isArray(resa.legs) ? resa.legs : []
  const bat = ben.find(arBat)
  if (!bat) return false
  const batTid = minuter(bat.fromTime)
  return batTid !== null && batTid < start
}

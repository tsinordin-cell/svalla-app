/**
 * Långa resor i avgångsrutan (DepartureWidget) på ösidorna.
 *
 * Toms beslut 2026-11-29: resor som tar över 3 timmar döljs. MÄTT 2026-11-29 kväll på
 * svalla.se/o/sandhamn?bana=dag: rutan visade tre resor 23:19, 23:38 och 23:52, alla framme
 * 06:55, på 7 h 3 min till 7 h 36 min, med väntan över natten i Stavsnäs. Datan från Trafiklab
 * stämde, men för en besökare såg det ut som ett fel.
 *
 * Finns ingen resa kvar visas "Ingen båt i kväll" bara när båten på den första dolda resan går
 * efter midnatt (båtens avgångstid är tidigare på dygnet än resans start). Annars säger rutan bara
 * att ingen resa under 3 timmar hittades, så att den aldrig påstår något som datan inte visar.
 */
export const MAX_RESTID_MIN = 180

export interface ResaBen {
  fromTime: string
  isWalk?: boolean
}

export interface Resa {
  durationMin: number
  startTime: string
  endTime: string
  legs: ResaBen[]
}

function minuter(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

/** Resor som får visas: de som tar högst 3 timmar. En resa utan känd restid visas som förut. */
export function korta<T extends Resa>(resor: T[]): T[] {
  return resor.filter(r => !(r.durationMin > MAX_RESTID_MIN))
}

/**
 * Sant när den resan först kommer i väg efter midnatt: något ben (utom gång) avgår tidigare
 * på dygnet än resan startar. arBat avgör vilket ben som är båten.
 */
export function batenGarEfterMidnatt<T extends Resa>(resa: T, arBat: (ben: T['legs'][number]) => boolean): boolean {
  const start = minuter(resa.startTime)
  if (start === null) return false
  const bat = resa.legs.find(arBat)
  if (!bat) return false
  const batTid = minuter(bat.fromTime)
  return batTid !== null && batTid < start
}

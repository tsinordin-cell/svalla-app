/**
 * Var båten är när ingen position finns. Telefonen ger bara platsen medan skärmen är tänd, så däremellan räknar vi.
 * Har båten hittills gått långsammare än tabellen räknar vi med att den fortsätter så (2027-01-02).
 */
export type Klocka = {
  /** Senast kända läge: klockslag i millisekunder och sekunder in i planen. */
  vid: number; plan: number
  /** Planens sekunder per verklig sekund. 1 är enligt tabellen. */
  takt: number
  start: { vid: number; plan: number }
  /** Så mycket kan starten vara fel, i sekunder. Den som trycker gör det sällan just när båten lägger ut. */
  osaker: number
  /** Senast båten säkert kom framåt. Därifrån mäts om den står still. */
  ankare: { vid: number; plan: number }
}
/** Trögheten: en kort bit av resan säger inte allt om resten, i sekunder. */
const TROG = 200
/** Kortare än så här efter starten går det inte att säga något om farten, i sekunder. */
const FOR_TIDIGT = 180
/** Så mycket av tiden ska båten ha kommit framåt för att inte räknas som stillastående. */
const STILL = 0.3
/** Kortare stopp än så här går inte att skilja från positionens fel, i sekunder. */
const STOPP = 60
const TAKT: [minst: number, mest: number] = [0.8, 1.05]

export const nyKlocka = (vid: number, plan = 0, osaker = 20): Klocka => ({ vid, plan, takt: 1, start: { vid, plan }, osaker, ankare: { vid, plan } })
/** Sekunder in i planen just nu. */
export const malNu = (k: Klocka, nu: number): number => k.plan + ((nu - k.vid) / 1000) * k.takt
/** En säker plats på linjen: nollställ felet och lär av det. */
export function fast(f: Klocka, nu: number, plan: number): Klocka {
  const gatt = (nu - f.ankare.vid) / 1000, fram = plan - f.ankare.plan
  let k = f
  if (gatt >= STOPP) {
    // En båt som har legat vid en brygga är sen, men inte långsam. Stoppet dras av så att farten efteråt blir rätt.
    const stod = fram < STILL * gatt ? (gatt - Math.max(0, fram)) * 1000 : 0
    k = { ...f, start: { ...f.start, vid: f.start.vid + stod }, ankare: { vid: nu, plan } }
  }
  const verklig = (nu - k.start.vid) / 1000
  if (verklig < FOR_TIDIGT) return { ...k, vid: nu, plan }
  const sen = verklig - (plan - k.start.plan), fel = Math.sign(sen) * Math.max(0, Math.abs(sen) - k.osaker)
  return { ...k, vid: nu, plan, takt: Math.min(TAKT[1], Math.max(TAKT[0], (verklig - fel + TROG) / (verklig + TROG))) }
}

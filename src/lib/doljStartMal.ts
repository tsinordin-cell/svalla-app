/**
 * Döljer början och slutet av en rutt (2026-12-29). Den som loggar hemifrån ska inte visa var hen bor.
 *
 * Görs när turen SPARAS, inte när den visas, så att det gäller överallt där rutten läses. Hela spåret finns
 * kvar i gps_points, som bara ägaren får läsa (RLS gps_select_own), och det är det ägaren ser på sin tursida.
 *
 * Avståndet slumpas för varje ände, så att flera turer från samma plats inte pekar ut den.
 * Ortnamnet som användaren själv skriver påverkas inte.
 */
export const DOLT_MIN_M = 300
export const DOLT_MAX_M = 500
/** Kortare än så säger resten av linjen inget om turen, men mycket om var den började. */
const MINSTA_REST_M = 300

type Punkt = { lat: number; lng: number }

const meter = (a: Punkt, b: Punkt): number =>
  Math.hypot((b.lat - a.lat) * 111_320, (b.lng - a.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180))

/** Linjen från den plats där den först är `m` meter från sin början. Null om den aldrig kommer så långt. */
function utanBorjan(p: Punkt[], m: number): Punkt[] | null {
  const start = p[0]!
  const i = p.findIndex(x => meter(start, x) >= m)
  if (i < 1) return null
  // Glesa spår kan ha en kilometer mellan punkterna: kapa på linjen, inte vid nästa punkt.
  let fran = 0, till = 1
  const a = p[i - 1]!, b = p[i]!
  const vid = (t: number): Punkt => ({ lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t })
  for (let n = 0; n < 24; n++) { const t = (fran + till) / 2; if (meter(start, vid(t)) >= m) till = t; else fran = t }
  const snitt = vid(till)
  return [{ lat: Number(snitt.lat.toFixed(6)), lng: Number(snitt.lng.toFixed(6)) }, ...p.slice(i)]
}

/** Sant när den öppna rutten är kortad jämfört med hela spåret. */
export function arKortad(hela: Punkt[], oppen: Punkt[] | null): boolean {
  if (hela.length < 2) return false
  return !oppen || oppen.length < 2 || (meter(hela[0]!, oppen[0]!) >= DOLT_MIN_M / 2 && meter(hela.at(-1)!, oppen.at(-1)!) >= DOLT_MIN_M / 2)
}

/** Rutten som andra får se. Null (ingen karta) när turen är för kort för att visas utan att avslöja var den började. */
export function doljStartOchMal<T extends Punkt>(rutt: T[] | null, slump: () => number = Math.random): Punkt[] | null {
  if (!rutt || rutt.length < 2) return null
  const avstand = () => DOLT_MIN_M + slump() * (DOLT_MAX_M - DOLT_MIN_M)
  const utanStart = utanBorjan(rutt.map(({ lat, lng }) => ({ lat, lng })), avstand())
  const bakvand = utanStart && utanBorjan(utanStart.reverse(), avstand())
  if (!bakvand) return null
  const kvar = bakvand.reverse()
  const langd = kvar.slice(1).reduce((s, x, i) => s + meter(kvar[i]!, x), 0)
  return langd >= MINSTA_REST_M ? kvar : null
}

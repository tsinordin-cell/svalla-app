// Open-Meteo: en enda plats som bestämmer adress och nyckel.
//
// 2026-11-29: Svalla är kommersiellt, och Open-Meteos gratisplan är bara för
// icke-kommersiellt bruk (open-meteo.com/en/pricing, läst 2026-11-29). Tom
// valde planen Standard (2026-11-29). Den saknar historik-API:et, så vädret
// på loggade turer hämtas från prognos-API:et, högst 92 dagar bakåt (se
// src/lib/weather.ts). Adressen för historik nedan används inte längre.
//
// Så länge OPEN_METEO_API_KEY saknas används gratisadresserna, precis som
// förut. När nyckeln finns i Vercel går alla anrop till kundadresserna med
// &apikey=. Enligt Open-Meteos dokumentation (open-meteo.com/en/docs, raden
// apikey) kräver kundservern prefixet "customer-". Prisidan nämner bara
// customer-api.open-meteo.com uttryckligen; adresserna för historik och
// våghöjd nedan följer samma prefix-regel och ska kontrolleras med ett riktigt
// anrop direkt efter köpet. De kan ändras utan kod via OPEN_METEO_ARCHIVE_HOST
// och OPEN_METEO_MARINE_HOST.
//
// Nyckeln läses bara på servern. Webbläsaren får aldrig se den, därför går
// webbläsarens väderanrop via /api/vader.

export type OpenMeteoTyp = 'forecast' | 'archive' | 'marine'

const GRATIS: Record<OpenMeteoTyp, string> = {
  forecast: 'https://api.open-meteo.com/v1/forecast',
  archive: 'https://archive-api.open-meteo.com/v1/archive',
  marine: 'https://marine-api.open-meteo.com/v1/marine',
}

function kundadress(typ: OpenMeteoTyp): string {
  if (typ === 'forecast') return `https://${process.env.OPEN_METEO_FORECAST_HOST || 'customer-api.open-meteo.com'}/v1/forecast`
  if (typ === 'archive') return `https://${process.env.OPEN_METEO_ARCHIVE_HOST || 'customer-archive-api.open-meteo.com'}/v1/archive`
  return `https://${process.env.OPEN_METEO_MARINE_HOST || 'customer-marine-api.open-meteo.com'}/v1/marine`
}

/** Full adress till Open-Meteo. `query` är allt efter frågetecknet. */
export function openMeteoUrl(typ: OpenMeteoTyp, query: string | URLSearchParams): string {
  const params = new URLSearchParams(typeof query === 'string' ? query.replace(/^\?/, '') : query)
  params.delete('apikey')
  const nyckel = process.env.OPEN_METEO_API_KEY
  if (!nyckel) return `${GRATIS[typ]}?${params.toString()}`
  params.set('apikey', nyckel)
  return `${kundadress(typ)}?${params.toString()}`
}

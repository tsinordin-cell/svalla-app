/**
 * Delad felmappning för Trafiklab ResRobot v2.1.
 *
 * KÄLLA: https://www.trafiklab.se/api/our-apis/resrobot-v21/error-codes/
 * (läst 2026-12-23):
 *   API_AUTH                 403  access denied
 *   API_QUOTA                400  quota exceeded
 *   API_TOO_MANY_REQUESTS    429  too many requests
 *   SVC_NO_RESULT            200  no result found
 *
 * 2026-12-23: produktionen visade fel: api_fel på /api/transit/departures
 * samtidigt som /api/ferries visade fel: kvot. Orsaken var att trafiklab.ts
 * bara räknade HTTP 429 som kvot, medan ResRobot skickar API_QUOTA med 400.
 * Färjelagret tittade redan på errorCode. Samma regler gäller nu båda.
 */

export type TripFel = 'ingen_nyckel' | 'api_fel' | 'kvot' | 'timeout'

const KVOT_KODER = new Set(['API_QUOTA', 'API_TOO_MANY_REQUESTS'])

/** Sant när ResRobot säger att kvoten eller anropstakten är slut. */
export function arKvotFel(status: number, errorCode: string | null | undefined): boolean {
  if (status === 429) return true
  return typeof errorCode === 'string' && KVOT_KODER.has(errorCode)
}

/**
 * Sant när nyckeln saknas, är fel eller nekas. 401 förekommer i drift även om
 * dokumentationen anger 403 för API_AUTH.
 */
export function arNyckelFel(status: number, errorCode: string | null | undefined): boolean {
  if (status === 401 || status === 403) return true
  return errorCode === 'API_AUTH'
}

/**
 * Klassar ett misslyckat ResRobot-svar. Anropas bara när HTTP-svaret inte är ok,
 * eller när kroppen har en felkod som ska styra `fel`.
 */
export function klassificeraResRobotFel(status: number, errorCode: string | null | undefined): TripFel {
  if (arKvotFel(status, errorCode)) return 'kvot'
  return 'api_fel'
}

/**
 * Färjelagrets mappning: SVC_NO_RESULT är ett äkta tomt svar. Kvotkoder blir
 * kvot. Övriga koder blir api_fel. Utan kod gäller transportlagrets fel.
 */
export function felFranResRobot(fel: TripFel | null, errorCode: string | null | undefined): TripFel | null {
  if (errorCode) {
    if (errorCode === 'SVC_NO_RESULT') return null
    if (arKvotFel(0, errorCode)) return 'kvot'
    return 'api_fel'
  }
  return fel
}

/** Besökstext när avgångar inte kunde hämtas. Inga tankstreck. */
export function tidtabellFelText(fel: string | null | undefined): string {
  if (fel === 'kvot') {
    return 'Båttiderna kan inte hämtas just nu. Trafiklabs kvot för tidtabellen är slut. Försök igen senare eller öppna operatörens reseplanerare.'
  }
  if (fel === 'ingen_nyckel') {
    return 'Båttiderna kan inte hämtas just nu. Tidtabellen är inte kopplad. Öppna operatörens reseplanerare under tiden.'
  }
  return 'Tidtabellinfo ej tillgänglig just nu.'
}

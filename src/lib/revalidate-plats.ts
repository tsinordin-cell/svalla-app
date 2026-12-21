/**
 * Klientsidans anrop för att tömma en platssidas cache efter en skrivning.
 * Se src/lib/platsSidaData.ts och /api/revalidate-plats.
 * Tyst vid fel: datacachen har ändå en tidsgräns, och ISR är skyddsnätet.
 */
export async function revalidatePlatsSida(placeId: string): Promise<void> {
  try {
    await fetch('/api/revalidate-plats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placeId }),
    })
  } catch {
    /* skyddsnätet är PLATS_DATA_REVALIDATE_S */
  }
}

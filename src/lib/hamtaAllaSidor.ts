/**
 * Hämtar alla rader från en Supabase-fråga, sida för sida.
 *
 * Supabase (PostgREST) svarar med högst 1000 rader per anrop, oavsett
 * .limit(). När restaurants passerade 1000 synliga platser 2026-11-28
 * föll 71 platser tyst bort från kartan på /upptack, eftersom frågan bara
 * fick de första 1000. Den här funktionen ber om 1000 rader i taget tills
 * en sida kommer tillbaka kortare än så.
 *
 * Frågan som skickas in måste ha en entydig sortering (till exempel
 * .order('id')), annars kan rader hoppas över eller dubbleras mellan sidorna.
 */
export const SIDSTORLEK = 1000

type Svar<T> = { data: T[] | null; error: { message: string } | null }

export async function hamtaAllaSidor<T>(
  sida: (fran: number, till: number) => PromiseLike<Svar<T>>,
  storlek: number = SIDSTORLEK,
  maxSidor = 50,
): Promise<Svar<T>> {
  const alla: T[] = []
  for (let i = 0; i < maxSidor; i++) {
    const fran = i * storlek
    const { data, error } = await sida(fran, fran + storlek - 1)
    if (error) return { data: null, error }
    const rader = data ?? []
    alla.push(...rader)
    if (rader.length < storlek) break
  }
  return { data: alla, error: null }
}

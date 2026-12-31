/**
 * Inloggningens lås, med en reserv för webbläsare som nekar lås (2026-12-31).
 *
 * VARFÖR. Inloggningsbiblioteket tar ett webbläsarlås (`navigator.locks`) runt
 * varje fråga om vem som är inloggad, så att två flikar inte förnyar samma
 * inloggning samtidigt. MÄTT 2026-12-31 i Chromium med webbplatsdata
 * blockerad: låset nekas med `SecurityError`, och varje sådan fråga slutade i
 * ett fel som ingen tog hand om, fem till sex per sida.
 *
 * Reserven kör frågan utan lås, men bara när låset nekades innan frågan hann
 * börja. Då finns varken kakor eller lagring, alltså ingen inloggning som två
 * flikar kan slåss om. Alla andra fel går vidare som förut: att låset inte
 * blev ledigt i tid, och allt som frågan själv kastar.
 *
 * För den som inte blockerar något ändras ingenting: låset tas som vanligt.
 */

export type Las = <R>(namn: string, vantaMs: number, fn: () => Promise<R>) => Promise<R>

type Miljo = { window?: unknown; document?: unknown; navigator?: { locks?: unknown } | null }

/**
 * Inställningen som databasklienten ska få: låset med reserv i en webbläsare
 * som har lås, annars ingenting, och då väljer biblioteket själv som förut.
 *
 * Villkoret är bibliotekets eget, alla tre delarna. Det räcker inte att fråga
 * efter `navigator.locks`: MÄTT 2026-12-31 har Node 24, som servern kör i
 * produktion, `navigator.locks` utan att vara en webbläsare. Utan fönster och
 * dokument tar biblioteket inget lås, och då ska vi inte heller ge det ett,
 * för annars köar alla serverns sidvisningar på samma lås.
 */
export function inloggningslas(las: Las, miljo: Miljo = globalThis as Miljo): { auth: { lock: Las } } | undefined {
  const webblasare = typeof miljo.window !== 'undefined' && typeof miljo.document !== 'undefined'
  if (!webblasare || !miljo.navigator?.locks) return undefined
  return { auth: { lock: lasMedReserv(las) } }
}

export function lasMedReserv(las: Las): Las {
  return async (namn, vantaMs, fn) => {
    let borjad = false
    try {
      return await las(namn, vantaMs, () => {
        borjad = true
        return fn()
      })
    } catch (e) {
      const nekad = !borjad && (e as { name?: unknown } | null)?.name === 'SecurityError'
      if (!nekad) throw e
      return await fn()
    }
  }
}

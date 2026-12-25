/**
 * Reklam i två av turernas namn: "Ekerö → Björkviken – barnens favorit" och
 * "Ingarö kajaktur – kustlinjens pärlor". Tas bort där namnet visas.
 * Egen fil utan beroenden, så att klientsidor som /sok kan använda den utan att
 * få med sig ösidornas data.
 */
const REKLAM_I_TITEL = /\s+[–—]\s+(barnens favorit|kustlinjens pärlor)$/i

export function turTitel(titel: string): string {
  return titel.replace(REKLAM_I_TITEL, '')
}

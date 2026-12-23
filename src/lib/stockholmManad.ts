/** Månaden i Sverige, 1 till 12. Egen fil så att webbläsaren slipper Thorkels fakta. */
export const stockholmManad = (nu: Date): number => Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Europe/Stockholm' }).format(nu))

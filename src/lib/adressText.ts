/**
 * Delar av en adress som står helt i versaler skrivs med vanliga bokstäver:
 * "NÄMDÖ BULLERÖN 115, 130 36 Nämdö" → "Nämdö Bullerön 115, 130 36 Nämdö".
 * Bara delar med minst fyra bokstäver som alla är versaler, så "STF" eller "AB"
 * i en annars normal adress lämnas.
 */
export function vanligaBokstaver(text: string): string {
  return text.split(',').map(del => {
    const bokstaver = del.replace(/[^\p{L}]/gu, '')
    if (bokstaver.length < 4 || bokstaver !== bokstaver.toUpperCase()) return del
    return del.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (_, f: string, b: string) => f + b.toUpperCase())
  }).join(',')
}

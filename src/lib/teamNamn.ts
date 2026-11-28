/**
 * Visningsnamn och initialer för teamet på /team och i uppgiftsnotiserna.
 *
 * Nycklarna är användar-id, inte användarnamn. Användarnamnet kan ändras
 * (Toms konto bytte från "tsinordin" till "thomas-nordin" 2026-11-28, och då
 * stod det plötsligt "thomas-nordin" på /team i stället för Tom). Id:t ändras aldrig.
 * Användarnamnet på sajten rörs inte; det här gäller bara vad teamet ser.
 */
export const TEAM_NAMN: Record<string, { name: string; initials: string }> = {
  '9520b990-4818-45aa-88bc-c21081fdb05a': { name: 'Tom', initials: 'TN' },
  'dcb4e394-76e6-4a87-80fa-c95431cfdb0c': { name: 'Max', initials: 'MB' },
  // Claes Dahlstrand blev admin 2026-11-28 (Toms ja).
  '08b47ca6-cfb0-4b52-9458-f4b7f67b76d3': { name: 'Claes', initials: 'CD' },
}

/** Namnet teamet ska se för en användare; användarnamnet om det inte finns något. */
export function teamNamn(id: string, username?: string | null): string {
  return TEAM_NAMN[id]?.name ?? username ?? 'Någon i teamet'
}

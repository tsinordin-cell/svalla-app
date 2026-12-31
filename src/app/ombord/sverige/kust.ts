/** Kartans två kuster, från väster till öster. Det tredje ordet står i knappen som visar kusten igen. */
export type Kust = 'vast' | 'stockholm'
export const KUSTER: Array<[id: Kust, namn: string, visa: string]> = [
  ['vast', 'Västkusten', 'västkusten'], ['stockholm', 'Stockholms skärgård', 'Stockholms skärgård'],
]
/** Mitt emellan kusterna ligger ingen ö, så längdgraden räcker. */
export const kustFor = (o: { lng: number }): Kust => (o.lng < 15 ? 'vast' : 'stockholm')

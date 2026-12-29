import { OAR } from '@/app/o/island-data'
import ProfilKlient from './ProfilKlient'

// Statisk sida: allt om användaren hämtas i webbläsaren. Härifrån kommer bara vilka slugs som är
// öar, så att antalet besökta räknas som på Min skärgård utan att öguiderna följer med i koden.
const OAR_SLUGS = OAR.map(o => o.slug)

export default function ProfilPage() {
  return <ProfilKlient oarSlugs={OAR_SLUGS} />
}

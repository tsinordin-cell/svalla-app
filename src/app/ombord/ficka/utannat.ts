/**
 * Gör att sidan går att öppna igen utan täckning. Telefonen kan stänga den mitt i en resa, och då ska turen finnas kvar.
 * Sidan och allt den har laddat sparas i telefonen när turen sparas. `public/ombord/sw.js` lämnar ut det när nätet är borta.
 */
const LADA = 'ob-ficka-v1'

/** Filerna sidan behöver, ur webbläsarens egen lista. Ljuden ligger redan i det hopsydda spåret. */
export const attSpara = (laddat: string[], ursprung: string): string[] => [...new Set(laddat.flatMap(x => {
  const u = new URL(x, ursprung)
  return u.origin === ursprung && !u.pathname.startsWith('/api/') && !u.searchParams.has('_rsc') && !/\.(mp3|m4a)$/.test(u.pathname) && u.pathname !== '/ombord/ficka' ? [u.pathname + u.search] : []
}))]

export async function sparaSidan(): Promise<boolean> {
  try {
    if (!('serviceWorker' in navigator) || !('caches' in window)) return false
    await navigator.serviceWorker.register('/ombord/sw.js', { scope: '/ombord/' })
    const filer = attSpara(performance.getEntriesByType('resource').map(r => r.name), window.location.origin)
    // Den gamla lådan slängs sist: går något fel finns förra versionen kvar. Därför går hämtningen förbi sw.js.
    const nya = await Promise.all(['/ombord/ficka', ...filer].map(async f => [f, await fetch(f, { headers: { 'x-ob-spara': '1' } }).catch(() => null)] as const))
    if (!nya[0]![1]?.ok) return false
    await caches.delete(LADA)
    const lada = await caches.open(LADA)
    await Promise.all(nya.map(([f, svar]) => (svar?.ok ? lada.put(f, svar) : undefined)))
    return true
  } catch { return false }
}

/** Spåret sparas i telefonens databas, så att det finns kvar utan täckning och om sidan laddas om. */
const oppna = () => new Promise<IDBDatabase>((ja, nej) => {
  const o = indexedDB.open('ob-ficka', 1)
  o.onupgradeneeded = () => o.result.createObjectStore('spar')
  o.onsuccess = () => ja(o.result)
  o.onerror = () => nej(o.error)
})
const fraga = <T>(r: IDBRequest<T>) => new Promise<T>((ja, nej) => { r.onsuccess = () => ja(r.result); r.onerror = () => nej(r.error) })

/** Ger det sparade spåret, eller hämtar och sparar det. Med `baraSparad` hämtas inget. */
export async function hamtaSpar(src: string, baraSparad: boolean, andel: (a: number) => void): Promise<Blob | null> {
  const db = await oppna().catch(() => null)
  try {
    const finns = db && await fraga<ArrayBuffer | undefined>(db.transaction('spar').objectStore('spar').get(src)).catch(() => undefined)
    if (finns) return new Blob([finns], { type: 'audio/mp4' })
    if (baraSparad) return null
    const svar = await fetch(src)
    if (!svar.ok || !svar.body) throw new Error(`ljud ${svar.status}`)
    const helt = Number(svar.headers.get('content-length')) || 0
    const bitar: Uint8Array<ArrayBuffer>[] = []
    let har = 0
    for (const r = svar.body.getReader(); ;) {
      const { done, value } = await r.read()
      if (done) break
      bitar.push(value); har += value.length
      if (helt) andel(Math.min(1, har / helt))
    }
    if (helt && har < helt) throw new Error('ljudet kom inte fram helt')
    const blob = new Blob(bitar, { type: 'audio/mp4' })
    // Går det inte att spara, till exempel i privat läge, spelas det ur minnet så länge sidan är öppen.
    if (db) {
      // Läses in först: databasen stänger en skrivning som får vänta.
      const allt = await blob.arrayBuffer()
      try { await fraga(db.transaction('spar', 'readwrite').objectStore('spar').put(allt, src)) } catch { /* fullt eller privat läge */ }
    }
    return blob
  } finally { db?.close() }
}

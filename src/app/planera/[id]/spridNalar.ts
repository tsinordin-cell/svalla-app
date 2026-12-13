/**
 * Nålar som överlappar (Max video 2026-12-13): Fjäderholmarnas gästhamn och
 * Fjäderholmarna brygga ligger ca 350 m isär och hamnade ovanpå varandra
 * tills man zoomat in rejält. Nålar vars mittpunkter ligger närmare än en
 * nålbredd läggs därför bredvid varandra, centrerade kring sin gemensamma
 * mittpunkt. Vid inzoomning, när de inte längre krockar, står varje nål
 * exakt på sin plats igen. Räknas om vid varje zoomning.
 */
export function spridNalar(punkter: Array<{ x: number; y: number }>, avstand: number): number[] {
  const n = punkter.length
  const forald = punkter.map((_, i) => i)
  const rot = (i: number): number => (forald[i] === i ? i : (forald[i] = rot(forald[i]!)))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = punkter[i]!, b = punkter[j]!
      if (Math.hypot(a.x - b.x, a.y - b.y) < avstand) forald[rot(i)] = rot(j)
    }
  }
  const grupper = new Map<number, number[]>()
  for (let i = 0; i < n; i++) {
    const r = rot(i)
    grupper.set(r, [...(grupper.get(r) ?? []), i])
  }
  const dx = new Array<number>(n).fill(0)
  for (const medlemmar of grupper.values()) {
    if (medlemmar.length < 2) continue
    const mittX = medlemmar.reduce((sum, i) => sum + punkter[i]!.x, 0) / medlemmar.length
    const ordnade = [...medlemmar].sort((a, b) => punkter[a]!.x - punkter[b]!.x || a - b)
    ordnade.forEach((i, k) => {
      const malX = mittX + (k - (ordnade.length - 1) / 2) * avstand
      dx[i] = Math.round(malX - punkter[i]!.x)
    })
  }
  return dx
}

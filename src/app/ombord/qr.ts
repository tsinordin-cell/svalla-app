/**
 * En liten QR kod utan bibliotek, för "Lyssna ihop" och för koderna på båten.
 * Bytes, felnivå L, version 1 till 6 (högst 134 tecken). Räcker för våra länkar.
 */
const DATA = [0, 19, 34, 55, 80, 108, 136]
const EC = [0, 7, 10, 15, 20, 26, 18]
const BLOCK = [0, 1, 1, 1, 1, 1, 2]

const EXP = new Array<number>(512), LOG = new Array<number>(256).fill(0)
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d }

function rest(data: number[], n: number): number[] {
  let g = [1]
  for (let i = 0; i < n; i++) {
    const ny = new Array<number>(g.length + 1).fill(0)
    g.forEach((c, j) => { ny[j]! ^= c; if (c) ny[j + 1]! ^= EXP[LOG[c]! + i]! })
    g = ny
  }
  const r = [...data, ...new Array<number>(n).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const c = r[i]!
    if (c) g.forEach((v, j) => { if (v) r[i + j]! ^= EXP[LOG[v]! + LOG[c]!]! })
  }
  return r.slice(data.length)
}

/** Rutnätet, rad för rad. true är mörk ruta. */
export function qrRutor(text: string): boolean[][] {
  const b = [...new TextEncoder().encode(text)]
  const v = DATA.findIndex((d, i) => i > 0 && b.length + 2 <= d)
  if (v < 1) throw new Error('för lång text till koden')
  const bitar: number[] = []
  const lagg = (tal: number, n: number) => { for (let i = n - 1; i >= 0; i--) bitar.push((tal >> i) & 1) }
  lagg(4, 4); lagg(b.length, 8); b.forEach(x => lagg(x, 8)); lagg(0, Math.min(4, DATA[v]! * 8 - bitar.length))
  while (bitar.length % 8) bitar.push(0)
  const ord: number[] = []
  for (let i = 0; i < bitar.length; i += 8) ord.push(parseInt(bitar.slice(i, i + 8).join(''), 2))
  for (let i = 0; ord.length < DATA[v]!; i++) ord.push(i % 2 ? 17 : 236)
  const per = DATA[v]! / BLOCK[v]!
  const block = Array.from({ length: BLOCK[v]! }, (_, i) => ord.slice(i * per, (i + 1) * per))
  const ec = block.map(x => rest(x, EC[v]!))
  const flode: number[] = []
  for (let i = 0; i < per; i++) block.forEach(x => flode.push(x[i]!))
  for (let i = 0; i < EC[v]!; i++) ec.forEach(x => flode.push(x[i]!))

  const N = 17 + 4 * v
  const m: Array<Array<boolean | null>> = Array.from({ length: N }, () => new Array<boolean | null>(N).fill(null))
  const satt = (r: number, k: number, pa: boolean) => { if (r >= 0 && k >= 0 && r < N && k < N) m[r]![k] = pa }
  for (const [r0, k0] of [[0, 0], [0, N - 7], [N - 7, 0]] as const) {
    for (let r = -1; r <= 7; r++) for (let k = -1; k <= 7; k++) {
      const d = Math.max(Math.abs(r - 3), Math.abs(k - 3))
      satt(r0 + r, k0 + k, d !== 2 && d !== 4)
    }
  }
  if (v > 1) for (let r = -2; r <= 2; r++) for (let k = -2; k <= 2; k++) satt(N - 7 + r, N - 7 + k, Math.max(Math.abs(r), Math.abs(k)) !== 1)
  for (let i = 8; i < N - 8; i++) { satt(6, i, i % 2 === 0); satt(i, 6, i % 2 === 0) }
  // Formatet för felnivå L och mask 0.
  const F = 0b111011111000100
  for (let i = 0; i < 15; i++) {
    const pa = ((F >> i) & 1) === 1
    satt(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, pa)
    satt(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, pa)
  }
  satt(N - 8, 8, true)

  let i = 0, upp = true
  for (let k = N - 1; k > 0; k -= 2) {
    if (k === 6) k--
    for (let n = 0; n < N; n++) {
      const r = upp ? N - 1 - n : n
      for (const kk of [k, k - 1]) {
        if (m[r]![kk] !== null) continue
        const bit = ((flode[i >> 3] ?? 0) >> (7 - (i & 7))) & 1
        m[r]![kk] = (bit === 1) !== ((r + kk) % 2 === 0)
        i++
      }
    }
    upp = !upp
  }
  return m.map(r => r.map(x => x === true))
}

/** Koden som en enda svg bana, med fyra rutors marginal. */
export function qrBana(text: string): { rutor: number; bana: string } {
  const m = qrRutor(text)
  return { rutor: m.length + 8, bana: m.flatMap((r, y) => r.flatMap((pa, x) => (pa ? [`M${x + 4} ${y + 4}h1v1h-1z`] : []))).join('') }
}

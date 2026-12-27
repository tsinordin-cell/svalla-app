/**
 * mittlinje-ur-kartan.mjs: räknar fram mittlinjen genom ett trångt sund ur
 * kartans egen vattenyta, och mäter de mittlinjer som redan finns.
 *
 * VARFÖR (2026-12-26, Tom: ingen rutt får gå över land). Passagerna i
 * src/lib/data/farbara-passager.json hade mittlinjer som var dragna för hand,
 * två av dem som ett enda rakt streck. MÄTT samma dag mot kartans vattenytor:
 * Baggensstäkets västra passage låg 200 m i rad på land, Stäketsundet 130 m
 * och Knapens hål 25 m. Rutterna genom sunden följde de linjerna.
 *
 * HUR
 *   1. Kartans vattenytor ritas upp som ett rutnät med en meter per ruta
 *      kring sundet (scripts/lib/kartvatten.mjs).
 *   2. För varje vattenruta räknas avståndet till närmaste land.
 *   3. Linjen är den väg mellan de två ändarna som är billigast när varje
 *      meter kostar mer ju närmare land den ligger: 1 + (HALL_M / avstånd)^2.
 *      I ett trångt sund hamnar den mitt i rännan, i öppet vatten går den rakt.
 *   4. Linjen förenklas (Douglas-Peucker), rätas och slipas. Rätas: en
 *      brytpunkt tas bort när den raka vägen förbi den inte kostar mer.
 *      Slipas: varje brytpunkt flyttas dit linjen blir billigast, med samma
 *      kostnad som i punkt 3. Rutnätets väg går bara i åtta riktningar. Utan
 *      de stegen går linjen rakt österut och sedan i exakt 45 grader där
 *      vattnet är brett, i stället för i den vinkel som sundet har.
 *   5. Linjen kapas till det trånga stycket plus --utstick meter åt varje
 *      håll. Trångt är där land ligger närmare än --oppet meter. Ändarna
 *      hamnar då i öppet vatten strax utanför sundet.
 *   6. Den färdiga linjen provas om, var halv meter, mot samma rutnät.
 *      Minsta avståndet till land skrivs ut.
 *
 * Kartan säger var det är land och vatten. Den säger ingenting om djup,
 * grund eller farled, och linjen är inte kontrollerad mot sjökort.
 *
 * KÖR
 *   node scripts/mittlinje-ur-kartan.mjs --fran=59.2984,18.2752 --till=59.30158,18.28
 *
 *   De fyra mittlinjer som räknades 2026-12-26. Punkterna är valda i öppet
 *   vatten på var sida om sundet, och kommandot står också i passagens kalla:
 *     Stäketsundet           --fran=59.46597,17.79615 --till=59.48860,17.79262 --oppet=60 --utstick=40 --marginal=250
 *     Baggensstäket, västra  --fran=59.298546,18.275333 --till=59.301606,18.280092 --oppet=60 --utstick=0
 *     Knapens hål            --fran=59.30161,18.28009 --till=59.30806,18.29866 --oppet=60 --utstick=0 --marginal=200
 *     Farstaviken, inloppet  --fran=59.321708,18.352798 --till=59.325302,18.362475 --oppet=60 --utstick=0 --marginal=250
 *
 *   node scripts/mittlinje-ur-kartan.mjs --mat                 # mäter alla mittlinjer i filen
 *   node scripts/mittlinje-ur-kartan.mjs --mat="Knapens hål"   # mäter en
 *   Tillval: --marginal=150 (meter runt linjen som räknas med)
 *            --tolerans=1 (meter, förenklingen) --cache=<mapp>
 *            --oppet=25 --utstick=40 (meter, se punkt 5; --utstick=0 kapar inte)
 *            --bild=<fil.ppm> (ritar vatten, land och linjen, två bildpunkter per meter)
 *            --jfr=lat,lng;lat,lng;… (en äldre linje att rita in i bilden)
 *            --bryggor (kartans bryggor räknas som land när linjen läggs)
 *
 * Skriver ingenting i repot. Den färdiga linjen skrivs ut som JSON och läggs
 * för hand i farbara-passager.json. Kör sedan scripts/oppna-passager-i-raster.mjs.
 * Kräver nätet första gången, se scripts/lib/kartvatten.mjs.
 */
import { readFileSync } from 'node:fs'
import { vattenraster, avstandTillLand, avstandVid, matLinje, skrivBild, FORVALD_CACHE } from './lib/kartvatten.mjs'

/** Avståndet till land där kostnaden per meter har fördubblats. */
const HALL_M = 12

const flagga = namn => {
  const a = process.argv.find(x => x === `--${namn}` || x.startsWith(`--${namn}=`))
  return a === undefined ? undefined : a.includes('=') ? a.slice(namn.length + 3) : ''
}
const punkt = (s, namn) => {
  const [lat, lng] = (s ?? '').split(',').map(Number)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error(`--${namn}=lat,lng saknas eller är fel`)
  return [lat, lng]
}
const MARGINAL_M = Number(flagga('marginal') ?? 150)
const TOLERANS_M = Number(flagga('tolerans') ?? 1)
const OPPET_M = Number(flagga('oppet') ?? 25)
const UTSTICK_M = Number(flagga('utstick') ?? 40)
const CACHE = flagga('cache') ?? FORVALD_CACHE
const BILD = flagga('bild')
const JFR = (flagga('jfr') ?? '').split(';').filter(Boolean).map(s => punkt(s, 'jfr'))

/** Rutan runt en linje, med marginal i meter. */
function rutaRunt(linje, marginalM) {
  const lat = linje.map(p => p[0]), lng = linje.map(p => p[1])
  const dLat = marginalM / 111_320
  const dLng = marginalM / (111_320 * Math.cos((lat[0] * Math.PI) / 180))
  return { s: Math.min(...lat) - dLat, n: Math.max(...lat) + dLat, w: Math.min(...lng) - dLng, e: Math.max(...lng) + dLng }
}

// ── Billigaste vägen ────────────────────────────────────────────────────────

function billigasteVag(nat, d, start, mal) {
  const { B, H } = nat
  const kostnad = new Float64Array(B * H).fill(Infinity)
  const fran = new Int32Array(B * H).fill(-1)
  const hog = [], prio = []
  const in_ = (id, p) => {
    let i = hog.length
    hog.push(id); prio.push(p)
    while (i > 0) {
      const u = (i - 1) >> 1
      if (prio[u] <= p) break
      hog[i] = hog[u]; prio[i] = prio[u]
      i = u
    }
    hog[i] = id; prio[i] = p
  }
  const ut = () => {
    const id = hog[0], p = prio[0]
    const sistaId = hog.pop(), sistaP = prio.pop()
    const n = hog.length
    if (n > 0) {
      let i = 0
      for (;;) {
        let b = 2 * i + 1
        if (b >= n) break
        if (b + 1 < n && prio[b + 1] < prio[b]) b++
        if (prio[b] >= sistaP) break
        hog[i] = hog[b]; prio[i] = prio[b]
        i = b
      }
      hog[i] = sistaId; prio[i] = sistaP
    }
    return [id, p]
  }
  const perMeter = i => 1 + (HALL_M / Math.max(0.5, d[i])) ** 2
  kostnad[start] = 0
  in_(start, 0)
  while (hog.length) {
    const [id, p] = ut()
    if (p > kostnad[id]) continue
    if (id === mal) break
    const r = (id / B) | 0, k = id % B
    for (let dr = -1; dr <= 1; dr++) for (let dk = -1; dk <= 1; dk++) {
      if (!dr && !dk) continue
      const nr = r + dr, nk = k + dk
      if (nr < 0 || nr >= H || nk < 0 || nk >= B) continue
      const ni = nr * B + nk
      if (d[ni] <= 0) continue
      const steg = dr && dk ? Math.SQRT2 : 1
      const ny = p + (steg * (perMeter(id) + perMeter(ni))) / 2
      if (ny < kostnad[ni]) { kostnad[ni] = ny; fran[ni] = id; in_(ni, ny) }
    }
  }
  if (!Number.isFinite(kostnad[mal])) return null
  const vag = []
  for (let c = mal; c !== -1; c = fran[c]) vag.push(c)
  return vag.reverse()
}

// ── Förenkling, rätning och kapning ─────────────────────────────────────────

function forenkla(p, tol) {
  const kvar = new Uint8Array(p.length)
  kvar[0] = 1; kvar[p.length - 1] = 1
  const stack = [[0, p.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    let varst = -1, langst = tol
    const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l2 = dx * dx + dy * dy
    for (let i = a + 1; i < b; i++) {
      const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[i][0] - p[a][0]) * dx + (p[i][1] - p[a][1]) * dy) / l2))
      const av = Math.hypot(p[i][0] - (p[a][0] + t * dx), p[i][1] - (p[a][1] + t * dy))
      if (av > langst) { langst = av; varst = i }
    }
    if (varst >= 0) { kvar[varst] = 1; stack.push([a, varst], [varst, b]) }
  }
  return p.filter((_, i) => kvar[i])
}

/** Vad en rak sträcka kostar: samma mått som vägsökningen, provat var halv meter. Oändligt över land. */
function strackansKostnad(nat, d, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.ceil(l / 0.5))
  let sum = 0
  for (let j = 0; j <= n; j++) {
    const v = avstandVid(nat, d, a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n)
    if (v <= 0) return Infinity
    sum += (1 + (HALL_M / Math.max(0.5, v)) ** 2) * (j === 0 || j === n ? 0.5 : 1)
  }
  return (sum * l) / n
}

/** Tar bort brytpunkter som den raka vägen klarar sig utan, tills ingen går att ta bort. */
function rata(nat, d, linje) {
  const p = linje.slice()
  for (let andrat = true; andrat;) {
    andrat = false
    for (let i = 1; i + 1 < p.length; i++) {
      const rakt = strackansKostnad(nat, d, p[i - 1], p[i + 1])
      if (rakt <= strackansKostnad(nat, d, p[i - 1], p[i]) + strackansKostnad(nat, d, p[i], p[i + 1])) {
        p.splice(i, 1)
        andrat = true
        i--
      }
    }
  }
  return p
}

/**
 * Flyttar varje brytpunkt dit linjen blir billigast. Stegen är 8, 4, 2, 1 och
 * en halv meter åt åtta håll, och varje flytt ska sänka kostnaden för de två
 * sträckor som möts i punkten. Ändarna rörs inte. En sträcka över land kostar
 * oändligt mycket, så linjen kan inte slipas in på land.
 */
function slipa(nat, d, linje) {
  const p = linje.map(q => q.slice())
  const HALL = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  for (const steg of [8, 4, 2, 1, 0.5]) {
    for (let varv = 0; varv < 200; varv++) {
      let andrat = false
      for (let i = 1; i + 1 < p.length; i++) {
        let bast = strackansKostnad(nat, d, p[i - 1], p[i]) + strackansKostnad(nat, d, p[i], p[i + 1])
        for (const [dx, dy] of HALL) {
          const q = [p[i][0] + dx * steg, p[i][1] + dy * steg]
          const k = strackansKostnad(nat, d, p[i - 1], q) + strackansKostnad(nat, d, q, p[i + 1])
          if (k < bast - 1e-6) { bast = k; p[i] = q; andrat = true }
        }
      }
      if (!andrat) break
    }
  }
  return p
}

/** Punkten s meter in på linjen. */
function punktVid(linje, s) {
  for (let i = 0; i + 1 < linje.length; i++) {
    const l = Math.hypot(linje[i + 1][0] - linje[i][0], linje[i + 1][1] - linje[i][1])
    if (s <= l || i + 2 === linje.length) {
      const t = l === 0 ? 0 : Math.max(0, Math.min(1, s / l))
      return [linje[i][0] + (linje[i + 1][0] - linje[i][0]) * t, linje[i][1] + (linje[i + 1][1] - linje[i][1]) * t]
    }
    s -= l
  }
  return linje[linje.length - 1]
}

/** Var linjen är trång: första och sista metern med land inom OPPET_M, eller null. */
function trangtStycke(nat, d, linje) {
  let langd = 0
  for (let i = 1; i < linje.length; i++) langd += Math.hypot(linje[i][0] - linje[i - 1][0], linje[i][1] - linje[i - 1][1])
  let sa = Infinity, sb = -Infinity
  for (let s = 0; s <= langd; s += 0.5) {
    const [k, r] = punktVid(linje, s)
    if (avstandVid(nat, d, k, r) < OPPET_M) { sa = Math.min(sa, s); sb = Math.max(sb, s) }
  }
  return Number.isFinite(sa) ? { sa, sb, langd } : null
}

/** Kapar linjen till det trånga stycket plus UTSTICK_M åt varje håll. */
function kapa(nat, d, linje) {
  const trangt = trangtStycke(nat, d, linje)
  if (!trangt) throw new Error(`inget stycke av linjen har land inom ${OPPET_M} m: det här är inget trångt sund`)
  const { sa, sb, langd } = trangt
  console.log(`trångt (land inom ${OPPET_M} m): från ${Math.round(sa)} till ${Math.round(sb)} m av ${Math.round(langd)} m`)
  if (UTSTICK_M <= 0) return linje
  if (sa < UTSTICK_M || langd - sb < UTSTICK_M) throw new Error(`ändarna ligger för nära det trånga stycket: flytta --fran och --till minst ${UTSTICK_M} m ut i öppet vatten`)
  const kum = [0]
  for (let i = 1; i < linje.length; i++) kum.push(kum[i - 1] + Math.hypot(linje[i][0] - linje[i - 1][0], linje[i][1] - linje[i - 1][1]))
  const fran = sa - UTSTICK_M, till = sb + UTSTICK_M
  const ut = [punktVid(linje, fran)]
  for (let i = 0; i < linje.length; i++) if (kum[i] > fran + 0.01 && kum[i] < till - 0.01) ut.push(linje[i])
  ut.push(punktVid(linje, till))
  return ut
}

function rapport(nat, d, linje) {
  const m = matLinje(nat, d, linje)
  const fritt = p => avstandVid(nat, d, p[0], p[1]).toFixed(1)
  console.log(`  ${linje.length} punkter, ${Math.round(m.langdM)} m, ${m.prov} prov var halv meter`)
  console.log(`  på land: ${m.land} prov, längst ${m.langstLandM} m i rad`)
  console.log(`  trängst: ${m.frittM.toFixed(1)} m till land vid [${m.frittVid[0].toFixed(5)}, ${m.frittVid[1].toFixed(5)}]`)
  console.log(`  ändarna: ${fritt(linje[0])} m och ${fritt(linje[linje.length - 1])} m till land`)
  return m
}

async function mat(vilken) {
  const alla = JSON.parse(readFileSync('src/lib/data/farbara-passager.json', 'utf8')).passager
  const valda = vilken ? alla.filter(p => p.namn === vilken) : alla
  if (!valda.length) throw new Error(`ingen passage heter "${vilken}"`)
  let fel = 0
  for (const p of valda) {
    const nat = await vattenraster(rutaRunt(p.mittlinje, MARGINAL_M), CACHE)
    const d = avstandTillLand(nat)
    const linje = p.mittlinje.map(([lat, lng]) => nat.tillRuta(lat, lng))
    console.log(`${p.namn} (karta ${nat.karta})`)
    const m = rapport(nat, d, linje)
    const trangt = trangtStycke(nat, d, linje)
    console.log(trangt
      ? `  trångt (land inom ${OPPET_M} m): från ${Math.round(trangt.sa)} till ${Math.round(trangt.sb)} m`
      : `  inget stycke har land inom ${OPPET_M} m`)
    if (m.land > 0) fel++
    if (BILD && valda.length === 1) skrivBild(BILD, nat, d, [{ punkter: linje, farg: [30, 92, 130], prickar: true }])
  }
  if (fel) { console.error(`${fel} mittlinjer går över land enligt kartan`); process.exit(1) }
}

async function rakna() {
  const FRAN = punkt(flagga('fran'), 'fran'), TILL = punkt(flagga('till'), 'till')
  const nat0 = await vattenraster(rutaRunt([FRAN, TILL], MARGINAL_M), CACHE)
  // --bryggor: kartans bryggor räknas som land, så att linjen läggs mitt
  // emellan dem också. Utan tillvalet räknas bara kartans vattenyta, som för
  // de mittlinjer som räknades 2026-12-26.
  const nat = process.argv.includes('--bryggor')
    ? { ...nat0, vatten: nat0.vatten.map((x, i) => (x && !nat0.brygga[i] ? 1 : 0)) }
    : nat0
  const d = avstandTillLand(nat)
  const { B, H } = nat
  const cell = p => {
    const [k, r] = nat.tillRuta(p[0], p[1])
    return Math.floor(r) * B + Math.floor(k)
  }
  const start = cell(FRAN), mal = cell(TILL)
  for (const [namn, c] of [['--fran', start], ['--till', mal]]) {
    if (d[c] <= 0) throw new Error(`${namn} ligger på land enligt kartan`)
    console.log(`${namn}: ${d[c].toFixed(1)} m till land`)
  }
  const vag = billigasteVag(nat, d, start, mal)
  if (!vag) throw new Error('ingen vattenväg mellan ändarna inom marginalen')
  const ra = vag.map(i => [(i % B) + 0.5, ((i / B) | 0) + 0.5])
  // Kapningen lägger en ny ändpunkt mitt på en sträcka. Förenklingen en gång till tar bort
  // brytpunkten intill den när den inte längre behövs.
  // Räta, slipa och räta igen: slipningen flyttar brytpunkter så att en del av dem blir onödiga.
  const slipad = rata(nat, d, slipa(nat, d, rata(nat, d, forenkla(ra, TOLERANS_M))))
  const linje = forenkla(kapa(nat, d, slipad), TOLERANS_M)
  console.log(`karta ${nat.karta}, rutnät ${B} x ${H} m`)
  const m = rapport(nat, d, linje)
  if (m.land > 0 || m.frittM < 2) throw new Error('linjen går närmare land än 2 m: sundet är för trångt i kartan eller ändarna fel')
  console.log(JSON.stringify(linje.map(([k, r]) => nat.tillLatLng(k, r).map(v => Number(v.toFixed(6))))))
  if (BILD) skrivBild(BILD, nat, d, [
    { punkter: JFR.map(p => nat.tillRuta(p[0], p[1])), farg: [176, 58, 46] },
    { punkter: linje, farg: [30, 92, 130], prickar: true },
  ])
}

const vilken = flagga('mat')
;(vilken !== undefined ? mat(vilken) : rakna()).catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1) })

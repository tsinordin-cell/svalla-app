/**
 * Skriver någon på en pekskärm just nu? Då är tangentbordet framme, och det som flyter längst ner (menyn,
 * Thorkels ruta, Tipsa oss) hamnar över fältet. Nav.tsx sätter klassen skriver-i-telefon, globals.css gömmer.
 *
 * Webbläsaren säger inte att tangentbordet är framme. Första versionen läste det ur ytan som syns, men då hänger
 * allt på att telefonen rapporterar ytan i rätt ordning. Nu räcker fingret: ett tryck i ett fält gömmer direkt.
 * Ytan används bara till två saker:
 *   - Android kan stänga tangentbordet utan att fältet lämnas. Då växer ytan, och menyn kommer tillbaka.
 *   - En sida kan själv ställa markören i ett fält. iPhone visar då inget tangentbord, så menyn ska vara kvar.
 *     Kommer tangentbordet ändå (ytan krymper) eller skrivs en bokstav, göms den.
 */

/** Adressfältet som fälls ihop ändrar ytan mindre än så här, tangentbordet alltid mer (samma gräns som i RedigeraProfilArk). */
const TANGENTBORD_PX = 120
/** Mellan två fält är inget fält aktivt ett ögonblick. Väntan gör att menyn inte blinkar till. */
export const VANTA_MS = 150

const UTAN_TANGENTBORD = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'])

/** Ett fält som man skriver i med tangentbordet. */
export function arSkrivfalt(e: { tagName: string; type?: string; isContentEditable?: boolean } | null): boolean {
  if (!e) return false
  if (e.isContentEditable || e.tagName === 'TEXTAREA') return true
  return e.tagName === 'INPUT' && !UTAN_TANGENTBORD.has(e.type ?? 'text')
}

/** Fältet som ett tryck hör till: fältet självt, eller fältet som etiketten pekar på. */
function trycktFalt(mal: EventTarget | null): Element | null {
  const e = mal as HTMLElement | null
  if (arSkrivfalt(e)) return e!.closest('[contenteditable]') ?? e
  const hor = (e?.closest?.('label') as HTMLLabelElement | null)?.control ?? null
  return arSkrivfalt(hor) ? hor : null
}

/** Säger till när någon börjar och slutar skriva. Returnerar en funktion som slutar lyssna. */
export function foljSkrivlage(doc: Document, win: Window, satt: (skriver: boolean) => void): () => void {
  const vv = win.visualViewport
  let skriver = false, saker = false, tryckt: Element | null = null, vantar = 0
  // Zoom med två fingrar krymper också ytan. Räkna tillbaka, så att det inte ser ut som ett tangentbord.
  const hojdNu = () => (vv ? vv.height * vv.scale : win.innerHeight)
  let bredd = win.innerWidth, minst = hojdNu(), storst = Math.max(minst, win.innerHeight)

  const pekskarm = () => win.matchMedia('(pointer: coarse)').matches
  const falt = () => { const e = doc.activeElement as HTMLElement | null; return arSkrivfalt(e) ? e : null }
  const byt = (v: boolean) => {
    win.clearTimeout(vantar)
    vantar = 0
    if (v !== skriver) satt(skriver = v)
  }
  const prova = () => {
    if (saker && falt()) byt(true)
    else if (skriver && !vantar) vantar = win.setTimeout(() => {
      vantar = 0
      if (saker && falt()) return
      saker = false
      byt(false)
    }, VANTA_MS)
  }
  const borja = () => { saker = true; minst = hojdNu(); prova() }

  const slapp = (e: PointerEvent) => {
    tryckt = e.pointerType === 'mouse' ? null : trycktFalt(e.target)
    if (tryckt && tryckt === falt()) borja() // markören stod redan där
    else prova()                             // fältet kan ha försvunnit från sidan utan att säga till
  }
  const fokus = () => {
    if (tryckt && tryckt === falt()) borja()
    else prova()
    tryckt = null
  }
  const bokstav = () => { if (!saker && falt() && pekskarm()) borja() }
  const yta = () => {
    const h = hojdNu()
    if (win.innerWidth !== bredd) { bredd = win.innerWidth; minst = h; storst = Math.max(h, win.innerHeight); return prova() }
    storst = Math.max(storst, h)
    minst = Math.min(minst, h)
    if (falt() && pekskarm()) {
      if (!saker && storst - h > TANGENTBORD_PX) return borja()
      if (saker && h - minst > TANGENTBORD_PX) saker = false
    }
    prova()
  }

  yta() // sidan kan ha laddats, eller menyn bytts, medan någon skriver
  doc.addEventListener('pointerup', slapp, true)
  doc.addEventListener('focusin', fokus)
  doc.addEventListener('focusout', prova)
  doc.addEventListener('input', bokstav, true)
  vv?.addEventListener('resize', yta)
  return () => {
    win.clearTimeout(vantar)
    doc.removeEventListener('pointerup', slapp, true)
    doc.removeEventListener('focusin', fokus)
    doc.removeEventListener('focusout', prova)
    doc.removeEventListener('input', bokstav, true)
    vv?.removeEventListener('resize', yta)
    if (skriver) satt(false)
  }
}

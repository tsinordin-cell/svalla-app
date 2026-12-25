/**
 * Bandet bakom telefonens klocka i hemskärmsappen (Tom 2026-12-17: "ser väldigt konstigt ut
 * i toppen"). Färgen står i globals.css (.statusrad). Bandet är alltid synligt med en hel
 * färg, eftersom iOS tonar klockans yta efter det. I en vanlig webbläsare är bandet 0 px högt.
 */
export default function Statusrad() {
  return <div className="statusrad" aria-hidden="true" />
}

/**
 * Ytan bakom telefonens klocka i hemskärmsappen (Tom 2026-12-17: "ser väldigt konstigt ut
 * i toppen"). Färgerna och skälen står i globals.css.
 *
 * .klockfarg: osynlig remsa som telefonen läser klockans färg från (2026-12-25).
 * .statusrad: synligt band för ikoner som lades till före 2026-12-25, då sidan gick upp
 * bakom klockan. I nya ikoner och i en vanlig webbläsare är bandet 0 px högt.
 */
export default function Statusrad() {
  return (
    <>
      <div className="klockfarg" aria-hidden="true" />
      <div className="statusrad" aria-hidden="true" />
    </>
  )
}

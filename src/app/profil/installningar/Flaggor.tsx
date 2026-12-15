/**
 * Egna flaggor för språkväljaren i Inställningar (Tom 2026-12-15: "Inga emojis,
 * skapa våra egna flaggor. Sverige och UK då"). Emoji-flaggor ser olika ut på
 * varje telefon och dator; de här ser likadana ut överallt.
 *
 * Sverige: proportioner 5:2:9 på bredden och 4:2:4 på höjden (lagen om Sveriges
 * flagga). Lagen anger färgerna i NCS; #006AA7 och #FECC02 är vanliga skärmvärden för dem.
 * Storbritannien: Union Jack i formatet 3:5, färger #012169, #C8102E och vitt.
 * Båda ritas 15 px höga, så de står på samma linje som texten bredvid.
 */

export function FlaggaSverige() {
  return (
    <svg width="24" height="15" viewBox="0 0 16 10" aria-hidden="true" focusable="false">
      <rect width="16" height="10" fill="#006AA7" />
      <rect x="5" width="2" height="10" fill="#FECC02" />
      <rect y="4" width="16" height="2" fill="#FECC02" />
    </svg>
  )
}

export function FlaggaStorbritannien() {
  return (
    <svg width="25" height="15" viewBox="0 0 50 30" aria-hidden="true" focusable="false">
      <clipPath id="svalla-uk-ram"><rect width="50" height="30" /></clipPath>
      <clipPath id="svalla-uk-trianglar"><path d="M25,15 h25 v15 z v15 h-25 z h-25 v-15 z v-15 h25 z" /></clipPath>
      <g clipPath="url(#svalla-uk-ram)">
        <rect width="50" height="30" fill="#012169" />
        <path d="M0,0 L50,30 M50,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M0,0 L50,30 M50,0 L0,30" clipPath="url(#svalla-uk-trianglar)" stroke="#C8102E" strokeWidth="4" />
        <path d="M25,0 v30 M0,15 h50" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M25,0 v30 M0,15 h50" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  )
}

/**
 * Flödets toning överst (bakom toppraden, flikarna, hälsningen och vädret).
 * 2026-12-14 (Tom: grafiska förbättringar i toppen av Flödet): varm sand hela vägen.
 * Förut gick den över i gråblått (#dbe6e7) precis under det blåa bandet, vilket såg
 * grumligt ut mot den beige sidan. Mörkt tema har en egen toning i globals.css.
 */
export const FLODE_TONING = 'linear-gradient(180deg, #efe5d6 0%, #f2eadd 50%, var(--bg) 100%)'

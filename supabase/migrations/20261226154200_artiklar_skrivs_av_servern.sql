-- Artiklarna på /tips skrivs bara av servern (CLAUDE.md p46). Körd i produktion 2026-12-26 kl 16:42
-- efter Toms ja. Läsrätten är orörd och inga rader ändrades. Ingen kod i src skriver till tabellen.
drop policy if exists "Articles author insert" on public.articles;
drop policy if exists "Articles author update" on public.articles;
drop policy if exists "Articles author delete" on public.articles;
revoke insert, update, delete, truncate on public.articles from anon, authenticated;

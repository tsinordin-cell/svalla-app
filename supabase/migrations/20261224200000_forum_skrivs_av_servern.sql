-- Trådar och svar i forumet skrivs bara av servern (CLAUDE.md p46). Körd i produktion 2026-12-24 kl 20:51
-- efter Toms ja. Läsrätten är orörd och inga rader ändrades. Kräver koden från PR 1090.
revoke insert, update, delete, truncate on public.forum_threads, public.forum_posts from anon, authenticated;

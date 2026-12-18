-- 2026-12-08 — Ägarnas bidrag till sin profil och mätning av vägen från mejlet
--
-- Vi mejlar verksamheter och länkar till deras profil (?fran=mejl). Ägarrutan
-- hade en mejlknapp; den ersätts av ett formulär där ägaren laddar upp bilder
-- och skriver några rader. Inget publiceras automatiskt: teamet granskar i
-- /admin/agarbidrag och lägger in det som ska med.
--
-- Bara tillägg. Idempotent.

-- ── 1. Bidragen ─────────────────────────────────────────────────────────────
create table if not exists public.agar_bidrag (
  id          uuid primary key default gen_random_uuid(),
  place_id    uuid not null references public.restaurants(id) on delete cascade,
  status      text not null default 'utkast'
              check (status in ('utkast', 'ny', 'hanterad')),
  namn        text check (namn is null or char_length(namn) <= 120),
  epost       text check (epost is null or (char_length(epost) <= 200 and epost ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  text        text check (text is null or char_length(text) <= 4000),
  bilder      text[] not null default '{}',
  fotograf    text check (fotograf is null or char_length(fotograf) <= 120),
  created_at  timestamptz not null default now(),
  skickad_at  timestamptz,
  hanterad_at timestamptz,
  hanterad_av uuid references auth.users(id)
);

create index if not exists agar_bidrag_status_idx on public.agar_bidrag (status, skickad_at desc);

alter table public.agar_bidrag enable row level security;

-- Besökare skriver aldrig direkt: allt går via /api/agare/bidrag med
-- service-nyckeln. Teamet läser och markerar som hanterat.
drop policy if exists "agar_bidrag – team läser"    on public.agar_bidrag;
drop policy if exists "agar_bidrag – team uppdaterar" on public.agar_bidrag;
create policy "agar_bidrag – team läser"
  on public.agar_bidrag for select using (public.is_team_admin());
create policy "agar_bidrag – team uppdaterar"
  on public.agar_bidrag for update using (public.is_team_admin()) with check (public.is_team_admin());

revoke all on public.agar_bidrag from anon;

-- ── 2. Mätning: vad händer när ägaren kommer från mejlet ────────────────────
-- Inga personuppgifter: bara plats, händelse och tid. Ingen kaka, ingen IP.
create table if not exists public.agar_handelser (
  id         bigserial primary key,
  place_id   uuid not null references public.restaurants(id) on delete cascade,
  handelse   text not null check (handelse in ('visad', 'oppnad', 'skickad')),
  created_at timestamptz not null default now()
);

create index if not exists agar_handelser_idx on public.agar_handelser (handelse, created_at desc);

alter table public.agar_handelser enable row level security;
drop policy if exists "agar_handelser – team läser" on public.agar_handelser;
create policy "agar_handelser – team läser"
  on public.agar_handelser for select using (public.is_team_admin());
revoke all on public.agar_handelser from anon;

-- ── 3. Privat bucket för bilderna ───────────────────────────────────────────
-- Privat tills teamet har granskat. Bilderna skalas ned i webbläsaren och
-- sparas som JPEG (det tar också bort GPS-data ur bilden).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('agar-bidrag', 'agar-bidrag', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Uppladdning sker med signerade uppladdningslänkar från servern, så ingen
-- insert-regel behövs för anon. Teamet läser.
drop policy if exists "agar-bidrag – team läser" on storage.objects;
create policy "agar-bidrag – team läser"
  on storage.objects for select
  using (bucket_id = 'agar-bidrag' and public.is_team_admin());

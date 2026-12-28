-- Bilder och loggor på hantverkarkorten. EN ny tabell. Inga befintliga tabeller, rader, regler eller
-- lagringsregler ändras. Körs först efter Toms ja, före koden. Ångra: supabase/angra/20261228120000_hantverkarbilder.rollback.sql
--
-- En rad per uppladdad fil. Den nyaste raden per företag och typ gäller: ett byte är en ny rad och en
-- ny fil, så den gamla finns kvar. dold_at tar bort bilden från kortet utan att radera något.
create table public.hantverkarbilder (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  typ        text not null check (typ in ('bild', 'logga')),
  sokvag     text not null unique check (sokvag like 'hantverkare/%'),
  alt        text check (char_length(alt) <= 160),
  foto       text check (char_length(foto) <= 120),
  fokus      smallint not null default 50 check (fokus between 0 and 100),
  ja_datum   date not null,
  dold_at    timestamptz,
  skapad_av  uuid references auth.users(id) on delete set null,
  skapad_at  timestamptz not null default now(),
  check (typ = 'logga' or alt is not null)
);
create index hantverkarbilder_senaste on public.hantverkarbilder (slug, typ, skapad_at desc);
create index hantverkarbilder_skapad_av on public.hantverkarbilder (skapad_av) where skapad_av is not null;

-- Bara servern läser och skriver (CLAUDE.md p46), och inte ens den får radera.
alter table public.hantverkarbilder enable row level security;
revoke all on public.hantverkarbilder from public, anon, authenticated, service_role;
grant select, insert, update on public.hantverkarbilder to service_role;

-- Thorkels API-kostnad per månad (2026-12-13).
-- Varför: krediterna hos Anthropic tog slut 2026-12-12 utan förvarning. Varje Thorkel-svar
-- lägger sin kostnad här, och när månaden passerar gränsen (600 kr) skapas ett kort på /team.
-- Bara servern (service role) läser och skriver; RLS är på och inga policyer finns.

create table if not exists public.thorkel_kostnad (
  manad   text primary key check (manad ~ '^\d{4}-\d{2}$'),
  usd     numeric(12,4) not null default 0,
  anrop   integer not null default 0,
  varnad  boolean not null default false,
  uppdaterad timestamptz not null default now()
);

alter table public.thorkel_kostnad enable row level security;
revoke all on public.thorkel_kostnad from anon, authenticated;

comment on table public.thorkel_kostnad is
  'Thorkels Anthropic-kostnad per månad. Skrivs av src/lib/thorkel/kostnadsvakt.ts. Kort på /team när gränsen passeras.';

-- Lägger till ett anrops kostnad och svarar om gränsen just passerades (bara första gången per månad).
create or replace function public.thorkel_kostnad_lagg_till(p_manad text, p_usd numeric, p_grans_usd numeric)
returns table (usd numeric, passerade boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  ny_usd numeric;
  var_varnad boolean;
begin
  insert into public.thorkel_kostnad as k (manad, usd, anrop)
  values (p_manad, p_usd, 1)
  on conflict (manad) do update
    set usd = k.usd + excluded.usd, anrop = k.anrop + 1, uppdaterad = now()
  returning k.usd, k.varnad into ny_usd, var_varnad;

  if ny_usd >= p_grans_usd and not var_varnad then
    update public.thorkel_kostnad set varnad = true where manad = p_manad;
    return query select ny_usd, true;
  else
    return query select ny_usd, false;
  end if;
end;
$$;

revoke all on function public.thorkel_kostnad_lagg_till(text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.thorkel_kostnad_lagg_till(text, numeric, numeric) to service_role;

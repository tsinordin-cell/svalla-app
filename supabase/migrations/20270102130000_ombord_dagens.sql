-- Dagens båt i Thorkel ombord. Poängen per båtlinje och dag, med lottade namn. Inga personuppgifter.
-- `spelare` är ett slumpat nummer som telefonen byter varje dag.
create table if not exists public.ombord_dagens (
  dag     date     not null,
  linje   text     not null check (char_length(linje) between 3 and 20),
  spelare text     not null check (spelare ~ '^[a-z0-9]{12,20}$'),
  poang   smallint not null check (poang >= 0),
  max     smallint not null check (max between 3 and 40),
  skapad  timestamptz not null default now(),
  primary key (dag, linje, spelare),
  check (poang <= max)
);
create index if not exists ombord_dagens_linje_dag on public.ombord_dagens (linje, dag desc);

-- Bara servern läser och skriver (regel p46). Inga policies med flit.
alter table public.ombord_dagens enable row level security;
revoke all on public.ombord_dagens from anon, authenticated;
grant select, insert, update, delete on public.ombord_dagens to service_role;

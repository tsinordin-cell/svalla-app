-- Kontoradering ska inte fastna på den som skapat en teamrad, eller på
-- den som hanterat ett ägarbidrag. Bara den främmande nyckeln ändras:
-- created_by och hanterad_av blir null när kontot försvinner.
-- Inga rader skrivs om. Den här filen körs inte av pull requesten.

do $$
declare
  spec record;
  r record;
  ref text;
begin
  for spec in
    select * from (values
      ('team_projects', 'created_by', 'public'),
      ('team_tasks',    'created_by', 'public'),
      ('team_prompts',  'created_by', 'public'),
      ('team_activity', 'created_by', 'public'),
      ('agar_bidrag',   'hanterad_av', 'auth')
    ) as v(tabell, kolumn, schema)
  loop
    if to_regclass('public.' || spec.tabell) is null then
      continue;
    end if;

    for r in
      select c.conname
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      join pg_attribute a
        on a.attrelid = t.oid
       and a.attnum = any (c.conkey)
       and not a.attisdropped
      where c.contype = 'f'
        and n.nspname = 'public'
        and t.relname = spec.tabell
        and a.attname = spec.kolumn
    loop
      execute format('alter table public.%I drop constraint %I', spec.tabell, r.conname);
    end loop;

    ref := case when spec.schema = 'auth' then 'auth.users' else 'public.users' end;
    execute format(
      'alter table public.%I add constraint %I foreign key (%I) references %s(id) on delete set null',
      spec.tabell,
      spec.tabell || '_' || spec.kolumn || '_fkey',
      spec.kolumn,
      ref
    );
  end loop;
end $$;

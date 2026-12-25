-- Mejl när någon svarar i forumet. Körd i produktion 2026-12-25 efter Toms ja, med utskicket avstängt.
-- Tillägg: två nya tabeller och sju funktioner. Inga befintliga tabeller, rader eller regler ändras.
-- Bara servern (service_role) får läsa och köra. Ångra: forumsvar-mejl.angra.sql.

-- Kontots val. Ingen rad betyder på.
create table public.mejlval (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  forumsvar  boolean not null default true,
  andrad_at  timestamptz not null default now()
);

-- En rad per person och diskussion, bara för den som har fått eller ska få ett mejl, eller har
-- stängt av. Ett vanligt besök sparas aldrig, så tabellen är ingen lista över vad någon läser.
create table public.forum_mejl (
  user_id       uuid not null references auth.users(id) on delete cascade,
  thread_id     uuid not null references public.forum_threads(id) on delete cascade,
  mejlad_at     timestamptz,
  sedd_at       timestamptz,
  avstangd_at   timestamptz,
  vantar_post   uuid references public.forum_posts(id) on delete set null,
  vantar_sedan  timestamptz,
  primary key (user_id, thread_id)
);
create index forum_mejl_thread_id on public.forum_mejl (thread_id);
create index forum_mejl_vantar_post on public.forum_mejl (vantar_post) where vantar_post is not null;

alter table public.mejlval enable row level security;
alter table public.forum_mejl enable row level security;
revoke all on public.mejlval, public.forum_mejl from public, anon, authenticated;
grant select, insert, update, delete on public.mejlval, public.forum_mejl to service_role;

-- Får den här personen ett mejl om svaret nu? Reserverar i så fall en plats i dagens tak, så att två
-- svar i samma sekund aldrig ger två mejl. p_tak: forumets mejl per dygn. p_tak_alla: loggade mejl
-- per dygn av alla slag. Dygnet är UTC, som mejltjänstens gräns.
create function public.forummejl_ta(p_user uuid, p_thread uuid, p_post uuid, p_tak int, p_tak_alla int)
returns table (resultat text, epost text, logg uuid)
language plpgsql security definer set search_path = '' as $$
declare
  r public.forum_mejl%rowtype;
  v_epost text; v_logg uuid; v_forum int; v_alla int;
  v_dygn timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  perform pg_advisory_xact_lock(hashtext('forummejl_ta'));
  if exists (select 1 from public.mejlval m where m.user_id = p_user and not m.forumsvar) then
    return query select 'avstangt'::text, null::text, null::uuid; return;
  end if;
  select * into r from public.forum_mejl f where f.user_id = p_user and f.thread_id = p_thread;
  if r.avstangd_at is not null then
    return query select 'avstangt'::text, null::text, null::uuid; return;
  end if;
  if r.mejlad_at is not null and (r.sedd_at is null or r.sedd_at <= r.mejlad_at) then
    return query select 'redan'::text, null::text, null::uuid; return;
  end if;
  select lower(u.email) into v_epost from auth.users u
   where u.id = p_user and u.email_confirmed_at is not null and u.deleted_at is null
     and (u.banned_until is null or u.banned_until < now());
  if coalesce(v_epost, '') = '' then
    return query select 'ingen_adress'::text, null::text, null::uuid; return;
  end if;
  if exists (select 1 from public.email_unsubscribes e where lower(e.email) = v_epost) then
    return query select 'avregistrerad'::text, null::text, null::uuid; return;
  end if;
  select count(*) filter (where l.template = 'forum_svar'), count(*) into v_forum, v_alla
    from public.email_log l where l.sent_at >= v_dygn and l.error is null;
  if v_forum >= p_tak or v_alla >= p_tak_alla then
    insert into public.forum_mejl as f (user_id, thread_id, vantar_post, vantar_sedan)
      values (p_user, p_thread, p_post, now())
      on conflict (user_id, thread_id) do update
        set vantar_post = coalesce(f.vantar_post, excluded.vantar_post),
            vantar_sedan = case when f.vantar_post is null then excluded.vantar_sedan else f.vantar_sedan end;
    return query select 'vantar'::text, null::text, null::uuid; return;
  end if;
  insert into public.forum_mejl as f (user_id, thread_id, mejlad_at) values (p_user, p_thread, clock_timestamp())
    on conflict (user_id, thread_id) do update
      set mejlad_at = excluded.mejlad_at, vantar_post = null, vantar_sedan = null;
  insert into public.email_log (email, template, user_id) values (v_epost, 'forum_svar', p_user) returning id into v_logg;
  return query select 'skicka'::text, v_epost, v_logg;
end $$;

-- Mejltjänsten svarade nej: platsen lämnas tillbaka och svaret får vänta till nästa dags körning.
create function public.forummejl_misslyckades(p_user uuid, p_thread uuid, p_post uuid, p_logg uuid, p_fel text)
returns void language sql security definer set search_path = '' as $$
  update public.email_log set error = left(coalesce(p_fel, 'okänt fel'), 300) where id = p_logg;
  update public.forum_mejl set mejlad_at = null, vantar_post = p_post, vantar_sedan = now()
   where user_id = p_user and thread_id = p_thread;
$$;

-- Personen har öppnat diskussionen: nästa svar får ge ett nytt mejl. Skapar aldrig någon rad.
create function public.forummejl_sedd(p_user uuid, p_thread uuid)
returns void language sql security definer set search_path = '' as $$
  update public.forum_mejl set sedd_at = clock_timestamp(), vantar_post = null, vantar_sedan = null
   where user_id = p_user and thread_id = p_thread and (mejlad_at is not null or vantar_post is not null);
$$;

-- På eller av. Utan p_thread gäller det alla svar i forumet, annars bara den diskussionen.
create function public.forummejl_val(p_user uuid, p_thread uuid, p_pa boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_thread is null then
    insert into public.mejlval (user_id, forumsvar) values (p_user, p_pa)
      on conflict (user_id) do update set forumsvar = excluded.forumsvar, andrad_at = now();
    if not p_pa then
      update public.forum_mejl set vantar_post = null, vantar_sedan = null where user_id = p_user;
    end if;
  elsif p_pa then
    update public.forum_mejl set avstangd_at = null where user_id = p_user and thread_id = p_thread;
  else
    insert into public.forum_mejl (user_id, thread_id, avstangd_at) values (p_user, p_thread, now())
      on conflict (user_id, thread_id) do update set avstangd_at = now(), vantar_post = null, vantar_sedan = null;
  end if;
end $$;

create function public.forummejl_pa(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.mejlval where user_id = p_user and not forumsvar);
$$;

-- De som väntar sedan taket nåddes, äldst först. Svar äldre än tre dygn är ingen nyhet längre.
create function public.forummejl_ko(p_max int)
returns table (user_id uuid, thread_id uuid, post_id uuid)
language sql stable security definer set search_path = '' as $$
  select f.user_id, f.thread_id, f.vantar_post from public.forum_mejl f
   where f.vantar_post is not null and f.avstangd_at is null and f.vantar_sedan > now() - interval '3 days'
   order by f.vantar_sedan limit p_max;
$$;

-- Ett svar i kön som har tagits bort ska inte blockera nästa svar.
create function public.forummejl_slapp(p_user uuid, p_thread uuid)
returns void language sql security definer set search_path = '' as $$
  update public.forum_mejl set vantar_post = null, vantar_sedan = null
   where user_id = p_user and thread_id = p_thread;
$$;

revoke all on function
  public.forummejl_ta(uuid, uuid, uuid, int, int), public.forummejl_misslyckades(uuid, uuid, uuid, uuid, text),
  public.forummejl_sedd(uuid, uuid), public.forummejl_val(uuid, uuid, boolean), public.forummejl_pa(uuid),
  public.forummejl_ko(int), public.forummejl_slapp(uuid, uuid) from public, anon, authenticated;
grant execute on function
  public.forummejl_ta(uuid, uuid, uuid, int, int), public.forummejl_misslyckades(uuid, uuid, uuid, uuid, text),
  public.forummejl_sedd(uuid, uuid), public.forummejl_val(uuid, uuid, boolean), public.forummejl_pa(uuid),
  public.forummejl_ko(int), public.forummejl_slapp(uuid, uuid) to service_role;

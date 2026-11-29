-- FÅR INTE KÖRAS UTAN TOMS JA. Skriven 2026-11-29 i granskningen, inte körd.
--
-- Granskningskort f946efef. De fyra främmande nycklarna created_by i
-- team_activity, team_projects, team_prompts och team_tasks pekar på
-- public.users(id) utan on delete. När ett teamkonto raderas stoppar de
-- borttagningen av users-raden, och då misslyckas hela kontoraderingen.
-- Här ändras de till on delete set null, så att teamets poster ligger kvar
-- utan skapare.
--
-- Kontrollerat i databasen 2026-11-29 (pg_constraint och information_schema):
--   team_activity_created_by_fkey  FOREIGN KEY (created_by) REFERENCES users(id)
--   team_projects_created_by_fkey  FOREIGN KEY (created_by) REFERENCES users(id)
--   team_prompts_created_by_fkey   FOREIGN KEY (created_by) REFERENCES users(id)
--   team_tasks_created_by_fkey     FOREIGN KEY (created_by) REFERENCES users(id)
-- created_by är redan nullbar i alla fyra tabellerna, så ingen drop not null
-- behövs. Inga data ändras när migrationen körs.
--
-- Återställning: kör samma block med "references public.users(id)" utan
-- "on delete set null".

begin;

alter table public.team_activity
  drop constraint if exists team_activity_created_by_fkey,
  add constraint team_activity_created_by_fkey
    foreign key (created_by) references public.users(id) on delete set null;

alter table public.team_projects
  drop constraint if exists team_projects_created_by_fkey,
  add constraint team_projects_created_by_fkey
    foreign key (created_by) references public.users(id) on delete set null;

alter table public.team_prompts
  drop constraint if exists team_prompts_created_by_fkey,
  add constraint team_prompts_created_by_fkey
    foreign key (created_by) references public.users(id) on delete set null;

alter table public.team_tasks
  drop constraint if exists team_tasks_created_by_fkey,
  add constraint team_tasks_created_by_fkey
    foreign key (created_by) references public.users(id) on delete set null;

commit;

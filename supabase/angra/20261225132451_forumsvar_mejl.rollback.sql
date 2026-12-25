-- Ångrar forumsvar-mejl.sql. Stäng av flödet först (ta bort forum_svar ur EMAIL_AUTOMATIK).
-- Det som försvinner: vem som har stängt av mejlen. Inget i forumet och inget i mejlloggen ändras.
begin;
drop function public.forummejl_ta(uuid, uuid, uuid, int, int);
drop function public.forummejl_misslyckades(uuid, uuid, uuid, uuid, text);
drop function public.forummejl_sedd(uuid, uuid);
drop function public.forummejl_val(uuid, uuid, boolean);
drop function public.forummejl_pa(uuid);
drop function public.forummejl_ko(int);
drop function public.forummejl_slapp(uuid, uuid);
drop table public.forum_mejl;
drop table public.mejlval;
commit;

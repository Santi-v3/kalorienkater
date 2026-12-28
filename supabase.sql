-- Kalorienkater: Datenbank. Im SQL Editor eines neuen Supabase-Projekts einmal ausführen.
-- Jedes Konto hat seine eigenen Dokumente; niemand sonst kann sie über die App lesen.

create table public.docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  col text not null constraint docs_col_check check (col in ('profile', 'entries', 'foods', 'weights', 'moves')),
  id text not null constraint docs_id_check check (length(id) between 1 and 64),
  data jsonb not null constraint docs_size_check check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, col, id)
);
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
create policy "Nur eigene Daten" on public.docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Eigenes Konto samt allen Daten löschen
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Foto-Erkennung: höchstens 40 Fotos je Konto und Tag. Gezählt wird nur die Anzahl.
create table public.photo_counts (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n int not null default 1,
  primary key (user_id, day)
);
alter table public.photo_counts enable row level security;
revoke all on public.photo_counts from anon, authenticated;

create function public.may_scan() returns boolean
language plpgsql security definer set search_path = '' as $$
declare used int; me uuid := (select auth.uid());
begin
  if me is null then raise exception 'nicht angemeldet' using errcode = '42501'; end if;
  insert into public.photo_counts as c (user_id, day) values (me, current_date)
    on conflict (user_id, day) do update set n = c.n + 1 returning n into used;
  return used <= 40;
end $$;
revoke all on function public.may_scan() from public, anon;
grant execute on function public.may_scan() to authenticated;

-- Admin-Bereich: Konten und Zahlen, nie Essen oder Gewicht. Admin wird man nur hier, einmalig:
--   insert into public.admins select id from auth.users where email = 'DEINE ADRESSE';
create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to service_role; -- für die Funktion reset-link

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nur für den Admin' using errcode = '42501'; end if;
  return jsonb_build_object(
    'dbBytes', (select sum(pg_catalog.pg_database_size(oid)) from pg_catalog.pg_database),
    'photosToday', (select coalesce(sum(n), 0) from public.photo_counts where day = current_date),
    'entries', (select count(*) from public.docs where col = 'entries'),
    'accounts', (select coalesce(jsonb_agg(a order by a.seen desc nulls last), '[]') from (
      select u.email, left(coalesce(u.raw_user_meta_data ->> 'name', ''), 40) as name, u.created_at as joined,
        greatest(u.last_sign_in_at, (select max(greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'utc')) from auth.sessions s where s.user_id = u.id)) as seen
      from auth.users u) a));
end $$;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- Problem oder Wunsch melden: Jede Person sieht nur die eigenen Meldungen, der Admin alle
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea', 'question')),
  message text not null check (char_length(message) between 5 and 2000),
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 2000),
  status text not null default 'open' check (status in ('open', 'working', 'done', 'declined')),
  answer text not null default '' check (char_length(answer) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index feedback_user_idx on public.feedback (user_id, created_at);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
grant insert (kind, message, details) on public.feedback to authenticated;

create function public.may_report() returns boolean -- höchstens 20 Meldungen am Tag
language sql stable security definer set search_path = '' as $$
  select count(*) < 20 from public.feedback where user_id = (select auth.uid()) and created_at > now() - interval '1 day';
$$;
create policy "Eigene Meldungen lesen" on public.feedback for select to authenticated using (user_id = (select auth.uid()));
create policy "Eigene Meldungen schreiben" on public.feedback for insert to authenticated with check (user_id = (select auth.uid()) and (select public.may_report()));

create function public.admin_feedback() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nur für den Admin' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(x), '[]') from (
    select f.id, f.kind, f.message, f.details, f.status, f.answer, f.created_at, left(coalesce(u.raw_user_meta_data ->> 'name', ''), 40) as name
    from public.feedback f join auth.users u on u.id = f.user_id
    order by f.status in ('open', 'working') desc, f.created_at desc limit 100) x);
end $$;
create function public.admin_answer(p_id uuid, p_status text, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'nur für den Admin' using errcode = '42501'; end if;
  update public.feedback set status = p_status, answer = left(coalesce(p_answer, ''), 2000), updated_at = now() where id = p_id;
end $$;
revoke all on function public.may_report() from public, anon;
revoke all on function public.admin_feedback() from public, anon;
revoke all on function public.admin_answer(uuid, text, text) from public, anon;
grant execute on function public.may_report() to authenticated;
grant execute on function public.admin_feedback() to authenticated;
grant execute on function public.admin_answer(uuid, text, text) to authenticated;

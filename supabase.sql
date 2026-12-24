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

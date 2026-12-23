begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  role text not null check (role in ('coach','athlete'))
);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  athlete_id uuid unique references public.profiles(id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 120),
  goal text not null check (length(goal) <= 300),
  invite uuid not null unique default gen_random_uuid(),
  created timestamptz not null default now()
);
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  root_id uuid,
  title text not null,
  weeks int not null check (weeks between 1 and 52),
  start date not null,
  days jsonb not null,
  created timestamptz not null default now(),
  unique (id, client_id)
);
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  program_id uuid not null,
  date date not null,
  day text not null,
  week int not null check (week between 1 and 52),
  snapshot jsonb not null,
  notes text not null default '' check (length(notes) <= 2000),
  created timestamptz not null default now(),
  foreign key (program_id, client_id) references public.programs(id, client_id) on delete cascade
);
create table public.sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  exercise text not null,
  exercise_index int not null,
  set_number int not null check (set_number between 1 and 20),
  kg numeric not null check (kg between 0 and 1500),
  reps int not null check (reps between 1 and 200),
  rir int check (rir between 0 and 10),
  unique (session_id, exercise_index, set_number)
);
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  category text not null,
  body text not null,
  tip text not null,
  video text not null default '',
  images jsonb not null default '[]',
  revision int not null default 1
);
create index on public.clients(coach_id);
create index on public.programs(client_id);
create index on public.sessions(client_id);
create index on public.exercises(coach_id);

create function public.is_coach() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'coach') $$;

create function public.owns_client(c uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.clients where id = c and coach_id = auth.uid()) $$;

create function public.can_access(c uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.clients where id = c and (coach_id = auth.uid() or athlete_id = auth.uid())) $$;

create function public.onboard(p_name text, p_role text, p_code uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into public.profiles(id, name, role) values (auth.uid(), trim(p_name), p_role);
  if p_role = 'athlete' then
    update public.clients set athlete_id = auth.uid() where invite = p_code and athlete_id is null;
    if not found then raise exception 'Código inválido o ya utilizado'; end if;
  end if;
end $$;

create function public.save_session(p_id uuid, p_client uuid, p_program uuid, p_date date,
  p_day text, p_week int, p_snapshot jsonb, p_notes text, p_sets jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if exists(select 1 from public.sessions where id = p_id) then return; end if;
  if coalesce(jsonb_array_length(p_sets), 0) not between 1 and 600 then raise exception 'Registra al menos una serie'; end if;
  insert into public.sessions(id, client_id, program_id, date, day, week, snapshot, notes)
  values (p_id, p_client, p_program, p_date, p_day, p_week, p_snapshot, coalesce(p_notes, ''));
  insert into public.sets(session_id, exercise, exercise_index, set_number, kg, reps, rir)
  select p_id, x.exercise, x.exercise_index, x.set_number, x.kg, x.reps, x.rir
  from jsonb_to_recordset(p_sets) as x(exercise text, exercise_index int, set_number int, kg numeric, reps int, rir int);
end $$;

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.programs enable row level security;
alter table public.sessions enable row level security;
alter table public.sets enable row level security;
alter table public.exercises enable row level security;

revoke all on public.profiles, public.clients, public.programs, public.sessions, public.sets, public.exercises from anon, authenticated;
grant select, update (name) on public.profiles to authenticated;
grant select, delete, insert (name, goal), update (name, goal) on public.clients to authenticated;
grant select, insert, delete on public.programs to authenticated;
grant select, insert, delete, update (date, notes) on public.sessions to authenticated;
grant select, insert, delete, update (kg, reps, rir) on public.sets to authenticated;
grant select, insert, update, delete on public.exercises to authenticated;

create policy ver_perfil on public.profiles for select to authenticated using (id = auth.uid());
create policy editar_perfil on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy ver on public.clients for select to authenticated using (coach_id = auth.uid() or athlete_id = auth.uid());
create policy crear on public.clients for insert to authenticated with check (coach_id = auth.uid() and public.is_coach());
create policy editar on public.clients for update to authenticated using (coach_id = auth.uid()) with check (coach_id = auth.uid());
create policy borrar on public.clients for delete to authenticated using (coach_id = auth.uid());

create policy ver on public.programs for select to authenticated using (public.can_access(client_id));
create policy crear on public.programs for insert to authenticated with check (public.owns_client(client_id));
create policy borrar on public.programs for delete to authenticated using (public.owns_client(client_id));

create policy todo on public.sessions for all to authenticated using (public.can_access(client_id)) with check (public.can_access(client_id));

create policy todo on public.sets for all to authenticated
using (exists(select 1 from public.sessions s where s.id = session_id))
with check (exists(select 1 from public.sessions s where s.id = session_id));

create policy propios on public.exercises for all to authenticated
using (coach_id = auth.uid()) with check (coach_id = auth.uid() and public.is_coach());

revoke execute on function public.is_coach(), public.owns_client(uuid), public.can_access(uuid),
  public.onboard(text,text,uuid), public.save_session(uuid,uuid,uuid,date,text,int,jsonb,text,jsonb) from public, anon;
grant execute on function public.is_coach(), public.owns_client(uuid), public.can_access(uuid),
  public.onboard(text,text,uuid), public.save_session(uuid,uuid,uuid,date,text,int,jsonb,text,jsonb) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 26214400, array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);

create policy media_subir on storage.objects for insert to authenticated
with check (bucket_id = 'media' and public.is_coach() and (storage.foldername(name))[1] = auth.uid()::text);

create policy media_borrar on storage.objects for delete to authenticated
using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy media_ver on storage.objects for select to authenticated
using (bucket_id = 'media' and (
  (storage.foldername(name))[1] = auth.uid()::text
  or exists(select 1 from public.programs p join public.clients c on c.id = p.client_id
            where c.athlete_id = auth.uid()
              and c.coach_id::text = (storage.foldername(objects.name))[1]
              and position(objects.name in p.days::text) > 0)
));

commit;

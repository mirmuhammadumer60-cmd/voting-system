create table if not exists public.projects (
  slug text primary key,
  title text not null,
  subject text not null default 'Other',
  campus text not null default 'Boys campus',
  description text not null,
  category text not null,
  team text not null,
  emoji text not null,
  color text not null,
  initials text not null,
  display_order integer not null,
  is_active boolean not null default true
);

alter table public.projects
  add column if not exists subject text not null default 'Other';
alter table public.projects
  add column if not exists campus text not null default 'Boys campus';

alter table public.projects
  alter column description set default '',
  alter column category set default '',
  alter column team set default '',
  alter column emoji set default '',
  alter column color set default '',
  alter column initials set default '';

alter table public.projects
  drop constraint if exists projects_subject_check;
alter table public.projects
  add constraint projects_subject_check
  check (subject in ('Computer', 'Science', 'Maths', 'Other'));
alter table public.projects
  drop constraint if exists projects_campus_check;
alter table public.projects
  add constraint projects_campus_check
  check (campus in ('Boys campus', 'Olevels Campus'));

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.student_profiles (
  gr_number text primary key,
  student_name text not null,
  updated_at timestamptz not null default now(),
  constraint student_profiles_gr_number_normalized
    check (gr_number = upper(btrim(gr_number)) and gr_number ~ '^[A-Z0-9-]{1,32}$'),
  constraint student_profiles_name_valid
    check (student_name = btrim(student_name) and length(student_name) between 1 and 100)
);

create table if not exists public.votes (
  gr_number text not null,
  project_slug text not null references public.projects (slug),
  primary key (gr_number, project_slug)
);

create index if not exists votes_project_slug_idx on public.votes (project_slug);

drop function if exists public.submit_vote(text, text[]);

alter table public.votes
  drop constraint if exists votes_gr_number_fkey;

drop table if exists public.ballots;
drop table if exists public.student_voters;

insert into public.projects (
  slug, title, subject, campus, description, category, team, emoji, color, initials, display_order
) values
  ('greensteps', 'GreenSteps', 'Science', 'Boys campus', 'A smarter way to sort waste and keep our campus clean.', 'Sustainability', 'Grade 8 · Team 04', '🌱', 'mint', 'GS', 1),
  ('studybuddy', 'Study Buddy', 'Maths', 'Olevels Campus', 'Students helping students learn, one question at a time.', 'Learning', 'Grade 9 · Team 02', '📚', 'lavender', 'SB', 2),
  ('hydrohero', 'Hydro Hero', 'Science', 'Boys campus', 'Save every drop with a simple water-use monitor.', 'Innovation', 'Grade 7 · Team 06', '💧', 'blue', 'HH', 3),
  ('mindfulmoments', 'Mindful Moments', 'Other', 'Olevels Campus', 'Little daily habits for a calmer, happier school day.', 'Wellbeing', 'Grade 10 · Team 01', '☀️', 'peach', 'MM', 4),
  ('brightbite', 'Bright Bite', 'Maths', 'Boys campus', 'Making healthy, delicious snacks easier to find.', 'Wellbeing', 'Grade 8 · Team 03', '🍊', 'yellow', 'BB', 5),
  ('safesteps', 'SafeSteps', 'Computer', 'Olevels Campus', 'A student-made guide to getting around campus safely.', 'Community', 'Grade 9 · Team 05', '🧭', 'pink', 'SS', 6)
on conflict (slug) do nothing;

update public.projects
  set subject = case slug
        when 'greensteps' then 'Science'
        when 'studybuddy' then 'Maths'
        when 'hydrohero' then 'Science'
        when 'mindfulmoments' then 'Other'
        when 'brightbite' then 'Maths'
        when 'safesteps' then 'Computer'
        else subject
      end,
      campus = case slug
        when 'greensteps' then 'Boys campus'
        when 'studybuddy' then 'Olevels Campus'
        when 'hydrohero' then 'Boys campus'
        when 'mindfulmoments' then 'Olevels Campus'
        when 'brightbite' then 'Boys campus'
        when 'safesteps' then 'Olevels Campus'
        else campus
      end
  where slug in ('greensteps', 'studybuddy', 'hydrohero', 'mindfulmoments', 'brightbite', 'safesteps');

alter table public.projects enable row level security;
alter table public.votes enable row level security;
alter table public.admin_users enable row level security;
alter table public.student_profiles enable row level security;

revoke all on table public.projects, public.votes
  from anon, authenticated;
revoke all on table public.admin_users from anon, authenticated;
revoke all on table public.student_profiles from anon, authenticated;
grant select on table public.projects to anon, authenticated;

drop policy if exists "Anyone can read active projects" on public.projects;
create policy "Anyone can read active projects"
  on public.projects
  for select
  to anon, authenticated
  using (is_active);

create or replace function public.get_project_votes(p_gr_number text)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gr_number text;
  v_project_slugs text[];
begin
  v_gr_number := pg_catalog.upper(pg_catalog.btrim(p_gr_number));

  if v_gr_number is null or v_gr_number !~ '^[A-Z0-9-]{1,32}$' then
    raise exception 'Enter a valid student GR number.';
  end if;

  select coalesce(
    pg_catalog.array_agg(project_slug order by project_slug),
    array[]::text[]
  )
    into v_project_slugs
    from public.votes
    where gr_number = v_gr_number;

  return v_project_slugs;
end;
$$;

create or replace function public.set_project_vote(
  p_gr_number text,
  p_project_slug text,
  p_voted boolean
)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gr_number text;
  v_vote_count integer;
  v_project_slugs text[];
begin
  v_gr_number := pg_catalog.upper(pg_catalog.btrim(p_gr_number));

  if v_gr_number is null or v_gr_number !~ '^[A-Z0-9-]{1,32}$' then
    raise exception 'Enter a valid student GR number.';
  end if;

  if p_voted is null then
    raise exception 'Choose whether to vote or unvote the project.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_gr_number));

  if p_voted then
    if not exists (
      select 1
        from public.projects
        where slug = p_project_slug
          and is_active
    ) then
      raise exception 'Project is not available.';
    end if;

    if not exists (
      select 1
        from public.votes
        where gr_number = v_gr_number
          and project_slug = p_project_slug
    ) then
      select pg_catalog.count(*)::integer
        into v_vote_count
        from public.votes
        where gr_number = v_gr_number;

      if v_vote_count >= 3 then
        raise exception 'You can vote for up to three projects.';
      end if;

      insert into public.votes (gr_number, project_slug)
        values (v_gr_number, p_project_slug)
        on conflict (gr_number, project_slug) do nothing;
    end if;
  else
    delete from public.votes
      where gr_number = v_gr_number
        and project_slug = p_project_slug;
  end if;

  select coalesce(
    pg_catalog.array_agg(project_slug order by project_slug),
    array[]::text[]
  )
    into v_project_slugs
    from public.votes
    where gr_number = v_gr_number;

  return v_project_slugs;
end;
$$;

revoke all on function public.get_project_votes(text) from public;
revoke all on function public.set_project_vote(text, text, boolean) from public;
grant execute on function public.get_project_votes(text) to anon, authenticated;
grant execute on function public.set_project_vote(text, text, boolean) to anon, authenticated;

create or replace function public.save_student_name(
  p_gr_number text,
  p_student_name text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gr_number text;
  v_student_name text;
begin
  v_gr_number := pg_catalog.upper(pg_catalog.btrim(p_gr_number));
  v_student_name := pg_catalog.btrim(p_student_name);

  if v_gr_number is null or v_gr_number !~ '^[A-Z0-9-]{1,32}$' then
    raise exception 'Enter a valid student GR number.';
  end if;

  if v_student_name is null or v_student_name = '' or pg_catalog.length(v_student_name) > 100 then
    raise exception 'Student name must be between 1 and 100 characters.';
  end if;

  insert into public.student_profiles (gr_number, student_name, updated_at)
    values (v_gr_number, v_student_name, pg_catalog.now())
    on conflict (gr_number) do update
      set student_name = excluded.student_name,
          updated_at = excluded.updated_at;

  return v_student_name;
end;
$$;

revoke all on function public.save_student_name(text, text) from public;
grant execute on function public.save_student_name(text, text) to anon, authenticated;

drop function if exists public.get_admin_vote_counts();

create function public.get_admin_vote_counts()
returns table (
  project_slug text,
  project_title text,
  project_subject text,
  project_campus text,
  vote_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1
      from public.admin_users
      where user_id = auth.uid()
  ) then
    raise exception 'Admin access required.';
  end if;

  return query
    select p.slug, p.title, p.subject, p.campus, pg_catalog.count(v.gr_number)::bigint
      from public.projects as p
      left join public.votes as v on v.project_slug = p.slug
      where p.is_active
      group by p.slug, p.title, p.subject, p.campus
      order by p.campus, p.subject, p.title;
end;
$$;

drop function if exists public.admin_add_project(text, text);
drop function if exists public.admin_add_project(text, text, text);

create function public.admin_add_project(
  p_title text,
  p_subject text,
  p_campus text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_slug_base text;
  v_slug text;
  v_suffix integer := 2;
  v_display_order integer;
begin
  if auth.uid() is null or not exists (
    select 1
      from public.admin_users
      where user_id = auth.uid()
  ) then
    raise exception 'Admin access required.';
  end if;

  v_title := pg_catalog.btrim(p_title);
  if v_title is null or v_title = '' or pg_catalog.length(v_title) > 120 then
    raise exception 'Project title must be between 1 and 120 characters.';
  end if;

  if p_subject is null or p_subject not in ('Computer', 'Science', 'Maths', 'Other') then
    raise exception 'Choose a valid project subject.';
  end if;

  if p_campus is null or p_campus not in ('Boys campus', 'Olevels Campus') then
    raise exception 'Choose a valid project campus.';
  end if;

  v_slug_base := pg_catalog.btrim(
    pg_catalog.lower(pg_catalog.regexp_replace(v_title, '[^a-zA-Z0-9]+', '-', 'g')),
    '-'
  );
  if v_slug_base = '' then
    v_slug_base := 'project';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('admin-project-slugs')
  );

  v_slug := v_slug_base;
  while exists (select 1 from public.projects where slug = v_slug) loop
    v_slug := v_slug_base || '-' || v_suffix::text;
    v_suffix := v_suffix + 1;
  end loop;

  select coalesce(pg_catalog.max(display_order), 0) + 1
    into v_display_order
    from public.projects;

  insert into public.projects (slug, title, subject, campus, display_order)
    values (v_slug, v_title, p_subject, p_campus, v_display_order);

  return v_slug;
end;
$$;

revoke all on function public.get_admin_vote_counts() from public, anon, authenticated;
revoke all on function public.admin_add_project(text, text, text) from public, anon, authenticated;
grant execute on function public.get_admin_vote_counts() to authenticated;
grant execute on function public.admin_add_project(text, text, text) to authenticated;

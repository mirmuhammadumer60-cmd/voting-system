create table if not exists public.projects (
  slug text primary key,
  title text not null,
  description text not null,
  category text not null,
  team text not null,
  emoji text not null,
  color text not null,
  initials text not null,
  display_order integer not null,
  is_active boolean not null default true
);

create table if not exists public.student_voters (
  gr_number text primary key,
  created_at timestamptz not null default now(),
  constraint student_voters_gr_number_normalized
    check (gr_number = upper(btrim(gr_number)) and gr_number ~ '^[A-Z0-9-]{1,32}$')
);

create table if not exists public.ballots (
  gr_number text primary key references public.student_voters (gr_number),
  submitted_at timestamptz not null default now()
);

create table if not exists public.votes (
  gr_number text not null references public.ballots (gr_number),
  project_slug text not null references public.projects (slug),
  primary key (gr_number, project_slug)
);

insert into public.projects (
  slug, title, description, category, team, emoji, color, initials, display_order
) values
  ('greensteps', 'GreenSteps', 'A smarter way to sort waste and keep our campus clean.', 'Sustainability', 'Grade 8 · Team 04', '🌱', 'mint', 'GS', 1),
  ('studybuddy', 'Study Buddy', 'Students helping students learn, one question at a time.', 'Learning', 'Grade 9 · Team 02', '📚', 'lavender', 'SB', 2),
  ('hydrohero', 'Hydro Hero', 'Save every drop with a simple water-use monitor.', 'Innovation', 'Grade 7 · Team 06', '💧', 'blue', 'HH', 3),
  ('mindfulmoments', 'Mindful Moments', 'Little daily habits for a calmer, happier school day.', 'Wellbeing', 'Grade 10 · Team 01', '☀️', 'peach', 'MM', 4),
  ('brightbite', 'Bright Bite', 'Making healthy, delicious snacks easier to find.', 'Wellbeing', 'Grade 8 · Team 03', '🍊', 'yellow', 'BB', 5),
  ('safesteps', 'SafeSteps', 'A student-made guide to getting around campus safely.', 'Community', 'Grade 9 · Team 05', '🧭', 'pink', 'SS', 6)
on conflict (slug) do nothing;

alter table public.projects enable row level security;
alter table public.student_voters enable row level security;
alter table public.ballots enable row level security;
alter table public.votes enable row level security;

revoke all on table public.projects, public.student_voters, public.ballots, public.votes
  from anon, authenticated;
grant select on table public.projects to anon, authenticated;

drop policy if exists "Anyone can read active projects" on public.projects;
create policy "Anyone can read active projects"
  on public.projects
  for select
  to anon, authenticated
  using (is_active);

create or replace function public.submit_vote(
  p_gr_number text,
  p_project_slugs text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gr_number text;
  v_unique_project_count integer;
  v_active_project_count integer;
begin
  v_gr_number := pg_catalog.upper(pg_catalog.btrim(p_gr_number));

  if v_gr_number is null or v_gr_number !~ '^[A-Z0-9-]{1,32}$' then
    raise exception 'Enter a valid student GR number.';
  end if;

  if p_project_slugs is null
    or pg_catalog.cardinality(p_project_slugs) < 1
    or pg_catalog.cardinality(p_project_slugs) > 3 then
    raise exception 'Select between one and three projects.';
  end if;

  select pg_catalog.count(distinct selected.slug)::integer
    into v_unique_project_count
    from pg_catalog.unnest(p_project_slugs) as selected(slug);

  if v_unique_project_count <> pg_catalog.cardinality(p_project_slugs) then
    raise exception 'Each selected project must be unique.';
  end if;

  if not exists (
    select 1
      from public.student_voters
      where gr_number = v_gr_number
  ) then
    raise exception 'Student GR number is not on the voter list.';
  end if;

  select pg_catalog.count(*)::integer
    into v_active_project_count
    from public.projects
    where slug = any(p_project_slugs)
      and is_active;

  if v_active_project_count <> v_unique_project_count then
    raise exception 'One or more selected projects are unavailable.';
  end if;

  insert into public.ballots (gr_number)
    values (v_gr_number)
    on conflict (gr_number) do nothing;

  if not found then
    raise exception 'This student has already voted.';
  end if;

  insert into public.votes (gr_number, project_slug)
    select v_gr_number, selected.slug
      from pg_catalog.unnest(p_project_slugs) as selected(slug);
end;
$$;

revoke all on function public.submit_vote(text, text[]) from public;
grant execute on function public.submit_vote(text, text[]) to anon, authenticated;

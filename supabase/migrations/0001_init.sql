-- Emberly Health & Wellness: households, shared recipes, meal plan, groceries.
-- Run in the Supabase SQL editor (or `supabase db push`).

create extension if not exists pgcrypto;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  contact text not null check (char_length(contact) between 1 and 120),
  invited_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  minutes int,
  tag text,
  base_servings int not null default 2 check (base_servings > 0),
  ingredients jsonb not null default '[]',   -- [{name, qty, unit, aisle}]
  swaps text[] not null default '{}',
  pair text,
  freeze text,
  tools text[] not null default '{}',
  added_by text,
  created_at timestamptz not null default now()
);

create table public.plan_entries (
  household_id uuid not null references public.households(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6), -- 0 = Monday
  title text not null,
  recipe_id uuid references public.recipes(id) on delete set null,
  cook text not null default 'Anyone',
  updated_at timestamptz not null default now(),
  primary key (household_id, weekday)
);

create table public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  qty numeric,
  unit text not null default '',
  aisle text not null default 'Other',
  source text,
  checked_by text,
  created_at timestamptz not null default now()
);

create index on public.household_members (user_id);
create index on public.recipes (household_id);
create index on public.grocery_items (household_id);

-- Membership check used by every policy. security definer avoids recursive RLS.
create or replace function public.is_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = hid and user_id = auth.uid());
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.invites enable row level security;
alter table public.recipes enable row level security;
alter table public.plan_entries enable row level security;
alter table public.grocery_items enable row level security;

create policy "members read household" on public.households for select using (public.is_member(id));
create policy "members update household" on public.households for update using (public.is_member(id));

create policy "members read members" on public.household_members for select using (public.is_member(household_id));
create policy "leave household" on public.household_members for delete using (user_id = auth.uid());

create policy "members all invites" on public.invites for all
  using (public.is_member(household_id)) with check (public.is_member(household_id) and invited_by = auth.uid());
create policy "members all recipes" on public.recipes for all
  using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members all plan" on public.plan_entries for all
  using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members all groceries" on public.grocery_items for all
  using (public.is_member(household_id)) with check (public.is_member(household_id));

-- Create a household and make the caller its owner.
create or replace function public.create_household(p_name text, p_display_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h households; code text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  loop
    code := 'EMB-' || upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
    exit when not exists (select 1 from households where invite_code = code);
  end loop;
  insert into households (name, invite_code, created_by) values (p_name, code, auth.uid()) returning * into h;
  insert into household_members (household_id, user_id, display_name, role) values (h.id, auth.uid(), p_display_name, 'owner');
  return h;
end $$;

-- Join with an invite code.
create or replace function public.join_household(p_code text, p_display_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into h from households where invite_code = upper(trim(p_code));
  if h.id is null then raise exception 'invalid invite code'; end if;
  insert into household_members (household_id, user_id, display_name)
    values (h.id, auth.uid(), p_display_name) on conflict do nothing;
  return h;
end $$;

grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;

-- Live sync between phones.
alter publication supabase_realtime add table public.household_members, public.recipes, public.plan_entries, public.grocery_items;

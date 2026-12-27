begin;

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    username text not null,
    avatar_url text,
    leaderboard_opt_in boolean not null default false,
    created_at timestamptz not null default now()
);

create table public.challenges (
    id integer primary key,
    slug text not null unique,
    title text not null,
    difficulty text not null,
    points integer not null check (points > 0),
    hint text,
    active boolean not null default false
);

create table public.solves (
    user_id uuid references public.profiles(id) on delete cascade,
    challenge_id integer references public.challenges(id),
    solved_at timestamptz not null default now(),
    primary key (user_id, challenge_id)
);

create table public.attempts (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles(id) on delete cascade,
    challenge_id integer not null references public.challenges(id),
    successful boolean not null,
    attempted_at timestamptz not null default now()
);

create index attempts_user_time on public.attempts (user_id, attempted_at desc);

alter table
    public.profiles enable row level security;

alter table
    public.challenges enable row level security;

alter table
    public.solves enable row level security;

alter table
    public.attempts enable row level security;

revoke all on public.profiles,
public.challenges,
public.solves,
public.attempts
from
    public,
    anon,
    authenticated;

grant
select
    on public.profiles,
    public.challenges,
    public.solves to authenticated;

grant
select
,
insert
    on public.solves,
    public.attempts to service_role;

grant
select
    on public.profiles,
    public.challenges to service_role;

create policy own_profile on public.profiles for
select
    to authenticated using (
        id = (
            select
                auth.uid()
        )
    );

create policy active_challenges on public.challenges for
select
    to authenticated using (active);

create policy own_solves on public.solves for
select
    to authenticated using (
        user_id = (
            select
                auth.uid()
        )
    );

-- Only Supabase Auth creates players. Display metadata never grants access.
create function public.create_hunt_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
    insert into public.profiles (id, username, avatar_url)
    values (
        new.id,
        coalesce(nullif(new.raw_user_meta_data ->> 'user_name', ''), 'Explorer'),
        new.raw_user_meta_data ->> 'avatar_url'
    );
    return new;
end;
$$;

revoke execute on function public.create_hunt_profile()
from
    public,
    anon,
    authenticated;

create trigger create_hunt_profile
after
insert
    on auth.users for each row execute function public.create_hunt_profile();

insert into
    public.profiles (id, username, avatar_url)
select
    id,
    coalesce(
        nullif(raw_user_meta_data ->> 'user_name', ''),
        'Explorer'
    ),
    raw_user_meta_data ->> 'avatar_url'
from
    auth.users;

commit;

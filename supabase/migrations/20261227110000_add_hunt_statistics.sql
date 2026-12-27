begin;

-- Only this function sets the clock. Existing profile updates are limited to leaderboard_opt_in.
alter table public.profiles add column hunt_started_at timestamptz;

create function hunt_private.start_hunt()
returns void language sql security definer set search_path = ''
as $$
    update public.profiles
    set hunt_started_at = now()
    where id = auth.uid() and hunt_started_at is null
      and auth.jwt() -> 'app_metadata' ->> 'provider' = 'github'
      and not exists (select 1 from public.solves where user_id = auth.uid());
$$;

create function public.start_hunt()
returns void language sql security invoker set search_path = ''
as $$ select hunt_private.start_hunt() $$;

-- Aggregate progress across players without exposing their identities or individual attempts.
create function hunt_private.statistics()
returns jsonb language sql stable security definer set search_path = ''
as $$
    with me as (
        select id, hunt_started_at from public.profiles
        where id = auth.uid() and auth.jwt() -> 'app_metadata' ->> 'provider' = 'github'
    ), personal as (
        select count(*) as attempts, count(*) filter (where a.successful) as correct,
               min(a.attempted_at) as first_attempt
        from public.attempts a join me on a.user_id = me.id
    ), timing as (
        select me.hunt_started_at, least(
            me.hunt_started_at, personal.first_attempt,
            (select min(requested_at) from public.hint_requests where user_id = me.id),
            (select min(solved_at) from public.solves where user_id = me.id)
        ) as started_at
        from me cross join personal
    ), participants as (
        select challenge_id, user_id from public.attempts
        union
        select challenge_id, user_id from public.solves
    ), results as (
        select c.id, c.title, count(p.user_id) as tried, count(s.user_id) as solved
        from public.challenges c
        left join participants p on p.challenge_id = c.id
        left join public.solves s on s.challenge_id = c.id and s.user_id = p.user_id
        where c.active
        group by c.id, c.title
    )
    select jsonb_build_object(
        'startedAt', started_at,
        'estimated', started_at is distinct from hunt_started_at,
        'asOf', now(),
        'attempts', attempts,
        'correct', correct,
        'missions', coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from results r), '[]'::jsonb)
    ) from timing cross join personal;
$$;

create function public.hunt_statistics()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select hunt_private.statistics() $$;

revoke execute on function hunt_private.start_hunt(), public.start_hunt(),
    hunt_private.statistics(), public.hunt_statistics() from public, anon;
grant execute on function hunt_private.start_hunt(), public.start_hunt(),
    hunt_private.statistics(), public.hunt_statistics() to authenticated;

commit;

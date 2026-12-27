begin;

-- Players can list missions, but only the game function reads answers and hints.
alter table public.challenges add column flag_digest bytea;
revoke select on public.challenges from authenticated;
grant select (id, slug, title, difficulty, points, active) on public.challenges to authenticated;

insert into public.challenges (id, slug, title, difficulty, points, active, hint, flag_digest)
values (
    1, 'forgotten-file', 'The Forgotten File', 'Easy', 50, true,
    'Run cat .classified/memory.log. Read the letters in packet order, starting at 01. Use lowercase inside BIKASH{...}.',
    decode('58aa199c6f313f006542ade49b4c6715f0f4fee37585bc9022a148b13624beeb', 'hex')
);

create table public.hint_requests (
    user_id uuid references public.profiles(id) on delete cascade,
    challenge_id integer references public.challenges(id),
    requested_at timestamptz not null default now(),
    primary key (user_id, challenge_id)
);
alter table public.hint_requests enable row level security;
revoke all on public.hint_requests from public, anon, authenticated;

create schema hunt_private;
revoke all on schema hunt_private from public, anon, authenticated;
grant usage on schema hunt_private to authenticated;

create function hunt_private.play(action text, flag text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
    player uuid := auth.uid();
    mission public.challenges%rowtype;
    correct boolean;
begin
    if player is null or (auth.jwt() -> 'app_metadata' ->> 'provider') is distinct from 'github' then
        raise insufficient_privilege;
    end if;
    if action is null or action not in ('hint', 'submit') or
       (action = 'submit' and (flag is null or flag !~ '^BIKASH\{[A-Za-z0-9_-]{1,120}\}$')) then
        return jsonb_build_object('status', 'invalid');
    end if;

    -- Serialize this player's requests so concurrent guesses share one limit and reward.
    perform 1 from public.profiles where id = player for update;
    if not found then
        raise insufficient_privilege;
    end if;

    select c.* into mission from public.challenges c
    where c.active and not exists (
        select 1 from public.solves s where s.user_id = player and s.challenge_id = c.id
    )
    order by c.id limit 1;

    if not found then
        return jsonb_build_object('status', 'complete');
    end if;

    if action = 'hint' then
        if mission.hint is not null then
            insert into public.hint_requests (user_id, challenge_id)
            values (player, mission.id) on conflict do nothing;
        end if;
        return jsonb_build_object('status', 'hint', 'hint', mission.hint);
    end if;

    if (select count(*) from public.attempts
        where user_id = player and attempted_at > now() - interval '1 minute') >= 5 then
        return jsonb_build_object('status', 'limited');
    end if;

    if mission.flag_digest is null then
        raise exception 'Missing mission answer';
    end if;
    correct := sha256(convert_to(flag, 'UTF8')) = mission.flag_digest;
    insert into public.attempts (user_id, challenge_id, successful)
    values (player, mission.id, correct);
    if not correct then
        return jsonb_build_object('status', 'incorrect');
    end if;

    insert into public.solves (user_id, challenge_id) values (player, mission.id);
    return jsonb_build_object('status', 'solved', 'title', mission.title, 'points', mission.points);
end;
$$;

-- Only expose an invoker function through the Supabase Data API.
create function public.hunt_action(action text, flag text default null)
returns jsonb language sql security invoker set search_path = ''
as $$ select hunt_private.play(action, flag) $$;

revoke execute on function hunt_private.play(text, text), public.hunt_action(text, text) from public, anon;
grant execute on function hunt_private.play(text, text), public.hunt_action(text, text) to authenticated;

-- Check effective privileges, including grants inherited from other roles.
do $$
begin
    assert not has_column_privilege('anon', 'public.challenges', 'flag_digest', 'select');
    assert not has_column_privilege('authenticated', 'public.challenges', 'flag_digest', 'select');
    assert not has_column_privilege('authenticated', 'public.challenges', 'hint', 'select');
    assert not has_function_privilege('anon', 'public.hunt_action(text,text)', 'execute');
end;
$$;

commit;

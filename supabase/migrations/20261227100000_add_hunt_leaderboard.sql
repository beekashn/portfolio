begin;

-- The only editable field on a player profile is its existing opt-in flag.
grant update (leaderboard_opt_in) on public.profiles to authenticated;
create policy own_leaderboard_visibility on public.profiles
    for update to authenticated
    using (id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' ->> 'provider') = 'github')
    with check (id = (select auth.uid()));

-- Rank everyone who opted in before paging. IDs break display ties only.
create function hunt_private.rankings(page_number integer)
returns jsonb language sql stable security definer set search_path = ''
as $$
    with scores as (
        select p.id, p.username, count(c.id) as completed, coalesce(sum(c.points), 0) as xp
        from public.profiles p
        left join public.solves s on s.user_id = p.id
        left join public.challenges c on c.id = s.challenge_id and c.active
        where p.leaderboard_opt_in
        group by p.id
    ), ranked as (
        select username, completed, xp, coalesce(id = auth.uid(), false) as mine,
               rank() over (order by xp desc) as place,
               row_number() over (order by xp desc, lower(username), id) as position
        from scores
    ), bounds as (
        select count(*) as total, greatest(1, (count(*) + 9) / 10) as pages from ranked
    ), selected as (
        select *, least(pages, greatest(1, page_number)) as page from bounds
    )
    select jsonb_build_object(
        'total', total, 'page', page, 'pages', pages,
        'myRank', (select place from ranked where mine),
        'entries', coalesce((
            select jsonb_agg(jsonb_build_object(
                'username', username, 'completed', completed, 'xp', xp, 'rank', place, 'mine', mine
            ) order by position)
            from ranked where position between (page - 1) * 10 + 1 and page * 10
        ), '[]'::jsonb)
    ) from selected;
$$;

create function public.hunt_leaderboard(page_number integer default 1)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select hunt_private.rankings(page_number) $$;

grant usage on schema hunt_private to anon;
revoke execute on function hunt_private.rankings(integer), public.hunt_leaderboard(integer) from public;
grant execute on function hunt_private.rankings(integer), public.hunt_leaderboard(integer) to anon, authenticated;

do $$
begin
    assert not has_function_privilege('anon', 'hunt_private.play(text,text)', 'execute');
    assert not has_column_privilege('anon', 'public.profiles', 'username', 'select');
    assert not has_column_privilege('authenticated', 'public.profiles', 'username', 'update');
    assert not has_column_privilege('authenticated', 'public.solves', 'challenge_id', 'insert');
end;
$$;

commit;

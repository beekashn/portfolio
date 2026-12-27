begin;

-- Ownership comes from the eight solves. Only the equipped state needs storage.
alter table public.profiles add column golden_ping boolean not null default false;
grant update (golden_ping) on public.profiles to authenticated;

-- Combine with the existing owner/GitHub policy, including for direct REST updates.
create policy golden_ping_requires_completion on public.profiles
    as restrictive for update to authenticated
    with check (
        not golden_ping or (
            select count(*) = 8
            from public.solves s
            join public.challenges c on c.id = s.challenge_id
            where s.user_id = (select auth.uid()) and c.active and c.id between 1 and 8
        )
    );

commit;

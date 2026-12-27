begin;

-- Continue from the first unsolved ID. Existing attempts, solves and XP stay intact.
insert into public.challenges (id, slug, title, difficulty, points, active, hint, flag_digest)
values
    (2, 'hidden-message', 'The Hidden Message', 'Easy', 75, true,
     'Read the first letter of every line in shore.txt, top to bottom.',
     decode('5cda6f650d53b82990e4b49dcd814375f5831e167b2ccc06f9061f7c43db5e04', 'hex')),
    (3, 'ghost-in-the-console', 'Ghost in the Console', 'Easy', 100, true,
     'Run ping.echo() here or in the browser console. Keep the letters beside ECHO in arrival order. Ignore STATIC.',
     decode('95817b882c81dff48fe69e5d6e83fa4d5374bebf8ca5e597ca1a888b2b05dc4d', 'hex')),
    (4, 'missing-coordinate', 'The Missing Coordinate', 'Medium', 150, true,
     'In About, remove the decimal points and directions. Take one digit from north, then one from east. Repeat twice more.',
     decode('684828da8cab5b9085e9f60601132cbb0759b3c321d2866c822e9b2e9f472aa0', 'hex')),
    (5, 'project-blackout', 'Project Blackout', 'Medium', 200, true,
     'Expand all four projects. Count letters from 1 in each fuse word. CABLE[3] gives B. Put the letters in fuse order, 01 through 04.',
     decode('741e8c90f34820e0f55c03697a42c4a5108fb93c670b424c9cc4533eec585f03', 'hex')),
    (6, 'broken-timeline', 'The Broken Timeline', 'Hard', 250, true,
     'Start with Software Engineer, then Internship, Engineering, Higher Secondary and School. For each stop choose the letter beside the last digit of its START year. School has just one year.',
     decode('6436b93515895ab917c4290c3f3336309ba798bdcb91cd3ab709ceb8b903e1a8', 'hex')),
    (7, 'last-transmission', 'The Last Transmission', 'Hard', 300, true,
     'Use listen. Start at the rightmost slash-separated group. Keep the marks within each group in their original order. The first letter is R.',
     decode('1fad7f6ea8ce3fe52e0bfc26c266949b694ff8aa43a0c4ac9c68ca26c07ff198', 'hex')),
    (8, 'recover-ping', 'Recover Ping', 'Final', 500, true,
     'Open core.log. Begin at memory 04, then follow its arrow to 02. Copy only the first letter of each memory until END. Submit the seven letters in lowercase.',
     decode('22a9f5a0f74f8f83bea695eff103cde5f90deae31c2cfb3de7dba87ad1ee0632', 'hex'));

do $$
begin
    assert (select count(*) = 8 and sum(points) = 1625
            from public.challenges where id between 1 and 8 and active and octet_length(flag_digest) = 32);
end;
$$;

commit;

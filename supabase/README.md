# Supabase

## Golden Ping

Apply `20261227180000_unlock_golden_ping.sql` before deploying the skin selector.
The eight campaign solves unlock Golden Ping retroactively. The private profile flag
only records whether it is equipped. Existing players start with Classic.
Use the same preview and push commands below.

## Operation Lost Ping statistics

Apply `20261227110000_add_hunt_statistics.sql` before deploying the statistics panel.
From the linked portfolio repository, preview pending migrations and confirm the target project before applying them.

```sh
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

- The first authenticated `hunt`, `hunt status`, `missions`, classified directory visit or `cat memory.log` starts the timer. Opening the portfolio or viewing statistics alone leaves it untouched.
- Time includes breaks and stops at the last required solve. If a hint, attempt or solve predates the timer, the first recorded event supplies an estimated start. No historical start times are invented.
- Accuracy uses successful submissions divided by recorded attempts. Invalid and rate-limited requests are excluded.
- Mission solve rates count unique solvers among players who submitted to that mission. The statistics endpoint returns only the signed-in player's personal metrics and anonymous mission totals.

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

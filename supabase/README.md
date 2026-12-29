# Supabase

Supabase hosts PostgreSQL and handles GitHub sign-in. The settings in `config.jsonc` keep the Supabase CLI migration and seed features disabled. Game tables live in the `ctf` schema, outside the public Data API.

## Database workflow

From the repository root, run `npm run db:preflight` on the provisioning machine. This checks the local environment, certificate, private campaign files and optional event draft without opening a database connection. It does not check credentials or server privileges. A fresh installation will report a missing application login until the runtime role has been provisioned.

- Kysely uses `DATABASE_URL` for `db:status`, `db:latest`, `db:down` and `db:seed`. Confirm the target before running any of these commands. Rolling back a migration can delete data.
- The server uses `APP_DATABASE_URL` with a separate login inheriting `ctf_runtime`. Keep the migration credential and private seed inputs off the web host.
- The web app uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for authentication. Set `NEXT_PUBLIC_SITE_URL` to the deployed origin.
- The campaign seed creates drafts. Publication requires an explicit `published_at` on each season. Event scheduling is independent.

Never commit the private provisioning files. Only the seed and the offline check read them. The deployed app loads published content from PostgreSQL.

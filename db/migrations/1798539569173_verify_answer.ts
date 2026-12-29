import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  // The application role gets EXECUTE on this function, never SELECT on answers.
  await sql`
    create function ctf.verify_answer(target text, candidate bytea)
    returns boolean language sql stable strict security definer set search_path = ''
    as $$
      select a.verifier = candidate from ctf.answers a where a.key = target
    $$
  `.execute(db);
  await sql`revoke all on function ctf.verify_answer(text, bytea)
    from public, anon, authenticated, service_role`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await sql`drop function ctf.verify_answer(text, bytea)`.execute(db);
}

import "server-only";
import { sql } from "kysely";
import { db } from "../../db/client";
import type { Leaderboard, PlayerProfile } from "../hunt-badges";

export async function playerProfile(playerId: string, ghostUnlocked: boolean) {
  const result = await sql<PlayerProfile>`
    select p.username,
      array(select achievement_key from ctf.player_achievements where player_id = p.id) as earned,
      (select json_agg(row_to_json(summary) order by summary.id) from (
        select c.id, c.title as name, l.player_id is not null as listed, r.completed_at as "completedAt",
          count(s.mission_no)::int as completed, count(m.mission_no)::int as total,
          coalesce(sum(m.xp) filter (where s.mission_no is not null), 0)::int as xp
        from ctf.seasons c
        join ctf.missions m on m.season_id = c.id
        left join ctf.season_listings l on l.season_id = c.id and l.player_id = p.id
        left join ctf.runs r on r.season_id = c.id and r.player_id = p.id and not r.is_replay
        left join ctf.solves s on s.run_id = r.id and s.mission_no = m.mission_no
        where c.published_at <= now() and (c.id = 1 or (c.id = 2 and ${ghostUnlocked}))
        group by c.id, l.player_id, r.completed_at
      ) summary) as seasons
    from ctf.players p where p.id = ${playerId}
  `.execute(db);
  return result.rows[0];
}

export async function leaderboard(seasonId: number, playerId: string | null, page: number) {
  const result = await sql<Leaderboard>`
    with scores as (
      select p.id, p.username, count(s.mission_no)::int as completed, coalesce(sum(m.xp), 0)::int as xp
      from ctf.season_listings l
      join ctf.players p on p.id = l.player_id
      left join ctf.runs r on r.player_id = p.id and r.season_id = l.season_id and not r.is_replay
      left join ctf.solves s on s.run_id = r.id
      left join ctf.missions m on m.season_id = s.season_id and m.mission_no = s.mission_no
      where l.season_id = ${seasonId}
      group by p.id
    ), ranked as (
      select username, completed, xp, coalesce(id = ${playerId}::uuid, false) as mine,
        rank() over (order by xp desc)::int as rank,
        row_number() over (order by xp desc, username, id) as position
      from scores
    ), summary as (
      select count(*)::int as total, greatest(1, ceil(count(*) / 10.0)::int) as pages,
        max(rank) filter (where mine) as "myRank" from ranked
    )
    select summary.*, least(${page}, pages) as page,
      coalesce((select json_agg(to_jsonb(r) - 'position' order by position)
        from ranked r where (position - 1) / 10 = least(${page}, pages) - 1), '[]'::json) as entries
    from summary
  `.execute(db);
  return result.rows[0];
}

export async function statistics(seasonId: number, playerId: string) {
  const result = await sql`
    with personal as (
      select r.started_at, r.completed_at, count(a.request_id)::int as attempts,
        count(a.request_id) filter (where a.correct)::int as correct
      from ctf.runs r
      left join ctf.attempts a on a.run_id = r.id and a.kind = 'mission'
      where r.season_id = ${seasonId} and r.player_id = ${playerId} and not r.is_replay
      group by r.id
    ), rates as (
      select m.mission_no as id,
        case when m.mission_no <= coalesce((select correct from personal), 0) + 1
          then m.title else 'Encrypted transmission' end as title,
        count(distinct a.player_id)::int as tried,
        count(distinct a.player_id) filter (where a.correct)::int as solved
      from ctf.missions m
      left join ctf.attempts a on a.answer_key = m.answer_key and a.kind = 'mission'
      where m.season_id = ${seasonId}
      group by m.season_id, m.mission_no
    )
    select (select started_at from personal) as "startedAt", false as estimated,
      coalesce((select completed_at from personal), now()) as "asOf",
      coalesce((select attempts from personal), 0) as attempts,
      coalesce((select correct from personal), 0) as correct,
      coalesce(json_agg(rates order by rates.id), '[]'::json) as missions
    from rates
  `.execute(db);
  return result.rows[0];
}

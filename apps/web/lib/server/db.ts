import { Pool } from "pg";
import { env } from "./env.ts";

const globalForDb = globalThis as unknown as { struktPool?: Pool };

/** One connection pool per server process (kept across hot reloads in development). */
export function pool(): Pool {
  if (!globalForDb.struktPool) globalForDb.struktPool = new Pool({ connectionString: env.databaseUrl, max: 5 });
  return globalForDb.struktPool;
}

/** Application tables. Every row belongs to an organization (ADR-011); a user gets a personal one on first use. */
export const APP_SCHEMA = `
create table if not exists org (
  id text primary key,
  name text not null,
  personal boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists org_member (
  org_id text not null references org(id) on delete cascade,
  user_id text not null,
  role text not null default 'owner',
  primary key (org_id, user_id)
);
create index if not exists org_member_user on org_member(user_id);
create table if not exists progress (
  org_id text not null references org(id) on delete cascade,
  user_id text not null,
  scenario_id text not null,
  scenario_version integer not null,
  engine_version text not null,
  passed boolean not null,
  ever_passed boolean not null,
  fingerprint text,
  design jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (org_id, user_id, scenario_id)
);
-- Added with the level flow (ADR-024): the best stars a solved level got. Older rows stay null.
alter table progress add column if not exists stars smallint check (stars between 1 and 3);
-- Stars by quality (ADR-024 amendment, 2026-12-06): the server grades the design itself, 1 to 3 (pass, cost, margin),
-- and keeps the best. \`stars\` above held the hint count and is no longer written or read. \`no_hints\`: solved once
-- without seeing a hint, which the browser reports.
alter table progress add column if not exists grade smallint check (grade between 1 and 3);
alter table progress add column if not exists no_hints boolean not null default false;
-- One person's session of a study (ADR-025). Nobody is identified: no account, no address, no browser.
create table if not exists study_session (
  token text primary key,
  code text not null unique,
  study text not null,
  version text not null check (version in ('2d', 'city')),
  experience text not null,
  locale text not null,
  lesson jsonb,
  quiz jsonb,
  transfer jsonb,
  design jsonb,
  preference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists study_session_balance on study_session(study, experience, version);
-- Added 2026-12-07 (08, section 5), before the first session: whether the person had used Ductila before. Their session
-- is kept but left out of the criteria, and of the balance between versions. Null only in a row older than the question.
alter table study_session add column if not exists used_before boolean;
-- The accounts that may read the study's answers on its private page (ADR-025), granted with \`pnpm study grant\`.
-- Deleting the account takes the permission with it.
create table if not exists study_admin (
  user_id text primary key references "user"(id) on delete cascade,
  granted_at timestamptz not null default now()
);
create table if not exists replay (
  id text primary key,
  org_id text not null references org(id) on delete cascade,
  user_id text not null,
  scenario_id text not null,
  envelope jsonb not null,
  created_at timestamptz not null default now()
);
-- Analytics events (ADR-016). Anonymous on purpose: no organization, no user, no address. Kept for a limited time.
create table if not exists event (
  id bigserial primary key,
  name text not null,
  version integer not null,
  anon_id text not null,
  locale text not null,
  props jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists event_name_time on event(name, created_at);
create index if not exists event_anon on event(anon_id, created_at);
-- The waitlist experiment (ADR-026). A visit is a count: which message was drawn, the language, where the link
-- came from. No identifier, no address, no browser.
create table if not exists waitlist_visit (
  id bigserial primary key,
  variant text not null,
  locale text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists waitlist_visit_time on waitlist_visit(created_at);
-- An address that agreed to hear when the exercise library opens, with the version of what it agreed to.
-- \`assigned\` says whether the message was drawn at random or named by the link (a preview).
create table if not exists waitlist_signup (
  email text primary key,
  variant text not null,
  locale text not null,
  ref text,
  assigned text not null check (assigned in ('random', 'link')),
  consent text not null,
  created_at timestamptz not null default now()
);
-- Where an exercise link was shared (ADR-027): one row per step a visitor took from it. No identifier, no
-- address, no browser, no account.
create table if not exists ref_step (
  id bigserial primary key,
  ref text not null,
  step text not null check (step in ('visit', 'account', 'run', 'solved')),
  scenario text not null,
  locale text not null,
  created_at timestamptz not null default now()
);
create index if not exists ref_step_time on ref_step(created_at);
`;

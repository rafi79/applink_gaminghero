-- GamingHero: Banglalink Applink (PRO subscription, OTP, SMS) + leaderboard.
-- Run once AFTER setup.sql: Supabase > SQL Editor > New query > paste all > Run.

create table if not exists public.gh_subs (
  sub        text primary key,                 -- 'tel:8801XXXXXXXXX' (Applink subscriberId)
  token      text not null unique,             -- PRO token kept on the student's device
  status     text not null default 'UNREGISTERED',
  frequency  text,
  consent    jsonb,
  events     jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gh_pending (    -- OTP requests (referenceNo never leaves the server)
  id           text primary key,
  reference_no text not null,
  sub          text not null,
  tries        int  not null default 0,
  used         boolean not null default false,
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now()
);
create index if not exists gh_pending_sub_idx on public.gh_pending (sub, created_at desc);

create table if not exists public.gh_seen (       -- de-duplicate Applink callbacks
  k  text primary key,
  at timestamptz not null default now()
);

create table if not exists public.gh_sms (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  to_mask    text,
  status     text,
  request_id text,
  delivery   text
);
create index if not exists gh_sms_req_idx on public.gh_sms (request_id);

create table if not exists public.gh_lb_players (
  pid      text primary key,
  key_hash text not null,
  name     text not null,
  school   text,
  hero     text,
  seen     timestamptz not null default now()
);
create table if not exists public.gh_lb_rows (
  game    text not null,
  pid     text not null references public.gh_lb_players(pid) on delete cascade,
  best    bigint not null default 0,
  best_at timestamptz,
  wk      jsonb not null default '{}'::jsonb,
  primary key (game, pid)
);

-- Lock everything: only the server's secret key can read or write.
alter table public.gh_subs       enable row level security;
alter table public.gh_pending    enable row level security;
alter table public.gh_seen       enable row level security;
alter table public.gh_sms        enable row level security;
alter table public.gh_lb_players enable row level security;
alter table public.gh_lb_rows    enable row level security;
revoke all on public.gh_subs, public.gh_pending, public.gh_seen, public.gh_sms, public.gh_lb_players, public.gh_lb_rows from anon, authenticated;
grant select, insert, update, delete on public.gh_subs, public.gh_pending, public.gh_seen, public.gh_sms, public.gh_lb_players, public.gh_lb_rows to service_role;
grant usage, select on sequence public.gh_sms_id_seq to service_role;

notify pgrst, 'reload schema';

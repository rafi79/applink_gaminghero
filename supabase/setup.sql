-- GamingHero: tables for sign-in and Aria AI Coach.
-- Run once: Supabase > SQL Editor > New query > paste all of this > Run.
-- Only the server (Vercel functions with the secret key) can read or write these tables.

create table if not exists public.gh_accounts (
  id         text primary key,
  email      text not null unique,
  name       text not null,
  sub        text,                       -- Banglalink subscriber (later, with Applink)
  created_at timestamptz not null default now(),
  last_at    timestamptz not null default now()
);

create table if not exists public.gh_tokens (
  token      text primary key,
  account_id text not null references public.gh_accounts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists gh_tokens_account_idx on public.gh_tokens (account_id, created_at desc);

create table if not exists public.gh_ai_use (
  k   text not null,                     -- 'acc:<account id>'
  day date not null,
  n   int  not null default 0,
  primary key (k, day)
);

create table if not exists public.gh_ai_cache (
  h          text primary key,           -- hash of the question
  reply      text not null,
  q          text,
  created_at timestamptz not null default now()
);

-- Count one AI answer for today, safely even with many students at once.
create or replace function public.gh_spend(p_k text, p_day date)
returns int language sql security definer set search_path = public as $$
  insert into public.gh_ai_use (k, day, n) values (p_k, p_day, 1)
  on conflict (k, day) do update set n = public.gh_ai_use.n + 1
  returning n;
$$;

-- Lock everything: Row Level Security on, no public policies,
-- so the website's public key can read NOTHING. Only the server's secret key works.
alter table public.gh_accounts enable row level security;
alter table public.gh_tokens   enable row level security;
alter table public.gh_ai_use   enable row level security;
alter table public.gh_ai_cache enable row level security;

revoke all on public.gh_accounts, public.gh_tokens, public.gh_ai_use, public.gh_ai_cache from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.gh_accounts, public.gh_tokens, public.gh_ai_use, public.gh_ai_cache to service_role;
revoke execute on function public.gh_spend(text, date) from public, anon, authenticated;
grant execute on function public.gh_spend(text, date) to service_role;

-- Tell the Data API about the new tables.
notify pgrst, 'reload schema';

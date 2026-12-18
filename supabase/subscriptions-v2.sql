-- GamingHero: standard subscription records (follows AppLink's own integration guide).
-- Run once AFTER setup.sql and applink.sql: Supabase > SQL Editor > New query > paste all > Run.
-- Safe to run more than once. Keeps all existing data.
--
-- What this adds:
--   gh_subs        one row per subscriber = our "mirror" of AppLink's subscription state
--                  (status, when it was last confirmed and by what, last charge, linked account)
--   gh_consents    proof of consent: who agreed, when, through which channel, what price was shown
--   gh_sub_events  history of every change (OTP verified, notification, check, unsubscribe, SMS keyword)

-- ---------- 1. subscription mirror: proper columns ----------
alter table public.gh_subs add column if not exists account_id          text references public.gh_accounts(id) on delete set null;
alter table public.gh_subs add column if not exists status_source       text;          -- otp | notification | check | sweep | app | sms
alter table public.gh_subs add column if not exists status_at           timestamptz;   -- when this status was last confirmed
alter table public.gh_subs add column if not exists last_charged_at     text;          -- as AppLink sends it: YYYY-MM-DD hh:mm:ss
alter table public.gh_subs add column if not exists last_charged_amount text;          -- e.g. "2.00 BDT"
alter table public.gh_subs add column if not exists number_type         text;          -- prepaid | postpaid
alter table public.gh_subs add column if not exists phone_mask          text;          -- ***909 (never the full number)
alter table public.gh_subs add column if not exists last_check_code     text;          -- last getSubscriberChargingInfo statusCode
alter table public.gh_subs add column if not exists subscribed_at       timestamptz;
alter table public.gh_subs add column if not exists unsubscribed_at     timestamptz;

-- (no CHECK on status: AppLink may add new states, and a rejected write would lose a notification)

create index if not exists gh_subs_account_idx on public.gh_subs (account_id);
create index if not exists gh_subs_status_idx  on public.gh_subs (status, status_at);

-- backfill from the older JSON fields
update public.gh_subs set
  phone_mask          = coalesce(phone_mask, consent->>'phone'),
  status_at           = coalesce(status_at, nullif(consent->'charge'->>'checkedAt','')::timestamptz, updated_at),
  status_source       = coalesce(status_source, consent->'charge'->>'by', 'otp'),
  last_charged_at     = coalesce(last_charged_at, consent->'charge'->>'lastChargedDate'),
  last_charged_amount = coalesce(last_charged_amount, consent->'charge'->>'lastChargedAmount'),
  number_type         = coalesce(number_type, consent->'charge'->>'numberType'),
  last_check_code     = coalesce(last_check_code, consent->'charge'->>'lastResult'),
  subscribed_at       = coalesce(subscribed_at, nullif(consent->>'at','')::timestamptz, created_at);

update public.gh_subs s set account_id = a.id
  from public.gh_accounts a where a.sub = s.sub and s.account_id is null;

-- ---------- 2. consent evidence (never changed after it is written) ----------
create table if not exists public.gh_consents (
  id          bigserial primary key,
  sub         text not null,
  account_id  text references public.gh_accounts(id) on delete set null,
  channel     text not null,          -- web-otp | sms-join
  price_text  text not null,          -- the exact price shown, e.g. "BDT 2 per day (+VAT)"
  wording     text,                   -- the sentence the user agreed to
  ip          text,
  created_at  timestamptz not null default now()
);
create index if not exists gh_consents_sub_idx on public.gh_consents (sub, created_at desc);

insert into public.gh_consents (sub, channel, price_text, ip, created_at)
select s.sub, coalesce(s.consent->>'channel','web-otp'), coalesce(s.consent->>'priceText',''), s.consent->>'ip',
       coalesce(nullif(s.consent->>'at','')::timestamptz, s.created_at)
from public.gh_subs s
where s.consent ? 'at' and not exists (select 1 from public.gh_consents c where c.sub = s.sub);

-- ---------- 3. history of every change ----------
create table if not exists public.gh_sub_events (
  id           bigserial primary key,
  sub          text not null,
  event        text not null,         -- otp_verified | notify | check | sweep | app_unsubscribe | sms_stop | sms_join | sms_status
  status_from  text,
  status_to    text,
  detail       text,
  created_at   timestamptz not null default now()
);
create index if not exists gh_sub_events_sub_idx on public.gh_sub_events (sub, created_at desc);

-- ---------- 4. easy view for the dashboard (Table Editor > gh_subscriptions_view) ----------
create or replace view public.gh_subscriptions_view with (security_invoker = true) as
select s.phone_mask, s.status, s.status_source, s.status_at, s.last_charged_at, s.last_charged_amount,
       s.number_type, s.subscribed_at, s.unsubscribed_at, a.name as account_name, a.email as account_email
from public.gh_subs s left join public.gh_accounts a on a.id = s.account_id;

-- ---------- 5. lock everything: only the server's secret key ----------
alter table public.gh_consents   enable row level security;
alter table public.gh_sub_events enable row level security;
revoke all on public.gh_consents, public.gh_sub_events, public.gh_subscriptions_view from anon, authenticated;
grant select, insert, update, delete on public.gh_consents, public.gh_sub_events to service_role;
grant select on public.gh_subscriptions_view to service_role;
grant usage, select on sequence public.gh_consents_id_seq, public.gh_sub_events_id_seq to service_role;

notify pgrst, 'reload schema';

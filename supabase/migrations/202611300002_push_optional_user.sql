-- Allow device push subscriptions without an email account.
-- Safe to re-run.

alter table public.rotta_push_subscriptions
  alter column user_id drop not null;

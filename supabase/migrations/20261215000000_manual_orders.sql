-- Orders recorded by the team in the admin (phone, WhatsApp, walk-in, export deals).
-- 1. allow offline payment methods
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('mpesa', 'tigopesa', 'airtelmoney', 'halopesa', 'card', 'cash', 'bank_transfer'));

-- 2. where the order came from
alter table public.orders add column if not exists channel text not null default 'website';
alter table public.orders drop constraint if exists orders_channel_check;
alter table public.orders add constraint orders_channel_check
  check (channel in ('website', 'phone', 'whatsapp', 'walk_in', 'email', 'export', 'other'));
create index if not exists orders_channel_idx on public.orders (channel);

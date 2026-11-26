-- =============================================================================
-- EMA Agriculture — initial schema
-- Public (anon) may: read catalogue, partners and site content; insert
-- inquiries and education sign-ups. Orders/payments are written only by the
-- server (service role) after validation + server-side pricing, so customers
-- can never set their own prices. Admins (user_roles) can do everything.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------- roles -------------------------------------------------------------
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin', 'staff'));
$$;

-- ---------- catalogue ---------------------------------------------------------
create table if not exists public.categories (
  id text primary key default gen_random_uuid()::text,
  slug text unique not null,
  name text not null,
  sort int not null default 0
);

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  slug text unique not null,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  category_id text references public.categories (id) on delete set null,
  origin text,
  badge text,
  art text not null default 'generic',
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id text primary key default gen_random_uuid()::text,
  product_id text not null references public.products (id) on delete cascade,
  label text not null,
  weight_grams int,
  price int not null check (price >= 0), -- TZS, whole shillings
  stock int not null default 0 check (stock >= 0),
  sku text unique,
  sort int not null default 0
);
create index if not exists product_variants_product_idx on public.product_variants (product_id);

create table if not exists public.product_images (
  id text primary key default gen_random_uuid()::text,
  product_id text not null references public.products (id) on delete cascade,
  url text not null,
  alt text,
  sort int not null default 0
);
create index if not exists product_images_product_idx on public.product_images (product_id);

-- ---------- customers & orders -----------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  region text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  tracking_token text not null,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_region text not null,
  delivery_address text not null,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'failed')),
  payment_method text not null check (payment_method in ('mpesa', 'tigopesa', 'airtelmoney', 'halopesa', 'card')),
  payment_provider text not null,
  subtotal int not null,
  delivery_fee int not null default 0,
  total int not null,
  currency text not null default 'TZS',
  stock_committed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  variant_id text references public.product_variants (id) on delete set null,
  product_name text not null,
  variant_label text not null,
  unit_price int not null,
  quantity int not null check (quantity > 0),
  line_total int not null
);
create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null,
  method text not null,
  reference text not null,
  amount int not null,
  currency text not null default 'TZS',
  status text not null default 'initiated' check (status in ('initiated', 'pending', 'succeeded', 'failed')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, reference)
);
create index if not exists payments_order_idx on public.payments (order_id);

-- ---------- leads, partners, content -------------------------------------------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'wholesale', 'partner')),
  name text not null,
  email text not null,
  phone text,
  company text,
  country text,
  message text,
  data jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.education_signups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  region text,
  age_group text,
  gender text,
  program text not null,
  message text,
  created_at timestamptz not null default now()
);

create table if not exists public.partners (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  logo_url text,
  website text,
  description text,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- row level security ------------------------------------------------
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.inquiries enable row level security;
alter table public.education_signups enable row level security;
alter table public.partners enable row level security;
alter table public.site_content enable row level security;

-- public read: catalogue, partners, content
create policy "public read categories" on public.categories for select using (true);
create policy "public read active products" on public.products for select using (active or public.is_admin());
create policy "public read variants" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_admin()))
);
create policy "public read images" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_admin()))
);
create policy "public read active partners" on public.partners for select using (active or public.is_admin());
create policy "public read content" on public.site_content for select using (true);

-- public insert: leads
create policy "public insert inquiries" on public.inquiries for insert with check (status = 'new');
create policy "public insert signups" on public.education_signups for insert with check (true);

-- admin: everything
do $$
declare t text;
begin
  foreach t in array array[
    'categories','products','product_variants','product_images','customers','orders',
    'order_items','payments','inquiries','education_signups','partners','site_content'
  ] loop
    execute format('create policy "admin all %1$s" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy "admins read roles" on public.user_roles for select using (public.is_admin() or user_id = auth.uid());

-- ---------- functions ---------------------------------------------------------
-- Decrement stock for a paid order exactly once (idempotent, row-locked).
create or replace function public.commit_order_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare committed boolean;
begin
  select stock_committed into committed from public.orders where id = p_order_id for update;
  if committed is null or committed then
    return;
  end if;
  update public.product_variants v
     set stock = greatest(0, v.stock - i.quantity)
    from public.order_items i
   where i.order_id = p_order_id and i.variant_id = v.id;
  update public.orders set stock_committed = true where id = p_order_id;
end;
$$;
revoke all on function public.commit_order_stock(uuid) from public, anon, authenticated;

-- Dashboard numbers in one round-trip (service role only).
create or replace function public.admin_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with paid as (
    select * from public.orders where status in ('paid', 'processing', 'shipped', 'delivered')
  )
  select jsonb_build_object(
    'revenuePaid', coalesce((select sum(total) from paid), 0),
    'ordersByStatus', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.orders group by status) s), '{}'::jsonb),
    'ordersLast30', (select count(*) from public.orders where created_at > now() - interval '30 days'),
    'topProducts', coalesce((
      select jsonb_agg(t) from (
        select i.product_name as name, sum(i.quantity)::int as quantity, sum(i.line_total)::int as revenue
          from public.order_items i join paid o on o.id = i.order_id
         group by i.product_name order by revenue desc limit 5
      ) t), '[]'::jsonb),
    'newInquiries', (select count(*) from public.inquiries where status = 'new'),
    'signups', (select count(*) from public.education_signups),
    'lowStock', coalesce((
      select jsonb_agg(l) from (
        select p.name as product, v.label as variant, v.stock
          from public.product_variants v join public.products p on p.id = v.product_id
         where v.stock <= 10 order by v.stock asc limit 8
      ) l), '[]'::jsonb)
  );
$$;
revoke all on function public.admin_stats() from public, anon, authenticated;

-- ---------- storage -----------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public read product images" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "admin write product images" on storage.objects
  for all using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

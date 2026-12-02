-- ============================================================================
-- SKEMA DATABASE SUPABASE - KOS SRIRAHAYU
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.room_types (
  id text primary key,
  name text not null,
  price_monthly integer not null default 0,
  size text,
  facilities jsonb not null default '[]'::jsonb,
  description text,
  badge text,
  image text,
  updated_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id text primary key,
  number text not null,
  floor integer not null default 1,
  type_id text,
  status text not null default 'available',
  tenant_id text,
  notes text,
  updated_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id text primary key,
  name text not null,
  phone text not null,
  id_number text,
  room_id text,
  last_room_number text,
  occupant_count integer not null default 1,
  lease_start text,
  lease_end text,
  emergency_contact text,
  notes text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.billings (
  id text primary key,
  invoice_number text not null,
  tenant_id text,
  tenant_name text not null,
  tenant_phone text,
  room_number text,
  period text not null,
  due_date text not null,
  rent_amount integer not null default 0,
  water_garbage_amount integer not null default 0,
  additional_fee integer not null default 0,
  total_amount integer not null default 0,
  status text not null default 'pending',
  payment_date text,
  payment_method text,
  payment_notes text,
  midtrans_order_id text,
  midtrans_transaction_id text,
  payment_link_sent_at timestamptz,
  notes text,
  last_reminded_date text,
  last_reminder_stage text,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id text primary key,
  category text not null,
  description text not null,
  amount integer not null default 0,
  date text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.wa_logs (
  id text primary key,
  type text not null,
  billing_id text,
  invoice_number text,
  tenant_name text,
  phone text not null,
  message text not null,
  status text not null default 'simulasi',
  stage text,
  sent_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id text primary key,
  full_name text not null,
  username text not null,
  email text,
  phone text not null default '',
  role text not null default 'admin',
  tenant_id text,
  status text not null default 'active',
  password text not null default '123456',
  has_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index untuk query cepat cron jatuh tempo harian
create index if not exists idx_billings_status_due on public.billings (status, due_date);
create index if not exists idx_wa_logs_sent_at on public.wa_logs (sent_at desc);
create unique index if not exists idx_billings_midtrans_order
  on public.billings (midtrans_order_id)
  where midtrans_order_id is not null;
create index if not exists idx_app_users_role on public.app_users (role, status);
create index if not exists idx_app_users_phone on public.app_users (phone);

-- ============================================================================
-- Kebijakan RLS dasar (untuk aplikasi front-end + serverless cron)
-- Catatan: Untuk keamanan produksi penuh, batasi policy anon hanya untuk
-- pengguna terautentikasi Supabase Auth.
-- ============================================================================
alter table public.room_types enable row level security;
alter table public.rooms enable row level security;
alter table public.tenants enable row level security;
alter table public.billings enable row level security;
alter table public.expenses enable row level security;
alter table public.wa_logs enable row level security;
alter table public.app_users enable row level security;

drop policy if exists "Allow anon access app_users" on public.app_users;
create policy "Allow anon access app_users" on public.app_users for all using (true) with check (true);

drop policy if exists "Allow anon access room_types" on public.room_types;
create policy "Allow anon access room_types" on public.room_types for all using (true) with check (true);

drop policy if exists "Allow anon access rooms" on public.rooms;
create policy "Allow anon access rooms" on public.rooms for all using (true) with check (true);

drop policy if exists "Allow anon access tenants" on public.tenants;
create policy "Allow anon access tenants" on public.tenants for all using (true) with check (true);

drop policy if exists "Allow anon access billings" on public.billings;
create policy "Allow anon access billings" on public.billings for all using (true) with check (true);

drop policy if exists "Allow anon access expenses" on public.expenses;
create policy "Allow anon access expenses" on public.expenses for all using (true) with check (true);

drop policy if exists "Allow anon access wa_logs" on public.wa_logs;
create policy "Allow anon access wa_logs" on public.wa_logs for all using (true) with check (true);

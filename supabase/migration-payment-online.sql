-- ============================================================================
-- MIGRASI: MODUL PEMBAYARAN ONLINE (Midtrans) + AKUN PENGHUNI
-- Kos Srirahayu — Jalankan SQL ini di Supabase Dashboard -> SQL Editor
-- (Hanya untuk project yang sudah memakai schema.sql versi sebelumnya.
--  Instalasi baru cukup menjalankan schema.sql terbaru.)
-- ============================================================================

-- 1) Kolom pembayaran online pada tagihan
alter table public.billings
  add column if not exists midtrans_order_id text,
  add column if not exists midtrans_transaction_id text,
  add column if not exists payment_link_sent_at timestamptz;

-- Satu order Midtrans aktif per tagihan (order baru boleh dibuat setelah expire)
create unique index if not exists idx_billings_midtrans_order
  on public.billings (midtrans_order_id)
  where midtrans_order_id is not null;

-- 2) Tabel akun aplikasi (admin / owner / penghuni) — sinkron dari aplikasi
create table if not exists public.app_users (
  id text primary key,
  full_name text not null,
  username text not null,
  email text,
  phone text not null default '',
  role text not null default 'admin',        -- 'admin' | 'owner' | 'tenant'
  tenant_id text,
  status text not null default 'active',      -- 'active' | 'inactive'
  password text not null default '123456',    -- PIN/kata sandi (hash sederhana sisi aplikasi)
  has_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_app_users_role on public.app_users (role, status);
create index if not exists idx_app_users_phone on public.app_users (phone);

alter table public.app_users enable row level security;
drop policy if exists "Allow anon access app_users" on public.app_users;
create policy "Allow anon access app_users" on public.app_users
  for all using (true) with check (true);

-- ============================================================================
-- CATATAN KEAMANAN (dilampirkan di laporan):
-- Sama seperti tabel lain di schema awal, policy anon terbuka karena aplikasi
-- klien memakai anon key. Untuk produksi penuh, batasi ke pengguna
-- terautentikasi Supabase Auth.
-- ============================================================================

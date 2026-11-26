# Panduan Setup Pengingat Jatuh Tempo Otomatis (Supabase + Vercel Cron + WhatsApp Gateway)

Aplikasi **Kos Srirahayu** sudah dilengkapi arsitektur pengiriman otomatis pengingat tagihan jatuh tempo (**H-3**, **Hari H**, dan **Terlambat**) setiap hari pukul **08.00 WIB** melalui **Vercel Cron** dan **Supabase**.

---

## 1. Setup Database Cloud (Supabase — Gratis)
1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
3. Buka **Settings → API Keys** (atau **Settings → Data API** untuk URL) dan catat:
   - `Project URL` (dari menu **Data API** atau tombol **Connect**) → untuk `VITE_SUPABASE_URL` dan `SUPABASE_URL`
   - `Publishable key` (`sb_publishable_...`, atau `anon` key di tab *View legacy API keys*) → untuk `VITE_SUPABASE_ANON_KEY`
   - `Secret key` (`sb_secret_...`, atau `service_role` key di tab *View legacy API keys*) → untuk `SUPABASE_SERVICE_ROLE_KEY` *(khusus server Vercel, jangan pakai prefix `VITE_`)*

---

## 2. Setup Environment Variables di Vercel
Buka proyek Anda di **Vercel Dashboard → Settings → Environment Variables**, lalu tambahkan:

| Variable | Nilai | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` | Dipakai frontend untuk sinkron data ke Supabase |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` | Public anon key Supabase |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | Dipakai serverless cron `/api/cron-reminder` |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Secret service role key Supabase (server-side only) |
| `CRON_SECRET` | string acak aman | Melindungi endpoint `/api/cron-reminder` (otomatis dikirim Vercel Cron sebagai `Bearer`) |
| `FONNTE_TOKEN` | *(opsional, isi jika sudah punya)* | Token WhatsApp Gateway dari [fonnte.com](https://fonnte.com). Jika kosong, cron berjalan dalam **Mode Simulasi** dan mencatat log ke `wa_logs`. |

Setelah menyimpan environment variables, lakukan **Redeploy** di Vercel agar variabel terbaca.

---

## 3. Cara Kerja Pengiriman Otomatis
- Jadwal di [`vercel.json`](./vercel.json): `"0 1 * * *"` (01:00 UTC = **08.00 WIB** setiap hari, kompatibel dengan paket gratis Vercel Hobby).
- Endpoint [`api/cron-reminder.js`](./api/cron-reminder.js) akan:
  1. Membaca tagihan yang belum lunas (`status !== 'paid'`) dari tabel `billings` di Supabase.
  2. Menentukan tahap pengingat: **H-3**, **Hari H (`H-0`)**, atau **Terlambat (`OVERDUE`)**.
  3. Menghindari kirim ganda di hari yang sama (`last_reminded_date`).
  4. Jika `FONNTE_TOKEN` terisi → mengirim pesan WhatsApp otomatis ke nomor penghuni via Fonnte API. Jika belum terisi → mencatat sebagai `simulasi-cron`.
  5. Mencatat seluruh riwayat ke tabel `wa_logs` yang dapat dipantau di menu **Notifikasi WhatsApp → Riwayat Notifikasi**.

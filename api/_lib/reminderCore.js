/* global process */

const BANK_INFO = {
  bank: 'BCA',
  accountNumber: '8465123901',
  accountHolder: 'Srirahayu',
};

export function getWibTodayIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function diffDaysBetweenIso(fromIso, toIso) {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

export function formatRupiahServer(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDateIndoServer(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${d} ${months[m - 1]} ${y}`;
}

export function normalizeWaPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

/**
 * Menentukan stage pengingat:
 * - H-3: diffDays === 3
 * - H-0: diffDays === 0 (Hari H jatuh tempo)
 * - OVERDUE: diffDays < 0 (Sudah melewati jatuh tempo)
 */
export function resolveReminderStage(dueDate, todayWib) {
  if (!dueDate) return null;
  const diffDays = diffDaysBetweenIso(todayWib, dueDate);
  if (diffDays === 3) return { stage: 'H-3', label: 'Pengingat H-3 Jatuh Tempo' };
  if (diffDays === 0) return { stage: 'H-0', label: 'Pengingat Hari H Jatuh Tempo' };
  if (diffDays < 0) return { stage: 'OVERDUE', label: 'Pengingat Terlambat' };
  return null;
}

export function buildAutoReminderMessage(billing, stageInfo) {
  const stageText =
    stageInfo.stage === 'H-3'
      ? 'akan jatuh tempo dalam 3 hari'
      : stageInfo.stage === 'H-0'
      ? 'jatuh tempo HARI INI'
      : 'sudah TERLAMBAT melewati jatuh tempo';

  return (
    `Halo ${billing.tenantName || billing.tenant_name},\n\n` +
    `Pengingat otomatis tagihan sewa Kamar ${billing.roomNumber || billing.room_number} Kos Srirahayu (${stageText}):\n\n` +
    `Invoice: ${billing.invoiceNumber || billing.invoice_number || billing.id}\n` +
    `Periode: ${billing.period}\n` +
    `Total: ${formatRupiahServer(billing.totalAmount ?? billing.total_amount)}\n` +
    `Jatuh Tempo: ${formatDateIndoServer(billing.dueDate || billing.due_date)}\n\n` +
    `Pembayaran via transfer ${BANK_INFO.bank}:\n` +
    `${BANK_INFO.accountNumber} a.n. ${BANK_INFO.accountHolder}\n\n` +
    `Mohon abaikan jika sudah melakukan pembayaran. Terima kasih.\n\n` +
    `- Pengelola Kos Srirahayu`
  );
}

export function getSupabaseServerConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  return {
    configured: Boolean(url && serviceKey),
    url: url.replace(/\/$/, ''),
    serviceKey,
  };
}

export async function supabaseFetch(path, options = {}) {
  const { configured, url, serviceKey } = getSupabaseServerConfig();
  if (!configured) {
    throw new Error('Supabase server environment variables belum dikonfigurasi.');
  }
  const authHeaders = serviceKey.startsWith('eyJ')
    ? { Authorization: `Bearer ${serviceKey}` }
    : {};
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      ...authHeaders,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const bodyText = await response.text();
    throw new Error(`Supabase REST error (${response.status}): ${bodyText}`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function dispatchWhatsAppMessage({ phone, message }) {
  const fonnteToken = process.env.FONNTE_TOKEN || '';
  const normalizedPhone = normalizeWaPhone(phone);

  if (!normalizedPhone) {
    return { ok: false, mode: 'skipped', reason: 'Nomor WhatsApp kosong' };
  }

  if (!fonnteToken) {
    return {
      ok: true,
      mode: 'simulasi',
      status: 'simulasi-cron',
      phone: normalizedPhone,
    };
  }

  const formBody = new URLSearchParams({
    target: normalizedPhone,
    message,
    countryCode: '62',
  });

  const res = await fetch('https://api.fonnte.com/send', {
    method: 'POST',
    headers: {
      Authorization: fonnteToken,
    },
    body: formBody,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === false) {
    return {
      ok: false,
      mode: 'fonnte',
      status: 'gagal',
      phone: normalizedPhone,
      detail: data.reason || `HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    mode: 'fonnte',
    status: 'terkirim-api',
    phone: normalizedPhone,
    detail: data,
  };
}

/* global process */

/**
 * Helper akses Supabase REST API dari endpoint serverless Vercel.
 * Memakai SERVICE ROLE KEY (hanya di server, tidak pernah diekspos ke browser).
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function isServerSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

export async function sbServerRequest(path, options = {}) {
  if (!isServerSupabaseConfigured()) {
    throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.');
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase (${res.status}): ${text}`);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function getBillingById(billingId) {
  const rows = await sbServerRequest(
    `billings?id=eq.${encodeURIComponent(billingId)}&select=*`
  );
  return rows && rows.length > 0 ? rows[0] : null;
}

export async function updateBilling(billingId, patch) {
  return sbServerRequest(`billings?id=eq.${encodeURIComponent(billingId)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(patch),
  });
}

export async function getBillingByOrderId(orderId) {
  const rows = await sbServerRequest(
    `billings?midtrans_order_id=eq.${encodeURIComponent(orderId)}&select=*`
  );
  return rows && rows.length > 0 ? rows[0] : null;
}

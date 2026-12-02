/* global process, crypto */

/**
 * Helper integrasi Midtrans Snap (server-side).
 * Sandbox:  https://app.sandbox.midtrans.com
 * Production: https://app.midtrans.com
 *
 * Env:
 *   MIDTRANS_SERVER_KEY     — Server Key (rahasia, hanya server)
 *   MIDTRANS_IS_PRODUCTION  — 'true' untuk production
 */

export function getMidtransBaseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com'
    : 'https://app.sandbox.midtrans.com';
}

export function getSnapScriptUrl() {
  return `${getMidtransBaseUrl()}/snap/snap.js`;
}

export function isMidtransConfigured() {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

/**
 * Buat transaksi Snap dan kembalikan token + redirect_url.
 * docs: https://snap-docs.midtrans.com/#endpoint
 */
export async function createSnapTransaction({ orderId, grossAmount, customerName, customerPhone, itemDetails }) {
  if (!isMidtransConfigured()) {
    throw new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
  }

  const payload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(grossAmount),
    },
    credit_card: { secure: true },
    customer_details: {
      first_name: customerName || 'Penyewa',
      phone: customerPhone || undefined,
    },
    item_details: itemDetails || [
      {
        id: 'sewa-kos',
        price: Math.round(grossAmount),
        quantity: 1,
        name: 'Sewa Kamar Bulanan',
      },
    ],
    expiry: {
      unit: 'day',
      duration: 1,
    },
  };

  const auth = Buffer.from(process.env.MIDTRANS_SERVER_KEY + ':').toString('base64');
  const res = await fetch(`${getMidtransBaseUrl()}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error_messages?.join('; ') || `Midtrans API ${res.status}`);
  }
  return data; // { token, redirect_url }
}

/**
 * Verifikasi signature notifikasi Midtrans.
 * signature = sha512(order_id + status_code + gross_amount + serverKey)
 */
export function verifySignature({ orderId, statusCode, grossAmount, signatureKey }) {
  if (!orderId || !signatureKey) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${process.env.MIDTRANS_SERVER_KEY}`)
    .digest('hex');
  return expected === String(signatureKey).toLowerCase();
}

/**
 * Mapping status Midtrans -> status internal aplikasi.
 * Status aplikasi: 'paid' | 'pending' | 'overdue'.
 * Untuk expire/cancel/deny, kembalikan null dan biarkan pemanggil
 * menentukan pending vs overdue dari dueDate.
 */
export function mapTransactionStatus(transactionStatus) {
  switch (String(transactionStatus || '')) {
    case 'settlement':
    case 'capture':
      return 'paid';
    case 'pending':
      return 'pending';
    default: // expire, cancel, deny
      return null;
  }
}

/** Status aplikasi yang tepat untuk tagihan belum lunas, berdasarkan jatuh tempo. */
export function unpaidStatusByDueDate(dueDate) {
  const today = new Date().toISOString().split('T')[0];
  return dueDate && dueDate < today ? 'overdue' : 'pending';
}

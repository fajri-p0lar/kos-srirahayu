/* global process, crypto */

/**
 * Helper integrasi Duitku Payment Gateway (server-side).
 * Sandbox:    https://sandbox.duitku.com
 * Production: https://passport.duitku.com
 *
 * Env yang dibutuhkan:
 *   DUITKU_MERCHANT_CODE  — Merchant Code (DS38929)
 *   DUITKU_API_KEY        — API Key (dari dashboard Duitku, regenerate jika exposed)
 *   DUITKU_IS_PRODUCTION  — 'true' untuk production, apapun lain = sandbox
 *
 * Docs: https://docs.duitku.com/api/id/
 */

export function isDuitkuProduction() {
  return process.env.DUITKU_IS_PRODUCTION === 'true';
}

export function getDuitkuBaseUrl() {
  return isDuitkuProduction()
    ? 'https://passport.duitku.com'
    : 'https://sandbox.duitku.com';
}

export function isDuitkuConfigured() {
  return Boolean(process.env.DUITKU_MERCHANT_CODE && process.env.DUITKU_API_KEY);
}

/**
 * Buat payment request ke Duitku.
 * Returns: { paymentUrl, reference, merchantOrderId }
 *
 * API: POST /webapi/api/merchant/v2/inquiry
 * Signature: md5(merchantCode + merchantOrderId + amount + apiKey)
 */
export async function createDuitkuPayment({
  merchantOrderId,
  amount,
  productDetails,
  customerName,
  customerEmail,
  customerPhone,
  returnUrl,
  callbackUrl,
  expiryPeriod = 1440, // menit, default 24 jam
}) {
  if (!isDuitkuConfigured()) {
    throw new Error('DUITKU_MERCHANT_CODE atau DUITKU_API_KEY belum dikonfigurasi.');
  }

  const merchantCode = process.env.DUITKU_MERCHANT_CODE;
  const apiKey = process.env.DUITKU_API_KEY;

  // Signature: md5(merchantCode + merchantOrderId + amount + apiKey)
  const signatureRaw = `${merchantCode}${merchantOrderId}${amount}${apiKey}`;
  const signature = crypto.createHash('md5').update(signatureRaw).digest('hex');

  const payload = {
    merchantCode,
    paymentAmount: Math.round(amount),
    merchantOrderId,
    productDetails,
    additionalParam: '',
    merchantUserInfo: customerName || 'Penyewa',
    customerVaName: customerName || 'Penyewa',
    email: customerEmail || 'penyewa@kossrirahayu.app',
    phoneNumber: customerPhone || '',
    itemDetails: [
      {
        name: productDetails,
        price: Math.round(amount),
        quantity: 1,
      },
    ],
    customerDetail: {
      firstName: customerName || 'Penyewa',
      email: customerEmail || 'penyewa@kossrirahayu.app',
      phoneNumber: customerPhone || '',
    },
    callbackUrl,
    returnUrl,
    signature,
    expiryPeriod,
  };

  const res = await fetch(`${getDuitkuBaseUrl()}/webapi/api/merchant/v2/inquiry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.statusCode !== '00') {
    throw new Error(
      data.statusMessage || data.message || `Duitku API ${res.status}`
    );
  }

  return {
    paymentUrl: data.paymentUrl,
    reference: data.reference,
    merchantOrderId,
  };
}

/**
 * Verifikasi signature callback dari Duitku.
 * Signature: md5(merchantCode + amount + merchantOrderId + apiKey)
 * Catatan: urutan amount dan merchantOrderId BERBEDA dari signature create.
 */
export function verifyCallbackSignature({ merchantCode, amount, merchantOrderId, signature }) {
  if (!merchantCode || !merchantOrderId || !signature) return false;
  const apiKey = process.env.DUITKU_API_KEY || '';
  const expected = crypto
    .createHash('md5')
    .update(`${merchantCode}${amount}${merchantOrderId}${apiKey}`)
    .digest('hex');
  return expected.toLowerCase() === String(signature).toLowerCase();
}

/**
 * Mapping resultCode Duitku -> status internal aplikasi.
 * resultCode: '00' = sukses, '01' = pending, lainnya = gagal.
 */
export function mapDuitkuResultCode(resultCode) {
  switch (String(resultCode || '')) {
    case '00':
      return 'paid';
    case '01':
      return 'pending';
    default:
      return null; // gagal/expired/dibatalkan
  }
}

/** Status aplikasi yang tepat untuk tagihan belum lunas, berdasarkan jatuh tempo. */
export function unpaidStatusByDueDate(dueDate) {
  const today = new Date().toISOString().split('T')[0];
  return dueDate && dueDate < today ? 'overdue' : 'pending';
}

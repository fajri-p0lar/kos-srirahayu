/**
 * Klien pembayaran Duitku (frontend).
 *
 * Alur (berbeda dari Midtrans Snap — tidak ada popup):
 *  1. POST /api/payment/create { billingId } → { paymentUrl, orderId, reference }
 *  2. Buka paymentUrl di tab baru (halaman pembayaran Duitku)
 *  3. Penyewa bayar di halaman Duitku (QRIS, VA, e-wallet, gerai retail)
 *  4. Duitku POST ke /api/payment/webhook → update status Supabase
 *  5. Frontend polling /api/payment/status untuk konfirmasi
 */

/**
 * Buat payment request dan buka halaman pembayaran Duitku di tab baru.
 * @param {string} billingId
 * @returns {Promise<{ orderId: string, paymentUrl: string }>}
 */
export async function payBilling(billingId) {
  const res = await fetch('/api/payment/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ billingId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Gagal membuat transaksi pembayaran.');
  }

  // Buka halaman pembayaran Duitku di tab baru
  window.open(data.paymentUrl, '_blank', 'noopener,noreferrer');

  return { orderId: data.orderId, paymentUrl: data.paymentUrl };
}

/**
 * Cek status pembayaran satu tagihan dari server (Duitku status API).
 * @param {string} billingId
 * @returns {Promise<{ status: string, duitkuStatus?: string }>}
 */
export async function checkBillingStatus(billingId) {
  const res = await fetch(`/api/payment/status?billingId=${encodeURIComponent(billingId)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Gagal mengecek status pembayaran.');
  }
  return data;
}

/**
 * Polling status hingga lunas atau habis waktu.
 * Berguna setelah penyewa kembali dari halaman Duitku — callback
 * mungkin belum masuk saat itu.
 */
export function pollUntilPaid(billingId, { intervalMs = 5000, timeoutMs = 120000, onTick } = {}) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const timer = setInterval(async () => {
      try {
        const { status } = await checkBillingStatus(billingId);
        onTick?.(status);
        if (status === 'paid') {
          clearInterval(timer);
          resolve('paid');
        } else if (Date.now() - startedAt > timeoutMs) {
          clearInterval(timer);
          resolve(status);
        }
      } catch (err) {
        clearInterval(timer);
        reject(err);
      }
    }, intervalMs);
  });
}

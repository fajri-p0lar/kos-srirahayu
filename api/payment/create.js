/* global process */

import {
  isServerSupabaseConfigured,
  getBillingById,
  updateBilling,
} from '../_lib/supabaseServer.js';
import {
  isDuitkuConfigured,
  createDuitkuPayment,
} from '../_lib/duitku.js';

/**
 * POST /api/payment/create
 * Body: { billingId }
 *
 * Membuat payment request ke Duitku untuk satu tagihan.
 * Mengembalikan paymentUrl yang dibuka di tab baru oleh frontend.
 * Order ID: SRH-<billingId>-<epoch36> (unik per percobaan pembayaran).
 *
 * Callback URL : https://<domain>/api/payment/webhook  (kirim ke Duitku)
 * Return URL   : https://<domain>/pembayaran/selesai   (redirect setelah bayar)
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    if (!isServerSupabaseConfigured()) {
      return res.status(500).json({ ok: false, error: 'Supabase server belum dikonfigurasi.' });
    }
    if (!isDuitkuConfigured()) {
      return res.status(500).json({ ok: false, error: 'DUITKU_MERCHANT_CODE / DUITKU_API_KEY belum dikonfigurasi.' });
    }

    const { billingId } = req.body || {};
    if (!billingId || typeof billingId !== 'string') {
      return res.status(400).json({ ok: false, error: 'billingId wajib diisi.' });
    }

    const billing = await getBillingById(billingId);
    if (!billing) {
      return res.status(404).json({ ok: false, error: 'Tagihan tidak ditemukan.' });
    }
    if (billing.status === 'paid') {
      return res.status(409).json({ ok: false, error: 'Tagihan ini sudah lunas.' });
    }

    const grossAmount = Number(billing.total_amount || 0);
    if (!grossAmount || grossAmount <= 0) {
      return res.status(400).json({ ok: false, error: 'Nominal tagihan tidak valid.' });
    }

    const merchantOrderId = `SRH-${billingId}-${Date.now().toString(36)}`;

    // Tentukan base URL dari origin request atau env
    const host = req.headers['x-forwarded-host'] || req.headers.host || '';
    const protocol = req.headers['x-forwarded-proto'] || 'https';
    const baseUrl = process.env.APP_BASE_URL || `${protocol}://${host}`;

    const productDetails = `Sewa Kamar ${billing.room_number || ''} (${billing.period || '-'}) — Kos Srirahayu`.trim();

    const result = await createDuitkuPayment({
      merchantOrderId,
      amount: grossAmount,
      productDetails,
      customerName: billing.tenant_name,
      customerEmail: `penyewa@kossrirahayu.app`,
      customerPhone: billing.tenant_phone || '',
      callbackUrl: `${baseUrl}/api/payment/webhook`,
      returnUrl: `${baseUrl}/?payment=selesai&ref=${merchantOrderId}`,
      expiryPeriod: 1440, // 24 jam
    });

    // Catat order aktif pada tagihan (webhook akan match berdasarkan ini)
    await updateBilling(billingId, { midtrans_order_id: merchantOrderId });

    return res.status(200).json({
      ok: true,
      paymentUrl: result.paymentUrl,
      reference: result.reference,
      orderId: merchantOrderId,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

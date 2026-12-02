/* global process */

import { isServerSupabaseConfigured, getBillingById } from '../_lib/supabaseServer.js';
import { isDuitkuConfigured, getDuitkuBaseUrl } from '../_lib/duitku.js';

/**
 * GET /api/payment/status?billingId=...
 *
 * Cek status transaksi langsung ke API Duitku (transaction status endpoint),
 * lalu bandingkan dengan status tagihan di Supabase.
 * Dipakai frontend untuk memastikan status pasca-pembayaran (fallback bila
 * callback Duitku tertunda).
 *
 * API Duitku: POST /webapi/api/merchant/transactionStatus
 * Body: { merchantCode, merchantOrderId, signature }
 * Signature: md5(merchantCode + merchantOrderId + apiKey)
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    if (!isServerSupabaseConfigured()) {
      return res.status(500).json({ ok: false, error: 'Supabase server belum dikonfigurasi.' });
    }

    const { billingId } = req.query || {};
    if (!billingId) {
      return res.status(400).json({ ok: false, error: 'billingId wajib diisi.' });
    }

    const billing = await getBillingById(billingId);
    if (!billing) {
      return res.status(404).json({ ok: false, error: 'Tagihan tidak ditemukan.' });
    }

    // Tanpa Duitku atau belum ada order: kembalikan status internal saja
    if (!isDuitkuConfigured() || !billing.midtrans_order_id) {
      return res.status(200).json({ ok: true, status: billing.status, source: 'internal' });
    }

    const { createHash } = await import('node:crypto');
    const merchantCode = process.env.DUITKU_MERCHANT_CODE;
    const apiKey = process.env.DUITKU_API_KEY;
    const merchantOrderId = billing.midtrans_order_id;

    const signature = createHash('md5')
      .update(`${merchantCode}${merchantOrderId}${apiKey}`)
      .digest('hex');

    const dtRes = await fetch(`${getDuitkuBaseUrl()}/webapi/api/merchant/transactionStatus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ merchantCode, merchantOrderId, signature }),
    });

    const dt = await dtRes.json().catch(() => ({}));

    // statusCode '00' = sukses di endpoint status
    const settled = dt && dt.statusCode === '00';

    return res.status(200).json({
      ok: true,
      status: settled ? 'paid' : billing.status,
      duitkuStatus: dt.statusCode || null,
      duitkuMessage: dt.statusMessage || null,
      source: 'duitku',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

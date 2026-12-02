/* global process */

import {
  isServerSupabaseConfigured,
  getBillingByOrderId,
  updateBilling,
} from '../_lib/supabaseServer.js';
import {
  isDuitkuConfigured,
  verifyCallbackSignature,
  mapDuitkuResultCode,
  unpaidStatusByDueDate,
} from '../_lib/duitku.js';

/**
 * POST /api/payment/webhook  (Duitku Callback URL)
 *
 * Duitku mengirim notifikasi setiap kali status pembayaran berubah.
 * Konfigurasi di Duitku Dashboard → Proyek Saya → Edit → Url Callback Proyek:
 *   https://kos-srirahayu.vercel.app/api/payment/webhook
 *
 * Parameter yang dikirim Duitku (application/x-www-form-urlencoded atau JSON):
 *   merchantCode, amount, merchantOrderId, productDetail, additionalParam,
 *   paymentCode, resultCode, merchantUserId, reference, signature
 *
 * Verifikasi: md5(merchantCode + amount + merchantOrderId + apiKey)
 * Idempotent: notifikasi duplikat pada tagihan yang sudah lunas diabaikan.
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
      return res.status(500).json({ ok: false, error: 'Duitku belum dikonfigurasi.' });
    }

    // Duitku bisa kirim JSON atau form-encoded; normalkan ke objek
    const n = req.body || {};
    const merchantCode = String(n.merchantCode || '');
    const amount = String(n.amount || '');
    const merchantOrderId = String(n.merchantOrderId || '');
    const resultCode = String(n.resultCode || '');
    const reference = String(n.reference || '');
    const signature = String(n.signature || '');
    const paymentCode = String(n.paymentCode || '');

    if (!merchantOrderId) {
      return res.status(400).json({ ok: false, error: 'merchantOrderId tidak ada.' });
    }

    // 1) Verifikasi signature — tolak jika tidak cocok
    if (!verifyCallbackSignature({ merchantCode, amount, merchantOrderId, signature })) {
      return res.status(403).json({ ok: false, error: 'Signature tidak valid.' });
    }

    // 2) Cari tagihan berdasarkan order id (tersimpan di midtrans_order_id)
    const billing = await getBillingByOrderId(merchantOrderId);
    if (!billing) {
      // Order tidak dikenal — balas 200 agar Duitku tidak retry terus
      return res.status(200).json({ ok: true, ignored: 'order tidak dikenal' });
    }

    // 3) Idempotent: sudah lunas, tidak perlu diproses lagi
    if (billing.status === 'paid') {
      return res.status(200).json({ ok: true, ignored: 'sudah lunas' });
    }

    const mapped = mapDuitkuResultCode(resultCode);

    if (mapped === 'paid') {
      // resultCode '00' = sukses
      const today = new Date().toISOString().split('T')[0];
      await updateBilling(billing.id, {
        status: 'paid',
        payment_date: today,
        payment_method: `Duitku${paymentCode ? ` (${paymentCode})` : ' (Online)'}`,
        midtrans_transaction_id: reference || null,
        payment_notes: `Order ${merchantOrderId} — ref ${reference}`,
      });
      return res.status(200).json({ ok: true, updated: 'paid' });
    }

    if (mapped === 'pending') {
      // resultCode '01' = pending, simpan reference saja
      await updateBilling(billing.id, {
        midtrans_transaction_id: reference || billing.midtrans_transaction_id,
      });
      return res.status(200).json({ ok: true, updated: 'pending' });
    }

    // Gagal / expired / dibatalkan → kembalikan ke pending atau overdue
    await updateBilling(billing.id, {
      status: unpaidStatusByDueDate(billing.due_date),
      midtrans_order_id: null, // boleh buat order baru
    });
    return res.status(200).json({ ok: true, updated: 'reverted' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

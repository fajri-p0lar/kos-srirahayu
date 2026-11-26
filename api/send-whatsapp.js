/* global process */
import {
  dispatchWhatsAppMessage,
  getSupabaseServerConfig,
  supabaseFetch,
} from './_lib/reminderCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { phone, message, billingId, invoiceNumber, tenantName, type } = req.body || {};
  if (!phone || !message) {
    return res.status(400).json({ ok: false, error: 'Parameter phone dan message wajib diisi.' });
  }

  try {
    const dispatch = await dispatchWhatsAppMessage({ phone, message });
    const logEntry = {
      id: `wa-api-${Date.now()}`,
      type: type || 'Notifikasi WhatsApp',
      billingId: billingId || null,
      invoiceNumber: invoiceNumber || '-',
      tenantName: tenantName || '-',
      phone: dispatch.phone || phone,
      message,
      status: dispatch.status || (dispatch.ok ? 'simulasi-cron' : 'gagal'),
      stage: 'MANUAL',
      sentAt: new Date().toISOString(),
    };

    const { configured: supabaseConfigured } = getSupabaseServerConfig();
    if (supabaseConfigured) {
      await supabaseFetch('wa_logs', {
        method: 'POST',
        body: JSON.stringify({
          id: logEntry.id,
          type: logEntry.type,
          billing_id: logEntry.billingId,
          invoice_number: logEntry.invoiceNumber,
          tenant_name: logEntry.tenantName,
          phone: logEntry.phone,
          message: logEntry.message,
          status: logEntry.status,
          stage: logEntry.stage,
          sent_at: logEntry.sentAt,
        }),
      });
    }

    return res.status(200).json({
      ok: dispatch.ok,
      fonnteConfigured: Boolean(process.env.FONNTE_TOKEN),
      dispatch,
      log: logEntry,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Gagal mengirim pesan WhatsApp',
    });
  }
}

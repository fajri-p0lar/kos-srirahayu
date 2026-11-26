/* global process */
import {
  getWibTodayIso,
  resolveReminderStage,
  buildAutoReminderMessage,
  getSupabaseServerConfig,
  supabaseFetch,
  dispatchWhatsAppMessage,
} from './_lib/reminderCore.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Proteksi endpoint GET dari pemanggil luar jika CRON_SECRET diset
  const cronSecret = process.env.CRON_SECRET;
  if (req.method === 'GET' && cronSecret) {
    const authHeader = req.headers.authorization || '';
    if (authHeader !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ ok: false, error: 'Unauthorized cron trigger' });
    }
  }

  const todayWib = getWibTodayIso();
  const { configured: supabaseConfigured } = getSupabaseServerConfig();
  const hasFonnteToken = Boolean(process.env.FONNTE_TOKEN);
  const body = req.method === 'POST' ? req.body || {} : {};
  const forceRun = Boolean(body.forceRun);

  try {
    let billings = [];
    let tenants = [];

    if (supabaseConfigured) {
      billings = await supabaseFetch('billings?status=neq.paid&select=*');
      tenants = await supabaseFetch('tenants?select=id,name,phone,status');
    } else if (Array.isArray(body.billings)) {
      billings = body.billings.filter((b) => b.status !== 'paid');
      tenants = Array.isArray(body.tenants) ? body.tenants : [];
    } else {
      return res.status(200).json({
        ok: true,
        todayWib,
        supabaseConfigured: false,
        fonnteConfigured: hasFonnteToken,
        processedCount: 0,
        logs: [],
        message: 'Supabase belum dikonfigurasi. Tambahkan env SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY untuk menjalankan cron otomatis dari database cloud.',
      });
    }

    const tenantMap = new Map(tenants.map((t) => [t.id, t]));
    const logs = [];
    const results = [];

    for (const bill of billings) {
      const dueDate = bill.due_date || bill.dueDate;
      const stageInfo = resolveReminderStage(dueDate, todayWib);
      if (!stageInfo) continue;

      const lastReminded = bill.last_reminded_date || bill.lastRemindedDate;
      if (!forceRun && lastReminded === todayWib) {
        results.push({
          billingId: bill.id,
          invoiceNumber: bill.invoice_number || bill.invoiceNumber || bill.id,
          stage: stageInfo.stage,
          skipped: true,
          reason: 'Sudah dikirim pengingat hari ini',
        });
        continue;
      }

      const tenantId = bill.tenant_id || bill.tenantId;
      const tenant = tenantMap.get(tenantId);
      const targetPhone =
        body.testPhone ||
        tenant?.phone ||
        bill.tenant_phone ||
        bill.tenantPhone ||
        '';

      const message = buildAutoReminderMessage(bill, stageInfo);
      const dispatch = await dispatchWhatsAppMessage({
        phone: targetPhone,
        message,
      });

      const logEntry = {
        id: `wa-cron-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: stageInfo.label,
        billingId: bill.id,
        invoiceNumber: bill.invoice_number || bill.invoiceNumber || bill.id,
        tenantName: bill.tenant_name || bill.tenantName,
        phone: dispatch.phone || targetPhone,
        message,
        status: dispatch.status || (dispatch.ok ? 'simulasi-cron' : 'gagal'),
        stage: stageInfo.stage,
        sentAt: new Date().toISOString(),
      };

      if (supabaseConfigured) {
        const nextBillingStatus =
          stageInfo.stage === 'OVERDUE' ? 'overdue' : bill.status;

        await supabaseFetch(`billings?id=eq.${encodeURIComponent(bill.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextBillingStatus,
            last_reminded_date: todayWib,
            last_reminder_stage: stageInfo.stage,
          }),
        });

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

      logs.push(logEntry);
      results.push({
        billingId: bill.id,
        invoiceNumber: logEntry.invoiceNumber,
        tenantName: logEntry.tenantName,
        stage: stageInfo.stage,
        dispatch,
      });
    }

    return res.status(200).json({
      ok: true,
      todayWib,
      supabaseConfigured,
      fonnteConfigured: hasFonnteToken,
      processedCount: logs.length,
      logs,
      results,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Gagal menjalankan cron pengingat jatuh tempo',
    });
  }
}

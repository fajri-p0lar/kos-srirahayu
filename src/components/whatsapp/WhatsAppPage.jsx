import React, { useState, useMemo } from 'react';
import {
  MessageSquare, Bell, CheckCircle2, AlertTriangle, Clock, Send,
  X, ExternalLink, Phone, History, Info, MessageCircle, Zap, Cloud, Play
} from 'lucide-react';
import { formatRupiah, formatDateIndo, getStatusBillingBadge, getTodayIso } from '../../utils/formatters';
import { PROPERTY_INFO } from '../../data/mockData';
import { triggerServerCronReminder, sendWhatsAppViaApi } from '../../lib/cloudSync';

function diffDaysFromToday(todayIso, dueIso) {
  if (!dueIso) return 999;
  const [fy, fm, fd] = todayIso.split('-').map(Number);
  const [ty, tm, td] = dueIso.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

function getDueStage(dueDate, todayIso) {
  const diff = diffDaysFromToday(todayIso, dueDate);
  if (diff === 3) return { code: 'H-3', label: 'H-3 Jatuh Tempo', badgeClass: 'badge-info' };
  if (diff === 0) return { code: 'H-0', label: 'Hari H Jatuh Tempo', badgeClass: 'badge-warning' };
  if (diff < 0) return { code: 'OVERDUE', label: `Terlambat ${Math.abs(diff)} hr`, badgeClass: 'badge-danger' };
  return null;
}

export default function WhatsAppPage({
  billings = [],
  tenants = [],
  waLogs = [],
  cloudStatus = 'local',
  onAddWaLog,
  onAddWaLogsBatch,
  onUpdateBillings,
}) {
  const [activeTab, setActiveTab] = useState('reminders'); // 'reminders' | 'confirmations' | 'automation' | 'history'
  const [previewMsg, setPreviewMsg] = useState(null);
  const [localLog, setLocalLog] = useState([]);
  const [testMode, setTestMode] = useState(false);
  const [testPhone, setTestPhone] = useState('085280769992');
  const [cronRunning, setCronRunning] = useState(false);
  const [cronFeedback, setCronFeedback] = useState(null);

  const notificationLog = onAddWaLog ? waLogs : localLog;
  const todayIso = getTodayIso();

  // Tagihan yang perlu pengingat (pending & overdue)
  const reminderBillings = useMemo(() => {
    return billings
      .filter((b) => b.status === 'pending' || b.status === 'overdue')
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [billings]);

  // Antrean otomatis hari ini (H-3, Hari H, Terlambat)
  const scheduledAutoQueue = useMemo(() => {
    return reminderBillings
      .map((b) => ({
        billing: b,
        stage: getDueStage(b.dueDate, todayIso),
      }))
      .filter((item) => Boolean(item.stage));
  }, [reminderBillings, todayIso]);

  // Tagihan yang sudah lunas (untuk konfirmasi)
  const paidBillings = useMemo(() => {
    return billings
      .filter((b) => b.status === 'paid')
      .sort((a, b) => new Date(b.paymentDate || b.createdAt) - new Date(a.paymentDate || a.createdAt));
  }, [billings]);

  // Generate pesan WhatsApp
  const generateReminderMessage = (billing) => {
    const statusLabel = billing.status === 'overdue' ? 'TERLAMBAT' : 'akan jatuh tempo';
    return `Halo ${billing.tenantName},\n\nIni pengingat tagihan sewa kamar ${billing.roomNumber} Kos Srirahayu:\n\n` +
      `Invoice: ${billing.invoiceNumber || billing.id}\n` +
      `Periode: ${billing.period}\n` +
      `Total: ${formatRupiah(billing.totalAmount)}\n` +
      `Jatuh Tempo: ${formatDateIndo(billing.dueDate)} (${statusLabel})\n\n` +
      `Pembayaran via transfer ${PROPERTY_INFO.bankAccount.bank}:\n` +
      `${PROPERTY_INFO.bankAccount.accountNumber} a.n. ${PROPERTY_INFO.bankAccount.accountHolder}\n\n` +
      `Mohon segera lakukan pembayaran. Terima kasih.\n\n` +
      `- Pengelola Kos Srirahayu`;
  };

  const generateConfirmationMessage = (billing) => {
    return `Halo ${billing.tenantName},\n\n` +
      `Pembayaran tagihan Anda telah kami terima:\n\n` +
      `Invoice: ${billing.invoiceNumber || billing.id}\n` +
      `Periode: ${billing.period}\n` +
      `Total: ${formatRupiah(billing.totalAmount)}\n` +
      `Tanggal Bayar: ${formatDateIndo(billing.paymentDate)}\n` +
      `Metode: ${billing.paymentMethod}\n\n` +
      `Terima kasih atas pembayarannya.\n\n` +
      `- Pengelola Kos Srirahayu`;
  };

  const resolvePhone = (realPhone) => {
    if (testMode && testPhone.trim()) return testPhone.trim();
    return realPhone;
  };

  const appendLog = (logEntry) => {
    if (onAddWaLog) {
      onAddWaLog(logEntry);
    } else {
      setLocalLog((prev) => [logEntry, ...prev]);
    }
  };

  // Buka preview pesan
  const handlePreviewReminder = (billing) => {
    const tenant = tenants.find((t) => t.id === billing.tenantId);
    const message = generateReminderMessage(billing);
    const realPhone = tenant?.phone || billing.tenantPhone || '';
    setPreviewMsg({
      type: billing.status === 'overdue' ? 'Pengingat Terlambat' : 'Pengingat Jatuh Tempo',
      billing,
      phone: resolvePhone(realPhone),
      realPhone,
      message,
    });
  };

  const handlePreviewConfirmation = (billing) => {
    const message = generateConfirmationMessage(billing);
    const realPhone = billing.tenantPhone || tenants.find((t) => t.id === billing.tenantId)?.phone || '';
    setPreviewMsg({
      type: 'Konfirmasi Pembayaran',
      billing,
      phone: resolvePhone(realPhone),
      realPhone,
      message,
    });
  };

  // Kirim via wa.me dan catat ke log
  const handleSend = () => {
    if (!previewMsg) return;
    const logEntry = {
      id: `wa-${Date.now()}`,
      type: previewMsg.type,
      billingId: previewMsg.billing.id,
      invoiceNumber: previewMsg.billing.invoiceNumber || previewMsg.billing.id,
      tenantName: previewMsg.billing.tenantName,
      phone: previewMsg.phone,
      message: previewMsg.message,
      status: testMode ? 'uji-coba' : 'terkirim',
      sentAt: new Date().toISOString(),
    };
    appendLog(logEntry);

    const waUrl = `https://wa.me/${previewMsg.phone.replace(/^0/, '62')}?text=${encodeURIComponent(previewMsg.message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setPreviewMsg(null);
  };

  // Kirim langsung via Serverless API (Fonnte jika token tersedia, atau simulasi API)
  const handleSendViaServerApi = async () => {
    if (!previewMsg) return;
    try {
      const result = await sendWhatsAppViaApi({
        phone: previewMsg.phone,
        message: previewMsg.message,
        billingId: previewMsg.billing.id,
        invoiceNumber: previewMsg.billing.invoiceNumber || previewMsg.billing.id,
        tenantName: previewMsg.billing.tenantName,
        type: previewMsg.type,
      });
      if (result?.log) appendLog(result.log);
      setCronFeedback({
        ok: true,
        text: result.fonnteConfigured
          ? `Pesan berhasil dikirim otomatis ke ${previewMsg.phone} via Fonnte API.`
          : `Simulasi Server API selesai untuk ${previewMsg.phone} (FONNTE_TOKEN belum diisi di Vercel).`,
      });
    } catch (err) {
      setCronFeedback({
        ok: false,
        text: err?.message || 'Gagal menghubungi API server.',
      });
    } finally {
      setPreviewMsg(null);
    }
  };

  // Jalankan uji Cron Pengingat Jatuh Tempo Sekarang
  const handleRunAutoReminder = async () => {
    setCronRunning(true);
    setCronFeedback(null);

    try {
      const response = await triggerServerCronReminder({
        billings,
        tenants,
        forceRun: true,
        testPhone: testMode ? testPhone : '',
      });

      if (response.logs?.length > 0) {
        if (onAddWaLogsBatch) {
          onAddWaLogsBatch(response.logs);
        } else {
          setLocalLog((prev) => [...response.logs, ...prev]);
        }
      }

      if (onUpdateBillings && response.logs?.length > 0) {
        const remindedMap = new Map(response.logs.map((l) => [l.billingId, l]));
        const updated = billings.map((b) => {
          const hit = remindedMap.get(b.id);
          if (!hit) return b;
          return {
            ...b,
            status: hit.stage === 'OVERDUE' ? 'overdue' : b.status,
            lastRemindedDate: todayIso,
            lastReminderStage: hit.stage,
          };
        });
        onUpdateBillings(updated);
      }

      setCronFeedback({
        ok: true,
        text: `Cron selesai: ${response.processedCount} tagihan diproses (${
          response.fonnteConfigured ? 'Terkirim via Fonnte API' : 'Mode Simulasi — token belum diset'
        }).`,
      });
    } catch {
      // Fallback simulasi lokal saat dijalankan lewat Vite dev tanpa serverless API
      if (scheduledAutoQueue.length === 0) {
        setCronFeedback({
          ok: true,
          text: 'Tidak ada tagihan H-3, Hari H, atau Terlambat yang perlu diingatkan hari ini.',
        });
      } else {
        const localLogs = scheduledAutoQueue.map(({ billing, stage }, idx) => {
          const tenant = tenants.find((t) => t.id === billing.tenantId);
          const phone = resolvePhone(tenant?.phone || billing.tenantPhone || '');
          return {
            id: `wa-simcron-${Date.now()}-${idx}`,
            type: stage.label,
            billingId: billing.id,
            invoiceNumber: billing.invoiceNumber || billing.id,
            tenantName: billing.tenantName,
            phone,
            message: generateReminderMessage(billing),
            status: 'simulasi-cron',
            stage: stage.code,
            sentAt: new Date().toISOString(),
          };
        });

        if (onAddWaLogsBatch) {
          onAddWaLogsBatch(localLogs);
        } else {
          setLocalLog((prev) => [...localLogs, ...prev]);
        }

        if (onUpdateBillings) {
          const remindedIds = new Set(scheduledAutoQueue.map((q) => q.billing.id));
          onUpdateBillings(
            billings.map((b) =>
              remindedIds.has(b.id) ? { ...b, lastRemindedDate: todayIso } : b
            )
          );
        }

        setCronFeedback({
          ok: true,
          text: `Simulasi lokal Cron selesai: ${localLogs.length} pengingat (H-3 / Hari H / Terlambat) dicatat ke Riwayat Notifikasi. Deploy ke Vercel + Supabase untuk jalan otomatis pukul 08.00 WIB.`,
        });
      }
    } finally {
      setCronRunning(false);
    }
  };

  // KPI Stats
  const pendingCount = billings.filter((b) => b.status === 'pending').length;
  const overdueCount = billings.filter((b) => b.status === 'overdue').length;
  const sentCount = notificationLog.length;

  return (
    <div className="page-wrapper animate-fade-in">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Header Banner */}
        <div className="module-header-banner">
          <div className="module-header-info">
            <div className="module-header-icon" style={{ background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)' }}>
              <MessageSquare size={26} />
            </div>
            <div>
              <h2 className="module-header-title">Notifikasi WhatsApp &amp; Otomatisasi Jatuh Tempo</h2>
              <p className="module-header-desc">
                Pengingat H-3, Hari H, &amp; Terlambat otomatis setiap pukul 08.00 WIB via Vercel Cron + Supabase
              </p>
            </div>
          </div>
          <div className="module-header-actions">
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '0.3rem 0.75rem',
                borderRadius: 'var(--radius-full)',
                background: cloudStatus === 'connected' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 251, 235, 0.15)',
                color: cloudStatus === 'connected' ? '#a7f3d0' : '#fde68a',
                border: `1px solid ${cloudStatus === 'connected' ? 'rgba(167, 243, 208, 0.35)' : 'rgba(253, 230, 138, 0.25)'}`,
              }}
            >
              {cloudStatus === 'connected' ? 'Supabase Cloud Terhubung' : 'Mode Lokal + Siap Cloud'}
            </span>
          </div>
        </div>

        {/* KPI Stats */}
        <div className="tenant-stats-grid">
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--amber-50)' }}>
              <Clock size={22} style={{ color: 'var(--amber-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{pendingCount}</div>
              <div className="tenant-stat-label">Menunggu Pembayaran</div>
            </div>
          </div>
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--rose-50)' }}>
              <AlertTriangle size={22} style={{ color: 'var(--rose-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{overdueCount}</div>
              <div className="tenant-stat-label">Terlambat</div>
            </div>
          </div>
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--emerald-50)' }}>
              <Zap size={22} style={{ color: 'var(--emerald-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{scheduledAutoQueue.length}</div>
              <div className="tenant-stat-label">Antrean Otomatis Hari Ini</div>
            </div>
          </div>
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--primary-50)' }}>
              <Send size={22} style={{ color: 'var(--primary-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{sentCount}</div>
              <div className="tenant-stat-label">Notifikasi Terkirim</div>
            </div>
          </div>
        </div>

        {/* Pengaturan Tujuan Pengiriman & Mode Uji Coba */}
        <div
          style={{
            padding: '0.875rem 1.125rem',
            background: testMode ? '#eff6ff' : '#f0fdf4',
            border: `1px solid ${testMode ? '#bfdbfe' : '#bbf7d0'}`,
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.8125rem',
            color: testMode ? '#1e40af' : '#166534',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <Info size={16} className="shrink-0" />
            <span>
              {testMode ? (
                <>
                  <strong>Mode Uji Coba Aktif:</strong> Semua pesan dialihkan ke nomor tes <strong>{testPhone || '-'}</strong>.
                </>
              ) : (
                <>
                  <strong>Siap Pakai:</strong> Pesan menuju nomor WhatsApp masing-masing penghuni. Jadwal Cron otomatis: <strong>H-3, Hari H &amp; Terlambat pukul 08.00 WIB</strong>.
                </>
              )}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {testMode && (
              <input
                type="text"
                className="form-input"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="No. WA Tes"
                style={{ width: '140px', padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
              />
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={testMode}
                onChange={(e) => setTestMode(e.target.checked)}
              />
              <span>Mode Uji Coba</span>
            </label>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="tenant-tabs">
          <button type="button" className={`tenant-tab-btn ${activeTab === 'reminders' ? 'active' : ''}`} onClick={() => setActiveTab('reminders')}>
            <Bell size={15} /> Pengingat Tagihan
            <span className="tenant-tab-count">{reminderBillings.length}</span>
          </button>
          <button type="button" className={`tenant-tab-btn ${activeTab === 'automation' ? 'active' : ''}`} onClick={() => setActiveTab('automation')}>
            <Zap size={15} /> Otomatisasi Jatuh Tempo
            <span className="tenant-tab-count">{scheduledAutoQueue.length}</span>
          </button>
          <button type="button" className={`tenant-tab-btn ${activeTab === 'confirmations' ? 'active' : ''}`} onClick={() => setActiveTab('confirmations')}>
            <CheckCircle2 size={15} /> Konfirmasi Pembayaran
            <span className="tenant-tab-count">{paidBillings.length}</span>
          </button>
          <button type="button" className={`tenant-tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
            <History size={15} /> Riwayat Notifikasi
            <span className="tenant-tab-count">{notificationLog.length}</span>
          </button>
        </div>

        {/* ===== TAB: PENGINGAT TAGIHAN ===== */}
        {activeTab === 'reminders' && (
          <div className="tenant-table-wrap">
            {reminderBillings.length === 0 ? (
              <div className="tenant-empty">
                <Bell size={40} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                <h3>Tidak Ada Tagihan Perlu Pengingat</h3>
                <p>Semua tagihan sudah lunas atau belum ada tagihan yang dibuat.</p>
              </div>
            ) : (
              <table className="tenant-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Penghuni</th>
                    <th>Kamar</th>
                    <th>Total</th>
                    <th>Jatuh Tempo</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {reminderBillings.map((b) => {
                    const badge = getStatusBillingBadge(b.status);
                    return (
                      <tr key={b.id}>
                        <td><span className="billing-invoice-code">{b.invoiceNumber || b.id}</span></td>
                        <td className="tenant-name-cell">{b.tenantName}</td>
                        <td><span className="room-pill">Kamar {b.roomNumber}</span></td>
                        <td><span className="billing-amount unpaid">{formatRupiah(b.totalAmount)}</span></td>
                        <td style={{ fontSize: '0.8125rem' }}>{formatDateIndo(b.dueDate)}</td>
                        <td>
                          <span className={`badge ${badge.className}`}>
                            <span className="badge-dot" style={{ backgroundColor: badge.dotColor }} />
                            {badge.label}
                          </span>
                        </td>
                        <td>
                          <div className="tenant-action-btns">
                            <button type="button" className="tenant-action-btn success" onClick={() => handlePreviewReminder(b)} title="Kirim Pengingat WhatsApp">
                              <MessageCircle size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ===== TAB: OTOMATISASI JATUH TEMPO (CRON) ===== */}
        {activeTab === 'automation' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 className="card-title">Penjadwalan Otomatis Server (Vercel Cron + Supabase)</h3>
                  <p className="card-subtitle">
                    Endpoint <code>/api/cron-reminder</code> berjalan otomatis tiap <strong>08.00 WIB</strong> untuk tagihan <strong>H-3</strong>, <strong>Hari H</strong>, dan <strong>Terlambat</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleRunAutoReminder}
                  disabled={cronRunning}
                >
                  <Play size={14} />
                  <span>{cronRunning ? 'Menjalankan...' : 'Uji Jalankan Cron Sekarang'}</span>
                </button>
              </div>
              <div className="card-body">
                <div className="cashflow-kpi-row" style={{ marginBottom: 0 }}>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Database Cloud</span>
                    <span className="kpi-val" style={{ fontSize: '1rem', color: cloudStatus === 'connected' ? 'var(--emerald-700)' : 'var(--amber-700)' }}>
                      <Cloud size={15} style={{ display: 'inline', marginRight: '0.3rem' }} />
                      {cloudStatus === 'connected' ? 'Supabase Aktif' : 'Belum Disambung'}
                    </span>
                    <span className="kpi-desc">Set env <code>VITE_SUPABASE_URL</code> &amp; <code>SUPABASE_SERVICE_ROLE_KEY</code></span>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">WhatsApp Gateway</span>
                    <span className="kpi-val" style={{ fontSize: '1rem', color: 'var(--primary-700)' }}>
                      Fonnte / Simulasi
                    </span>
                    <span className="kpi-desc">Tambahkan env <code>FONNTE_TOKEN</code> di Vercel untuk kirim nyata</span>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Aturan Trigger</span>
                    <span className="kpi-val" style={{ fontSize: '1rem' }}>H-3, Hari H, Terlambat</span>
                    <span className="kpi-desc">Maksimal 1 pengingat/hari per invoice</span>
                  </div>
                </div>

                {cronFeedback && (
                  <div
                    style={{
                      marginTop: '1rem',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: cronFeedback.ok ? 'var(--emerald-50)' : 'var(--rose-50)',
                      border: `1px solid ${cronFeedback.ok ? 'var(--emerald-100)' : 'var(--rose-100)'}`,
                      color: cronFeedback.ok ? 'var(--emerald-700)' : 'var(--rose-700)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                    }}
                  >
                    {cronFeedback.text}
                  </div>
                )}
              </div>
            </div>

            <div className="tenant-table-wrap">
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--slate-200)' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--slate-900)' }}>
                  Antrean Tagihan Masuk Jadwal Hari Ini ({formatDateIndo(todayIso)})
                </h3>
                <p className="text-xs text-slate-500">
                  Tagihan yang memenuhi kriteria H-3, Hari H jatuh tempo, atau Terlambat.
                </p>
              </div>
              {scheduledAutoQueue.length === 0 ? (
                <div className="tenant-empty">
                  <CheckCircle2 size={38} style={{ color: 'var(--emerald-500)', margin: '0 auto' }} />
                  <h3>Tidak Ada Antrean Pengingat Hari Ini</h3>
                  <p>Tidak ada tagihan yang berada di H-3, Hari H, atau terlambat.</p>
                </div>
              ) : (
                <table className="tenant-table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Penghuni</th>
                      <th>Jatuh Tempo</th>
                      <th>Tahap Pengingat</th>
                      <th>Status Terakhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduledAutoQueue.map(({ billing, stage }) => (
                      <tr key={billing.id}>
                        <td><span className="billing-invoice-code">{billing.invoiceNumber || billing.id}</span></td>
                        <td className="tenant-name-cell">{billing.tenantName}</td>
                        <td style={{ fontSize: '0.8125rem' }}>{formatDateIndo(billing.dueDate)}</td>
                        <td>
                          <span className={`badge ${stage.badgeClass}`}>
                            <span className="badge-dot" />
                            {stage.label}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8125rem' }}>
                          {billing.lastRemindedDate === todayIso ? (
                            <span className="badge badge-success">Sudah diingatkan hari ini</span>
                          ) : (
                            <span className="text-slate-500">Menunggu jadwal 08.00 WIB</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* ===== TAB: KONFIRMASI PEMBAYARAN ===== */}
        {activeTab === 'confirmations' && (
          <div className="tenant-table-wrap">
            {paidBillings.length === 0 ? (
              <div className="tenant-empty">
                <CheckCircle2 size={40} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                <h3>Belum Ada Pembayaran Dikonfirmasi</h3>
                <p>Konfirmasi pembayaran via WhatsApp akan muncul setelah tagihan ditandai lunas.</p>
              </div>
            ) : (
              <table className="tenant-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Penghuni</th>
                    <th>Kamar</th>
                    <th>Total</th>
                    <th>Tanggal Bayar</th>
                    <th>Metode</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paidBillings.map((b) => (
                    <tr key={b.id}>
                      <td><span className="billing-invoice-code">{b.invoiceNumber || b.id}</span></td>
                      <td className="tenant-name-cell">{b.tenantName}</td>
                      <td><span className="room-pill">Kamar {b.roomNumber}</span></td>
                      <td><span className="billing-amount">{formatRupiah(b.totalAmount)}</span></td>
                      <td style={{ fontSize: '0.8125rem' }}>{formatDateIndo(b.paymentDate)}</td>
                      <td style={{ fontSize: '0.8125rem' }}>{b.paymentMethod}</td>
                      <td>
                        <div className="tenant-action-btns">
                          <button type="button" className="tenant-action-btn success" onClick={() => handlePreviewConfirmation(b)} title="Kirim Konfirmasi WhatsApp">
                            <MessageCircle size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ===== TAB: RIWAYAT NOTIFIKASI ===== */}
        {activeTab === 'history' && (
          <div className="tenant-table-wrap">
            {notificationLog.length === 0 ? (
              <div className="tenant-empty">
                <History size={40} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                <h3>Belum Ada Notifikasi Terkirim</h3>
                <p>Riwayat notifikasi WhatsApp akan muncul di sini setelah pengingat dikirim manual maupun otomatis.</p>
              </div>
            ) : (
              <table className="tenant-table">
                <thead>
                  <tr>
                    <th>Waktu Kirim</th>
                    <th>Jenis</th>
                    <th>Invoice</th>
                    <th>Penghuni</th>
                    <th>Nomor WA</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {notificationLog.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontSize: '0.8125rem' }}>{formatDateIndo(log.sentAt.split('T')[0])} {new Date(log.sentAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: log.type.includes('Terlambat') ? 'var(--rose-50)' : log.type.includes('Konfirmasi') ? 'var(--emerald-50)' : 'var(--amber-50)', color: log.type.includes('Terlambat') ? 'var(--rose-700)' : log.type.includes('Konfirmasi') ? 'var(--emerald-700)' : 'var(--amber-700)' }}>
                          {log.type}
                        </span>
                      </td>
                      <td><span className="billing-invoice-code">{log.invoiceNumber}</span></td>
                      <td className="tenant-name-cell">{log.tenantName}</td>
                      <td style={{ fontSize: '0.8125rem' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Phone size={12} className="text-slate-400" />{log.phone}</span></td>
                      <td>
                        <span className={`badge ${log.status === 'terkirim' || log.status === 'terkirim-api' ? 'badge-success' : 'badge-warning'}`}>
                          <span className="badge-dot" />
                          {log.status === 'terkirim-api'
                            ? 'Terkirim API'
                            : log.status === 'terkirim'
                            ? 'Dibuka (wa.me)'
                            : log.status === 'simulasi-cron'
                            ? 'Simulasi Cron'
                            : 'Uji Coba'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ===== MODAL: PREVIEW PESAN WHATSAPP ===== */}
        {previewMsg && (
          <div className="modal-overlay" onClick={() => setPreviewMsg(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
              <div className="modal-header">
                <div className="modal-title">
                  <MessageCircle size={20} style={{ color: '#25D366' }} />
                  <span>{previewMsg.type}</span>
                </div>
                <button type="button" className="btn-icon" onClick={() => setPreviewMsg(null)}>
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.625rem 0.875rem', background: 'var(--slate-50)', border: '1px solid var(--slate-200)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#128C7E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.875rem' }}>
                    {previewMsg.billing.tenantName?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--slate-900)' }}>{previewMsg.billing.tenantName}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--slate-500)' }}>
                      {testMode ? (
                        <>
                          <span style={{ fontWeight: 700, color: 'var(--amber-700)' }}>Mode Uji Coba → {previewMsg.phone}</span>
                          {previewMsg.realPhone && <span style={{ color: 'var(--slate-400)' }}> (asli: {previewMsg.realPhone})</span>}
                        </>
                      ) : (
                        previewMsg.phone || 'No. WA tidak tersedia'
                      )}
                    </p>
                  </div>
                </div>

                <label className="form-label"><span>Pratinjau Pesan</span></label>
                <div style={{ background: '#efeae2', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '0.75rem', border: '1px solid #d1d7db' }}>
                  <div style={{ background: '#e7ffdb', borderRadius: '10px 0 10px 10px', padding: '0.75rem 1rem', maxWidth: '95%', fontSize: '0.8125rem', color: '#111b21', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    {previewMsg.message}
                  </div>
                </div>
              </div>
              <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setPreviewMsg(null)}>Batal</button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleSendViaServerApi}
                  disabled={!previewMsg.phone}
                  title="Kirim otomatis lewat endpoint /api/send-whatsapp (membutuhkan FONNTE_TOKEN di Vercel)"
                >
                  <Zap size={15} />
                  <span>Kirim via API Server</span>
                </button>
                <button type="button" className="btn btn-primary" onClick={handleSend} disabled={!previewMsg.phone}>
                  <Send size={16} />
                  <span>Kirim via WhatsApp</span>
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

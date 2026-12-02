import React, { useState } from 'react';
import { User, ShieldCheck, CreditCard, KeyRound, RefreshCw, Loader2, CheckCircle2, Info } from 'lucide-react';
import {
  formatRupiah,
  formatDateIndo,
  getStatusBillingBadge,
  getBillingBreakdown,
} from '../../utils/formatters';
import { PROPERTY_INFO } from '../../data/mockData';
import { payBilling, checkBillingStatus, pollUntilPaid } from '../../lib/paymentClient';

export default function TenantDashboardView({
  currentTenant,
  room,
  billings,
  onOpenInvoiceModal,
  onBillingPaidOnline,
  onOpenPinChange,
}) {
  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState(null); // { type: 'info'|'error'|'success', text }
  const [checking, setChecking] = useState(false);

  if (!currentTenant) {
    return (
      <div className="card p-6 text-center">
        <p className="text-muted">Data akun tenant belum dipilih.</p>
      </div>
    );
  }

  // Filter bills for this tenant only (SOT Rule: Tenant only accesses their own data)
  const tenantBillings = billings
    .filter((b) => b.tenantId === currentTenant.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const activeBill = tenantBillings.find((b) => b.status !== 'paid') || tenantBillings[0];
  const activeBreakdown = getBillingBreakdown(activeBill);
  const roomNumberLabel = room?.number || currentTenant.roomNumber || currentTenant.lastRoomNumber || '-';
  const leaseStartDate = currentTenant.leaseStart || currentTenant.startDate;

  const handlePayNow = async () => {
    if (!activeBill || activeBill.status === 'paid') return;
    setPaying(true);
    setPayMsg(null);
    try {
      const { orderId } = await payBilling(activeBill.id);
      // Halaman Duitku sudah terbuka di tab baru.
      // Tampilkan pesan instruksi + mulai polling status.
      setPayMsg({
        type: 'info',
        text: 'Halaman pembayaran Duitku telah dibuka di tab baru. Selesaikan pembayaran di sana, lalu klik "Cek Status Pembayaran" untuk memperbarui.',
      });
      // Polling otomatis sampai 2 menit
      pollUntilPaid(activeBill.id, {
        intervalMs: 5000,
        timeoutMs: 120000,
        onTick: (status) => {
          if (status === 'paid') {
            onBillingPaidOnline(activeBill.id, orderId);
            setPayMsg({ type: 'success', text: 'Pembayaran terkonfirmasi. Tagihan Anda kini LUNAS!' });
          }
        },
      }).catch(() => {});
    } catch (err) {
      setPayMsg({ type: 'error', text: err.message || 'Terjadi kesalahan saat membuka pembayaran.' });
    } finally {
      setPaying(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!activeBill) return;
    setChecking(true);
    try {
      const { status, midtransStatus } = await checkBillingStatus(activeBill.id);
      if (status === 'paid') {
        onBillingPaidOnline(activeBill.id, activeBill.midtransOrderId);
        setPayMsg({ type: 'success', text: 'Pembayaran terkonfirmasi. Tagihan LUNAS.' });
      } else {
        setPayMsg({
          type: 'info',
          text: `Status saat ini: belum lunas${midtransStatus ? ` (Midtrans: ${midtransStatus})` : ''}.`,
        });
      }
    } catch (err) {
      setPayMsg({ type: 'error', text: err.message || 'Gagal mengecek status.' });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="tenant-view-container animate-fade-in">
      {/* Banner SOT Proteksi Akses */}
      <div className="tenant-privacy-banner">
        <ShieldCheck size={18} className="text-emerald" />
        <div>
          <span className="font-semibold text-xs text-slate-800">Ruang Data Pribadi Penghuni (SOT Modul 3 & 6)</span>
          <p className="text-xs text-slate-600 mt-0.5">
            Sesuai ketentuan, Anda sedang melihat profil dan tagihan milik <strong>{currentTenant.name}</strong> secara privat.
          </p>
        </div>
      </div>

      <div className="tenant-grid-layout mt-4">
        {/* Profil Penghuni & Kamar */}
        <div className="card tenant-profile-card">
          <div className="card-header">
            <h3 className="card-title">Profil & Informasi Kamar</h3>
            <span className="badge badge-info">Penghuni Aktif</span>
          </div>
          <div className="card-body">
            <div className="tenant-avatar-row">
              <div className="tenant-large-avatar">
                <User size={30} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-lg">{currentTenant.name}</h4>
                <p className="text-xs text-muted">{currentTenant.phone}</p>
                <p className="text-xs text-muted">No. Identitas: {currentTenant.idNumber}</p>
              </div>
            </div>

            <div className="divider my-4"></div>

            <div className="tenant-detail-list">
              <div className="detail-item">
                <span className="detail-label">Kamar Yang Ditempati</span>
                <span className="detail-val font-bold text-primary">Kamar {roomNumberLabel} (Lt. {room?.floor || 1})</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Tanggal Mulai Sewa</span>
                <span className="detail-val">{formatDateIndo(leaseStartDate)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Siklus Pembayaran</span>
                <span className="detail-val">Bulanan (Tiap Tanggal 10)</span>
              </div>
            </div>

            <div className="divider my-4"></div>

            {/* Keamanan Akun */}
            <button
              type="button"
              className="btn btn-secondary btn-sm w-full"
              onClick={onOpenPinChange}
            >
              <KeyRound size={16} />
              <span>Ganti PIN Akun</span>
            </button>
            <p className="text-xs text-muted mt-2" style={{ textAlign: 'center' }}>
              Perubahan data profil hanya dapat dilakukan oleh pengelola.
            </p>
          </div>
        </div>

        {/* Tagihan Bulan Berjalan */}
        <div className="card tenant-active-bill-card">
          <div className="card-header">
            <h3 className="card-title">Tagihan Sewa Bulan Ini</h3>
            {activeBill && (
              <span className={`badge ${getStatusBillingBadge(activeBill.status).className}`}>
                <span className="badge-dot"></span>
                {getStatusBillingBadge(activeBill.status).label}
              </span>
            )}
          </div>
          <div className="card-body">
            {activeBill ? (
              <div>
                <div className="bill-big-amount">
                  <span className="amount-label">Total Yang Harus Dibayar:</span>
                  <div className="amount-number">{formatRupiah(activeBill.totalAmount)}</div>
                  <span className="text-xs text-muted">Jatuh Tempo: <strong>{formatDateIndo(activeBill.dueDate)}</strong></span>
                </div>

                <div className="divider my-3"></div>

                <div className="bill-breakdown-list">
                  <div className="breakdown-row">
                    <span>Sewa Kamar ({activeBill.period})</span>
                    <span>{formatRupiah(activeBreakdown.rentAmount)}</span>
                  </div>
                  {activeBreakdown.additionalFee > 0 && (
                    <div className="breakdown-row">
                      <span>Tambahan Penghuni Ekstra</span>
                      <span>{formatRupiah(activeBreakdown.additionalFee)}</span>
                    </div>
                  )}
                  <div className="breakdown-row">
                    <span>Iuran Kebersihan &amp; Air</span>
                    <span>{formatRupiah(activeBreakdown.waterGarbageAmount)}</span>
                  </div>
                </div>

                {/* Pembayaran Online Midtrans */}
                {activeBill.status !== 'paid' ? (
                  <div style={{ marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary w-full"
                      onClick={handlePayNow}
                      disabled={paying}
                    >
                      {paying ? <Loader2 size={16} className="spin" /> : <CreditCard size={16} />}
                      <span>{paying ? 'Membuka Pembayaran…' : 'Bayar Sekarang (Online)'}</span>
                    </button>
                    <p className="text-xs text-muted mt-2" style={{ textAlign: 'center' }}>
                      QRIS, Virtual Account, GoPay, OVO, Dana, Alfamart/Indomaret — diproses Duitku.
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm w-full mt-2"
                      onClick={handleCheckStatus}
                      disabled={checking}
                    >
                      {checking ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
                      <span>Cek Status Pembayaran</span>
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      marginTop: '1rem',
                      background: '#ecfdf5',
                      border: '1px solid #6ee7b7',
                      borderRadius: 'var(--radius-md, 10px)',
                      color: '#047857',
                      fontSize: '0.875rem',
                    }}
                  >
                    <CheckCircle2 size={18} />
                    Tagihan bulan ini sudah LUNAS. Terima kasih!
                  </div>
                )}

                {payMsg && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      alignItems: 'flex-start',
                      padding: '0.75rem 1rem',
                      marginTop: '0.75rem',
                      borderRadius: 'var(--radius-md, 10px)',
                      fontSize: '0.8125rem',
                      border: '1px solid',
                      ...(payMsg.type === 'success'
                        ? { background: '#ecfdf5', borderColor: '#6ee7b7', color: '#047857' }
                        : payMsg.type === 'error'
                        ? { background: '#fef2f2', borderColor: '#fca5a5', color: '#b91c1c' }
                        : { background: '#eff6ff', borderColor: '#93c5fd', color: '#1d4ed8' }),
                    }}
                  >
                    {payMsg.type === 'success' ? (
                      <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    ) : (
                      <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    )}
                    <span>{payMsg.text}</span>
                  </div>
                )}

                <div className="divider my-3"></div>

                <div className="bank-info-box">
                  <span className="text-xs font-semibold text-slate-700">Alternatif — Transfer Manual:</span>
                  <p className="text-xs text-slate-600 mt-1">
                    Silakan transfer ke rekening <strong>{PROPERTY_INFO.bankAccount.bank} {PROPERTY_INFO.bankAccount.accountNumber}</strong> a.n <strong>{PROPERTY_INFO.bankAccount.accountHolder}</strong>.
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Setelah transfer, konfirmasi bukti pembayaran dapat dikirimkan kepada pengelola via WhatsApp.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm w-full mt-4"
                  onClick={() => onOpenInvoiceModal(activeBill)}
                >
                  Lihat Kuitansi / Rincian Tagihan
                </button>
              </div>
            ) : (
              <p className="text-muted text-center py-4">Belum ada tagihan aktif untuk periode ini.</p>
            )}
          </div>
        </div>
      </div>

      {/* Riwayat Tagihan Milik Penghuni */}
      <div className="card mt-4">
        <div className="card-header">
          <h3 className="card-title">Riwayat Pembayaran Anda</h3>
          <span className="text-xs text-muted">Hanya menampilkan riwayat pribadi</span>
        </div>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>No. Invoice</th>
                <th>Periode</th>
                <th>Jatuh Tempo</th>
                <th>Nominal</th>
                <th>Metode</th>
                <th>Status</th>
                <th>Tanggal Bayar</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tenantBillings.map((b) => {
                const badge = getStatusBillingBadge(b.status);
                return (
                  <tr key={b.id}>
                    <td><span className="invoice-code">{b.invoiceNumber || b.id}</span></td>
                    <td>{b.period}</td>
                    <td>{formatDateIndo(b.dueDate)}</td>
                    <td className="font-semibold">{formatRupiah(b.totalAmount)}</td>
                    <td>
                      <span className="text-xs">{b.paymentMethod || '-'}</span>
                    </td>
                    <td>
                      <span className={`badge ${badge.className}`}>
                        <span className="badge-dot"></span>
                        {badge.label}
                      </span>
                    </td>
                    <td>{b.paymentDate ? formatDateIndo(b.paymentDate) : '-'}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenInvoiceModal(b)}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

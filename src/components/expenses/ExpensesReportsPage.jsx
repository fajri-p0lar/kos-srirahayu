import React, { useState, useMemo, useCallback } from 'react';
import {
  Receipt,
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Search,
  Edit3,
  Trash2,
  Download,
  Printer,
  Calendar,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import ExpenseFormModal from './ExpenseFormModal';
import { EXPENSE_CATEGORIES } from '../../data/mockData';
import {
  formatRupiah,
  formatDateIndo,
  formatPeriodLabel,
  toYearMonthKey,
} from '../../utils/formatters';

const CATEGORY_STYLE_MAP = {
  Listrik: { bg: '#fef3c7', color: '#b45309', bar: '#f59e0b' },
  Air: { bg: '#dbeafe', color: '#1d4ed8', bar: '#3b82f6' },
  Internet: { bg: '#e0e7ff', color: '#4338ca', bar: '#6366f1' },
  Kebersihan: { bg: '#d1fae5', color: '#047857', bar: '#10b981' },
  Perawatan: { bg: '#ffe4e6', color: '#be123c', bar: '#f43f5e' },
  Renovasi: { bg: '#f3e8ff', color: '#7e22ce', bar: '#a855f7' },
  Lainnya: { bg: '#f1f5f9', color: '#475569', bar: '#64748b' },
};

export default function ExpensesReportsPage({
  expenses = [],
  billings = [],
  cashFlowHistory = [],
  onUpdateExpenses,
  canEdit = true,
}) {
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'reports'
  const [periodMode, setPeriodMode] = useState('all'); // 'all' | 'month' | 'year'
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const latestExpense = expenses[0]?.date?.slice(0, 7);
    return latestExpense || new Date().toISOString().slice(0, 7);
  });
  const [selectedYear, setSelectedYear] = useState('2026');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Kumpulan tahun yang tersedia dari data
  const availableYears = useMemo(() => {
    const years = new Set(['2026']);
    expenses.forEach((e) => {
      if (e.date && e.date.length >= 4) years.add(e.date.slice(0, 4));
    });
    billings.forEach((b) => {
      const ym = toYearMonthKey(b.period) || (b.dueDate ? b.dueDate.slice(0, 7) : '');
      if (ym.length >= 4) years.add(ym.slice(0, 4));
    });
    return Array.from(years).sort().reverse();
  }, [expenses, billings]);

  // Helper filter periode untuk expense & billing
  const matchPeriod = useCallback(
    (ymKey) => {
      if (periodMode === 'all') return true;
      if (!ymKey) return false;
      if (periodMode === 'month') return ymKey === selectedMonth;
      if (periodMode === 'year') return ymKey.startsWith(selectedYear);
      return true;
    },
    [periodMode, selectedMonth, selectedYear]
  );

  // Data pengeluaran terfilter
  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        const ym = e.date ? e.date.slice(0, 7) : '';
        if (!matchPeriod(ym)) return false;
        if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            e.description?.toLowerCase().includes(q) ||
            e.category?.toLowerCase().includes(q) ||
            e.notes?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [expenses, matchPeriod, categoryFilter, searchQuery]);

  // Tagihan terfilter periode untuk perhitungan pemasukan & piutang
  const periodBillings = useMemo(() => {
    return billings.filter((b) => {
      const ym = toYearMonthKey(b.period) || (b.dueDate ? b.dueDate.slice(0, 7) : '');
      return matchPeriod(ym);
    });
  }, [billings, matchPeriod]);

  // Pengeluaran dalam periode (tanpa filter kategori/search untuk KPI keseluruhan periode)
  const periodExpenses = useMemo(() => {
    return expenses.filter((e) => matchPeriod(e.date ? e.date.slice(0, 7) : ''));
  }, [expenses, matchPeriod]);

  const totalIncomePaid = periodBillings
    .filter((b) => b.status === 'paid')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const totalUnpaidReceivable = periodBillings
    .filter((b) => b.status !== 'paid')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const totalExpensePeriod = periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const netProfit = totalIncomePaid - totalExpensePeriod;

  // Agregasi per kategori pengeluaran
  const categoryBreakdown = useMemo(() => {
    const map = {};
    EXPENSE_CATEGORIES.forEach((c) => {
      map[c] = 0;
    });
    periodExpenses.forEach((e) => {
      const cat = map[e.category] !== undefined ? e.category : 'Lainnya';
      map[cat] += e.amount || 0;
    });
    return Object.entries(map)
      .map(([category, total]) => ({
        category,
        total,
        percent: totalExpensePeriod > 0 ? Math.round((total / totalExpensePeriod) * 100) : 0,
      }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [periodExpenses, totalExpensePeriod]);

  // Rekapitulasi laporan bulanan dinamis (gabungan transaksi aktual + histori historis)
  const monthlyReportRows = useMemo(() => {
    const rowMap = new Map();

    // Seed dari cashFlowHistory jika bukan filter bulan tunggal
    cashFlowHistory.forEach((h) => {
      const shortMap = {
        Jan: '01', Feb: '02', Mar: '03', Apr: '04', Mei: '05', Jun: '06',
        Jul: '07', Agu: '08', Sep: '09', Okt: '10', Nov: '11', Des: '12',
      };
      const parts = String(h.month || '').split(/\s+/);
      if (parts.length === 2 && shortMap[parts[0]]) {
        const ym = `${parts[1]}-${shortMap[parts[0]]}`;
        rowMap.set(ym, {
          ym,
          label: formatPeriodLabel(ym),
          income: h.income || 0,
          expense: h.expense || 0,
          source: 'Histori',
        });
      }
    });

    // Hitung agregasi live dari billings & expenses per bulan YYYY-MM (menimpa bulan berjalan agar real-time)
    const liveMonths = new Set();
    billings.forEach((b) => {
      const ym = toYearMonthKey(b.period) || (b.dueDate ? b.dueDate.slice(0, 7) : '');
      if (ym) liveMonths.add(ym);
    });
    expenses.forEach((e) => {
      const ym = e.date ? e.date.slice(0, 7) : '';
      if (ym) liveMonths.add(ym);
    });

    liveMonths.forEach((ym) => {
      const inc = billings
        .filter((b) => b.status === 'paid' && (toYearMonthKey(b.period) || b.dueDate?.slice(0, 7)) === ym)
        .reduce((s, b) => s + (b.totalAmount || 0), 0);
      const exp = expenses
        .filter((e) => e.date?.slice(0, 7) === ym)
        .reduce((s, e) => s + (e.amount || 0), 0);
      rowMap.set(ym, {
        ym,
        label: formatPeriodLabel(ym),
        income: inc,
        expense: exp,
        source: 'Aktual Live',
      });
    });

    return Array.from(rowMap.values())
      .filter((r) => matchPeriod(r.ym))
      .sort((a, b) => b.ym.localeCompare(a.ym));
  }, [billings, expenses, cashFlowHistory, matchPeriod]);

  // CRUD Handlers
  const handleSaveExpense = (expenseData) => {
    if (editingExpense) {
      const updated = expenses.map((e) => (e.id === expenseData.id ? expenseData : e));
      onUpdateExpenses(updated);
      showToast(`Pengeluaran "${expenseData.description}" berhasil diperbarui.`);
    } else {
      onUpdateExpenses([expenseData, ...expenses]);
      showToast(`Pengeluaran "${expenseData.description}" berhasil dicatat.`);
    }
    setEditingExpense(null);
  };

  const handleConfirmDelete = () => {
    if (!expenseToDelete) return;
    const updated = expenses.filter((e) => e.id !== expenseToDelete.id);
    onUpdateExpenses(updated);
    showToast(`Pengeluaran "${expenseToDelete.description}" telah dihapus.`);
    setExpenseToDelete(null);
  };

  // Export CSV laporan
  const handleExportCsv = () => {
    const header = ['Tanggal', 'Kategori', 'Deskripsi', 'Nominal (Rp)', 'Catatan'];
    const rows = filteredExpenses.map((e) => [
      e.date,
      e.category,
      `"${(e.description || '').replace(/"/g, '""')}"`,
      e.amount,
      `"${(e.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-pengeluaran-kos-srirahayu-${periodMode}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Laporan pengeluaran berhasil diunduh dalam format CSV.');
  };

  const periodSubtitle =
    periodMode === 'month'
      ? `Periode ${formatPeriodLabel(selectedMonth)}`
      : periodMode === 'year'
      ? `Tahun ${selectedYear}`
      : 'Semua Periode Tercatat';

  return (
    <div className="page-wrapper animate-fade-in">
      <div className="tenant-module-container">
        {/* Header Banner */}
        <div className="module-header-banner">
          <div className="module-header-info">
            <div
              className="module-header-icon"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
            >
              <Receipt size={26} />
            </div>
            <div>
              <h2 className="module-header-title">Pengeluaran &amp; Laporan Keuangan</h2>
              <p className="module-header-desc">
                Pencatatan biaya operasional kos, rekapitulasi arus kas bulanan/tahunan, dan perhitungan laba bersih.
              </p>
            </div>
          </div>

          <div className="module-header-actions">
            <button
              type="button"
              className="btn btn-sm"
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
              onClick={handleExportCsv}
              disabled={filteredExpenses.length === 0}
            >
              <Download size={15} />
              <span>Export CSV</span>
            </button>
            {canEdit && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditingExpense(null);
                  setIsFormOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Catat Pengeluaran</span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="tenant-stats-grid">
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--emerald-50)' }}>
              <Wallet size={22} style={{ color: 'var(--emerald-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{formatRupiah(totalIncomePaid)}</div>
              <div className="tenant-stat-label">Pemasukan Lunas ({periodSubtitle})</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--rose-50)' }}>
              <TrendingDown size={22} style={{ color: 'var(--rose-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{formatRupiah(totalExpensePeriod)}</div>
              <div className="tenant-stat-label">Biaya Operasional ({periodExpenses.length} pos)</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div
              className="tenant-stat-icon"
              style={{ background: netProfit >= 0 ? 'var(--primary-50)' : 'var(--rose-50)' }}
            >
              <TrendingUp
                size={22}
                style={{ color: netProfit >= 0 ? 'var(--primary-600)' : 'var(--rose-600)' }}
              />
            </div>
            <div>
              <div
                className="tenant-stat-value"
                style={{ color: netProfit >= 0 ? 'var(--primary-700)' : 'var(--rose-600)' }}
              >
                {formatRupiah(netProfit)}
              </div>
              <div className="tenant-stat-label">Laba Bersih Operasional</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--amber-50)' }}>
              <AlertTriangle size={22} style={{ color: 'var(--amber-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{formatRupiah(totalUnpaidReceivable)}</div>
              <div className="tenant-stat-label">Piutang Belum Tertagih</div>
            </div>
          </div>
        </div>

        {/* Filter Periode Bar */}
        <div
          className="card"
          style={{
            padding: '0.875rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--slate-700)' }}>
              <Calendar size={15} className="text-primary" />
              Filter Periode:
            </span>
            <div className="billing-filter-tabs">
              <button
                type="button"
                className={`billing-filter-tab ${periodMode === 'all' ? 'active' : ''}`}
                onClick={() => setPeriodMode('all')}
              >
                Semua
              </button>
              <button
                type="button"
                className={`billing-filter-tab ${periodMode === 'month' ? 'active' : ''}`}
                onClick={() => setPeriodMode('month')}
              >
                Bulanan
              </button>
              <button
                type="button"
                className={`billing-filter-tab ${periodMode === 'year' ? 'active' : ''}`}
                onClick={() => setPeriodMode('year')}
              >
                Tahunan
              </button>
            </div>

            {periodMode === 'month' && (
              <input
                type="month"
                className="filter-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            )}

            {periodMode === 'year' && (
              <select
                className="filter-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>Tahun {y}</option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Cetak Laporan</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="tenant-tabs">
          <button
            type="button"
            className={`tenant-tab-btn ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            <Receipt size={15} />
            <span>Biaya Operasional</span>
            <span className="tenant-tab-count">{filteredExpenses.length}</span>
          </button>
          <button
            type="button"
            className={`tenant-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <BarChart3 size={15} />
            <span>Rekapitulasi &amp; Laba Bersih</span>
            <span className="tenant-tab-count">{monthlyReportRows.length}</span>
          </button>
        </div>

        {/* TAB 1: PENGELUARAN OPERASIONAL */}
        {activeTab === 'expenses' && (
          <>
            <div className="tenant-toolbar">
              <div className="tenant-toolbar-left">
                <div className="table-search-box">
                  <Search size={16} className="search-icon" />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Cari deskripsi atau kategori pengeluaran..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="clear-search-btn"
                      onClick={() => setSearchQuery('')}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  className="filter-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="text-xs font-semibold text-slate-500">
                Total ditampilkan:{' '}
                <strong className="text-rose-600">
                  {formatRupiah(filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0))}
                </strong>
              </div>
            </div>

            <div className="tenant-table-wrap">
              {filteredExpenses.length === 0 ? (
                <div className="tenant-empty">
                  <Receipt size={40} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                  <h3>Belum Ada Data Pengeluaran</h3>
                  <p>
                    Tidak ada pengeluaran tercatat pada filter ini. Klik &ldquo;Catat Pengeluaran&rdquo; untuk menambahkan biaya operasional.
                  </p>
                </div>
              ) : (
                <table className="tenant-table">
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Kategori</th>
                      <th>Deskripsi Pengeluaran</th>
                      <th>Nominal</th>
                      {canEdit && <th style={{ textAlign: 'right' }}>Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((exp) => {
                      const st = CATEGORY_STYLE_MAP[exp.category] || CATEGORY_STYLE_MAP.Lainnya;
                      return (
                        <tr key={exp.id}>
                          <td style={{ fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                            {formatDateIndo(exp.date)}
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '0.2rem 0.6rem',
                                borderRadius: '9999px',
                                background: st.bg,
                                color: st.color,
                              }}
                            >
                              {exp.category}
                            </span>
                          </td>
                          <td>
                            <div className="font-semibold text-slate-800">{exp.description}</div>
                            {exp.notes && (
                              <div className="text-xs text-slate-500 mt-0.5">{exp.notes}</div>
                            )}
                          </td>
                          <td>
                            <span className="billing-amount unpaid">{formatRupiah(exp.amount)}</span>
                          </td>
                          {canEdit && (
                            <td>
                              <div className="tenant-action-btns">
                                <button
                                  type="button"
                                  className="tenant-action-btn"
                                  title="Edit Pengeluaran"
                                  onClick={() => {
                                    setEditingExpense(exp);
                                    setIsFormOpen(true);
                                  }}
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="tenant-action-btn danger"
                                  title="Hapus Pengeluaran"
                                  onClick={() => setExpenseToDelete(exp)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* TAB 2: REKAPITULASI & LAPORAN LABA BERSIH */}
        {activeTab === 'reports' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Breakdown Kategori Pengeluaran */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Distribusi Pengeluaran per Kategori</h3>
                  <p className="card-subtitle">{periodSubtitle}</p>
                </div>
                <span className="badge badge-neutral">{formatRupiah(totalExpensePeriod)}</span>
              </div>
              <div className="card-body">
                {categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada data pengeluaran pada periode ini.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    {categoryBreakdown.map((item) => {
                      const st = CATEGORY_STYLE_MAP[item.category] || CATEGORY_STYLE_MAP.Lainnya;
                      return (
                        <div key={item.category}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.8125rem',
                              marginBottom: '0.35rem',
                            }}
                          >
                            <span className="font-semibold text-slate-700">
                              {item.category} ({item.percent}%)
                            </span>
                            <span className="font-bold text-slate-900">
                              {formatRupiah(item.total)}
                            </span>
                          </div>
                          <div
                            style={{
                              width: '100%',
                              height: '8px',
                              background: 'var(--slate-100)',
                              borderRadius: '9999px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${item.percent}%`,
                                height: '100%',
                                background: st.bar,
                                borderRadius: '9999px',
                                transition: 'width 0.3s ease',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Tabel Rekapitulasi Arus Kas Bulanan */}
            <div className="tenant-table-wrap">
              <div
                style={{
                  padding: '1rem 1.25rem',
                  borderBottom: '1px solid var(--slate-200)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--slate-900)' }}>
                    Rekapitulasi Arus Kas &amp; Laba Bersih Bulanan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Rumus: Laba Bersih = Pemasukan Sewa Lunas − Biaya Operasional
                  </p>
                </div>
              </div>

              {monthlyReportRows.length === 0 ? (
                <div className="tenant-empty">
                  <BarChart3 size={38} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                  <h3>Tidak Ada Data Laporan pada Periode Ini</h3>
                </div>
              ) : (
                <table className="tenant-table">
                  <thead>
                    <tr>
                      <th>Periode</th>
                      <th>Pemasukan Sewa</th>
                      <th>Biaya Operasional</th>
                      <th>Laba Bersih</th>
                      <th>Margin</th>
                      <th>Sumber Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyReportRows.map((row) => {
                      const net = row.income - row.expense;
                      const margin = row.income > 0 ? Math.round((net / row.income) * 100) : 0;
                      return (
                        <tr key={row.ym}>
                          <td className="font-semibold text-slate-900">{row.label}</td>
                          <td style={{ color: 'var(--emerald-700)', fontWeight: 600 }}>
                            {formatRupiah(row.income)}
                          </td>
                          <td style={{ color: 'var(--rose-600)', fontWeight: 600 }}>
                            {formatRupiah(row.expense)}
                          </td>
                          <td
                            style={{
                              fontWeight: 800,
                              color: net >= 0 ? 'var(--primary-700)' : 'var(--rose-700)',
                            }}
                          >
                            {formatRupiah(net)}
                          </td>
                          <td>
                            <span className={`badge ${net >= 0 ? 'badge-success' : 'badge-danger'}`}>
                              {margin}%
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${row.source === 'Aktual Live' ? 'badge-info' : 'badge-neutral'}`}>
                              {row.source}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Modal Form Tambah / Edit Pengeluaran */}
        {isFormOpen && (
          <ExpenseFormModal
            key={editingExpense ? editingExpense.id : 'new-expense'}
            isOpen={isFormOpen}
            onClose={() => {
              setIsFormOpen(false);
              setEditingExpense(null);
            }}
            onSave={handleSaveExpense}
            editingExpense={editingExpense}
          />
        )}

        {/* Modal Konfirmasi Hapus */}
        {expenseToDelete && (
          <div className="modal-overlay" onClick={() => setExpenseToDelete(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
              <div className="modal-header">
                <div className="modal-title">
                  <AlertTriangle size={20} className="text-rose-500" />
                  <span>Hapus Pengeluaran</span>
                </div>
                <button type="button" className="btn-icon" onClick={() => setExpenseToDelete(null)}>
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body" style={{ padding: '1.5rem' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--slate-600)' }}>
                  Hapus catatan pengeluaran <strong>{expenseToDelete.description}</strong> sebesar{' '}
                  <strong>{formatRupiah(expenseToDelete.amount)}</strong>?
                </p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setExpenseToDelete(null)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ background: 'var(--rose-600)', color: '#fff' }}
                  onClick={handleConfirmDelete}
                >
                  <Trash2 size={15} /> Hapus
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="tenant-toast">
            <CheckCircle2 size={16} className="text-emerald-400" />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

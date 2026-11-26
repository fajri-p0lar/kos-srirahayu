import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  UserCheck,
  KeyRound,
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Database,
  RefreshCw,
  Eye,
  Lock,
} from 'lucide-react';
import UserFormModal from './UserFormModal';
import { DATA_VERSION } from '../../data/mockData';
import { formatDateIndo } from '../../utils/formatters';

const ROLE_META = {
  owner: { label: 'Owner / Pemilik', badgeClass: 'badge-info' },
  admin: { label: 'Admin / Pengelola', badgeClass: 'badge-success' },
  tenant: { label: 'Tenant / Penghuni', badgeClass: 'badge-warning' },
};

const PERMISSION_MATRIX = [
  { feature: 'Website Publik & Katalog Kamar', owner: true, admin: true, tenant: true },
  { feature: 'Dashboard Ringkasan Operasional', owner: true, admin: true, tenant: false },
  { feature: 'Manajemen Kamar & Tipe Kamar (CRUD)', owner: false, admin: true, tenant: false },
  { feature: 'Manajemen Penghuni & Tagihan (CRUD)', owner: false, admin: true, tenant: false },
  { feature: 'Notifikasi & Pengingat WhatsApp', owner: true, admin: true, tenant: false },
  { feature: 'Pencatatan Biaya Operasional', owner: false, admin: true, tenant: false },
  { feature: 'Laporan Keuangan & Laba Bersih', owner: true, admin: true, tenant: false },
  { feature: 'Manajemen Pengguna & Audit Sistem', owner: true, admin: true, tenant: false },
  { feature: 'Portal Pribadi Penghuni (Data Sendiri)', owner: false, admin: false, tenant: true },
];

export default function UserManagementPage({
  users = [],
  tenants = [],
  rooms = [],
  billings = [],
  expenses = [],
  waLogs = [],
  activeUser,
  onUpdateUsers,
  onSwitchUser,
  onResetDatabase,
  onRestoreDummyData,
}) {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'permissions' | 'audit'
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const ownerCount = users.filter((u) => u.role === 'owner').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const tenantUserCount = users.filter((u) => u.role === 'tenant').length;
  const activeCount = users.filter((u) => u.status !== 'inactive').length;

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.fullName?.toLowerCase().includes(q) ||
          u.username?.toLowerCase().includes(q) ||
          u.phone?.includes(q)
        );
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

  const handleSaveUser = (userData) => {
    if (editingUser) {
      const updated = users.map((u) => (u.id === userData.id ? userData : u));
      onUpdateUsers(updated);
      if (activeUser?.id === userData.id) {
        onSwitchUser(userData);
      }
      showToast(`Akun "${userData.fullName}" berhasil diperbarui.`);
    } else {
      onUpdateUsers([...users, userData]);
      showToast(`Akun "${userData.fullName}" (${ROLE_META[userData.role]?.label}) berhasil ditambahkan.`);
    }
    setEditingUser(null);
  };

  const handleDeleteUser = (user) => {
    if (activeUser?.id === user.id) {
      showToast('Tidak dapat menghapus akun yang sedang aktif digunakan.');
      return;
    }
    onUpdateUsers(users.filter((u) => u.id !== user.id));
    showToast(`Akun "${user.fullName}" dihapus.`);
  };

  const handleToggleStatus = (user) => {
    if (activeUser?.id === user.id) {
      showToast('Tidak dapat menonaktifkan akun yang sedang aktif digunakan.');
      return;
    }
    const nextStatus = user.status === 'inactive' ? 'active' : 'inactive';
    const updated = users.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u));
    onUpdateUsers(updated);
    showToast(`Status akun "${user.fullName}" diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`);
  };

  return (
    <div className="page-wrapper animate-fade-in">
      <div className="tenant-module-container">
        {/* Header Banner */}
        <div className="module-header-banner">
          <div className="module-header-info">
            <div
              className="module-header-icon"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)' }}
            >
              <ShieldAlert size={26} />
            </div>
            <div>
              <h2 className="module-header-title">Manajemen Pengguna &amp; Hak Akses</h2>
              <p className="module-header-desc">
                Pengelolaan akun Owner, Admin/Pengelola, dan Tenant dengan kontrol akses berjenjang (RBAC).
              </p>
            </div>
          </div>

          <div className="module-header-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingUser(null);
                setIsFormOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Tambah Pengguna</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="tenant-stats-grid">
          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--indigo-50)' }}>
              <Users size={22} style={{ color: 'var(--indigo-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{users.length}</div>
              <div className="tenant-stat-label">Total Akun ({activeCount} Aktif)</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--primary-50)' }}>
              <ShieldCheck size={22} style={{ color: 'var(--primary-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{ownerCount}</div>
              <div className="tenant-stat-label">Akun Owner (Pemilik)</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--emerald-50)' }}>
              <UserCheck size={22} style={{ color: 'var(--emerald-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{adminCount}</div>
              <div className="tenant-stat-label">Akun Admin / Pengelola</div>
            </div>
          </div>

          <div className="tenant-stat-card">
            <div className="tenant-stat-icon" style={{ background: 'var(--amber-50)' }}>
              <KeyRound size={22} style={{ color: 'var(--amber-600)' }} />
            </div>
            <div>
              <div className="tenant-stat-value">{tenantUserCount}</div>
              <div className="tenant-stat-label">Akun Portal Penghuni</div>
            </div>
          </div>
        </div>

        {/* Active Role Info Banner */}
        {activeUser && (
          <div
            style={{
              padding: '0.875rem 1.125rem',
              background: '#eef2ff',
              border: '1px solid #c7d2fe',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.8125rem',
              color: '#312e81',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={17} />
              <span>
                Sesi Aktif Saat Ini: <strong>{activeUser.fullName}</strong> (<code>@{activeUser.username}</code>) —{' '}
                <strong>{ROLE_META[activeUser.role]?.label || activeUser.role}</strong>
              </span>
            </div>
            <span className="text-xs" style={{ color: '#4338ca' }}>
              Klik tombol &ldquo;Masuk Sebagai&rdquo; pada tabel untuk menguji perspektif hak akses Owner, Admin, atau Penghuni.
            </span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="tenant-tabs">
          <button
            type="button"
            className={`tenant-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={15} />
            <span>Daftar Akun</span>
            <span className="tenant-tab-count">{users.length}</span>
          </button>
          <button
            type="button"
            className={`tenant-tab-btn ${activeTab === 'permissions' ? 'active' : ''}`}
            onClick={() => setActiveTab('permissions')}
          >
            <Lock size={15} />
            <span>Matriks Hak Akses (RBAC)</span>
          </button>
          <button
            type="button"
            className={`tenant-tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            <Database size={15} />
            <span>Audit &amp; Reset Database</span>
          </button>
        </div>

        {/* TAB 1: DAFTAR AKUN PENGGUNA */}
        {activeTab === 'users' && (
          <>
            <div className="tenant-toolbar">
              <div className="tenant-toolbar-left">
                <div className="table-search-box">
                  <Search size={16} className="search-icon" />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Cari nama, username, atau nomor..."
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

                <div className="billing-filter-tabs">
                  <button
                    type="button"
                    className={`billing-filter-tab ${roleFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setRoleFilter('all')}
                  >
                    Semua <span className="tab-counter">{users.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`billing-filter-tab ${roleFilter === 'owner' ? 'active' : ''}`}
                    onClick={() => setRoleFilter('owner')}
                  >
                    Owner <span className="tab-counter">{ownerCount}</span>
                  </button>
                  <button
                    type="button"
                    className={`billing-filter-tab ${roleFilter === 'admin' ? 'active' : ''}`}
                    onClick={() => setRoleFilter('admin')}
                  >
                    Admin <span className="tab-counter">{adminCount}</span>
                  </button>
                  <button
                    type="button"
                    className={`billing-filter-tab ${roleFilter === 'tenant' ? 'active' : ''}`}
                    onClick={() => setRoleFilter('tenant')}
                  >
                    Penghuni <span className="tab-counter">{tenantUserCount}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="tenant-table-wrap">
              {filteredUsers.length === 0 ? (
                <div className="tenant-empty">
                  <Users size={40} style={{ color: 'var(--slate-300)', margin: '0 auto' }} />
                  <h3>Tidak Ada Akun Ditemukan</h3>
                  <p>Ubah filter atau tambahkan pengguna baru.</p>
                </div>
              ) : (
                <table className="tenant-table">
                  <thead>
                    <tr>
                      <th>Pengguna</th>
                      <th>Username</th>
                      <th>Peran (Role)</th>
                      <th>Keterkaitan Data</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Aksi &amp; Simulasi Sesi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const rm = ROLE_META[u.role] || { label: u.role, badgeClass: 'badge-neutral' };
                      const linkedTenant = u.tenantId ? tenants.find((t) => t.id === u.tenantId) : null;
                      const isCurrent = activeUser?.id === u.id;
                      const isActive = u.status !== 'inactive';

                      return (
                        <tr key={u.id}>
                          <td>
                            <div className="font-semibold text-slate-900">{u.fullName}</div>
                            <div className="text-xs text-slate-500">
                              {u.phone || '-'}
                              {u.email ? ` • ${u.email}` : ''}
                            </div>
                          </td>
                          <td>
                            <span className="billing-invoice-code">@{u.username}</span>
                          </td>
                          <td>
                            <span className={`badge ${rm.badgeClass}`}>
                              <span className="badge-dot" />
                              {rm.label}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.8125rem' }}>
                            {u.role === 'tenant' ? (
                              linkedTenant ? (
                                <span>Terhubung: <strong>{linkedTenant.name}</strong></span>
                              ) : (
                                <span className="text-rose-600">Penghuni tidak ditemukan</span>
                              )
                            ) : (
                              <span className="text-slate-500">Akses Properti Kos Srirahayu</span>
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`badge ${isActive ? 'badge-success' : 'badge-neutral'}`}
                              style={{ cursor: 'pointer', border: 'none' }}
                              onClick={() => handleToggleStatus(u)}
                              title="Klik untuk ubah status aktif/nonaktif"
                            >
                              <span className="badge-dot" />
                              {isActive ? 'Aktif' : 'Nonaktif'}
                            </button>
                          </td>
                          <td>
                            <div className="tenant-action-btns">
                              <button
                                type="button"
                                className={`btn btn-sm ${isCurrent ? 'btn-secondary' : 'btn-primary'}`}
                                style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                                disabled={isCurrent || !isActive}
                                onClick={() => {
                                  onSwitchUser(u);
                                  showToast(`Beralih sesi ke ${u.fullName} (${rm.label})`);
                                }}
                                title={isCurrent ? 'Sedang aktif' : 'Uji akses sebagai akun ini'}
                              >
                                <Eye size={13} />
                                <span>{isCurrent ? 'Sesi Aktif' : 'Masuk Sebagai'}</span>
                              </button>
                              <button
                                type="button"
                                className="tenant-action-btn"
                                onClick={() => {
                                  setEditingUser(u);
                                  setIsFormOpen(true);
                                }}
                                title="Edit Pengguna"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                className="tenant-action-btn danger"
                                onClick={() => handleDeleteUser(u)}
                                title="Hapus Pengguna"
                              >
                                <Trash2 size={14} />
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
          </>
        )}

        {/* TAB 2: MATRIKS HAK AKSES */}
        {activeTab === 'permissions' && (
          <div className="tenant-table-wrap">
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--slate-200)' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--slate-900)' }}>
                Matriks Pembatasan Hak Akses Berjenjang (Role-Based Access Control)
              </h3>
              <p className="text-xs text-slate-500">
                Memastikan pemisahan kewenangan antara Pemilik (Owner), Pengelola Harian (Admin), dan Penghuni (Tenant).
              </p>
            </div>
            <table className="tenant-table">
              <thead>
                <tr>
                  <th>Modul / Kewenangan</th>
                  <th style={{ textAlign: 'center' }}>Owner (Pemilik)</th>
                  <th style={{ textAlign: 'center' }}>Admin (Pengelola)</th>
                  <th style={{ textAlign: 'center' }}>Tenant (Penghuni)</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSION_MATRIX.map((row) => (
                  <tr key={row.feature}>
                    <td className="font-semibold text-slate-800">{row.feature}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${row.owner ? 'badge-success' : 'badge-neutral'}`}>
                        {row.owner ? 'Diizinkan' : 'Dibatasi'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${row.admin ? 'badge-success' : 'badge-neutral'}`}>
                        {row.admin ? 'Diizinkan' : 'Dibatasi'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${row.tenant ? 'badge-success' : 'badge-neutral'}`}>
                        {row.tenant ? 'Diizinkan' : 'Dibatasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: AUDIT & PENGATURAN DATABASE */}
        {activeTab === 'audit' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Status Penyimpanan Lokal &amp; Audit Data</h3>
                  <p className="card-subtitle">
                    Versi Skema Data: <code>{DATA_VERSION}</code>
                  </p>
                </div>
                <span className="badge badge-info">localStorage Aktif</span>
              </div>
              <div className="card-body">
                <div className="cashflow-kpi-row">
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Data Kamar</span>
                    <span className="kpi-val">{rooms.length}</span>
                    <span className="kpi-desc">Inventaris unit kamar</span>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Data Penghuni</span>
                    <span className="kpi-val">{tenants.length}</span>
                    <span className="kpi-desc">Aktif &amp; riwayat keluar</span>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Data Tagihan</span>
                    <span className="kpi-val">{billings.length}</span>
                    <span className="kpi-desc">Invoice tercatat</span>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-label">Biaya &amp; Log WA</span>
                    <span className="kpi-val">{expenses.length} / {waLogs.length}</span>
                    <span className="kpi-desc">Pengeluaran / Notifikasi</span>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    background: 'var(--slate-50)',
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div className="font-bold text-slate-800" style={{ fontSize: '0.875rem' }}>
                      Pemeliharaan &amp; Reset Data Pengujian
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pulihkan 10 data dummy uji coba atau kosongkan seluruh database ke keadaan awal (Zero-Data).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {onRestoreDummyData && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          onRestoreDummyData();
                          showToast('Data awal uji coba (10 data dummy) berhasil dipulihkan.');
                        }}
                      >
                        <RefreshCw size={14} />
                        <span>Pulihkan Data Awal</span>
                      </button>
                    )}
                    {onResetDatabase && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ background: 'var(--rose-600)', color: '#fff' }}
                        onClick={onResetDatabase}
                      >
                        <Trash2 size={14} />
                        <span>Kosongkan Database</span>
                      </button>
                    )}
                  </div>
                </div>

                {activeUser?.createdAt && (
                  <p className="text-xs text-slate-500 mt-3">
                    Sesi aktif dibuat pada: {formatDateIndo(activeUser.createdAt.split('T')[0])}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {isFormOpen && (
          <UserFormModal
            key={editingUser ? editingUser.id : 'new-user'}
            isOpen={isFormOpen}
            onClose={() => {
              setIsFormOpen(false);
              setEditingUser(null);
            }}
            onSave={handleSaveUser}
            editingUser={editingUser}
            existingUsers={users}
            tenants={tenants}
          />
        )}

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

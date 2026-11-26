import React from 'react';
import { Bell, Globe, ShieldCheck, LogOut } from 'lucide-react';

const ROLE_LABELS = {
  owner: 'Owner',
  admin: 'Admin',
  tenant: 'Penghuni',
};

export default function Navbar({
  adminUser,
  activeUser,
  users = [],
  onSwitchUser,
  overdueCount = 0,
  onGoToPublic,
  onOpenNotifications,
  onLogout,
}) {
  const currentUser = activeUser || adminUser;
  const activeUsers = users.filter((u) => u.status !== 'inactive');

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <h1 className="brand-name">Kos Srirahayu</h1>
        <span className="brand-divider" />
        <span className="brand-subtitle">
          {currentUser?.role === 'tenant'
            ? 'Portal Penghuni'
            : currentUser?.role === 'owner'
            ? 'Panel Pemilik (Owner)'
            : 'Panel Pengelola'}
        </span>
      </div>

      <div className="navbar-actions">
        {activeUsers.length > 1 && onSwitchUser && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.5rem',
              borderRadius: '8px',
              border: '1px solid var(--slate-200)',
              background: 'var(--slate-50)',
              fontSize: '0.75rem',
            }}
            title="Ganti sesi pengguna"
          >
            <ShieldCheck size={14} className="text-primary" />
            <select
              aria-label="Pilih Sesi Pengguna"
              value={currentUser?.id || ''}
              onChange={(e) => {
                const picked = activeUsers.find((u) => u.id === e.target.value);
                if (picked) onSwitchUser(picked);
              }}
              style={{
                border: 'none',
                background: 'transparent',
                fontFamily: 'inherit',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--slate-700)',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({ROLE_LABELS[u.role] || u.role})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          className="navbar-action-btn"
          onClick={onGoToPublic}
          title="Lihat halaman publik"
        >
          <Globe size={16} />
          <span>Website</span>
        </button>

        {currentUser?.role !== 'tenant' && (
          <button
            type="button"
            className="navbar-action-btn navbar-notif-btn"
            onClick={onOpenNotifications}
            title={
              overdueCount > 0
                ? `${overdueCount} tagihan terlambat — buka Notifikasi WhatsApp`
                : 'Notifikasi WhatsApp'
            }
            style={{ position: 'relative' }}
          >
            <Bell size={16} />
            {overdueCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  minWidth: '16px',
                  height: '16px',
                  borderRadius: '9999px',
                  background: '#e11d48',
                  color: '#fff',
                  fontSize: '0.625rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                }}
              >
                {overdueCount}
              </span>
            )}
          </button>
        )}

        {currentUser && (
          <div className="navbar-user">
            <div className="navbar-avatar">
              {currentUser.fullName?.charAt(0).toUpperCase()}
            </div>
            <span className="navbar-user-name">{currentUser.fullName}</span>
          </div>
        )}

        {onLogout && (
          <button
            type="button"
            className="navbar-action-btn"
            onClick={onLogout}
            title="Keluar dari sesi"
            style={{ color: 'var(--rose-600)' }}
          >
            <LogOut size={15} />
            <span>Keluar</span>
          </button>
        )}
      </div>
    </header>
  );
}

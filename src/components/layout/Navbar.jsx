import React from 'react';
import { Bell, Globe, ShieldCheck, LogOut, Menu } from 'lucide-react';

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
  onToggleMobileMenu,
}) {
  const currentUser = activeUser || adminUser;
  const activeUsers = users.filter((u) => u.status !== 'inactive');

  return (
    <header className="navbar">
      <div className="navbar-brand">
        {onToggleMobileMenu && (
          <button
            type="button"
            className="navbar-menu-btn"
            onClick={onToggleMobileMenu}
            aria-label="Buka menu navigasi"
          >
            <Menu size={20} />
          </button>
        )}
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
          <div className="navbar-role-switcher" title="Ganti sesi pengguna">
            <ShieldCheck size={14} className="text-primary shrink-0" />
            <select
              aria-label="Pilih Sesi Pengguna"
              value={currentUser?.id || ''}
              onChange={(e) => {
                const picked = activeUsers.find((u) => u.id === e.target.value);
                if (picked) onSwitchUser(picked);
              }}
              className="navbar-role-select"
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
          className="navbar-action-btn navbar-website-btn"
          onClick={onGoToPublic}
          title="Lihat halaman publik"
          aria-label="Lihat halaman publik"
        >
          <Globe size={16} />
          <span className="navbar-btn-label">Website</span>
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
            aria-label="Notifikasi WhatsApp"
            style={{ position: 'relative' }}
          >
            <Bell size={16} />
            {overdueCount > 0 && (
              <span className="navbar-notif-badge">{overdueCount}</span>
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
            className="navbar-action-btn navbar-logout-btn"
            onClick={onLogout}
            title="Keluar dari sesi"
            aria-label="Keluar dari sesi"
            style={{ color: 'var(--rose-600)' }}
          >
            <LogOut size={15} />
            <span className="navbar-btn-label">Keluar</span>
          </button>
        )}
      </div>
    </header>
  );
}

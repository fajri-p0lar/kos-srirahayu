import React from 'react';
import {
  LayoutDashboard,
  BedDouble,
  Users,
  MessageSquare,
  Receipt,
  ShieldAlert,
  Globe,
  Lock,
  UserCheck,
  X
} from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export default function Sidebar({
  activeModule,
  onSelectModule,
  onGoToPublic,
  activeRole = 'admin',
  isMobileOpen = false,
  onCloseMobile,
}) {
  const allModules = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['admin', 'owner'],
    },
    {
      id: 'rooms',
      title: 'Manajemen Kamar',
      icon: BedDouble,
      roles: ['admin'],
    },
    {
      id: 'tenants',
      title: 'Penghuni & Tagihan',
      icon: Users,
      roles: ['admin'],
    },
    {
      id: 'whatsapp',
      title: 'Notifikasi WhatsApp',
      icon: MessageSquare,
      roles: ['admin', 'owner'],
    },
    {
      id: 'expenses',
      title: 'Pengeluaran & Laporan',
      icon: Receipt,
      roles: ['admin', 'owner'],
    },
    {
      id: 'users',
      title: 'Manajemen Pengguna',
      icon: ShieldAlert,
      roles: ['admin', 'owner'],
    },
  ];

  const modules =
    activeRole === 'tenant'
      ? [
          {
            id: 'tenant-portal',
            title: 'Portal Penghuni',
            icon: UserCheck,
            available: true,
          },
        ]
      : allModules.map((m) => ({
          ...m,
          available: m.roles.includes(activeRole),
        }));

  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isMobileOpen ? 'sidebar-open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand-wrap">
          <div className="sidebar-brand-icon">
            <BedDouble size={18} />
          </div>
          <span className="sidebar-brand-label">Kos Srirahayu</span>
          {onCloseMobile && (
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {modules.map((m) => {
            const Icon = m.icon;
            const isActive = activeModule === m.id;
            const isLocked = !m.available;

            return (
              <button
                key={m.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item-active' : ''} ${isLocked ? 'nav-item-locked' : ''}`}
                onClick={() => !isLocked && onSelectModule(m.id)}
                title={isLocked ? 'Akses dibatasi untuk peran ini' : m.title}
                disabled={isLocked}
              >
                <Icon size={17} className="nav-icon" />
                <span className="nav-label">{m.title}</span>
                {isLocked && <Lock size={12} className="nav-lock-icon" />}
              </button>
            );
          })}
        </nav>

        {/* Website publik link */}
        <div className="sidebar-footer">
          <button
            type="button"
            className="pub-link-btn"
            onClick={onGoToPublic}
          >
            <Globe size={15} />
            <span>Lihat Website Publik</span>
          </button>
          <p className="sidebar-copy">© {CURRENT_YEAR} Kos Srirahayu</p>
        </div>
      </aside>
    </>
  );
}

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import DashboardPage from './pages/DashboardPage';
import RoomManagementPage from './components/rooms/RoomManagementPage';
import TenantManagementPage from './components/tenants/TenantManagementPage';
import WhatsAppPage from './components/whatsapp/WhatsAppPage';
import ExpensesReportsPage from './components/expenses/ExpensesReportsPage';
import UserManagementPage from './components/users/UserManagementPage';
import TenantDashboardView from './components/dashboard/TenantDashboardView';
import InvoiceDetailModal from './components/dashboard/InvoiceDetailModal';
import UpcomingModulePlaceholder from './components/common/UpcomingModulePlaceholder';
import AdminSetupModal from './components/auth/AdminSetupModal';
import AdminLoginPage from './components/auth/AdminLoginPage';
import TenantLoginModal from './components/auth/TenantLoginModal';
import LandingPage from './components/landing/LandingPage';
import TenantPinChangeModal from './components/dashboard/TenantPinChangeModal';
import { toYearMonthKey } from './utils/formatters';
import {
  isCloudConfigured,
  fetchAllCloudData,
  syncTableToCloud,
} from './lib/cloudSync';
import {
  INITIAL_ROOMS,
  ROOM_TYPES,
  INITIAL_TENANTS,
  INITIAL_BILLINGS,
  INITIAL_EXPENSES,
  CASH_FLOW_HISTORY,
  PROPERTY_INFO,
  ADMIN_DEFAULT_PROFILE,
  DATA_VERSION
} from './data/mockData';
import './App.css';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const buildInitialUsers = (adminAccount) => {
  const primaryAdmin = adminAccount || ADMIN_DEFAULT_PROFILE;
  const baseUsers = [
    {
      id: 'user-owner-1',
      fullName: PROPERTY_INFO.ownerName,
      username: 'owner',
      phone: PROPERTY_INFO.phone,
      role: 'owner',
      tenantId: null,
      status: 'active',
      password: '123456',
      hasPassword: true,
      createdAt: '2026-01-01T08:00:00.000Z',
    },
    {
      id: 'user-tenant-1',
      fullName: 'Ahmad Fauzi',
      username: 'ahmad',
      phone: '081234567890',
      role: 'tenant',
      tenantId: 'tenant-1',
      status: 'active',
      password: '123456',
      hasPassword: true,
      createdAt: '2026-08-01T08:00:00.000Z',
    },
    {
      id: 'user-tenant-5',
      fullName: 'Bayu Pratama',
      username: 'bayu',
      phone: '081399887766',
      role: 'tenant',
      tenantId: 'tenant-5',
      status: 'active',
      password: '123456',
      hasPassword: true,
      createdAt: '2026-09-01T11:00:00.000Z',
    },
  ];
  return [primaryAdmin, ...baseUsers];
};

const loadData = (key, initial) => {
  const version = localStorage.getItem('srirahayu_db_version');
  if (version !== DATA_VERSION) return initial;
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : initial;
};

const isAdminUrlRequested = () => {
  if (typeof window === 'undefined') return false;
  const { pathname, hash, search } = window.location;
  const params = new URLSearchParams(search);
  return (
    pathname.toLowerCase().startsWith('/admin') ||
    hash.toLowerCase() === '#admin' ||
    params.get('admin') === '1'
  );
};

// ===== Sesi aktif disimpan di sessionStorage (bukan localStorage) =====
// Efek: menutup tab/browser mematikan sesi — harus login ulang.
// Data operasional (rooms, tenants, billings, dll) tetap di localStorage.
const SESSION_KEY = 'srirahayu_db_session_id';

const readSessionId = () => {
  if (typeof window === 'undefined') return null;
  const fromSession = sessionStorage.getItem(SESSION_KEY);
  if (fromSession) return fromSession;
  // Migrasi sekali: pindahkan sisa sesi lama dari localStorage, lalu hapus
  const fromLocal = localStorage.getItem(SESSION_KEY);
  if (fromLocal) {
    sessionStorage.setItem(SESSION_KEY, fromLocal);
    localStorage.removeItem(SESSION_KEY);
  }
  return fromLocal;
};

const writeSessionId = (id) => {
  sessionStorage.setItem(SESSION_KEY, id);
};

const clearSessionId = () => {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
};

const navigateToAdminUrl = () => {
  if (!window.location.pathname.toLowerCase().startsWith('/admin')) {
    window.history.pushState({}, '', '/admin');
  }
};

const navigateToPublicUrl = () => {
  if (window.location.pathname !== '/' || window.location.hash || window.location.search) {
    window.history.pushState({}, '', '/');
  }
};

export default function App() {
  // Bersihkan sisa data dummy lawas jika ada di peramban
  useEffect(() => {
    const legacyKeys = ['srirahayu_rooms', 'srirahayu_room_types', 'srirahayu_billings', 'srirahayu_tenants', 'srirahayu_expenses'];
    legacyKeys.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('srirahayu_db_version', DATA_VERSION);
  }, []);

  // 1. Akun Administrator Utama (Default otomatis terdaftar atas nama Fajri)
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('srirahayu_db_admin');
    if (saved) return JSON.parse(saved);
    localStorage.setItem('srirahayu_db_admin', JSON.stringify(ADMIN_DEFAULT_PROFILE));
    return ADMIN_DEFAULT_PROFILE;
  });

  // 2. Database Operasional Kos Srirahayu
  const [rooms, setRooms] = useState(() => loadData('srirahayu_db_rooms', INITIAL_ROOMS));
  const [roomTypes, setRoomTypes] = useState(() => loadData('srirahayu_db_room_types', ROOM_TYPES));
  const [billings, setBillings] = useState(() => loadData('srirahayu_db_billings', INITIAL_BILLINGS));
  const [tenants, setTenants] = useState(() => loadData('srirahayu_db_tenants', INITIAL_TENANTS));
  const [expenses, setExpenses] = useState(() => loadData('srirahayu_db_expenses', INITIAL_EXPENSES));
  const [waLogs, setWaLogs] = useState(() => loadData('srirahayu_db_wa_log', []));
  const [users, setUsers] = useState(() => {
    const loaded = loadData('srirahayu_db_users', buildInitialUsers(adminUser));
    const hasFajri = loaded.some((u) => u.id === ADMIN_DEFAULT_PROFILE.id || u.username === ADMIN_DEFAULT_PROFILE.username);
    return hasFajri ? loaded : [ADMIN_DEFAULT_PROFILE, ...loaded];
  });
  const usersRef = useRef(users);
  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  const [cloudStatus, setCloudStatus] = useState(() =>
    isCloudConfigured() ? 'syncing' : 'local'
  );
  const cloudReadyRef = useRef(!isCloudConfigured());

  // Login Portal Penghuni (halaman publik)
  const [isTenantLoginOpen, setIsTenantLoginOpen] = useState(false);
  const [isTenantPinModalOpen, setIsTenantPinModalOpen] = useState(false);

  // Sesi aktif: harus login eksplisit (tidak otomatis masuk dari halaman pelanggan)
  const [activeUser, setActiveUser] = useState(() => {
    const savedId = readSessionId();
    if (!savedId || savedId === 'logged_out') return null;
    const savedUsers = loadData('srirahayu_db_users', buildInitialUsers(adminUser));
    return savedUsers.find((u) => u.id === savedId && u.status !== 'inactive') || null;
  });

  // ===== Mode Aplikasi: 'public' (pelanggan) | 'admin' (pengelola/owner/penghuni) =====
  const [appView, setAppView] = useState(() => {
    if (
      isAdminUrlRequested() &&
      activeUser &&
      (activeUser.role === 'admin' || activeUser.role === 'owner')
    ) {
      return 'admin';
    }
    // URL /admin (atau ?admin=1 / #admin) tanpa sesi pengelola → halaman login admin penuh
    if (isAdminUrlRequested()) return 'admin';
    return 'public';
  });
  const [activeModule, setActiveModule] = useState('dashboard');
  const [tenantInvoiceModal, setTenantInvoiceModal] = useState(null);

  // Rute login admin (/admin) diminta secara eksplisit: tampilkan halaman login
  // penuh jika belum ada sesi Admin/Owner.
  const [adminRouteRequested, setAdminRouteRequested] = useState(() => isAdminUrlRequested());

  // Normalisasi URL: ?admin=1 / #admin diarahkan ke /admin
  useEffect(() => {
    if (
      isAdminUrlRequested() &&
      !window.location.pathname.toLowerCase().startsWith('/admin')
    ) {
      window.history.replaceState({}, '', '/admin');
    }
  }, []);

  // Inisialisasi sinkronisasi awal dengan Supabase Cloud (jika env tersedia)
  useEffect(() => {
    if (!isCloudConfigured()) return;
    let cancelled = false;

    const initCloud = async () => {
      try {
        const cloud = await fetchAllCloudData();
        if (cancelled || !cloud) return;

        const hasCloudData =
          cloud.roomTypes.length > 0 ||
          cloud.rooms.length > 0 ||
          cloud.tenants.length > 0 ||
          cloud.billings.length > 0;

        if (hasCloudData) {
          setRoomTypes(cloud.roomTypes);
          setRooms(cloud.rooms);
          setTenants(cloud.tenants);
          setBillings(cloud.billings);
          setExpenses(cloud.expenses);
          setWaLogs(cloud.waLogs);
        } else {
          // Seed data awal lokal ke Supabase jika tabel cloud masih kosong
          await Promise.all([
            syncTableToCloud('room_types', ROOM_TYPES),
            syncTableToCloud('rooms', INITIAL_ROOMS),
            syncTableToCloud('tenants', INITIAL_TENANTS),
            syncTableToCloud('billings', INITIAL_BILLINGS),
            syncTableToCloud('expenses', INITIAL_EXPENSES),
          ]);
        }

        // Akun aplikasi (admin/owner/penghuni) — sinkron dua arah
        if (cloud.appUsers && cloud.appUsers.length > 0) {
          setUsers((prev) => {
            // Cloud menang untuk akun tenant (dipakai lintas perangkat);
            // akun admin utama lokal tetap dipertahankan.
            const byId = new Map();
            cloud.appUsers.forEach((u) => byId.set(u.id, u));
            prev.forEach((u) => {
              if (u.role === 'admin' || u.role === 'owner') byId.set(u.id, u);
            });
            return Array.from(byId.values());
          });
        } else {
          // Belum ada akun di cloud: seed akun lokal saat ini
          syncTableToCloud('app_users', usersRef.current).catch(() => {});
        }

        cloudReadyRef.current = true;
        setCloudStatus('connected');
      } catch {
        if (!cancelled) {
          cloudReadyRef.current = true;
          setCloudStatus('error');
        }
      }
    };

    initCloud();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sinkronisasi data operasional ke LocalStorage & Supabase Cloud
  useEffect(() => {
    localStorage.setItem('srirahayu_db_rooms', JSON.stringify(rooms));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('rooms', rooms).catch(() => {});
    }
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_room_types', JSON.stringify(roomTypes));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('room_types', roomTypes).catch(() => {});
    }
  }, [roomTypes]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_billings', JSON.stringify(billings));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('billings', billings).catch(() => {});
    }
  }, [billings]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_tenants', JSON.stringify(tenants));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('tenants', tenants).catch(() => {});
    }
  }, [tenants]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_expenses', JSON.stringify(expenses));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('expenses', expenses).catch(() => {});
    }
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_wa_log', JSON.stringify(waLogs));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('wa_logs', waLogs).catch(() => {});
    }
  }, [waLogs]);

  useEffect(() => {
    localStorage.setItem('srirahayu_db_users', JSON.stringify(users));
    if (cloudReadyRef.current && isCloudConfigured()) {
      syncTableToCloud('app_users', users).catch(() => {});
    }
  }, [users]);

  // Sinkronkan tampilan saat tombol back/forward browser ditekan
  // (popstate) — tanpa ini, URL berubah tapi appView tidak ikut.
  useEffect(() => {
    const handlePopState = () => {
      const adminRequested = isAdminUrlRequested();
      if (adminRequested) {
        setAppView('admin');
        const isStaff =
          activeUser && (activeUser.role === 'admin' || activeUser.role === 'owner');
        setAdminRouteRequested(!isStaff);
      } else {
        setAppView('public');
        setAdminRouteRequested(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeUser]);

  // Shortcut keyboard tersembunyi pengelola: Ctrl + Shift + L → /admin
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        navigateToAdminUrl();
        setAppView('admin');
        if (activeUser && (activeUser.role === 'admin' || activeUser.role === 'owner')) {
          setAdminRouteRequested(false);
        } else {
          setAdminRouteRequested(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeUser]);

  // Sinkronkan grafik arus kas 6 bulan secara live dengan transaksi aktual
  const liveCashFlowHistory = useMemo(() => {
    const map = new Map();
    CASH_FLOW_HISTORY.forEach((h) => {
      const parts = String(h.month || '').split(/\s+/);
      const mIdx = SHORT_MONTHS.findIndex((m) => m.toLowerCase() === parts[0]?.toLowerCase());
      if (mIdx !== -1 && parts[1]) {
        const ym = `${parts[1]}-${String(mIdx + 1).padStart(2, '0')}`;
        map.set(ym, { ym, month: h.month, income: h.income, expense: h.expense });
      }
    });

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
      const [y, m] = ym.split('-');
      const shortMonth = SHORT_MONTHS[Number(m) - 1];
      if (!shortMonth) return;
      const inc = billings
        .filter((b) => b.status === 'paid' && (toYearMonthKey(b.period) || b.dueDate?.slice(0, 7)) === ym)
        .reduce((s, b) => s + (b.totalAmount || 0), 0);
      const exp = expenses
        .filter((e) => e.date?.slice(0, 7) === ym)
        .reduce((s, e) => s + (e.amount || 0), 0);
      map.set(ym, { ym, month: `${shortMonth} ${y}`, income: inc, expense: exp });
    });

    return Array.from(map.values())
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .slice(-6)
      .map(({ month, income, expense }) => ({ month, income, expense }));
  }, [billings, expenses]);

  // Handler Setup Admin Pertama Kali
  const handleCompleteAdminSetup = (account) => {
    const normalizedAccount = {
      ...account,
      status: 'active',
      hasPassword: true,
    };
    setAdminUser(normalizedAccount);
    setActiveUser(normalizedAccount);
    localStorage.setItem('srirahayu_db_admin', JSON.stringify(normalizedAccount));
    writeSessionId(normalizedAccount.id);
    setAdminRouteRequested(false);
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === normalizedAccount.id || u.username === normalizedAccount.username);
      return exists ? prev : [normalizedAccount, ...prev];
    });
  };

  // Handler beralih peran aktif / login
  const handleSwitchUser = (user) => {
    setActiveUser(user);
    writeSessionId(user.id);
    if (user.role === 'tenant') {
      setActiveModule('tenant-portal');
    } else if (user.role === 'owner' && (activeModule === 'rooms' || activeModule === 'tenants' || activeModule === 'tenant-portal')) {
      setActiveModule('dashboard');
    } else if (activeModule === 'tenant-portal') {
      setActiveModule('dashboard');
    }
  };

  const handleLoginSuccess = (user) => {
    handleSwitchUser(user);
    setAppView('admin');
    setAdminRouteRequested(false);
    // Setelah login berhasil: pastikan URL menunjuk ke /admin (dasbor pengelola)
    navigateToAdminUrl();
  };

  // Login Portal Penghuni dari halaman publik
  const handleTenantLoginSuccess = (user) => {
    handleSwitchUser(user);
    setIsTenantLoginOpen(false);
    setAppView('admin');
  };

  // Ganti PIN akun penghuni (dari dalam portal)
  const handleTenantChangePin = (newPin) => {
    if (!activeUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === activeUser.id ? { ...u, password: newPin } : u))
    );
  };

  // Tagihan terkonfirmasi lunas lewat Midtrans (Snap onSuccess / polling status)
  const handleBillingPaidOnline = (billingId, orderId) => {
    const today = new Date().toISOString().split('T')[0];
    setBillings((prev) =>
      prev.map((b) =>
        b.id === billingId && b.status !== 'paid'
          ? {
              ...b,
              status: 'paid',
              paymentDate: today,
              paymentMethod: 'Midtrans (Online)',
              paymentNotes: `Order ${orderId || ''}`.trim(),
              midtransOrderId: orderId || b.midtransOrderId || null,
            }
          : b
      )
    );
  };

  const handleResetPassword = (userId, newPassword) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: newPassword, hasPassword: true } : u))
    );
    if (adminUser?.id === userId) {
      const updatedAdmin = { ...adminUser, password: newPassword, hasPassword: true };
      setAdminUser(updatedAdmin);
      localStorage.setItem('srirahayu_db_admin', JSON.stringify(updatedAdmin));
    }
  };

  const handleLogout = () => {
    setActiveUser(null);
    clearSessionId();
    setAppView('public');
    setAdminRouteRequested(false);
    navigateToPublicUrl();
  };

  // Akun Portal Penghuni dibuat otomatis untuk setiap penyewa aktif yang belum
  // punya akun. Login: nomor WhatsApp + PIN (default 123456, ganti di portal).
  const [autoAccountMsg, setAutoAccountMsg] = useState(null);
  useEffect(() => {
    const linkedTenantIds = new Set(
      users.filter((u) => u.role === 'tenant' && u.tenantId).map((u) => u.tenantId)
    );
    const missing = tenants.filter(
      (t) => t.status === 'active' && !linkedTenantIds.has(t.id) && t.phone
    );
    if (missing.length === 0) return;

    const slug = (name = '') =>
      name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'penghuni';

    const newAccounts = missing.map((t) => ({
      id: `user-tenant-${t.id}`,
      fullName: t.name,
      username: `${slug(t.name)}-${t.id.replace(/[^a-z0-9]/gi, '').slice(-4)}`,
      email: '',
      phone: t.phone,
      role: 'tenant',
      tenantId: t.id,
      status: 'active',
      password: '123456',
      hasPassword: true,
      createdAt: new Date().toISOString(),
    }));

    setUsers((prev) => {
      const ids = new Set(prev.map((u) => u.id));
      const add = newAccounts.filter((u) => !ids.has(u.id));
      return add.length > 0 ? [...prev, ...add] : prev;
    });
    setAutoAccountMsg(
      `Akun portal dibuat untuk ${missing.length} penyewa (PIN default 123456 — mohon ganti saat login pertama).`
    );
  }, [tenants, users]);

  useEffect(() => {
    if (autoAccountMsg) {
      const t = setTimeout(() => setAutoAccountMsg(null), 8000);
      return () => clearTimeout(t);
    }
  }, [autoAccountMsg]);

  const handleAddWaLog = (entry) => {
    setWaLogs((prev) => [entry, ...prev]);
  };

  const handleAddWaLogsBatch = (entries) => {
    if (!entries || entries.length === 0) return;
    setWaLogs((prev) => [...entries, ...prev]);
  };

  // Handler masuk ke panel pengelola (tombol "Masuk Pengelola" / tap rahasia
  // footer / Ctrl+Shift+L) — semua diarahkan ke halaman /admin
  const handleGoToAdmin = () => {
    navigateToAdminUrl();
    setAppView('admin');
    if (activeUser && (activeUser.role === 'admin' || activeUser.role === 'owner')) {
      setAdminRouteRequested(false);
    } else {
      setAdminRouteRequested(true);
    }
  };

  // Handler beralih ke website publik
  const handleGoToPublic = () => {
    setAppView('public');
    setAdminRouteRequested(false);
    navigateToPublicUrl();
  };

  // Handler Reset Database ke Zero-Data (Pengosongan Bersih)
  const handleResetDatabase = () => {
    const confirmed = window.confirm(
      'PERINGATAN: Apakah Anda yakin ingin mengosongkan seluruh database operasional? Seluruh data kamar, penghuni, tagihan, dan pengeluaran akan dikembalikan ke keadaan kosong (Zero-Data).'
    );
    if (confirmed) {
      setRooms([]);
      setRoomTypes([]);
      setTenants([]);
      setBillings([]);
      setExpenses([]);
      setWaLogs([]);
    }
  };

  // Handler Pulihkan Data Awal Dummy UTS
  const handleRestoreDummyData = () => {
    setRooms(INITIAL_ROOMS);
    setRoomTypes(ROOM_TYPES);
    setTenants(INITIAL_TENANTS);
    setBillings(INITIAL_BILLINGS);
    setExpenses(INITIAL_EXPENSES);
  };

  // ====== RENDER: MODE PELANGGAN (Website Publik) ======
  if (appView === 'public') {
    return (
      <>
        <LandingPage
          rooms={rooms}
          roomTypes={roomTypes}
          onGoToDashboard={handleGoToAdmin}
          onTenantLogin={() => setIsTenantLoginOpen(true)}
        />
        {isTenantLoginOpen && (
          <TenantLoginModal
            isOpen={isTenantLoginOpen}
            onClose={() => setIsTenantLoginOpen(false)}
            users={users}
            onLoginSuccess={handleTenantLoginSuccess}
          />
        )}
      </>
    );
  }

  const currentSessionUser = activeUser;
  const isStaffSession =
    currentSessionUser && (currentSessionUser.role === 'admin' || currentSessionUser.role === 'owner');

  // ====== RENDER: HALAMAN LOGIN ADMIN PENUH (/admin) ======
  // Tampil jika belum ada sesi pengelola, atau rute /admin diminta eksplisit
  // oleh pengguna non-pengelola.
  if (!currentSessionUser || (adminRouteRequested && !isStaffSession)) {
    return (
      <div className="app-container" style={{ alignItems: 'stretch', justifyContent: 'stretch' }}>
        {!adminUser ? (
          <AdminSetupModal
            isOpen={true}
            onCompleteSetup={handleCompleteAdminSetup}
          />
        ) : (
          <AdminLoginPage
            users={users}
            onLoginSuccess={handleLoginSuccess}
            onResetPassword={handleResetPassword}
            onBackToPublic={handleGoToPublic}
          />
        )}
      </div>
    );
  }

  const activeRole = currentSessionUser.role || 'admin';
  const overdueCount = billings.filter((b) => b.status === 'overdue').length;
  const activeTenantRecord =
    activeRole === 'tenant'
      ? tenants.find((t) => t.id === currentSessionUser?.tenantId)
      : null;
  const activeTenantRoom = activeTenantRecord
    ? rooms.find((r) => r.id === activeTenantRecord.roomId)
    : null;

  // ====== RENDER: MODE ADMIN / OWNER / PORTAL PENGHUNI ======
  return (
    <div className="app-container">
      {autoAccountMsg && (
        <div
          style={{
            position: 'fixed',
            bottom: '1rem',
            right: '1rem',
            zIndex: 1200,
            maxWidth: '340px',
            padding: '0.75rem 1rem',
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            borderRadius: '10px',
            color: '#1d4ed8',
            fontSize: '0.8125rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          }}
        >
          {autoAccountMsg}
        </div>
      )}
      <div className="flex w-full">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={(id) => setActiveModule(id)}
          onGoToPublic={handleGoToPublic}
          activeRole={activeRole}
        />

        <div className="main-content">
          <Navbar
            adminUser={adminUser}
            activeUser={currentSessionUser}
            users={users}
            onSwitchUser={handleSwitchUser}
            overdueCount={overdueCount}
            onGoToPublic={handleGoToPublic}
            onOpenNotifications={() => setActiveModule('whatsapp')}
            onLogout={handleLogout}
          />

          {activeRole === 'tenant' ? (
            <div className="page-wrapper">
              <TenantDashboardView
                currentTenant={activeTenantRecord}
                room={activeTenantRoom}
                billings={billings}
                onOpenInvoiceModal={(bill) => setTenantInvoiceModal(bill)}
                onBillingPaidOnline={handleBillingPaidOnline}
                onOpenPinChange={() => setIsTenantPinModalOpen(true)}
              />
              {tenantInvoiceModal && (
                <InvoiceDetailModal
                  billing={tenantInvoiceModal}
                  onClose={() => setTenantInvoiceModal(null)}
                />
              )}
              <TenantPinChangeModal
                isOpen={isTenantPinModalOpen}
                onClose={() => setIsTenantPinModalOpen(false)}
                currentUser={currentSessionUser}
                onChangePin={handleTenantChangePin}
              />
            </div>
          ) : activeModule === 'dashboard' ? (
            <DashboardPage
              rooms={rooms}
              roomTypes={roomTypes}
              tenants={tenants}
              billings={billings}
              expenses={expenses}
              cashFlowHistory={liveCashFlowHistory}
              onUpdateBillings={(newBills) => setBillings(newBills)}
              onAddWaLog={handleAddWaLog}
            />
          ) : activeModule === 'rooms' && activeRole === 'admin' ? (
            <RoomManagementPage
              rooms={rooms}
              roomTypes={roomTypes}
              tenants={tenants}
              onUpdateRooms={(newRooms) => setRooms(newRooms)}
              onUpdateRoomTypes={(newTypes) => setRoomTypes(newTypes)}
            />
          ) : activeModule === 'tenants' && activeRole === 'admin' ? (
            <TenantManagementPage
              rooms={rooms}
              roomTypes={roomTypes}
              tenants={tenants}
              billings={billings}
              onUpdateTenants={(newTenants) => setTenants(newTenants)}
              onUpdateBillings={(newBillings) => setBillings(newBillings)}
              onUpdateRooms={(newRooms) => setRooms(newRooms)}
            />
          ) : activeModule === 'whatsapp' ? (
            <WhatsAppPage
              billings={billings}
              tenants={tenants}
              waLogs={waLogs}
              cloudStatus={cloudStatus}
              onAddWaLog={handleAddWaLog}
              onAddWaLogsBatch={handleAddWaLogsBatch}
              onUpdateBillings={(newBills) => setBillings(newBills)}
            />
          ) : activeModule === 'expenses' ? (
            <ExpensesReportsPage
              expenses={expenses}
              billings={billings}
              cashFlowHistory={CASH_FLOW_HISTORY}
              onUpdateExpenses={(newExpenses) => setExpenses(newExpenses)}
              canEdit={activeRole === 'admin'}
            />
          ) : activeModule === 'users' ? (
            <UserManagementPage
              users={users}
              tenants={tenants}
              rooms={rooms}
              billings={billings}
              expenses={expenses}
              waLogs={waLogs}
              activeUser={currentSessionUser}
              onUpdateUsers={(newUsers) => setUsers(newUsers)}
              onSwitchUser={handleSwitchUser}
              onResetDatabase={handleResetDatabase}
              onRestoreDummyData={handleRestoreDummyData}
            />
          ) : (
            <UpcomingModulePlaceholder
              moduleId={activeModule}
              onBackToDashboard={() => setActiveModule('dashboard')}
            />
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  Phone,
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Building2,
  BedDouble,
  Home,
  Globe,
} from 'lucide-react';
import { PROPERTY_INFO } from '../../data/mockData';

function normalizePhone(phone = '') {
  return String(phone).replace(/\D/g, '').replace(/^62/, '0');
}

const CURRENT_YEAR = new Date().getFullYear();

/* -------------------------------------------------------------------------- */
/*  Halaman Login Pengelola (Full Page, URL: /admin)                           */
/*  Terpisah dari landing page — bukan overlay/modal.                          */
/* -------------------------------------------------------------------------- */
export default function AdminLoginPage({
  users = [],
  onLoginSuccess,
  onResetPassword,
  onBackToPublic,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot-verify' | 'forgot-reset'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // State Lupa Kata Sandi Admin/Owner
  const [recoveryIdentity, setRecoveryIdentity] = useState('');
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const activeStaffUsers = users.filter(
    (u) => u.status !== 'inactive' && (u.role === 'admin' || u.role === 'owner')
  );

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setSuccessMsg('');
    const cleanInput = username.trim().toLowerCase();
    if (!cleanInput || !password) {
      setError('Username / email dan kata sandi wajib diisi.');
      return;
    }

    const matchedUser = users.find(
      (u) =>
        u.username?.toLowerCase() === cleanInput ||
        (u.email && u.email.toLowerCase() === cleanInput)
    );

    if (!matchedUser) {
      setError('Akun tidak ditemukan.');
      return;
    }

    if (matchedUser.status === 'inactive') {
      setError('Akun sedang dinonaktifkan.');
      return;
    }

    // Proteksi agar pelanggan/penghuni tidak bisa login lewat portal pengelola
    if (matchedUser.role !== 'admin' && matchedUser.role !== 'owner') {
      setError('Akses ditolak: Halaman ini khusus Pengelola (Admin) dan Pemilik (Owner).');
      return;
    }

    const expectedPass = matchedUser.password || '123456';
    if (password !== expectedPass) {
      setError('Kata sandi salah. Silakan coba lagi atau gunakan "Lupa Kata Sandi".');
      return;
    }

    setError('');
    onLoginSuccess(matchedUser);
  };

  const handleVerifyRecovery = (e) => {
    e.preventDefault();
    setError('');
    const cleanId = recoveryIdentity.trim().toLowerCase();
    const cleanPhone = normalizePhone(recoveryPhone);

    if (!cleanId || !cleanPhone) {
      setError('Masukkan username/email dan nomor WhatsApp terdaftar.');
      return;
    }

    const matched = activeStaffUsers.find(
      (u) =>
        (u.username?.toLowerCase() === cleanId ||
          (u.email && u.email.toLowerCase() === cleanId)) &&
        normalizePhone(u.phone) === cleanPhone
    );

    if (!matched) {
      setError('Data tidak cocok. Pastikan username/email dan nomor WhatsApp Admin benar.');
      return;
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setVerifiedUser(matched);
    setGeneratedOtp(otp);
    setOtpInput('');
    setNewPassword('');
    setConfirmNewPassword('');
    setMode('forgot-reset');
  };

  const handleConfirmResetPassword = (e) => {
    e.preventDefault();
    setError('');

    if (otpInput.trim() !== generatedOtp) {
      setError('Kode verifikasi (OTP) tidak sesuai.');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setError('Kata sandi baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    onResetPassword?.(verifiedUser.id, newPassword);
    setUsername(verifiedUser.username);
    setPassword('');
    setMode('login');
    setSuccessMsg(
      `Kata sandi untuk @${verifiedUser.username} berhasil diperbarui. Silakan login dengan kata sandi baru.`
    );
    setVerifiedUser(null);
    setGeneratedOtp('');
  };

  const switchToForgot = () => {
    setError('');
    setSuccessMsg('');
    setRecoveryIdentity(username);
    setRecoveryPhone('');
    setMode('forgot-verify');
  };

  const backToLogin = () => {
    setError('');
    setMode('login');
  };

  const waOtpUrl = verifiedUser
    ? `https://wa.me/${normalizePhone(verifiedUser.phone).replace(/^0/, '62')}?text=${encodeURIComponent(
        `Kode verifikasi reset kata sandi Admin Kos Srirahayu untuk @${verifiedUser.username}: ${generatedOtp}`
      )}`
    : '#';

  return (
    <div
      className="admin-login-page"
      style={{
        minHeight: '100vh',
        display: 'flex',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      }}
    >
      {/* ===== Panel kiri: brand / info kos ===== */}
      <div
        className="admin-login-brand"
        style={{
          flex: '1 1 46%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '3rem',
          color: '#e2e8f0',
          background:
            'linear-gradient(160deg, rgba(37,99,235,0.25) 0%, rgba(15,23,42,0) 55%), linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}
          >
            <Building2 size={24} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#fff' }}>
              Kos Srirahayu
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Sistem Informasi Manajemen &amp; Pembayaran Kos
            </div>
          </div>
        </div>

        <div>
          <h1
            style={{
              fontSize: '1.9rem',
              fontWeight: 800,
              color: '#fff',
              lineHeight: 1.25,
              margin: '0 0 0.75rem',
            }}
          >
            Portal Pengelola
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', maxWidth: '380px', margin: 0 }}>
            Kelola kamar, penghuni, tagihan, dan laporan keuangan Kos Srirahayu
            dalam satu dasbor. Akses ini khusus Administrator dan Pemilik.
          </p>

          <div style={{ marginTop: '1.5rem', display: 'grid', gap: '0.75rem' }}>
            {[
              { icon: BedDouble, text: 'Manajemen kamar & tipe kamar' },
              { icon: ShieldCheck, text: 'Tagihan, pembayaran & pengingat WhatsApp' },
              { icon: Home, text: 'Data penghuni & portal penghuni' },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.875rem' }}
              >
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'rgba(37,99,235,0.18)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#60a5fa',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} />
                </span>
                <span style={{ color: '#cbd5e1' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
          &copy; {CURRENT_YEAR} Kos Srirahayu — {PROPERTY_INFO.address}
        </div>
      </div>

      {/* ===== Panel kanan: form login ===== */}
      <div
        className="admin-login-form-panel"
        style={{
          flex: '1 1 54%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          background: '#f8fafc',
        }}
      >
        <div
          className="admin-login-card"
          style={{
            width: '100%',
            maxWidth: '440px',
            background: '#fff',
            borderRadius: '16px',
            boxShadow: '0 24px 60px rgba(15,23,42,0.18)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              padding: '1.25rem 1.5rem',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {mode === 'login' ? <ShieldCheck size={22} /> : <KeyRound size={22} />}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                {mode === 'login' ? 'Login Panel Pengelola' : 'Lupa Kata Sandi Admin'}
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>
                {mode === 'login'
                  ? 'Khusus Administrator & Pemilik Kos Srirahayu'
                  : 'Pemulihan akses akun Admin / Owner terverifikasi'}
              </p>
            </div>
          </div>

          {/* ===== FORM 1: LOGIN ADMIN / OWNER ===== */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div style={{ padding: '1.5rem' }}>
                {successMsg && (
                  <div
                    style={{
                      padding: '0.65rem 0.875rem',
                      background: 'var(--emerald-50)',
                      border: '1px solid var(--emerald-100)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--emerald-700)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {error && (
                  <div
                    style={{
                      padding: '0.65rem 0.875rem',
                      background: 'var(--rose-50)',
                      border: '1px solid var(--rose-100)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--rose-700)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-login-username">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <User size={14} /> Username atau Email
                    </span>
                  </label>
                  <input
                    id="admin-login-username"
                    type="text"
                    className="form-input"
                    placeholder="Masukkan username atau email admin..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label
                      className="form-label"
                      htmlFor="admin-login-password"
                      style={{ marginBottom: 0 }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Lock size={14} /> Kata Sandi
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={switchToForgot}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary-600)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      Lupa Kata Sandi?
                    </button>
                  </div>
                  <div className="relative" style={{ marginTop: '0.35rem' }}>
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Masukkan kata sandi..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '1rem 1.5rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                }}
              >
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <LogIn size={16} />
                  <span>Masuk Pengelola</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToPublic}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--slate-500)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Globe size={14} />
                  <span>Kembali ke Situs Publik</span>
                </button>
              </div>
            </form>
          )}

          {/* ===== FORM 2: VERIFIKASI IDENTITAS ADMIN ===== */}
          {mode === 'forgot-verify' && (
            <form onSubmit={handleVerifyRecovery}>
              <div style={{ padding: '1.5rem' }}>
                <p style={{ fontSize: '0.8125rem', color: 'var(--slate-600)' }}>
                  Masukkan <strong>Username / Email</strong> dan{' '}
                  <strong>Nomor WhatsApp terdaftar</strong> akun Admin atau Owner untuk
                  memverifikasi identitas Anda.
                </p>

                {error && (
                  <div
                    style={{
                      padding: '0.65rem 0.875rem',
                      background: 'var(--rose-50)',
                      border: '1px solid var(--rose-100)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--rose-700)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-rec-identity">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <User size={14} /> Username atau Email Admin
                    </span>
                  </label>
                  <input
                    id="admin-rec-identity"
                    type="text"
                    className="form-input"
                    placeholder="Contoh: fajri atau rahmattulohfajri@gmail.com"
                    value={recoveryIdentity}
                    onChange={(e) => setRecoveryIdentity(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-rec-phone">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Phone size={14} /> Nomor WhatsApp Terdaftar
                    </span>
                  </label>
                  <input
                    id="admin-rec-phone"
                    type="text"
                    className="form-input"
                    placeholder="08xxxxxxxxxx"
                    value={recoveryPhone}
                    onChange={(e) => setRecoveryPhone(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ padding: '0 1.5rem 1.5rem', display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn btn-secondary" onClick={backToLogin}>
                  <ArrowLeft size={15} />
                  <span>Kembali</span>
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  <KeyRound size={15} />
                  <span>Verifikasi Akun</span>
                </button>
              </div>
            </form>
          )}

          {/* ===== FORM 3: OTP & RESET KATA SANDI BARU ===== */}
          {mode === 'forgot-reset' && verifiedUser && (
            <form onSubmit={handleConfirmResetPassword}>
              <div style={{ padding: '1.5rem' }}>
                <div
                  style={{
                    padding: '0.75rem 0.9rem',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.8rem',
                    color: '#1e40af',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
                    Akun Terverifikasi: {verifiedUser.fullName} (@{verifiedUser.username})
                  </div>
                  <div>
                    Kode verifikasi (OTP):{' '}
                    <strong style={{ fontSize: '0.95rem', letterSpacing: '0.1em' }}>
                      {generatedOtp}
                    </strong>
                  </div>
                  <a
                    href={waOtpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      marginTop: '0.35rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#047857',
                    }}
                  >
                    <MessageCircle size={13} />
                    Kirim kode OTP ke WhatsApp ({verifiedUser.phone})
                  </a>
                </div>

                {error && (
                  <div
                    style={{
                      padding: '0.65rem 0.875rem',
                      background: 'var(--rose-50)',
                      border: '1px solid var(--rose-100)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--rose-700)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-rec-otp">
                    <span>Kode Verifikasi 6 Digit</span>
                  </label>
                  <input
                    id="admin-rec-otp"
                    type="text"
                    className="form-input"
                    placeholder="Masukkan 6 digit kode OTP"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-rec-new-pass">
                      <span>Kata Sandi Baru</span>
                    </label>
                    <input
                      id="admin-rec-new-pass"
                      type="password"
                      className="form-input"
                      placeholder="Min. 6 karakter"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-rec-confirm-pass">
                      <span>Ulangi Sandi Baru</span>
                    </label>
                    <input
                      id="admin-rec-confirm-pass"
                      type="password"
                      className="form-input"
                      placeholder="Ketik ulang sandi"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ padding: '0 1.5rem 1.5rem', display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn btn-secondary" onClick={backToLogin}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  <CheckCircle2 size={15} />
                  <span>Simpan Kata Sandi Baru</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

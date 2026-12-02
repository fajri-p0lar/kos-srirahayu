import React, { useState } from 'react';
import {
  X,
  Phone,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  Home,
  ArrowLeft,
} from 'lucide-react';

function normalizePhone(phone = '') {
  return String(phone).replace(/\D/g, '').replace(/^62/, '0');
}

/**
 * Login Portal Penghuni: nomor WhatsApp + PIN.
 * Akun dibuatkan oleh Pengelola (saat penyewa masuk kos).
 * Ganti PIN tersedia di dalam portal; lupa PIN -> hubungi pengelola.
 */
export default function TenantLoginModal({ isOpen, onClose, users = [], onLoginSuccess }) {
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const tenantUsers = users.filter(
    (u) => u.status === 'active' && u.role === 'tenant' && u.tenantId
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || !pin) {
      setError('Nomor WhatsApp dan PIN wajib diisi.');
      return;
    }

    const matched = tenantUsers.find((u) => normalizePhone(u.phone) === cleanPhone);
    if (!matched) {
      setError('Tidak ada akun penghuni dengan nomor tersebut. Hubungi pengelola.');
      return;
    }

    const expectedPin = matched.password || matched.pin || '123456';
    if (pin !== expectedPin) {
      setError('PIN salah. Silakan coba lagi.');
      return;
    }

    onLoginSuccess(matched);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <div className="modal-title">
            <Home size={20} className="text-primary" />
            <span>Portal Penghuni</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ padding: '1.5rem' }}>
            <p className="text-xs text-muted mb-4">
              Masuk dengan nomor WhatsApp dan PIN yang diberikan pengelola untuk melihat
              tagihan dan membayar sewa online.
            </p>

            <div className="form-group">
              <label className="form-label" htmlFor="tenant-login-phone">
                <span>Nomor WhatsApp <span className="text-red-500">*</span></span>
              </label>
              <div className="input-with-icon">
                <Phone size={16} className="input-icon" />
                <input
                  id="tenant-login-phone"
                  type="tel"
                  className="form-input"
                  placeholder="08xxxxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tenant-login-pin">
                <span>PIN <span className="text-red-500">*</span></span>
              </label>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={16} className="input-icon" />
                <input
                  id="tenant-login-pin"
                  type={showPin ? 'text' : 'password'}
                  className="form-input"
                  placeholder="PIN akun penghuni"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--slate-400, #94a3b8)',
                  }}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                >
                  {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <span className="form-error" style={{ display: 'block', marginBottom: '0.75rem' }}>{error}</span>}

            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'var(--slate-50, #f8fafc)',
                border: '1px solid var(--slate-200, #e2e8f0)',
                borderRadius: 'var(--radius-md, 10px)',
                fontSize: '0.75rem',
                color: 'var(--slate-600, #475569)',
              }}
            >
              <KeyRound size={14} style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: 4 }} />
              Lupa PIN? Hubungi pengelola (Ibu Jamilah) atau datang ke loket kos. Ganti PIN bisa dilakukan sendiri di dalam portal.
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              <ArrowLeft size={16} />
              <span>Kembali</span>
            </button>
            <button type="submit" className="btn btn-primary">
              <LogIn size={16} />
              <span>Masuk Portal</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

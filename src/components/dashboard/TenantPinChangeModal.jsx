import React, { useState } from 'react';
import { X, KeyRound, ShieldCheck } from 'lucide-react';

/**
 * Ganti PIN akun penghuni (dari dalam Portal Penghuni).
 * Profil TIDAK bisa diubah penyewa (hanya pengelola) — sesuai keputusan desain.
 */
export default function TenantPinChangeModal({ isOpen, onClose, currentUser, onChangePin }) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen) return null;

  const expectedCurrent = currentUser?.password || currentUser?.pin || '123456';

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (currentPin !== expectedCurrent) {
      setError('PIN saat ini salah.');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setError('PIN baru harus 6 digit angka.');
      return;
    }
    if (newPin === expectedCurrent) {
      setError('PIN baru tidak boleh sama dengan PIN lama.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Konfirmasi PIN tidak cocok.');
      return;
    }

    onChangePin(newPin);
    setSuccess('PIN berhasil diganti.');
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setTimeout(() => onClose(), 1200);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <div className="modal-title">
            <KeyRound size={20} className="text-primary" />
            <span>Ganti PIN</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ padding: '1.5rem' }}>
            {success ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '1rem',
                  background: '#ecfdf5',
                  border: '1px solid #6ee7b7',
                  borderRadius: 'var(--radius-md, 10px)',
                  color: '#047857',
                  fontSize: '0.875rem',
                }}
              >
                <ShieldCheck size={18} />
                {success}
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="pin-current">
                    <span>PIN Saat Ini <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    id="pin-current"
                    type="password"
                    inputMode="numeric"
                    maxLength={12}
                    className="form-input"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="pin-new">
                    <span>PIN Baru (6 digit) <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    id="pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-input"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="pin-confirm">
                    <span>Ulangi PIN Baru <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    id="pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-input"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                {error && <span className="form-error" style={{ display: 'block' }}>{error}</span>}
              </>
            )}
          </div>

          {!success && (
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Batal
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!currentPin || !newPin || !confirmPin}
              >
                Simpan PIN Baru
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

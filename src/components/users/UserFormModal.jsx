import React, { useState } from 'react';
import { X, ShieldAlert, Check } from 'lucide-react';

export default function UserFormModal({
  isOpen,
  onClose,
  onSave,
  editingUser,
  existingUsers = [],
  tenants = [],
}) {
  const [fullName, setFullName] = useState(() => editingUser?.fullName || '');
  const [username, setUsername] = useState(() => editingUser?.username || '');
  const [email, setEmail] = useState(() => editingUser?.email || '');
  const [phone, setPhone] = useState(() => editingUser?.phone || '');
  const [role, setRole] = useState(() => editingUser?.role || 'admin');
  const [tenantId, setTenantId] = useState(() =>
    editingUser ? editingUser.tenantId || '' : tenants.find((t) => t.status === 'active')?.id || ''
  );
  const [status, setStatus] = useState(() => editingUser?.status || 'active');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const handleSelectTenant = (selectedId) => {
    setTenantId(selectedId);
    const t = tenants.find((item) => item.id === selectedId);
    if (t && !editingUser) {
      setFullName(t.name);
      setPhone(t.phone || '');
      if (!username) {
        const slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12);
        setUsername(slug || 'penghuni');
      }
    }
  };

  const validate = () => {
    const errs = {};
    if (!fullName.trim()) errs.fullName = 'Nama lengkap wajib diisi';
    if (!username.trim()) {
      errs.username = 'Username wajib diisi';
    } else {
      const dup = existingUsers.some(
        (u) =>
          u.username?.toLowerCase() === username.trim().toLowerCase() &&
          (!editingUser || u.id !== editingUser.id)
      );
      if (dup) errs.username = 'Username sudah digunakan';
    }
    if (role === 'tenant' && !tenantId) {
      errs.tenantId = 'Pilih data penghuni yang terhubung';
    }
    if (!editingUser && (!password || password.length < 6)) {
      errs.password = 'Kata sandi minimal 6 karakter';
    }
    if (editingUser && password && password.length < 6) {
      errs.password = 'Kata sandi baru minimal 6 karakter';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      fullName: fullName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role,
      tenantId: role === 'tenant' ? tenantId : null,
      status,
      password: password || editingUser?.password || '123456',
      hasPassword: true,
      createdAt: editingUser ? editingUser.createdAt : new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
        <div className="modal-header">
          <div className="modal-title">
            <ShieldAlert size={20} className="text-primary" />
            <span>{editingUser ? `Edit Pengguna: ${editingUser.fullName}` : 'Tambah Pengguna Baru'}</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ padding: '1.5rem' }}>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label" htmlFor="user-role">
                  <span>Peran / Role <span className="text-red-500">*</span></span>
                </label>
                <select
                  id="user-role"
                  className="form-input"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="owner">Owner (Pemilik)</option>
                  <option value="admin">Admin / Pengelola</option>
                  <option value="tenant">Tenant (Penghuni)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="user-status">
                  <span>Status Akun</span>
                </label>
                <select
                  id="user-status"
                  className="form-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </div>
            </div>

            {role === 'tenant' && (
              <div className="form-group">
                <label className="form-label" htmlFor="user-tenant-link">
                  <span>Hubungkan ke Penghuni <span className="text-red-500">*</span></span>
                </label>
                <select
                  id="user-tenant-link"
                  className="form-input"
                  value={tenantId}
                  onChange={(e) => {
                    handleSelectTenant(e.target.value);
                    if (errors.tenantId) setErrors({ ...errors, tenantId: null });
                  }}
                >
                  <option value="">— Pilih Penghuni —</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.status === 'active' ? 'Aktif' : 'Sudah Keluar'})
                    </option>
                  ))}
                </select>
                {errors.tenantId && <span className="form-error">{errors.tenantId}</span>}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="user-fullname">
                <span>Nama Lengkap <span className="text-red-500">*</span></span>
              </label>
              <input
                id="user-fullname"
                type="text"
                className="form-input"
                placeholder="Nama lengkap pengguna"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors({ ...errors, fullName: null });
                }}
                autoFocus
              />
              {errors.fullName && <span className="form-error">{errors.fullName}</span>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label" htmlFor="user-username">
                  <span>Username <span className="text-red-500">*</span></span>
                </label>
                <input
                  id="user-username"
                  type="text"
                  className="form-input"
                  placeholder="contoh: pengelola1"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errors.username) setErrors({ ...errors, username: null });
                  }}
                />
                {errors.username && <span className="form-error">{errors.username}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="user-phone">
                  <span>No. WhatsApp</span>
                </label>
                <input
                  id="user-phone"
                  type="text"
                  className="form-input"
                  placeholder="08xxxxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-email">
                <span>Email (Opsional)</span>
              </label>
              <input
                id="user-email"
                type="email"
                className="form-input"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-password">
                <span>
                  {editingUser ? 'Kata Sandi Baru (kosongkan jika tidak diubah)' : 'Kata Sandi'}
                  {!editingUser && <span className="text-red-500"> *</span>}
                </span>
              </label>
              <input
                id="user-password"
                type="password"
                className="form-input"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: null });
                }}
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} />
              <span>{editingUser ? 'Simpan Perubahan' : 'Simpan Pengguna'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

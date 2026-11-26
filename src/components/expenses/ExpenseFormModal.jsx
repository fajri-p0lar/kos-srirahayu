import React, { useState } from 'react';
import { X, Receipt, Check } from 'lucide-react';
import { formatRupiah, getTodayIso } from '../../utils/formatters';
import { EXPENSE_CATEGORIES } from '../../data/mockData';

export default function ExpenseFormModal({
  isOpen,
  onClose,
  onSave,
  editingExpense,
}) {
  const [category, setCategory] = useState(() => editingExpense?.category || 'Listrik');
  const [description, setDescription] = useState(() => editingExpense?.description || '');
  const [amount, setAmount] = useState(() =>
    editingExpense?.amount !== undefined ? String(editingExpense.amount) : ''
  );
  const [date, setDate] = useState(() => editingExpense?.date || getTodayIso());
  const [notes, setNotes] = useState(() => editingExpense?.notes || '');
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const validate = () => {
    const errs = {};
    if (!category) errs.category = 'Pilih kategori pengeluaran';
    if (!description.trim()) errs.description = 'Deskripsi pengeluaran wajib diisi';
    const numAmount = Number(amount);
    if (!amount || Number.isNaN(numAmount) || numAmount <= 0) {
      errs.amount = 'Nominal harus lebih dari Rp 0';
    }
    if (!date) errs.date = 'Tanggal pengeluaran wajib diisi';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      id: editingExpense ? editingExpense.id : `exp-${Date.now()}`,
      category,
      description: description.trim(),
      amount: Number(amount),
      date,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
        <div className="modal-header">
          <div className="modal-title">
            <Receipt size={20} className="text-primary" />
            <span>{editingExpense ? 'Edit Pengeluaran Operasional' : 'Catat Pengeluaran Operasional'}</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ padding: '1.5rem' }}>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label" htmlFor="expense-category">
                  <span>Kategori <span className="text-red-500">*</span></span>
                </label>
                <select
                  id="expense-category"
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {errors.category && <span className="form-error">{errors.category}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="expense-date">
                  <span>Tanggal Transaksi <span className="text-red-500">*</span></span>
                </label>
                <input
                  id="expense-date"
                  type="date"
                  className="form-input"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (errors.date) setErrors({ ...errors, date: null });
                  }}
                />
                {errors.date && <span className="form-error">{errors.date}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="expense-desc">
                <span>Deskripsi Pengeluaran <span className="text-red-500">*</span></span>
              </label>
              <input
                id="expense-desc"
                type="text"
                className="form-input"
                placeholder="Contoh: Token Listrik PLN Gedung Utama / Servis AC Kamar"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors({ ...errors, description: null });
                }}
                autoFocus
              />
              {errors.description && <span className="form-error">{errors.description}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="expense-amount">
                <span>Nominal (Rp) <span className="text-red-500">*</span></span>
                {Number(amount) > 0 && (
                  <span className="text-primary font-bold">{formatRupiah(Number(amount))}</span>
                )}
              </label>
              <input
                id="expense-amount"
                type="number"
                min="1000"
                step="1000"
                className="form-input font-semibold"
                placeholder="Contoh: 250000"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) setErrors({ ...errors, amount: null });
                }}
              />
              {errors.amount && <span className="form-error">{errors.amount}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="expense-notes">
                <span>Keterangan Tambahan (Opsional)</span>
              </label>
              <textarea
                id="expense-notes"
                className="form-textarea"
                rows="2"
                placeholder="No. struk / vendor / catatan perawatan..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} />
              <span>{editingExpense ? 'Simpan Perubahan' : 'Catat Pengeluaran'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

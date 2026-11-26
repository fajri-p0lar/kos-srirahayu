/**
 * Helper utility formatting untuk Kos Srirahayu
 */

export function formatRupiah(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatDateIndo(dateStr) {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

export function formatMonthYear(date = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric"
  }).format(date);
}

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

/**
 * Mengubah format input month ('2026-11') menjadi label periode ('November 2026').
 */
export function formatPeriodLabel(periodStr) {
  if (!periodStr) return "-";
  if (!/^\d{4}-\d{2}$/.test(periodStr)) return periodStr;
  const [y, m] = periodStr.split("-");
  const monthName = MONTHS_ID[Number(m) - 1];
  return monthName ? `${monthName} ${y}` : periodStr;
}

/**
 * Mengubah label periode ('November 2026') atau tanggal ('2026-11-03') menjadi kunci 'YYYY-MM'.
 */
export function toYearMonthKey(str) {
  if (!str) return "";
  if (/^\d{4}-\d{2}/.test(str)) return str.slice(0, 7);
  const parts = String(str).trim().split(/\s+/);
  if (parts.length === 2) {
    const idx = MONTHS_ID.findIndex((m) => m.toLowerCase() === parts[0].toLowerCase());
    if (idx !== -1 && /^\d{4}$/.test(parts[1])) {
      return `${parts[1]}-${String(idx + 1).padStart(2, "0")}`;
    }
  }
  return "";
}

/**
 * Menyeragamkan komponen rincian tagihan dari mockData maupun form tagihan baru.
 */
export function getBillingBreakdown(billing) {
  if (!billing) {
    return { rentAmount: 0, additionalFee: 0, waterGarbageAmount: 0 };
  }
  const rentAmount = billing.rentAmount ?? billing.components?.rent ?? 0;
  const additionalFee = billing.additionalFee ?? billing.components?.additionalOccupant ?? 0;
  const waterGarbageAmount = billing.waterGarbageAmount ?? 0;
  return { rentAmount, additionalFee, waterGarbageAmount };
}

export function getTodayIso() {
  return new Date().toISOString().split("T")[0];
}

export function getNowIso() {
  return new Date().toISOString();
}

export function getCurrentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function getStatusBillingBadge(status) {
  switch (status) {
    case "paid":
      return {
        label: "Lunas",
        className: "badge-success",
        dotColor: "#10b981"
      };
    case "pending":
      return {
        label: "Menunggu Pembayaran",
        className: "badge-warning",
        dotColor: "#f59e0b"
      };
    case "overdue":
      return {
        label: "Terlambat",
        className: "badge-danger",
        dotColor: "#ef4444"
      };
    default:
      return {
        label: status || "Belum Ditentukan",
        className: "badge-neutral",
        dotColor: "#94a3b8"
      };
  }
}

export function getRoomStatusBadge(status) {
  switch (status) {
    case "occupied":
      return {
        label: "Terisi",
        className: "badge-info",
        dotColor: "#3b82f6"
      };
    case "available":
      return {
        label: "Tersedia",
        className: "badge-success",
        dotColor: "#10b981"
      };
    case "maintenance":
      return {
        label: "Perawatan",
        className: "badge-warning",
        dotColor: "#f59e0b"
      };
    default:
      return {
        label: status,
        className: "badge-neutral",
        dotColor: "#94a3b8"
      };
  }
}

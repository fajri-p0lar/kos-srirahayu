/**
 * Sinkronisasi Cloud (Supabase REST API) & Pemicu Serverless Cron
 * Otomatis jatuh kembali ke localStorage jika env VITE_SUPABASE_URL belum diisi.
 */

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export function isCloudConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

async function sbRequest(path, options = {}) {
  if (!isCloudConfigured()) return null;
  const authHeaders = SUPABASE_ANON_KEY.startsWith('eyJ')
    ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    : {};
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      ...authHeaders,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase (${res.status}): ${text}`);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// Mapping camelCase (Frontend) <-> snake_case (PostgreSQL)
const toDbRoomType = (t) => ({
  id: t.id,
  name: t.name,
  price_monthly: t.priceMonthly || 0,
  size: t.size || '',
  facilities: t.facilities || [],
  description: t.description || '',
  badge: t.badge || '',
  image: t.image || '',
});

const fromDbRoomType = (r) => ({
  id: r.id,
  name: r.name,
  priceMonthly: r.price_monthly,
  size: r.size,
  facilities: Array.isArray(r.facilities) ? r.facilities : [],
  description: r.description,
  badge: r.badge,
  image: r.image,
});

const toDbRoom = (r) => ({
  id: r.id,
  number: r.number,
  floor: r.floor || 1,
  type_id: r.typeId || null,
  status: r.status || 'available',
  tenant_id: r.tenantId || null,
  notes: r.notes || '',
});

const fromDbRoom = (r) => ({
  id: r.id,
  number: r.number,
  floor: r.floor,
  typeId: r.type_id,
  status: r.status,
  tenantId: r.tenant_id,
  notes: r.notes,
});

const toDbTenant = (t) => ({
  id: t.id,
  name: t.name,
  phone: t.phone,
  id_number: t.idNumber || '',
  room_id: t.roomId || null,
  last_room_number: t.lastRoomNumber || null,
  occupant_count: t.occupantCount || 1,
  lease_start: t.leaseStart || '',
  lease_end: t.leaseEnd || null,
  emergency_contact: t.emergencyContact || '',
  notes: t.notes || '',
  status: t.status || 'active',
  created_at: t.createdAt || new Date().toISOString(),
});

const fromDbTenant = (r) => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  idNumber: r.id_number,
  roomId: r.room_id,
  lastRoomNumber: r.last_room_number,
  occupantCount: r.occupant_count,
  leaseStart: r.lease_start,
  leaseEnd: r.lease_end,
  emergencyContact: r.emergency_contact,
  notes: r.notes,
  status: r.status,
  createdAt: r.created_at,
});

const toDbAppUser = (u) => ({
  id: u.id,
  full_name: u.fullName || '',
  username: u.username || '',
  email: u.email || '',
  phone: u.phone || '',
  role: u.role || 'admin',
  tenant_id: u.tenantId || null,
  status: u.status || 'active',
  password: u.password || '123456',
  has_password: u.hasPassword ?? true,
  created_at: u.createdAt || new Date().toISOString(),
});

const fromDbAppUser = (r) => ({
  id: r.id,
  fullName: r.full_name,
  username: r.username,
  email: r.email || '',
  phone: r.phone || '',
  role: r.role,
  tenantId: r.tenant_id,
  status: r.status,
  password: r.password,
  hasPassword: r.has_password,
  createdAt: r.created_at,
});

const toDbBilling = (b) => ({
  id: b.id,
  invoice_number: b.invoiceNumber || b.id,
  tenant_id: b.tenantId || null,
  tenant_name: b.tenantName || '',
  tenant_phone: b.tenantPhone || '',
  room_number: b.roomNumber || '',
  period: b.period || '',
  due_date: b.dueDate || '',
  rent_amount: b.rentAmount ?? b.components?.rent ?? 0,
  water_garbage_amount: b.waterGarbageAmount ?? 0,
  additional_fee: b.additionalFee ?? b.components?.additionalOccupant ?? 0,
  total_amount: b.totalAmount || 0,
  status: b.status || 'pending',
  payment_date: b.paymentDate || null,
  payment_method: b.paymentMethod || null,
  payment_notes: b.paymentNotes || null,
  midtrans_order_id: b.midtransOrderId || null,
  midtrans_transaction_id: b.midtransTransactionId || null,
  payment_link_sent_at: b.paymentLinkSentAt || null,
  notes: b.notes || '',
  last_reminded_date: b.lastRemindedDate || null,
  last_reminder_stage: b.lastReminderStage || null,
  created_at: b.createdAt || new Date().toISOString(),
});

const fromDbBilling = (r) => ({
  id: r.id,
  invoiceNumber: r.invoice_number,
  tenantId: r.tenant_id,
  tenantName: r.tenant_name,
  tenantPhone: r.tenant_phone,
  roomNumber: r.room_number,
  period: r.period,
  dueDate: r.due_date,
  rentAmount: r.rent_amount,
  waterGarbageAmount: r.water_garbage_amount,
  additionalFee: r.additional_fee,
  totalAmount: r.total_amount,
  status: r.status,
  paymentDate: r.payment_date,
  paymentMethod: r.payment_method,
  paymentNotes: r.payment_notes,
  midtransOrderId: r.midtrans_order_id,
  midtransTransactionId: r.midtrans_transaction_id,
  paymentLinkSentAt: r.payment_link_sent_at,
  notes: r.notes,
  lastRemindedDate: r.last_reminded_date,
  lastReminderStage: r.last_reminder_stage,
  createdAt: r.created_at,
});

const toDbExpense = (e) => ({
  id: e.id,
  category: e.category,
  description: e.description,
  amount: e.amount || 0,
  date: e.date || '',
  notes: e.notes || '',
});

const fromDbExpense = (r) => ({
  id: r.id,
  category: r.category,
  description: r.description,
  amount: r.amount,
  date: r.date,
  notes: r.notes,
});

const toDbWaLog = (w) => ({
  id: w.id,
  type: w.type,
  billing_id: w.billingId || null,
  invoice_number: w.invoiceNumber || '',
  tenant_name: w.tenantName || '',
  phone: w.phone || '',
  message: w.message || '',
  status: w.status || 'simulasi',
  stage: w.stage || null,
  sent_at: w.sentAt || new Date().toISOString(),
});

const fromDbWaLog = (r) => ({
  id: r.id,
  type: r.type,
  billingId: r.billing_id,
  invoiceNumber: r.invoice_number,
  tenantName: r.tenant_name,
  phone: r.phone,
  message: r.message,
  status: r.status,
  stage: r.stage,
  sentAt: r.sent_at,
});

export async function fetchAllCloudData() {
  if (!isCloudConfigured()) return null;
  const [roomTypes, rooms, tenants, billings, expenses, waLogs, appUsers] = await Promise.all([
    sbRequest('room_types?select=*'),
    sbRequest('rooms?select=*'),
    sbRequest('tenants?select=*'),
    sbRequest('billings?select=*'),
    sbRequest('expenses?select=*'),
    sbRequest('wa_logs?select=*&order=sent_at.desc'),
    sbRequest('app_users?select=*&order=created_at.asc').catch(() => null),
  ]);

  return {
    roomTypes: (roomTypes || []).map(fromDbRoomType),
    rooms: (rooms || []).map(fromDbRoom),
    tenants: (tenants || []).map(fromDbTenant),
    billings: (billings || []).map(fromDbBilling),
    expenses: (expenses || []).map(fromDbExpense),
    waLogs: (waLogs || []).map(fromDbWaLog),
    appUsers: (appUsers || []).map(fromDbAppUser),
  };
}

const TABLE_MAP = {
  room_types: toDbRoomType,
  rooms: toDbRoom,
  tenants: toDbTenant,
  billings: toDbBilling,
  expenses: toDbExpense,
  wa_logs: toDbWaLog,
  app_users: toDbAppUser,
};

export async function syncTableToCloud(tableName, rows) {
  if (!isCloudConfigured() || !TABLE_MAP[tableName]) return;
  const mapper = TABLE_MAP[tableName];
  const mappedRows = (rows || []).map(mapper);

  if (mappedRows.length > 0) {
    await sbRequest(`${tableName}?on_conflict=id`, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(mappedRows),
    });
  }

  // Hapus baris yang sudah dihapus di UI agar cloud tetap sinkron
  const existingIds = (await sbRequest(`${tableName}?select=id`)) || [];
  const currentSet = new Set(mappedRows.map((r) => r.id));
  const idsToDelete = existingIds.map((r) => r.id).filter((id) => !currentSet.has(id));
  if (idsToDelete.length > 0) {
    const inList = idsToDelete.map((id) => `"${id}"`).join(',');
    await sbRequest(`${tableName}?id=in.(${encodeURIComponent(inList)})`, {
      method: 'DELETE',
    });
  }
}

export async function triggerServerCronReminder({ billings, tenants, forceRun = false, testPhone = '' }) {
  const res = await fetch('/api/cron-reminder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ billings, tenants, forceRun, testPhone }),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint /api/cron-reminder belum aktif di server dev lokal (gunakan Vercel / vercel dev).');
  }
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function sendWhatsAppViaApi(payload) {
  const res = await fetch('/api/send-whatsapp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint /api/send-whatsapp hanya tersedia di Vercel / vercel dev.');
  }
  return res.json();
}

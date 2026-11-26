/**
 * DATABASE AWAL KOS SRIRAHAYU — DATA UJI COBA UTS (PEMROGRAMAN VISUAL)
 * 
 * 10 Data Dummy Pengujian:
 * - Terdapat penghuni yang mengisi satu kamar berdua (2 orang) dengan biaya tambahan (+Rp 100.000/bln)
 * - Terdapat penghuni yang sudah keluar (checkout) namun masih menunggak tagihan belum lunas
 * - Dilengkapi tagihan Lunas, Menunggu, dan Terlambat (Overdue)
 */

// Versi data — jika versi berubah, data awal baru otomatis dimuat ke aplikasi
export const DATA_VERSION = 'kos-srirahayu-v6-final';

export const ADMIN_DEFAULT_PROFILE = {
  id: 'admin-fajri',
  fullName: 'Rahmattuloh Fajri Rahmattulloh',
  username: 'fajri',
  email: 'rahmattulohfajri@gmail.com',
  phone: '085280769992',
  nim: '2511080019',
  role: 'admin',
  tenantId: null,
  status: 'active',
  password: 'fajri2026',
  hasPassword: true,
  createdAt: '2026-01-01T08:00:00.000Z',
};

export const PROPERTY_INFO = {
  name: "Kos Srirahayu",
  tagline: "Hunian Kost Bulanan Bersih, Aman, dan Nyaman",
  address: "Sukabumi, Jawa Barat",
  phone: "085797359098",
  ownerName: "Ai Jamilah",
  bankAccount: {
    bank: "BCA",
    accountNumber: "8465123901",
    accountHolder: "Srirahayu"
  },
  rules: [
    "Pembayaran sewa dilakukan bulanan selambatnya tanggal 10.",
    "Tamu lawan jenis dilarang masuk ke dalam kamar.",
    "Jam bertamu maksimal pukul 22.00 WIB demi kenyamanan bersama.",
    "Menjaga kebersihan area bersama dan fasilitas kamar."
  ]
};

// 1. Tipe Kamar: 2 Tipe Kamar Kos Srirahayu
export const ROOM_TYPES = [
  {
    id: 'type-standar',
    name: 'Kamar Standar',
    priceMonthly: 500000,
    size: '3 x 3,5 m (1-2 orang)',
    facilities: [
      'Kasur Springbed',
      'Lemari Pakaian',
      'Meja & Kursi Belajar',
      'Kamar Mandi Dalam',
      'Listrik Termasuk',
      'Air Bersih Termasuk'
    ],
    description:
      'Kamar ukuran standar di lantai 1, cocok untuk 1-2 orang. ' +
      'Tarif sudah termasuk perabotan (tempat tidur, lemari), listrik, air, dan kamar mandi dalam. ' +
      'Tambahan Rp 100.000/bulan untuk setiap penghuni tambahan.',
    badge: 'Hemat',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'type-deluxe',
    name: 'Kamar Deluxe',
    priceMonthly: 650000,
    size: '4 x 5 m (1-4 orang)',
    facilities: [
      'Kasur Springbed',
      'Lemari Pakaian',
      'Meja & Kursi Belajar',
      'Kamar Mandi Dalam',
      'Listrik Termasuk',
      'Air Bersih Termasuk'
    ],
    description:
      'Kamar ukuran besar di lantai 2, cocok untuk 1-4 orang. ' +
      'Ruangan lebih luas dengan fasilitas yang sama: perabotan, listrik, air, dan kamar mandi dalam. ' +
      'Tambahan Rp 100.000/bulan untuk setiap penghuni tambahan.',
    badge: 'Lebih Luas',
    image:
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80'
  }
];

// 2. Inventaris Kamar: 10 Kamar (7 Lantai 1, 3 Lantai 2)
export const INITIAL_ROOMS = [
  // --- Lantai 1: 7 Kamar Standar ---
  { id: 'room-1', number: '1', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-1', notes: 'Kamar dekat lobi depan' },
  { id: 'room-2', number: '2', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-2', notes: 'Ditempati 2 orang (kakak-beradik)' },
  { id: 'room-3', number: '3', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-3', notes: 'Penghuni mahasiswa teknik' },
  { id: 'room-4', number: '4', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-4', notes: 'Penghuni karyawan apotek' },
  { id: 'room-5', number: '5', floor: 1, typeId: 'type-standar', status: 'available', tenantId: null, notes: 'Siap huni (Hendra checkout akhir Oktober, ada tunggakan)' },
  { id: 'room-6', number: '6', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-5', notes: 'Tagihan bulan November terlambat (overdue)' },
  { id: 'room-7', number: '7', floor: 1, typeId: 'type-standar', status: 'occupied', tenantId: 'tenant-8', notes: 'Penghuni baru masuk 1 November' },
  // --- Lantai 2: 3 Kamar Deluxe ---
  { id: 'room-8', number: '8', floor: 2, typeId: 'type-deluxe', status: 'occupied', tenantId: 'tenant-6', notes: 'Deluxe balkon - Ditempati 2 orang mahasiswa' },
  { id: 'room-9', number: '9', floor: 2, typeId: 'type-deluxe', status: 'occupied', tenantId: 'tenant-7', notes: 'Deluxe balkon - Pemandangan taman' },
  { id: 'room-10', number: '10', floor: 2, typeId: 'type-deluxe', status: 'available', tenantId: null, notes: 'Siap huni (Bagas checkout akhir Oktober, ada tunggakan)' },
];

// 3. Data Penghuni: 10 Data Dummy (Termasuk Sekamar Berdua & Sudah Keluar Belum Lunas)
export const INITIAL_TENANTS = [
  {
    id: 'tenant-1',
    name: 'Ahmad Fauzi',
    phone: '081234567890',
    idNumber: '3202111204990001',
    roomId: 'room-1',
    occupantCount: 1,
    leaseStart: '2026-08-01',
    emergencyContact: '081234567800 (Orang Tua)',
    notes: 'Mahasiswa semester akhir, pembayaran sewa selalu tepat waktu.',
    status: 'active',
    createdAt: '2026-08-01T08:00:00.000Z'
  },
  {
    id: 'tenant-2',
    name: 'Siti Nurhaliza & Dewi Lestari',
    phone: '082198765432',
    idNumber: '3202115507010002',
    roomId: 'room-2',
    occupantCount: 2, // SEKMAR BERDUA (2 ORANG)
    leaseStart: '2026-07-15',
    emergencyContact: '082198765000 (Ibu Kandung)',
    notes: 'Tinggal berdua (kakak beradik). Tarif dasar Rp 500.000 + Rp 100.000 orang kedua = Rp 600.000/bln.',
    status: 'active',
    createdAt: '2026-07-15T09:00:00.000Z'
  },
  {
    id: 'tenant-3',
    name: 'Rizky Ramadhan',
    phone: '085712348877',
    idNumber: '3202112309000003',
    roomId: 'room-3',
    occupantCount: 1,
    leaseStart: '2026-09-10',
    emergencyContact: '085712348800 (Kakak)',
    notes: 'Karyawan swasta, tagihan November menunggu jatuh tempo tanggal 20.',
    status: 'active',
    createdAt: '2026-09-10T10:00:00.000Z'
  },
  {
    id: 'tenant-4',
    name: 'Dian Anggraeni',
    phone: '087855443322',
    idNumber: '3202114811020004',
    roomId: 'room-4',
    occupantCount: 1,
    leaseStart: '2026-06-01',
    emergencyContact: '087855443300 (Keluarga)',
    notes: 'Penghuni tertib dan selalu menjaga kebersihan kamar.',
    status: 'active',
    createdAt: '2026-06-01T08:30:00.000Z'
  },
  {
    id: 'tenant-5',
    name: 'Bayu Pratama',
    phone: '081399887766',
    idNumber: '3202111503980005',
    roomId: 'room-6',
    occupantCount: 1,
    leaseStart: '2026-09-01',
    emergencyContact: '081399887700 (Teman Kantor)',
    notes: 'Tagihan bulan November jatuh tempo 5 Nov, status overdue (terlambat) perlu dikirim pengingat WA.',
    status: 'active',
    createdAt: '2026-09-01T11:00:00.000Z'
  },
  {
    id: 'tenant-6',
    name: 'Muhammad Fajar & Kevin Ardiansyah',
    phone: '085211223344',
    idNumber: '3202111708000006',
    roomId: 'room-8',
    occupantCount: 2, // SEKMAR BERDUA (2 ORANG)
    leaseStart: '2026-08-15',
    emergencyContact: '085211223300 (Wali Mahasiswa)',
    notes: 'Mahasiswa IT sekamar berdua di kamar Deluxe (+Rp 100.000) total sewa Rp 750.000/bln.',
    status: 'active',
    createdAt: '2026-08-15T14:00:00.000Z'
  },
  {
    id: 'tenant-7',
    name: 'Putri Wulandari',
    phone: '089677889900',
    idNumber: '3202116205010007',
    roomId: 'room-9',
    occupantCount: 1,
    leaseStart: '2026-05-10',
    emergencyContact: '089677889999 (Ibu)',
    notes: 'Karyawan perbankan, sewa kamar Deluxe Lantai 2.',
    status: 'active',
    createdAt: '2026-05-10T10:15:00.000Z'
  },
  {
    id: 'tenant-8',
    name: 'Anisa Rahmawati',
    phone: '085699112233',
    idNumber: '3202114102020008',
    roomId: 'room-7',
    occupantCount: 1,
    leaseStart: '2026-11-01',
    emergencyContact: '085699112200 (Ayah)',
    notes: 'Penghuni baru masuk awal bulan November.',
    status: 'active',
    createdAt: '2026-11-01T08:00:00.000Z'
  },
  {
    id: 'tenant-9',
    name: 'Hendra Setiawan',
    phone: '081288776655',
    idNumber: '3202110506970009',
    roomId: null, // SUDAH KELUAR
    lastRoomNumber: '5',
    occupantCount: 1,
    leaseStart: '2026-04-01',
    leaseEnd: '2026-10-31',
    emergencyContact: '081288776600 (Saudara)',
    notes: 'Pindah kerja ke luar kota akhir Oktober. Kamar 5 sudah kosong, namun sewa bulan Oktober Rp 500.000 belum dilunasi.',
    status: 'moved_out', // STATUS SUDAH KELUAR
    createdAt: '2026-04-01T09:00:00.000Z'
  },
  {
    id: 'tenant-10',
    name: 'Bagas Wicaksono',
    phone: '087711224466',
    idNumber: '3202111909980010',
    roomId: null, // SUDAH KELUAR
    lastRoomNumber: '10',
    occupantCount: 1,
    leaseStart: '2026-03-01',
    leaseEnd: '2026-10-25',
    emergencyContact: '087711224400 (Kakak)',
    notes: 'Sudah lulus kuliah dan keluar kos akhir Oktober. Kamar 10 sudah kosong, namun masih menunggak tagihan Oktober Rp 650.000.',
    status: 'moved_out', // STATUS SUDAH KELUAR
    createdAt: '2026-03-01T10:30:00.000Z'
  }
];

// 4. Tagihan Bulanan: 10 Data Invoice (Lunas, Menunggu, dan Terlambat/Overdue)
export const INITIAL_BILLINGS = [
  {
    id: 'INV-202611-001',
    invoiceNumber: 'INV-202611-001',
    tenantId: 'tenant-1',
    tenantName: 'Ahmad Fauzi',
    roomNumber: '1',
    period: 'November 2026',
    dueDate: '2026-11-10',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'paid',
    paymentDate: '2026-11-02',
    paymentMethod: 'Transfer BCA',
    notes: 'Pelunasan tepat waktu via BCA',
    createdAt: '2026-11-01T08:00:00.000Z'
  },
  {
    id: 'INV-202611-002',
    invoiceNumber: 'INV-202611-002',
    tenantId: 'tenant-2',
    tenantName: 'Siti Nurhaliza & Dewi Lestari',
    roomNumber: '2',
    period: 'November 2026',
    dueDate: '2026-11-10',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 100000, // Biaya tambahan 1 orang ekstra
    totalAmount: 600000, // Total sewa sekamar berdua
    status: 'paid',
    paymentDate: '2026-11-03',
    paymentMethod: 'Transfer BCA',
    notes: 'Sewa sekamar berdua (Standar + Ekstra 1 orang)',
    createdAt: '2026-11-01T08:15:00.000Z'
  },
  {
    id: 'INV-202611-003',
    invoiceNumber: 'INV-202611-003',
    tenantId: 'tenant-3',
    tenantName: 'Rizky Ramadhan',
    roomNumber: '3',
    period: 'November 2026',
    dueDate: '2026-11-20',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'pending',
    paymentDate: null,
    paymentMethod: null,
    notes: 'Menunggu tanggal gajian 20 November',
    createdAt: '2026-11-01T08:30:00.000Z'
  },
  {
    id: 'INV-202611-004',
    invoiceNumber: 'INV-202611-004',
    tenantId: 'tenant-4',
    tenantName: 'Dian Anggraeni',
    roomNumber: '4',
    period: 'November 2026',
    dueDate: '2026-11-10',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'paid',
    paymentDate: '2026-11-05',
    paymentMethod: 'Tunai',
    notes: 'Dibayar tunai langsung ke pengelola',
    createdAt: '2026-11-01T08:45:00.000Z'
  },
  {
    id: 'INV-202611-005',
    invoiceNumber: 'INV-202611-005',
    tenantId: 'tenant-5',
    tenantName: 'Bayu Pratama',
    roomNumber: '6',
    period: 'November 2026',
    dueDate: '2026-11-05',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'overdue', // TERLAMBAT
    paymentDate: null,
    paymentMethod: null,
    notes: 'Terlambat jatuh tempo, perlu dikirimkan notifikasi WhatsApp',
    createdAt: '2026-11-01T09:00:00.000Z'
  },
  {
    id: 'INV-202611-006',
    invoiceNumber: 'INV-202611-006',
    tenantId: 'tenant-6',
    tenantName: 'Muhammad Fajar & Kevin Ardiansyah',
    roomNumber: '8',
    period: 'November 2026',
    dueDate: '2026-11-10',
    rentAmount: 650000,
    waterGarbageAmount: 0,
    additionalFee: 100000, // Biaya tambahan 1 orang ekstra
    totalAmount: 750000, // Total sewa kamar Deluxe sekamar berdua
    status: 'paid',
    paymentDate: '2026-11-04',
    paymentMethod: 'Transfer BCA',
    notes: 'Sewa Deluxe balkon berdua mahasiswa',
    createdAt: '2026-11-01T09:15:00.000Z'
  },
  {
    id: 'INV-202611-007',
    invoiceNumber: 'INV-202611-007',
    tenantId: 'tenant-7',
    tenantName: 'Putri Wulandari',
    roomNumber: '9',
    period: 'November 2026',
    dueDate: '2026-11-18',
    rentAmount: 650000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 650000,
    status: 'pending',
    paymentDate: null,
    paymentMethod: null,
    notes: 'Menunggu transfer sebelum 18 November',
    createdAt: '2026-11-01T09:30:00.000Z'
  },
  {
    id: 'INV-202611-008',
    invoiceNumber: 'INV-202611-008',
    tenantId: 'tenant-8',
    tenantName: 'Anisa Rahmawati',
    roomNumber: '7',
    period: 'November 2026',
    dueDate: '2026-11-10',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'paid',
    paymentDate: '2026-11-01',
    paymentMethod: 'QRIS',
    notes: 'Pembayaran sewa pertama via QRIS',
    createdAt: '2026-11-01T09:45:00.000Z'
  },
  {
    id: 'INV-202610-009',
    invoiceNumber: 'INV-202610-009',
    tenantId: 'tenant-9',
    tenantName: 'Hendra Setiawan',
    roomNumber: '5',
    period: 'Oktober 2026',
    dueDate: '2026-10-10',
    rentAmount: 500000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 500000,
    status: 'overdue', // SUDAH KELUAR TAPI BELUM LUNAS
    paymentDate: null,
    paymentMethod: null,
    notes: 'Penghuni sudah pindah ke luar kota namun sisa tagihan sewa Oktober Rp 500.000 belum dilunasi',
    createdAt: '2026-10-01T08:00:00.000Z'
  },
  {
    id: 'INV-202610-010',
    invoiceNumber: 'INV-202610-010',
    tenantId: 'tenant-10',
    tenantName: 'Bagas Wicaksono',
    roomNumber: '10',
    period: 'Oktober 2026',
    dueDate: '2026-10-10',
    rentAmount: 650000,
    waterGarbageAmount: 0,
    additionalFee: 0,
    totalAmount: 650000,
    status: 'overdue', // SUDAH KELUAR TAPI BELUM LUNAS
    paymentDate: null,
    paymentMethod: null,
    notes: 'Penghuni sudah lulus kuliah dan keluar kos, masih menunggak tagihan kamar Deluxe Oktober Rp 650.000',
    createdAt: '2026-10-01T08:30:00.000Z'
  }
];

// 5. Biaya Operasional: 4 Pengeluaran Rutin
export const EXPENSE_CATEGORIES = [
  'Listrik',
  'Air',
  'Internet',
  'Kebersihan',
  'Perawatan',
  'Renovasi',
  'Lainnya',
];

export const INITIAL_EXPENSES = [
  { id: 'exp-1', category: 'Listrik', description: 'Token Listrik PLN Prabayar Gedung Utama', amount: 450000, date: '2026-11-03' },
  { id: 'exp-2', category: 'Air', description: 'Retribusi Air PDAM & Perawatan Pompa', amount: 220000, date: '2026-11-05' },
  { id: 'exp-3', category: 'Internet', description: 'Langganan WiFi Indihome Fiber 50 Mbps', amount: 315000, date: '2026-11-04' },
  { id: 'exp-4', category: 'Kebersihan', description: 'Iuran Kebersihan Lingkungan & Retribusi Sampah', amount: 150000, date: '2026-11-06' }
];

// 6. Riwayat Arus Kas: Tren 6 Bulan Terakhir
export const CASH_FLOW_HISTORY = [
  { month: 'Jun 2026', income: 4200000, expense: 1050000 },
  { month: 'Jul 2026', income: 4500000, expense: 1100000 },
  { month: 'Agu 2026', income: 4800000, expense: 1120000 },
  { month: 'Sep 2026', income: 5100000, expense: 1080000 },
  { month: 'Okt 2026', income: 5000000, expense: 1150000 },
  { month: 'Nov 2026', income: 2850000, expense: 1135000 }
];

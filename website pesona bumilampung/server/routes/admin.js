const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { requireAdmin, JWT_SECRET } = require('../middleware/auth');
const { seedAdmin } = require('../seed');

const router = express.Router();

// POST /api/admin/login — Autentikasi Admin
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username dan password wajib diisi.' });
    }

    let [rows] = await pool.query('SELECT * FROM admin_users WHERE username = ?', [username]);
    if (!rows.length) {
      // Jika tabel admin masih kosong, inisialisasi akun dari .env sekali
      const [allAdmins] = await pool.query('SELECT COUNT(*) AS cnt FROM admin_users');
      if (Number(allAdmins[0].cnt) === 0) {
        await seedAdmin();
        [rows] = await pool.query('SELECT * FROM admin_users WHERE username = ?', [username]);
      }
    }

    if (!rows.length) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: admin.role },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({ success: true, token, admin: { username: admin.username, fullName: admin.full_name } });
  } catch (err) {
    return next(err);
  }
});

// Middleware autentikasi untuk semua rute admin di bawah ini
router.use(requireAdmin);

// GET /api/admin/summary — Statistik KPI dashboard
router.get('/summary', async (req, res, next) => {
  try {
    const [stats] = await pool.query(`
      SELECT
        COUNT(*) AS totalTransactions,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END), 0) AS totalRevenue,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_tickets ELSE 0 END), 0) AS totalTicketsSold,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pendingTransactions
      FROM bookings
    `);

    return res.json({ success: true, data: stats[0] });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/bookings — Daftar pemesanan & detail pembayaran
router.get('/bookings', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.booking_code, b.customer_name, b.customer_email, b.customer_whatsapp,
             b.visit_date, b.total_tickets, b.total_amount, b.status, b.payment_method,
             b.created_at, p.transaction_id, p.transaction_status
      FROM bookings b
      LEFT JOIN payments p ON p.booking_id = b.id
      ORDER BY b.created_at DESC
      LIMIT 200
    `);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/bookings/:code/status — Perbarui status pemesanan
router.patch('/bookings/:code/status', async (req, res, next) => {
  try {
    const allowed = ['pending', 'paid', 'failed', 'expired', 'cancelled'];
    const status = String((req.body && req.body.status) || '').toLowerCase();
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid.' });
    }

    const [result] = await pool.execute(
      'UPDATE bookings SET status = ? WHERE booking_code = ?',
      [status, req.params.code]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Kode booking tidak ditemukan.' });
    }

    return res.json({ success: true, message: 'Status pemesanan diperbarui.' });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/destinations/:id — Kelola harga tiket destinasi
router.put('/destinations/:id', async (req, res, next) => {
  try {
    const adultPrice = Number(req.body.adult_price);
    const childPrice = Number(req.body.child_price);
    if (!Number.isFinite(adultPrice) || adultPrice < 0 || !Number.isFinite(childPrice) || childPrice < 0) {
      return res.status(400).json({ message: 'Nominal harga tiket tidak valid.' });
    }

    const [result] = await pool.execute(
      'UPDATE destinations SET adult_price = ?, child_price = ? WHERE id = ?',
      [adultPrice, childPrice, req.params.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Destinasi tidak ditemukan.' });
    }

    return res.json({ success: true, message: 'Harga tiket destinasi diperbarui.' });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/packages — Tambah paket wisata baru
router.post('/packages', async (req, res, next) => {
  try {
    const { destination_id, name, description, duration, price_per_person, includes } = req.body || {};
    if (!destination_id || !name || !duration || !Number.isFinite(Number(price_per_person))) {
      return res.status(400).json({ message: 'Data paket wisata tidak lengkap.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        destination_id,
        name,
        description || '',
        duration,
        Number(price_per_person),
        JSON.stringify(Array.isArray(includes) ? includes : [])
      ]
    );

    return res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/report/csv — Ekspor laporan transaksi CSV
router.get('/report/csv', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT booking_code, customer_name, customer_email, customer_whatsapp,
             visit_date, total_tickets, total_amount, status, payment_method, created_at
      FROM bookings
      ORDER BY created_at DESC
    `);

    const header = 'Kode Booking,Nama Pelanggan,Email,WhatsApp,Tanggal Kunjungan,Jumlah Tiket,Total (Rp),Status,Metode Pembayaran,Tanggal Transaksi';
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = rows.map((r) => [
      r.booking_code,
      r.customer_name,
      r.customer_email,
      r.customer_whatsapp,
      r.visit_date instanceof Date ? r.visit_date.toISOString().slice(0, 10) : r.visit_date,
      r.total_tickets,
      r.total_amount,
      r.status,
      r.payment_method || '-',
      r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at
    ].map(csvCell).join(','));

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-pesona-bumi-lampung.csv"');
    return res.send([header, ...lines].join('\n'));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

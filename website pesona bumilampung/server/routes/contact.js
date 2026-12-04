const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// POST /api/contact — Simpan pesan dari formulir halaman Kontak
router.post('/', async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body || {};
    if (!name || String(name).trim().length < 3) {
      return res.status(400).json({ message: 'Nama lengkap minimal 3 karakter.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Alamat email tidak valid.' });
    }
    if (!subject || String(subject).trim().length < 4) {
      return res.status(400).json({ message: 'Subjek minimal 4 karakter.' });
    }
    if (!message || String(message).trim().length < 10) {
      return res.status(400).json({ message: 'Pesan minimal 10 karakter.' });
    }

    await pool.execute(
      'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
      [String(name).trim(), String(email).trim(), String(subject).trim(), String(message).trim()]
    );

    return res.status(201).json({ success: true, message: 'Pesan Anda berhasil dikirim.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

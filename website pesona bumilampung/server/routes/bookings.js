const express = require('express');
const crypto = require('crypto');
const QRCode = require('qrcode');
const pool = require('../config/db');
const { snap, coreApi, serverKey, mapMidtransStatus } = require('../config/midtrans');

const router = express.Router();
const SERVICE_FEE = 5000;

const generateBookingCode = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PBL-${datePart}-${randPart}`;
};

// Map metode pilihan user ke enabled_payments Midtrans Snap
const mapEnabledPayments = (preferred) => {
  const map = {
    qris: ['other_qris', 'gopay', 'shopeepay'],
    bca_va: ['bca_va'],
    bri_va: ['bri_va'],
    bni_va: ['bni_va'],
    mandiri_echannel: ['echannel'],
    gopay: ['gopay'],
    dana: ['dana', 'other_qris'],
    ovo: ['ovo', 'other_qris']
  };
  return map[preferred] || ['other_qris', 'bca_va', 'bri_va', 'bni_va', 'echannel', 'gopay', 'shopeepay'];
};

// POST /api/bookings — Buat pesanan & transaksi Midtrans Snap (nominal dihitung di server)
router.post('/', async (req, res, next) => {
  const { customerName, customerEmail, customerWhatsapp, visitDate, preferredPayment, items } = req.body || {};

  if (!customerName || String(customerName).trim().length < 3) {
    return res.status(400).json({ message: 'Nama pemesan minimal 3 karakter.' });
  }
  if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return res.status(400).json({ message: 'Alamat email pemesan tidak valid.' });
  }
  if (!customerWhatsapp || String(customerWhatsapp).trim().length < 9) {
    return res.status(400).json({ message: 'Nomor WhatsApp pemesan tidak valid.' });
  }
  if (!visitDate || Number.isNaN(Date.parse(visitDate))) {
    return res.status(400).json({ message: 'Tanggal kunjungan tidak valid.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Item pemesanan tidak boleh kosong.' });
  }
  if (!serverKey || serverKey.includes('XXXX')) {
    return res.status(503).json({
      message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi pada file .env server.'
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotalAmount = 0;
    let totalTickets = 0;
    const verifiedItems = [];
    const midtransItems = [];

    for (const raw of items) {
      const qty = Math.floor(Number(raw.quantity));
      if (!raw.destinationId || !Number.isFinite(qty) || qty < 1 || qty > 100) {
        throw Object.assign(new Error('Jumlah atau ID destinasi item tidak valid.'), { statusCode: 400 });
      }

      const [destRows] = await conn.query(
        'SELECT id, name, adult_price, child_price FROM destinations WHERE id = ? AND is_active = 1',
        [raw.destinationId]
      );
      if (!destRows.length) {
        throw Object.assign(new Error('Destinasi wisata tidak ditemukan.'), { statusCode: 404 });
      }
      const dest = destRows[0];

      let unitPrice = 0;
      let ticketLabel = '';
      let packageId = null;
      let packageName = null;

      if (raw.ticketType === 'dewasa') {
        unitPrice = Number(dest.adult_price);
        ticketLabel = 'Tiket Masuk Dewasa';
      } else if (raw.ticketType === 'anak') {
        unitPrice = Number(dest.child_price);
        ticketLabel = 'Tiket Masuk Anak-anak';
      } else if (raw.ticketType === 'paket' && raw.packageId) {
        const [pkgRows] = await conn.query(
          'SELECT id, name, price_per_person FROM tour_packages WHERE id = ? AND destination_id = ? AND is_active = 1',
          [raw.packageId, dest.id]
        );
        if (!pkgRows.length) {
          throw Object.assign(new Error('Paket wisata tidak valid untuk destinasi ini.'), { statusCode: 400 });
        }
        packageId = pkgRows[0].id;
        packageName = pkgRows[0].name;
        unitPrice = Number(pkgRows[0].price_per_person);
        ticketLabel = packageName;
      } else {
        throw Object.assign(new Error('Jenis tiket tidak valid.'), { statusCode: 400 });
      }

      const itemSubtotal = unitPrice * qty;
      subtotalAmount += itemSubtotal;
      totalTickets += qty;

      verifiedItems.push({
        destinationId: dest.id,
        destinationName: dest.name,
        packageId,
        packageName,
        ticketType: raw.ticketType,
        ticketLabel,
        quantity: qty,
        unitPrice,
        subtotal: itemSubtotal
      });

      midtransItems.push({
        id: `${dest.id}-${raw.ticketType}${packageId ? `-${packageId}` : ''}`,
        price: unitPrice,
        quantity: qty,
        name: `${dest.name} (${ticketLabel})`.slice(0, 50)
      });
    }

    const totalAmount = subtotalAmount + SERVICE_FEE;
    midtransItems.push({
      id: 'SERVICE-FEE',
      price: SERVICE_FEE,
      quantity: 1,
      name: 'Biaya Layanan Sistem'
    });

    const bookingCode = generateBookingCode();
    const qrToken = crypto.randomBytes(24).toString('hex');

    const [bookingRes] = await conn.execute(
      `INSERT INTO bookings
       (booking_code, customer_name, customer_email, customer_whatsapp, visit_date, subtotal_amount, service_fee, total_amount, total_tickets, status, payment_method, qr_token)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [
        bookingCode,
        String(customerName).trim(),
        String(customerEmail).trim(),
        String(customerWhatsapp).trim(),
        visitDate,
        subtotalAmount,
        SERVICE_FEE,
        totalAmount,
        totalTickets,
        preferredPayment || 'qris',
        qrToken
      ]
    );
    const bookingId = bookingRes.insertId;

    for (const item of verifiedItems) {
      await conn.execute(
        `INSERT INTO booking_items
         (booking_id, destination_id, destination_name, package_id, package_name, ticket_type, ticket_label, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bookingId,
          item.destinationId,
          item.destinationName,
          item.packageId,
          item.packageName,
          item.ticketType,
          item.ticketLabel,
          item.quantity,
          item.unitPrice,
          item.subtotal
        ]
      );
    }

    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const snapParams = {
      transaction_details: {
        order_id: bookingCode,
        gross_amount: totalAmount
      },
      item_details: midtransItems,
      customer_details: {
        first_name: String(customerName).trim(),
        email: String(customerEmail).trim(),
        phone: String(customerWhatsapp).trim()
      },
      enabled_payments: mapEnabledPayments(preferredPayment),
      callbacks: {
        finish: `${baseUrl}/tiket.html?code=${encodeURIComponent(bookingCode)}`
      }
    };

    const snapTx = await snap.createTransaction(snapParams);

    await conn.execute(
      `INSERT INTO payments
       (booking_id, gateway, order_id, snap_token, snap_redirect_url, payment_type, transaction_status, gross_amount)
       VALUES (?, 'midtrans', ?, ?, ?, ?, 'pending', ?)`,
      [
        bookingId,
        bookingCode,
        snapTx.token,
        snapTx.redirect_url,
        preferredPayment || null,
        totalAmount
      ]
    );

    await conn.commit();

    return res.status(201).json({
      success: true,
      data: {
        bookingCode,
        totalAmount,
        snapToken: snapTx.token,
        snapRedirectUrl: snapTx.redirect_url
      }
    });
  } catch (err) {
    await conn.rollback();
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    return next(err);
  } finally {
    conn.release();
  }
});

// GET /api/bookings?q=... — Pencarian riwayat pemesanan berdasar kode booking atau email
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, data: [] });
    }

    const [rows] = await pool.query(
      `SELECT b.booking_code, b.customer_name, b.customer_email, b.visit_date,
              b.total_amount, b.total_tickets, b.status, b.payment_method, b.created_at,
              p.snap_redirect_url
       FROM bookings b
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.booking_code = ? OR b.customer_email = ?
       ORDER BY b.created_at DESC`,
      [q, q]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/bookings/:code — Detail pemesanan + QR Code E-Ticket jika sudah Paid
router.get('/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim();
    const [rows] = await pool.query(
      `SELECT b.*, p.snap_redirect_url, p.payment_type, p.transaction_status
       FROM bookings b
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.booking_code = ?`,
      [code]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Kode booking tidak ditemukan.' });
    }

    const booking = rows[0];
    const [items] = await pool.query(
      'SELECT * FROM booking_items WHERE booking_id = ?',
      [booking.id]
    );

    let qrDataUrl = null;
    if (booking.status === 'paid') {
      const qrPayload = JSON.stringify({
        code: booking.booking_code,
        token: booking.qr_token,
        visitDate: booking.visit_date,
        tickets: booking.total_tickets
      });
      qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 240,
        margin: 1,
        color: { dark: '#143628', light: '#FFFFFF' }
      });
    }

    return res.json({
      success: true,
      data: Object.assign({}, booking, { items, qrDataUrl })
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/bookings/:code/sync-status — Verifikasi resmi status langsung ke Midtrans API
router.post('/:code/sync-status', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim();
    const [rows] = await pool.query(
      'SELECT id, booking_code, total_amount, status FROM bookings WHERE booking_code = ?',
      [code]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Booking tidak ditemukan.' });
    }

    const booking = rows[0];
    const statusRes = await coreApi.transaction.status(booking.booking_code);

    if (Number(statusRes.gross_amount) !== Number(booking.total_amount)) {
      return res.status(400).json({ message: 'Nominal pada payment gateway tidak sesuai.' });
    }

    const mappedStatus = mapMidtransStatus(statusRes.transaction_status, statusRes.fraud_status);

    await pool.execute(
      `UPDATE bookings SET status = ?, payment_method = COALESCE(?, payment_method) WHERE id = ?`,
      [mappedStatus, statusRes.payment_type || null, booking.id]
    );

    await pool.execute(
      `UPDATE payments
       SET transaction_status = ?, fraud_status = ?, transaction_id = ?, payment_type = COALESCE(?, payment_type),
           paid_at = CASE WHEN ? = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END
       WHERE order_id = ?`,
      [
        statusRes.transaction_status,
        statusRes.fraud_status || null,
        statusRes.transaction_id || null,
        statusRes.payment_type || null,
        mappedStatus,
        booking.booking_code
      ]
    );

    return res.json({
      success: true,
      data: {
        bookingCode: booking.booking_code,
        status: mappedStatus,
        gatewayStatus: statusRes.transaction_status
      }
    });
  } catch (err) {
    if (err.httpStatusCode === 404) {
      return res.json({
        success: true,
        data: { bookingCode: req.params.code, status: 'pending', gatewayStatus: 'awaiting_payment' }
      });
    }
    return next(err);
  }
});

module.exports = router;

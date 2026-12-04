const express = require('express');
const crypto = require('crypto');
const pool = require('../config/db');
const { serverKey, mapMidtransStatus } = require('../config/midtrans');

const router = express.Router();

// POST /api/webhooks/midtrans — Notifikasi resmi (Webhook) dari Midtrans
router.post('/midtrans', async (req, res, next) => {
  try {
    const notification = req.body || {};
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: transactionStatus,
      fraud_status: fraudStatus,
      payment_type: paymentType,
      transaction_id: transactionId
    } = notification;

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return res.status(400).json({ message: 'Payload webhook tidak lengkap.' });
    }

    // 1. Verifikasi SHA-512 signature resmi Midtrans
    const rawString = `${orderId}${statusCode}${grossAmount}${serverKey}`;
    const expectedSignature = crypto.createHash('sha512').update(rawString).digest('hex');

    const sigBuf = Buffer.from(String(signatureKey), 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(403).json({ message: 'Signature webhook tidak valid.' });
    }

    // 2. Pastikan order ada dan nominal cocok dengan catatan di server
    const [payRows] = await pool.query(
      'SELECT id, booking_id, gross_amount FROM payments WHERE order_id = ?',
      [orderId]
    );
    if (!payRows.length) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan.' });
    }

    const payment = payRows[0];
    if (Number(grossAmount) !== Number(payment.gross_amount)) {
      return res.status(400).json({ message: 'Nominal transaksi tidak sesuai.' });
    }

    const mappedStatus = mapMidtransStatus(transactionStatus, fraudStatus);

    // 3. Perbarui status di tabel payments & bookings secara atomik
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.execute(
        `UPDATE payments
         SET transaction_status = ?, fraud_status = ?, payment_type = COALESCE(?, payment_type),
             transaction_id = COALESCE(?, transaction_id), raw_notification = ?,
             paid_at = CASE WHEN ? = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END
         WHERE id = ?`,
        [
          transactionStatus,
          fraudStatus || null,
          paymentType || null,
          transactionId || null,
          JSON.stringify(notification),
          mappedStatus,
          payment.id
        ]
      );

      await conn.execute(
        `UPDATE bookings SET status = ?, payment_method = COALESCE(?, payment_method) WHERE id = ?`,
        [mappedStatus, paymentType || null, payment.booking_id]
      );

      await conn.commit();
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }

    return res.status(200).json({ success: true, status: mappedStatus });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { clientKey, isProduction } = require('./config/midtrans');
const destinationsRouter = require('./routes/destinations');
const bookingsRouter = require('./routes/bookings');
const webhooksRouter = require('./routes/webhooks');
const adminRouter = require('./routes/admin');
const contactRouter = require('./routes/contact');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Keamanan HTTP Header (mengizinkan aset CDN resmi, Google Maps, dan Midtrans Snap)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting pada endpoint API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', apiLimiter);

// Sajikan file frontend statis dari root project
const publicRoot = path.resolve(__dirname, '..');
app.use(express.static(publicRoot));

// Konfigurasi publik Payment Gateway (hanya clientKey, TIDAK PERNAH serverKey)
app.get('/api/config/payment', (req, res) => {
  const snapUrl = isProduction
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';
  res.json({
    gateway: 'midtrans',
    isProduction,
    clientKey,
    snapUrl
  });
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'Pesona Bumi Lampung API', time: new Date().toISOString() });
});

// Routes API
app.use('/api/destinations', destinationsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/webhooks', webhooksRouter);
app.use('/api/admin', adminRouter);
app.use('/api/contact', contactRouter);

// Error handler terpusat
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan pada server.'
      : err.message
  });
});

app.listen(PORT, () => {
  console.log(`Server Pesona Bumi Lampung berjalan di http://localhost:${PORT}`);
  console.log(`Mode Midtrans: ${isProduction ? 'PRODUCTION' : 'SANDBOX'}`);
});

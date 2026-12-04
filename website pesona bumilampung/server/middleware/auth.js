const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_ubah_di_produksi_minimal_32_karakter';

const requireAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak. Token administrator diperlukan.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    return next();
  } catch (_) {
    return res.status(401).json({ message: 'Sesi admin tidak valid atau telah berakhir.' });
  }
};

module.exports = { requireAdmin, JWT_SECRET };

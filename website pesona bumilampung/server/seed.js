require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'LampungAdmin#2026';
  const hash = await bcrypt.hash(password, 12);

  await pool.execute(
    `INSERT INTO admin_users (username, password_hash, full_name, role)
     VALUES (?, ?, 'Administrator Utama', 'superadmin')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
    [username, hash]
  );

  console.log(`Admin user "${username}" berhasil disiapkan.`);
}

if (require.main === module) {
  seedAdmin()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Gagal melakukan seed admin:', err.message);
      process.exit(1);
    });
}

module.exports = { seedAdmin };

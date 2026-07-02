const pool = require('./db');
const bcrypt = require('bcryptjs');

async function run() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id           INT AUTO_INCREMENT PRIMARY KEY,
      username     VARCHAR(50) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role         ENUM('admin','user') NOT NULL DEFAULT 'user',
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('Tabel users siap.');

  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash  = await bcrypt.hash('user123', 10);

  await pool.query(`
    INSERT IGNORE INTO users (username, password_hash, role) VALUES
    ('admin', ?, 'admin'),
    ('user',  ?, 'user')
  `, [adminHash, userHash]);

  console.log('Seed selesai:');
  console.log('  admin  / admin123  (role: admin)');
  console.log('  user   / user123   (role: user)');
  process.exit(0);
}

run().catch((e) => { console.error(e); process.exit(1); });

const pool = require('./db');

async function run() {
  const conn = await pool.getConnection();
  try {
    for (const type of ['lkpd', 'kinerja', 'pdtt']) {
      await conn.query(`
        CREATE TABLE IF NOT EXISTS rab_${type} (
          id INT AUTO_INCREMENT PRIMARY KEY,
          entity_id INT NOT NULL,
          anggaran_pendahuluan DECIMAL(18,2) NOT NULL DEFAULT 0,
          anggaran_terinci DECIMAL(18,2) NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log(`✓ rab_${type}`);
    }
    console.log('\nMigrasi RAB selesai.');
  } finally {
    conn.release();
    process.exit(0);
  }
}

run().catch((err) => { console.error(err); process.exit(1); });

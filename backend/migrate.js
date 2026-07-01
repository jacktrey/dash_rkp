const pool = require('./db');

async function run() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS mandays_lkpd (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entity_id INT NOT NULL,
        man_min INT NOT NULL DEFAULT 0,
        man_max INT NOT NULL DEFAULT 0,
        days_min INT NOT NULL DEFAULT 0,
        days_max INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ mandays_lkpd');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS mandays_kinerja (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entity_id INT NOT NULL,
        man_min INT NOT NULL DEFAULT 0,
        man_max INT NOT NULL DEFAULT 0,
        days_min INT NOT NULL DEFAULT 0,
        days_max INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ mandays_kinerja');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS mandays_pdtt (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entity_id INT NOT NULL,
        man_min INT NOT NULL DEFAULT 0,
        man_max INT NOT NULL DEFAULT 0,
        days_min INT NOT NULL DEFAULT 0,
        days_max INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ mandays_pdtt');

    await conn.query(`DROP TABLE IF EXISTS risk_assessments`);
    console.log('✓ risk_assessments dropped');

    console.log('\nMigrasi selesai.');
  } finally {
    conn.release();
    process.exit(0);
  }
}

run().catch((err) => { console.error(err); process.exit(1); });

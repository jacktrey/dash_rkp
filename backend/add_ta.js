const pool = require('./db');
async function run() {
  const conn = await pool.getConnection();
  try {
    for (const tbl of ['entities_lkpd', 'entities_kinerja', 'entities_pdtt']) {
      const [cols] = await conn.query(`SHOW COLUMNS FROM ${tbl} LIKE 'ta'`);
      if (cols.length) {
        console.log(`  skip ${tbl}.ta (already exists)`);
      } else {
        await conn.query(`ALTER TABLE ${tbl} ADD COLUMN ta INT NOT NULL DEFAULT 2026 AFTER id`);
        console.log(`✓ ${tbl}.ta added`);
      }
    }
    console.log('Done.');
  } finally {
    conn.release();
    process.exit(0);
  }
}
run().catch(e => { console.error(e.message); process.exit(1); });

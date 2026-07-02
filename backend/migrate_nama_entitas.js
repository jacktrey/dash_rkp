const pool = require('./db');

async function run() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const tbl of ['entities_lkpd', 'entities_kinerja', 'entities_pdtt']) {
      const [cols] = await conn.query(`SHOW COLUMNS FROM ${tbl} LIKE 'nama_entitas'`);
      if (cols.length === 0) {
        await conn.query(`ALTER TABLE ${tbl} ADD COLUMN nama_entitas VARCHAR(255) NULL AFTER name`);
        console.log(`✓ Added nama_entitas to ${tbl}`);
      } else {
        console.log(`  Column already exists in ${tbl}`);
      }
    }
    await conn.commit();
    console.log('Migration complete.');
  } catch (err) {
    await conn.rollback();
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    conn.release();
    process.exit(0);
  }
}

run();

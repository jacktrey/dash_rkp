const pool = require('./db');

async function run() {
  const conn = await pool.getConnection();
  try {
    for (const tbl of ['entities_lkpd', 'entities_kinerja', 'entities_pdtt']) {
      const [cols] = await conn.query(`SHOW COLUMNS FROM ${tbl} LIKE 'catatan_perubahan'`);
      if (!cols.length) {
        await conn.query(`ALTER TABLE ${tbl} ADD COLUMN catatan_perubahan TEXT NULL`);
        console.log(`✓ ${tbl}.catatan_perubahan ditambahkan`);
      } else {
        console.log(`– ${tbl}.catatan_perubahan sudah ada`);
      }
    }
    console.log('Selesai.');
  } finally {
    conn.release();
    process.exit(0);
  }
}
run().catch(e => { console.error(e); process.exit(1); });

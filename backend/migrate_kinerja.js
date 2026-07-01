const pool = require('./db');
async function run() {
  const conn = await pool.getConnection();
  try {
    await conn.query('DROP TABLE IF EXISTS entities_kinerja');
    console.log('✓ entities_kinerja dropped');
    await conn.query(`
      CREATE TABLE entities_kinerja (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ta INT NOT NULL DEFAULT 2026,
        name TEXT NOT NULL,
        keterbaharuan_topik INT DEFAULT 0,
        sensitivitas_topik INT DEFAULT 0,
        ketersediaan_sumber_kriteria INT DEFAULT 0,
        kompleksitas_metode INT DEFAULT 0,
        tingkat_kekooperatifan INT DEFAULT 0,
        cakupan_tahun_anggaran INT DEFAULT 0,
        aksesibilitas_lokasi INT DEFAULT 0,
        skor_total INT DEFAULT 0,
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ entities_kinerja recreated');
    console.log('Done.');
  } finally {
    conn.release();
    process.exit(0);
  }
}
run().catch(e => { console.error(e.message); process.exit(1); });

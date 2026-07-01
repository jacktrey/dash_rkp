/**
 * Migrasi: tambah kolom `ta` ke rab_entity_values + buat tabel rab_tarif_ta
 *
 * rab_tarif_ta  — tarif standar per item per tahun anggaran
 * rab_entity_values.ta — nilai (vol/frek/tarif override) per entitas per tahun
 */
const pool = require('./db');

const THIS_YEAR = new Date().getFullYear();

async function run() {
  const conn = await pool.getConnection();
  try {
    // 1. Buat tabel rab_tarif_ta
    await conn.query(`
      CREATE TABLE IF NOT EXISTS rab_tarif_ta (
        id INT AUTO_INCREMENT PRIMARY KEY,
        template_id INT NOT NULL,
        ta YEAR NOT NULL,
        tarif DECIMAL(18,2) NOT NULL DEFAULT 0,
        UNIQUE KEY uk_tmpl_ta (template_id, ta)
      )
    `);
    console.log('✓ rab_tarif_ta');

    // 2. Tambah kolom ta ke rab_entity_values (jika belum ada)
    const [cols] = await conn.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rab_entity_values' AND COLUMN_NAME = 'ta'
    `);
    if (cols.length === 0) {
      await conn.query(`ALTER TABLE rab_entity_values ADD COLUMN ta YEAR NOT NULL DEFAULT ${THIS_YEAR}`);
      // Hapus unique key lama, ganti dengan yang menyertakan ta
      await conn.query(`ALTER TABLE rab_entity_values DROP INDEX uk_entity_tmpl`).catch(() => {});
      await conn.query(`ALTER TABLE rab_entity_values ADD UNIQUE KEY uk_entity_tmpl_ta (entity_type, entity_id, template_id, ta)`);
      console.log('✓ rab_entity_values.ta ditambahkan');
    } else {
      console.log('⚠ rab_entity_values.ta sudah ada, dilewati');
    }

    // 3. Seed rab_tarif_ta untuk tahun ini dari default_tarif template (item rows saja)
    const [[{ cnt }]] = await conn.query(
      'SELECT COUNT(*) AS cnt FROM rab_tarif_ta WHERE ta = ?', [THIS_YEAR]
    );
    if (cnt === 0) {
      const [items] = await conn.query(
        `SELECT id, default_tarif FROM rab_template WHERE row_type IN ('item','group_item')`
      );
      for (const item of items) {
        await conn.query(
          `INSERT IGNORE INTO rab_tarif_ta (template_id, ta, tarif) VALUES (?, ?, ?)`,
          [item.id, THIS_YEAR, item.default_tarif]
        );
      }
      console.log(`✓ ${items.length} tarif di-seed untuk TA ${THIS_YEAR}`);
    } else {
      console.log(`⚠ rab_tarif_ta TA ${THIS_YEAR} sudah ada, seed dilewati`);
    }

    console.log('\nMigrasi TA selesai.');
  } finally {
    conn.release();
    process.exit(0);
  }
}

run().catch((err) => { console.error(err); process.exit(1); });

const pool = require('./db');

async function run() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Hapus entity values yang template-nya sudah tidak ada
    const [v] = await conn.query(`
      DELETE v FROM rab_entity_values v
      LEFT JOIN rab_template t ON t.id = v.template_id
      WHERE t.id IS NULL
    `);
    console.log(`Orphaned entity values dihapus: ${v.affectedRows}`);

    // Hapus akun header dan group yang tidak punya item/group_item lagi
    const [r] = await conn.query(`
      DELETE t FROM rab_template t
      WHERE t.row_type IN ('akun','group')
        AND NOT EXISTS (
          SELECT 1 FROM (SELECT * FROM rab_template) c
          WHERE c.akun_code = t.akun_code
            AND c.row_type IN ('item','group_item')
        )
    `);
    console.log(`Orphaned akun/group header dihapus: ${r.affectedRows}`);

    await conn.commit();
    console.log('Cleanup selesai.');
  } catch (e) {
    await conn.rollback();
    console.error('Error:', e.message);
  } finally {
    conn.release();
    process.exit(0);
  }
}

run();

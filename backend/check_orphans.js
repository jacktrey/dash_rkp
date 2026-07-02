const pool = require('./db');

async function check() {
  const [orphanAkun] = await pool.query(`
    SELECT t.id, t.akun_code, t.akun_label, t.row_type, t.is_custom
    FROM rab_template t
    WHERE t.row_type IN ('akun','group')
      AND NOT EXISTS (
        SELECT 1 FROM rab_template c
        WHERE c.akun_code = t.akun_code
          AND c.row_type IN ('item','group_item')
      )
  `);
  console.log('Akun/group tanpa item:', JSON.stringify(orphanAkun, null, 2));

  const [orphanVals] = await pool.query(`
    SELECT v.template_id, v.entity_type, COUNT(*) as cnt
    FROM rab_entity_values v
    LEFT JOIN rab_template t ON t.id = v.template_id
    WHERE t.id IS NULL
    GROUP BY v.template_id, v.entity_type
  `);
  console.log('Orphaned entity values:', JSON.stringify(orphanVals, null, 2));

  process.exit(0);
}
check().catch(e => { console.error(e); process.exit(1); });

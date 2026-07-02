const express = require('express');
const pool = require('../db');
const scoring = require('../lib/scoring');
const router = express.Router();

const TABLE = {
  lkpd:   'mandays_lkpd',
  kinerja: 'mandays_kinerja',
  pdtt:   'mandays_pdtt',
};
const ENTITY_TABLE = {
  lkpd:   'entities_lkpd',
  kinerja: 'entities_kinerja',
  pdtt:   'entities_pdtt',
};

// GET /api/mandays/:type/:entityId — mandays untuk entitas tertentu
router.get('/:type/:entityId', async (req, res) => {
  const { type, entityId } = req.params;
  const tbl = TABLE[type];
  if (!tbl) return res.status(400).json({ error: 'Invalid type' });
  try {
    const [[row]] = await pool.query(`SELECT * FROM ${tbl} WHERE entity_id = ?`, [entityId]);
    res.json(row || null);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch mandays' });
  }
});

// GET /api/mandays — gabungan 3 tabel
// LKPD (Sem I): hanya entitas yang sudah punya baris mandays (INNER JOIN, tak berubah).
// Kinerja & PDTT (Sem II): selalu mengikuti entitas aktif di tab Risiko (LEFT JOIN),
// dengan man/days default dari rumus kategori bila belum pernah diisi manual.
router.get('/', async (req, res) => {
  try {
    const all = [];

    const [lkpdRows] = await pool.query(`
      SELECT 'lkpd' AS entity_type, m.*, e.name AS entity_name, e.category
      FROM ${TABLE.lkpd} m
      JOIN ${ENTITY_TABLE.lkpd} e ON m.entity_id = e.id
      WHERE e.is_active = 1
      ORDER BY m.id
    `);
    all.push(...lkpdRows);

    for (const type of ['kinerja', 'pdtt']) {
      const [rows] = await pool.query(`
        SELECT '${type}' AS entity_type, e.id AS entity_id, m.id AS id,
               m.man_min, m.man_max, m.days_min, m.days_max,
               e.name AS entity_name, e.category
        FROM ${ENTITY_TABLE[type]} e
        LEFT JOIN ${TABLE[type]} m ON m.entity_id = e.id
        WHERE e.is_active = 1
        ORDER BY e.id
      `);
      for (const r of rows) {
        const isComputed = r.id == null;
        all.push({
          ...r,
          man_min:  isComputed ? scoring.manPendahuluan(r.category) : r.man_min,
          man_max:  isComputed ? scoring.manTerinci(r.category)     : r.man_max,
          days_min: isComputed ? 60 : r.days_min,
          days_max: isComputed ? 90 : r.days_max,
          is_computed: isComputed,
        });
      }
    }

    res.json(all);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch mandays' });
  }
});

// POST /api/mandays/:type
router.post('/:type', async (req, res) => {
  const type = req.params.type;
  const tbl = TABLE[type];
  const etbl = ENTITY_TABLE[type];
  if (!tbl) return res.status(400).json({ error: 'Invalid type' });

  const { entity_id, man_min, man_max, days_min, days_max } = req.body;
  try {
    // Cek apakah sudah ada entry untuk entity ini
    const [[existing]] = await pool.query(
      `SELECT id FROM ${tbl} WHERE entity_id = ? ORDER BY id DESC LIMIT 1`, [entity_id]
    );
    let insertId;
    if (existing) {
      await pool.query(
        `UPDATE ${tbl} SET man_min=?, man_max=?, days_min=?, days_max=? WHERE id=?`,
        [man_min || 0, man_max || 0, days_min || 0, days_max || 0, existing.id]
      );
      insertId = existing.id;
    } else {
      const [r] = await pool.query(
        `INSERT INTO ${tbl} (entity_id, man_min, man_max, days_min, days_max)
         VALUES (?, ?, ?, ?, ?)`,
        [entity_id, man_min || 0, man_max || 0, days_min || 0, days_max || 0]
      );
      insertId = r.insertId;
    }
    const [[ent]] = await pool.query(
      `SELECT name, category FROM ${etbl} WHERE id = ?`, [entity_id]
    );
    const [rows] = await pool.query(`SELECT * FROM ${tbl} WHERE id = ?`, [insertId]);
    res.status(201).json({
      ...rows[0],
      entity_type: type,
      entity_name: ent?.name || '-',
      category: ent?.category || '',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create mandays' });
  }
});

// DELETE /api/mandays/:type/:id
router.delete('/:type/:id', async (req, res) => {
  const type = req.params.type;
  const tbl = TABLE[type];
  if (!tbl) return res.status(400).json({ error: 'Invalid type' });
  try {
    await pool.query(`DELETE FROM ${tbl} WHERE id = ?`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete mandays' });
  }
});

module.exports = router;

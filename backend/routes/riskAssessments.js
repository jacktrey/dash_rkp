const express = require('express');
const pool = require('../db');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');

const upload = multer({ storage: multer.memoryStorage() });

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM risk_assessments ORDER BY id`);
    // Ambil entity_name dari tabel yang sesuai per baris
    const result = await Promise.all(rows.map(async (r) => {
      const tbl = r.entity_type === 'pdtt' ? 'entities_pdtt'
               : r.entity_type === 'kinerja' ? 'entities_kinerja'
               : 'entities_lkpd';
      const [[ent]] = await pool.query(`SELECT name, category FROM ${tbl} WHERE id = ?`, [r.entity_id]);
      return { ...r, entity_name: ent?.name || '-', category: ent?.category || r.category };
    }));
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch risk assessments' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, e.name AS entity_name
       FROM risk_assessments r
       LEFT JOIN entities e ON r.entity_id = e.id
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Risk assessment not found' });
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch risk assessment' });
  }
});

router.post('/', async (req, res) => {
  const {
    entity_id, entity_type,
    accessibility, accessibility_score, accessibility_bobot,
    romm, romm_score, romm_bobot,
    total_score, category,
    man_min, man_max, days_min, days_max,
  } = req.body;

  const type = entity_type || 'lkpd';

  try {
    const [result] = await pool.query(
      `INSERT INTO risk_assessments
        (entity_id, entity_type, accessibility, accessibility_score, accessibility_bobot,
         romm, romm_score, romm_bobot, total_score, category,
         man_min, man_max, days_min, days_max)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [entity_id, type, accessibility || '', accessibility_score || 0, accessibility_bobot || 5,
       romm || '', romm_score || 0, romm_bobot || 10,
       total_score || 0, category || '',
       man_min || 0, man_max || 0, days_min || 0, days_max || 0]
    );

    const tbl = type === 'pdtt' ? 'entities_pdtt' : type === 'kinerja' ? 'entities_kinerja' : 'entities_lkpd';
    const [[ent]] = await pool.query(`SELECT name, category FROM ${tbl} WHERE id = ?`, [entity_id]);
    const [rows] = await pool.query(`SELECT * FROM risk_assessments WHERE id = ?`, [result.insertId]);
    res.status(201).json({ ...rows[0], entity_name: ent?.name || '-', category: ent?.category || category });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create risk assessment' });
  }
});

router.put('/:id', async (req, res) => {
  const {
    entity_id,
    accessibility,
    accessibility_score,
    accessibility_bobot,
    romm,
    romm_score,
    romm_bobot,
    total_score,
    category,
    man_min,
    man_max,
    days_min,
    days_max,
  } = req.body;

  try {
    await pool.query(
      `UPDATE risk_assessments SET
        entity_id=?, accessibility=?, accessibility_score=?, accessibility_bobot=?,
        romm=?, romm_score=?, romm_bobot=?, total_score=?, category=?,
        man_min=?, man_max=?, days_min=?, days_max=?
      WHERE id=?`,
      [
        entity_id, accessibility,
        accessibility_score || 0, accessibility_bobot || 5,
        romm, romm_score || 0, romm_bobot || 10,
        total_score || 0, category,
        man_min || 0, man_max || 0,
        days_min || 0, days_max || 0,
        req.params.id,
      ]
    );
    const [rows] = await pool.query(
      `SELECT r.*, e.name AS entity_name FROM risk_assessments r
       LEFT JOIN entities e ON r.entity_id = e.id WHERE r.id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update risk assessment' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM risk_assessments WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete risk assessment' });
  }
});

// Upload Excel: POST /api/risk-assessments/upload (form field: file)
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    const results = { inserted: 0, errors: [] };

    for (const row of rows) {
      try {
        const entityName = row['Entitas'] || row['Entity'] || row['Nama Entitas'] || row['entitas'] || row['Nama'] || '';
        const accessibility = row['Aksesibilitas'] || row['aksesibilitas'] || '';
        const accessibility_score = Number(row['Skor Akses'] || row['Skor_Akses'] || 0) || 0;
        const accessibility_bobot = Number(row['Bobot Akses'] || row['Bobot_Akses'] || 5) || 5;
        const romm = row['RoMM'] || row['RoMM (Risk of Material Misstatement)'] || '';
        const romm_score = Number(row['Skor RoMM'] || row['Skor_RoMM'] || 0) || 0;
        const romm_bobot = Number(row['Bobot RoMM'] || row['Bobot_RoMM'] || 10) || 10;
        const category = row['Kategori'] || row['Category'] || '';
        const man_min = Number(row['Man Min'] || row['man_min'] || 0) || 0;
        const man_max = Number(row['Man Maks'] || row['man_max'] || 0) || 0;
        const days_min = Number(row['Days Min'] || row['days_min'] || 0) || 0;
        const days_max = Number(row['Days Maks'] || row['days_max'] || 0) || 0;
        const total_score = Number(row['Jumlah Total'] || row['Total'] ||
          (accessibility_score * accessibility_bobot + romm_score * romm_bobot)) || 0;

        let entityId = null;
        if (entityName) {
          const [found] = await pool.query('SELECT id FROM entities WHERE name = ? LIMIT 1', [entityName]);
          if (found && found.length) {
            entityId = found[0].id;
          } else {
            const [r] = await pool.query(
              'INSERT INTO entities (name, government_type) VALUES (?, ?)',
              [entityName, '']
            );
            entityId = r.insertId;
          }
        }

        await pool.query(
          `INSERT INTO risk_assessments
            (entity_id, accessibility, accessibility_score, accessibility_bobot,
             romm, romm_score, romm_bobot, total_score, category,
             man_min, man_max, days_min, days_max)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [entityId, accessibility, accessibility_score, accessibility_bobot,
           romm, romm_score, romm_bobot, total_score, category,
           man_min, man_max, days_min, days_max]
        );

        results.inserted += 1;
      } catch (errRow) {
        results.errors.push({ row, error: String(errRow) });
      }
    }

    res.json(results);
  } catch (err) {
    console.error('Upload processing failed', err);
    res.status(500).json({ error: 'Failed to process uploaded file', detail: String(err) });
  }
});

module.exports = router;

const express = require('express');
const pool = require('../db');
const router = express.Router();

const TABLE = { lkpd: 'entities_lkpd', kinerja: 'entities_kinerja', pdtt: 'entities_pdtt' };

// GET /api/entities — gabungan semua tabel, JOIN risk_assessments untuk man/days
router.get('/', async (req, res) => {
  try {
    const [lkpd] = await pool.query(`
      SELECT 'lkpd' AS jenis_pemeriksaan, e.*,
             m.man_min, m.man_max, m.days_min, m.days_max, m.id AS mandays_id
      FROM entities_lkpd e
      LEFT JOIN mandays_lkpd m ON m.id = (
        SELECT id FROM mandays_lkpd WHERE entity_id = e.id ORDER BY id DESC LIMIT 1
      )
      ORDER BY e.id
    `);
    const [kinerja] = await pool.query(`
      SELECT 'kinerja' AS jenis_pemeriksaan, e.*,
             m.man_min, m.man_max, m.days_min, m.days_max, m.id AS mandays_id
      FROM entities_kinerja e
      LEFT JOIN mandays_kinerja m ON m.id = (
        SELECT id FROM mandays_kinerja WHERE entity_id = e.id ORDER BY id DESC LIMIT 1
      )
      ORDER BY e.id
    `);
    const [pdtt] = await pool.query(`
      SELECT 'pdtt' AS jenis_pemeriksaan, e.*,
             m.man_min, m.man_max, m.days_min, m.days_max, m.id AS mandays_id
      FROM entities_pdtt e
      LEFT JOIN mandays_pdtt m ON m.id = (
        SELECT id FROM mandays_pdtt WHERE entity_id = e.id ORDER BY id DESC LIMIT 1
      )
      ORDER BY e.id
    `);
    res.json([...lkpd, ...kinerja, ...pdtt]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch entities' });
  }
});

// POST /api/entities/:type — buat entitas di tabel yang sesuai
router.post('/:type', async (req, res) => {
  const type = req.params.type;
  const tbl = TABLE[type];
  if (!tbl) return res.status(400).json({ error: 'Invalid entity type' });

  try {
    let result;
    const ta = Number(req.body.ta) || new Date().getFullYear();

    if (type === 'kinerja') {
      const {
        name,
        keterbaharuan_topik, sensitivitas_topik, ketersediaan_sumber_kriteria,
        kompleksitas_metode, tingkat_kekooperatifan, cakupan_tahun_anggaran,
        aksesibilitas_lokasi, skor_total, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO entities_kinerja
          (ta, name, keterbaharuan_topik, sensitivitas_topik,
           ketersediaan_sumber_kriteria, kompleksitas_metode,
           tingkat_kekooperatifan, cakupan_tahun_anggaran,
           aksesibilitas_lokasi, skor_total, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name,
         keterbaharuan_topik || 0, sensitivitas_topik || 0,
         ketersediaan_sumber_kriteria || 0, kompleksitas_metode || 0,
         tingkat_kekooperatifan || 0, cakupan_tahun_anggaran || 0,
         aksesibilitas_lokasi || 0, skor_total || 0, category || '']
      );
    } else if (type === 'pdtt') {
      const {
        name,
        risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
        temuan_pemeriksaan, skor_temuan, bobot_temuan,
        kompleksitas, skor_kompleksitas, bobot_kompleksitas,
        total_score, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO entities_pdtt
          (ta, name, risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
           temuan_pemeriksaan, skor_temuan, bobot_temuan,
           kompleksitas, skor_kompleksitas, bobot_kompleksitas,
           total_score, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name,
         risiko_bawaan || '', skor_risiko_bawaan || 0, bobot_risiko_bawaan || 0,
         temuan_pemeriksaan || '', skor_temuan || 0, bobot_temuan || 0,
         kompleksitas || '', skor_kompleksitas || 0, bobot_kompleksitas || 0,
         total_score || 0, category || '']
      );
    } else {
      // lkpd
      const {
        name, government_type,
        total_belanja, belanja_pegawai, belanja_non_pegawai, aset_total,
        skor_belanja, bobot_belanja, skor_aset, bobot_aset,
        skor_pemerintahan, bobot_pemerintahan,
        accessibility, accessibility_score, accessibility_bobot,
        romm, romm_score, romm_bobot,
        total_score, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO ${tbl}
          (ta, name, government_type, total_belanja, belanja_pegawai, belanja_non_pegawai,
           aset_total, skor_belanja, bobot_belanja, skor_aset, bobot_aset,
           skor_pemerintahan, bobot_pemerintahan,
           accessibility, accessibility_score, accessibility_bobot,
           romm, romm_score, romm_bobot, total_score, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name, government_type || '',
         total_belanja || 0, belanja_pegawai || 0, belanja_non_pegawai || 0,
         aset_total || 0, skor_belanja || 0, bobot_belanja || 6,
         skor_aset || 0, bobot_aset || 4,
         skor_pemerintahan || 0, bobot_pemerintahan || 5,
         accessibility || '', accessibility_score || 0, accessibility_bobot || 5,
         romm || '', romm_score || 0, romm_bobot || 10,
         total_score || 0, category || '']
      );
    }

    const [rows] = await pool.query(`SELECT * FROM ${tbl} WHERE id = ?`, [result.insertId]);
    res.status(201).json({ ...rows[0], jenis_pemeriksaan: type });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create entity' });
  }
});

// DELETE /api/entities/:type/:id
router.delete('/:type/:id', async (req, res) => {
  const type = req.params.type;
  const tbl = TABLE[type];
  if (!tbl) return res.status(400).json({ error: 'Invalid entity type' });

  const mandaysTbl = { lkpd: 'mandays_lkpd', kinerja: 'mandays_kinerja', pdtt: 'mandays_pdtt' }[type];
  try {
    await pool.query(`DELETE FROM ${mandaysTbl} WHERE entity_id = ?`, [req.params.id]);
    await pool.query(`DELETE FROM ${tbl} WHERE id = ?`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete entity' });
  }
});

module.exports = router;

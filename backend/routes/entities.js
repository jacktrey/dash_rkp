const express = require('express');
const pool = require('../db');
const router = express.Router();

const TABLE = { lkpd: 'entities_lkpd', kinerja: 'entities_kinerja', pdtt: 'entities_pdtt' };

// GET /api/entities — gabungan semua tabel (aktif + nonaktif)
router.get('/', async (req, res) => {
  try {
    const results = [];
    for (const [type, tbl] of Object.entries(TABLE)) {
      const mandaysTbl = { lkpd: 'mandays_lkpd', kinerja: 'mandays_kinerja', pdtt: 'mandays_pdtt' }[type];
      const [rows] = await pool.query(`
        SELECT '${type}' AS jenis_pemeriksaan, e.*,
               m.man_min, m.man_max, m.days_min, m.days_max, m.id AS mandays_id
        FROM ${tbl} e
        LEFT JOIN ${mandaysTbl} m ON m.id = (
          SELECT id FROM ${mandaysTbl} WHERE entity_id = e.id ORDER BY id DESC LIMIT 1
        )
        ORDER BY e.is_active DESC, e.id
      `);
      results.push(...rows);
    }
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch entities' });
  }
});

// PATCH /api/entities/:type/:id/score — update skoring saja
router.patch('/:type/:id/score', async (req, res) => {
  const tbl = TABLE[req.params.type];
  if (!tbl) return res.status(400).json({ error: 'Invalid type' });
  const id = Number(req.params.id);
  const b  = req.body;

  try {
    let sql, vals;
    if (req.params.type === 'kinerja') {
      sql = `UPDATE ${tbl} SET
        keterbaharuan_topik=?, sensitivitas_topik=?, ketersediaan_sumber_kriteria=?,
        kompleksitas_metode=?, tingkat_kekooperatifan=?, cakupan_tahun_anggaran=?,
        aksesibilitas_lokasi=?, skor_total=?, category=?
        WHERE id=?`;
      vals = [
        b.keterbaharuan_topik||0, b.sensitivitas_topik||0, b.ketersediaan_sumber_kriteria||0,
        b.kompleksitas_metode||0, b.tingkat_kekooperatifan||0, b.cakupan_tahun_anggaran||0,
        b.aksesibilitas_lokasi||0, b.skor_total||0, b.category||null, id,
      ];
    } else if (req.params.type === 'pdtt') {
      sql = `UPDATE ${tbl} SET
        risiko_bawaan=?, skor_risiko_bawaan=?, bobot_risiko_bawaan=?,
        temuan_pemeriksaan=?, skor_temuan=?, bobot_temuan=?,
        kompleksitas=?, skor_kompleksitas=?, bobot_kompleksitas=?,
        total_score=?, category=?
        WHERE id=?`;
      vals = [
        b.risiko_bawaan||'', b.skor_risiko_bawaan||0, b.bobot_risiko_bawaan||0,
        b.temuan_pemeriksaan||'', b.skor_temuan||0, b.bobot_temuan||0,
        b.kompleksitas||'', b.skor_kompleksitas||0, b.bobot_kompleksitas||0,
        b.total_score||0, b.category||null, id,
      ];
    } else {
      // lkpd
      sql = `UPDATE ${tbl} SET
        government_type=?, total_belanja=?, belanja_pegawai=?, belanja_non_pegawai=?,
        aset_total=?, skor_belanja=?, bobot_belanja=?, skor_aset=?, bobot_aset=?,
        skor_pemerintahan=?, bobot_pemerintahan=?,
        accessibility=?, accessibility_score=?, accessibility_bobot=?,
        romm=?, romm_score=?, romm_bobot=?, total_score=?, category=?
        WHERE id=?`;
      vals = [
        b.government_type||'', b.total_belanja||0, b.belanja_pegawai||0, b.belanja_non_pegawai||0,
        b.aset_total||0, b.skor_belanja||0, b.bobot_belanja||6, b.skor_aset||0, b.bobot_aset||4,
        b.skor_pemerintahan||0, b.bobot_pemerintahan||5,
        b.accessibility||'', b.accessibility_score||0, b.accessibility_bobot||5,
        b.romm||'', b.romm_score||0, b.romm_bobot||10, b.total_score||0, b.category||null, id,
      ];
    }
    await pool.query(sql, vals);
    const [[row]] = await pool.query(`SELECT * FROM ${tbl} WHERE id=?`, [id]);
    res.json({ ...row, jenis_pemeriksaan: req.params.type });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal update skor' });
  }
});

// PATCH /api/entities/:type/:id/toggle — aktifkan / nonaktifkan
router.patch('/:type/:id/toggle', async (req, res) => {
  const tbl = TABLE[req.params.type];
  if (!tbl) return res.status(400).json({ error: 'Invalid type' });
  try {
    await pool.query(`UPDATE ${tbl} SET is_active = NOT is_active WHERE id = ?`, [req.params.id]);
    const [[row]] = await pool.query(`SELECT * FROM ${tbl} WHERE id = ?`, [req.params.id]);
    res.json({ ...row, jenis_pemeriksaan: req.params.type });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengubah status' });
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
        name, nama_entitas,
        keterbaharuan_topik, sensitivitas_topik, ketersediaan_sumber_kriteria,
        kompleksitas_metode, tingkat_kekooperatifan, cakupan_tahun_anggaran,
        aksesibilitas_lokasi, skor_total, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO entities_kinerja
          (ta, name, nama_entitas, keterbaharuan_topik, sensitivitas_topik,
           ketersediaan_sumber_kriteria, kompleksitas_metode,
           tingkat_kekooperatifan, cakupan_tahun_anggaran,
           aksesibilitas_lokasi, skor_total, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name, nama_entitas || null,
         keterbaharuan_topik || 0, sensitivitas_topik || 0,
         ketersediaan_sumber_kriteria || 0, kompleksitas_metode || 0,
         tingkat_kekooperatifan || 0, cakupan_tahun_anggaran || 0,
         aksesibilitas_lokasi || 0, skor_total || 0, category || '']
      );
    } else if (type === 'pdtt') {
      const {
        name, nama_entitas,
        risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
        temuan_pemeriksaan, skor_temuan, bobot_temuan,
        kompleksitas, skor_kompleksitas, bobot_kompleksitas,
        total_score, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO entities_pdtt
          (ta, name, nama_entitas, risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
           temuan_pemeriksaan, skor_temuan, bobot_temuan,
           kompleksitas, skor_kompleksitas, bobot_kompleksitas,
           total_score, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name, nama_entitas || null,
         risiko_bawaan || '', skor_risiko_bawaan || 0, bobot_risiko_bawaan || 0,
         temuan_pemeriksaan || '', skor_temuan || 0, bobot_temuan || 0,
         kompleksitas || '', skor_kompleksitas || 0, bobot_kompleksitas || 0,
         total_score || 0, category || '']
      );
    } else {
      // lkpd
      const {
        name, nama_entitas, government_type,
        total_belanja, belanja_pegawai, belanja_non_pegawai, aset_total,
        skor_belanja, bobot_belanja, skor_aset, bobot_aset,
        skor_pemerintahan, bobot_pemerintahan,
        accessibility, accessibility_score, accessibility_bobot,
        romm, romm_score, romm_bobot,
        total_score, category,
      } = req.body;
      [result] = await pool.query(
        `INSERT INTO ${tbl}
          (ta, name, nama_entitas, government_type, total_belanja, belanja_pegawai, belanja_non_pegawai,
           aset_total, skor_belanja, bobot_belanja, skor_aset, bobot_aset,
           skor_pemerintahan, bobot_pemerintahan,
           accessibility, accessibility_score, accessibility_bobot,
           romm, romm_score, romm_bobot, total_score, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ta, name, nama_entitas || null, government_type || '',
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

// PATCH /api/entities/:type/:id — ubah nama, jenis pemeriksaan, dan/atau catatan
router.patch('/:type/:id', async (req, res) => {
  const oldType = req.params.type;
  const oldId   = Number(req.params.id);
  const oldTbl  = TABLE[oldType];
  if (!oldTbl) return res.status(400).json({ error: 'Invalid entity type' });

  const { name, nama_entitas, new_type, catatan_perubahan } = req.body;
  const newType = new_type || oldType;
  const newTbl  = TABLE[newType];
  if (!newTbl) return res.status(400).json({ error: 'Invalid new_type' });

  const LABEL = { lkpd: 'LKPD (Sem I)', kinerja: 'Kinerja (Sem II)', pdtt: 'PDTT (Sem II)' };
  const mandaysTbl = (t) => ({ lkpd: 'mandays_lkpd', kinerja: 'mandays_kinerja', pdtt: 'mandays_pdtt' }[t]);

  const conn = await pool.getConnection();
  try {
    const [[oldRow]] = await conn.query(`SELECT * FROM ${oldTbl} WHERE id = ?`, [oldId]);
    if (!oldRow) return res.status(404).json({ error: 'Entitas tidak ditemukan' });

    // Buat catatan otomatis jika ada perubahan nama atau tipe
    let catatanFinal = catatan_perubahan || null;
    const nameChanged = name && name !== oldRow.name;
    const typeChanged = newType !== oldType;
    if (nameChanged || typeChanged) {
      const prefix = `Awalnya: ${LABEL[oldType]} — ${oldRow.name}`;
      catatanFinal = catatan_perubahan ? `${prefix}; ${catatan_perubahan}` : prefix;
    }

    await conn.beginTransaction();

    if (!typeChanged) {
      // Hanya update nama dan/atau catatan di tabel yang sama
      await conn.query(
        `UPDATE ${oldTbl} SET name = ?, nama_entitas = ?, catatan_perubahan = ? WHERE id = ?`,
        [name ?? oldRow.name, nama_entitas !== undefined ? nama_entitas : oldRow.nama_entitas, catatanFinal, oldId]
      );
      await conn.commit();
      const [[updated]] = await conn.query(`SELECT * FROM ${oldTbl} WHERE id = ?`, [oldId]);
      return res.json({ ...updated, jenis_pemeriksaan: oldType });
    }

    // ── Ganti jenis pemeriksaan: INSERT ke tabel baru, pindahkan RAB & mandays ──
    const ta = oldRow.ta || new Date().getFullYear();

    // 1. Buat entitas baru di tabel target — salin category dari entitas lama
    const [ins] = await conn.query(
      `INSERT INTO ${newTbl} (ta, name, nama_entitas, catatan_perubahan, category) VALUES (?, ?, ?, ?, ?)`,
      [ta, name ?? oldRow.name, nama_entitas !== undefined ? nama_entitas : oldRow.nama_entitas, catatanFinal, oldRow.category ?? null]
    );
    const newId = ins.insertId;

    // 2. Pindahkan rab_entity_values
    await conn.query(
      `UPDATE rab_entity_values SET entity_type = ?, entity_id = ?
       WHERE entity_type = ? AND entity_id = ?`,
      [newType, newId, oldType, oldId]
    );

    // 3. Pindahkan mandays
    const [[oldMandays]] = await conn.query(
      `SELECT man_min, man_max, days_min, days_max FROM ${mandaysTbl(oldType)} WHERE entity_id = ? LIMIT 1`,
      [oldId]
    );
    if (oldMandays) {
      await conn.query(
        `INSERT INTO ${mandaysTbl(newType)} (entity_id, man_min, man_max, days_min, days_max)
         VALUES (?, ?, ?, ?, ?)`,
        [newId, oldMandays.man_min, oldMandays.man_max, oldMandays.days_min, oldMandays.days_max]
      );
    }

    // 4. Nonaktifkan entitas lama (jangan dihapus agar skor bisa dipulihkan)
    await conn.query(`UPDATE ${oldTbl} SET is_active = 0 WHERE id = ?`, [oldId]);

    await conn.commit();
    const [[newRow]] = await conn.query(`SELECT * FROM ${newTbl} WHERE id = ?`, [newId]);
    res.json({ ...newRow, jenis_pemeriksaan: newType, _old_type: oldType, _old_id: oldId });
  } catch (err) {
    await conn.rollback();
    console.error('[patch entity]', err);
    res.status(500).json({ error: 'Gagal memperbarui entitas' });
  } finally {
    conn.release();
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
    await pool.query(`DELETE FROM rab_entity_values WHERE entity_type = ? AND entity_id = ?`, [type, req.params.id]);
    await pool.query(`DELETE FROM ${tbl} WHERE id = ?`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete entity' });
  }
});

module.exports = router;

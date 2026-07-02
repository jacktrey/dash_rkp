const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const scoring = require('../lib/scoring');

router.use(requireAdmin);

const upload = multer({ storage: multer.memoryStorage() });

// Ambil nilai dari banyak kemungkinan nama kolom
function col(row, ...keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== '') return row[k];
  }
  return undefined;
}

function num(row, ...keys) {
  const v = col(row, ...keys);
  return v !== undefined ? Number(v) || 0 : 0;
}

function str(row, ...keys) {
  const v = col(row, ...keys);
  return v !== undefined ? String(v).trim() : '';
}

// DEPRECATED local helper — now uses scoring lib
function skorPemerintahan(type) {
  if (!type) return 1;
  const t = type.toLowerCase();
  if (t.includes('provinsi')) return 2;
  return 1; // Kota dan Kabupaten = 1
}

/**
 * POST /api/upload/risiko
 * Upload Excel gabungan (format tabel risiko gambar 1 & 2):
 *   Kolom yang dikenali:
 *   Entitas / Nama Entitas
 *   Total Belanja dan Transfer / Total Belanja
 *   Belanja Pegawai
 *   Total Belanja - Belanja Pegawai / Belanja Non Pegawai
 *   Skor Belanja
 *   Bobot Belanja  (opsional, default 6)
 *   Aset Total
 *   Skor Aset
 *   Bobot Aset     (opsional, default 4)
 *   Bentuk Pemerintahan / Jenis Pemerintahan
 *   Skor Pemerintahan / Skor Bentuk Pemerintahan
 *   Bobot Pemerintahan (opsional, default 5)
 *   Aksesibilitas
 *   Skor Aksesibilitas / Skor Akses
 *   Bobot Aksesibilitas / Bobot Akses (opsional, default 5)
 *   RoMM / RoMM (Risk of Material Misstatement)
 *   Skor RoMM
 *   Bobot RoMM    (opsional, default 10)
 *   Jumlah Total / Total Score
 *   Kategori
 *   Man Min
 *   Man Maks / Man Max
 *   Days Min
 *   Days Maks / Days Max
 *   Mandays Min   (opsional, computed)
 *   Mandays Maks  (opsional, computed)
 */
router.post('/risiko', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });

  try {
    const jenis_pemeriksaan = req.body.jenis_pemeriksaan || 'LKPD';
    const ta = Number(req.body.ta) || new Date().getFullYear();

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    // Normalisasi semua key: trim spasi dan buat versi lowercase
    const rows = rawRows.map((row) => {
      const n = {};
      for (const [k, v] of Object.entries(row)) {
        const trimmed = String(k).trim();
        n[trimmed] = v;
        n[trimmed.toLowerCase()] = v;
      }
      return n;
    });

    // Sertakan nama kolom asli dari baris pertama untuk debug di response
    const rawHeaders = rawRows.length > 0
      ? Object.keys(rawRows[0]).map(k => String(k).trim())
      : [];

    const results = {
      entities_inserted: 0, entities_updated: 0, risks_inserted: 0, errors: [],
      kolom_excel: rawHeaders,       // nama kolom asli dari Excel
      baris_pertama: rawRows[0] || null,  // nilai baris pertama (raw)
    };

    for (const row of rows) {
      try {
        let entityId, total_score, category, man_min, man_max, days_min, days_max;
        let accessibility = '', accessibility_score = 0, accessibility_bobot = scoring.BOBOT.aksesibilitas;
        let romm = '', romm_score = 0, romm_bobot = scoring.BOBOT.romm;

        const entityType = jenis_pemeriksaan.toLowerCase();

        if (entityType === 'pdtt') {
          // ── Format PDTT ───────────────────────────────────────────────
          const entityName = str(row,
            'Objek Pemeriksaan', 'objek pemeriksaan', 'objek_pemeriksaan', 'Objek', 'objek'
          );
          if (!entityName || !isNaN(Number(entityName))) continue;

          const risiko_bawaan       = str(row, 'Risiko Bawaan', 'risiko bawaan', 'risiko_bawaan');
          const skor_risiko_bawaan  = num(row, 'Skor Bawaan', 'skor bawaan', 'skor_bawaan');
          const bobot_risiko_bawaan = num(row, 'Bobot Bawaan', 'bobot bawaan', 'bobot_bawaan');
          const temuan_pemeriksaan  = str(row, 'Temuan Pemeriksaan terdahulu dan Hasil evaluasi atas IC', 'temuan pemeriksaan', 'temuan_pemeriksaan');
          const skor_temuan         = num(row, 'Skor Temuan Pemeriksaan terdahulu dan Hasil evaluasi atas IC', 'skor temuan', 'skor_temuan');
          const bobot_temuan        = num(row, 'Bobot Temuan Pemeriksaan terdahulu dan Hasil evaluasi atas IC', 'bobot temuan', 'bobot_temuan');
          const kompleksitas        = str(row, 'Kompleksitas cara menguji kriteria dan banyaknya subject matter yang diperiksa', 'kompleksitas');
          const skor_kompleksitas   = num(row, 'Skor Kompleksitas cara menguji kriteria dan banyaknya subject matter yang diperiksa', 'skor kompleksitas', 'skor_kompleksitas');
          const bobot_kompleksitas  = num(row, 'Bobot Kompleksitas cara menguji kriteria dan banyaknya subject matter yang diperiksa', 'bobot kompleksitas', 'bobot_kompleksitas');
          total_score = num(row, 'Skor Total', 'skor total', 'skor_total', 'Total Score');
          category    = str(row, 'Kategori', 'kategori') || scoring.kategori(total_score);
          man_min     = num(row, 'Man Pendahuluan', 'man pendahuluan', 'man_pendahuluan');
          man_max     = num(row, 'Man Terinci', 'man terinci', 'man_terinci');
          days_min    = num(row, 'Days Pendahuluan', 'days pendahuluan', 'days_pendahuluan');
          days_max    = num(row, 'Days Terinci', 'days terinci', 'days_terinci');

          const [found] = await pool.query('SELECT id FROM entities_pdtt WHERE name = ? AND ta = ? LIMIT 1', [entityName, ta]);
          if (found.length) {
            entityId = found[0].id;
            await pool.query(
              `UPDATE entities_pdtt SET
                ta=?, risiko_bawaan=?, skor_risiko_bawaan=?, bobot_risiko_bawaan=?,
                temuan_pemeriksaan=?, skor_temuan=?, bobot_temuan=?,
                kompleksitas=?, skor_kompleksitas=?, bobot_kompleksitas=?,
                total_score=?, category=?
              WHERE id=?`,
              [ta, risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
               temuan_pemeriksaan, skor_temuan, bobot_temuan,
               kompleksitas, skor_kompleksitas, bobot_kompleksitas,
               total_score, category, entityId]
            );
            results.entities_updated++;
          } else {
            const [r] = await pool.query(
              `INSERT INTO entities_pdtt
                (ta, name, risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
                 temuan_pemeriksaan, skor_temuan, bobot_temuan,
                 kompleksitas, skor_kompleksitas, bobot_kompleksitas,
                 total_score, category)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [ta, entityName, risiko_bawaan, skor_risiko_bawaan, bobot_risiko_bawaan,
               temuan_pemeriksaan, skor_temuan, bobot_temuan,
               kompleksitas, skor_kompleksitas, bobot_kompleksitas,
               total_score, category]
            );
            entityId = r.insertId;
            results.entities_inserted++;
          }

        } else if (entityType === 'kinerja') {
          // ── Format Kinerja: 7 kriteria skor ──────────────────────────
          const entityName = str(row,
            'Objek Pemeriksaan', 'objek pemeriksaan', 'Entitas', 'entitas', 'Nama', 'nama'
          );
          if (!entityName || !isNaN(Number(entityName))) continue;

          const keterbaharuan_topik          = num(row, 'Keterbaharuan Topik Pemeriksaan', 'keterbaharuan topik pemeriksaan', 'keterbaharuan_topik');
          const sensitivitas_topik           = num(row, 'Sensitivitas Topik Pemeriksaan', 'sensitivitas topik pemeriksaan', 'sensitivitas_topik');
          const ketersediaan_sumber_kriteria = num(row, 'Ketersediaan Sumber Kriteria Pemeriksaan', 'ketersediaan sumber kriteria pemeriksaan', 'ketersediaan_sumber_kriteria');
          const kompleksitas_metode          = num(row, 'Kompleksitas Metode Pengumpulan dan Analisis Data', 'kompleksitas metode pengumpulan dan analisis data', 'kompleksitas_metode');
          const tingkat_kekooperatifan       = num(row, 'Tingkat Kekooperatifan Entitas', 'tingkat kekooperatifan entitas', 'tingkat_kekooperatifan');
          const cakupan_tahun_anggaran       = num(row, 'Cakupan Tahun Anggaran yang diperiksa', 'cakupan tahun anggaran yang diperiksa', 'cakupan_tahun_anggaran');
          const aksesibilitas_lokasi         = num(row, 'Aksesibilitas Lokasi Pemeriksaan', 'aksesibilitas lokasi pemeriksaan', 'aksesibilitas_lokasi');

          total_score = num(row, 'Skor Total', 'skor total', 'skor_total') ||
            (keterbaharuan_topik + sensitivitas_topik + ketersediaan_sumber_kriteria +
             kompleksitas_metode + tingkat_kekooperatifan + cakupan_tahun_anggaran + aksesibilitas_lokasi);
          category    = str(row, 'Kategori', 'kategori') || scoring.kategori(total_score);
          man_min     = num(row, 'Man Min', 'man min', 'man_min');
          man_max     = num(row, 'Man Maks', 'man maks', 'man_maks');
          days_min    = num(row, 'Days Min', 'days min', 'days_min');
          days_max    = num(row, 'Days Max', 'Days Maks', 'days max', 'days_max');

          const [found] = await pool.query('SELECT id FROM entities_kinerja WHERE name = ? AND ta = ? LIMIT 1', [entityName, ta]);
          if (found.length) {
            entityId = found[0].id;
            await pool.query(
              `UPDATE entities_kinerja SET
                ta=?, keterbaharuan_topik=?, sensitivitas_topik=?,
                ketersediaan_sumber_kriteria=?, kompleksitas_metode=?,
                tingkat_kekooperatifan=?, cakupan_tahun_anggaran=?,
                aksesibilitas_lokasi=?, skor_total=?, category=?
              WHERE id=?`,
              [ta, keterbaharuan_topik, sensitivitas_topik,
               ketersediaan_sumber_kriteria, kompleksitas_metode,
               tingkat_kekooperatifan, cakupan_tahun_anggaran,
               aksesibilitas_lokasi, total_score, category, entityId]
            );
            results.entities_updated++;
          } else {
            const [r] = await pool.query(
              `INSERT INTO entities_kinerja
                (ta, name, keterbaharuan_topik, sensitivitas_topik,
                 ketersediaan_sumber_kriteria, kompleksitas_metode,
                 tingkat_kekooperatifan, cakupan_tahun_anggaran,
                 aksesibilitas_lokasi, skor_total, category)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [ta, entityName, keterbaharuan_topik, sensitivitas_topik,
               ketersediaan_sumber_kriteria, kompleksitas_metode,
               tingkat_kekooperatifan, cakupan_tahun_anggaran,
               aksesibilitas_lokasi, total_score, category]
            );
            entityId = r.insertId;
            results.entities_inserted++;
          }

        } else {
          // ── Format LKPD: kolom Belanja, Aset, Aksesibilitas, RoMM ────
          const entityName = str(row,
            'Entitas', 'Nama Entitas', 'Entity', 'Nama', 'entitas', 'nama_entitas'
          );
          if (!entityName) continue;

          const government_type       = str(row, 'Bentuk Pemerintahan', 'Jenis Pemerintahan', 'bentuk_pemerintahan');
          const total_belanja         = num(row, 'Total Belanja dan Transfer', 'Total Belanja', 'total_belanja');
          const belanja_pegawai       = num(row, 'Belanja Pegawai', 'belanja_pegawai');
          const belanja_non_pegawai_r = num(row, 'Total Belanja - Belanja Pegawai', 'Belanja Non Pegawai', 'belanja_non_pegawai');
          const belanja_non_pegawai   = belanja_non_pegawai_r || (total_belanja - belanja_pegawai);
          const aset_total            = num(row, 'Aset Total', 'aset_total', 'Total Aset');

          const skor_belanja          = scoring.skorBelanja(belanja_non_pegawai);
          const bobot_belanja         = scoring.BOBOT.belanja;
          const skor_aset             = scoring.skorAset(aset_total);
          const bobot_aset            = scoring.BOBOT.aset;
          const skor_pemerintahan_val = scoring.skorPemerintahan(government_type);
          const bobot_pemerintahan    = scoring.BOBOT.pemerintahan;

          accessibility       = str(row, 'Aksesibilitas', 'aksesibilitas');
          accessibility_score = scoring.skorAksesibilitas(accessibility);
          romm                = str(row, 'RoMM', 'RoMM (Risk of Material Misstatement)', 'romm');
          romm_score          = scoring.skorRoMM(romm);

          total_score = scoring.jumlahTotal({
            sB: skor_belanja, bB: bobot_belanja,
            sA: skor_aset,    bA: bobot_aset,
            sP: skor_pemerintahan_val, bP: bobot_pemerintahan,
            sAkses: accessibility_score, bAkses: accessibility_bobot,
            sRoMM: romm_score, bRoMM: romm_bobot,
          });
          category = scoring.kategori(total_score);
          man_min  = scoring.manPendahuluan(category);
          man_max  = scoring.manTerinci(category);
          days_min = num(row, 'Days Min', 'days_min', 'Days Pendahuluan');
          days_max = num(row, 'Days Maks', 'Days Max', 'days_maks', 'Days Terinci');

          const lkpdTbl = entityType === 'kinerja' ? 'entities_kinerja' : 'entities_lkpd';
          const [found] = await pool.query(`SELECT id FROM ${lkpdTbl} WHERE name = ? AND ta = ? LIMIT 1`, [entityName, ta]);
          if (found.length) {
            entityId = found[0].id;
            await pool.query(
              `UPDATE ${lkpdTbl} SET
                ta=?, government_type=?, total_belanja=?, belanja_pegawai=?, belanja_non_pegawai=?,
                aset_total=?, skor_belanja=?, bobot_belanja=?, skor_aset=?, bobot_aset=?,
                skor_pemerintahan=?, bobot_pemerintahan=?,
                accessibility=?, accessibility_score=?, accessibility_bobot=?,
                romm=?, romm_score=?, romm_bobot=?, total_score=?, category=?
              WHERE id=?`,
              [ta, government_type, total_belanja, belanja_pegawai, belanja_non_pegawai,
               aset_total, skor_belanja, bobot_belanja, skor_aset, bobot_aset,
               skor_pemerintahan_val, bobot_pemerintahan,
               accessibility, accessibility_score, accessibility_bobot,
               romm, romm_score, romm_bobot, total_score, category, entityId]
            );
            results.entities_updated++;
          } else {
            const [r] = await pool.query(
              `INSERT INTO ${lkpdTbl}
                (ta, name, government_type, total_belanja, belanja_pegawai, belanja_non_pegawai,
                 aset_total, skor_belanja, bobot_belanja, skor_aset, bobot_aset,
                 skor_pemerintahan, bobot_pemerintahan,
                 accessibility, accessibility_score, accessibility_bobot,
                 romm, romm_score, romm_bobot, total_score, category)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [ta, entityName, government_type, total_belanja, belanja_pegawai, belanja_non_pegawai,
               aset_total, skor_belanja, bobot_belanja, skor_aset, bobot_aset,
               skor_pemerintahan_val, bobot_pemerintahan,
               accessibility, accessibility_score, accessibility_bobot,
               romm, romm_score, romm_bobot, total_score, category]
            );
            entityId = r.insertId;
            results.entities_inserted++;
          }
        }

        // ── Mandays ───────────────────────────────────────────────────
        const mandaysTbl = `mandays_${entityType}`;
        await pool.query(`DELETE FROM ${mandaysTbl} WHERE entity_id = ?`, [entityId]);
        await pool.query(
          `INSERT INTO ${mandaysTbl} (entity_id, man_min, man_max, days_min, days_max)
           VALUES (?, ?, ?, ?, ?)`,
          [entityId, man_min, man_max, days_min, days_max]
        );
        results.risks_inserted++;

      } catch (errRow) {
        results.errors.push({
          row: row['Objek Pemeriksaan'] || row['Entitas'] || row['Nama Entitas'] || '(unknown)',
          error: String(errRow),
        });
      }
    }

    res.json(results);
  } catch (err) {
    console.error('Upload failed:', err);
    res.status(500).json({ error: 'Gagal memproses file', detail: String(err) });
  }
});

module.exports = router;

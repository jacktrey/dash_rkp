const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

const THIS_YEAR = new Date().getFullYear();

const ENTITY_TABLE = {
  lkpd:    'entities_lkpd',
  kinerja: 'entities_kinerja',
  pdtt:    'entities_pdtt',
};

// ── Helper ─────────────────────────────────────────────────────────
function ta(req) { return Number(req.query.ta) || THIS_YEAR; }

// ── GET /api/rab?ta= — ringkasan per entitas (total biaya) ─────────
router.get('/', async (req, res) => {
  const year = ta(req);
  try {
    const all = [];
    for (const type of ['lkpd', 'kinerja', 'pdtt']) {
      const etbl = ENTITY_TABLE[type];
      const [rows] = await pool.query(`
        SELECT
          '${type}'              AS entity_type,
          e.id,
          e.name                 AS entity_name,
          e.nama_entitas,
          e.category,
          e.catatan_perubahan,
          COALESCE(SUM(
            COALESCE(v.vol,  0) *
            COALESCE(v.frek, 0) *
            COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif, 0)
          ), 0) AS total_biaya
        FROM ${etbl} e
        LEFT JOIN rab_entity_values v
          ON v.entity_type = '${type}' AND v.entity_id = e.id AND v.ta = ?
        LEFT JOIN rab_template t ON t.id = v.template_id
        LEFT JOIN rab_tarif_ta tt ON tt.template_id = v.template_id AND tt.ta = ?
        WHERE e.is_active = 1
        GROUP BY e.id, e.name, e.nama_entitas, e.category, e.catatan_perubahan
        ORDER BY e.id
      `, [year, year]);
      all.push(...rows);
    }
    res.json(all);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch RAB summary' });
  }
});

// ── GET /api/rab/rekap?ta= — data rekap per entitas, per fase, per peran ──
router.get('/rekap', async (req, res) => {
  const year = ta(req);
  try {
    const result = [];
    for (const type of ['lkpd', 'kinerja', 'pdtt']) {
      const etbl = ENTITY_TABLE[type];
      const [rows] = await pool.query(`
        SELECT
          e.id       AS entity_id,
          e.name     AS entity_name,
          e.category,
          t.phase_code,
          t.akun_code,
          t.group_code,
          t.uraian,
          COALESCE(v.vol,  0) AS vol,
          COALESCE(v.frek, 0) AS frek,
          COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif, 0) AS tarif
        FROM ${etbl} e
        CROSS JOIN rab_template t
        LEFT JOIN rab_entity_values v
          ON v.entity_type = ? AND v.entity_id = e.id AND v.ta = ? AND v.template_id = t.id
        LEFT JOIN rab_tarif_ta tt
          ON tt.template_id = t.id AND tt.ta = ?
        WHERE e.is_active = 1
          AND t.row_type IN ('item', 'group_item')
          AND t.phase_code IN ('052', '053')
        ORDER BY e.id, t.sort_order
      `, [type, year, year]);

      const entityMap = new Map();
      for (const row of rows) {
        if (!entityMap.has(row.entity_id)) {
          entityMap.set(row.entity_id, {
            entity_type: type,
            entity_id:   row.entity_id,
            entity_name: row.entity_name,
            category:    row.category,
            items:       [],
          });
        }
        entityMap.get(row.entity_id).items.push({
          phase_code: row.phase_code,
          akun_code:  row.akun_code,
          group_code: row.group_code,
          uraian:     row.uraian,
          vol:        Number(row.vol),
          frek:       Number(row.frek),
          tarif:      Number(row.tarif),
        });
      }
      result.push(...entityMap.values());
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rekap' });
  }
});

// ── GET /api/rab/rekap-gabung?ta= — hierarki kode 1043→FAF→U25→fase→akun ──
router.get('/rekap-gabung', async (req, res) => {
  const year = ta(req);
  try {
    const [template] = await pool.query(
      'SELECT * FROM rab_template ORDER BY sort_order'
    );
    const [vals] = await pool.query(`
      SELECT
        v.template_id,
        COUNT(DISTINCT CONCAT(v.entity_type, '_', v.entity_id)) AS entity_count,
        SUM(
          COALESCE(v.vol,  0) *
          COALESCE(v.frek, 0) *
          COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif, 0)
        ) AS total,
        SUM(COALESCE(v.vol, 0)) AS total_vol
      FROM rab_entity_values v
      JOIN rab_template t ON t.id = v.template_id
      LEFT JOIN rab_tarif_ta tt ON tt.template_id = v.template_id AND tt.ta = ?
      WHERE v.ta = ?
      GROUP BY v.template_id
    `, [year, year]);

    const [[counts]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM entities_lkpd    WHERE is_active = 1) +
        (SELECT COUNT(*) FROM entities_kinerja WHERE is_active = 1) +
        (SELECT COUNT(*) FROM entities_pdtt    WHERE is_active = 1) AS total_entities
    `);

    const valMap = {};
    for (const v of vals) {
      valMap[v.template_id] = {
        entity_count: Number(v.entity_count),
        total:        Number(v.total),
        total_vol:    Number(v.total_vol),
      };
    }

    res.json({
      rows:           template.map((r) => ({ ...r, val: valMap[r.id] || null })),
      total_entities: Number(counts.total_entities),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rekap gabung' });
  }
});

// ── GET /api/rab/rekap-kategori?ta= — per entitas × fase × akun ───
router.get('/rekap-kategori', async (req, res) => {
  const year = ta(req);
  try {
    const result = [];
    for (const type of ['lkpd', 'kinerja', 'pdtt']) {
      const etbl = ENTITY_TABLE[type];
      const [entities] = await pool.query(
        `SELECT id, name, category FROM ${etbl} WHERE is_active = 1 ORDER BY id`
      );
      const [totals] = await pool.query(`
        SELECT v.entity_id, t.phase_code, t.akun_code,
          SUM(
            COALESCE(v.vol,  0) *
            COALESCE(v.frek, 0) *
            COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif, 0)
          ) AS total
        FROM rab_entity_values v
        JOIN rab_template t ON t.id = v.template_id
        LEFT JOIN rab_tarif_ta tt ON tt.template_id = v.template_id AND tt.ta = ?
        WHERE v.entity_type = ? AND v.ta = ?
          AND t.row_type IN ('item', 'group_item')
          AND t.akun_code IS NOT NULL
        GROUP BY v.entity_id, t.phase_code, t.akun_code
      `, [year, type, year]);

      const totMap = {};
      for (const row of totals) {
        if (!totMap[row.entity_id]) totMap[row.entity_id] = {};
        if (!totMap[row.entity_id][row.phase_code]) totMap[row.entity_id][row.phase_code] = {};
        totMap[row.entity_id][row.phase_code][row.akun_code] = Number(row.total);
      }
      for (const ent of entities) {
        result.push({
          entity_type:  type,
          entity_id:    ent.id,
          entity_name:  ent.name,
          category:     ent.category,
          data:         totMap[ent.id] ?? {},
        });
      }
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rekap kategori' });
  }
});

// ── Helpers untuk rekap-totals (port dari RABRekap.jsx buildPhaseData) ─
const _ROLES = ['PJ', 'WPJ', 'PT', 'KT', 'KST', 'AT'];
function _extractRole(uraian) {
  if (!uraian) return null;
  if (uraian === 'Penanggung Jawab') return 'PJ';
  if (uraian.startsWith('Wakil Penanggung Jawab')) return 'WPJ';
  if (uraian.startsWith('Pengendali Teknis')) return 'PT';
  if (uraian === 'Ketua Tim') return 'KT';
  if (uraian === 'Ketua Subtim') return 'KST';
  if (uraian === 'Anggota Tim') return 'AT';
  return null;
}
function _newRole() {
  return { man: 0, days_d: 0, days_l: 0, mandays: 0, uang_harian: 0, penginapan_30: 0, stay: 0, transp: 0, cek_fisik: 0, ukp: 0, atk: 0, laundry: 0, uji_lab: 0 };
}
function _buildPhaseData(items, phaseCode) {
  const pi = items.filter((i) => i.phase_code === phaseCode);
  const data = Object.fromEntries(_ROLES.map((r) => [r, _newRole()]));
  const tlD  = Object.fromEntries(_ROLES.map((r) => [r, { vol: 0, frek: 0 }]));
  const tlL  = Object.fromEntries(_ROLES.map((r) => [r, { vol: 0, frek: 0 }]));
  // vol/frek untuk mandays
  for (const item of pi) {
    const role = _extractRole(item.uraian);
    if (!role || item.akun_code !== '524111') continue;
    const vol = Number(item.vol), frek = Number(item.frek);
    if (item.group_code === 'A') { tlD[role].vol += vol; if (frek > tlD[role].frek) tlD[role].frek = frek; }
    if (item.group_code === 'C') { tlL[role].vol += vol; if (frek > tlL[role].frek) tlL[role].frek = frek; }
  }
  for (const role of _ROLES) {
    const man = Math.max(tlL[role].vol, tlD[role].vol);
    data[role].man     = man;
    data[role].days_d  = tlD[role].frek;
    data[role].days_l  = tlL[role].frek;
    data[role].mandays = man * (tlD[role].frek + tlL[role].frek);
  }
  // biaya
  for (const item of pi) {
    const role = _extractRole(item.uraian);
    const j = Number(item.vol) * Number(item.frek) * Number(item.tarif);
    if (item.akun_code === '521219') {
      if (item.group_code === 'A' && role && data[role]) data[role].ukp     += j;
      if (item.group_code === 'B' && role && data[role]) data[role].laundry += j;
      if (item.group_code === 'C' && item.uraian === 'ATK' && data['KT']) data['KT'].atk += j;
    }
    if (item.akun_code === '522191' && item.uraian === 'Biaya Uji Laboratorium' && data['KT']) {
      data['KT'].uji_lab += j;
    }
    if (item.akun_code === '524111') {
      if (['A','B','C'].includes(item.group_code) && role && data[role]) data[role].uang_harian += j;
      if (item.group_code === 'D' && role && item.uraian !== 'Taksi' && data[role]) data[role].transp += j;
      if (item.group_code === 'E' && data['KT']) data['KT'].cek_fisik += j;
      if (item.group_code === 'F' && role && data[role]) data[role].stay += j;
    }
  }
  return data;
}
function _phaseTotal(pd, field) {
  return _ROLES.reduce((s, r) => s + (pd[r]?.[field] || 0), 0);
}

// ── GET /api/rab/rekap-totals?ta= — agregasi footer Rekapitulasi ────
router.get('/rekap-totals', async (req, res) => {
  const year = ta(req);
  try {
    const allItems = [];
    for (const type of ['lkpd', 'kinerja', 'pdtt']) {
      const etbl = ENTITY_TABLE[type];
      const [rows] = await pool.query(`
        SELECT e.id AS entity_id,
          t.phase_code, t.akun_code, t.group_code, t.uraian,
          COALESCE(v.vol,  0) AS vol,
          COALESCE(v.frek, 0) AS frek,
          COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif, 0) AS tarif
        FROM ${etbl} e
        CROSS JOIN rab_template t
        LEFT JOIN rab_entity_values v
          ON v.entity_type = ? AND v.entity_id = e.id AND v.ta = ? AND v.template_id = t.id
        LEFT JOIN rab_tarif_ta tt ON tt.template_id = t.id AND tt.ta = ?
        WHERE e.is_active = 1
          AND t.row_type IN ('item','group_item') AND t.phase_code IN ('052','053')
        ORDER BY e.id, t.sort_order
      `, [type, year, year]);

      // grup per entitas
      const entityMap = new Map();
      for (const row of rows) {
        if (!entityMap.has(row.entity_id)) entityMap.set(row.entity_id, []);
        entityMap.get(row.entity_id).push(row);
      }
      allItems.push(...entityMap.values());
    }

    const FIELDS = ['man','mandays','penginapan_30','stay','uang_harian','transp','cek_fisik','ukp','atk','laundry','uji_lab'];
    const mkZero = () => Object.fromEntries(FIELDS.map((f) => [f, 0]));
    const totals = { p052: mkZero(), p053: mkZero() };

    for (const items of allItems) {
      for (const [phase, key] of [['052','p052'], ['053','p053']]) {
        const pd = _buildPhaseData(items, phase);
        for (const f of FIELDS) totals[key][f] += _phaseTotal(pd, f);
      }
    }

    res.json(totals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rekap totals' });
  }
});

// ── GET /api/rab/dashboard-stats?ta= — total per fase ───────────────
router.get('/dashboard-stats', async (req, res) => {
  const year = ta(req);
  try {
    const [phaseTotals] = await pool.query(`
      SELECT t.phase_code,
        SUM(COALESCE(v.vol,0)*COALESCE(v.frek,0)*COALESCE(v.tarif,tt.tarif,t.default_tarif,0)) AS total
      FROM rab_entity_values v
      JOIN rab_template t ON t.id = v.template_id
      LEFT JOIN rab_tarif_ta tt ON tt.template_id = v.template_id AND tt.ta = ?
      WHERE v.ta = ? AND t.row_type IN ('item','group_item') AND t.phase_code IS NOT NULL
      GROUP BY t.phase_code
    `, [year, year]);

    res.json({
      phaseTotals: Object.fromEntries(phaseTotals.map((r) => [r.phase_code, Number(r.total)])),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// ── GET /api/rab/template ─────────────────────────────────────────
router.get('/template', requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM rab_template ORDER BY sort_order');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch template' });
  }
});

// ── POST /api/rab/template/akun — tambah atau update header akun (+ opsional grup) ───
router.post('/template/akun', requireAdmin, async (req, res) => {
  const { phase_code, akun_code, akun_label, group_code, group_label, komp_code, output_code } = req.body;
  if (!phase_code || !akun_code || !akun_label) {
    return res.status(400).json({ error: 'phase_code, akun_code, akun_label wajib diisi' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Upsert baris akun
    const [[existing]] = await conn.query(
      'SELECT id FROM rab_template WHERE row_type = "akun" AND phase_code = ? AND akun_code = ?',
      [phase_code, akun_code]
    );
    let akunRow;
    if (existing) {
      await conn.query('UPDATE rab_template SET akun_label = ? WHERE id = ?', [akun_label, existing.id]);
      [[akunRow]] = await conn.query('SELECT * FROM rab_template WHERE id = ?', [existing.id]);
    } else {
      const [[{ maxSort }]] = await conn.query(
        'SELECT COALESCE(MAX(sort_order), 0) AS maxSort FROM rab_template WHERE phase_code = ?',
        [phase_code]
      );
      const [result] = await conn.query(
        `INSERT INTO rab_template (sort_order, row_type, phase_code, komp_code, output_code, akun_code, akun_label, is_custom)
         VALUES (?, 'akun', ?, ?, ?, ?, ?, 1)`,
        [Number(maxSort) + 10, phase_code, komp_code || phase_code, output_code || 'U25', akun_code, akun_label]
      );
      [[akunRow]] = await conn.query('SELECT * FROM rab_template WHERE id = ?', [result.insertId]);
    }

    // Insert baris grup jika group_code dan group_label diisi
    if (group_code && group_label) {
      const [[existingGroup]] = await conn.query(
        'SELECT id FROM rab_template WHERE row_type = "group" AND phase_code = ? AND akun_code = ? AND group_code = ?',
        [phase_code, akun_code, group_code]
      );
      if (!existingGroup) {
        const [[{ maxGroupSort }]] = await conn.query(
          'SELECT COALESCE(MAX(sort_order), 0) AS maxGroupSort FROM rab_template WHERE phase_code = ? AND akun_code = ?',
          [phase_code, akun_code]
        );
        await conn.query(
          `INSERT INTO rab_template (sort_order, row_type, phase_code, komp_code, output_code, akun_code, group_code, group_label, is_custom)
           VALUES (?, 'group', ?, ?, ?, ?, ?, ?, 1)`,
          [Number(maxGroupSort) + 5, phase_code, komp_code || phase_code, output_code || 'U25', akun_code, group_code, group_label]
        );
      } else {
        await conn.query('UPDATE rab_template SET group_label = ? WHERE id = ?', [group_label, existingGroup.id]);
      }
    }

    await conn.commit();
    res.json({ ...akunRow, updated: !!existing });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to save akun row' });
  } finally {
    conn.release();
  }
});

// ── POST /api/rab/template — tambah item baru ─────────────────────
router.post('/template', requireAdmin, async (req, res) => {
  const { phase_code, komp_code, output_code, akun_code, group_code, uraian, sat, default_tarif } = req.body;
  if (!phase_code || !akun_code || !uraian || !sat) {
    return res.status(400).json({ error: 'phase_code, akun_code, uraian, sat wajib diisi' });
  }
  try {
    const [[{ maxSort }]] = await pool.query(
      `SELECT COALESCE(MAX(sort_order), 0) AS maxSort FROM rab_template
       WHERE phase_code = ? AND akun_code = ? AND (group_code = ? OR (group_code IS NULL AND ? IS NULL))`,
      [phase_code, akun_code, group_code ?? null, group_code ?? null]
    );
    const sort_order = Number(maxSort) + 5;
    const [result] = await pool.query(
      `INSERT INTO rab_template
         (sort_order, row_type, phase_code, komp_code, output_code, akun_code, group_code, uraian, sat, default_tarif, is_custom)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [sort_order, 'item', phase_code, komp_code || phase_code, output_code || 'U25',
       akun_code, group_code || null, uraian, sat, Number(default_tarif) || 0]
    );
    const [[newRow]] = await pool.query('SELECT * FROM rab_template WHERE id = ?', [result.insertId]);
    res.json(newRow);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to insert template row' });
  }
});

// ── POST /api/rab/template/:id/add-pct-row?pct=30&ta= ─────────────
// Buat baris turunan (misal: Penginapan 30% Pagu) dari baris induk
router.post('/template/:id/add-pct-row', requireAdmin, async (req, res) => {
  const parentId = Number(req.params.id);
  const pct      = Number(req.query.pct) || 30;
  const year     = ta(req);
  try {
    const [[parent]] = await pool.query('SELECT * FROM rab_template WHERE id = ?', [parentId]);
    if (!parent) return res.status(404).json({ error: 'Baris tidak ditemukan' });

    // Cek apakah turunan sudah ada
    const [[existing]] = await pool.query(
      'SELECT * FROM rab_template WHERE derived_from_id = ? AND derived_pct = ?',
      [parentId, pct]
    );
    if (existing) {
      return res.json({ created: false, row: existing });
    }

    // Tarif turunan = pct% dari tarif induk untuk TA ini
    const [[tarifRow]] = await pool.query(
      'SELECT tarif FROM rab_tarif_ta WHERE template_id = ? AND ta = ?',
      [parentId, year]
    );
    const parentTarif  = tarifRow ? Number(tarifRow.tarif) : Number(parent.default_tarif) || 0;
    const derivedTarif = Math.round(parentTarif * pct / 100);

    // Insert baris turunan (sort_order tepat setelah induk)
    const [result] = await pool.query(
      `INSERT INTO rab_template
         (sort_order, row_type, phase_code, komp_code, output_code, akun_code, group_code,
          uraian, sat, default_tarif, derived_from_id, derived_pct)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parent.sort_order + 1,
        parent.row_type,
        parent.phase_code,
        parent.komp_code,
        parent.output_code,
        parent.akun_code,
        parent.group_code,
        `${parent.uraian} (${pct}% Pagu)`,
        parent.sat,
        derivedTarif,
        parentId,
        pct,
      ]
    );

    // Set tarif di rab_tarif_ta untuk TA ini
    await pool.query(
      `INSERT INTO rab_tarif_ta (template_id, ta, tarif)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE tarif = VALUES(tarif)`,
      [result.insertId, year, derivedTarif]
    );

    const [[newRow]] = await pool.query('SELECT * FROM rab_template WHERE id = ?', [result.insertId]);
    res.json({ created: true, row: newRow });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal membuat baris turunan' });
  }
});

// ── DELETE /api/rab/template/:id — hapus baris turunan atau custom item ──
router.delete('/template/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    const [[row]] = await conn.query(
      'SELECT id, derived_from_id, is_custom, row_type, akun_code FROM rab_template WHERE id = ?', [id]
    );
    if (!row) return res.status(404).json({ error: 'Baris tidak ditemukan' });
    const canDelete = row.derived_from_id ||
      (row.is_custom && ['item', 'group_item', 'akun', 'group'].includes(row.row_type));
    if (!canDelete) return res.status(400).json({ error: 'Baris tidak dapat dihapus' });

    await conn.beginTransaction();

    if (row.row_type === 'akun') {
      // Hapus semua item, group_item, dan group di bawah akun ini, beserta entity values-nya
      const [children] = await conn.query(
        `SELECT id FROM rab_template WHERE akun_code = ? AND row_type IN ('item','group_item','group')`,
        [row.akun_code]
      );
      for (const c of children) {
        await conn.query('DELETE FROM rab_entity_values WHERE template_id = ?', [c.id]);
        await conn.query('DELETE FROM rab_tarif_ta WHERE template_id = ?', [c.id]);
      }
      if (children.length) {
        await conn.query(
          `DELETE FROM rab_template WHERE akun_code = ? AND row_type IN ('item','group_item','group')`,
          [row.akun_code]
        );
      }
    }

    // Hapus baris itu sendiri
    await conn.query('DELETE FROM rab_entity_values WHERE template_id = ?', [id]);
    await conn.query('DELETE FROM rab_tarif_ta WHERE template_id = ?', [id]);
    await conn.query('DELETE FROM rab_template WHERE id = ?', [id]);

    // Auto-cascade: jika ini item terakhir di bawah akun custom, hapus juga akun header + group
    if (row.akun_code && ['item', 'group_item'].includes(row.row_type)) {
      const [[{ cnt }]] = await conn.query(
        `SELECT COUNT(*) AS cnt FROM rab_template WHERE akun_code = ? AND row_type IN ('item','group_item')`,
        [row.akun_code]
      );
      if (cnt === 0) {
        const [akunRows] = await conn.query(
          `SELECT id FROM rab_template WHERE akun_code = ? AND row_type IN ('akun','group') AND is_custom = 1`,
          [row.akun_code]
        );
        for (const ar of akunRows) {
          await conn.query('DELETE FROM rab_entity_values WHERE template_id = ?', [ar.id]);
          await conn.query('DELETE FROM rab_tarif_ta WHERE template_id = ?', [ar.id]);
        }
        if (akunRows.length) {
          await conn.query(
            `DELETE FROM rab_template WHERE akun_code = ? AND row_type IN ('akun','group') AND is_custom = 1`,
            [row.akun_code]
          );
        }
      }
    }

    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus baris' });
  } finally {
    conn.release();
  }
});

// ── PATCH /api/rab/template/:id — update satu atau beberapa field ──
router.patch('/template/:id', requireAdmin, async (req, res) => {
  const ALLOWED = ['default_tarif', 'uraian', 'sat', 'akun_label', 'group_code', 'group_label'];
  const updates = {};
  for (const f of ALLOWED) {
    if (req.body[f] !== undefined) {
      updates[f] = f === 'default_tarif' ? Number(req.body[f]) || 0 : req.body[f];
    }
  }
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'Tidak ada field yang valid' });
  try {
    const setClauses = Object.keys(updates).map((f) => `\`${f}\` = ?`).join(', ');
    await pool.query(`UPDATE rab_template SET ${setClauses} WHERE id = ?`,
      [...Object.values(updates), req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update template row' });
  }
});

// ── GET /api/rab/tarif/years — daftar TA yang tersedia ────────────
router.get('/tarif/years', requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT DISTINCT ta FROM rab_tarif_ta ORDER BY ta DESC'
    );
    res.json(rows.map((r) => Number(r.ta)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch years' });
  }
});

// ── GET /api/rab/tarif/:ta — tarif untuk satu tahun ───────────────
router.get('/tarif/:ta', requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT template_id, tarif, pct FROM rab_tarif_ta WHERE ta = ?', [req.params.ta]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch tarif' });
  }
});

// ── POST /api/rab/tarif/:ta — batch upsert tarif satu tahun ───────
// Body: [{ template_id, tarif, pct }, ...]
router.post('/tarif/:ta', requireAdmin, async (req, res) => {
  const year = Number(req.params.ta);
  const values = req.body;
  if (!Array.isArray(values)) return res.status(400).json({ error: 'Body harus array' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const v of values) {
      const pct = v.pct != null && v.pct !== '' ? Number(v.pct) : null;
      await conn.query(
        `INSERT INTO rab_tarif_ta (template_id, ta, tarif, pct) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE tarif = VALUES(tarif), pct = VALUES(pct)`,
        [v.template_id, year, Number(v.tarif) || 0, pct]
      );
    }
    await conn.commit();
    res.json({ success: true, saved: values.length });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to save tarif' });
  } finally {
    conn.release();
  }
});

// ── POST /api/rab/tarif/:ta/copy-from/:fromTa — salin tarif dari TA lain
router.post('/tarif/:ta/copy-from/:fromTa', requireAdmin, async (req, res) => {
  const toYear   = Number(req.params.ta);
  const fromYear = Number(req.params.fromTa);
  try {
    await pool.query(`
      INSERT INTO rab_tarif_ta (template_id, ta, tarif, pct)
      SELECT template_id, ?, tarif, pct FROM rab_tarif_ta WHERE ta = ?
      ON DUPLICATE KEY UPDATE tarif = VALUES(tarif), pct = VALUES(pct)
    `, [toYear, fromYear]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to copy tarif' });
  }
});

// ── POST /api/rab/entity/:type/apply-all?ta= — terapkan nilai ke SEMUA entitas tipe yang sama
// Body: [{ template_id, vol, frek, tarif }, ...]
router.post('/entity/:type/apply-all', async (req, res) => {
  const { type } = req.params;
  if (!ENTITY_TABLE[type]) return res.status(400).json({ error: 'Invalid type' });
  const year = ta(req);
  const values = req.body;
  if (!Array.isArray(values)) return res.status(400).json({ error: 'Body harus array' });

  const etbl = ENTITY_TABLE[type];
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [entities] = await conn.query(`SELECT id FROM ${etbl} WHERE is_active = 1`);
    for (const entity of entities) {
      for (const v of values) {
        await conn.query(
          `INSERT INTO rab_entity_values (entity_type, entity_id, template_id, ta, vol, frek, tarif)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE vol=VALUES(vol), frek=VALUES(frek), tarif=VALUES(tarif)`,
          [type, entity.id, v.template_id, year, v.vol ?? null, v.frek ?? null, v.tarif ?? null]
        );
      }
    }
    await conn.commit();
    res.json({ success: true, updated: entities.length });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to apply to all entities' });
  } finally {
    conn.release();
  }
});

// ── GET /api/rab/entity/:type/:id?ta= — template + nilai entitas ──
router.get('/entity/:type/:id', async (req, res) => {
  const { type, id } = req.params;
  if (!ENTITY_TABLE[type]) return res.status(400).json({ error: 'Invalid type' });
  const year = ta(req);
  try {
    const [rows] = await pool.query(`
      SELECT
        t.*,
        v.vol,
        v.frek,
        v.tarif                               AS tarif_override,
        COALESCE(v.tarif, IF(tt.pct IS NOT NULL, tt.tarif * tt.pct / 100, tt.tarif), t.default_tarif) AS tarif,
        tt.tarif                              AS tarif_ta,
        tt.pct                                AS tarif_pct
      FROM rab_template t
      LEFT JOIN rab_entity_values v
        ON v.template_id = t.id AND v.entity_type = ? AND v.entity_id = ? AND v.ta = ?
      LEFT JOIN rab_tarif_ta tt
        ON tt.template_id = t.id AND tt.ta = ?
      ORDER BY t.sort_order
    `, [type, id, year, year]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch entity RAB' });
  }
});

// ── POST /api/rab/entity/:type/:id/values?ta= — batch upsert ──────
// Body: [{ template_id, vol, frek, tarif }, ...]
router.post('/entity/:type/:id/values', async (req, res) => {
  const { type, id } = req.params;
  if (!ENTITY_TABLE[type]) return res.status(400).json({ error: 'Invalid type' });
  const year = ta(req);
  const values = req.body;
  if (!Array.isArray(values)) return res.status(400).json({ error: 'Body harus array' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const v of values) {
      await conn.query(
        `INSERT INTO rab_entity_values (entity_type, entity_id, template_id, ta, vol, frek, tarif)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE vol=VALUES(vol), frek=VALUES(frek), tarif=VALUES(tarif)`,
        [type, id, v.template_id, year, v.vol ?? null, v.frek ?? null, v.tarif ?? null]
      );
    }
    await conn.commit();
    res.json({ success: true, saved: values.length });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to save values' });
  } finally {
    conn.release();
  }
});

module.exports = router;

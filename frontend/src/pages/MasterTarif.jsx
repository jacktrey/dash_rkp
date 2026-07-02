import { useEffect, useState, useCallback } from 'react';

const THIS_YEAR = new Date().getFullYear();

const rupiah = (v) =>
  v == null || v === '' || Number(v) === 0
    ? '-'
    : new Intl.NumberFormat('id-ID').format(Number(v));

export default function MasterTarif({ ta = THIS_YEAR, onBack }) {
  const [years, setYears]       = useState([]);
  const [template, setTemplate] = useState([]);
  const [tarifs, setTarifs]     = useState({});
  const [pcts, setPcts]         = useState({});
  const [dirty, setDirty]       = useState(false);
  const [saving, setSaving]     = useState(false);
  const [copying, setCopying]   = useState(false);
  const [msg, setMsg]           = useState(null);
  const [search, setSearch]     = useState('');
  const [filterPhase, setFilterPhase] = useState('all');

  // Modal tambah item
  const [showAdd, setShowAdd]   = useState(false);
  const BLANK_FORM = { phase_code: '', akun_code: '', group_code: '', uraian: '', sat: '', default_tarif: '' };
  const [form, setForm]         = useState(BLANK_FORM);
  const [addMsg, setAddMsg]     = useState(null);

  // Modal tambah akun
  const [showAddAkun, setShowAddAkun] = useState(false);
  const BLANK_AKUN = { phase_code: '', akun_code: '', akun_label: '', group_code: '', group_label: '' };
  const [formAkun, setFormAkun]       = useState(BLANK_AKUN);
  const [addAkunMsg, setAddAkunMsg]   = useState(null);
  const [inlineEdits, setInlineEdits]         = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editingRowId, setEditingRowId]       = useState(null);

  useEffect(() => {
    fetch('/api/rab/tarif/years')
      .then((r) => r.json())
      .then((yrs) => {
        const merged = [...new Set([THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1, ...yrs])].sort((a, b) => b - a);
        setYears(merged);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetch('/api/rab/template')
      .then((r) => r.json())
      .then(setTemplate)
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetch(`/api/rab/tarif/${ta}`)
      .then((r) => r.json())
      .then((rows) => {
        const tmap = {}, pmap = {};
        rows.forEach((r) => {
          tmap[r.template_id] = String(r.tarif ?? '');
          pmap[r.template_id] = r.pct != null ? String(r.pct) : '';
        });
        setTarifs(tmap);
        setPcts(pmap);
        setDirty(false);
        setMsg(null);
      })
      .catch(console.error);
  }, [ta]);

  const change = useCallback((id, val) => {
    setTarifs((prev) => ({ ...prev, [id]: val }));
    setDirty(true);
    setMsg(null);
  }, []);

  const changePct = useCallback((id, val) => {
    setPcts((prev) => ({ ...prev, [id]: val }));
    setDirty(true);
    setMsg(null);
  }, []);

  async function saveInline(id, field, val) {
    await fetch(`/api/rab/template/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: val }),
    });
    const fresh = await fetch('/api/rab/template').then((r) => r.json());
    setTemplate(fresh);
    setInlineEdits((prev) => { const n = { ...prev }; delete n[id]; return n; });
  }

  function inlineVal(id, field, fallback) {
    return inlineEdits[id]?.[field] ?? fallback ?? '';
  }

  function setInline(id, field, val) {
    setInlineEdits((prev) => ({ ...prev, [id]: { ...prev[id], [field]: val } }));
  }

  async function deleteCustomRow(id) {
    setConfirmDeleteId(null);
    const res = await fetch(`/api/rab/template/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) { setMsg({ ok: false, text: json.error || 'Gagal menghapus.' }); return; }
    const fresh = await fetch('/api/rab/template').then((r) => r.json());
    setTemplate(fresh);
  }

  // Items saja (dengan akun_label dan group_label dari baris di atasnya)
  let _curAkunLabel  = null;
  let _curAkunRow    = null;
  let _curGroupLabel = null;
  let _curGroupRow   = null;
  const items = [];
  const akunCodesWithItems = new Set();
  template.forEach((r) => {
    if (r.row_type === 'phase') { _curAkunLabel = null; _curAkunRow = null; _curGroupLabel = null; _curGroupRow = null; }
    if (r.row_type === 'akun')  { _curAkunLabel = r.akun_label || null; _curAkunRow = r; _curGroupLabel = null; _curGroupRow = null; }
    if (r.row_type === 'group') { _curGroupLabel = r.group_label ? `${r.group_code}  ${r.group_label}` : null; _curGroupRow = r; }
    if (r.row_type === 'item' || r.row_type === 'group_item') {
      const _isCustom = !!r.is_custom || !!_curAkunRow?.is_custom;
      if (_curAkunRow) akunCodesWithItems.add(_curAkunRow.akun_code);
      items.push({ ...r, _akunLabel: _curAkunLabel, _akunRow: _curAkunRow, _groupLabel: _curGroupLabel, _groupRow: _curGroupRow, _isCustom });
    }
  });
  // Akun custom yang tidak punya item — tampilkan sebagai baris khusus agar bisa dihapus
  template.forEach((r) => {
    if (r.row_type === 'akun' && r.is_custom && !akunCodesWithItems.has(r.akun_code)) {
      items.push({ ...r, _akunLabel: r.akun_label, _akunRow: r, _groupLabel: null, _groupRow: null, _isCustom: true, _isEmptyAkun: true });
    }
  });
  const phases = [...new Set(items.map((r) => r.phase_code).filter(Boolean))];

  const filtered = items.filter((r) => {
    if (filterPhase !== 'all' && r.phase_code !== filterPhase) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        (r.uraian || '').toLowerCase().includes(q) ||
        (r.akun_code || '').includes(q) ||
        (r._akunLabel || '').toLowerCase().includes(q) ||
        (r._groupLabel || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const [origTarifs, setOrigTarifs] = useState({});
  const [origPcts, setOrigPcts]     = useState({});
  useEffect(() => { setOrigTarifs({ ...tarifs }); setOrigPcts({ ...pcts }); }, [ta]);

  const changedCount = items.filter(
    (r) => String(tarifs[r.id] ?? '') !== String(origTarifs[r.id] ?? '') ||
           String(pcts[r.id] ?? '')   !== String(origPcts[r.id] ?? '')
  ).length;

  // Opsi dropdown form tambah item
  const phaseOptions = [...new Map(
    template.filter((r) => r.row_type === 'phase').map((r) => [r.phase_code, r.phase_label])
  )];
  const akunOptions = [...new Map(
    template
      .filter((r) => r.row_type === 'akun' && r.phase_code === form.phase_code)
      .map((r) => [r.akun_code, `${r.akun_code} — ${r.akun_label}`])
  )];
  const groupOptions = [...new Map(
    template
      .filter((r) => r.row_type === 'group' && r.phase_code === form.phase_code && r.akun_code === form.akun_code)
      .map((r) => [r.group_code, `${r.group_code}  ${r.group_label}`])
  )];

  // Opsi fase untuk form tambah akun
  const phaseOptionsAll = [...new Map(
    template.filter((r) => r.row_type === 'phase').map((r) => [r.phase_code, r.phase_label])
  )];

  function setF(field, val) {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      if (field === 'phase_code') { next.akun_code = ''; next.group_code = ''; }
      if (field === 'akun_code')  { next.group_code = ''; }
      return next;
    });
    setAddMsg(null);
  }

  function setFA(field, val) {
    setFormAkun((prev) => ({ ...prev, [field]: val }));
    setAddAkunMsg(null);
  }

  async function addItem() {
    if (!form.phase_code || !form.akun_code || !form.uraian.trim() || !form.sat.trim()) {
      setAddMsg({ ok: false, text: 'Fase, Akun, Uraian, dan Satuan wajib diisi.' });
      return;
    }
    try {
      const res = await fetch('/api/rab/template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase_code:    form.phase_code,
          akun_code:     form.akun_code,
          group_code:    form.group_code || null,
          uraian:        form.uraian.trim(),
          sat:           form.sat.trim(),
          default_tarif: Number(form.default_tarif) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) { setAddMsg({ ok: false, text: json.error || 'Gagal menyimpan.' }); return; }
      const fresh = await fetch('/api/rab/template').then((r) => r.json());
      setTemplate(fresh);
      setForm(BLANK_FORM);
      setShowAdd(false);
      setMsg({ ok: true, text: `Item "${json.uraian}" berhasil ditambahkan.` });
    } catch (e) {
      setAddMsg({ ok: false, text: String(e) });
    }
  }

  async function addAkun() {
    if (!formAkun.phase_code || !formAkun.akun_code.trim() || !formAkun.akun_label.trim()) {
      setAddAkunMsg({ ok: false, text: 'Fase, Kode Akun, dan Uraian Akun Kegiatan wajib diisi.' });
      return;
    }
    if (formAkun.group_code.trim() && !formAkun.group_label.trim()) {
      setAddAkunMsg({ ok: false, text: 'Nama Kategori wajib diisi jika Kode Kategori diisi.' });
      return;
    }
    try {
      const res = await fetch('/api/rab/template/akun', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase_code:  formAkun.phase_code,
          akun_code:   formAkun.akun_code.trim(),
          akun_label:  formAkun.akun_label.trim(),
          group_code:  formAkun.group_code.trim() || null,
          group_label: formAkun.group_label.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) { setAddAkunMsg({ ok: false, text: json.error || 'Gagal menyimpan.' }); return; }
      const fresh = await fetch('/api/rab/template').then((r) => r.json());
      setTemplate(fresh);
      setFormAkun(BLANK_AKUN);
      setShowAddAkun(false);
      setMsg({ ok: true, text: json.updated
        ? `Akun "${json.akun_code}" diperbarui.`
        : `Akun "${json.akun_code} — ${json.akun_label}" berhasil ditambahkan.` });
    } catch (e) {
      setAddAkunMsg({ ok: false, text: String(e) });
    }
  }

  async function save() {
    setSaving(true); setMsg(null);
    const payload = items.map((r) => ({
      template_id: r.id,
      tarif: Number(tarifs[r.id]) || 0,
      pct:   pcts[r.id] !== '' && pcts[r.id] != null ? Number(pcts[r.id]) : null,
    }));
    try {
      const res = await fetch(`/api/rab/tarif/${ta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        setOrigTarifs({ ...tarifs });
        setOrigPcts({ ...pcts });
        setDirty(false);
        setMsg({ ok: true, text: `Tarif TA ${ta} berhasil disimpan.` });
        setYears((prev) => [...new Set([...prev, ta])].sort((a, b) => b - a));
      } else {
        setMsg({ ok: false, text: json.error || 'Gagal simpan.' });
      }
    } catch (e) {
      setMsg({ ok: false, text: String(e) });
    } finally {
      setSaving(false);
    }
  }

  async function copyFromYear(fromYear) {
    if (!window.confirm(`Salin semua tarif dari TA ${fromYear} ke TA ${ta}? Tarif TA ${ta} yang ada akan ditimpa.`)) return;
    setCopying(true); setMsg(null);
    try {
      const res = await fetch(`/api/rab/tarif/${ta}/copy-from/${fromYear}`, { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        const fresh = await fetch(`/api/rab/tarif/${ta}`).then((r) => r.json());
        const tmap = {}, pmap = {};
        fresh.forEach((r) => {
          tmap[r.template_id] = String(r.tarif ?? '');
          pmap[r.template_id] = r.pct != null ? String(r.pct) : '';
        });
        setTarifs(tmap); setOrigTarifs(tmap);
        setPcts(pmap);   setOrigPcts(pmap);
        setDirty(false);
        setMsg({ ok: true, text: `Tarif disalin dari TA ${fromYear}.` });
      } else {
        setMsg({ ok: false, text: json.error || 'Gagal menyalin.' });
      }
    } catch (e) {
      setMsg({ ok: false, text: String(e) });
    } finally {
      setCopying(false);
    }
  }

  const otherYears = years.filter((y) => y !== ta);

  return (
    <div className="h-full flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between px-4 py-3 gap-3">
          {/* Kiri: back + judul */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onBack}
              className="shrink-0 flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 border border-slate-300 hover:border-slate-400 rounded px-2.5 py-1 transition-colors"
            >
              ← Kembali
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800">Master Tarif RAB</p>
              <p className="text-xs text-slate-400">Tarif default per tahun anggaran — menjadi acuan entitas yang belum diisi manual</p>
            </div>
          </div>


          {/* Kanan: msg + changed + save */}
          <div className="shrink-0 flex items-center gap-2">
            {msg && (
              <span className={`text-xs font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>{msg.text}</span>
            )}
            {changedCount > 0 && !saving && (
              <span className="text-xs text-amber-600 font-medium">{changedCount} diubah</span>
            )}
            <button
              onClick={save}
              disabled={!dirty || saving}
              className="px-4 py-1.5 rounded text-sm font-semibold bg-[hsl(215,28%,17%)] text-white disabled:opacity-40 hover:bg-slate-700 transition-colors"
            >
              {saving ? 'Menyimpan...' : `Simpan TA ${ta}`}
            </button>
          </div>
        </div>

        {/* Filter + action row */}
        <div className="flex items-center gap-2 px-4 pb-3">
          <select
            value={filterPhase}
            onChange={(e) => setFilterPhase(e.target.value)}
            className="text-xs border border-slate-300 rounded px-2 py-1.5 focus:outline-none focus:border-blue-400"
          >
            <option value="all">Semua Fase</option>
            {phases.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Cari uraian / akun / grup..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs border border-slate-300 rounded px-2.5 py-1.5 w-56 focus:outline-none focus:border-blue-400"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-xs text-slate-400 hover:text-slate-700">✕ Reset</button>
          )}
          <div className="flex-1" />
          {otherYears.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-500">Salin dari:</span>
              {otherYears.map((y) => (
                <button
                  key={y}
                  onClick={() => copyFromYear(y)}
                  disabled={copying}
                  className="text-xs border border-slate-300 rounded px-2 py-1 text-slate-600 hover:border-blue-400 hover:text-blue-700 transition-colors disabled:opacity-40"
                >
                  TA {y}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => { setFormAkun(BLANK_AKUN); setAddAkunMsg(null); setShowAddAkun(true); }}
            className="px-3 py-1.5 rounded text-sm font-semibold border border-slate-400 text-slate-600 hover:bg-slate-100 transition-colors"
          >
            + Tambah Akun
          </button>
          <button
            onClick={() => { setForm(BLANK_FORM); setAddMsg(null); setShowAdd(true); }}
            className="px-3 py-1.5 rounded text-sm font-semibold border border-[hsl(215,28%,17%)] text-[hsl(215,28%,17%)] hover:bg-[hsl(215,28%,17%)] hover:text-white transition-colors"
          >
            + Tambah Item
          </button>
        </div>
      </div>

      {/* Tabel */}
      <div className="flex-1 min-h-0 overflow-auto p-4">
        {filtered.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-10">Tidak ada data yang sesuai filter.</p>
        ) : (
          <table className="w-full border-collapse text-xs min-w-[640px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[hsl(215,28%,17%)] text-white">
                <th className="px-2 py-2 text-left font-semibold border border-slate-600 w-12">Fase</th>
                <th className="px-2 py-2 text-left font-semibold border border-slate-600 w-20">Akun</th>
                <th className="px-2 py-2 text-left font-semibold border border-slate-600 min-w-[200px]">Uraian Akun Kegiatan</th>
                <th className="px-2 py-2 text-left font-semibold border border-slate-600 min-w-[180px]">Kategori</th>
                <th className="px-2 py-2 text-left font-semibold border border-slate-600 min-w-[200px]">Uraian</th>
                <th className="px-2 py-2 text-center font-semibold border border-slate-600 w-12">Sat.</th>
                <th className="px-2 py-2 text-right font-semibold border border-slate-600 w-40">Tarif TA {ta} (Rp)</th>
                <th className="border border-slate-600 w-6" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => {
                const val     = tarifs[r.id] ?? '';
                const orig    = origTarifs[r.id] ?? '';
                const changed = String(val) !== String(orig);
                const isEditing = editingRowId === r.id;
                const inputCls  = 'w-full border border-blue-300 rounded px-1.5 py-0.5 bg-white focus:outline-none focus:border-blue-500 text-[11px]';

                function EditCell({ tdCls, id, field, original, extraInputCls = '' }) {
                  return isEditing ? (
                    <td className={`px-1.5 py-1 border border-slate-200 ${tdCls ?? ''}`}>
                      <input
                        autoFocus={field === 'uraian'}
                        className={inputCls + ' ' + extraInputCls}
                        value={inlineVal(id, field, original)}
                        onChange={(e) => setInline(id, field, e.target.value)}
                        onBlur={(e) => { if (e.target.value !== original) saveInline(id, field, e.target.value); }}
                      />
                    </td>
                  ) : (
                    <td className={`px-2 py-1.5 border border-slate-200 text-[11px] ${tdCls ?? ''}`}>
                      {inlineVal(id, field, original) || original || ''}
                    </td>
                  );
                }

                // Baris akun custom tanpa item — tampilkan khusus dengan tombol hapus
                if (r._isEmptyAkun) {
                  return (
                    <tr key={r.id} className="bg-blue-50 group">
                      <td className="px-2 py-1.5 border border-slate-200 text-slate-400 text-[11px]">{r.phase_code}</td>
                      <td className="px-2 py-1.5 border border-slate-200 text-[11px]">
                        <span className="font-mono text-[hsl(215,28%,25%)] font-semibold">{r.akun_code}</span>
                      </td>
                      <td className="px-2 py-1.5 border border-slate-200 text-[11px] italic text-blue-700" colSpan={5}>
                        {r.akun_label || r.akun_code}
                        <span className="ml-2 text-[10px] text-slate-400">(belum ada item)</span>
                      </td>
                      <td className="px-1.5 py-1 border border-slate-200 w-14 text-center">
                        {confirmDeleteId === r.id ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="text-[9px] text-slate-500">Hapus?</span>
                            <button onClick={() => deleteCustomRow(r.id)} className="text-[9px] px-1 py-0.5 rounded bg-red-500 text-white">Ya</button>
                            <button onClick={() => setConfirmDeleteId(null)} className="text-[9px] px-1 py-0.5 rounded border border-slate-300 text-slate-500">Batal</button>
                          </span>
                        ) : (
                          <button onClick={() => setConfirmDeleteId(r.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-red-400 transition-opacity" title="Hapus akun">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr
                    key={r.id}
                    className={`group transition-colors ${
                      r._isCustom
                        ? 'bg-blue-50'
                        : changed
                          ? 'bg-amber-50'
                          : i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'
                    } hover:bg-blue-100/20`}
                  >
                    <td className="px-2 py-1.5 border border-slate-200 text-slate-500 text-[11px]">{r.phase_code}</td>
                    <td className="px-2 py-1.5 border border-slate-200 text-[11px]">
                      <span className="font-mono text-[hsl(215,28%,25%)] font-semibold">{r.akun_code}</span>
                    </td>
                    {r._akunRow?.is_custom
                      ? <EditCell tdCls="text-slate-500" id={r._akunRow.id} field="akun_label" original={r._akunLabel} />
                      : <td className="px-2 py-1.5 border border-slate-200 text-[11px] text-slate-500">{r._akunLabel || '—'}</td>
                    }
                    {r._groupRow?.is_custom
                      ? isEditing ? (
                        <td className="px-1.5 py-1 border border-slate-200 overflow-hidden">
                          <div className="grid grid-cols-5 gap-1 w-full">
                            <input
                              className={inputCls + ' col-span-1 text-center min-w-0'}
                              placeholder="Kode"
                              value={inlineVal(r._groupRow.id, 'group_code', r._groupRow.group_code)}
                              onChange={(e) => setInline(r._groupRow.id, 'group_code', e.target.value)}
                              onBlur={(e) => { if (e.target.value !== r._groupRow.group_code) saveInline(r._groupRow.id, 'group_code', e.target.value); }}
                            />
                            <input
                              className={inputCls + ' col-span-4 italic min-w-0'}
                              placeholder="Nama kategori"
                              value={inlineVal(r._groupRow.id, 'group_label', r._groupRow.group_label)}
                              onChange={(e) => setInline(r._groupRow.id, 'group_label', e.target.value)}
                              onBlur={(e) => { if (e.target.value !== r._groupRow.group_label) saveInline(r._groupRow.id, 'group_label', e.target.value); }}
                            />
                          </div>
                        </td>
                      ) : (
                        <td className="px-2 py-1.5 border border-slate-200 text-[11px] text-slate-400 italic">{r._groupLabel || ''}</td>
                      )
                      : <td className="px-2 py-1.5 border border-slate-200 text-[11px] text-slate-400 italic">{r._groupLabel || ''}</td>
                    }
                    {r._isCustom
                      ? <EditCell id={r.id} field="uraian" original={r.uraian} />
                      : <td className="px-2 py-1.5 border border-slate-200 text-[11px]">{r.uraian}</td>
                    }
                    {r._isCustom
                      ? <EditCell tdCls="text-center text-slate-500" id={r.id} field="sat" original={r.sat} inputCls="text-center" />
                      : <td className="px-2 py-1.5 border border-slate-200 text-center text-[11px] text-slate-500">{r.sat}</td>
                    }
                    <td className="px-1.5 py-1 border border-slate-200">
                      <div className="flex items-center justify-end gap-1.5">
                        {changed && (
                          <span className="text-[10px] text-slate-400 line-through">{rupiah(orig)}</span>
                        )}
                        <input
                          type="number"
                          min="0"
                          value={val}
                          onChange={(e) => change(r.id, e.target.value)}
                          className={`w-28 text-right border rounded px-1.5 py-0.5 text-[11px] focus:outline-none focus:border-blue-400 ${
                            changed
                              ? 'border-amber-400 bg-amber-50 font-semibold'
                              : 'border-slate-300 bg-white'
                          }`}
                        />
                      </div>
                    </td>
                    <td className="border border-slate-200 px-1 py-1 w-14 text-center">
                      {r._isCustom && (
                        confirmDeleteId === r.id ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="text-[9px] text-slate-500">Hapus?</span>
                            <button onClick={() => deleteCustomRow(r.id)} className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-red-500 text-white leading-none hover:bg-red-600">Ya</button>
                            <button onClick={() => setConfirmDeleteId(null)} className="text-[9px] px-1.5 py-0.5 rounded border border-slate-300 text-slate-500 leading-none hover:border-slate-400">Batal</button>
                          </span>
                        ) : isEditing ? (
                          <span className="inline-flex items-center gap-2">
                            {/* check */}
                            <button onClick={() => setEditingRowId(null)} title="Selesai" className="text-blue-500 hover:text-blue-700">
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/></svg>
                            </button>
                            {/* trash */}
                            <button onClick={() => setConfirmDeleteId(r.id)} title="Hapus" className="text-red-400 hover:text-red-600">
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* pencil */}
                            <button onClick={() => { setEditingRowId(r.id); setConfirmDeleteId(null); }} title="Edit" className="text-blue-400 hover:text-blue-600">
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M12.854.146a.5.5 0 0 0-.707 0L10.5 1.793 14.207 5.5l1.647-1.646a.5.5 0 0 0 0-.708l-3-3zm.646 6.061L9.793 2.5 3.293 9H3.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.207l6.5-6.5zm-7.468 7.468A.5.5 0 0 1 6 13.5V13h-.5a.5.5 0 0 1-.5-.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.5-.5V10h-.5a.499.499 0 0 1-.175-.032l-.179.178a.5.5 0 0 0-.11.168l-2 5a.5.5 0 0 0 .65.65l5-2a.5.5 0 0 0 .168-.11l.178-.178z"/></svg>
                            </button>
                            {/* trash */}
                            <button onClick={() => setConfirmDeleteId(r.id)} title="Hapus" className="text-red-400 hover:text-red-600">
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
                            </button>
                          </span>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 text-[11px] font-semibold">
                <td colSpan={6} className="px-2 py-1.5 border border-slate-200 text-slate-600">
                  {filtered.length} item
                </td>
                <td className="px-2 py-1.5 border border-slate-200 text-right">
                  {changedCount > 0
                    ? <span className="text-amber-600">{changedCount} perubahan</span>
                    : <span className="text-slate-400">Belum ada perubahan</span>}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Modal Tambah Akun */}
      {showAddAkun && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowAddAkun(false); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-[hsl(215,28%,17%)] text-white rounded-t-xl">
              <p className="font-semibold text-[14px]">Tambah Akun</p>
              <button onClick={() => setShowAddAkun(false)} className="text-slate-400 hover:text-white text-xl leading-none">✕</button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Fase <span className="text-red-500">*</span></label>
                <select
                  value={formAkun.phase_code}
                  onChange={(e) => setFA('phase_code', e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                >
                  <option value="">— Pilih Fase —</option>
                  {phaseOptionsAll.map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Kode Akun <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formAkun.akun_code}
                  onChange={(e) => setFA('akun_code', e.target.value)}
                  placeholder="Contoh: 524111"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Uraian Akun Kegiatan <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formAkun.akun_label}
                  onChange={(e) => setFA('akun_label', e.target.value)}
                  placeholder="Nama lengkap akun kegiatan"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                />
              </div>
              {/* Kategori */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">
                  Kategori <span className="text-slate-400 font-normal normal-case">(opsional)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formAkun.group_code}
                    onChange={(e) => setFA('group_code', e.target.value)}
                    placeholder="Kode (A, B, …)"
                    className="w-28 shrink-0 border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                  />
                  <input
                    type="text"
                    value={formAkun.group_label}
                    onChange={(e) => setFA('group_label', e.target.value)}
                    placeholder="Nama kategori"
                    disabled={!formAkun.group_code.trim()}
                    className="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>
              </div>
              {addAkunMsg && (
                <p className={`text-[12px] font-medium ${addAkunMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{addAkunMsg.text}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100">
              <button
                onClick={() => setShowAddAkun(false)}
                className="px-4 py-1.5 text-sm border border-slate-300 rounded text-slate-600 hover:border-slate-500 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={addAkun}
                className="px-4 py-1.5 text-sm font-semibold bg-[hsl(215,28%,17%)] text-white rounded hover:bg-slate-700 transition-colors"
              >
                Simpan Akun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Item */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowAdd(false); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-[hsl(215,28%,17%)] text-white rounded-t-xl">
              <p className="font-semibold text-[14px]">Tambah Item Tarif</p>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white text-xl leading-none">✕</button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Fase <span className="text-red-500">*</span></label>
                <select
                  value={form.phase_code}
                  onChange={(e) => setF('phase_code', e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                >
                  <option value="">— Pilih Fase —</option>
                  {phaseOptions.map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Akun <span className="text-red-500">*</span></label>
                <select
                  value={form.akun_code}
                  onChange={(e) => setF('akun_code', e.target.value)}
                  disabled={!form.phase_code}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400 disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">— Pilih Akun —</option>
                  {akunOptions.map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Kategori <span className="text-slate-400 font-normal normal-case">(opsional)</span></label>
                <select
                  value={form.group_code}
                  onChange={(e) => setF('group_code', e.target.value)}
                  disabled={!form.akun_code}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400 disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">— Tanpa Kategori —</option>
                  {groupOptions.map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Uraian <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={form.uraian}
                  onChange={(e) => setF('uraian', e.target.value)}
                  placeholder="Nama uraian kegiatan"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="flex gap-3">
                <div className="w-28 shrink-0">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Satuan <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.sat}
                    onChange={(e) => setF('sat', e.target.value)}
                    placeholder="OH, OK, …"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 uppercase tracking-wide">Tarif Default (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.default_tarif}
                    onChange={(e) => setF('default_tarif', e.target.value)}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[12px] text-right focus:outline-none focus:border-blue-400"
                  />
                </div>
              </div>
              {addMsg && (
                <p className={`text-[12px] font-medium ${addMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{addMsg.text}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100">
              <button
                onClick={() => setShowAdd(false)}
                className="px-4 py-1.5 text-sm border border-slate-300 rounded text-slate-600 hover:border-slate-500 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={addItem}
                className="px-4 py-1.5 text-sm font-semibold bg-[hsl(215,28%,17%)] text-white rounded hover:bg-slate-700 transition-colors"
              >
                Simpan Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

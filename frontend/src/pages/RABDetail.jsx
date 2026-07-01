import { useEffect, useState, useCallback } from 'react';

const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1];

const rupiah = (v) =>
  v == null || v === '' || Number(v) === 0
    ? '-'
    : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v));

const num = (v) => (v == null || v === '' ? null : Number(v));

// ── Kolom header table ───────────────────────────────────────────
const thBase =
  'px-1.5 py-2 text-center text-[10px] font-semibold whitespace-nowrap border border-[hsl(215,28%,17%)] bg-[hsl(215,28%,17%)] text-white tracking-wide uppercase';
const tdBase =
  'px-1.5 py-1 text-[11px] border border-slate-200 whitespace-nowrap';
const inputCls =
  'w-16 text-center border border-slate-300 rounded px-1 py-0.5 text-[11px] focus:outline-none focus:border-blue-400 bg-white';

export default function RABDetail({ entityType, entityId, entityName, onBack }) {
  const [ta, setTa]         = useState(THIS_YEAR);
  const [rows, setRows]     = useState([]);
  const [values, setValues] = useState({}); // { template_id: { vol, frek, tarif } }
  const [dirty, setDirty]       = useState(false);
  const [saving, setSaving]     = useState(false);
  const [applyingAll, setApplyingAll] = useState(false);
  const [msg, setMsg]           = useState(null);
  const [mandays, setMandays]   = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // row id yang menunggu konfirmasi

  useEffect(() => {
    fetch(`/api/mandays/${entityType}/${entityId}`)
      .then((r) => r.json())
      .then(setMandays)
      .catch(console.error);
  }, [entityType, entityId]);

  useEffect(() => {
    fetch(`/api/rab/entity/${entityType}/${entityId}?ta=${ta}`)
      .then((r) => r.json())
      .then((data) => {
        setRows(data);
        const init = {};
        data.forEach((r) => {
          if (r.row_type === 'item' || r.row_type === 'group_item') {
            init[r.id] = {
              vol:   r.vol  ?? '',
              frek:  r.frek ?? '',
              tarif: r.tarif_override != null ? r.tarif_override : r.default_tarif,
            };
          }
        });
        setValues(init);
        setDirty(false);
        setMsg(null);
      })
      .catch(console.error);
  }, [entityType, entityId, ta]);

  const change = useCallback((id, field, val) => {
    setValues((prev) => ({ ...prev, [id]: { ...prev[id], [field]: val } }));
    setDirty(true);
  }, []);

  async function save() {
    setSaving(true); setMsg(null);
    const payload = Object.entries(values).map(([tid, v]) => ({
      template_id: Number(tid),
      vol:   num(v.vol),
      frek:  num(v.frek),
      tarif: num(v.tarif),
    }));
    try {
      const res = await fetch(`/api/rab/entity/${entityType}/${entityId}/values?ta=${ta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) { setMsg({ ok: true, text: 'Tersimpan.' }); setDirty(false); }
      else setMsg({ ok: false, text: json.error || 'Gagal simpan.' });
    } catch (e) {
      setMsg({ ok: false, text: String(e) });
    } finally {
      setSaving(false);
    }
  }

  async function addPctRow(templateRow, pct) {
    const res = await fetch(
      `/api/rab/template/${templateRow.id}/add-pct-row?pct=${pct}&ta=${ta}`,
      { method: 'POST' }
    );
    const json = await res.json();
    if (!res.ok) { setMsg({ ok: false, text: json.error || 'Gagal.' }); return; }
    // Reload rows entitas ini
    const data = await fetch(`/api/rab/entity/${entityType}/${entityId}?ta=${ta}`).then((r) => r.json());
    setRows(data);
    const init = {};
    data.forEach((r) => {
      if (r.row_type === 'item' || r.row_type === 'group_item') {
        init[r.id] = {
          vol:   r.vol  ?? '',
          frek:  r.frek ?? '',
          tarif: r.tarif_override != null ? r.tarif_override : r.default_tarif,
        };
      }
    });
    setValues((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(init).filter(([k]) => !(k in prev))) }));
    setMsg({ ok: true, text: json.created ? `Baris "${json.row.uraian}" ditambahkan.` : `Baris "${json.row.uraian}" sudah ada.` });
  }

  async function deletePctRow(row) {
    setConfirmDelete(null);
    const res = await fetch(`/api/rab/template/${row.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) { setMsg({ ok: false, text: json.error || 'Gagal menghapus.' }); return; }
    const data = await fetch(`/api/rab/entity/${entityType}/${entityId}?ta=${ta}`).then((r) => r.json());
    setRows(data);
    const init = {};
    data.forEach((r) => {
      if (r.row_type === 'item' || r.row_type === 'group_item') {
        init[r.id] = {
          vol:   r.vol  ?? '',
          frek:  r.frek ?? '',
          tarif: r.tarif_override != null ? r.tarif_override : r.default_tarif,
        };
      }
    });
    setValues(init);
  }

  async function applyAll() {
    const label = entityType.toUpperCase();
    if (!window.confirm(
      `Terapkan nilai RAB ini ke SEMUA entitas ${label} (TA ${ta})?\n\nData RAB entitas lain akan ditimpa. Lanjutkan?`
    )) return;

    setApplyingAll(true); setMsg(null);
    const payload = Object.entries(values).map(([tid, v]) => ({
      template_id: Number(tid),
      vol:   num(v.vol),
      frek:  num(v.frek),
      tarif: num(v.tarif),
    }));
    try {
      const res = await fetch(`/api/rab/entity/${entityType}/apply-all?ta=${ta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        setMsg({ ok: true, text: `Diterapkan ke ${json.updated} entitas ${label}.` });
        setDirty(false);
      } else {
        setMsg({ ok: false, text: json.error || 'Gagal menerapkan.' });
      }
    } catch (e) {
      setMsg({ ok: false, text: String(e) });
    } finally {
      setApplyingAll(false);
    }
  }

  // ── Computed jumlah per item ─────────────────────────────────────
  function jumlah(row) {
    const v = values[row.id];
    if (!v) return 0;
    return (num(v.vol) ?? 0) * (num(v.frek) ?? 0) * (num(v.tarif) ?? row.default_tarif ?? 0);
  }

  // ── Aggregate totals ─────────────────────────────────────────────
  function totalForFilter(predFn) {
    return rows
      .filter((r) => (r.row_type === 'item' || r.row_type === 'group_item') && predFn(r))
      .reduce((s, r) => s + jumlah(r), 0);
  }

  function phaseTotal(phase_code) {
    return totalForFilter((r) => r.phase_code === phase_code);
  }
  function akunTotal(phase_code, akun_code) {
    return totalForFilter((r) => r.phase_code === phase_code && r.akun_code === akun_code);
  }
  function groupTotal(phase_code, akun_code, group_code) {
    return totalForFilter((r) => r.phase_code === phase_code && r.akun_code === akun_code && r.group_code === group_code);
  }

  const grandTotal = totalForFilter(() => true);

  // ── Mandays validation (Uang Kegiatan: akun 521219, group A) ────────
  const manMax  = mandays?.man_max  ?? null;
  const daysMax = mandays?.days_max ?? null;

  const MAN_ROLES = ['Ketua Tim', 'Ketua Subtim', 'Anggota Tim'];

  function ukItems(phaseCode) {
    return rows.filter((r) =>
      (r.row_type === 'item' || r.row_type === 'group_item') &&
      r.phase_code === phaseCode && r.akun_code === '521219' && r.group_code === 'A' &&
      MAN_ROLES.includes(r.uraian)
    );
  }
  const vol052 = ukItems('052').reduce((s, r) => s + (num(values[r.id]?.vol) ?? 0), 0);
  const vol053 = ukItems('053').reduce((s, r) => s + (num(values[r.id]?.vol) ?? 0), 0);

  function atFrek(phaseCode) {
    const row = rows.find((r) =>
      r.row_type === 'item' && r.phase_code === phaseCode &&
      r.akun_code === '521219' && r.group_code === 'A' && r.uraian === 'Anggota Tim'
    );
    return row ? (num(values[row.id]?.frek) ?? 0) : 0;
  }
  const frek052AT = atFrek('052');
  const frek053AT = atFrek('053');
  const totalFrekAT = frek052AT + frek053AT;

  // Vol reference dari Uang Kegiatan per phase: role → vol (null = belum diisi)
  function buildUkVolMap(phaseCode) {
    const map = {};
    rows.forEach((r) => {
      if (r.row_type === 'item' && r.phase_code === phaseCode &&
          r.akun_code === '521219' && r.group_code === 'A') {
        const v = values[r.id];
        map[r.uraian] = v ? num(v.vol) : null;
      }
    });
    return map;
  }
  const ukVol052 = buildUkVolMap('052');
  const ukVol053 = buildUkVolMap('053');

  // Frek reference dari Uang Kegiatan per phase: role → frek (null = belum diisi)
  function buildUkFrekMap(phaseCode) {
    const map = {};
    rows.forEach((r) => {
      if (r.row_type === 'item' && r.phase_code === phaseCode &&
          r.akun_code === '521219' && r.group_code === 'A') {
        const v = values[r.id];
        map[r.uraian] = v ? num(v.frek) : null;
      }
    });
    return map;
  }
  const ukFrek052 = buildUkFrekMap('052');
  const ukFrek053 = buildUkFrekMap('053');

  // Jumlah frek TL-D + TL-L DK + TL-L LK per role per phase
  function buildTlFrekSumMap(phaseCode) {
    const map = {};
    rows.forEach((r) => {
      if (r.row_type === 'item' && r.phase_code === phaseCode &&
          r.akun_code === '524111' && ['A', 'B', 'C'].includes(r.group_code)) {
        const frek = num(values[r.id]?.frek) ?? 0;
        map[r.uraian] = (map[r.uraian] ?? 0) + frek;
      }
    });
    return map;
  }
  const tlFrekSum052 = buildTlFrekSumMap('052');
  const tlFrekSum053 = buildTlFrekSumMap('053');

  function isAnggotaTimUK(r) {
    return r.akun_code === '521219' && r.group_code === 'A' && r.uraian === 'Anggota Tim' &&
      (r.phase_code === '052' || r.phase_code === '053');
  }

  // ── Info header ─────────────────────────────────────────────────
  const OUTPUT_PREFIX = '1043.FAF';
  const outputCode = rows.find((r) => r.output_code)?.output_code ?? 'U25';
  const kodeOutput = `${OUTPUT_PREFIX}.${outputCode}`;

  const ENTITY_INFO = {
    lkpd:    { jenis: 'Keuangan', obrik: 'LKPD',    rincian: 'LHP BPK Perwakilan Provinsi NTB' },
    kinerja: { jenis: 'Kinerja',  obrik: 'Kinerja',  rincian: 'LHP Kinerja BPK Perwakilan Provinsi NTB' },
    pdtt:    { jenis: 'PDTT',     obrik: 'PDTT',     rincian: 'LHP PDTT BPK Perwakilan Provinsi NTB' },
  };
  const eInfo = ENTITY_INFO[entityType] ?? {};

  // ── Render helper ────────────────────────────────────────────────
  function renderRows() {
    let currentGroupCode  = null;
    let currentGroupLabel = null;

    // Total frek penginapan per (fase, parent_id) — gabungkan baris asli + turunan 30%
    const penginapanFrekSum = {};
    rows.forEach((r) => {
      if (r.akun_code !== '524111' || r.group_code !== 'F') return;
      if (r.phase_code !== '052' && r.phase_code !== '053') return;
      const parentId = r.derived_from_id ?? r.id;
      const key = `${r.phase_code}_${parentId}`;
      penginapanFrekSum[key] = (penginapanFrekSum[key] ?? 0) + (num(values[r.id]?.frek) ?? 0);
    });

    return rows.map((r) => {
      if (r.row_type === 'phase' || r.row_type === 'akun') {
        currentGroupCode  = null;
        currentGroupLabel = null;
      }
      if (r.row_type === 'group') {
        currentGroupCode  = r.group_code;
        currentGroupLabel = r.group_label;
      }
      const key = `${r.id}-${r.row_type}`;

      if (r.row_type === 'phase') {
        const tot = phaseTotal(r.phase_code);
        return (
          <tr key={key} className="bg-[hsl(215,28%,25%)] text-white font-semibold text-[11px]">
            <td colSpan={9} className="px-3 py-2 border border-[hsl(215,28%,20%)] tracking-wide">{r.phase_label}</td>
            <td className="px-2 py-2 border border-[hsl(215,28%,20%)] text-right tabular-nums">{tot ? rupiah(tot) : ''}</td>
          </tr>
        );
      }

      if (r.row_type === 'akun') {
        const tot = akunTotal(r.phase_code, r.akun_code);
        return (
          <tr key={key} className="bg-blue-50/40">
            <td className="px-1.5 py-1 border border-slate-300 text-center text-[10px] font-semibold text-[hsl(215,28%,30%)]">{r.output_code}</td>
            <td className="px-1.5 py-1 border border-slate-300 text-center text-[10px] font-semibold text-[hsl(215,28%,30%)]">{r.komp_code}</td>
            <td className="px-1.5 py-1 border border-slate-300 text-center text-[10px] font-semibold text-[hsl(215,28%,30%)]">{r.akun_code}</td>
            <td className="px-1.5 py-1 border border-slate-300 text-[10px] font-semibold text-[hsl(215,28%,25%)]" colSpan={6}>{r.akun_label}</td>
            <td className="px-1.5 py-1 border border-slate-300 text-right text-[10px] font-semibold text-[hsl(215,28%,25%)]">{tot ? rupiah(tot) : '-'}</td>
          </tr>
        );
      }

      if (r.row_type === 'group') {
        const tot = groupTotal(r.phase_code, r.akun_code, r.group_code);
        return (
          <tr key={key} className="bg-slate-50">
            <td colSpan={3} className="border border-slate-300" />
            <td className="px-1.5 py-1 border border-slate-300 text-[11px] font-bold italic" colSpan={6}>
              {r.group_code} &nbsp;{r.group_label}
            </td>
            <td className="px-1.5 py-1 border border-slate-300 text-right text-[11px] font-bold italic">
              {tot ? rupiah(tot) : '-'}
            </td>
          </tr>
        );
      }

      if (r.row_type === 'subgroup') {
        return (
          <tr key={key} className="bg-blue-50/40">
            <td colSpan={3} className="border border-slate-300" />
            <td className="px-2 py-1 border border-slate-300 text-[11px] italic text-slate-600" colSpan={7}>
              {r.uraian}
            </td>
          </tr>
        );
      }

      if (r.row_type === 'group_item') {
        const v = values[r.id] || {};
        const j = jumlah(r);
        return (
          <tr key={key} className="bg-slate-50 font-semibold">
            <td colSpan={3} className="border border-slate-300" />
            <td className="px-1.5 py-1 border border-slate-300 text-[11px] font-bold italic">
              {r.group_code} &nbsp;{r.group_label}
            </td>
            <td className="border border-slate-300" />
            <td className="px-1.5 py-1 border border-slate-300 text-center text-[11px]">{r.sat}</td>
            <td className="px-1 py-0.5 border border-slate-300">
              <input className={inputCls} value={v.vol ?? ''} onChange={(e) => change(r.id, 'vol', e.target.value)} />
            </td>
            <td className="px-1 py-0.5 border border-slate-300">
              <input className={inputCls} value={v.frek ?? ''} onChange={(e) => change(r.id, 'frek', e.target.value)} />
            </td>
            <td className="px-1.5 py-1 border border-slate-300 text-right text-[11px]">{v.tarif != null && v.tarif !== '' ? rupiah(v.tarif) : '-'}</td>
            <td className="px-1.5 py-1 border border-slate-300 text-right text-[11px] font-semibold">{j ? rupiah(j) : '-'}</td>
          </tr>
        );
      }

      // row_type === 'item'
      const v = values[r.id] || {};
      const j = jumlah(r);

      const isAT = isAnggotaTimUK(r);
      const isKTorKST = r.akun_code === '521219' && r.group_code === 'A' &&
        (r.uraian === 'Ketua Tim' || r.uraian === 'Ketua Subtim') &&
        (r.phase_code === '052' || r.phase_code === '053');
      const phaseAtFrek = r.phase_code === '052' ? frek052AT : frek053AT;

      const isPenginapan = r.akun_code === '524111' && r.group_code === 'F' &&
        (r.phase_code === '052' || r.phase_code === '053');

      const isUK = r.akun_code === '521219' && r.group_code === 'A';
      const isTL = r.akun_code === '524111' && ['A', 'B', 'C'].includes(r.group_code) &&
        (r.phase_code === '052' || r.phase_code === '053');
      const phaseUkVol     = r.phase_code === '052' ? ukVol052     : ukVol053;
      const phaseUkFrek    = r.phase_code === '052' ? ukFrek052    : ukFrek053;
      const phaseTlFrekSum = r.phase_code === '052' ? tlFrekSum052 : tlFrekSum053;
      const ukMaxVol       = phaseUkVol[r.uraian];  // undefined jika bukan role PJ-AT
      const ukMaxFrek      = phaseUkFrek[r.uraian]; // undefined jika bukan role PJ-AT

      const volOver        = isAT && manMax  != null && (r.phase_code === '052' ? vol052 : vol053) > manMax;
      const frekOver       = isAT && daysMax != null && totalFrekAT > daysMax;
      const frekMismatch   = isKTorKST && (num(v.frek) ?? 0) !== phaseAtFrek;
      const penginapanKey       = `${r.phase_code}_${r.derived_from_id ?? r.id}`;
      const penginapanTotalFrek = penginapanFrekSum[penginapanKey] ?? 0;
      const penginapanOver      = isPenginapan && phaseAtFrek > 0 && penginapanTotalFrek > phaseAtFrek - 1;
      // TL vol: jika diisi harus sama dengan vol UK (kosong/0 boleh)
      const volWrongTL     = isTL && (num(v.vol) ?? 0) > 0 &&
        ukMaxVol != null && (num(v.vol) ?? 0) !== ukMaxVol;
      // TL frek: jumlah TL-D + TL-L DK + TL-L LK harus sama dengan frek UK; baris kosong tidak ditandai
      const frekSumWrongTL = isTL && (num(v.frek) ?? 0) > 0 &&
        ukMaxFrek != null && (phaseTlFrekSum[r.uraian] ?? 0) !== ukMaxFrek;
      // Grup lain (non-UK, non-TL): vol individual tidak boleh melebihi vol UK per role
      const volExceedsUK   = !isUK && !isTL && (r.phase_code === '052' || r.phase_code === '053') &&
        ukMaxVol != null && (num(v.vol) ?? 0) > ukMaxVol;
      const rowHighlight   = volOver || frekOver || frekMismatch || penginapanOver ||
        volWrongTL || frekSumWrongTL || volExceedsUK;

      return (
        <tr key={key} className={`transition-colors ${rowHighlight ? 'bg-orange-50' : 'hover:bg-blue-50/30'}`}>
          <td colSpan={3} className="border border-slate-300" />
          <td className={`px-3 py-1 border border-slate-300 text-[11px] pl-6 ${rowHighlight ? 'font-semibold text-orange-700' : ''}`}>
            <span className="inline-flex items-center gap-2">
              <span>{r.uraian}</span>
              {isPenginapan && !r.derived_from_id && (
                <button
                  onClick={() => addPctRow(r, 30)}
                  title="Tambah baris 30% Pagu"
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded border border-indigo-300 text-indigo-500 hover:bg-indigo-50 hover:border-indigo-500 hover:text-indigo-700 leading-none"
                >
                  +30%
                </button>
              )}
              {r.derived_from_id && (
                <span className="inline-flex items-center gap-1">
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-500 leading-none">
                    {r.derived_pct}% Pagu
                  </span>
                  {confirmDelete === r.id ? (
                    <>
                      <span className="text-[9px] text-slate-500">Hapus?</span>
                      <button
                        onClick={() => deletePctRow(r)}
                        className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-red-500 text-white leading-none hover:bg-red-600"
                      >Ya</button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="text-[9px] px-1.5 py-0.5 rounded border border-slate-300 text-slate-500 leading-none hover:border-slate-400"
                      >Batal</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(r.id)}
                      title="Hapus baris ini"
                      className="text-[9px] font-semibold px-1 py-0.5 rounded border border-red-300 text-red-400 hover:bg-red-50 hover:border-red-500 hover:text-red-600 leading-none"
                    >✕</button>
                  )}
                </span>
              )}
            </span>
          </td>
          <td className="px-1.5 py-1 border border-slate-300 text-[11px] text-slate-400 italic whitespace-nowrap">
            {currentGroupCode && currentGroupLabel ? `${currentGroupCode}  ${currentGroupLabel}` : ''}
          </td>
          <td className={`${tdBase} text-center`}>{r.sat}</td>
          <td className={`px-1 py-0.5 border ${(volOver || volExceedsUK || volWrongTL) ? 'border-orange-400' : 'border-slate-300'}`}>
            <input
              className={`w-16 text-center rounded px-1 py-0.5 text-[11px] focus:outline-none border ${(volOver || volExceedsUK || volWrongTL) ? 'border-orange-500 bg-orange-100 focus:border-orange-600' : 'border-slate-300 bg-white focus:border-blue-400'}`}
              value={v.vol ?? ''} onChange={(e) => change(r.id, 'vol', e.target.value)} />
          </td>
          <td className={`px-1 py-0.5 border ${(frekOver || frekMismatch || penginapanOver || frekSumWrongTL) ? 'border-orange-400' : 'border-slate-300'}`}>
            <input
              className={`w-16 text-center rounded px-1 py-0.5 text-[11px] focus:outline-none border ${(frekOver || frekMismatch || penginapanOver || frekSumWrongTL) ? 'border-orange-500 bg-orange-100 focus:border-orange-600' : 'border-slate-300 bg-white focus:border-blue-400'}`}
              value={v.frek ?? ''} onChange={(e) => change(r.id, 'frek', e.target.value)} />
          </td>
          <td className="px-1.5 py-1 border border-slate-300 text-right text-[11px]">{v.tarif != null && v.tarif !== '' ? rupiah(v.tarif) : '-'}</td>
          <td className="px-1.5 py-1 border border-slate-300 text-right text-[11px]">{j ? rupiah(j) : '-'}</td>
        </tr>
      );
    });
  }

  return (
    <div className="h-full flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50 gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 border border-slate-300 hover:border-slate-400 rounded px-2.5 py-1 transition-colors"
          >
            ← Kembali
          </button>
          <div>
            <p className="text-sm font-bold text-slate-800">{entityName}</p>
            <p className="text-xs text-slate-400 uppercase tracking-wide">{entityType}</p>
          </div>
        </div>

        {/* TA selector */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-medium">TA:</span>
          {YEAR_OPTIONS.map((y) => (
            <button
              key={y}
              onClick={() => {
                if (dirty && !window.confirm('Ada perubahan yang belum disimpan. Lanjutkan?')) return;
                setTa(y);
              }}
              className={`px-3 py-1 rounded text-xs font-semibold border transition-colors ${
                ta === y
                  ? 'bg-[hsl(215,28%,17%)] text-white border-[hsl(215,28%,17%)]'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-slate-500'
              }`}
            >
              {y}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {mandays && (
            <div className="flex items-center gap-2 text-[11px] border border-slate-200 rounded px-2 py-1 bg-white">
              <span className="text-slate-500">Mandays:</span>
              <span className={`font-semibold ${(vol052 > manMax || vol053 > manMax) ? 'text-orange-600' : 'text-slate-700'}`}>
                Man maks {manMax}
              </span>
              <span className="text-slate-300">|</span>
              <span className={`font-semibold ${totalFrekAT > daysMax ? 'text-orange-600' : 'text-slate-700'}`}>
                Maks Hari {daysMax} ({frek052AT} + {frek053AT} = {totalFrekAT})
              </span>
            </div>
          )}
          {msg && (
            <span className={`text-xs font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>{msg.text}</span>
          )}
          <div className="text-right">
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">Total Biaya TA {ta}</p>
            <p className="text-base font-bold text-[hsl(215,28%,17%)]">{rupiah(grandTotal)}</p>
          </div>
          <button
            onClick={save}
            disabled={!dirty || saving}
            className="px-4 py-1.5 rounded text-sm font-semibold bg-[hsl(215,28%,17%)] text-white disabled:opacity-40 hover:bg-slate-700 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button
            onClick={applyAll}
            disabled={applyingAll || saving}
            title={`Terapkan nilai RAB ini ke semua entitas ${entityType.toUpperCase()} TA ${ta}`}
            className="px-4 py-1.5 rounded text-sm font-semibold bg-amber-600 text-white disabled:opacity-40 hover:bg-amber-700 transition-colors"
          >
            {applyingAll ? 'Menerapkan...' : `Terapkan ke Semua ${entityType.toUpperCase()}`}
          </button>
        </div>
      </div>

      {/* Info + Tabel */}
      <div className="flex-1 min-h-0 overflow-auto p-4">
        {/* Info header MAK */}
        <table className="border-collapse text-[11px] mb-4">
          <tbody>
            {[
              ['Satuan Kerja', 'BPK Perwakilan Provinsi NTB'],
              ['Tahun Anggaran', ta],
              ['Kode Output', kodeOutput],
              ['Rincian Output', eInfo.rincian ?? '-'],
              ['Jenis Pemeriksaan', eInfo.jenis ?? '-'],
              ['Obrik', eInfo.obrik ?? entityType.toUpperCase()],
              ['Jumlah Output', '1'],
              ['Entitas', entityName],
            ].map(([label, value]) => (
              <tr key={label}>
                <td className="bg-[hsl(215,28%,17%)] text-white font-medium text-[10px] uppercase tracking-wide px-3 py-1.5 border border-[hsl(215,28%,12%)] whitespace-nowrap">{label}</td>
                <td className="bg-white px-3 py-1.5 border border-slate-200 min-w-[260px] text-[11px]">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="w-full border-collapse text-xs min-w-[860px]">
          <thead>
            <tr>
              <th className={thBase} style={{ width: 44 }}>Output</th>
              <th className={thBase} style={{ width: 44 }}>Komp</th>
              <th className={thBase} style={{ width: 56 }}>Akun</th>
              <th className={thBase + ' !text-left min-w-[240px]'}>Uraian Akun Kegiatan</th>
              <th className={thBase + ' !text-left min-w-[180px]'}>Grup</th>
              <th className={thBase} style={{ width: 44 }}>Sat.</th>
              <th className={thBase} style={{ width: 64 }}>Vol.</th>
              <th className={thBase} style={{ width: 64 }}>Frek.</th>
              <th className={thBase} style={{ width: 100 }}>Tarif</th>
              <th className={thBase + ' min-w-[120px]'}>Jumlah Biaya</th>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
          <tfoot>
            <tr className="bg-[hsl(215,28%,17%)] text-white font-semibold text-[11px]">
              <td colSpan={9} className="px-3 py-2 border border-[hsl(215,28%,12%)] text-right tracking-wide">Grand Total</td>
              <td className="px-2 py-2 border border-[hsl(215,28%,12%)] text-right tabular-nums">{rupiah(grandTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

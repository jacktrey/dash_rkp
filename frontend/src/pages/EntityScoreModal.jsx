import { useState, useMemo } from 'react';
import { Badge } from '../components/ui/badge';

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi', Tinggi: 'tinggi', Sedang: 'sedang', Rendah: 'rendah',
};

const KATEGORI_OPTIONS = ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi'];

const KINERJA_KRITERIA = [
  { key: 'keterbaharuan_topik',          label: 'Keterbaruan Topik Pemeriksaan' },
  { key: 'sensitivitas_topik',           label: 'Sensitivitas Topik Pemeriksaan' },
  { key: 'ketersediaan_sumber_kriteria', label: 'Ketersediaan Sumber Kriteria' },
  { key: 'kompleksitas_metode',          label: 'Kompleksitas Metode' },
  { key: 'tingkat_kekooperatifan',       label: 'Tingkat Kekooperatifan Entitas' },
  { key: 'cakupan_tahun_anggaran',       label: 'Cakupan Tahun Anggaran' },
  { key: 'aksesibilitas_lokasi',         label: 'Aksesibilitas Lokasi' },
];

function Field({ label, children }) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-[11px] text-slate-500 w-44 shrink-0">{label}</label>
      {children}
    </div>
  );
}

function NumInput({ value, onChange, min, max }) {
  return (
    <input
      type="number" min={min} max={max}
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-20 border border-slate-200 rounded px-2 py-1 text-[12px] text-center focus:outline-none focus:ring-2 focus:ring-blue-400"
    />
  );
}

function KategoriSelect({ value, onChange }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="flex-1 border border-slate-200 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      <option value="">-- pilih --</option>
      {KATEGORI_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
    </select>
  );
}

/* ── Kinerja ── */
function KinerjaForm({ entity, onSaved, onClose }) {
  const [scores, setScores] = useState(
    Object.fromEntries(KINERJA_KRITERIA.map(k => [k.key, entity[k.key] ?? 0]))
  );
  const [category, setCategory] = useState(entity.category || '');
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  const total = useMemo(() => Object.values(scores).reduce((s, v) => s + (Number(v) || 0), 0), [scores]);

  async function save() {
    if (!category) { setError('Pilih kategori terlebih dahulu'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/entities/kinerja/${entity.id}/score`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, Number(v) || 0])),
          skor_total: total,
          category,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Gagal menyimpan'); return; }
      onSaved(data);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      {KINERJA_KRITERIA.map(({ key, label }) => (
        <Field key={key} label={label}>
          <NumInput value={scores[key]} onChange={v => setScores(s => ({ ...s, [key]: v }))} min={1} max={3} />
          <span className="text-[10px] text-slate-400">1–3</span>
        </Field>
      ))}
      <div className="flex items-center justify-between mt-3 bg-slate-50 rounded px-3 py-2 border border-slate-200">
        <span className="text-[12px] font-semibold text-slate-600">Skor Total: <strong>{total}</strong></span>
        {category && <Badge variant={BADGE_VARIANT[category] || 'outline'}>{category}</Badge>}
      </div>
      <Field label="Kategori">
        <KategoriSelect value={category} onChange={setCategory} />
      </Field>
      {error && <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button onClick={onClose} className="px-3 py-1.5 text-[12px] border border-slate-200 rounded text-slate-600 hover:bg-slate-50">Batal</button>
        <button onClick={save} disabled={saving} className="px-4 py-1.5 text-[12px] font-semibold rounded text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40">
          {saving ? 'Menyimpan...' : 'Simpan Skor'}
        </button>
      </div>
    </div>
  );
}

/* ── PDTT ── */
function PdttForm({ entity, onSaved, onClose }) {
  const [risikoBawaan,      setRisikoBawaan]      = useState(entity.risiko_bawaan || '');
  const [skorRisiko,        setSkorRisiko]         = useState(entity.skor_risiko_bawaan ?? '');
  const [bobotRisiko,       setBobotRisiko]        = useState(entity.bobot_risiko_bawaan ?? '');
  const [temuan,            setTemuan]             = useState(entity.temuan_pemeriksaan || '');
  const [skorTemuan,        setSkorTemuan]         = useState(entity.skor_temuan ?? '');
  const [bobotTemuan,       setBobotTemuan]        = useState(entity.bobot_temuan ?? '');
  const [kompleksitas,      setKompleksitas]       = useState(entity.kompleksitas || '');
  const [skorKompleksitas,  setSkorKompleksitas]   = useState(entity.skor_kompleksitas ?? '');
  const [bobotKompleksitas, setBobotKompleksitas]  = useState(entity.bobot_kompleksitas ?? '');
  const [category,          setCategory]           = useState(entity.category || '');
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const total = useMemo(() =>
    (Number(skorRisiko) || 0) * (Number(bobotRisiko) || 0) +
    (Number(skorTemuan) || 0) * (Number(bobotTemuan) || 0) +
    (Number(skorKompleksitas) || 0) * (Number(bobotKompleksitas) || 0),
  [skorRisiko, bobotRisiko, skorTemuan, bobotTemuan, skorKompleksitas, bobotKompleksitas]);

  async function save() {
    if (!category) { setError('Pilih kategori terlebih dahulu'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/entities/pdtt/${entity.id}/score`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          risiko_bawaan: risikoBawaan, skor_risiko_bawaan: Number(skorRisiko) || 0, bobot_risiko_bawaan: Number(bobotRisiko) || 0,
          temuan_pemeriksaan: temuan, skor_temuan: Number(skorTemuan) || 0, bobot_temuan: Number(bobotTemuan) || 0,
          kompleksitas, skor_kompleksitas: Number(skorKompleksitas) || 0, bobot_kompleksitas: Number(bobotKompleksitas) || 0,
          total_score: total, category,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Gagal menyimpan'); return; }
      onSaved(data);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setSaving(false);
    }
  }

  const grpCls = 'border border-slate-100 rounded p-2 space-y-2';
  return (
    <div className="space-y-3">
      <div className={grpCls}>
        <p className="text-[10px] font-semibold text-red-600 uppercase tracking-wide">Risiko Bawaan</p>
        <Field label="Kategori"><input value={risikoBawaan} onChange={e => setRisikoBawaan(e.target.value)} className="flex-1 border border-slate-200 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="cth: Tinggi" /></Field>
        <Field label="Skor"><NumInput value={skorRisiko} onChange={setSkorRisiko} /></Field>
        <Field label="Bobot"><NumInput value={bobotRisiko} onChange={setBobotRisiko} /></Field>
      </div>
      <div className={grpCls}>
        <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide">Temuan Pemeriksaan</p>
        <Field label="Kategori"><input value={temuan} onChange={e => setTemuan(e.target.value)} className="flex-1 border border-slate-200 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="cth: Sedang" /></Field>
        <Field label="Skor"><NumInput value={skorTemuan} onChange={setSkorTemuan} /></Field>
        <Field label="Bobot"><NumInput value={bobotTemuan} onChange={setBobotTemuan} /></Field>
      </div>
      <div className={grpCls}>
        <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-wide">Kompleksitas</p>
        <Field label="Kategori"><input value={kompleksitas} onChange={e => setKompleksitas(e.target.value)} className="flex-1 border border-slate-200 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="cth: Tinggi" /></Field>
        <Field label="Skor"><NumInput value={skorKompleksitas} onChange={setSkorKompleksitas} /></Field>
        <Field label="Bobot"><NumInput value={bobotKompleksitas} onChange={setBobotKompleksitas} /></Field>
      </div>
      <div className="flex items-center justify-between bg-slate-50 rounded px-3 py-2 border border-slate-200">
        <span className="text-[12px] font-semibold text-slate-600">Total Skor: <strong>{total}</strong></span>
        {category && <Badge variant={BADGE_VARIANT[category] || 'outline'}>{category}</Badge>}
      </div>
      <Field label="Kategori Risiko">
        <KategoriSelect value={category} onChange={setCategory} />
      </Field>
      {error && <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onClose} className="px-3 py-1.5 text-[12px] border border-slate-200 rounded text-slate-600 hover:bg-slate-50">Batal</button>
        <button onClick={save} disabled={saving} className="px-4 py-1.5 text-[12px] font-semibold rounded text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40">
          {saving ? 'Menyimpan...' : 'Simpan Skor'}
        </button>
      </div>
    </div>
  );
}

/* ── Root modal ── */
export default function EntityScoreModal({ entity, onSaved, onClose }) {
  const type  = entity.jenis_pemeriksaan;
  const label = { kinerja: 'Kinerja', pdtt: 'PDTT', lkpd: 'LKPD' }[type] || type;

  return (
    <div className="p-5 w-full max-w-lg">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-[15px] font-bold text-slate-800">Edit Skoring — {label}</h2>
          <p className="text-[11px] text-slate-400 mt-0.5 max-w-sm truncate" title={entity.name}>{entity.name}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg leading-none ml-3 shrink-0">✕</button>
      </div>
      {type === 'kinerja' ? (
        <KinerjaForm entity={entity} onSaved={onSaved} onClose={onClose} />
      ) : type === 'pdtt' ? (
        <PdttForm entity={entity} onSaved={onSaved} onClose={onClose} />
      ) : (
        <p className="text-sm text-slate-500">Edit skor LKPD belum tersedia.</p>
      )}
    </div>
  );
}

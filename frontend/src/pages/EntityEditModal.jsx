import { useState } from 'react';

// LKPD (Sem I) bersifat wajib/mandatory — jenisnya tidak bisa diubah.
// Hanya obrik Sem II (Kinerja/PDTT) yang bisa saling bertukar jenis.
const JENIS_LABELS = { lkpd: 'LKPD (Sem I)', kinerja: 'Kinerja (Sem II)', pdtt: 'PDTT (Sem II)' };
const JENIS_OPTIONS = [
  { value: 'kinerja', label: 'Kinerja (Sem II)' },
  { value: 'pdtt',    label: 'PDTT (Sem II)' },
];

export default function EntityEditModal({ entity, onSaved, onToggle, onClose }) {
  const [name,         setName]        = useState(entity.name || '');
  const [namaEntitas,  setNamaEntitas] = useState(entity.nama_entitas || '');
  const [newType,      setNewType]     = useState(entity.jenis_pemeriksaan);
  const [catatan,      setCatatan]     = useState('');
  const [saving,       setSaving]      = useState(false);
  const [toggling,     setToggling]    = useState(false);
  const [error,        setError]       = useState('');

  const isActive = entity.is_active !== 0;

  const typeChanged    = newType !== entity.jenis_pemeriksaan;
  const nameChanged    = name.trim() !== (entity.name || '').trim();
  const entitasChanged = namaEntitas.trim() !== (entity.nama_entitas || '').trim();
  const hasChange      = typeChanged || nameChanged || entitasChanged;

  async function handleToggle() {
    setToggling(true);
    try {
      const res = await fetch(`/api/entities/${entity.jenis_pemeriksaan}/${entity.id}/toggle`, { method: 'PATCH' });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Gagal'); return; }
      onToggle?.(data);
    } catch { setError('Tidak dapat terhubung ke server'); }
    finally { setToggling(false); }
  }

  async function handleSave() {
    if (!name.trim()) { setError('Nama tidak boleh kosong'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/entities/${entity.jenis_pemeriksaan}/${entity.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), nama_entitas: namaEntitas.trim() || null, new_type: newType, catatan_perubahan: catatan.trim() || null }),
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
    <div className="p-6 space-y-4 w-full max-w-lg">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-slate-800">Edit Objek Pemeriksaan</h2>
          <p className="text-[12px] text-slate-500 mt-0.5">TA {entity.ta}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      {/* Info lama */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[12px] text-slate-600">
        <span className="font-medium text-slate-400 text-[10px] uppercase tracking-wide block mb-1">Data saat ini</span>
        <p><span className="text-slate-400">Jenis:</span> {JENIS_LABELS[entity.jenis_pemeriksaan]}</p>
        <p className="mt-0.5"><span className="text-slate-400">Obrik:</span> {entity.name}</p>
        {entity.nama_entitas && (
          <p className="mt-0.5"><span className="text-slate-400">Entitas:</span> {entity.nama_entitas}</p>
        )}
        {entity.catatan_perubahan && (
          <p className="mt-1 text-amber-700 bg-amber-50 rounded px-2 py-1 text-[11px]">
            <span className="font-semibold">Riwayat:</span> {entity.catatan_perubahan}
          </p>
        )}
      </div>

      {/* Form */}
      <div className="space-y-3">
        <div>
          <label className="block text-[12px] font-medium text-slate-600 mb-1">Jenis Pemeriksaan</label>
          {entity.jenis_pemeriksaan === 'lkpd' ? (
            <p className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] text-slate-400 bg-slate-50">
              LKPD (Sem I) — wajib, tidak dapat diubah
            </p>
          ) : (
            <>
              <select
                value={newType}
                onChange={e => setNewType(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {JENIS_OPTIONS.map(j => (
                  <option key={j.value} value={j.value}>{j.label}</option>
                ))}
              </select>
              {typeChanged && (
                <p className="mt-1 text-[11px] text-amber-600 flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  Data RAB akan dipindahkan ke jenis pemeriksaan baru. Data scoring perlu diisi ulang.
                </p>
              )}
            </>
          )}
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-600 mb-1">Nama Obrik (Objek Pemeriksaan Penuh)</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="cth: Pemeriksaan Kinerja Efektivitas Manajemen Aset..."
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-600 mb-1">
            Nama Entitas <span className="text-slate-400 font-normal">(entitas yang diperiksa)</span>
          </label>
          <input
            type="text"
            value={namaEntitas}
            onChange={e => setNamaEntitas(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="cth: Pemerintah Kabupaten Lombok Barat"
          />
        </div>

        {hasChange && (
          <div>
            <label className="block text-[12px] font-medium text-slate-600 mb-1">
              Catatan perubahan <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <input
              type="text"
              value={catatan}
              onChange={e => setCatatan(e.target.value)}
              placeholder="Misal: Perubahan berdasarkan keputusan Ketua Tim"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Akan otomatis dicatat: "Awalnya: {JENIS_LABELS[entity.jenis_pemeriksaan]} — {entity.name}"
            </p>
          </div>
        )}
      </div>

      {error && (
        <p className="text-[12px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex items-center justify-between pt-1">
        <button
          onClick={handleToggle}
          disabled={toggling}
          className={`px-3 py-2 text-[12px] font-semibold rounded-lg border transition-colors disabled:opacity-40 ${
            isActive
              ? 'border-orange-300 text-orange-600 hover:bg-orange-50'
              : 'border-green-300 text-green-600 hover:bg-green-50'
          }`}
        >
          {toggling ? '...' : isActive ? '⏸ Nonaktifkan' : '▶ Aktifkan Kembali'}
        </button>
        <div className="flex gap-2">
          <button onClick={onClose} className="px-4 py-2 text-[13px] border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChange}
            className="px-4 py-2 text-[13px] font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>
    </div>
  );
}

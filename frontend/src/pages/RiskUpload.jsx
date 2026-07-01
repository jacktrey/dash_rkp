import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';

export default function RiskUpload({ onUploaded }) {
  const THIS_YEAR = new Date().getFullYear();
  const TAHUN_OPTIONS = [THIS_YEAR, THIS_YEAR + 1, THIS_YEAR + 2];

  const [file, setFile] = useState(null);
  const [jenisPemeriksaan, setJenisPemeriksaan] = useState('LKPD');
  const [ta, setTa] = useState(THIS_YEAR);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!file) return setStatus({ type: 'warn', msg: 'Pilih file Excel terlebih dahulu.' });

    const fd = new FormData();
    fd.append('file', file);
    fd.append('jenis_pemeriksaan', jenisPemeriksaan);
    fd.append('ta', ta);
    setLoading(true); setStatus(null); setResult(null);

    try {
      const res = await fetch('/api/upload/risiko', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok) {
        setResult(json);
        setStatus({ type: 'success', msg: 'Upload berhasil!' });
        onUploaded && onUploaded(json);
      } else {
        setStatus({ type: 'error', msg: json.error || 'Upload gagal.' });
      }
    } catch (err) {
      setStatus({ type: 'error', msg: String(err) });
    } finally {
      setLoading(false);
    }
  }

  const statusClass = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    warn:    'bg-amber-50 border-amber-200 text-amber-800',
  };

  const FORMAT_COLS = {
    PDTT: [
      ['Objek Pemeriksaan', 'nama objek/entitas'],
      ['Skor Total', 'angka total skor'],
      ['Kategori', 'Rendah/Sedang/Tinggi/Sangat Tinggi'],
      ['Man Min', 'jumlah man minimum'],
      ['Man Maks', 'jumlah man maksimum'],
      ['Days Min', 'jumlah hari minimum'],
      ['Days Maks', 'jumlah hari maksimum'],
    ],
    Kinerja: [
      ['Objek Pemeriksaan', 'nama objek pemeriksaan'],
      ['Keterbaharuan Topik', 'skor 1–3'],
      ['Sensitivitas Topik', 'skor 1–3'],
      ['Ketersediaan Sumber Kriteria', 'skor 1–3'],
      ['Kompleksitas Metode', 'skor 1–3'],
      ['Tingkat Kekooperatifan', 'skor 1–3'],
      ['Cakupan Tahun Anggaran', 'skor 1–3'],
      ['Aksesibilitas Lokasi', 'skor 1–3'],
      ['Skor Total', 'opsional, dihitung otomatis'],
      ['Kategori', 'Rendah/Sedang/Tinggi/Sangat Tinggi'],
      ['Man Min', 'jumlah man minimum'],
      ['Man Maks', 'jumlah man maksimum'],
      ['Days Min', 'jumlah hari minimum'],
      ['Days Maks', 'jumlah hari maksimum'],
    ],
    LKPD: [
      ['Entitas', 'nama entitas'],
      ['Bentuk Pemerintahan', 'Provinsi/Kabupaten/Kota'],
      ['Total Belanja dan Transfer', 'Rp'],
      ['Belanja Pegawai', 'Rp'],
      ['Aset Total', 'Rp'],
      ['Aksesibilitas', 'Mudah / Sulit'],
      ['RoMM', 'Rendah/Sedang/Tinggi'],
      ['Man Min', 'jumlah man minimum'],
      ['Man Maks', 'jumlah man maksimum'],
      ['Days Min', 'jumlah hari minimum'],
      ['Days Maks', 'jumlah hari maksimum'],
    ],
  };
  const cols = FORMAT_COLS[jenisPemeriksaan] || FORMAT_COLS.LKPD;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Upload Data Risiko dari Excel</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-0">
        <div className="grid grid-cols-[1fr_360px] gap-6 h-full">

          {/* Kiri: info format kolom */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-600 overflow-auto">
            <p className="font-medium text-slate-700 mb-3">Format kolom Excel — <span className="text-primary font-semibold">{jenisPemeriksaan}</span></p>
            <div className="space-y-1.5">
              {cols.map(([k, v]) => (
                <div key={k} className="flex gap-2 text-xs">
                  <span className="font-medium text-slate-700 min-w-[180px]">{k}</span>
                  <span className="text-slate-400">—</span>
                  <span className="text-slate-500">{v}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-400 border-t border-slate-200 pt-3">Entitas yang sudah ada (nama + TA sama) akan diperbarui. Data mandays lama akan diganti.</p>
          </div>

          {/* Kanan: form upload */}
          <div className="flex flex-col gap-4">
            <form onSubmit={submit} className="flex flex-col gap-4 flex-1">
              <div className="space-y-1">
                <Label>Jenis Pemeriksaan</Label>
                <div className="flex gap-2">
                  {['LKPD', 'Kinerja', 'PDTT'].map((j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() => setJenisPemeriksaan(j)}
                      className={`flex-1 py-2 rounded-md text-sm font-semibold border transition-colors ${
                        jenisPemeriksaan === j
                          ? 'bg-[hsl(215,28%,17%)] text-white border-[hsl(215,28%,17%)]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {j}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label>Tahun Anggaran</Label>
                <div className="flex gap-2">
                  {TAHUN_OPTIONS.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setTa(y)}
                      className={`flex-1 py-2 rounded-md text-sm font-semibold border transition-colors ${
                        ta === y
                          ? 'bg-[hsl(215,28%,17%)] text-white border-[hsl(215,28%,17%)]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label>Pilih File Excel (.xlsx / .xls)</Label>
                <input
                  type="file"
                  accept=".xls,.xlsx"
                  className="flex w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-slate-100 hover:file:bg-slate-200"
                  onChange={(e) => { setFile(e.target.files[0]); setStatus(null); setResult(null); }}
                />
                {file && <p className="text-xs text-muted-foreground">File: {file.name}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Memproses...' : 'Upload & Simpan ke Database'}
              </Button>
            </form>

            {status && (
              <div className={`rounded-lg border px-4 py-3 text-sm font-medium ${statusClass[status.type]}`}>
                {status.msg}
              </div>
            )}

            {result && (
              <div className="space-y-2">
                <Separator />
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Hasil Upload</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Entitas Baru', val: result.entities_inserted, color: 'bg-blue-50 border-blue-200 text-blue-800' },
                    { label: 'Diperbarui', val: result.entities_updated, color: 'bg-amber-50 border-amber-200 text-amber-800' },
                    { label: 'Mandays', val: result.risks_inserted, color: 'bg-green-50 border-green-200 text-green-800' },
                  ].map(({ label, val, color }) => (
                    <div key={label} className={`rounded-lg border px-3 py-2 text-center ${color}`}>
                      <div className="text-xl font-bold">{val}</div>
                      <div className="text-xs">{label}</div>
                    </div>
                  ))}
                </div>
                {result.errors?.length > 0 && (
                  <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    <p className="font-semibold mb-1">Baris gagal ({result.errors.length}):</p>
                    {result.errors.map((err, i) => (
                      <div key={i} className="border-t border-red-100 pt-1 mt-1">{err.row}: {err.error}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

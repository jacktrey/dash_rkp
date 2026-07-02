import { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select } from '../components/ui/select';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import {
  skorBelanja, skorAset, skorPemerintahan,
  skorAksesibilitas, skorRoMM,
  jumlahTotal, kategori,
  BOBOT,
} from '../lib/scoring';

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi',
  Tinggi: 'tinggi',
  Sedang: 'sedang',
  Rendah: 'rendah',
};

function ScoreChip({ label, skor, bobot }) {
  return (
    <div className="flex items-center justify-between bg-slate-50 rounded-md px-3 py-2 border border-slate-200 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold text-slate-700">
        Skor <strong>{skor}</strong> × Bobot {bobot} = <strong className="text-primary">{skor * bobot}</strong>
      </span>
    </div>
  );
}

export default function EntityForm({ onCreated, onClose }) {
  const THIS_YEAR = new Date().getFullYear();
  const TAHUN_OPTIONS = [THIS_YEAR, THIS_YEAR + 1, THIS_YEAR + 2];

  const [jenisPemeriksaan, setJenisPemeriksaan] = useState('LKPD');
  const [ta, setTa] = useState(THIS_YEAR);

  // Shared
  const [namaEntitas, setNamaEntitas] = useState('');

  // LKPD / Kinerja fields
  const [name, setName] = useState('');
  const [govType, setGovType] = useState('Provinsi');
  const [totalBelanja, setTotalBelanja] = useState('');
  const [belanjaPegawai, setBelanjaPegawai] = useState('');
  const [asetTotal, setAsetTotal] = useState('');
  const [accessibility, setAccessibility] = useState('Mudah');
  const [romm, setRomm] = useState('Rendah');

  // Kinerja fields
  const KINERJA_KRITERIA = [
    { key: 'keterbaharuan_topik',          label: 'Keterbaharuan Topik Pemeriksaan' },
    { key: 'sensitivitas_topik',           label: 'Sensitivitas Topik Pemeriksaan' },
    { key: 'ketersediaan_sumber_kriteria', label: 'Ketersediaan Sumber Kriteria Pemeriksaan' },
    { key: 'kompleksitas_metode',          label: 'Kompleksitas Metode Pengumpulan dan Analisis Data' },
    { key: 'tingkat_kekooperatifan',       label: 'Tingkat Kekooperatifan Entitas' },
    { key: 'cakupan_tahun_anggaran',       label: 'Cakupan Tahun Anggaran yang diperiksa' },
    { key: 'aksesibilitas_lokasi',         label: 'Aksesibilitas Lokasi Pemeriksaan' },
  ];
  const [kinerjaName, setKinerjaName] = useState('');
  const [kinerjaScores, setKinerjaScores] = useState(
    Object.fromEntries(KINERJA_KRITERIA.map(k => [k.key, '']))
  );

  // PDTT fields
  const [pdttName, setPdttName] = useState('');
  const [risikoBawaan, setRisikoBawaan] = useState('');
  const [skorRisikoBawaan, setSkorRisikoBawaan] = useState('');
  const [bobotRisikoBawaan, setBobotRisikoBawaan] = useState('');
  const [temuanPemeriksaan, setTemuanPemeriksaan] = useState('');
  const [skorTemuan, setSkorTemuan] = useState('');
  const [bobotTemuan, setBobotTemuan] = useState('');
  const [kompleksitas, setKompleksitas] = useState('');
  const [skorKompleksitas, setSkorKompleksitas] = useState('');
  const [bobotKompleksitas, setBobotKompleksitas] = useState('');

  const [loading, setLoading] = useState(false);

  // LKPD / Kinerja scoring
  const belanjaNonPegawai = (Number(totalBelanja) || 0) - (Number(belanjaPegawai) || 0);
  const sB = useMemo(() => skorBelanja(belanjaNonPegawai), [belanjaNonPegawai]);
  const sA = useMemo(() => skorAset(asetTotal), [asetTotal]);
  const sP = useMemo(() => skorPemerintahan(govType), [govType]);
  const sAkses = useMemo(() => skorAksesibilitas(accessibility), [accessibility]);
  const sRoMM  = useMemo(() => skorRoMM(romm), [romm]);
  const total = useMemo(() => jumlahTotal({
    sB, bB: BOBOT.belanja,
    sA, bA: BOBOT.aset,
    sP, bP: BOBOT.pemerintahan,
    sAkses, bAkses: BOBOT.aksesibilitas,
    sRoMM, bRoMM: BOBOT.romm,
  }), [sB, sA, sP, sAkses, sRoMM]);
  const cat = useMemo(() => kategori(total), [total]);

  // Kinerja scoring
  const kinerjaTotal = useMemo(() =>
    Object.values(kinerjaScores).reduce((s, v) => s + (Number(v) || 0), 0),
  [kinerjaScores]);
  const kinerjaCat = useMemo(() => kategori(kinerjaTotal), [kinerjaTotal]);

  // PDTT scoring
  const pdttTotal = useMemo(() => {
    const rb = (Number(skorRisikoBawaan) || 0) * (Number(bobotRisikoBawaan) || 0);
    const tp = (Number(skorTemuan) || 0) * (Number(bobotTemuan) || 0);
    const kx = (Number(skorKompleksitas) || 0) * (Number(bobotKompleksitas) || 0);
    return rb + tp + kx;
  }, [skorRisikoBawaan, bobotRisikoBawaan, skorTemuan, bobotTemuan, skorKompleksitas, bobotKompleksitas]);
  const pdttCat = useMemo(() => kategori(pdttTotal), [pdttTotal]);

  function resetForm() {
    setNamaEntitas('');
    setName(''); setTotalBelanja(''); setBelanjaPegawai(''); setAsetTotal('');
    setAccessibility('Mudah'); setRomm('Rendah'); setGovType('Provinsi');
    setKinerjaName(''); setKinerjaScores(Object.fromEntries(KINERJA_KRITERIA.map(k => [k.key, ''])));
    setPdttName(''); setRisikoBawaan(''); setSkorRisikoBawaan(''); setBobotRisikoBawaan('');
    setTemuanPemeriksaan(''); setSkorTemuan(''); setBobotTemuan('');
    setKompleksitas(''); setSkorKompleksitas(''); setBobotKompleksitas('');
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const type = jenisPemeriksaan.toLowerCase();
      let body;

      if (type === 'kinerja') {
        body = {
          ta,
          name: kinerjaName,
          nama_entitas: namaEntitas.trim() || null,
          ...Object.fromEntries(KINERJA_KRITERIA.map(k => [k.key, Number(kinerjaScores[k.key]) || 0])),
          skor_total: kinerjaTotal,
          category: kinerjaCat,
        };
      } else if (type === 'pdtt') {
        body = {
          ta,
          name: pdttName,
          nama_entitas: namaEntitas.trim() || null,
          risiko_bawaan: risikoBawaan,
          skor_risiko_bawaan: Number(skorRisikoBawaan) || 0,
          bobot_risiko_bawaan: Number(bobotRisikoBawaan) || 0,
          temuan_pemeriksaan: temuanPemeriksaan,
          skor_temuan: Number(skorTemuan) || 0,
          bobot_temuan: Number(bobotTemuan) || 0,
          kompleksitas,
          skor_kompleksitas: Number(skorKompleksitas) || 0,
          bobot_kompleksitas: Number(bobotKompleksitas) || 0,
          total_score: pdttTotal,
          category: pdttCat,
        };
      } else {
        body = {
          ta,
          name,
          nama_entitas: namaEntitas.trim() || null,
          government_type: govType,
          total_belanja: Number(totalBelanja) || 0,
          belanja_pegawai: Number(belanjaPegawai) || 0,
          belanja_non_pegawai: belanjaNonPegawai,
          aset_total: Number(asetTotal) || 0,
          skor_belanja: sB,
          bobot_belanja: BOBOT.belanja,
          skor_aset: sA,
          bobot_aset: BOBOT.aset,
          skor_pemerintahan: sP,
          bobot_pemerintahan: BOBOT.pemerintahan,
          accessibility,
          accessibility_score: sAkses,
          accessibility_bobot: BOBOT.aksesibilitas,
          romm,
          romm_score: sRoMM,
          romm_bobot: BOBOT.romm,
          total_score: total,
          category: cat,
        };
      }

      const res = await fetch(`/api/entities/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Gagal menyimpan entitas');
      const entity = await res.json();

      resetForm();
      onCreated && onCreated(entity);
    } catch (err) {
      alert(err.message || 'Gagal menyimpan entitas');
    } finally {
      setLoading(false);
    }
  }

  const isPdtt    = jenisPemeriksaan === 'PDTT';
  const isKinerja = jenisPemeriksaan === 'Kinerja';

  return (
    <Card className="border-0 shadow-none">
      <CardHeader className="!flex-row items-center justify-between !space-y-0">
        <CardTitle>Tambah Entitas</CardTitle>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none"
            aria-label="Tutup"
          >
            ×
          </button>
        )}
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">

          <div className="space-y-1">
            <Label>Jenis Pemeriksaan</Label>
            <div className="flex gap-2">
              {['LKPD', 'Kinerja', 'PDTT'].map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setJenisPemeriksaan(j)}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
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
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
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

          {/* ── Kinerja Form ─────────────────────────────── */}
          {isKinerja ? (
            <>
              <div className="space-y-1">
                <Label>Nama Obrik (Objek Pemeriksaan Penuh)</Label>
                <Input value={kinerjaName} onChange={e => setKinerjaName(e.target.value)} required
                  placeholder="cth: Pemeriksaan Kinerja Efektivitas Manajemen Aset..." />
              </div>
              <div className="space-y-1">
                <Label>Nama Entitas <span className="text-xs font-normal text-muted-foreground">(entitas yang diperiksa)</span></Label>
                <Input value={namaEntitas} onChange={e => setNamaEntitas(e.target.value)}
                  placeholder="cth: Pemerintah Kabupaten Lombok Barat" />
              </div>
              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Skor Kriteria (1–3)</p>
              {KINERJA_KRITERIA.map(({ key, label }) => (
                <div key={key} className="space-y-1">
                  <Label>{label}</Label>
                  <Input type="number" min="1" max="3"
                    value={kinerjaScores[key]}
                    onChange={e => setKinerjaScores(s => ({ ...s, [key]: e.target.value }))}
                    placeholder="1 / 2 / 3" />
                </div>
              ))}
              <div className="flex items-center justify-between bg-primary/10 rounded-md px-3 py-2.5 border border-primary/20">
                <div>
                  <p className="text-xs text-muted-foreground">Skor Total</p>
                  <p className="font-bold text-primary text-xl leading-tight">{kinerjaTotal}</p>
                </div>
                <Badge variant={BADGE_VARIANT[kinerjaCat] || 'outline'} className="text-sm px-3 py-1">{kinerjaCat}</Badge>
              </div>
            </>
          ) : isPdtt ? (
            <>
              <div className="space-y-1">
                <Label>Nama Obrik (Objek Pemeriksaan Penuh)</Label>
                <Input
                  value={pdttName}
                  onChange={(e) => setPdttName(e.target.value)}
                  required
                  placeholder="cth: Pemeriksaan PDTT Belanja Dinas XYZ"
                />
              </div>
              <div className="space-y-1">
                <Label>Nama Entitas <span className="text-xs font-normal text-muted-foreground">(entitas yang diperiksa)</span></Label>
                <Input value={namaEntitas} onChange={e => setNamaEntitas(e.target.value)}
                  placeholder="cth: Pemerintah Kabupaten Lombok Timur" />
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Risiko Bawaan</p>

              <div className="space-y-1">
                <Label>Kategori Risiko Bawaan</Label>
                <Input value={risikoBawaan} onChange={(e) => setRisikoBawaan(e.target.value)} placeholder="cth: Tinggi" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Skor</Label>
                  <Input type="number" value={skorRisikoBawaan} onChange={(e) => setSkorRisikoBawaan(e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Bobot</Label>
                  <Input type="number" value={bobotRisikoBawaan} onChange={(e) => setBobotRisikoBawaan(e.target.value)} placeholder="0" />
                </div>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Temuan Pemeriksaan</p>

              <div className="space-y-1">
                <Label>Kategori Temuan</Label>
                <Input value={temuanPemeriksaan} onChange={(e) => setTemuanPemeriksaan(e.target.value)} placeholder="cth: Sedang" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Skor</Label>
                  <Input type="number" value={skorTemuan} onChange={(e) => setSkorTemuan(e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Bobot</Label>
                  <Input type="number" value={bobotTemuan} onChange={(e) => setBobotTemuan(e.target.value)} placeholder="0" />
                </div>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Kompleksitas</p>

              <div className="space-y-1">
                <Label>Kategori Kompleksitas</Label>
                <Input value={kompleksitas} onChange={(e) => setKompleksitas(e.target.value)} placeholder="cth: Rendah" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Skor</Label>
                  <Input type="number" value={skorKompleksitas} onChange={(e) => setSkorKompleksitas(e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Bobot</Label>
                  <Input type="number" value={bobotKompleksitas} onChange={(e) => setBobotKompleksitas(e.target.value)} placeholder="0" />
                </div>
              </div>

              <div className="flex items-center justify-between bg-primary/10 rounded-md px-3 py-2.5 border border-primary/20">
                <div>
                  <p className="text-xs text-muted-foreground">Skor Total</p>
                  <p className="font-bold text-primary text-xl leading-tight">{pdttTotal}</p>
                </div>
                <Badge variant={BADGE_VARIANT[pdttCat] || 'outline'} className="text-sm px-3 py-1">{pdttCat}</Badge>
              </div>
            </>
          ) : (
            /* ── LKPD / Kinerja Form ─────────────────────── */
            <>
              <div className="space-y-1">
                <Label>Nama Entitas</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="cth: Kabupaten Lombok Barat"
                />
              </div>

              <div className="space-y-1">
                <Label>Bentuk Pemerintahan</Label>
                <Select value={govType} onChange={(e) => setGovType(e.target.value)}>
                  <option>Provinsi</option>
                  <option>Kabupaten</option>
                  <option>Kota</option>
                </Select>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Data Keuangan</p>

              <div className="space-y-1">
                <Label>Total Belanja dan Transfer (Rp)</Label>
                <Input
                  type="number"
                  value={totalBelanja}
                  onChange={(e) => setTotalBelanja(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="space-y-1">
                <Label>Belanja Pegawai (Rp)</Label>
                <Input
                  type="number"
                  value={belanjaPegawai}
                  onChange={(e) => setBelanjaPegawai(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="flex justify-between items-center text-xs bg-blue-50 rounded-md px-3 py-2 border border-blue-200">
                <span className="text-blue-700 font-medium">Total Belanja − Belanja Pegawai</span>
                <span className="font-bold text-blue-900">
                  {belanjaNonPegawai < 0
                    ? '(negatif)'
                    : `Rp ${belanjaNonPegawai.toLocaleString('id-ID')}`}
                </span>
              </div>

              <div className="space-y-1">
                <Label>Aset Total (Rp)</Label>
                <Input
                  type="number"
                  value={asetTotal}
                  onChange={(e) => setAsetTotal(e.target.value)}
                  placeholder="0"
                />
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Aksesibilitas</p>

              <div className="space-y-1">
                <Label>Jenis Aksesibilitas</Label>
                <Select value={accessibility} onChange={(e) => setAccessibility(e.target.value)}>
                  <option>Mudah</option>
                  <option>Sulit</option>
                </Select>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">RoMM</p>

              <div className="space-y-1">
                <Label>Jenis RoMM (Risk of Material Misstatement)</Label>
                <Select value={romm} onChange={(e) => setRomm(e.target.value)}>
                  <option>Rendah</option>
                  <option>Sedang</option>
                  <option>Tinggi</option>
                </Select>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Skor Otomatis</p>

              <ScoreChip label="Belanja (Total − Pegawai)" skor={sB} bobot={BOBOT.belanja} />
              <ScoreChip label="Aset Total" skor={sA} bobot={BOBOT.aset} />
              <ScoreChip label={`Bentuk Pemerintahan (${govType})`} skor={sP} bobot={BOBOT.pemerintahan} />
              <ScoreChip label={`Aksesibilitas (${accessibility})`} skor={sAkses} bobot={BOBOT.aksesibilitas} />
              <ScoreChip label={`RoMM (${romm})`} skor={sRoMM} bobot={BOBOT.romm} />

              <div className="flex items-center justify-between bg-primary/10 rounded-md px-3 py-2.5 border border-primary/20">
                <div>
                  <p className="text-xs text-muted-foreground">Total Score</p>
                  <p className="font-bold text-primary text-xl leading-tight">{total}</p>
                </div>
                <Badge variant={BADGE_VARIANT[cat] || 'outline'} className="text-sm px-3 py-1">{cat}</Badge>
              </div>
            </>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Menyimpan...' : 'Simpan Entitas'}
          </Button>
          {onClose && (
            <Button type="button" variant="outline" className="w-full" onClick={onClose}>
              Batal
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

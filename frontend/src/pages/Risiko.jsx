import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

const JENIS = ['Semua', 'LKPD', 'Kinerja', 'PDTT'];

// Urutan tampil + matcher untuk grouping tabel Semua
const REGIONS = [
  { label: 'Pemerintah Provinsi Nusa Tenggara Barat', test: (n) => /nusa tenggara barat|\bntb\b/i.test(n) },
  { label: 'Pemerintah Kota Mataram',                 test: (n) => /kota mataram/i.test(n) },
  { label: 'Pemerintah Kabupaten Lombok Barat',       test: (n) => /lombok barat/i.test(n) },
  { label: 'Pemerintah Kabupaten Lombok Tengah',      test: (n) => /lombok tengah/i.test(n) },
  { label: 'Pemerintah Kabupaten Lombok Timur',       test: (n) => /lombok timur/i.test(n) },
  { label: 'Pemerintah Kabupaten Lombok Utara',       test: (n) => /lombok utara/i.test(n) },
  { label: 'Pemerintah Kabupaten Sumbawa Barat',      test: (n) => /sumbawa barat/i.test(n) },
  { label: 'Pemerintah Kabupaten Sumbawa',            test: (n) => /sumbawa/i.test(n) && !/sumbawa barat/i.test(n) },
  { label: 'Pemerintah Kabupaten Dompu',              test: (n) => /dompu/i.test(n) },
  { label: 'Pemerintah Kota Bima',                    test: (n) => /kota bima/i.test(n) },
  { label: 'Pemerintah Kabupaten Bima',               test: (n) => /bima/i.test(n) && !/kota bima/i.test(n) },
];

function findRegion(name) {
  for (const r of REGIONS) {
    if (r.test(name)) return r.label;
  }
  return 'Lainnya';
}

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi',
  Tinggi: 'tinggi',
  Sedang: 'sedang',
  Rendah: 'rendah',
};

function fmtRp(n) {
  const v = Number(n) || 0;
  if (v >= 1_000_000_000_000) return (v / 1_000_000_000_000).toFixed(2).replace('.', ',') + ' T';
  if (v >= 1_000_000_000) return (v / 1_000_000_000).toFixed(2).replace('.', ',') + ' M';
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(2).replace('.', ',') + ' Jt';
  return v.toLocaleString('id-ID');
}

const thBase = 'px-2 py-2 text-center text-[11px] font-semibold whitespace-nowrap border border-slate-200';
const tdBase = 'px-2 py-1.5 text-center text-xs border border-slate-100 whitespace-nowrap';

function HapusBtn({ onDelete }) {
  return (
    <button
      onClick={onDelete}
      className="text-rose-500 hover:text-white hover:bg-rose-500 border border-rose-200 hover:border-rose-500 rounded px-2 py-0.5 text-[11px] transition-colors"
    >
      Hapus
    </button>
  );
}

function AktifkanBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="text-[11px] px-2 py-0.5 rounded border border-green-300 text-green-600 hover:bg-green-50 transition-colors whitespace-nowrap"
    >
      ▶ Aktifkan
    </button>
  );
}

// Badge kecil di lokasi baru, menandakan baris ini hasil pindahan/perubahan dari obrik lain
function PerubahanBadge({ note }) {
  if (!note) return null;
  return (
    <span
      title={note}
      className="ml-1 inline-flex shrink-0 items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[9px] font-semibold align-middle cursor-help whitespace-nowrap"
    >
      ↺ Perubahan
    </span>
  );
}

// Baris pemisah sebelum kelompok data nonaktif/dipindahkan (abu-abu, di bawah data aktif)
function InactiveDivider({ count }) {
  return (
    <tr>
      <td colSpan={100} className="bg-slate-100 border border-slate-200 px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
        Nonaktif / Dipindahkan ({count})
      </td>
    </tr>
  );
}

/* ── Tabel LKPD / Kinerja — kolom penuh ───────────────────────── */
function TableLKPD({ rows, onDelete }) {
  const firstInactive = rows.findIndex((r) => r.is_active === 0);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className={thBase} rowSpan={2}>No</th>
          <th className={thBase + ' !text-left min-w-[160px]'} rowSpan={2}>Entitas</th>
          <th className={thBase} rowSpan={2}>TA</th>
          <th className={thBase + ' bg-blue-50 text-blue-800'} colSpan={5}>Belanja</th>
          <th className={thBase + ' bg-orange-50 text-orange-800'} colSpan={4}>Aset</th>
          <th className={thBase + ' bg-green-50 text-green-800'} colSpan={4}>Bentuk Pemerintahan</th>
          <th className={thBase + ' bg-sky-100 text-sky-800'} colSpan={4}>Aksesibilitas</th>
          <th className={thBase + ' bg-rose-100 text-rose-800'} colSpan={4}>RoMM</th>
          <th className={thBase + ' bg-purple-100 text-purple-800'} rowSpan={2}>Total Score</th>
          <th className={thBase + ' bg-purple-100 text-purple-800'} rowSpan={2}>Kategori</th>
          <th className={thBase} rowSpan={2}>Aksi</th>
        </tr>
        <tr className="bg-slate-50">
          <th className={thBase + ' bg-blue-50 text-blue-700'}>Total Belanja</th>
          <th className={thBase + ' bg-blue-50 text-blue-700'}>Bel. Pegawai</th>
          <th className={thBase + ' bg-blue-50 text-blue-700'}>Total - Pegawai</th>
          <th className={thBase + ' bg-blue-50 text-blue-700'}>Skor</th>
          <th className={thBase + ' bg-blue-50 text-blue-700'}>Bobot×Skor</th>
          <th className={thBase + ' bg-orange-50 text-orange-700'}>Aset Total</th>
          <th className={thBase + ' bg-orange-50 text-orange-700'}>Skor</th>
          <th className={thBase + ' bg-orange-50 text-orange-700'}>Bobot</th>
          <th className={thBase + ' bg-orange-50 text-orange-700'}>Bobot×Skor</th>
          <th className={thBase + ' bg-green-50 text-green-700'}>Jenis</th>
          <th className={thBase + ' bg-green-50 text-green-700'}>Skor</th>
          <th className={thBase + ' bg-green-50 text-green-700'}>Bobot</th>
          <th className={thBase + ' bg-green-50 text-green-700'}>Bobot×Skor</th>
          <th className={thBase + ' bg-sky-50 text-sky-700'}>Jenis</th>
          <th className={thBase + ' bg-sky-50 text-sky-700'}>Skor</th>
          <th className={thBase + ' bg-sky-50 text-sky-700'}>Bobot</th>
          <th className={thBase + ' bg-sky-50 text-sky-700'}>Bobot×Skor</th>
          <th className={thBase + ' bg-rose-50 text-rose-700'}>Jenis</th>
          <th className={thBase + ' bg-rose-50 text-rose-700'}>Skor</th>
          <th className={thBase + ' bg-rose-50 text-rose-700'}>Bobot</th>
          <th className={thBase + ' bg-rose-50 text-rose-700'}>Bobot×Skor</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr><td colSpan={25} className="py-8 text-center text-muted-foreground text-sm">Belum ada data.</td></tr>
        ) : rows.map((e, i) => {
          const tBelanja = (e.skor_belanja || 0) * (e.bobot_belanja || 6);
          const tAset    = (e.skor_aset || 0) * (e.bobot_aset || 4);
          const tPemda   = (e.skor_pemerintahan || 0) * (e.bobot_pemerintahan || 5);
          const tAkses   = (e.accessibility_score || 0) * (e.accessibility_bobot || 5);
          const tRomm    = (e.romm_score || 0) * (e.romm_bobot || 10);
          const inactive = e.is_active === 0;
          return (
            <>
              {i === firstInactive && <InactiveDivider key="divider" count={rows.length - firstInactive} />}
              <tr key={e.id} className={inactive ? 'bg-slate-50 text-slate-400' : 'hover:bg-slate-50 transition-colors'}>
                <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
                <td className={tdBase + ' !text-left font-medium'}>{e.name}</td>
                <td className={tdBase + ' font-semibold'}>{e.ta || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/30')}>{fmtRp(e.total_belanja)}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/30')}>{fmtRp(e.belanja_pegawai)}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/30')}>{fmtRp(e.belanja_non_pegawai)}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/30')}>{e.skor_belanja}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/30 font-semibold text-blue-800')}>{tBelanja}</td>
                <td className={tdBase + (inactive ? '' : ' bg-orange-50/30')}>{fmtRp(e.aset_total)}</td>
                <td className={tdBase + (inactive ? '' : ' bg-orange-50/30')}>{e.skor_aset}</td>
                <td className={tdBase + (inactive ? '' : ' bg-orange-50/30')}>{e.bobot_aset}</td>
                <td className={tdBase + (inactive ? '' : ' bg-orange-50/30 font-semibold text-orange-800')}>{tAset}</td>
                <td className={tdBase + (inactive ? '' : ' bg-green-50/30')}>{e.government_type}</td>
                <td className={tdBase + (inactive ? '' : ' bg-green-50/30')}>{e.skor_pemerintahan}</td>
                <td className={tdBase + (inactive ? '' : ' bg-green-50/30')}>{e.bobot_pemerintahan}</td>
                <td className={tdBase + (inactive ? '' : ' bg-green-50/30 font-semibold text-green-800')}>{tPemda}</td>
                <td className={tdBase + (inactive ? '' : ' bg-sky-50/50')}>{e.accessibility ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-sky-50/50')}>{e.accessibility_score ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-sky-50/50')}>{e.accessibility_bobot ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-sky-50/50 font-semibold text-sky-800')}>{e.accessibility_score != null ? tAkses : '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-rose-50/50')}>{e.romm ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-rose-50/50')}>{e.romm_score ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-rose-50/50')}>{e.romm_bobot ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-rose-50/50 font-semibold text-rose-800')}>{e.romm_score != null ? tRomm : '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-purple-100 font-bold text-purple-800 text-sm')}>{e.total_score ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-purple-100')}>
                  {e.category ? <Badge variant={BADGE_VARIANT[e.category] || 'outline'}>{e.category}</Badge>
                    : <span className="text-muted-foreground">-</span>}
                </td>
                <td className={tdBase}>
                  {!inactive && <HapusBtn onDelete={() => onDelete?.(e.jenis_pemeriksaan, e.id, e.name)} />}
                </td>
              </tr>
            </>
          );
        })}
      </tbody>
    </table>
  );
}

/* ── Tabel Kinerja — 7 kriteria skor ──────────────────────────── */
function SkorBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      title="Edit skoring"
      className="p-1 rounded border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-300 transition-colors"
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    </button>
  );
}

function TableKinerja({ rows, onDelete, onEdit, onEditSkor }) {
  const firstInactive = rows.findIndex((r) => r.is_active === 0);
  const kriteria = [
    ['keterbaharuan_topik',          'Keterbaruan Topik'],
    ['sensitivitas_topik',           'Sensitivitas Topik'],
    ['ketersediaan_sumber_kriteria', 'Sumber Kriteria'],
    ['kompleksitas_metode',          'Kompleksitas Metode'],
    ['tingkat_kekooperatifan',       'Kekooperatifan'],
    ['cakupan_tahun_anggaran',       'Cakupan TA'],
    ['aksesibilitas_lokasi',         'Aksesibilitas Lokasi'],
  ];
  return (
    <table className="w-full border-collapse text-xs table-fixed">
      <colgroup>
        <col style={{ width: '3.09%' }} />
        <col style={{ width: '21.24%' }} />
        <col style={{ width: '4.25%' }} />
        {kriteria.map(([field]) => <col key={field} style={{ width: '6.76%' }} />)}
        <col style={{ width: '6.18%' }} />
        <col style={{ width: '7.34%' }} />
        <col style={{ width: '10.62%' }} />
      </colgroup>
      <thead>
        <tr className="bg-slate-100">
          <th className={thBase}>No</th>
          <th className={thBase + ' !text-left'}>Objek Pemeriksaan</th>
          <th className={thBase}>TA</th>
          {kriteria.map(([, label]) => (
            <th key={label} className={thBase + ' bg-teal-50 text-teal-800 !whitespace-normal leading-snug'}>{label}</th>
          ))}
          <th className={thBase + ' bg-purple-100 text-purple-800'}>Skor Total</th>
          <th className={thBase + ' bg-purple-100 text-purple-800'}>Kategori</th>
          <th className={thBase}>Aksi</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr><td colSpan={12} className="py-8 text-center text-muted-foreground text-sm">Belum ada data Kinerja.</td></tr>
        ) : rows.map((e, i) => {
          const inactive = e.is_active === 0;
          return (
            <>
              {i === firstInactive && <InactiveDivider key="divider" count={rows.length - firstInactive} />}
              <tr key={e.id} className={inactive ? 'bg-slate-50 text-slate-400' : 'hover:bg-slate-50 transition-colors'}>
                <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
                <td className={tdBase + ' !text-left font-medium !whitespace-normal break-words leading-snug py-2'}>
                  {e.name}
                  {!inactive && <PerubahanBadge note={e.catatan_perubahan} />}
                </td>
                <td className={tdBase + ' font-semibold'}>{e.ta || '-'}</td>
                {kriteria.map(([field]) => (
                  <td key={field} className={tdBase + (inactive ? '' : ' bg-teal-50/30')}>{e[field] ?? '-'}</td>
                ))}
                <td className={tdBase + (inactive ? '' : ' bg-purple-100 font-bold text-purple-800 text-sm')}>{e.skor_total ?? e.total_score ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-purple-100')}>
                  {e.category ? <Badge variant={BADGE_VARIANT[e.category] || 'outline'}>{e.category}</Badge>
                    : <span className="text-muted-foreground">-</span>}
                </td>
                <td className={tdBase}>
                  {inactive ? (
                    onEdit && <AktifkanBtn onClick={() => onEdit(e)} />
                  ) : (
                    <div className="flex items-center justify-center gap-1">
                      {onEditSkor && <SkorBtn onClick={() => onEditSkor(e)} />}
                      {onEdit && (
                        <button
                          onClick={() => onEdit(e)}
                          title="Ubah jenis/nama pemeriksaan"
                          className="p-1 rounded border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 transition-colors"
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                      )}
                      <HapusBtn onDelete={() => onDelete?.(e.jenis_pemeriksaan, e.id, e.name)} />
                    </div>
                  )}
                </td>
              </tr>
            </>
          );
        })}
      </tbody>
    </table>
  );
}

/* ── Tabel PDTT — kolom penuh ──────────────────────────────────── */
function TablePDTT({ rows, onDelete, onEdit, onEditSkor }) {
  const firstInactive = rows.findIndex((r) => r.is_active === 0);
  return (
    <table className="w-full border-collapse text-xs table-fixed">
      <colgroup>
        <col style={{ width: '3.08%' }} />
        <col style={{ width: '19.27%' }} />
        <col style={{ width: '3.85%' }} />
        <col style={{ width: '6.55%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.85%' }} />
        <col style={{ width: '6.55%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.85%' }} />
        <col style={{ width: '6.55%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.28%' }} />
        <col style={{ width: '3.85%' }} />
        <col style={{ width: '3.85%' }} />
        <col style={{ width: '6.55%' }} />
        <col style={{ width: '12.52%' }} />
      </colgroup>
      <thead>
        <tr className="bg-slate-100">
          <th className={thBase} rowSpan={2}>No</th>
          <th className={thBase + ' !text-left'} rowSpan={2}>Objek Pemeriksaan</th>
          <th className={thBase} rowSpan={2}>TA</th>
          <th className={thBase + ' bg-red-50 text-red-800'} colSpan={4}>Risiko Bawaan</th>
          <th className={thBase + ' bg-amber-50 text-amber-800'} colSpan={4}>Temuan Pemeriksaan</th>
          <th className={thBase + ' bg-blue-50 text-blue-800'} colSpan={4}>Kompleksitas</th>
          <th className={thBase + ' bg-purple-100 text-purple-800'} rowSpan={2}>Total</th>
          <th className={thBase + ' bg-purple-100 text-purple-800'} rowSpan={2}>Kategori</th>
          <th className={thBase} rowSpan={2}>Aksi</th>
        </tr>
        <tr className="bg-slate-50">
          <th className={thBase + ' bg-red-50 text-red-700 !whitespace-normal leading-snug'}>Kategori</th>
          <th className={thBase + ' bg-red-50 text-red-700 !px-1'}>Skor</th>
          <th className={thBase + ' bg-red-50 text-red-700 !px-1'}>Bobot</th>
          <th className={thBase + ' bg-red-50 text-red-700 !px-1'}>B×S</th>
          <th className={thBase + ' bg-amber-50 text-amber-700 !whitespace-normal leading-snug'}>Kategori</th>
          <th className={thBase + ' bg-amber-50 text-amber-700 !px-1'}>Skor</th>
          <th className={thBase + ' bg-amber-50 text-amber-700 !px-1'}>Bobot</th>
          <th className={thBase + ' bg-amber-50 text-amber-700 !px-1'}>B×S</th>
          <th className={thBase + ' bg-blue-50 text-blue-700 !whitespace-normal leading-snug'}>Kategori</th>
          <th className={thBase + ' bg-blue-50 text-blue-700 !px-1'}>Skor</th>
          <th className={thBase + ' bg-blue-50 text-blue-700 !px-1'}>Bobot</th>
          <th className={thBase + ' bg-blue-50 text-blue-700 !px-1'}>B×S</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr><td colSpan={17} className="py-8 text-center text-muted-foreground text-sm">Belum ada data PDTT.</td></tr>
        ) : rows.map((e, i) => {
          const tRisiko = (e.skor_risiko_bawaan || 0) * (e.bobot_risiko_bawaan || 0);
          const tTemuan = (e.skor_temuan || 0) * (e.bobot_temuan || 0);
          const tKompleksitas = (e.skor_kompleksitas || 0) * (e.bobot_kompleksitas || 0);
          const inactive = e.is_active === 0;
          return (
            <>
              {i === firstInactive && <InactiveDivider key="divider" count={rows.length - firstInactive} />}
              <tr key={e.id} className={inactive ? 'bg-slate-50 text-slate-400' : 'hover:bg-slate-50 transition-colors'}>
                <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
                <td className={tdBase + ' !text-left font-medium !whitespace-normal break-words leading-snug py-2'}>
                  {e.name}
                  {!inactive && <PerubahanBadge note={e.catatan_perubahan} />}
                </td>
                <td className={tdBase + ' font-semibold'}>{e.ta || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-red-50/40') + ' !whitespace-normal break-words leading-snug py-1.5'}>{e.risiko_bawaan || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-red-50/40') + ' !px-1'}>{e.skor_risiko_bawaan ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-red-50/40') + ' !px-1'}>{e.bobot_risiko_bawaan ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-red-50/40 text-red-800') + ' !px-1 font-semibold'}>{tRisiko || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-amber-50/40') + ' !whitespace-normal break-words leading-snug py-1.5'}>{e.temuan_pemeriksaan || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-amber-50/40') + ' !px-1'}>{e.skor_temuan ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-amber-50/40') + ' !px-1'}>{e.bobot_temuan ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-amber-50/40 text-amber-800') + ' !px-1 font-semibold'}>{tTemuan || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/40') + ' !whitespace-normal break-words leading-snug py-1.5'}>{e.kompleksitas || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/40') + ' !px-1'}>{e.skor_kompleksitas ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/40') + ' !px-1'}>{e.bobot_kompleksitas ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-blue-50/40 text-blue-800') + ' !px-1 font-semibold'}>{tKompleksitas || '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-purple-100 font-bold text-purple-800 text-sm')}>{e.total_score ?? '-'}</td>
                <td className={tdBase + (inactive ? '' : ' bg-purple-100')}>
                  {e.category ? <Badge variant={BADGE_VARIANT[e.category] || 'outline'}>{e.category}</Badge>
                    : <span className="text-muted-foreground">-</span>}
                </td>
                <td className={tdBase}>
                  {inactive ? (
                    onEdit && <AktifkanBtn onClick={() => onEdit(e)} />
                  ) : (
                    <div className="flex items-center justify-center gap-1">
                      {onEditSkor && <SkorBtn onClick={() => onEditSkor(e)} />}
                      {onEdit && (
                        <button
                          onClick={() => onEdit(e)}
                          title="Ubah jenis/nama pemeriksaan"
                          className="p-1 rounded border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 transition-colors"
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                      )}
                      <HapusBtn onDelete={() => onDelete?.(e.jenis_pemeriksaan, e.id, e.name)} />
                    </div>
                  )}
                </td>
              </tr>
            </>
          );
        })}
      </tbody>
    </table>
  );
}

/* ── Tabel Semua — gabungan minimal ───────────────────────────── */
function TableSemua({ rows }) {
  // Group semua entitas berdasarkan kabupaten/kota dari nama pemeriksaan
  const grouped = {};
  for (const e of rows) {
    const region = findRegion(e.name);
    if (!grouped[region]) grouped[region] = { label: region, lkpd: 0, kinerja: 0, pdtt: 0 };
    const j = (e.jenis_pemeriksaan || '').toLowerCase();
    if (j === 'lkpd') grouped[region].lkpd++;
    else if (j === 'kinerja') grouped[region].kinerja++;
    else if (j === 'pdtt') grouped[region].pdtt++;
  }
  // Urutkan sesuai urutan REGIONS, sisanya di bawah
  const regionOrder = REGIONS.map((r) => r.label);
  const groupedRows = Object.values(grouped).sort(
    (a, b) => {
      const ia = regionOrder.indexOf(a.label);
      const ib = regionOrder.indexOf(b.label);
      if (ia === -1 && ib === -1) return a.label.localeCompare(b.label);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    }
  );

  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className={thBase}>No</th>
          <th className={thBase + ' !text-left min-w-[160px]'}>Entitas</th>
          <th className={thBase + ' bg-blue-50 text-blue-800 w-[90px]'}>LKPD</th>
          <th className={thBase + ' bg-emerald-50 text-emerald-800 w-[90px]'}>Kinerja</th>
          <th className={thBase + ' bg-orange-50 text-orange-800 w-[90px]'}>PDTT</th>
          <th className={thBase + ' bg-purple-100 text-purple-800 w-[120px]'}>Total Pemeriksaan</th>
        </tr>
      </thead>
      <tbody>
        {groupedRows.length === 0 ? (
          <tr><td colSpan={6} className="py-8 text-center text-muted-foreground text-sm">Belum ada data entitas.</td></tr>
        ) : groupedRows.map((g, i) => {
          const total = g.lkpd + g.kinerja + g.pdtt;
          return (
            <tr key={g.label} className="hover:bg-slate-50 transition-colors">
              <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
              <td className={tdBase + ' !text-left font-medium py-2'}>{g.label}</td>
              <td className={tdBase + ' bg-blue-50/40'}>
                {g.lkpd > 0 ? <span className="font-bold text-blue-700">{g.lkpd}</span> : <span className="text-slate-300">—</span>}
              </td>
              <td className={tdBase + ' bg-emerald-50/40'}>
                {g.kinerja > 0 ? <span className="font-bold text-emerald-700">{g.kinerja}</span> : <span className="text-slate-300">—</span>}
              </td>
              <td className={tdBase + ' bg-orange-50/40'}>
                {g.pdtt > 0 ? <span className="font-bold text-orange-700">{g.pdtt}</span> : <span className="text-slate-300">—</span>}
              </td>
              <td className={tdBase + ' bg-purple-100 font-bold text-purple-800 text-sm'}>{total}</td>
            </tr>
          );
        })}
        {groupedRows.length > 0 && (() => {
          const tL  = groupedRows.reduce((s, g) => s + g.lkpd,    0);
          const tK  = groupedRows.reduce((s, g) => s + g.kinerja,  0);
          const tP  = groupedRows.reduce((s, g) => s + g.pdtt,     0);
          return (
            <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
              <td className={tdBase} colSpan={2}>Total</td>
              <td className={tdBase + ' bg-blue-100 text-blue-800'}>{tL}</td>
              <td className={tdBase + ' bg-emerald-100 text-emerald-800'}>{tK}</td>
              <td className={tdBase + ' bg-orange-100 text-orange-800'}>{tP}</td>
              <td className={tdBase + ' bg-purple-200 text-purple-900'}>{tL + tK + tP}</td>
            </tr>
          );
        })()}
      </tbody>
    </table>
  );
}

/* ── Halaman Risiko (tab "Risiko") ────────────────────────────── */
export default function Risiko({ entities, ta = new Date().getFullYear(), onDelete, onAdd, onEdit, onEditSkor }) {
  const [filter, setFilter] = useState('Semua');

  const byTa = entities.filter((e) => Number(e.ta) === ta);
  const activeByTa   = byTa.filter((e) => e.is_active !== 0);
  const inactiveByTa = byTa.filter((e) => e.is_active === 0);

  const filterFn = (arr) => filter === 'Semua'
    ? arr
    : arr.filter((e) => (e.jenis_pemeriksaan || '').toLowerCase() === filter.toLowerCase());

  const visible         = filterFn(activeByTa);
  const visibleInactive = filterFn(inactiveByTa);
  // Aktif dulu, lalu nonaktif/dipindahkan di bawahnya (jangan dihapus dari tampilan)
  const merged = [...visible, ...visibleInactive];

  const emptyMsg = activeByTa.length === 0
    ? `Belum ada data entitas aktif untuk TA ${ta}.`
    : `Tidak ada entitas aktif dengan jenis "${filter}" untuk TA ${ta}.`;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-col gap-3 !space-y-0 py-1.5">
        <div className="flex items-center justify-between">
          <CardTitle>Data Entitas dan Risiko</CardTitle>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={onAdd}>+ Tambah Entitas</Button>
          </div>
        </div>
        <div className="flex gap-1">
          {JENIS.map((j) => (
            <button
              key={j}
              onClick={() => setFilter(j)}
              className={`px-3 py-1 rounded-md text-xs font-semibold border transition-colors ${
                filter === j
                  ? 'bg-[hsl(215,28%,17%)] text-white border-[hsl(215,28%,17%)]'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'
              }`}
            >
              {j}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 p-0 overflow-hidden">
        <div className="overflow-auto h-full">
          {merged.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground text-sm">{emptyMsg}</p>
          ) : filter === 'Semua' ? (
            <TableSemua rows={visible} onDelete={onDelete} />
          ) : filter.toUpperCase() === 'PDTT' ? (
            <TablePDTT rows={merged} onDelete={onDelete} onEdit={onEdit} onEditSkor={onEditSkor} />
          ) : filter.toUpperCase() === 'KINERJA' ? (
            <TableKinerja rows={merged} onDelete={onDelete} onEdit={onEdit} onEditSkor={onEditSkor} />
          ) : (
            <TableLKPD rows={merged} onDelete={onDelete} />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

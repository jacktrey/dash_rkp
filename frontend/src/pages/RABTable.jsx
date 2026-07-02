import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import RABRekap from './RABRekap';
import RABRekapKategori from './RABRekapKategori';
import RABRekapGabung from './RABRekapGabung';

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi',
  Tinggi: 'tinggi',
  Sedang: 'sedang',
  Rendah: 'rendah',
};

const thBase = 'px-2 py-2 text-center text-[11px] font-semibold whitespace-nowrap border border-slate-200';
const tdBase = 'px-2 py-1.5 text-center text-xs border border-slate-100 whitespace-nowrap';

const rupiah = (v) =>
  !v || Number(v) === 0
    ? '-'
    : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v));

function RABSubTable({ rows, onSelect, onEdit }) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-muted-foreground text-sm">Belum ada data entitas.</p>;
  }

  const grandTotal = rows.reduce((s, r) => s + Number(r.total_biaya || 0), 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className={thBase}>No</th>
            <th className={thBase + ' !text-left min-w-[220px]'}>Entitas</th>
            <th className={thBase + ' bg-purple-100 text-purple-800'}>Kategori</th>
            <th className={thBase + ' bg-amber-50 text-amber-800 min-w-[160px]'}>Total Biaya RAB</th>
            <th className={thBase}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.entity_type}-${r.id}`} className="hover:bg-slate-50 transition-colors">
              <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
              <td className={tdBase + ' !text-left font-medium whitespace-normal leading-snug py-2'}>
                <button
                  onClick={() => onSelect(r)}
                  className="text-left text-blue-700 hover:underline font-medium"
                >
                  {r.entity_name || '-'}
                </button>
                {r.nama_entitas && (
                  <p className="text-[11px] text-slate-500 font-normal mt-0.5">{r.nama_entitas}</p>
                )}
                {r.catatan_perubahan && (
                  <span
                    title={r.catatan_perubahan}
                    className="ml-2 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-300 cursor-help"
                  >
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    Diubah
                  </span>
                )}
              </td>
              <td className={tdBase + ' bg-purple-100'}>
                {r.category
                  ? <Badge variant={BADGE_VARIANT[r.category] || 'outline'}>{r.category}</Badge>
                  : <span className="text-muted-foreground">-</span>}
              </td>
              <td className={tdBase + ' bg-amber-50/30 text-right font-semibold text-amber-900'}>
                {rupiah(r.total_biaya)}
              </td>
              <td className={tdBase}>
                <div className="flex items-center justify-center gap-1">
                  <button
                    onClick={() => onSelect(r)}
                    className="text-blue-600 hover:text-white hover:bg-blue-600 border border-blue-200 hover:border-blue-600 rounded px-2 py-0.5 text-[11px] transition-colors"
                  >
                    Detail RAB
                  </button>
                  {onEdit && (
                    <button
                      onClick={() => onEdit(r)}
                      title="Edit nama / jenis pemeriksaan"
                      className="p-1 rounded border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
          <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-xs">
            <td className={tdBase} colSpan={3}>Total</td>
            <td className={tdBase + ' bg-amber-100 text-amber-900 text-right'}>{rupiah(grandTotal)}</td>
            <td className={tdBase} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1];

export default function RABTable({ rabs, ta = THIS_YEAR, onSelect, onMasterTarif }) {
  const [viewMode, setViewMode] = React.useState('list'); // 'list' | 'rekap' | 'kategori' | 'gabung'

  const sem1 = rabs.filter((r) => (r.entity_type || '').toLowerCase() === 'lkpd');
  const sem2 = rabs.filter((r) => ['kinerja', 'pdtt'].includes((r.entity_type || '').toLowerCase()));

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-3 py-1.5">
        <CardTitle>RAB (Rencana Anggaran Biaya)</CardTitle>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center border border-slate-300 rounded overflow-hidden text-xs font-semibold">
            {[
              { id: 'list',     label: 'Daftar' },
              { id: 'rekap',    label: 'Rekapitulasi' },
              { id: 'kategori', label: 'Rekap Kategori' },
              { id: 'gabung',   label: 'Rekap Gabung' },
            ].map((m, i) => (
              <button
                key={m.id}
                onClick={() => setViewMode(m.id)}
                className={`px-3 py-1.5 transition-colors ${i > 0 ? 'border-l border-slate-300' : ''} ${
                  viewMode === m.id
                    ? 'bg-[hsl(215,28%,17%)] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {onMasterTarif && (
            <button
              onClick={onMasterTarif}
              className="text-xs font-medium border border-slate-300 rounded px-3 py-1.5 text-slate-600 hover:text-slate-900 hover:border-slate-500 transition-colors"
            >
              Master Tarif
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className={`flex-1 min-h-0 p-0 ${viewMode === 'list' ? 'overflow-auto pb-6' : 'overflow-hidden'}`}>

        {viewMode === 'rekap' ? (
          <div className="h-full overflow-auto">
            <div className="px-3 pt-2 pb-4">
              <RABRekap ta={ta} />
            </div>
          </div>
        ) : viewMode === 'kategori' ? (
          <div className="h-full overflow-auto">
            <div className="px-3 pt-2 pb-4">
              <RABRekapKategori ta={ta} />
            </div>
          </div>
        ) : viewMode === 'gabung' ? (
          <div className="h-full overflow-auto">
            <div className="px-3 pt-2 pb-4">
              <RABRekapGabung ta={ta} />
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 pt-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
                  Semester I — LKPD
                </span>
                <span className="text-xs text-slate-400">{sem1.length} Obyek Pemeriksaan</span>
              </div>
              <RABSubTable rows={sem1} onSelect={onSelect} />
            </div>

            <div className="my-5 mx-4 border-t-2 border-dashed border-slate-200" />

            <div className="px-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
                  Semester II — Kinerja &amp; PDTT
                </span>
                <span className="text-xs text-slate-400">{sem2.length} Obyek Pemeriksaan</span>
              </div>
              <RABSubTable rows={sem2} onSelect={onSelect} />
            </div>
          </>
        )}

      </CardContent>
    </Card>
  );
}

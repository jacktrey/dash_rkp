import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi',
  Tinggi: 'tinggi',
  Sedang: 'sedang',
  Rendah: 'rendah',
};

const thBase = 'px-2 py-2 text-center text-[11px] font-semibold whitespace-nowrap border border-slate-200';
const tdBase = 'px-2 py-1.5 text-center text-xs border border-slate-100 whitespace-nowrap';

function MandaysTable({ rows, onDelete }) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-muted-foreground text-sm">Belum ada data.</p>;
  }

  const sumManMin = rows.reduce((s, r) => s + (r.man_min || 0), 0);
  const sumManMax = rows.reduce((s, r) => s + (r.man_max || 0), 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className={thBase} rowSpan={2}>No</th>
            <th className={thBase + ' !text-left min-w-[220px]'} rowSpan={2}>Entitas</th>
            <th className={thBase + ' bg-purple-100 text-purple-800'} rowSpan={2}>Kategori</th>
            <th className={thBase + ' bg-teal-50 text-teal-800'} colSpan={2}>Man</th>
            <th className={thBase + ' bg-indigo-50 text-indigo-800'} colSpan={2}>Days</th>
            <th className={thBase + ' bg-violet-50 text-violet-800'} colSpan={2}>Mandays</th>
            <th className={thBase} rowSpan={2}>Aksi</th>
          </tr>
          <tr className="bg-slate-50">
            <th className={thBase + ' bg-teal-50 text-teal-700'}>Min</th>
            <th className={thBase + ' bg-teal-50 text-teal-700'}>Maks</th>
            <th className={thBase + ' bg-indigo-50 text-indigo-700'}>Min</th>
            <th className={thBase + ' bg-indigo-50 text-indigo-700'}>Maks</th>
            <th className={thBase + ' bg-violet-50 text-violet-700'}>Min</th>
            <th className={thBase + ' bg-violet-50 text-violet-700'}>Maks</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.entity_type}-${r.entity_id ?? r.id}`} className="hover:bg-slate-50 transition-colors">
              <td className={tdBase + ' text-muted-foreground'}>{i + 1}</td>
              <td className={tdBase + ' !text-left font-medium whitespace-normal leading-snug py-2'}>
                {r.entity_name || '-'}
                {r.is_computed && (
                  <span
                    title="Belum pernah diisi manual — nilai Man/Days dihitung otomatis dari kategori"
                    className="ml-1 inline-flex shrink-0 items-center px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[9px] font-semibold align-middle cursor-help whitespace-nowrap"
                  >
                    Otomatis
                  </span>
                )}
              </td>
              <td className={tdBase + ' bg-purple-100'}>
                {r.category
                  ? <Badge variant={BADGE_VARIANT[r.category] || 'outline'}>{r.category}</Badge>
                  : <span className="text-muted-foreground">-</span>}
              </td>
              <td className={tdBase + ' bg-teal-50/30'}>{r.man_min}</td>
              <td className={tdBase + ' bg-teal-50/30'}>{r.man_max}</td>
              <td className={tdBase + ' bg-indigo-50/30'}>{r.days_min}</td>
              <td className={tdBase + ' bg-indigo-50/30'}>{r.days_max}</td>
              <td className={tdBase + ' bg-violet-50/30 font-semibold text-violet-800'}>
                {(r.man_min || 0) * (r.days_min || 0)}
              </td>
              <td className={tdBase + ' bg-violet-50/30 font-semibold text-violet-800'}>
                {(r.man_max || 0) * (r.days_max || 0)}
              </td>
              <td className={tdBase}>
                {r.id != null && (
                  <button
                    onClick={() => onDelete?.(r.entity_type, r.id)}
                    className="text-rose-500 hover:text-white hover:bg-rose-500 border border-rose-200 hover:border-rose-500 rounded px-2 py-0.5 text-[11px] transition-colors"
                  >
                    Hapus
                  </button>
                )}
              </td>
            </tr>
          ))}
          {/* Baris total Man */}
          <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-xs">
            <td className={tdBase} colSpan={3}>Total Man</td>
            <td className={tdBase + ' bg-teal-100 text-teal-900'}>{sumManMin}</td>
            <td className={tdBase + ' bg-teal-100 text-teal-900'}>{sumManMax}</td>
            <td className={tdBase} colSpan={5}></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function RiskTable({ risks, onDelete }) {
  const sem1 = risks.filter((r) => (r.entity_type || '').toLowerCase() === 'lkpd');
  const sem2 = risks.filter((r) => ['kinerja', 'pdtt'].includes((r.entity_type || '').toLowerCase()));

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between py-3">
        <CardTitle>Mandays</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 overflow-auto p-0 pb-6">

        {/* Semester I — LKPD */}
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
              Semester I — LKPD
            </span>
            <span className="text-xs text-slate-400">{sem1.length} Obyek Pemeriksaan</span>
          </div>
          <MandaysTable rows={sem1} onDelete={onDelete} />
        </div>

        <div className="my-5 mx-4 border-t-2 border-dashed border-slate-200" />

        {/* Semester II — Kinerja & PDTT */}
        <div className="px-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
              Semester II — Kinerja &amp; PDTT
            </span>
            <span className="text-xs text-slate-400">{sem2.length} Obyek Pemeriksaan</span>
          </div>
          <MandaysTable rows={sem2} onDelete={onDelete} />
        </div>

      </CardContent>
    </Card>
  );
}

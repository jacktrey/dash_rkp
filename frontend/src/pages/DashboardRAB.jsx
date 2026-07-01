import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid,
  PieChart, Pie, Legend,
} from 'recharts';
import MapGrafik from './MapGrafik';

const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1];

const PHASE_META = {
  '051': { label: 'Perencanaan',         short: '051',  color: '#6366f1' },
  '052': { label: 'Interim/Pendahuluan', short: '052',  color: '#3b82f6' },
  '053': { label: 'Terinci',             short: '053',  color: '#f59e0b' },
  '054': { label: 'Pelaporan',           short: '054',  color: '#10b981' },
};

const ENTITY_COLOR = { lkpd: '#3b82f6', kinerja: '#10b981', pdtt: '#f59e0b' };
const ENTITY_LABEL = { lkpd: 'LKPD (Sem I)', kinerja: 'Kinerja (Sem II)', pdtt: 'PDTT (Sem II)' };

function fmtRp(v) {
  if (!v || Number(v) === 0) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Number(v));
}

function fmtShort(v) {
  const n = Number(v) || 0;
  if (n === 0) return 'Rp 0';
  if (n >= 1_000_000_000) {
    return `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n / 1_000_000_000)} M`;
  }
  if (n >= 1_000_000) {
    return `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n / 1_000_000)} jt`;
  }
  return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
}

function StatCard({ label, sub, value, valueFull, color, bgClass, textClass }) {
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${bgClass}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide ${textClass}`}>{label}</p>
      {sub && <p className={`text-xs mt-0.5 opacity-70 ${textClass}`}>{sub}</p>}
      <p className={`text-2xl font-bold mt-2 ${textClass}`}>{value}</p>
      {valueFull && <p className={`text-xs mt-1 opacity-60 ${textClass}`}>{valueFull}</p>}
    </div>
  );
}

function CustomTooltipRp({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs max-w-[260px]">
      <p className="font-semibold text-slate-700 mb-1 leading-snug">{d?.fullName ?? d?.name}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {fmtRp(p.value)}</p>
      ))}
    </div>
  );
}

export default function DashboardRAB({ risks = [], entities = [] }) {
  const [ta, setTa] = useState(THIS_YEAR);
  const [rabs, setRabs]         = useState([]);
  const [stats, setStats]       = useState(null);
  const [rekap, setRekap]       = useState(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/rab?ta=${ta}`).then((r) => r.json()),
      fetch(`/api/rab/dashboard-stats?ta=${ta}`).then((r) => r.json()),
      fetch(`/api/rab/rekap-totals?ta=${ta}`).then((r) => r.json()),
    ]).then(([rabData, statsData, rekapData]) => {
      setRabs(Array.isArray(rabData) ? rabData : []);
      setStats(statsData);
      setRekap(rekapData);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [ta]);

  // --- derived values ---
  const grandTotal  = rabs.reduce((s, r) => s + Number(r.total_biaya || 0), 0);
  const sem1        = rabs.filter((r) => r.entity_type === 'lkpd');
  const sem2        = rabs.filter((r) => ['kinerja', 'pdtt'].includes(r.entity_type));
  const phaseTotals = stats?.phaseTotals ?? {};
  // Penginapan dari rekap-totals (sama dengan footer Rekapitulasi)
  const p30_052  = rekap?.p052?.penginapan_30 ?? 0;
  const p30_053  = rekap?.p053?.penginapan_30 ?? 0;
  const stay_052 = rekap?.p052?.stay ?? 0;
  const stay_053 = rekap?.p053?.stay ?? 0;

  // Entity bar chart data
  const entityChartData = [...rabs]
    .filter((r) => Number(r.total_biaya) > 0)
    .sort((a, b) => Number(b.total_biaya) - Number(a.total_biaya))
    .map((r) => ({
      fullName: r.entity_name,
      name:     (r.entity_name ?? '').length > 30
                  ? (r.entity_name ?? '').substring(0, 28) + '…'
                  : (r.entity_name ?? ''),
      total: Number(r.total_biaya),
      type:  r.entity_type,
    }));

  // Phase pie chart data
  const pieData = Object.entries(PHASE_META)
    .map(([code, meta]) => ({ name: `${code} — ${meta.label}`, phase: code, value: phaseTotals[code] ?? 0 }))
    .filter((d) => d.value > 0);

  // Mandays stats
  const mandaysAll = risks.filter((r) => r.man_max > 0 || r.days_max > 0);
  const avgMan  = mandaysAll.length ? Math.round(mandaysAll.reduce((s, r) => s + (r.man_max ?? 0), 0) / mandaysAll.length) : 0;
  const avgDays = mandaysAll.length ? Math.round(mandaysAll.reduce((s, r) => s + (r.days_max ?? 0), 0) / mandaysAll.length) : 0;
  const totalMandays = mandaysAll.reduce((s, r) => s + (r.man_max ?? 0) * (r.days_max ?? 0), 0);

  const chartHeight = Math.max(300, entityChartData.length * 30 + 60);

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-screen-2xl mx-auto py-4 px-2 space-y-4 pb-8">

        {/* Header row */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">Dashboard Anggaran Pemeriksaan</h2>
            <p className="text-xs text-slate-500 mt-0.5">Rekap RAB BPK Perwakilan Provinsi NTB</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 font-medium">TA:</span>
            {YEAR_OPTIONS.map((y) => (
              <button
                key={y}
                onClick={() => setTa(y)}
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
        </div>

        {/* Grand total banner */}
        <div className="bg-gradient-to-r from-[hsl(215,28%,17%)] to-[hsl(215,28%,25%)] rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-slate-300">Total Anggaran RAB {ta}</p>
              <p className="text-4xl font-bold mt-1 tracking-tight">{loading ? '…' : fmtShort(grandTotal)}</p>
              <p className="text-xs text-slate-400 mt-1">{fmtRp(grandTotal)}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm text-blue-300 font-semibold">{sem1.length} Entitas Semester I</p>
              <p className="text-sm text-emerald-300 font-semibold">{sem2.length} Entitas Semester II</p>
              <p className="text-xs text-slate-400">{rabs.length} total obrik</p>
            </div>
          </div>
        </div>

        {/* 4 Phase cards */}
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(PHASE_META).map(([code, meta]) => {
            const total = phaseTotals[code] ?? 0;
            const pct   = grandTotal > 0 ? (total / grandTotal * 100) : 0;
            return (
              <div key={code} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: meta.color }} />
                  <span className="text-xs font-bold text-slate-400 tracking-widest">{code}</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide mb-3">{meta.label}</p>
                <p className="text-2xl font-bold text-slate-800 leading-none">{loading ? '…' : fmtShort(total)}</p>
                <p className="text-[11px] text-slate-400 mt-1">{fmtRp(total)}</p>
                <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct.toFixed(1)}%`, background: meta.color }}
                  />
                </div>
                <p className="text-right text-[11px] text-slate-400 mt-0.5">{pct.toFixed(1)}%</p>
              </div>
            );
          })}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-5 gap-3">
          {/* Horizontal bar: biaya per entitas */}
          <div className="col-span-3 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-1">Biaya per Entitas</h3>
            <p className="text-xs text-slate-400 mb-3">diurutkan dari terbesar</p>
            {entityChartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">Belum ada data RAB.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={chartHeight}>
                  <BarChart data={entityChartData} layout="vertical" margin={{ left: 0, right: 40, top: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => fmtShort(v)}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={170}
                      tick={{ fontSize: 10, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltipRp />} cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="total" name="Total Biaya" radius={[0, 4, 4, 0]} maxBarSize={18}>
                      {entityChartData.map((e, i) => (
                        <Cell key={i} fill={ENTITY_COLOR[e.type] ?? '#64748b'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
                  {Object.entries(ENTITY_LABEL).map(([type, label]) => (
                    <span key={type} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="w-3 h-2 rounded-sm inline-block" style={{ background: ENTITY_COLOR[type] }} />
                      {label}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Pie: phase distribution */}
          <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-1">Distribusi per Fase</h3>
            <p className="text-xs text-slate-400 mb-2">proporsi anggaran per komponen</p>
            {pieData.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">Belum ada data.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="42%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    label={({ phase, value }) => `${phase} ${(value / grandTotal * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={PHASE_META[entry.phase]?.color ?? '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => [fmtRp(v), 'Total']}
                    contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }}
                  />
                  <Legend
                    iconSize={10}
                    wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                    formatter={(value) => value.length > 22 ? value.substring(0, 22) + '…' : value}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Penginapan cards — 052 dan 053, masing-masing 30% dan Stay */}
        <div className="grid grid-cols-2 gap-3">
          {/* 052 */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-2">
              Biaya Penginapan — 052 Interim/Pendahuluan
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-blue-500 mb-1">Uang Penginapan (30%)</p>
                <p className="text-xl font-bold text-blue-800">{loading ? '…' : fmtShort(p30_052)}</p>
                <p className="text-[11px] text-blue-400 mt-0.5">{fmtRp(p30_052)}</p>
              </div>
              <div>
                <p className="text-[11px] text-blue-500 mb-1">Biaya Hotel (Stay)</p>
                <p className="text-xl font-bold text-blue-900">{loading ? '…' : fmtShort(stay_052)}</p>
                <p className="text-[11px] text-blue-400 mt-0.5">{fmtRp(stay_052)}</p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-blue-200 flex justify-between items-center">
              <span className="text-[11px] text-blue-500">Total 052</span>
              <span className="text-sm font-bold text-blue-900">{fmtShort(p30_052 + stay_052)}</span>
            </div>
          </div>

          {/* 053 */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-2">
              Biaya Penginapan — 053 Terinci
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-amber-500 mb-1">Uang Penginapan (30%)</p>
                <p className="text-xl font-bold text-amber-800">{loading ? '…' : fmtShort(p30_053)}</p>
                <p className="text-[11px] text-amber-400 mt-0.5">{fmtRp(p30_053)}</p>
              </div>
              <div>
                <p className="text-[11px] text-amber-500 mb-1">Biaya Hotel (Stay)</p>
                <p className="text-xl font-bold text-amber-900">{loading ? '…' : fmtShort(stay_053)}</p>
                <p className="text-[11px] text-amber-400 mt-0.5">{fmtRp(stay_053)}</p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-amber-200 flex justify-between items-center">
              <span className="text-[11px] text-amber-500">Total 053</span>
              <span className="text-sm font-bold text-amber-900">{fmtShort(p30_053 + stay_053)}</span>
            </div>
          </div>
        </div>

        {/* Mandays chart + Peta side-by-side */}
        <div className="grid grid-cols-5 gap-3 items-start">

          {/* Mandays bar chart — col 1-2 */}
          <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-700">Mandays per Entitas</h3>
              <p className="text-xs text-slate-400">total man-days (pemeriksa × hari maks)</p>
            </div>
            {mandaysAll.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">Belum ada data mandays.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={Math.max(280, mandaysAll.length * 30 + 40)}>
                  <BarChart
                    data={[...mandaysAll]
                      .map((r) => ({
                        fullName: r.entity_name || `${r.entity_type}-${r.entity_id}`,
                        name:     (r.entity_name || `${r.entity_type}-${r.entity_id}`).length > 28
                                    ? (r.entity_name || `${r.entity_type}-${r.entity_id}`).substring(0, 26) + '…'
                                    : (r.entity_name || `${r.entity_type}-${r.entity_id}`),
                        md:    (r.man_max ?? 0) * (r.days_max ?? 0),
                        orang: r.man_max ?? 0,
                        hari:  r.days_max ?? 0,
                        type:  r.entity_type,
                      }))
                      .sort((a, b) => b.md - a.md)}
                    layout="vertical"
                    margin={{ left: 0, right: 40, top: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category" dataKey="name" width={185}
                      tick={{ fontSize: 9, fill: '#475569' }} axisLine={false} tickLine={false} interval={0}
                    />
                    <Tooltip
                      contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }}
                      wrapperStyle={{ zIndex: 50 }}
                      allowEscapeViewBox={{ x: false, y: true }}
                      formatter={(v, name, props) => {
                        const d = props.payload;
                        return [`${d.md} MD (${d.orang} org × ${d.hari} hari)`, d.fullName];
                      }}
                      labelFormatter={() => ''}
                    />
                    <Bar dataKey="md" name="Man-Days" radius={[0, 4, 4, 0]} maxBarSize={14}>
                      {[...mandaysAll]
                        .map((r) => ({ ...r, md: (r.man_max ?? 0) * (r.days_max ?? 0) }))
                        .sort((a, b) => b.md - a.md)
                        .map((e, i) => <Cell key={i} fill={ENTITY_COLOR[e.entity_type] ?? '#64748b'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 pt-2 border-t border-slate-100">
                  {Object.entries(ENTITY_LABEL).map(([type, label]) => (
                    <span key={type} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="w-3 h-2 rounded-sm inline-block" style={{ background: ENTITY_COLOR[type] }} />
                      {label}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Peta Sebaran Entitas — col 3-5 */}
          <div className="col-span-3 bg-white rounded-xl border border-slate-200 p-3 shadow-sm"
               style={{ height: Math.max(400, mandaysAll.length * 30 + 120) }}>
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Sebaran Entitas NTB</h3>
            <div style={{ height: 'calc(100% - 2rem)' }}>
              <MapGrafik entities={entities} />
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

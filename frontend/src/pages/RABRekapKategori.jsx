import { useEffect, useState } from 'react';

const PHASES = [
  { code: '051', label: '051 - PERENCANAAN',          akunList: ['521219', '522151', '524111'] },
  { code: '052', label: '052 - INTERIM/PENDAHULUAN',  akunList: ['521219', '522191', '524111'] },
  { code: '053', label: '053 - TERINCI',              akunList: ['521219', '522191', '524111'] },
  { code: '054', label: '054 - PELAPORAN',            akunList: ['521219', '522151', '524114'] },
];

const ALL_COLS = PHASES.flatMap((p) => p.akunList.map((a) => ({ phase: p.code, akun: a })));
const TOTAL_COLS = ALL_COLS.length; // 12
const FIXED_COLS = 4; // NO | JENIS | ENTITAS | JML OUTPUT
const JENIS_LABEL = { lkpd: 'Keuangan', kinerja: 'Kinerja', pdtt: 'PDTT' };

const fmt = (v) =>
  !v || v === 0
    ? '-'
    : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(v);

function cellVal(row, phase, akun) {
  return row?.data?.[phase]?.[akun] ?? 0;
}

function phaseSum(row, phaseCode) {
  const p = PHASES.find((x) => x.code === phaseCode);
  return p ? p.akunList.reduce((s, a) => s + cellVal(row, phaseCode, a), 0) : 0;
}

function rowTotal(row) {
  return PHASES.reduce((s, p) => s + phaseSum(row, p.code), 0);
}

function sumRows(rows) {
  const data = {};
  PHASES.forEach((p) => {
    data[p.code] = {};
    p.akunList.forEach((a) => {
      data[p.code][a] = rows.reduce((s, r) => s + cellVal(r, p.code, a), 0);
    });
  });
  return { data };
}

// ── Styles ──────────────────────────────────────────────────────────
const thH1 = 'px-2 py-2 border border-[hsl(215,28%,12%)] text-center text-[11px] font-bold bg-[hsl(215,28%,17%)] text-white whitespace-nowrap';
const thH2 = 'px-2 py-1.5 border border-[hsl(215,28%,12%)] text-center text-[11px] font-semibold bg-[hsl(215,28%,22%)] text-white';
const tdFix = 'px-2 py-1 border border-slate-200 text-[11px]';
const tdNum = 'px-2 py-1 border border-slate-200 text-[11px] text-right tabular-nums';

export default function RABRekapKategori({ ta }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/rab/rekap-kategori?ta=${ta}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [ta]);

  if (loading) return <p className="p-8 text-sm text-slate-400 text-center">Memuat data...</p>;
  if (!data.length) return <p className="p-8 text-sm text-slate-400 text-center">Belum ada data RAB.</p>;

  const sem1 = data.filter((d) => d.entity_type === 'lkpd');
  const sem2 = data.filter((d) => ['kinerja', 'pdtt'].includes(d.entity_type));
  const colSpanAll = FIXED_COLS + TOTAL_COLS + 1; // +1 untuk JUMLAH

  function dataRows(rows, startNo) {
    return rows.map((row, i) => (
      <tr key={`${row.entity_type}-${row.entity_id}`} className="hover:bg-blue-50/40 transition-colors">
        <td className={tdFix + ' text-center text-slate-500'}>{startNo + i}</td>
        <td className={tdFix}>{JENIS_LABEL[row.entity_type] ?? '-'}</td>
        <td className={tdFix + ' font-medium min-w-[200px]'}>{row.entity_name}</td>
        <td className={tdFix + ' text-center'}>1</td>
        {ALL_COLS.map(({ phase, akun }) => (
          <td key={`${phase}_${akun}`} className={tdNum}>
            {fmt(cellVal(row, phase, akun))}
          </td>
        ))}
        <td className={tdNum + ' font-semibold text-slate-800'}>{fmt(rowTotal(row))}</td>
      </tr>
    ));
  }

  function subtotalRow(rows, label, colorCls) {
    const sum = sumRows(rows);
    return (
      <tr className={colorCls}>
        <td colSpan={FIXED_COLS} className="px-3 py-1.5 border border-current/30 text-[11px] font-bold">{label}</td>
        {ALL_COLS.map(({ phase, akun }) => (
          <td key={`${phase}_${akun}`} className="px-2 py-1.5 border border-current/30 text-[11px] text-right font-bold tabular-nums">
            {fmt(cellVal(sum, phase, akun))}
          </td>
        ))}
        <td className="px-2 py-1.5 border border-current/30 text-[11px] text-right font-bold tabular-nums">
          {fmt(rowTotal(sum))}
        </td>
      </tr>
    );
  }

  const grandSum = sumRows(data);

  return (
    <table className="border-collapse text-xs" style={{ minWidth: '1300px', width: '100%' }}>
        <thead>
          <tr>
            <th className={thH1} rowSpan={2} style={{ width: 36 }}>NO</th>
            <th className={thH1} rowSpan={2} style={{ width: 80 }}>JENIS<br />PEMERIKSAAN</th>
            <th className={thH1 + ' min-w-[200px]'} rowSpan={2}>ENTITAS/OBYEK PEMERIKSAAN</th>
            <th className={thH1} rowSpan={2} style={{ width: 52 }}>JML<br />OUTPUT</th>
            {PHASES.map((p) => (
              <th key={p.code} className={thH1} colSpan={p.akunList.length}>
                {p.label}
              </th>
            ))}
            <th className={thH1} rowSpan={2} style={{ minWidth: 110 }}>JUMLAH</th>
          </tr>
          <tr>
            {ALL_COLS.map(({ phase, akun }) => (
              <th key={`${phase}_${akun}`} className={thH2} style={{ minWidth: 90 }}>{akun}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Semester I */}
          <tr className="bg-blue-700 text-white">
            <td colSpan={colSpanAll} className="px-3 py-1.5 text-xs font-bold tracking-wide border border-blue-600">
              SEMESTER I
            </td>
          </tr>
          {dataRows(sem1, 1)}
          {subtotalRow(sem1, `Jumlah Semester I (${sem1.length} entitas)`, 'bg-blue-100 text-blue-900')}

          {/* Semester II */}
          <tr className="bg-emerald-700 text-white">
            <td colSpan={colSpanAll} className="px-3 py-1.5 text-xs font-bold tracking-wide border border-emerald-600">
              SEMESTER II
            </td>
          </tr>
          {dataRows(sem2, sem1.length + 1)}
          {subtotalRow(sem2, `Jumlah Semester II (${sem2.length} entitas)`, 'bg-emerald-100 text-emerald-900')}

          {/* Grand total */}
          <tr className="bg-[hsl(215,28%,17%)] text-white text-[11px] font-bold">
            <td colSpan={FIXED_COLS} className="px-3 py-2 border border-[hsl(215,28%,12%)] text-right">
              Grand Total ({data.length} entitas)
            </td>
            {ALL_COLS.map(({ phase, akun }) => (
              <td key={`${phase}_${akun}`} className="px-2 py-2 border border-[hsl(215,28%,12%)] text-right tabular-nums">
                {fmt(cellVal(grandSum, phase, akun))}
              </td>
            ))}
            <td className="px-2 py-2 border border-slate-600 text-right tabular-nums">
              {fmt(rowTotal(grandSum))}
            </td>
          </tr>
        </tbody>
    </table>
  );
}

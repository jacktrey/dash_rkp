import { useEffect, useState } from 'react';

const fmt = (v) =>
  !v || v === 0
    ? '-'
    : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(v);

const OUTPUT_PREFIX = '1043.FAF';

function buildDisplay(rows, totalEntities) {
  const outputCode = rows.find((r) => r.output_code)?.output_code ?? 'U25';
  const kodeBase   = `${OUTPUT_PREFIX}.${outputCode}`;

  const items    = rows.filter((r) => r.row_type === 'item' || r.row_type === 'group_item');
  const grandTotal = items.reduce((s, r) => s + (r.val?.total ?? 0), 0);

  const phaseTotal = (pc) =>
    items.filter((r) => r.phase_code === pc).reduce((s, r) => s + (r.val?.total ?? 0), 0);

  const akunTotal = (pc, ac) =>
    items.filter((r) => r.phase_code === pc && r.akun_code === ac)
         .reduce((s, r) => s + (r.val?.total ?? 0), 0);

  const display = [
    { type: 'L0', kode: '1043',       uraian: 'Pemeriksaan Keuangan Negara dan Pemantauaan Penyelesaian Ganti Kerugian Negara', jumlah: grandTotal },
    { type: 'L1', kode: OUTPUT_PREFIX, uraian: 'Pemeriksaan Keuangan Negara [Base Line]', jumlah: grandTotal },
    { type: 'L2', kode: kodeBase,      uraian: 'LHP BPK Perwakilan Provinsi NTB', volume: totalEntities, satuan: 'LHP', jumlah: grandTotal },
  ];

  const seenPhase = new Set();
  const seenAkun  = new Set();

  for (const r of rows) {
    const pc = r.phase_code;
    const ac = r.akun_code;

    if (r.row_type === 'phase' && pc && !seenPhase.has(pc)) {
      seenPhase.add(pc);
      display.push({
        type:   'phase',
        kode:   `${kodeBase}.${pc}`,
        uraian: r.phase_label,
        jumlah: phaseTotal(pc),
      });

    } else if (r.row_type === 'akun' && pc && ac) {
      const key = `${pc}.${ac}`;
      if (!seenAkun.has(key)) {
        seenAkun.add(key);
        const jumlah     = akunTotal(pc, ac);
        const akunItems  = items.filter((x) => x.phase_code === pc && x.akun_code === ac);
        const entCount   = Math.max(...akunItems.map((x) => x.val?.entity_count ?? 0), 0);
        // Hilangkan prefix "Akun " untuk label ringkasan
        const belanja    = (r.akun_label ?? '').replace(/^Akun\s+/i, '');

        display.push({
          type:   'akun',
          kode:   `${kodeBase}.${pc}.${ac}`,
          uraian: r.akun_label,
          jumlah,
        });

        // Satu baris ringkasan menggantikan semua item di bawah akun ini
        display.push({
          type:   'item',
          uraian: `${belanja} Tim Pemeriksaan LKPD, Kinerja dan PDTT`,
          sat:    'Paket',
          volume: entCount || null,
          harga:  entCount > 0 ? jumlah / entCount : null,
          jumlah,
        });
      }
    }
    // group / subgroup / item individual tidak ditampilkan — sudah diringkas di atas
  }

  return display;
}

// ── Styles ──────────────────────────────────────────────────────────────────
const th = 'px-2 py-2 text-[11px] font-bold border border-[hsl(215,28%,12%)] bg-[hsl(215,28%,17%)] text-white whitespace-nowrap text-center';
const tdBorder = 'border border-slate-200';
const tdBorderDark = 'border border-slate-500';

export default function RABRekapGabung({ ta }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/rab/rekap-gabung?ta=${ta}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [ta]);

  if (loading) return <p className="p-8 text-sm text-slate-400 text-center">Memuat data...</p>;
  if (!data?.rows?.length) return <p className="p-8 text-sm text-slate-400 text-center">Belum ada data.</p>;

  const display = buildDisplay(data.rows, data.total_entities);

  return (
    <table className="border-collapse text-xs" style={{ minWidth: '960px', width: '100%' }}>
      <thead>
        <tr>
          <th className={th} style={{ width: 200 }}>KODE</th>
          <th className={th + ' !text-left'} style={{ minWidth: 320 }}>URAIAN</th>
          <th className={th} style={{ width: 70 }}>VOLUME</th>
          <th className={th} style={{ width: 65 }}>SATUAN</th>
          <th className={th} style={{ width: 130 }}>HARGA SATUAN</th>
          <th className={th} style={{ width: 130 }}>JUMLAH</th>
        </tr>
      </thead>
      <tbody>
        {display.map((row, i) => {
          /* ── Level 0 : 1043 ── */
          if (row.type === 'L0') return (
            <tr key={i} className="bg-slate-800 text-white font-bold text-[11px]">
              <td className={`px-2 py-1.5 ${tdBorderDark} font-mono`}>{row.kode}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`}>{row.uraian}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`} colSpan={3} />
              <td className={`px-2 py-1.5 ${tdBorderDark} text-right`}>{fmt(row.jumlah)}</td>
            </tr>
          );

          /* ── Level 1 : 1043.FAF ── */
          if (row.type === 'L1') return (
            <tr key={i} className="bg-emerald-800 text-white font-bold text-[11px]">
              <td className={`px-2 py-1.5 ${tdBorderDark} font-mono text-emerald-200`}>{row.kode}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`}>{row.uraian}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`} colSpan={3} />
              <td className={`px-2 py-1.5 ${tdBorderDark} text-right`}>{fmt(row.jumlah)}</td>
            </tr>
          );

          /* ── Level 2 : 1043.FAF.U25 ── */
          if (row.type === 'L2') return (
            <tr key={i} className="bg-red-700 text-white font-bold text-[11px]">
              <td className={`px-2 py-1.5 ${tdBorderDark} font-mono text-red-200`}>{row.kode}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`}>{row.uraian}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark} text-center`}>{row.volume}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark} text-center`}>{row.satuan}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`} />
              <td className={`px-2 py-1.5 ${tdBorderDark} text-right`}>{fmt(row.jumlah)}</td>
            </tr>
          );

          /* ── Phase : 1043.FAF.U25.051 ── */
          if (row.type === 'phase') return (
            <tr key={i} className="bg-[hsl(215,28%,17%)] text-white font-bold text-[11px]">
              <td className={`px-2 py-1.5 ${tdBorderDark} font-mono text-[10px]`}>{row.kode}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`}>{row.uraian}</td>
              <td className={`px-2 py-1.5 ${tdBorderDark}`} colSpan={3} />
              <td className={`px-2 py-1.5 ${tdBorderDark} text-right`}>{fmt(row.jumlah)}</td>
            </tr>
          );

          /* ── Akun : 1043.FAF.U25.051.521219 ── */
          if (row.type === 'akun') return (
            <tr key={i} className="bg-slate-100 font-semibold text-[11px]">
              <td className={`px-2 py-1 ${tdBorder} font-mono text-[10px] text-[hsl(215,28%,25%)]`}>{row.kode}</td>
              <td className={`px-2 py-1 ${tdBorder} text-slate-800`}>{row.uraian}</td>
              <td className={`px-2 py-1 ${tdBorder}`} colSpan={3} />
              <td className={`px-2 py-1 ${tdBorder} text-right text-[hsl(215,28%,25%)]`}>{fmt(row.jumlah)}</td>
            </tr>
          );

          /* ── Item ── */
          return (
            <tr key={i} className="bg-white hover:bg-blue-50/30 text-[11px]">
              <td className={`${tdBorder}`} />
              <td className={`px-6 py-0.5 ${tdBorder} text-slate-700`}>{row.uraian}</td>
              <td className={`px-2 py-0.5 ${tdBorder} text-center tabular-nums`}>
                {row.volume ? fmt(row.volume) : ''}
              </td>
              <td className={`px-2 py-0.5 ${tdBorder} text-center`}>{row.sat || ''}</td>
              <td className={`px-2 py-0.5 ${tdBorder} text-right tabular-nums`}>
                {row.harga ? fmt(row.harga) : ''}
              </td>
              <td className={`px-2 py-0.5 ${tdBorder} text-right tabular-nums`}>
                {fmt(row.jumlah)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

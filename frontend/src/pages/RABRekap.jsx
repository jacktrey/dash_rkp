import { useEffect, useState } from 'react';

// ── Constants ─────────────────────────────────────────────────────────────────

const ROLES = ['PJ', 'WPJ', 'PT', 'KT', 'KST', 'AT'];

const ROLE_LABEL = {
  PJ:  'Penanggung Jawab',
  WPJ: 'Wakil PJ',
  PT:  'Pengendali Teknis',
  KT:  'Ketua Tim',
  KST: 'Ketua Subtim',
  AT:  'Anggota Tim',
};

function extractRole(uraian) {
  if (!uraian) return null;
  if (uraian === 'Penanggung Jawab') return 'PJ';
  if (uraian.startsWith('Wakil Penanggung Jawab')) return 'WPJ';
  if (uraian.startsWith('Pengendali Teknis')) return 'PT';
  if (uraian === 'Ketua Tim') return 'KT';
  if (uraian === 'Ketua Subtim') return 'KST';
  if (uraian === 'Anggota Tim') return 'AT';
  return null;
}

// ── Formatters ────────────────────────────────────────────────────────────────

const fmt = (v) =>
  !v || Number(v) === 0
    ? '-'
    : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v));

const fmtNum = (v) => (!v || Number(v) === 0 ? '-' : String(Number(v)));

// ── Phase data builder ────────────────────────────────────────────────────────

function buildPhaseData(items, phaseCode) {
  const phaseItems = items.filter((i) => i.phase_code === phaseCode);

  const newRole = () => ({
    man: 0, days_d: 0, days_l: 0, mandays: 0,
    uang_harian: 0, penginapan_30: 0, stay: 0,
    transp: 0, cek_fisik: 0, ukp: 0, atk: 0,
    laundry: 0, uji_lab: 0,
  });

  const data = Object.fromEntries(ROLES.map((r) => [r, newRole()]));

  // Collect vol/frek from TL items to compute man, days_d, days_l
  const tlD = Object.fromEntries(ROLES.map((r) => [r, { vol: 0, frek: 0 }]));
  const tlL = Object.fromEntries(ROLES.map((r) => [r, { vol: 0, frek: 0 }]));

  for (const item of phaseItems) {
    const role = extractRole(item.uraian);
    if (!role || !data[role]) continue;
    if (item.akun_code !== '524111') continue;

    const vol = Number(item.vol);
    const frek = Number(item.frek);

    if (item.group_code === 'A') {
      // TL-D: accumulate vol, take max frek
      tlD[role].vol += vol;
      if (frek > tlD[role].frek) tlD[role].frek = frek;
    }
    if (item.group_code === 'C') {
      // TL-L Luar Kota: accumulate vol, take max frek
      tlL[role].vol += vol;
      if (frek > tlL[role].frek) tlL[role].frek = frek;
    }
  }

  // Set man / days from TL data
  for (const role of ROLES) {
    const man = Math.max(tlL[role].vol, tlD[role].vol);
    data[role].man    = man;
    data[role].days_d = tlD[role].frek;
    data[role].days_l = tlL[role].frek;
    data[role].mandays = man * (tlD[role].frek + tlL[role].frek);
  }

  // Accumulate costs
  for (const item of phaseItems) {
    const role = extractRole(item.uraian);
    const j = Number(item.vol) * Number(item.frek) * Number(item.tarif);

    if (item.akun_code === '521219') {
      if (item.group_code === 'A' && role && data[role]) data[role].ukp += j;
      if (item.group_code === 'B' && role && data[role]) data[role].laundry += j;
      if (item.group_code === 'C' && item.uraian === 'ATK') data['KT'].atk += j;
    }

    if (item.akun_code === '522191' && item.uraian === 'Biaya Uji Laboratorium') {
      data['KT'].uji_lab += j;
    }

    if (item.akun_code === '524111') {
      if ((item.group_code === 'A' || item.group_code === 'B' || item.group_code === 'C') && role && data[role]) {
        data[role].uang_harian += j;
      }
      if (item.group_code === 'D' && role && item.uraian !== 'Taksi' && data[role]) {
        data[role].transp += j;
      }
      if (item.group_code === 'E') {
        data['KT'].cek_fisik += j;
      }
      if (item.group_code === 'F' && role && data[role]) {
        data[role].stay += j;
      }
    }
  }

  return data;
}

// ── Style constants ───────────────────────────────────────────────────────────

const thP  = 'px-1.5 py-1 text-center text-[9px] font-bold border border-blue-800 bg-blue-700 text-white whitespace-nowrap';
const thT  = 'px-1.5 py-1 text-center text-[9px] font-bold border border-orange-700 bg-orange-600 text-white whitespace-nowrap';
const td   = 'px-1.5 py-1 text-[10px] border border-slate-200 whitespace-nowrap text-right';
const tdC  = 'px-1.5 py-1 text-[10px] border border-slate-200 whitespace-nowrap text-center';

// ── Sub-component: one semester table ────────────────────────────────────────

function SemesterTable({ entities, semLabel, entityColLabel }) {
  if (!entities.length) {
    return <p className="text-sm text-slate-400 py-4 text-center">Belum ada data.</p>;
  }

  // Compute entity totals per phase
  function phaseTotal(phaseData, field) {
    return ROLES.reduce((s, r) => s + (phaseData[r]?.[field] || 0), 0);
  }

  // Grand total per entity across both phases
  function entityGrandTotal(entity) {
    const p052 = buildPhaseData(entity.items, '052');
    const p053 = buildPhaseData(entity.items, '053');
    const fields = ['uang_harian', 'stay', 'transp', 'cek_fisik', 'ukp', 'atk', 'laundry', 'uji_lab'];
    return fields.reduce((s, f) => s + phaseTotal(p052, f) + phaseTotal(p053, f), 0);
  }

  return (
    <div>
      <table className="border-collapse text-[10px]" style={{ minWidth: 2200 }}>
        <thead>
          {/* Phase header row */}
          <tr>
            <th className="border border-slate-300 bg-[hsl(215,28%,17%)] text-white px-1 py-1 text-[9px]" rowSpan={3}>No</th>
            <th className="border border-slate-300 bg-[hsl(215,28%,17%)] text-white px-2 py-1 text-[9px] min-w-[160px]" rowSpan={3}>{entityColLabel}</th>
            <th className="border border-slate-300 bg-[hsl(215,28%,17%)] text-white px-1 py-1 text-[9px]" rowSpan={3}>Peran</th>
            {/* PENDAHULUAN */}
            <th className={`${thP} text-[10px]`} colSpan={12}>PENDAHULUAN (052)</th>
            {/* TERINCI */}
            <th className={`${thT} text-[10px]`} colSpan={13}>TERINCI (053)</th>
          </tr>
          {/* Sub-phase headers */}
          <tr>
            {/* Pendahuluan sub */}
            <th className={thP} colSpan={4}>Mandays</th>
            <th className={thP} colSpan={2}>Penginapan</th>
            <th className={thP} rowSpan={2}>Uang Harian</th>
            <th className={thP} rowSpan={2}>Transp.</th>
            <th className={thP} rowSpan={2}>Cek Fisik</th>
            <th className={thP} rowSpan={2}>UKP</th>
            <th className={thP} rowSpan={2}>ATK</th>
            <th className={thP} rowSpan={2}>Laundry</th>
            {/* Terinci sub */}
            <th className={thT} colSpan={4}>Mandays</th>
            <th className={thT} colSpan={2}>Penginapan</th>
            <th className={thT} rowSpan={2}>Uang Harian</th>
            <th className={thT} rowSpan={2}>Transp.</th>
            <th className={thT} rowSpan={2}>Cek Fisik</th>
            <th className={thT} rowSpan={2}>UKP</th>
            <th className={thT} rowSpan={2}>ATK</th>
            <th className={thT} rowSpan={2}>Laundry</th>
            <th className={thT} rowSpan={2}>Uji Lab</th>
          </tr>
          <tr>
            {/* Pendahuluan mandays detail */}
            <th className={thP}>Man</th>
            <th className={thP}>D</th>
            <th className={thP}>L</th>
            <th className={thP}>Mandays</th>
            <th className={thP}>30%</th>
            <th className={thP}>Stay</th>
            {/* Terinci mandays detail */}
            <th className={thT}>Man</th>
            <th className={thT}>D</th>
            <th className={thT}>L</th>
            <th className={thT}>Mandays</th>
            <th className={thT}>30%</th>
            <th className={thT}>Stay</th>
          </tr>
        </thead>

        <tbody>
          {entities.map((entity, ei) => {
            const p052 = buildPhaseData(entity.items, '052');
            const p053 = buildPhaseData(entity.items, '053');
            const rowSpan = ROLES.length;

            return ROLES.map((role, ri) => {
              const d0 = p052[role];
              const d3 = p053[role];
              return (
                <tr key={`${entity.entity_id}-${role}`}
                    className={ri % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  {/* No + Entitas: span all role rows */}
                  {ri === 0 && (
                    <>
                      <td className={`${tdC} bg-blue-50 font-semibold`} rowSpan={rowSpan}>{ei + 1}</td>
                      <td className={`${td} !text-left bg-blue-50 font-semibold text-slate-800 leading-snug whitespace-normal`} rowSpan={rowSpan}>
                        {entity.entity_name}
                      </td>
                    </>
                  )}
                  {/* Peran */}
                  <td className={`${tdC} font-bold text-slate-700`}>{role}</td>

                  {/* ── PENDAHULUAN (052) ────────────────────── */}
                  <td className={`${tdC} bg-blue-50/40`}>{fmtNum(d0.man)}</td>
                  <td className={`${tdC} bg-blue-50/40`}>{fmtNum(d0.days_d) !== '0' ? fmtNum(d0.days_d) : '-'}</td>
                  <td className={`${tdC} bg-blue-50/40`}>{fmtNum(d0.days_l) !== '0' ? fmtNum(d0.days_l) : '-'}</td>
                  <td className={`${tdC} bg-blue-50/40 font-semibold`}>{fmtNum(d0.mandays)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.penginapan_30)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.stay)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.uang_harian)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.transp)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.cek_fisik)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.ukp)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.atk)}</td>
                  <td className={`${td} bg-blue-50/40`}>{fmt(d0.laundry)}</td>

                  {/* ── TERINCI (053) ────────────────────────── */}
                  <td className={`${tdC} bg-orange-50/40`}>{fmtNum(d3.man)}</td>
                  <td className={`${tdC} bg-orange-50/40`}>{fmtNum(d3.days_d) !== '0' ? fmtNum(d3.days_d) : '-'}</td>
                  <td className={`${tdC} bg-orange-50/40`}>{fmtNum(d3.days_l) !== '0' ? fmtNum(d3.days_l) : '-'}</td>
                  <td className={`${tdC} bg-orange-50/40 font-semibold`}>{fmtNum(d3.mandays)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.penginapan_30)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.stay)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.uang_harian)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.transp)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.cek_fisik)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.ukp)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.atk)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.laundry)}</td>
                  <td className={`${td} bg-orange-50/40`}>{fmt(d3.uji_lab)}</td>
                </tr>
              );
            });
          })}
        </tbody>

        {/* Semester total footer */}
        <tfoot>
          <tr className="bg-[hsl(215,28%,17%)] text-white font-bold text-[10px]">
            <td className={`${tdC} !text-white border-slate-500`} colSpan={3}>Total {semLabel}</td>
            {/* P052: 12 kolom = Man|D|L|Mandays|30%|Stay|UH|Transp|CekFisik|UKP|ATK|Laundry */}
            {[
              { f: 'man',           num: true  },
              { f: 'days_d',        num: true  },
              { f: 'days_l',        num: true  },
              { f: 'mandays',       num: true  },
              { f: 'penginapan_30', num: false },
              { f: 'stay',          num: false },
              { f: 'uang_harian',   num: false },
              { f: 'transp',        num: false },
              { f: 'cek_fisik',     num: false },
              { f: 'ukp',           num: false },
              { f: 'atk',           num: false },
              { f: 'laundry',       num: false },
            ].map(({ f, num }) => {
              const val = entities.reduce((s, e) => {
                const pd = buildPhaseData(e.items, '052');
                return s + ROLES.reduce((rs, r) => rs + (pd[r]?.[f] || 0), 0);
              }, 0);
              return (
                <td key={`p052-${f}`} className={`${num ? tdC : td} !text-white border-slate-500`}>
                  {num ? fmtNum(val) : fmt(val)}
                </td>
              );
            })}
            {/* P053: 13 kolom = sama + Uji Lab */}
            {[
              { f: 'man',           num: true  },
              { f: 'days_d',        num: true  },
              { f: 'days_l',        num: true  },
              { f: 'mandays',       num: true  },
              { f: 'penginapan_30', num: false },
              { f: 'stay',          num: false },
              { f: 'uang_harian',   num: false },
              { f: 'transp',        num: false },
              { f: 'cek_fisik',     num: false },
              { f: 'ukp',           num: false },
              { f: 'atk',           num: false },
              { f: 'laundry',       num: false },
              { f: 'uji_lab',       num: false },
            ].map(({ f, num }) => {
              const val = entities.reduce((s, e) => {
                const pd = buildPhaseData(e.items, '053');
                return s + ROLES.reduce((rs, r) => rs + (pd[r]?.[f] || 0), 0);
              }, 0);
              return (
                <td key={`p053-${f}`} className={`${num ? tdC : td} !text-white border-slate-500`}>
                  {num ? fmtNum(val) : fmt(val)}
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function RABRekap({ ta }) {
  const [entities, setEntities] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/rab/rekap?ta=${ta}`)
      .then((r) => r.json())
      .then((data) => {
        setEntities(data);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, [ta]);

  if (loading) return <p className="py-8 text-center text-sm text-slate-400">Memuat rekapitulasi…</p>;
  if (error)   return <p className="py-8 text-center text-sm text-red-500">{error}</p>;

  const sem1 = entities.filter((e) => e.entity_type === 'lkpd');
  const sem2 = entities.filter((e) => ['kinerja', 'pdtt'].includes(e.entity_type));

  return (
    <div className="space-y-4 pb-4">
      {/* Semester I */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
            Semester I — LKPD
          </span>
          <span className="text-xs text-slate-400">{sem1.length} Entitas</span>
        </div>
        <SemesterTable
          entities={sem1}
          semLabel="Semester I"
          entityColLabel="Entitas LKPD"
        />
      </div>

      <div className="border-t-2 border-dashed border-slate-200" />

      {/* Semester II */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
            Semester II — Kinerja &amp; PDTT
          </span>
          <span className="text-xs text-slate-400">{sem2.length} Entitas</span>
        </div>
        <SemesterTable
          entities={sem2}
          semLabel="Semester II"
          entityColLabel="Entitas Kinerja / PDTT"
        />
      </div>
    </div>
  );
}

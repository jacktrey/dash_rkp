import { useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const GEO_MATCH = {
  'Bima':          (n) => /kabupaten bima/i.test(n),
  'Dompu':         (n) => /dompu/i.test(n),
  'Kota Bima':     (n) => /kota bima/i.test(n),
  'Lombok Barat':  (n) => /lombok barat/i.test(n),
  'Lombok Tengah': (n) => /lombok tengah/i.test(n),
  'Lombok Timur':  (n) => /lombok timur/i.test(n),
  'Lombok Utara':  (n) => /lombok utara/i.test(n),
  'Mataram':       (n) => /kota mataram/i.test(n) || (/mataram/i.test(n) && !/lombok/i.test(n)),
  'Sumbawa':       (n) => /kabupaten sumbawa/i.test(n) && !/sumbawa barat/i.test(n),
  'Sumbawa Barat': (n) => /sumbawa barat/i.test(n),
};

const TYPE_COLOR = { lkpd: '#3b82f6', kinerja: '#10b981', pdtt: '#f97316' };
const TYPE_LABEL = { lkpd: 'LKPD', kinerja: 'Kinerja', pdtt: 'PDTT' };

function fillColor(hasL, hasK, hasP) {
  if (hasL && hasK && hasP) return '#a78bfa';
  if (hasL && hasK)          return '#34d399';
  if (hasL && hasP)          return '#f97316';
  if (hasK && hasP)          return '#06b6d4';
  if (hasL)                  return '#60a5fa';
  if (hasK)                  return '#2dd4bf';
  if (hasP)                  return '#fb923c';
  return '#e2e8f0';
}

function makePopup(title, matched) {
  const groups = {};
  for (const e of matched) {
    const t = (e.jenis_pemeriksaan || '').toLowerCase();
    if (!groups[t]) groups[t] = [];
    groups[t].push(e);
  }
  const sections = ['lkpd', 'kinerja', 'pdtt']
    .filter((t) => groups[t])
    .map((t) => {
      const rows = groups[t].map((e) => {
        const score = e.total_score ?? e.skor_total ?? '-';
        return `<div style="font-size:11px;line-height:1.6;margin-bottom:2px">
          ${e.name}<span style="color:#94a3b8;font-size:10px"> — Skor ${score} | TA ${e.ta || '-'}</span>
        </div>`;
      }).join('');
      return `<div style="margin-bottom:8px">
        <div style="display:inline-block;background:${TYPE_COLOR[t]};color:#fff;padding:1px 8px;border-radius:4px;font-size:11px;font-weight:700;margin-bottom:3px">${TYPE_LABEL[t]}</div>
        ${rows}
      </div>`;
    }).join('');
  return `<div style="min-width:240px;max-width:380px;font-family:sans-serif">
    <div style="font-weight:700;font-size:13px;margin-bottom:8px;border-bottom:1px solid #e2e8f0;padding-bottom:5px">${title}</div>
    ${sections || '<span style="color:#94a3b8;font-size:11px">Belum ada data pemeriksaan</span>'}
  </div>`;
}

function countIcon(count) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:none">
      <div style="
        background:#1e293b;color:#fff;border-radius:50%;
        width:24px;height:24px;
        display:flex;align-items:center;justify-content:center;
        font-size:12px;font-weight:700;
        box-shadow:0 2px 6px rgba(0,0,0,0.45);
        border:2px solid #fff;
      ">${count}</div>
      <div style="width:2px;height:10px;background:#1e293b;opacity:0.8"></div>
      <div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid #1e293b;opacity:0.8"></div>
    </div>`,
    iconSize:   [24, 39],
    iconAnchor: [12, 39],
  });
}

const LEGEND = [
  { color: '#a78bfa', label: 'LKPD + Kinerja + PDTT' },
  { color: '#34d399', label: 'LKPD + Kinerja' },
  { color: '#f97316', label: 'LKPD + PDTT' },
  { color: '#60a5fa', label: 'LKPD' },
  { color: '#e2e8f0', label: 'Tidak ada data' },
];

// ntb.geojson + ntb-provinsi.geojson totalnya ~6MB — cukup fetch & parse sekali per
// sesi, supaya tab Dashboard tidak terasa lambat tiap kali di-buka ulang (komponen
// ini unmount/mount lagi setiap pindah tab).
let geoDataPromise = null;
function loadGeoData() {
  if (!geoDataPromise) {
    geoDataPromise = Promise.all([
      fetch('/ntb-provinsi.geojson').then((r) => r.json()),
      fetch('/ntb.geojson').then((r) => r.json()),
    ]).catch((err) => {
      geoDataPromise = null; // izinkan retry kalau gagal
      throw err;
    });
  }
  return geoDataPromise;
}

export default function MapGrafik({ entities }) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const kabLayerRef  = useRef(null);
  const cntLayerRef  = useRef(null);
  const ctrlRef      = useRef(null);

  const provinsiEntities = useMemo(
    () => entities.filter((e) => /provinsi\s*n\.?t\.?b/i.test(e.name) || /nusa tenggara barat/i.test(e.name)),
    [entities]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [-8.65, 117.5],
      zoom: 8,
      zoomControl: true,
      attributionControl: false,
    });
    mapRef.current = map;

    // Container peta ada di dalam layout flex (dashboard + chart di sampingnya)
    // yang ukurannya belum tentu final saat map dibuat — tanpa invalidateSize()
    // di sini, Leaflet memakai ukuran lama/salah dan polygon jadi terpotong
    // atau salah posisi. ResizeObserver menjaga peta tetap sinkron kalau
    // ukuran container berubah kapan pun (tab dibuka, sidebar, resize window).
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = kabLayerRef.current = cntLayerRef.current = ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (kabLayerRef.current) { kabLayerRef.current.remove(); kabLayerRef.current = null; }
    if (cntLayerRef.current) { cntLayerRef.current.remove(); cntLayerRef.current = null; }
    if (ctrlRef.current)     { ctrlRef.current.remove();     ctrlRef.current     = null; }

    // Cegah race: kalau efek ini dijalankan ulang (mis. React StrictMode
    // me-mount dua kali) sebelum promise sebelumnya selesai, jangan sampai
    // .then() yang basi ikut menambahkan layer/tombol duplikat ke peta.
    let cancelled = false;

    loadGeoData().then(([provData, kabData]) => {
      if (cancelled || !mapRef.current) return;
      map.invalidateSize();

      // ── Layer 1: Kabupaten/Kota ─────────────────────────────
      const kabLayer = L.geoJSON(kabData, {
        style: (feature) => {
          const name    = feature.properties.NAME_2;
          const matcher = GEO_MATCH[name];
          const matched = matcher ? entities.filter((e) => matcher(e.name)) : [];
          const types   = new Set(matched.map((e) => (e.jenis_pemeriksaan || '').toLowerCase()));
          return {
            fillColor:   fillColor(types.has('lkpd'), types.has('kinerja'), types.has('pdtt')),
            fillOpacity: 0.82,
            color:       '#475569',
            weight:      1.5,
          };
        },
        onEachFeature: (feature, lyr) => {
          const name    = feature.properties.NAME_2;
          const type    = feature.properties.TYPE_2;
          const matcher = GEO_MATCH[name];
          const matched = matcher ? entities.filter((e) => matcher(e.name)) : [];
          lyr.bindPopup(makePopup(`${type} ${name}`, matched), { maxWidth: 400 });
          lyr.on('mouseover', function () { this.setStyle({ fillOpacity: 0.97, weight: 2.5 }); });
          lyr.on('mouseout',  function () { this.setStyle({ fillOpacity: 0.82, weight: 1.5 }); });
        },
      }).addTo(map);
      kabLayerRef.current = kabLayer;

      // ── Layer 2: Count marker per kabupaten ─────────────────
      const cntGroup = L.layerGroup().addTo(map);
      kabLayer.eachLayer((lyr) => {
        const name    = lyr.feature.properties.NAME_2;
        const matcher = GEO_MATCH[name];
        const matched = matcher ? entities.filter((e) => matcher(e.name)) : [];
        if (matched.length === 0) return;
        const center = lyr.getBounds().getCenter();
        L.marker(center, { icon: countIcon(matched.length), interactive: false })
          .addTo(cntGroup);
      });
      cntLayerRef.current = cntGroup;

      // ── Tombol Provinsi NTB di pojok kanan bawah ───────────
      const provTypes = new Set(provinsiEntities.map((e) => (e.jenis_pemeriksaan || '').toLowerCase()));
      const provColor = fillColor(provTypes.has('lkpd'), provTypes.has('kinerja'), provTypes.has('pdtt'));

      const ProvinsiControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd() {
          const btn = L.DomUtil.create('button');
          btn.innerHTML = '📍 Provinsi NTB';
          btn.style.cssText = [
            `background:${provColor}`, 'color:#1e293b',
            'border:1.5px solid rgba(0,0,0,0.15)',
            'padding:6px 14px', 'border-radius:6px', 'font-size:12px',
            'font-weight:700', 'cursor:pointer', 'box-shadow:0 2px 6px rgba(0,0,0,0.25)',
            'margin-bottom:8px', 'margin-right:8px',
          ].join(';');
          btn.onmouseover = () => { btn.style.filter = 'brightness(0.88)'; };
          btn.onmouseout  = () => { btn.style.filter = ''; };
          L.DomEvent.on(btn, 'click', L.DomEvent.stopPropagation);
          L.DomEvent.on(btn, 'click', () => {
            L.popup({ maxWidth: 400 })
              .setLatLng([-8.65, 117.5])
              .setContent(makePopup('Provinsi Nusa Tenggara Barat', provinsiEntities))
              .openOn(map);
          });
          return btn;
        },
      });
      ctrlRef.current = new ProvinsiControl().addTo(map);
    }).catch((err) => { if (!cancelled) console.error('GeoJSON load error:', err); });

    return () => { cancelled = true; };
  }, [entities, provinsiEntities]);

  return (
    <div className="h-full flex flex-col gap-3">

      {/* Legenda */}
      <div className="shrink-0 flex items-center gap-4 flex-wrap bg-white border border-slate-200 rounded-lg px-4 py-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Legenda</span>
        {LEGEND.map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded border border-slate-300" style={{ background: color }} />
            <span className="text-xs text-slate-600">{label}</span>
          </div>
        ))}
        <span className="text-xs text-slate-400 ml-auto italic">Klik wilayah untuk detail</span>
      </div>

      {/* Container peta */}
      <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-slate-200 shadow-sm"
           ref={containerRef}
           style={{ background: '#f8fafc' }}
      />
    </div>
  );
}

const pool = require('./db');

const ROWS = [
  // ── Phase 051 ─────────────────────────────────────────────────────
  { sort_order: 10,   row_type: 'phase',      phase_code: '051', phase_label: '051 - Menyusun Perencanaan Pemeriksaan' },
  { sort_order: 20,   row_type: 'akun',       phase_code: '051', output_code: 'U25', komp_code: '051', akun_code: '521219', akun_label: 'Akun Belanja Operasional Lainnya' },
  { sort_order: 30,   row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '521219', uraian: 'Konsumsi Rapat', sat: 'OK', default_tarif: 67000 },
  { sort_order: 40,   row_type: 'akun',       phase_code: '051', output_code: 'U25', komp_code: '051', akun_code: '522151', akun_label: 'Akun Belanja Jasa Profesi' },
  { sort_order: 50,   row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '522151', uraian: 'Jasa/Honor Narasumber dan/atau Moderator', sat: 'OJ', default_tarif: 1955000 },
  { sort_order: 60,   row_type: 'akun',       phase_code: '051', output_code: 'U25', komp_code: '051', akun_code: '524111', akun_label: 'Akun Belanja Perjalanan Dinas Biasa' },
  { sort_order: 70,   row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '524111', uraian: 'Biaya Transportasi', sat: 'OK', default_tarif: 3230000 },
  { sort_order: 80,   row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '524111', uraian: 'Biaya Harian', sat: 'OH', default_tarif: 530000 },
  { sort_order: 90,   row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '524111', uraian: 'Penginapan', sat: 'OM', default_tarif: 730000 },
  { sort_order: 100,  row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '524111', uraian: 'Taksi Jakarta PP', sat: 'OK', default_tarif: 425000 },
  { sort_order: 110,  row_type: 'item',       phase_code: '051', komp_code: '051', akun_code: '524111', uraian: 'Taksi Lombok PP', sat: 'OK', default_tarif: 401250 },

  // ── Phase 052 ─────────────────────────────────────────────────────
  { sort_order: 200,  row_type: 'phase',      phase_code: '052', phase_label: '052 - Melaksanakan Pemeriksaan Interim/Pendahuluan' },

  // 052 / 521219
  { sort_order: 210,  row_type: 'akun',       phase_code: '052', output_code: 'U25', komp_code: '052', akun_code: '521219', akun_label: 'Akun Belanja Barang Non Operasional Lainnya' },
  { sort_order: 220,  row_type: 'group',      phase_code: '052', akun_code: '521219', group_code: 'A', group_label: 'Uang Kegiatan Pemeriksaan (SBPEP)' },
  { sort_order: 230,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 220000 },
  { sort_order: 240,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 200000 },
  { sort_order: 250,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 200000 },
  { sort_order: 260,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 180000 },
  { sort_order: 270,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 180000 },
  { sort_order: 280,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 160000 },
  { sort_order: 290,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 140000 },
  { sort_order: 300,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'A', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 120000 },
  { sort_order: 310,  row_type: 'group',      phase_code: '052', akun_code: '521219', group_code: 'B', group_label: 'Biaya Penatu/Cucian' },
  { sort_order: 320,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 35000 },
  { sort_order: 330,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 35000 },
  { sort_order: 340,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 35000 },
  { sort_order: 350,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 35000 },
  { sort_order: 360,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 35000 },
  { sort_order: 370,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 380,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 390,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'B', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 400,  row_type: 'group',      phase_code: '052', akun_code: '521219', group_code: 'C', group_label: 'Biaya Operasional' },
  { sort_order: 410,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'C', uraian: 'Pencetakan dan Penggandaan Laporan', sat: 'Eks', default_tarif: 0 },
  { sort_order: 420,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'C', uraian: 'ATK', sat: 'Paket', default_tarif: 1218000 },
  { sort_order: 430,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'C', uraian: 'Pengepakan dan Pengiriman KKP', sat: 'Tim', default_tarif: 0 },
  { sort_order: 440,  row_type: 'group_item', phase_code: '052', komp_code: '052', akun_code: '521219', group_code: 'D', group_label: 'Konsumsi Rapat', uraian: 'Konsumsi Rapat', sat: 'OK', default_tarif: 70000 },

  // 052 / 522191
  { sort_order: 450,  row_type: 'akun',       phase_code: '052', output_code: 'U25', komp_code: '052', akun_code: '522191', akun_label: 'Akun Belanja Jasa Lainnya' },
  { sort_order: 460,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '522191', uraian: 'Biaya Jasa Konsultan', sat: 'Paket', default_tarif: 0 },
  { sort_order: 470,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '522191', uraian: 'Biaya Uji Laboratorium', sat: 'Paket', default_tarif: 25000000 },

  // 052 / 524111
  { sort_order: 480,  row_type: 'akun',       phase_code: '052', output_code: 'U25', komp_code: '052', akun_code: '524111', akun_label: 'Akun Belanja Perjalanan Dinas Biasa' },
  { sort_order: 490,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'A', group_label: 'Uang Harian TL-D' },
  { sort_order: 500,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 190000 },
  { sort_order: 510,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 190000 },
  { sort_order: 520,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 190000 },
  { sort_order: 530,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 190000 },
  { sort_order: 540,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 190000 },
  { sort_order: 550,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 560,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 570,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'A', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 580,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'B', group_label: 'Uang Harian TL-L (Dalam Kota)' },
  { sort_order: 590,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 350000 },
  { sort_order: 600,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 350000 },
  { sort_order: 610,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 350000 },
  { sort_order: 620,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 350000 },
  { sort_order: 630,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 350000 },
  { sort_order: 640,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 650,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 660,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'B', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 670,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'C', group_label: 'Uang Harian TL-L (Luar Kota)' },
  { sort_order: 680,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 440000 },
  { sort_order: 690,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 440000 },
  { sort_order: 700,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 440000 },
  { sort_order: 710,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 440000 },
  { sort_order: 720,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 440000 },
  { sort_order: 730,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 740,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 750,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'C', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 760,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'D', group_label: 'Biaya Transportasi' },
  { sort_order: 770,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Penanggung Jawab', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 780,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Wakil Penanggung Jawab 1', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 790,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Wakil Penanggung Jawab 2', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 800,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Pengendali Teknis 1', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 810,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Pengendali Teknis 2', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 820,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Ketua Tim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 830,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Ketua Subtim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 840,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Anggota Tim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 850,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'D', uraian: 'Taksi', sat: 'OK', default_tarif: 224000 },
  { sort_order: 860,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'E', group_label: 'Biaya Transportasi Cek Fisik' },
  { sort_order: 870,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'E', uraian: 'Biaya Transport Cek Fisik', sat: 'Paket', default_tarif: 1103000 },
  { sort_order: 880,  row_type: 'group',      phase_code: '052', akun_code: '524111', group_code: 'F', group_label: 'Biaya Penginapan' },
  { sort_order: 890,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 1250000 },
  { sort_order: 900,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 1250000 },
  { sort_order: 910,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 2648000 },
  { sort_order: 920,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 1418000 },
  { sort_order: 930,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 1418000 },
  { sort_order: 940,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 500000 },
  { sort_order: 950,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 500000 },
  { sort_order: 960,  row_type: 'item',       phase_code: '052', komp_code: '052', akun_code: '524111', group_code: 'F', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 500000 },

  // ── Phase 053 ─────────────────────────────────────────────────────
  { sort_order: 1000, row_type: 'phase',      phase_code: '053', phase_label: '053 - Melaksanakan Pemeriksaan' },

  // 053 / 521219
  { sort_order: 1010, row_type: 'akun',       phase_code: '053', output_code: 'U25', komp_code: '053', akun_code: '521219', akun_label: 'Akun Belanja Barang Non Operasional Lainnya' },
  { sort_order: 1020, row_type: 'group',      phase_code: '053', akun_code: '521219', group_code: 'A', group_label: 'Uang Kegiatan Pemeriksaan' },
  { sort_order: 1030, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 220000 },
  { sort_order: 1040, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 200000 },
  { sort_order: 1050, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 200000 },
  { sort_order: 1060, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 180000 },
  { sort_order: 1070, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 180000 },
  { sort_order: 1080, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 160000 },
  { sort_order: 1090, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 140000 },
  { sort_order: 1100, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'A', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 120000 },
  { sort_order: 1110, row_type: 'group',      phase_code: '053', akun_code: '521219', group_code: 'B', group_label: 'Biaya Laundry' },
  { sort_order: 1120, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1130, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1140, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1150, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1160, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1170, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1180, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1190, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'B', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 35000 },
  { sort_order: 1200, row_type: 'group',      phase_code: '053', akun_code: '521219', group_code: 'C', group_label: 'Biaya Operasional' },
  { sort_order: 1210, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'C', uraian: 'ATK', sat: 'Paket', default_tarif: 600000 },
  { sort_order: 1220, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '521219', group_code: 'C', uraian: 'Pengiriman KKP', sat: 'Tim', default_tarif: 0 },

  // 053 / 522191
  { sort_order: 1230, row_type: 'akun',       phase_code: '053', output_code: 'U25', komp_code: '053', akun_code: '522191', akun_label: 'Akun Belanja Jasa Lainnya' },
  { sort_order: 1240, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '522191', uraian: 'Biaya Jasa Konsultan', sat: 'Paket', default_tarif: 0 },
  { sort_order: 1250, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '522191', uraian: 'Biaya Uji Laboratorium', sat: 'Paket', default_tarif: 25000000 },

  // 053 / 524111
  { sort_order: 1260, row_type: 'akun',       phase_code: '053', output_code: 'U25', komp_code: '053', akun_code: '524111', akun_label: 'Akun Belanja Perjalanan Dinas Biasa' },
  { sort_order: 1270, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'A', group_label: 'Uang Harian TL-D' },
  { sort_order: 1280, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1290, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1300, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1310, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1320, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1330, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1340, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1350, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'A', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 190000 },
  { sort_order: 1360, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'B', group_label: 'Uang Harian TL-L (Dalam Kota)' },
  { sort_order: 1370, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1380, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1390, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1400, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1410, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1420, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1430, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1440, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'B', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1450, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'C', group_label: 'Uang Harian TL-L (Luar Kota)' },
  { sort_order: 1460, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1470, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1480, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1490, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1500, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1510, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1520, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1530, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'C', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 440000 },
  { sort_order: 1540, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'D', group_label: 'Biaya Transportasi' },
  { sort_order: 1550, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Penanggung Jawab', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1560, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Wakil Penanggung Jawab 1', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1570, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Wakil Penanggung Jawab 2', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1580, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Pengendali Teknis 1', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1590, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Pengendali Teknis 2', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1600, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Ketua Tim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1610, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Ketua Subtim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1620, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Anggota Tim', sat: 'OK', default_tarif: 1300000 },
  { sort_order: 1630, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'D', uraian: 'Taksi', sat: 'OK', default_tarif: 224000 },
  { sort_order: 1640, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'E', group_label: 'Biaya Transportasi Cek Fisik' },
  { sort_order: 1650, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'E', uraian: 'Biaya Transport Cek Fisik', sat: 'Paket', default_tarif: 1103000 },
  { sort_order: 1660, row_type: 'group',      phase_code: '053', akun_code: '524111', group_code: 'F', group_label: 'Biaya Penginapan' },
  { sort_order: 1670, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Penanggung Jawab', sat: 'OH', default_tarif: 500000 },
  { sort_order: 1680, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Wakil Penanggung Jawab 1', sat: 'OH', default_tarif: 500000 },
  { sort_order: 1690, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Wakil Penanggung Jawab 2', sat: 'OH', default_tarif: 1485000 },
  { sort_order: 1700, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Pengendali Teknis 1', sat: 'OH', default_tarif: 350000 },
  { sort_order: 1710, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Pengendali Teknis 2', sat: 'OH', default_tarif: 950000 },
  { sort_order: 1720, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Ketua Tim', sat: 'OH', default_tarif: 375000 },
  { sort_order: 1730, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Ketua Subtim', sat: 'OH', default_tarif: 375000 },
  { sort_order: 1740, row_type: 'item',       phase_code: '053', komp_code: '053', akun_code: '524111', group_code: 'F', uraian: 'Anggota Tim', sat: 'OH', default_tarif: 375000 },

  // ── Phase 054 ─────────────────────────────────────────────────────
  { sort_order: 1800, row_type: 'phase',      phase_code: '054', phase_label: '054 - Menyusun Laporan Hasil Pemeriksaan' },

  // 054 / 521219
  { sort_order: 1810, row_type: 'akun',       phase_code: '054', output_code: 'U25', komp_code: '054', akun_code: '521219', akun_label: 'Akun Belanja Barang Non Operasional Lainnya' },
  { sort_order: 1820, row_type: 'group',      phase_code: '054', akun_code: '521219', group_code: 'PI', group_label: 'Pihak Internal' },
  { sort_order: 1830, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '521219', group_code: 'PI', uraian: 'Pencetakan LHP', sat: 'Eks', default_tarif: 129000 },
  { sort_order: 1840, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '521219', group_code: 'PI', uraian: 'ATK', sat: 'Paket', default_tarif: 613000 },
  { sort_order: 1850, row_type: 'group',      phase_code: '054', akun_code: '521219', group_code: 'PE', group_label: 'Pihak Eksternal' },
  { sort_order: 1860, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '521219', group_code: 'PE', uraian: 'Jamuan Rapat', sat: 'OK', default_tarif: 70000 },

  // 054 / 522151
  { sort_order: 1870, row_type: 'akun',       phase_code: '054', output_code: 'U25', komp_code: '054', akun_code: '522151', akun_label: 'Akun Belanja Jasa Profesi' },
  { sort_order: 1880, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '522151', uraian: 'Biaya Jasa Konsultan', sat: 'Paket', default_tarif: 1955000 },

  // 054 / 524114
  { sort_order: 1890, row_type: 'akun',       phase_code: '054', output_code: 'U25', komp_code: '054', akun_code: '524114', akun_label: 'Akun Belanja Perjalanan Dinas Paket Meeting dalam Kota' },
  { sort_order: 1900, row_type: 'group',      phase_code: '054', akun_code: '524114', group_code: 'KNS', group_label: 'Konsinyering Pelaporan Pemeriksaan' },
  { sort_order: 1910, row_type: 'subgroup',   phase_code: '054', akun_code: '524114', group_code: 'KNS', uraian: '- Paket Kegiatan Rapat/Pertemuan di Luar Kantor (Fullboard)' },
  { sort_order: 1920, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon II', sat: 'OH', default_tarif: 1804350 },
  { sort_order: 1930, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon III ke bawah', sat: 'OH', default_tarif: 1631850 },
  { sort_order: 1940, row_type: 'subgroup',   phase_code: '054', akun_code: '524114', group_code: 'KNS', uraian: '- Uang Saku (Fullboard)' },
  { sort_order: 1950, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon II', sat: 'OH', default_tarif: 184000 },
  { sort_order: 1960, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon III ke bawah', sat: 'OH', default_tarif: 184000 },
  { sort_order: 1970, row_type: 'subgroup',   phase_code: '054', akun_code: '524114', group_code: 'KNS', uraian: '- Transport' },
  { sort_order: 1980, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon II', sat: 'OK', default_tarif: 195500 },
  { sort_order: 1990, row_type: 'item',       phase_code: '054', komp_code: '054', akun_code: '524114', group_code: 'KNS', uraian: 'Eselon III ke bawah', sat: 'OK', default_tarif: 195500 },
];

async function run() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS rab_template (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sort_order INT NOT NULL DEFAULT 0,
        row_type VARCHAR(20) NOT NULL,
        phase_code VARCHAR(10) DEFAULT NULL,
        phase_label VARCHAR(255) DEFAULT NULL,
        output_code VARCHAR(20) DEFAULT NULL,
        komp_code VARCHAR(20) DEFAULT NULL,
        akun_code VARCHAR(20) DEFAULT NULL,
        akun_label VARCHAR(255) DEFAULT NULL,
        group_code VARCHAR(30) DEFAULT NULL,
        group_label VARCHAR(255) DEFAULT NULL,
        uraian TEXT DEFAULT NULL,
        sat VARCHAR(20) DEFAULT NULL,
        default_tarif DECIMAL(18,2) NOT NULL DEFAULT 0
      )
    `);
    console.log('✓ rab_template');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS rab_entity_values (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entity_type VARCHAR(20) NOT NULL,
        entity_id INT NOT NULL,
        template_id INT NOT NULL,
        vol DECIMAL(10,2) DEFAULT NULL,
        frek DECIMAL(10,2) DEFAULT NULL,
        tarif DECIMAL(18,2) DEFAULT NULL,
        UNIQUE KEY uk_entity_tmpl (entity_type, entity_id, template_id)
      )
    `);
    console.log('✓ rab_entity_values');

    // Seed template (skip if already seeded)
    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM rab_template');
    if (cnt > 0) {
      console.log('⚠ rab_template sudah berisi data, seed dilewati.');
    } else {
      for (const r of ROWS) {
        await conn.query(
          `INSERT INTO rab_template
            (sort_order, row_type, phase_code, phase_label, output_code, komp_code,
             akun_code, akun_label, group_code, group_label, uraian, sat, default_tarif)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r.sort_order, r.row_type,
            r.phase_code || null, r.phase_label || null,
            r.output_code || null, r.komp_code || null,
            r.akun_code || null, r.akun_label || null,
            r.group_code || null, r.group_label || null,
            r.uraian || null, r.sat || null,
            r.default_tarif || 0,
          ]
        );
      }
      console.log(`✓ ${ROWS.length} baris template di-seed`);
    }

    console.log('\nMigrasi RAB detail selesai.');
  } finally {
    conn.release();
    process.exit(0);
  }
}

run().catch((err) => { console.error(err); process.exit(1); });

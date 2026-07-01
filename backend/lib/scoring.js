// Shared scoring formulas — backend mirror of frontend/src/lib/scoring.js

const T = 1_000_000_000_000;
const B = 1_000_000_000;

function skorBelanja(belanjaNonPegawai) {
  const v = Number(belanjaNonPegawai) || 0;
  if (v < 500 * B) return 1;
  if (v < 1 * T)   return 2;
  if (v < 2.5 * T) return 3;
  if (v < 5 * T)   return 4;
  return 5;
}

function skorAset(asetTotal) {
  const v = Number(asetTotal) || 0;
  if (v < 1.5 * T) return 1;
  if (v < 5 * T)   return 2;
  if (v < 10 * T)  return 3;
  if (v < 20 * T)  return 4;
  return 5;
}

function skorPemerintahan(bentukPemerintahan) {
  if (bentukPemerintahan === 'Provinsi')  return 2;
  if (bentukPemerintahan === 'Kabupaten') return 1;
  if (bentukPemerintahan === 'Kota')      return 1;
  return 0;
}

function skorAksesibilitas(aksesibilitas) {
  if (aksesibilitas === 'Mudah') return 1;
  if (aksesibilitas === 'Sulit') return 2;
  return 0;
}

function skorRoMM(romm) {
  if (romm === 'Rendah') return 1;
  if (romm === 'Sedang') return 2;
  if (romm === 'Tinggi') return 3;
  return 0;
}

function jumlahTotal({ sB, bB, sA, bA, sP, bP, sAkses, bAkses, sRoMM, bRoMM }) {
  return sB * bB + sA * bA + sP * bP + sAkses * bAkses + sRoMM * bRoMM;
}

/**
 * IFS(Y3<46;"Rendah";Y3<61;"Sedang";Y3<80;"Tinggi";Y3<101;"Sangat Tinggi")
 */
function kategori(total) {
  const v = Number(total) || 0;
  if (v < 46) return 'Rendah';
  if (v < 61) return 'Sedang';
  if (v < 80) return 'Tinggi';
  return 'Sangat Tinggi';
}

/**
 * IFS(Z3="Rendah";4;Z3="Sedang";5;Z3="Tinggi";6;Z3="Sangat Tinggi";8)
 */
function manPendahuluan(kat) {
  if (kat === 'Rendah')        return 4;
  if (kat === 'Sedang')        return 5;
  if (kat === 'Tinggi')        return 6;
  if (kat === 'Sangat Tinggi') return 8;
  return 0;
}

/**
 * IFS(Z3="Rendah";5;Z3="Sedang";6;Z3="Tinggi";8;Z3="Sangat Tinggi";12)
 */
function manTerinci(kat) {
  if (kat === 'Rendah')        return 5;
  if (kat === 'Sedang')        return 6;
  if (kat === 'Tinggi')        return 8;
  if (kat === 'Sangat Tinggi') return 12;
  return 0;
}

const BOBOT = {
  belanja:       6,
  aset:          4,
  pemerintahan:  5,
  aksesibilitas: 5,
  romm:          10,
};

module.exports = {
  skorBelanja, skorAset, skorPemerintahan,
  skorAksesibilitas, skorRoMM,
  jumlahTotal, kategori,
  manPendahuluan, manTerinci,
  BOBOT,
};

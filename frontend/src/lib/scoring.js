// Shared scoring formulas (mirror of backend/lib/scoring.js)

const T = 1_000_000_000_000; // 1 Triliun
const B = 1_000_000_000;     // 1 Miliar

/**
 * Skor Belanja: based on (Total Belanja - Belanja Pegawai)
 * IF(E3<500M;1;IF(E3<1T;2;IF(E3<2.5T;3;IF(E3<5T;4;5))))
 */
export function skorBelanja(belanjaNonPegawai) {
  const v = Number(belanjaNonPegawai) || 0;
  if (v < 500 * B) return 1;
  if (v < 1 * T)   return 2;
  if (v < 2.5 * T) return 3;
  if (v < 5 * T)   return 4;
  return 5;
}

/**
 * Skor Aset: based on Aset Total
 * IF(I3<1.5T;1;IF(I3<5T;2;IF(I3<10T;3;IF(I3<20T;4;5))))
 */
export function skorAset(asetTotal) {
  const v = Number(asetTotal) || 0;
  if (v < 1.5 * T) return 1;
  if (v < 5 * T)   return 2;
  if (v < 10 * T)  return 3;
  if (v < 20 * T)  return 4;
  return 5;
}

/**
 * Skor Bentuk Pemerintahan
 * IF(M3="Kabupaten";1;IF(M3="Kota";1;IF(M3="Provinsi";2;0)))
 */
export function skorPemerintahan(bentukPemerintahan) {
  if (bentukPemerintahan === 'Provinsi')  return 2;
  if (bentukPemerintahan === 'Kabupaten') return 1;
  if (bentukPemerintahan === 'Kota')      return 1;
  return 0;
}

/**
 * Skor Aksesibilitas
 * IFS(Q3="Mudah";1;Q3="Sulit";2)
 */
export function skorAksesibilitas(aksesibilitas) {
  if (aksesibilitas === 'Mudah') return 1;
  if (aksesibilitas === 'Sulit') return 2;
  return 0;
}

/**
 * Skor RoMM
 * IFS(U3="Rendah";1;U3="Sedang";2;U3="Tinggi";3)
 */
export function skorRoMM(romm) {
  if (romm === 'Rendah') return 1;
  if (romm === 'Sedang') return 2;
  if (romm === 'Tinggi') return 3;
  return 0;
}

/**
 * Jumlah Total = H3+L3+P3+T3+X3
 */
export function jumlahTotal({ sB, bB, sA, bA, sP, bP, sAkses, bAkses, sRoMM, bRoMM }) {
  return sB * bB + sA * bA + sP * bP + sAkses * bAkses + sRoMM * bRoMM;
}

/**
 * Kategori berdasarkan Jumlah Total
 * IFS(Y3<46;"Rendah";Y3<61;"Sedang";Y3<80;"Tinggi";Y3<101;"Sangat Tinggi")
 */
export function kategori(total) {
  const v = Number(total) || 0;
  if (v < 46)  return 'Rendah';
  if (v < 61)  return 'Sedang';
  if (v < 80)  return 'Tinggi';
  return 'Sangat Tinggi';  // < 101 dan di atasnya
}

/**
 * Man Pendahuluan (Man Min)
 * IFS(Z3="Rendah";4;Z3="Sedang";5;Z3="Tinggi";6;Z3="Sangat Tinggi";8)
 */
export function manPendahuluan(kat) {
  if (kat === 'Rendah')       return 4;
  if (kat === 'Sedang')       return 5;
  if (kat === 'Tinggi')       return 6;
  if (kat === 'Sangat Tinggi') return 8;
  return 0;
}

/**
 * Man Terinci (Man Maks)
 * IFS(Z3="Rendah";5;Z3="Sedang";6;Z3="Tinggi";8;Z3="Sangat Tinggi";12)
 */
export function manTerinci(kat) {
  if (kat === 'Rendah')       return 5;
  if (kat === 'Sedang')       return 6;
  if (kat === 'Tinggi')       return 8;
  if (kat === 'Sangat Tinggi') return 12;
  return 0;
}

export const BOBOT = {
  belanja:       6,
  aset:          4,
  pemerintahan:  5,
  aksesibilitas: 5,
  romm:          10,
};

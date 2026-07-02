export default function Panduan({ onClose }) {
  return (
    <div className="flex flex-col max-h-[85vh]">
      {/* Header modal */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[hsl(215,28%,17%)] text-white rounded-t-xl">
        <div>
          <h2 className="text-[15px] font-bold tracking-tight">Panduan Penggunaan</h2>
          <p className="text-slate-400 text-[11px] mt-0.5">Aplikasi Penyusunan RKP — BPK Perwakilan Provinsi NTB</p>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white text-xl leading-none px-2"
        >
          ✕
        </button>
      </div>

      {/* Konten scrollable */}
      <div className="flex-1 overflow-y-auto px-6 py-5 text-[13px] text-slate-700 space-y-6">

        {/* Alur utama */}
        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[hsl(215,28%,17%)] mb-3">Alur Penggunaan</h3>
          <ol className="space-y-4">
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-[hsl(215,28%,17%)] text-white text-[11px] font-bold flex items-center justify-center">1</span>
              <div>
                <p className="font-semibold text-slate-800">Upload file Excel risiko</p>
                <p className="text-slate-500 text-[12px] mt-0.5">
                  Buka tab <strong>Upload Excel</strong>, lalu unggah file Excel untuk masing-masing jenis pemeriksaan
                  (LKPD, Kinerja, PDTT). Setelah berhasil, seluruh entitas beserta data risiko akan otomatis muncul
                  di tab <strong>Risiko</strong> dan siap digunakan di RAB.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-[hsl(215,28%,17%)] text-white text-[11px] font-bold flex items-center justify-center">2</span>
              <div>
                <p className="font-semibold text-slate-800">Isi RAB salah satu entitas</p>
                <p className="text-slate-500 text-[12px] mt-0.5">
                  Buka tab <strong>RAB</strong>, pilih salah satu entitas, lalu isi kolom <em>Vol.</em> dan <em>Frek.</em>
                  untuk setiap baris uraian. Tarif diambil otomatis dari Master Tarif dan jumlah biaya dihitung
                  sendiri (Vol × Frek × Tarif). Simpan setelah selesai.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-[hsl(215,28%,17%)] text-white text-[11px] font-bold flex items-center justify-center">3</span>
              <div>
                <p className="font-semibold text-slate-800">Terapkan ke semua entitas sejenis</p>
                <p className="text-slate-500 text-[12px] mt-0.5">
                  Setelah 1 entitas selesai diisi, klik tombol <strong>Terapkan ke Semua LKPD / Kinerja / PDTT</strong>
                  di pojok kanan atas. Nilai RAB entitas tersebut akan disalin ke seluruh entitas dengan jenis
                  pemeriksaan yang sama, sehingga tidak perlu mengisi ulang dari nol.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-[hsl(215,28%,17%)] text-white text-[11px] font-bold flex items-center justify-center">4</span>
              <div>
                <p className="font-semibold text-slate-800">Sesuaikan entitas yang berbeda</p>
                <p className="text-slate-500 text-[12px] mt-0.5">
                  Buka satu per satu entitas yang perlu penyesuaian (misalnya mandays berbeda atau ada uraian khusus),
                  ubah nilai yang diperlukan, lalu simpan. Entitas lain yang sudah diterapkan tidak akan terpengaruh.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <div className="border-t border-slate-100" />

        {/* Catatan tambahan */}
        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[hsl(215,28%,17%)] mb-3">Catatan Penting</h3>
          <ul className="space-y-2 text-[12px] text-slate-500">
            <li className="flex gap-2"><span className="text-slate-300 shrink-0">—</span><span>Baris yang melanggar batas mandays atau frekuensi akan disorot <span className="text-orange-600 font-medium">oranye</span> sebagai peringatan.</span></li>
            <li className="flex gap-2"><span className="text-slate-300 shrink-0">—</span><span>Kolom <strong>Tarif</strong> bersifat read-only. Untuk mengubah tarif, gunakan menu <strong>Master Tarif</strong> di halaman daftar RAB.</span></li>
            <li className="flex gap-2"><span className="text-slate-300 shrink-0">—</span><span>Pilih tahun anggaran (TA) dengan tombol TA di toolbar — data RAB dan tarif tersimpan per TA secara terpisah.</span></li>
            <li className="flex gap-2"><span className="text-slate-300 shrink-0">—</span><span>Tab <strong>Dashboard</strong> memperbarui ringkasan otomatis setiap kali data risiko atau RAB berubah.</span></li>
          </ul>
        </section>

        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
          Untuk pertanyaan lebih lanjut, hubungi administrator sistem.
        </div>
      </div>
    </div>
  );
}

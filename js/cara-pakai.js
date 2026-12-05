/* ============================================================
   cara-pakai.js: dialog panduan "Cara pakai"
   Dipakai di halaman login (sebelum masuk) dan di semua halaman aplikasi.
   Muncul otomatis pada kunjungan pertama; tombol dengan atribut
   data-buka-cara membukanya lagi kapan saja.
   ============================================================ */

const KERANGKA_CARA = `<dialog id="dlgCara">
  <h1>Selamat datang di Ruang Belajar</h1>
  <p class="sub">Satu tempat untuk membaca materi, menjaga fokus, bertanya ke AI, dan mengatur jadwal.</p>
  <ol class="langkah">
    <li><div><b>Tambah materi</b><span>Klik atau seret file PDF, TXT, atau MD ke kotak “Tambah materi”. File tersimpan di akunmu dan bisa dibuka dari perangkat mana pun setelah kamu masuk.</span></div></li>
    <li><div><b>Baca sambil fokus</b><span>Pilih materi untuk membukanya, lalu tekan <em>Mulai</em> pada timer di atas: fokus 25 menit, lalu istirahat. Timer tetap berjalan saat kamu pindah materi atau tab.</span></div></li>
    <li><div><b>Tanya AI</b><span>Di panel kanan, tanyakan apa saja tentang materi yang sedang dibuka, atau pakai tombol <em>Ringkas materi</em> dan <em>Buat soal latihan</em>. PDF hasil scan belum bisa dibaca AI.</span></div></li>
    <li><div><b>Atur jadwal dan tugas</b><span>Tab <em>Kalender</em> untuk mencatat jadwal dan ujian. Tab <em>To-do</em> untuk daftar tugas dengan tenggat: makin dekat tenggatnya, makin merah warnanya.</span></div></li>
    <li><div><b>Ganti tampilan</b><span>Gunakan saklar <em>Mode gelap</em> di bagian atas. Pilihanmu berlaku di semua tab dan diingat saat situs dibuka lagi.</span></div></li>
  </ol>
  <p class="catatan">Panduan ini bisa dibuka lagi kapan saja lewat tombol “Cara pakai” di pojok atas.</p>
  <div class="aksi"><button class="btn primary" id="tutupCara">Mulai belajar</button></div>
</dialog>`;

function pasangCara() {
  document.body.insertAdjacentHTML("beforeend", KERANGKA_CARA);
  const dlg = document.querySelector("#dlgCara");
  const buka = () => { if (!dlg.open) dlg.showModal(); };
  const tutup = () => dlg.close();
  dlg.addEventListener("close", () => { try { localStorage.setItem("cara_dilihat", "1"); } catch {} });
  document.querySelector("#tutupCara").onclick = tutup;
  dlg.addEventListener("click", (e) => { if (e.target === dlg) tutup(); });
  document.querySelectorAll("[data-buka-cara]").forEach((b) => b.onclick = buka);
  try { if (!localStorage.getItem("cara_dilihat")) buka(); } catch { buka(); }
}

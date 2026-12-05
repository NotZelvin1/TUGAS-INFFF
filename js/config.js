/* ============================================================
   config.js: pengaturan yang perlu kamu isi / ubah
   ============================================================ */

/* Data proyek Supabase (Supabase > Project Settings > API).
   Anon key aman ditaruh di sini karena data dilindungi Row Level Security.
   JANGAN pernah menaruh service_role key atau API key Gemini di file ini. */
const SUPABASE_URL = "https://fdmaahhdlavsjoyqkfgt.supabase.co/";
const SUPABASE_ANON_KEY = "GANTI-DENGAN-ANON-KEYeyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkbWFhaGhkbGF2c2pveXFrZmd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5MTM1NTEsImV4cCI6MjEwOTQ4OTU1MX0.2ux9y2BefKi_clkElvzj5w5AEs3JRbTZenFS4h9ThCg";

/* Alamat situs yang sudah online (akhiri dengan "/").
   Tautan di email (konfirmasi pendaftaran dan atur ulang kata sandi) SELALU mengarah ke sini,
   bukan ke alamat tempat situs sedang dibuka (mis. localhost).
   Kosongkan ("") untuk memakai alamat yang sedang dibuka, misalnya saat menguji secara lokal. */
const URL_SITUS = "https://notzelvin1.github.io/TUGAS-INFFF/";

const BUCKET = "materi";              // nama bucket Supabase Storage
const MAKS_UKURAN = 25 * 1024 * 1024; // ukuran file unggahan maksimal
const MAKS_TEKS = 600000;             // teks materi yang disimpan untuk AI (karakter)

/* To-do: tenggat <= jumlah jam ini (atau sudah lewat) tampil merah. */
const TENGGAT_DEKAT_JAM = 48;

/* ---------- Pemeriksaan & perapian otomatis (tidak perlu diubah) ---------- */
function periksaKonfigurasi(urlMentah, kunciMentah) {
  const buangKutip = (s) => String(s).trim().replace(/^["'`]+|["'`]+$/g, "");
  let url = buangKutip(urlMentah);
  let kunci = buangKutip(kunciMentah).replace(/\s+/g, "");
  let masalah = "";

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = "https://" + url;   // lupa menulis "https://"
  try {
    const u = new URL(url);
    url = u.origin;   // buang "/" di akhir dan tambahan seperti /rest/v1 atau /auth/v1 (penyebab "Invalid path specified in request URL")
    if (/(^|\.)supabase\.com$/i.test(u.hostname)) {
      masalah = "SUPABASE_URL berisi alamat dashboard (supabase.com). Pakai “Project URL” dari Project Settings > API, bentuknya https://xxxx.supabase.co.";
    }
  } catch {
    masalah = "SUPABASE_URL bukan alamat yang valid. Contoh yang benar: https://xxxx.supabase.co";
  }

  // Key rahasia (service_role / secret) melewati semua aturan keamanan, jadi tidak boleh ada di browser.
  let role = "";
  if (kunci.startsWith("eyJ")) {
    try {
      const b = kunci.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      role = JSON.parse(atob(b + "=".repeat((4 - (b.length % 4)) % 4))).role || "";
    } catch {}
  }
  if (role === "service_role" || kunci.startsWith("sb_secret_")) {
    masalah = "SUPABASE_ANON_KEY berisi key RAHASIA (service_role/secret) dan sengaja tidak dipakai. Ganti dengan anon/publishable key, lalu buat ulang key rahasia itu di dashboard Supabase.";
    kunci = "kunci-dibatalkan";
  }
  return { url, kunci, masalah };
}

const _placeholder = SUPABASE_URL.includes("GANTI") || SUPABASE_ANON_KEY.includes("GANTI");
const _cfg = periksaKonfigurasi(SUPABASE_URL, SUPABASE_ANON_KEY);
const SUPABASE_URL_BERSIH = _cfg.url;          // dipakai untuk membuat koneksi Supabase
const SUPABASE_KUNCI_BERSIH = _cfg.kunci;
const BELUM_DIATUR = _placeholder || _cfg.masalah !== "";   // true = jangan hubungi Supabase
const PESAN_KONFIGURASI = _placeholder
  ? "Isi SUPABASE_URL dan SUPABASE_ANON_KEY di js/config.js dulu (lihat README)."
  : _cfg.masalah;

// Dirapikan: pastikan berakhir dengan satu "/" (kosong tetap kosong).
const URL_SITUS_BERSIH = URL_SITUS.trim() ? URL_SITUS.trim().replace(/\/*$/, "/") : "";

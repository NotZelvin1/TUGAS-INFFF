/* ============================================================
   login.js: halaman Masuk / Daftar (login.html) dengan Supabase Auth
   Membutuhkan: config.js, cara-pakai.js
   Fitur: masuk, daftar, lupa kata sandi (tautan lewat email), dan
   membuat kata sandi baru dari tautan tersebut.
   ============================================================ */

const sb = supabase.createClient(SUPABASE_URL_BERSIH, SUPABASE_KUNCI_BERSIH);
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

/* Halaman tujuan setelah masuk: hanya file .html di folder yang sama (mencegah pengalihan ke situs lain). */
function amankanTujuan(t) {
  const aman = t && /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9_=&%.\-]*)?$/.test(t) && !/^login\.html/i.test(t);
  return aman ? t : "index.html";
}
const tujuan = amankanTujuan(params.get("lanjut"));
// Dibuka dari tautan "atur ulang kata sandi" di email?
const dariTautanReset = params.get("modus") === "reset" || location.hash.includes("type=recovery");
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
// Dibuka dari tautan konfirmasi pendaftaran di email?
const dariKonfirmasi = /(^|&)type=(signup|email|email_change|invite)(&|$)/.test(location.hash.replace(/^#/, ""));

/* ---------- Mode form ---------- */
const MODE = {
  masuk: { judul: "Selamat datang kembali", sub: "Masuk untuk membuka materi, jadwal, dan tugasmu.", tombol: "Masuk", email: true, sandi: true, sandi2: false, ac: "current-password" },
  daftar: { judul: "Buat akun baru", sub: "Datamu tersimpan di akunmu dan bisa dibuka dari perangkat mana pun.", tombol: "Daftar", email: true, sandi: true, sandi2: true, ac: "new-password" },
  lupa: { judul: "Lupa kata sandi?", sub: "Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.", tombol: "Kirim tautan", email: true, sandi: false, sandi2: false },
  baru: { judul: "Buat kata sandi baru", sub: "Pilih kata sandi baru untuk akunmu.", tombol: "Simpan kata sandi", email: false, sandi: true, sandi2: true, ac: "new-password" },
};
let mode = "masuk";

function pesan(teks, jenis) {
  const el = $("#pesan");
  el.textContent = teks || "";
  el.className = teks ? jenis || "" : "";
}

function setMode(m) {
  mode = m;
  const d = MODE[m];
  $("#judul").textContent = d.judul;
  $("#sub").textContent = d.sub;
  $("#btnKirim").textContent = d.tombol;
  $("#barisEmail").hidden = !d.email;
  $("#barisSandi").hidden = !d.sandi;
  $("#barisSandi2").hidden = !d.sandi2;
  $("#fSandi").autocomplete = d.ac || "off";
  $("#fSandi").placeholder = m === "daftar" || m === "baru" ? "Minimal 8 karakter" : "";
  $("#tabAuth").hidden = m === "lupa" || m === "baru";
  $("#tabMasuk").setAttribute("aria-selected", String(m === "masuk"));
  $("#tabDaftar").setAttribute("aria-selected", String(m === "daftar"));
  $("#linkLupa").hidden = m !== "masuk";
  $("#linkKembali").hidden = m !== "lupa";
  $("#linkKirimUlang").hidden = true;
  document.title = d.judul + " · Ruang Belajar";
  pesan("");
}

function sibuk(ya) {
  $("#btnKirim").disabled = ya;
  $("#btnKirim").textContent = ya ? "Memproses…" : MODE[mode].tombol;
}

/* Pesan galat Supabase (bahasa Inggris) -> bahasa Indonesia yang jelas. */
function terjemah(err) {
  const m = ((err && err.message) || "").toLowerCase();
  if (m.includes("invalid path specified")) return "Alamat Supabase tidak valid. Periksa SUPABASE_URL di js/config.js: pakai persis “Project URL” dari Project Settings > API (contoh: https://xxxx.supabase.co), tanpa tambahan apa pun di belakangnya.";
  if (m.includes("invalid api key") || m.includes("no api key")) return "API key Supabase salah. Periksa SUPABASE_ANON_KEY di js/config.js (pakai anon/publishable key dari Project Settings > API).";
  if (m.includes("requested path is invalid") || m.includes("redirect")) return "Alamat situs ini belum terdaftar di Supabase. Tambahkan di Authentication > URL Configuration (Site URL dan Redirect URLs).";
  if (m.includes("invalid login credentials")) return "Email atau kata sandi salah.";
  if (m.includes("email not confirmed")) return "Email belum dikonfirmasi. Cek kotak masuk (dan folder spam) untuk tautan konfirmasi.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Email ini sudah terdaftar. Silakan masuk.";
  if (m.includes("same password") || m.includes("different from the old")) return "Kata sandi baru harus berbeda dari yang lama.";
  if (m.includes("weak") || m.includes("pwned") || m.includes("easy to guess")) return "Kata sandi terlalu mudah ditebak. Pakai yang lebih panjang atau lebih unik.";
  if (m.includes("at least") && m.includes("character")) return "Kata sandi terlalu pendek.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled") || m.includes("signups are disabled")) return "Pendaftaran akun baru sedang dinonaktifkan.";
  if (m.includes("rate limit") || m.includes("too many") || (err && err.status === 429)) return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  if (m.includes("failed to fetch") || m.includes("network") || m.includes("load failed")) return "Tidak bisa terhubung ke Supabase. Periksa koneksi internet dan isi js/config.js.";
  return "Terjadi kesalahan: " + ((err && err.message) || "tidak diketahui");
}

// Alamat untuk tautan di email: situs online (URL_SITUS di config.js), bukan localhost.
const urlHalaman = (file) => new URL(file, URL_SITUS_BERSIH || location.href).href;
// Setelah konfirmasi email, pengguna kembali ke halaman login yang meneruskan mereka ke aplikasi.
const urlKonfirmasi = () => urlHalaman("login.html?lanjut=" + encodeURIComponent(tujuan));

/* ---------- Kirim form ---------- */
$("#formAuth").onsubmit = async (e) => {
  e.preventDefault();
  pesan("");
  const email = $("#fEmail").value.trim(), sandi = $("#fSandi").value, sandi2 = $("#fSandi2").value;

  if (MODE[mode].email && !/^\S+@\S+\.\S+$/.test(email)) return pesan("Masukkan alamat email yang valid.", "galat");
  if (mode === "masuk" && !sandi) return pesan("Masukkan kata sandi.", "galat");
  if ((mode === "daftar" || mode === "baru") && sandi.length < 8) return pesan("Kata sandi minimal 8 karakter.", "galat");
  if ((mode === "daftar" || mode === "baru") && sandi !== sandi2) return pesan("Kedua kata sandi tidak sama.", "galat");

  sibuk(true);
  try {
    if (mode === "masuk") {
      const { error } = await sb.auth.signInWithPassword({ email, password: sandi });
      if (error) throw error;
      location.replace(tujuan);
      return;
    }

    if (mode === "daftar") {
      const { data, error } = await sb.auth.signUp({ email, password: sandi, options: { emailRedirectTo: urlKonfirmasi() } });
      if (error) throw error;
      if (data.session) { location.replace(tujuan); return; }          // konfirmasi email dimatikan: langsung masuk
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        pesan("Email ini sudah terdaftar. Silakan masuk.", "galat");   // Supabase tidak mengirim error untuk kasus ini
      } else {
        pesan("Akun dibuat. Kami mengirim email konfirmasi ke " + email + ". Klik tautan di email itu, lalu masuk.", "info");
        $("#linkKirimUlang").hidden = false;
      }
      sibuk(false);
      return;
    }

    if (mode === "lupa") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: urlHalaman("login.html?modus=reset") });
      if (error) throw error;
      // Jawaban sengaja sama untuk email terdaftar maupun tidak, agar tidak membocorkan siapa yang punya akun.
      pesan("Jika email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek kotak masuk dan folder spam.", "info");
      sibuk(false);
      return;
    }

    if (mode === "baru") {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) throw new Error("Tautan sudah kedaluwarsa atau tidak valid. Minta tautan baru lewat “Lupa kata sandi?”.");
      const { error } = await sb.auth.updateUser({ password: sandi });
      if (error) throw error;
      pesan("Kata sandi diperbarui. Mengalihkan…", "info");
      setTimeout(() => location.replace(tujuan), 900);
      return;
    }
  } catch (err) {
    pesan(err && /Tautan sudah kedaluwarsa/.test(err.message) ? err.message : terjemah(err), "galat");
    // Akun ada tetapi emailnya belum dikonfirmasi: tawarkan kirim ulang (tautan lama bisa saja kedaluwarsa).
    $("#linkKirimUlang").hidden = !(err && /email not confirmed/i.test(err.message || ""));
    sibuk(false);
  }
};

/* ---------- Tombol & tautan ---------- */
$("#tabMasuk").onclick = () => setMode("masuk");
$("#tabDaftar").onclick = () => setMode("daftar");
$("#linkLupa").onclick = () => { setMode("lupa"); $("#fEmail").focus(); };
$("#linkKembali").onclick = () => setMode("masuk");
$("#linkKirimUlang").onclick = async () => {
  const email = $("#fEmail").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return pesan("Masukkan alamat email yang valid.", "galat");
  $("#linkKirimUlang").disabled = true;
  const { error } = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: urlKonfirmasi() } });
  $("#linkKirimUlang").disabled = false;
  if (error) return pesan(terjemah(error), "galat");
  pesan("Email konfirmasi dikirim ulang ke " + email + ". Cek kotak masuk dan folder spam.", "info");
};
$("#lihat").onclick = () => {
  const tampil = $("#fSandi").type === "password";
  $("#fSandi").type = $("#fSandi2").type = tampil ? "text" : "password";
  $("#lihat").textContent = tampil ? "Sembunyikan" : "Lihat";
  $("#lihat").setAttribute("aria-pressed", String(tampil));
};

/* ---------- Tautan email model "token_hash" ----------
   Cara kedua yang TIDAK bergantung pada Site URL / Redirect URLs di Supabase.
   Template email di Supabase diubah supaya tautannya langsung ke halaman ini:
     login.html?lanjut=index.html&token_hash={{ .TokenHash }}&type=signup
   Halaman ini lalu memverifikasi tokennya sendiri (lihat README untuk template emailnya). */
const TIPE_TAUTAN = /^(signup|email|recovery|invite|magiclink|email_change)$/;

async function verifikasiTautan(tokenHash, tipe) {
  // Token dibuang dari alamat halaman supaya tidak tersimpan di riwayat browser.
  history.replaceState(null, "", location.pathname + "?lanjut=" + encodeURIComponent(tujuan));
  setMode("masuk");
  pesan("Memverifikasi tautan…", "info");
  const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: tipe });
  if (error) {
    const lama = /expired|invalid|not found/i.test(error.message || "");
    pesan(lama ? "Tautan di email sudah kedaluwarsa, tidak valid, atau sudah pernah dipakai. Masuk lagi, lalu pilih “Kirim ulang email konfirmasi”, atau minta tautan baru lewat “Lupa kata sandi?”." : terjemah(error), "galat");
    return;
  }
  if (tipe === "recovery") { setMode("baru"); pesan("Tautan valid. Buat kata sandi baru untuk akunmu.", "info"); return; }
  pesan("Email berhasil dikonfirmasi. Mengalihkan ke aplikasi…", "info");
  setTimeout(() => location.replace(tujuan), 1300);
}

/* ---------- Mulai ---------- */
sb.auth.onAuthStateChange((evento) => { if (evento === "PASSWORD_RECOVERY") setMode("baru"); });

(async function mulai() {
  pasangCara();   // panduan muncul otomatis pada kunjungan pertama, sebelum pengguna masuk

  if (BELUM_DIATUR) {
    setMode("masuk");
    pesan(PESAN_KONFIGURASI, "galat");
    document.querySelectorAll("#formAuth input, #formAuth button, #tabAuth button").forEach((x) => { x.disabled = true; });
    return;
  }

  // Tautan email model token_hash (lihat verifikasiTautan di atas)
  const tokenHash = params.get("token_hash"), tipeTautan = params.get("type");
  if (tokenHash && TIPE_TAUTAN.test(tipeTautan || "")) { await verifikasiTautan(tokenHash, tipeTautan); return; }

  if (dariTautanReset) { setMode("baru"); return; }   // jangan alihkan: pengguna sedang membuat kata sandi baru

  setMode(params.get("modus") === "daftar" ? "daftar" : "masuk");

  // Tautan di email yang kedaluwarsa/tidak valid membawa kode galat di alamat halaman.
  const galatTautan = hashParams.get("error_description") || params.get("error_description");
  if (galatTautan) {
    history.replaceState(null, "", location.pathname + "?lanjut=" + encodeURIComponent(tujuan));
    const kedaluwarsa = /expired|invalid/i.test(galatTautan + " " + (hashParams.get("error_code") || ""));
    pesan(kedaluwarsa ? "Tautan di email sudah kedaluwarsa atau tidak valid. Masuk lagi, lalu pilih “Kirim ulang email konfirmasi”." : terjemah({ message: galatTautan }), "galat");
    $("#fEmail").focus();
    return;
  }

  // Supabase memproses tautan konfirmasi (token di alamat halaman) saat getSession() dipanggil.
  const { data } = await sb.auth.getSession();
  if (data.session) {
    if (dariKonfirmasi) {   // baru saja mengklik tautan konfirmasi di email
      pesan("Email berhasil dikonfirmasi. Mengalihkan ke aplikasi…", "info");
      setTimeout(() => location.replace(tujuan), 1300);
    } else location.replace(tujuan);   // sudah masuk
    return;
  }
  if (dariKonfirmasi) pesan("Email berhasil dikonfirmasi. Silakan masuk.", "info");
  $("#fEmail").focus();
})();
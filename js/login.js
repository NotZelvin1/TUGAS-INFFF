/* ============================================================
   login.js: halaman Masuk / Daftar (login.html) dengan Supabase Auth
   Membutuhkan: config.js, cara-pakai.js
   Fitur: masuk, daftar, lupa kata sandi (tautan lewat email), dan
   membuat kata sandi baru dari tautan tersebut.
   ============================================================ */

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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

const urlHalaman = (file) => new URL(file, location.href).href;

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
      const { data, error } = await sb.auth.signUp({ email, password: sandi, options: { emailRedirectTo: 'https://notzelvin1.github.io/TUGAS-INFFF/index.html'} });
      if (error) throw error;
      if (data.session) { location.replace(tujuan); return; }          // konfirmasi email dimatikan: langsung masuk
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        pesan("Email ini sudah terdaftar. Silakan masuk.", "galat");   // Supabase tidak mengirim error untuk kasus ini
      } else {
        pesan("Akun dibuat. Kami mengirim email konfirmasi ke " + email + ". Klik tautan di email itu, lalu masuk.", "info");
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
    sibuk(false);
  }
};

/* ---------- Tombol & tautan ---------- */
$("#tabMasuk").onclick = () => setMode("masuk");
$("#tabDaftar").onclick = () => setMode("daftar");
$("#linkLupa").onclick = () => { setMode("lupa"); $("#fEmail").focus(); };
$("#linkKembali").onclick = () => setMode("masuk");
$("#lihat").onclick = () => {
  const tampil = $("#fSandi").type === "password";
  $("#fSandi").type = $("#fSandi2").type = tampil ? "text" : "password";
  $("#lihat").textContent = tampil ? "Sembunyikan" : "Lihat";
  $("#lihat").setAttribute("aria-pressed", String(tampil));
};

/* ---------- Mulai ---------- */
sb.auth.onAuthStateChange((evento) => { if (evento === "PASSWORD_RECOVERY") setMode("baru"); });

(async function mulai() {
  pasangCara();   // panduan muncul otomatis pada kunjungan pertama, sebelum pengguna masuk

  if (BELUM_DIATUR) {
    setMode("masuk");
    pesan("Isi SUPABASE_URL dan SUPABASE_ANON_KEY di js/config.js dulu (lihat README).", "galat");
    document.querySelectorAll("#formAuth input, #formAuth button, #tabAuth button").forEach((x) => { x.disabled = true; });
    return;
  }

  if (dariTautanReset) { setMode("baru"); return; }   // jangan alihkan: pengguna sedang membuat kata sandi baru

  setMode(params.get("modus") === "daftar" ? "daftar" : "masuk");
  const { data } = await sb.auth.getSession();
  if (data.session) { location.replace(tujuan); return; }   // sudah masuk
  $("#fEmail").focus();
})();

/* ============================================================
   config.js: pengaturan yang perlu kamu isi / ubah
   ============================================================ */

/* Data proyek Supabase (Supabase > Project Settings > API).
   Anon key aman ditaruh di sini karena data dilindungi Row Level Security.
   JANGAN pernah menaruh service_role key atau API key Gemini di file ini. */
const SUPABASE_URL = "https://fdmaahhdlavsjoyqkfgt.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkbWFhaGhkbGF2c2pveXFrZmd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5MTM1NTEsImV4cCI6MjEwOTQ4OTU1MX0.2ux9y2BefKi_clkElvzj5w5AEs3JRbTZenFS4h9ThCg";

const BUCKET = "materi";              // nama bucket Supabase Storage
const MAKS_UKURAN = 25 * 1024 * 1024; // ukuran file unggahan maksimal
const MAKS_TEKS = 600000;             // teks materi yang disimpan untuk AI (karakter)

/* To-do: tenggat <= jumlah jam ini (atau sudah lewat) tampil merah. */
const TENGGAT_DEKAT_JAM = 48;

const BELUM_DIATUR = SUPABASE_URL.includes("GANTI") || SUPABASE_ANON_KEY.includes("GANTI");

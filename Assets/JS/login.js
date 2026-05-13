/* ============================================================
   LOGIN.JS — Logika halaman login
   ============================================================ */

// Tampilkan banner sukses jika baru saja register
const params = new URLSearchParams(window.location.search);
if (params.get('registered') === '1') {
  document.getElementById('auth-success').style.display = 'block';
}

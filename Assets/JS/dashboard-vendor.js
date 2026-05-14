/* ============================================================
   DASHBOARD-VENDOR.JS — Logika halaman dashboard vendor
   ============================================================ */

const VENDOR_COMP_KEY = 'teamup_vendor_competitions';
let currentUser = null;

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('vendor');
  if (!currentUser) return;

  // Tampilkan inisial user di avatar (sekarang menggunakan icon)
  document.getElementById('user-avatar').title =
    currentUser.nama || currentUser.username;

  // Upload poster trigger
  const btnUpload = document.getElementById('btn-upload-poster');
  const posterInput = document.getElementById('poster-input');
  if (btnUpload && posterInput) {
    btnUpload.addEventListener('click', () => posterInput.click());
    posterInput.addEventListener('change', () => {
      if (posterInput.files.length > 0) {
        btnUpload.textContent = '✅ ' + posterInput.files[0].name;
      }
    });
  }

  loadKompetisi();

  // Init Lucide icons
  lucide.createIcons();
});

// ===== LOAD & RENDER KOMPETISI =====
function loadKompetisi() {
  const allComps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const myComps  = allComps.filter(c => c.vendorUsername === currentUser.username);

  const listEl = document.getElementById('comp-card-list');

  if (myComps.length === 0) {
    listEl.innerHTML = `
      <div class="empty-comp">
        <span style="display:inline-block; margin-bottom:1rem; color:var(--primary);"><i data-lucide="trophy" style="width:48px;height:48px;"></i></span>
        <p>Belum ada kompetisi yang dibuat.<br>Gunakan form di bawah untuk membuat kompetisi pertama Anda!</p>
      </div>`;
    return;
  }

  listEl.innerHTML = myComps.map(c => `
    <div class="comp-card">
      <div class="comp-card-img"></div>
      <div class="comp-card-body">
        <h3>${c.nama}</h3>
        <p>${c.deskripsi || 'Tidak ada deskripsi.'}</p>
        <div class="comp-card-meta">
          <div class="meta-row"><strong>${c.deadline || 'Waktu Kompetisi'}</strong></div>
          <div class="meta-row">${c.lokasi || 'Online'}</div>
          <div class="meta-row"><strong>Prize Pools : ${c.prize || '-'}</strong></div>
        </div>
        <div class="comp-card-footer">
          <a href="#" class="btn-lihat-detail">Lihat Detail</a>
        </div>
      </div>
    </div>`).join('');
    
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// ===== BUAT KOMPETISI =====
function buatKompetisi() {
  const nama      = (document.getElementById('comp-nama')?.value || '').trim();
  const deadline  = (document.getElementById('comp-deadline')?.value || '').trim();
  const deskripsi = (document.getElementById('comp-deskripsi')?.value || '').trim();
  const lokasi    = (document.getElementById('comp-lokasi')?.value || '').trim();
  const prize     = (document.getElementById('comp-prize')?.value || '').trim();

  // Ambil kategori yang dicentang
  const kategoriChecked = [...document.querySelectorAll('input[name="kategori"]:checked')]
    .map(cb => cb.value);

  if (!nama || !prize) {
    alert('Nama kompetisi dan PrizePool wajib diisi!');
    return;
  }

  const allComps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  allComps.push({
    nama,
    deadline,
    deskripsi,
    lokasi,
    prize,
    kategori: kategoriChecked,
    vendorUsername: currentUser.username,
  });
  localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allComps));

  // Reset form
  ['comp-nama', 'comp-deadline', 'comp-deskripsi', 'comp-lokasi', 'comp-prize'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.querySelectorAll('input[name="kategori"]').forEach(cb => cb.checked = false);

  const posterInput = document.getElementById('poster-input');
  const btnUpload   = document.getElementById('btn-upload-poster');
  if (posterInput) posterInput.value = '';
  if (btnUpload) btnUpload.innerHTML = '<i data-lucide="upload"></i> Upload Poster';
  lucide.createIcons();

  loadKompetisi();

  // Scroll ke daftar kompetisi
  document.getElementById('comp-card-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ============================================================
   DASHBOARD-PESERTA.JS — Logika halaman dashboard peserta
   ============================================================ */

// ===== DATA KOMPETISI =====
const competitions = [
  { nama: 'Nama kompetisi', kategori: 'UIUX Design', waktu: 'Waktu Kompetisi', tipe: 'Online', prize: 'Rp. 1.xxx.xxx' },
  { nama: 'Nama kompetisi', kategori: 'UIUX Design', waktu: 'Waktu Kompetisi', tipe: 'Online', prize: 'Rp. 1.xxx.xxx' },
  { nama: 'Nama kompetisi', kategori: 'Web Developer', waktu: 'Waktu Kompetisi', tipe: 'Online', prize: 'Rp. 1.xxx.xxx' },
  { nama: 'Nama kompetisi', kategori: 'Web Developer', waktu: 'Waktu Kompetisi', tipe: 'Online', prize: 'Rp. 1.xxx.xxx' },
  { nama: 'Nama kompetisi', kategori: 'Find The Flag', waktu: 'Waktu Kompetisi', tipe: 'Online', prize: 'Rp. 1.xxx.xxx' },
];

const TEAM_KEY = 'teamup_teams';
let activeFilter = 'semua';
let currentUser = null;

// ===== GUARD AUTH =====
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('peserta');
  if (!currentUser) return;

  // Isi info user di header
  const initial = (currentUser.nama || currentUser.username).charAt(0).toUpperCase();
  document.getElementById('user-avatar').textContent = initial;
  document.getElementById('user-avatar').title = currentUser.nama || currentUser.username;

  // Render kompetisi awal
  renderKompetisi(competitions);

  // Daftarkan event navigasi
  document.querySelectorAll('.dash-nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = link.getAttribute('href').replace('#', '');
      showSection(target);
    });
  });

  // Init Lucide icons
  lucide.createIcons();
});

// ===== NAVIGASI SECTION =====
function showSection(id) {
  document.querySelectorAll('.dash-section').forEach(s => s.style.display = 'none');
  document.getElementById(id).style.display = 'block';

  document.querySelectorAll('.dash-nav-link').forEach(a => a.classList.remove('active'));
  const navMap = {
    'join-kompetisi': 'nav-join-kompetisi',
    'join-team':      'nav-join-team',
    'buat-team':      'nav-buat-team',
  };
  const navEl = document.getElementById(navMap[id]);
  if (navEl) navEl.classList.add('active');
}

// ===== FILTER & RENDER KOMPETISI =====
function setFilter(val, btn) {
  activeFilter = val;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  filterKompetisi();
}

function filterKompetisi() {
  const query = document.getElementById('search-input').value.toLowerCase();
  let filtered = competitions;

  if (activeFilter !== 'semua') {
    filtered = filtered.filter(c =>
      c.kategori.toLowerCase().includes(activeFilter.toLowerCase()));
  }

  if (query) {
    filtered = filtered.filter(c =>
      c.nama.toLowerCase().includes(query) ||
      c.kategori.toLowerCase().includes(query));
  }

  renderKompetisi(filtered);
}

function renderKompetisi(list) {
  const container = document.getElementById('competition-sections');

  // Kelompokkan per kategori
  const grouped = {};
  list.forEach(c => {
    if (!grouped[c.kategori]) grouped[c.kategori] = [];
    grouped[c.kategori].push(c);
  });

  if (Object.keys(grouped).length === 0) {
    container.innerHTML = '<p class="empty-msg">Tidak ada kompetisi yang ditemukan.</p>';
    return;
  }

  container.innerHTML = Object.entries(grouped).map(([kat, items]) => `
    <div class="category-section">
      <h2 class="category-title">${kat}</h2>
      <div class="comp-list">
        ${items.map(c => `
          <div class="comp-card">
            <div class="comp-card-image"></div>
            <div class="comp-card-body">
              <h3>${c.nama}</h3>
              <p>Lorem ipsum dolor sit amet consectetur. Interdum pharetra vitae lorem turpis sed
              tincidunt nisl est. Quis erat ac laoreet fermentum. Leo placerat vel egestas dui at
              fringilla. Id vitae elit mi sed mollis omare porta molestie. Odio feugiat sit pulvinar
              imperdiet. Praesent id volutpat blandit vitae. Ultricies porta et</p>
              <div class="comp-card-meta">
                <div class="meta-row"><strong>${c.waktu}</strong></div>
                <div class="meta-row">${c.tipe}</div>
                <div class="meta-row"><strong>Prize Pools : ${c.prize}</strong></div>
              </div>
              <div class="comp-card-footer">
                <a href="#" class="btn-lihat-detail">Lihat Detail</a>
              </div>
            </div>
          </div>`).join('')}
      </div>
      <div class="lihat-lainnya-wrapper">
        <button class="btn-lihat-lainnya">Lihat Lainnya</button>
      </div>
    </div>`).join('');
}

// ===== BUAT TIM =====
function buatTim() {
  const nama      = document.getElementById('team-nama').value.trim();
  const kategori  = document.getElementById('team-kategori').value;
  const max       = document.getElementById('team-max').value;
  const deskripsi = document.getElementById('team-deskripsi').value.trim();

  if (!nama || !kategori || !max) {
    alert('Nama tim, kategori, dan maksimal anggota wajib diisi!');
    return;
  }

  const teams = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
  teams.push({
    nama,
    kategori,
    max,
    deskripsi,
    ketua: currentUser.username,
    anggota: [currentUser.username],
  });
  localStorage.setItem(TEAM_KEY, JSON.stringify(teams));

  // Reset form
  ['team-nama', 'team-max', 'team-deskripsi'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('team-kategori').value = '';

  loadMyTeams();
  alert(`Tim "${nama}" berhasil dibuat!`);
}

function loadMyTeams() {
  const teams   = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
  const myTeams = teams.filter(t =>
    t.ketua === currentUser.username || t.anggota.includes(currentUser.username));

  const section = document.getElementById('my-teams-section');
  const list    = document.getElementById('my-teams-list');

  if (myTeams.length === 0) { section.style.display = 'none'; return; }

  section.style.display = 'block';
  list.innerHTML = myTeams.map(t => `
    <div class="team-card">
      <div class="team-avatar">👥</div>
      <div class="team-info">
        <div class="team-name">
          ${t.nama}
          ${t.ketua === currentUser.username ? '<span class="badge-ketua">Ketua</span>' : ''}
        </div>
        <div class="team-meta">${t.anggota.length}/${t.max} anggota &nbsp;·&nbsp; ${t.kategori}</div>
      </div>
    </div>`).join('');
}

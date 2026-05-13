/* ============================================================
   HOME.JS — Fungsionalitas halaman utama (search kompetisi)
   ============================================================ */

// ===== DATA KOMPETISI =====
const allCompetitions = [
  {
    nama: 'UI/UX Design Challenge 2025',
    deskripsi: 'Kompetisi desain antarmuka pengguna tingkat nasional. Tampilkan kreativitas dan kemampuan desainmu untuk menciptakan solusi terbaik.',
    waktu: '20 Juni 2025',
    tipe: 'Online',
    prize: 'Rp. 5.000.000',
    kategori: 'UIUX Design',
  },
  {
    nama: 'Web Developer Hackathon',
    deskripsi: 'Hackathon pengembangan web selama 48 jam. Bangun aplikasi inovatif menggunakan teknologi web terkini bersama timmu.',
    waktu: '15 Juli 2025',
    tipe: 'Hybrid',
    prize: 'Rp. 10.000.000',
    kategori: 'Web Developer',
  },
  {
    nama: 'Find The Flag CTF Competition',
    deskripsi: 'Capture The Flag competition untuk para ahli keamanan siber. Pecahkan tantangan kriptografi, web exploitation, dan reverse engineering.',
    waktu: '1 Agustus 2025',
    tipe: 'Online',
    prize: 'Rp. 7.500.000',
    kategori: 'Cybersecurity',
  },
  {
    nama: 'Data Science Open Challenge',
    deskripsi: 'Kompetisi analitik data dan machine learning. Gunakan dataset nyata untuk membangun model prediktif terbaik.',
    waktu: '5 September 2025',
    tipe: 'Online',
    prize: 'Rp. 8.000.000',
    kategori: 'Data Science',
  },
  {
    nama: 'Mobile App Design Sprint',
    deskripsi: 'Desain aplikasi mobile dalam waktu 72 jam. Ciptakan prototipe yang intuitif dan menarik untuk pengguna masa kini.',
    waktu: '10 Oktober 2025',
    tipe: 'Online',
    prize: 'Rp. 6.000.000',
    kategori: 'UIUX Design',
  },
  {
    nama: 'Backend Engineering Competition',
    deskripsi: 'Tantangan rekayasa backend: desain API, optimasi database, dan arsitektur sistem berskala tinggi.',
    waktu: '20 Oktober 2025',
    tipe: 'Online',
    prize: 'Rp. 9.000.000',
    kategori: 'Web Developer',
  },
];

// ===== ELEMEN DOM =====
const searchInput  = document.getElementById('search-input');
const searchBtn    = document.getElementById('search-btn');
const compList     = document.getElementById('competition-list');
const searchResult = document.getElementById('search-result-info');

// ===== RENDER KARTU =====
function renderCards(list) {
  if (list.length === 0) {
    compList.innerHTML = `
      <div class="search-empty">
        <span class="search-empty-icon">🔍</span>
        <p>Tidak ada kompetisi yang cocok dengan "<strong>${searchInput.value}</strong>"</p>
        <button class="btn-reset-search" onclick="resetSearch()">Tampilkan Semua</button>
      </div>`;
    return;
  }

  compList.innerHTML = list.map(c => `
    <div class="card" data-nama="${c.nama.toLowerCase()}" data-kategori="${c.kategori.toLowerCase()}">
      <div class="card-image"></div>
      <div class="card-body">
        <h3>${highlight(c.nama)}</h3>
        <p>${c.deskripsi}</p>
        <div class="card-meta">
          <div class="meta-item"><strong>Waktu Kompetisi</strong></div>
          <div class="meta-item">${c.tipe}</div>
          <div class="meta-item">Prize Pools : ${c.prize}</div>
        </div>
        <div class="card-footer">
          <a href="pages/login.html" class="btn-detail">Lihat Detail</a>
        </div>
      </div>
    </div>`).join('');
}

// ===== HIGHLIGHT TEKS YANG COCOK =====
let currentQuery = '';
function highlight(text) {
  if (!currentQuery) return text;
  const regex = new RegExp(`(${currentQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

// ===== FUNGSI SEARCH =====
function doSearch() {
  currentQuery = searchInput.value.trim();
  const q = currentQuery.toLowerCase();

  if (!q) {
    resetSearch();
    return;
  }

  const filtered = allCompetitions.filter(c =>
    c.nama.toLowerCase().includes(q) ||
    c.kategori.toLowerCase().includes(q) ||
    c.deskripsi.toLowerCase().includes(q)
  );

  // Update info hasil pencarian
  searchResult.textContent = filtered.length > 0
    ? `Menampilkan ${filtered.length} hasil untuk "${currentQuery}"`
    : '';
  searchResult.style.display = filtered.length > 0 ? 'block' : 'none';

  renderCards(filtered);

  // Scroll ke hasil
  compList.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetSearch() {
  currentQuery = '';
  searchInput.value = '';
  searchResult.style.display = 'none';
  renderCards(allCompetitions);
}

// ===== EVENT LISTENERS =====
document.addEventListener('DOMContentLoaded', () => {
  // Render semua kompetisi saat halaman dimuat
  renderCards(allCompetitions);

  // Search saat tekan Enter
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') doSearch();
  });

  // Real-time search saat mengetik
  searchInput.addEventListener('input', () => {
    if (searchInput.value === '') resetSearch();
  });

  // Klik tombol Cari Kompetisi
  searchBtn.addEventListener('click', doSearch);

  // Init lucide icons
  lucide.createIcons();
});

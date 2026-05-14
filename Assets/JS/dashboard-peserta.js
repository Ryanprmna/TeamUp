/* ============================================================
   DASHBOARD-PESERTA.JS — Logika halaman dashboard peserta
   ============================================================ */

// ===== DATA KOMPETISI =====
const VENDOR_COMP_KEY = 'teamup_vendor_competitions';

function getVendorCompetitions() {
  return JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
}

const TEAM_KEY  = 'teamup_teams';
const NOTIF_KEY = 'teamup_notifications';

let activeFilter = 'semua';
let currentUser  = null;
let currentViewedComp = null;

/* ──────────────────────────────────────────────────────────
   HELPERS — Tim
   ────────────────────────────────────────────────────────── */

/** Baca semua tim dari localStorage */
function getAllTeams() {
  return JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
}

/** Simpan semua tim ke localStorage */
function saveAllTeams(teams) {
  localStorage.setItem(TEAM_KEY, JSON.stringify(teams));
}

/** Cari satu tim berdasarkan ID uniknya */
function getTeamById(teamId) {
  return getAllTeams().find(t => t.id === teamId) || null;
}

/** Migrasi data lama yang belum punya ID → tambahkan ID otomatis */
function migrateTeams() {
  const teams   = getAllTeams();
  let changed   = false;
  teams.forEach(t => {
    if (!t.id) {
      t.id    = 'team_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      changed = true;
    }
    if (typeof t.max === 'string') { t.max = parseInt(t.max); changed = true; }
    if (!Array.isArray(t.anggota)) { t.anggota = [t.ketua]; changed = true; }
  });
  if (changed) saveAllTeams(teams);
}

/**
 * Bersihkan notifikasi yang tidak valid:
 * - teamId kosong / undefined
 * - merujuk ke tim yang sudah tidak ada
 * - request duplikat (pending > 1 untuk user+tim yang sama)
 */
function cleanStaleNotifs() {
  const teams  = getAllTeams();
  const teamIds = new Set(teams.map(t => t.id).filter(Boolean));
  let   notifs = getAllNotifs();

  // Hapus notif join_request tanpa teamId atau tim sudah tidak ada
  const seen = new Set(); // key: `dari__teamId` — cegah duplikat pending
  notifs = notifs.filter(n => {
    // Notif tipe lain (join_response, dll) — biarkan
    if (n.tipe !== 'join_request') return true;

    // Harus punya teamId yang valid
    if (!n.teamId || !teamIds.has(n.teamId)) return false;

    // Hapus duplikat pending (simpan hanya yang paling baru)
    if (n.status === 'pending') {
      const key = `${n.dari}__${n.teamId}`;
      if (seen.has(key)) return false;
      seen.add(key);
    }

    return true;
  });

  saveAllNotifs(notifs);
}

/* ──────────────────────────────────────────────────────────
   HELPERS — Notifikasi
   ────────────────────────────────────────────────────────── */

function getAllNotifs() {
  return JSON.parse(localStorage.getItem(NOTIF_KEY) || '[]');
}

function saveAllNotifs(notifs) {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs));
}

/* ──────────────────────────────────────────────────────────
   INIT
   ────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('peserta');
  if (!currentUser) return;

  // Migrasi data lama (jika ada) agar semua tim punya ID
  migrateTeams();

  // Bersihkan notifikasi stale/korup (teamId undefined, tim sudah tidak ada, duplikat)
  cleanStaleNotifs();

  // Avatar header setup
  const avatarEl = document.getElementById('user-avatar');
  avatarEl.title = currentUser.nama || currentUser.username;
  document.getElementById('profile-dropdown-name').textContent = currentUser.nama || currentUser.username;
  document.getElementById('profile-dropdown-username').textContent = '@' + currentUser.username;
  if (currentUser.avatarBase64) {
    document.getElementById('header-avatar-icon').style.display = 'none';
    const imgEl = document.getElementById('header-avatar-img');
    imgEl.src = currentUser.avatarBase64;
    imgEl.style.display = 'block';
  }

  // Render
  const vendorComps = getVendorCompetitions();
  renderKompetisi(vendorComps);
  loadMyTeams();
  renderJoinTeam();
  updateNotifBadge();

  // Navigasi section
  document.querySelectorAll('.dash-nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      showSection(link.getAttribute('href').replace('#', ''));
    });
  });

  // Bell notifikasi
  document.getElementById('btn-notif').addEventListener('click', toggleNotifPanel);

  // Tutup panel jika klik di luar
  document.addEventListener('click', e => {
    const notifPanel = document.getElementById('notif-panel');
    const bellBtn  = document.getElementById('btn-notif');
    if (notifPanel && bellBtn && !notifPanel.contains(e.target) && !bellBtn.contains(e.target)) {
      notifPanel.classList.remove('open');
    }
    
    const profilePanel = document.getElementById('profile-panel');
    const avatarBtn = document.getElementById('user-avatar');
    if (profilePanel && avatarBtn && !profilePanel.contains(e.target) && !avatarBtn.contains(e.target)) {
      profilePanel.style.display = 'none';
    }
  });

  lucide.createIcons();
});

/* ──────────────────────────────────────────────────────────
   PENGATURAN PROFIL
   ────────────────────────────────────────────────────────── */
function toggleProfilePanel() {
  const panel = document.getElementById('profile-panel');
  if (panel.style.display === 'none' || panel.style.display === '') {
    panel.style.display = 'flex';
  } else {
    panel.style.display = 'none';
  }
}

function openProfileModal() {
  document.getElementById('profile-panel').style.display = 'none';
  document.getElementById('modal-settings').style.display = 'flex';
  
  // Populate form
  document.getElementById('input-username').value = currentUser.username;
  document.getElementById('input-nama').value = currentUser.nama || '';
  document.getElementById('input-deskripsi').value = currentUser.deskripsi || '';
  document.getElementById('input-github').value = currentUser.github || '';
  
  const previewIcon = document.getElementById('preview-avatar-icon');
  const previewImg = document.getElementById('preview-avatar-img');
  
  if (currentUser.avatarBase64) {
    previewIcon.style.display = 'none';
    previewImg.src = currentUser.avatarBase64;
    previewImg.style.display = 'block';
  } else {
    previewIcon.style.display = 'block';
    previewImg.style.display = 'none';
    previewImg.src = '';
  }
}

function closeProfileModal() {
  document.getElementById('modal-settings').style.display = 'none';
}

function handleAvatarSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const base64Data = e.target.result;
      document.getElementById('preview-avatar-icon').style.display = 'none';
      const imgEl = document.getElementById('preview-avatar-img');
      imgEl.src = base64Data;
      imgEl.style.display = 'block';
      // Simpan sementara di img element data attribute untuk nanti di-save
      imgEl.setAttribute('data-new-avatar', base64Data);
    };
    reader.readAsDataURL(file);
  }
}

function saveProfile() {
  const newNama = document.getElementById('input-nama').value.trim();
  const newDeskripsi = document.getElementById('input-deskripsi').value.trim();
  const newGithub = document.getElementById('input-github').value.trim();
  
  const imgEl = document.getElementById('preview-avatar-img');
  const newAvatar = imgEl.getAttribute('data-new-avatar'); // bisa null jika tidak diganti
  
  // Update currentUser
  currentUser.nama = newNama || currentUser.username;
  currentUser.deskripsi = newDeskripsi;
  currentUser.github = newGithub;
  if (newAvatar) {
    currentUser.avatarBase64 = newAvatar;
  }
  
  // Update users di localStorage
  const users = getUsers();
  const uIdx = users.findIndex(u => u.username === currentUser.username);
  if (uIdx > -1) {
    users[uIdx].nama = currentUser.nama;
    users[uIdx].deskripsi = currentUser.deskripsi;
    users[uIdx].github = currentUser.github;
    if (newAvatar) users[uIdx].avatarBase64 = currentUser.avatarBase64;
    saveUsers(users);
  }
  
  // Update session
  setSession(currentUser);
  
  // Update Header UI
  document.getElementById('profile-dropdown-name').textContent = currentUser.nama;
  if (currentUser.avatarBase64) {
    document.getElementById('header-avatar-icon').style.display = 'none';
    const hImg = document.getElementById('header-avatar-img');
    hImg.src = currentUser.avatarBase64;
    hImg.style.display = 'block';
  }
  
  // Clear temporary data attribute
  imgEl.removeAttribute('data-new-avatar');
  
  alert('Profil berhasil diperbarui!');
  closeProfileModal();
}

/* ──────────────────────────────────────────────────────────
   LIHAT PROFIL ANGGOTA LAIN
   ────────────────────────────────────────────────────────── */
function showUserProfile(username) {
  const users = getUsers();
  const user = users.find(u => u.username === username);
  if (!user) {
    alert('Data profil tidak ditemukan.');
    return;
  }
  
  document.getElementById('view-nama').textContent = user.nama || user.username;
  document.getElementById('view-username').textContent = '@' + user.username;
  document.getElementById('view-deskripsi').textContent = user.deskripsi || 'Belum ada deskripsi.';
  
  const ghLink = document.getElementById('view-github');
  if (user.github) {
    ghLink.href = user.github;
    ghLink.style.display = 'inline-flex';
  } else {
    ghLink.style.display = 'none';
  }
  
  const viewIcon = document.getElementById('view-avatar-icon');
  const viewImg = document.getElementById('view-avatar-img');
  
  if (user.avatarBase64) {
    viewIcon.style.display = 'none';
    viewImg.src = user.avatarBase64;
    viewImg.style.display = 'block';
  } else {
    viewIcon.style.display = 'block';
    viewImg.style.display = 'none';
    viewImg.src = '';
  }
  
  document.getElementById('modal-user-profile').style.display = 'flex';
}

function closeUserProfileModal() {
  document.getElementById('modal-user-profile').style.display = 'none';
}

/* ──────────────────────────────────────────────────────────
   NAVIGASI
   ────────────────────────────────────────────────────────── */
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

/* ──────────────────────────────────────────────────────────
   FILTER & RENDER KOMPETISI
   ────────────────────────────────────────────────────────── */
function setFilter(val, btn) {
  activeFilter = val;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  filterKompetisi();
}

function filterKompetisi() {
  const query = document.getElementById('search-input').value.toLowerCase();
  let filtered = getVendorCompetitions();

  if (activeFilter !== 'semua') {
    filtered = filtered.filter(c => {
      if (Array.isArray(c.kategori)) {
        return c.kategori.some(kat => kat.toLowerCase().includes(activeFilter.toLowerCase()));
      }
      return c.kategori && c.kategori.toLowerCase().includes(activeFilter.toLowerCase());
    });
  }
  if (query) {
    filtered = filtered.filter(c => {
      const matchName = c.nama.toLowerCase().includes(query);
      let matchCat = false;
      if (Array.isArray(c.kategori)) {
        matchCat = c.kategori.some(kat => kat.toLowerCase().includes(query));
      } else {
        matchCat = c.kategori && c.kategori.toLowerCase().includes(query);
      }
      return matchName || matchCat;
    });
  }
  renderKompetisi(filtered);
}

function renderKompetisi(list) {
  const container = document.getElementById('competition-sections');
  const grouped   = {};
  list.forEach(c => {
    let cats = Array.isArray(c.kategori) ? c.kategori : [c.kategori || 'Lainnya'];
    if (cats.length === 0) cats = ['Lainnya'];
    cats.forEach(kat => {
      if (!grouped[kat]) grouped[kat] = [];
      grouped[kat].push(c);
    });
  });

  if (Object.keys(grouped).length === 0) {
    container.innerHTML = '<p class="empty-msg">Tidak ada kompetisi yang ditemukan.</p>';
    return;
  }

  container.innerHTML = Object.entries(grouped).map(([kat, items]) => `
    <div class="category-section">
      <h2 class="category-title">${kat}</h2>
      <div class="comp-list">
        ${items.map(c => {
          const kategoriStr = Array.isArray(c.kategori) ? c.kategori.join(', ') : (c.kategori || '-');
          const posterHtml = c.posterBase64 
            ? `<img src="${c.posterBase64}" alt="Poster" style="width:100%; height:100%; object-fit:cover;">`
            : '';
            
          const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
          const registeredCount = allRegistrations.filter(r => r.compName === c.nama && r.compVendor === c.vendorUsername).length;

          return `
          <div class="comp-card">
            <div class="comp-card-image">${posterHtml}</div>
            <div class="comp-card-body">
              <h3>${c.nama}</h3>
              <p>${c.deskripsi || 'Belum ada deskripsi.'}</p>
              <div class="comp-card-meta">
                <div class="meta-row" style="display:flex; align-items:center; gap:0.5rem;"><strong><i data-lucide="calendar" style="width:16px;height:16px;"></i> ${c.deadline || 'Waktu Kompetisi'}</strong></div>
                <div class="meta-row" style="display:flex; align-items:center; gap:0.5rem;"><i data-lucide="map-pin" style="width:16px;height:16px;"></i> ${c.lokasi || 'Online'}</div>
                <div class="meta-row" style="display:flex; align-items:center; gap:0.5rem;"><strong><i data-lucide="trophy" style="width:16px;height:16px;"></i> Prize Pools : ${c.prize || 'Rp. 1.xxx.xxx'}</strong></div>
                <div class="meta-row" style="color: var(--primary); font-weight: 600; display:flex; align-items:center; gap:0.5rem;"><i data-lucide="tag" style="width:16px;height:16px;"></i> ${kategoriStr}</div>
                <div class="meta-row" style="color: #059669; font-weight: 600; display:flex; align-items:center; gap:0.5rem;"><i data-lucide="users" style="width:16px;height:16px;"></i> Pendaftar: ${registeredCount} Tim</div>
              </div>
              <div class="comp-card-footer">
                <a href="#" class="btn-lihat-detail" onclick="showDetail('${encodeURIComponent(JSON.stringify(c))}'); return false;">Lihat Detail</a>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`).join('');
    
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/* ──────────────────────────────────────────────────────────
   TAMPILKAN DETAIL KOMPETISI
   ────────────────────────────────────────────────────────── */
function showDetail(encodedData) {
  try {
    const c = JSON.parse(decodeURIComponent(encodedData));
    
    document.getElementById('detail-nama').textContent = c.nama;
    document.getElementById('detail-deskripsi').textContent = c.deskripsi || 'Belum ada deskripsi.';
    document.getElementById('detail-waktu').textContent = c.deadline || 'Waktu Kompetisi';
    document.getElementById('detail-lokasi').textContent = c.lokasi || 'Online';
    document.getElementById('detail-prize').textContent = c.prize || 'Rp. 1.xxx.xxx';
    
    const kategoriStr = Array.isArray(c.kategori) ? c.kategori.join(', ') : (c.kategori || '-');
    document.getElementById('detail-kategori').textContent = kategoriStr;

    const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
    const registeredCount = allRegistrations.filter(r => r.compName === c.nama && r.compVendor === c.vendorUsername).length;
    
    // Pastikan ada elemen id="detail-pendaftar" di html
    const detailPendaftarEl = document.getElementById('detail-pendaftar');
    if (detailPendaftarEl) {
      detailPendaftarEl.textContent = `${registeredCount} Tim`;
    } else {
      // Jika belum ada, kita sisipkan dinamis ke .detail-info-box
      const infoBox = document.querySelector('.detail-info-box');
      if (infoBox && !document.getElementById('detail-pendaftar-inserted')) {
        infoBox.insertAdjacentHTML('beforeend', `
          <div class="detail-info-item" id="detail-pendaftar-inserted">
            <span class="info-label">Jumlah Pendaftar</span>
            <strong class="info-value" style="color: #059669;" id="detail-pendaftar-value">${registeredCount} Tim</strong>
          </div>
        `);
      } else if (document.getElementById('detail-pendaftar-value')) {
        document.getElementById('detail-pendaftar-value').textContent = `${registeredCount} Tim`;
      }
    }

    const bannerEl = document.getElementById('detail-banner');
    if (c.posterBase64) {
      bannerEl.innerHTML = `<img src="${c.posterBase64}" style="width:100%; height:100%; object-fit:cover; display:block;" alt="Poster" />`;
    } else {
      bannerEl.innerHTML = '';
    }

    // Simpan data kompetisi yang sedang dilihat
    currentViewedComp = c;

    // Populate dropdown tim (hanya tim di mana currentUser = ketua)
    const selectEl = document.getElementById('detail-team-select');
    if (selectEl) {
      selectEl.innerHTML = '<option value="">-- Pilih Tim Kamu --</option>';
      const myLedTeams = getAllTeams().filter(t => t.ketua === currentUser.username);
      myLedTeams.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.nama;
        selectEl.appendChild(opt);
      });
    }

    // Tampilkan halamannya
    showSection('detail-kompetisi');
    
    // Scroll ke paling atas
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    alert("Gagal memuat detail kompetisi.");
    console.error(error);
  }
}

/* ──────────────────────────────────────────────────────────
   DAFTAR KOMPETISI
   ────────────────────────────────────────────────────────── */
const REGISTRATION_KEY = 'teamup_registrations';

function daftarKompetisi() {
  if (!currentViewedComp) return;
  const selectEl = document.getElementById('detail-team-select');
  if (!selectEl) return;

  const teamId = selectEl.value;
  
  if (!teamId) {
    alert('Silakan pilih tim kamu terlebih dahulu. Hanya ketua tim yang bisa mendaftar!');
    return;
  }
  
  const team = getTeamById(teamId);
  if (!team) return;
  
  const regs = JSON.parse(localStorage.getItem(REGISTRATION_KEY) || '[]');
  
  // Cek apakah tim ini sudah terdaftar di kompetisi ini
  const sudahDaftar = regs.some(r => r.teamId === teamId && r.compName === currentViewedComp.nama);
  if (sudahDaftar) {
    alert(`Tim "${team.nama}" sudah terdaftar di kompetisi ini!`);
    return;
  }
  
  // Lakukan pendaftaran
  regs.push({
    id: 'reg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    teamId: team.id,
    teamName: team.nama,
    compName: currentViewedComp.nama,
    compVendor: currentViewedComp.vendorUsername,
    waktuDaftar: Date.now(),
    notifVendorDibaca: false
  });
  
  localStorage.setItem(REGISTRATION_KEY, JSON.stringify(regs));
  
  alert(`✅ Berhasil! Tim "${team.nama}" telah terdaftar pada kompetisi ${currentViewedComp.nama}.`);
  // Update UI detail pendaftar
  showDetail(encodeURIComponent(JSON.stringify(currentViewedComp)));
  
  // Kembali ke halaman sebelumnya
  showSection('join-kompetisi');
}

/* ──────────────────────────────────────────────────────────
   TIM SAYA — hanya tim milik currentUser
   ────────────────────────────────────────────────────────── */
function loadMyTeams() {
  // Gunakan username currentUser sebagai filter — data user lain tidak ikut masuk
  const allTeams = getAllTeams();
  const myTeams  = allTeams.filter(t =>
    t.ketua === currentUser.username ||
    (Array.isArray(t.anggota) && t.anggota.includes(currentUser.username))
  );

  const section = document.getElementById('my-teams-section');
  const list    = document.getElementById('my-teams-list');

  if (myTeams.length === 0) {
    section.style.display = 'none';
  } else {
    section.style.display = 'block';

    list.innerHTML = myTeams.map(t => {
      const isKetua = t.ketua === currentUser.username;

      // Ambil request pending menggunakan ID tim (bukan nama+ketua)
      const requests = getPendingRequestsById(t.id);
      const reqBadge = (isKetua && requests.length > 0)
        ? `<span class="badge-req">${requests.length}</span>`
        : '';

      const reqHTML = (isKetua && requests.length > 0) ? `
        <div class="req-list">
          <div class="req-list-title" style="display:flex;align-items:center;gap:0.5rem;"><i data-lucide="hourglass" style="width:16px;height:16px;"></i> Permintaan Bergabung</div>
          ${requests.map(r => `
            <div class="req-item" id="req-${r.id}">
              <span class="req-username" style="display:flex;align-items:center;gap:0.5rem;"><i data-lucide="user" style="width:16px;height:16px;"></i> ${r.namaDari || r.dari}</span>
              <div class="req-actions">
                <button class="btn-terima" onclick="terimaRequest('${r.id}','${t.id}')">Terima</button>
                <button class="btn-tolak"  onclick="tolakRequest('${r.id}','${t.id}')">Tolak</button>
              </div>
            </div>`).join('')}
        </div>` : '';

      const actionBtn = isKetua
        ? `<button class="btn-hapus-tim" style="width: 100%; display:flex; align-items:center; justify-content:center; gap:0.5rem;" onclick="hapusTim('${t.id}')"><i data-lucide="trash-2" style="width:16px;height:16px;"></i> Hapus Tim</button>`
        : `<button class="btn-keluar-tim" style="width: 100%; display:flex; align-items:center; justify-content:center; gap:0.5rem;" onclick="keluarTim('${t.id}')"><i data-lucide="log-out" style="width:16px;height:16px;"></i> Keluar Tim</button>`;

      return `
        <div class="team-card team-card--my">
          <div class="team-avatar"><i data-lucide="users"></i></div>
          <div class="team-info">
            <div class="team-name">
              ${t.nama}
              ${isKetua ? '<span class="badge-ketua">Ketua</span>' : ''}
              ${reqBadge}
            </div>
            <div class="team-meta">${t.anggota.length}/${t.max} anggota &nbsp;·&nbsp; ${t.kategori}</div>
            ${t.deskripsi ? `<div class="team-desc">${t.deskripsi}</div>` : ''}
            ${reqHTML}
            <div class="team-actions-main" style="margin-top: 1rem; display: flex; gap: 0.5rem;">
              <button class="btn-lihat-detail" style="flex: 1; padding: 0.35rem 0.85rem; border-radius: var(--radius-md); background: var(--white); border: 1.5px solid var(--primary); color: var(--primary); font-weight: 700; cursor: pointer; display:flex; align-items:center; justify-content:center; gap:0.5rem;" onclick="showDetailTim('${t.id}')"><i data-lucide="eye" style="width:16px;height:16px;"></i> Detail Tim</button>
              <div style="flex: 1;">${actionBtn}</div>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  // Setelah render tim saya, perbarui juga daftar join-team
  renderJoinTeam();
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/* ──────────────────────────────────────────────────────────
   TAMPILKAN DETAIL TIM
   ────────────────────────────────────────────────────────── */
function showDetailTim(teamId) {
  const team = getTeamById(teamId);
  if (!team) return;

  document.getElementById('dt-nama').innerHTML = team.nama + (team.ketua === currentUser.username ? ' <i data-lucide="crown" style="width:20px;height:20px;color:#fbbf24;display:inline-block;vertical-align:middle;"></i>' : '');
  document.getElementById('dt-kategori').textContent = team.kategori;
  document.getElementById('dt-deskripsi').textContent = team.deskripsi || 'Belum ada deskripsi.';
  document.getElementById('dt-count').textContent = `${team.anggota.length}/${team.max}`;

  // Render anggota
  const anggotaList = document.getElementById('dt-anggota');
  anggotaList.innerHTML = team.anggota.map(uname => {
    const isKetua = uname === team.ketua;
    const badge = isKetua ? '<span style="font-size:0.7rem; background:#fbbf24; color:#000; padding:0.1rem 0.3rem; border-radius:4px; margin-left:0.5rem;">Ketua</span>' : '';
    return `<li style="padding: 0.6rem; background: #f8fafc; border: 1px solid var(--border-color); border-radius: 6px; font-weight: 600; color: var(--neutralBl); display:flex; align-items:center; gap:0.5rem;"><i data-lucide="user" style="width:16px;height:16px;"></i> <span class="clickable-name" onclick="showUserProfile('${uname}')">${uname}</span> ${badge}</li>`;
  }).join('');

  // Render kompetisi yang terdaftar
  const regs = JSON.parse(localStorage.getItem(REGISTRATION_KEY) || '[]');
  const teamRegs = regs.filter(r => r.teamId === teamId);
  const compList = document.getElementById('dt-kompetisi-list');
  
  if (teamRegs.length === 0) {
    compList.innerHTML = '<p style="color: #64748b; font-size: 0.95rem;">Tim ini belum mengikuti kompetisi apapun.</p>';
  } else {
    compList.innerHTML = teamRegs.map(r => `
      <div style="padding: 0.8rem; border: 1.5px solid var(--primary); border-radius: var(--radius-md); background: #f0fdf4;">
        <strong style="display: flex; align-items:center; gap:0.5rem; font-size: 1.05rem; color: var(--primary); margin-bottom: 0.3rem;"><i data-lucide="trophy" style="width:18px;height:18px;"></i> ${r.compName}</strong>
        <span style="font-size: 0.85rem; color: #475569;">Mendaftar pada: ${new Date(r.waktuDaftar).toLocaleString('id-ID')}</span>
      </div>
    `).join('');
  }

  // Render WA Link
  const waContainer = document.getElementById('dt-wa-container');
  const isKetuaView = team.ketua === currentUser.username;
  
  if (isKetuaView) {
    waContainer.innerHTML = `
      <label style="font-size: 1.05rem; font-weight: 700; color: var(--primary); display: block; margin-bottom: 0.8rem;">Link Grup WhatsApp Tim</label>
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <input type="url" id="input-wa-link" value="${team.waLink || ''}" placeholder="https://chat.whatsapp.com/..." style="flex: 1; padding: 0.6rem; border: 1.5px solid var(--border-color); border-radius: var(--radius-md); font-family: var(--font-base);">
        <button onclick="simpanWaLink('${team.id}')" style="padding: 0.6rem 1.2rem; background: var(--primary); color: white; border: none; border-radius: var(--radius-md); font-weight: 700; cursor: pointer; transition: 0.2s;">Simpan Link</button>
      </div>
      ${team.waLink ? `<a href="${team.waLink}" target="_blank" style="display: inline-block; margin-top: 0.8rem; font-size: 0.9rem; color: var(--primary); font-weight: 600; text-decoration: underline;">Test Link WA</a>` : '<p style="margin-top: 0.5rem; font-size: 0.85rem; color: #64748b;">Tambahkan link agar anggota bisa bergabung ke grup WA tim.</p>'}
    `;
  } else {
    if (team.waLink) {
      waContainer.innerHTML = `
        <h4 style="color: var(--primary); margin-bottom: 0.8rem; font-size: 1.05rem;">Grup WhatsApp Tim</h4>
        <a href="${team.waLink}" target="_blank" style="display: flex; align-items:center; justify-content:center; gap:0.5rem; width: 100%; text-align: center; padding: 0.8rem; background: #25D366; color: white; border-radius: var(--radius-md); font-weight: 700; text-decoration: none; box-shadow: 0 4px 6px rgba(37,211,102,0.3); transition: 0.2s;"><i data-lucide="message-circle" style="width:18px;height:18px;"></i> Gabung Grup WA</a>
      `;
    } else {
      waContainer.innerHTML = `
        <p style="color: #64748b; font-size: 0.95rem; margin: 0; font-style: italic;">Ketua tim belum menambahkan link grup WhatsApp.</p>
      `;
    }
  }

  showSection('detail-tim');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function simpanWaLink(teamId) {
  const link = document.getElementById('input-wa-link').value.trim();
  let teams = getAllTeams();
  const tIdx = teams.findIndex(t => t.id === teamId);
  if (tIdx > -1) {
    teams[tIdx].waLink = link;
    saveAllTeams(teams);
    alert('Link grup WhatsApp berhasil disimpan!');
    showDetailTim(teamId); // refresh
  }
}

/* ──────────────────────────────────────────────────────────
   JOIN TEAM — tim dari user lain yang bisa diikuti
   ────────────────────────────────────────────────────────── */
const ICONS = { 'UIUX Design': 'palette', 'Web Developer': 'laptop', 'Find The Flag': 'flag', 'Data Science': 'bar-chart' };

function renderJoinTeam() {
  const allTeams  = getAllTeams();
  const allNotifs = getAllNotifs();
  const container = document.getElementById('team-list');
  if (!container) return;

  // ── Selalu baca session terkini dari localStorage ──────────
  // Ini memastikan jika user A logout & user B login di browser
  // yang sama, status "Menunggu..." milik user A tidak terbawa
  // ke tampilan user B.
  const session = getSession();
  if (!session) return;
  const me = session.username; // username user yang AKTIF sekarang

  // Tim yang tersedia: bukan anggota, bukan ketua, belum penuh
  const available = allTeams.filter(t =>
    t.ketua !== me &&
    !(Array.isArray(t.anggota) && t.anggota.includes(me)) &&
    t.anggota.length < t.max
  );

  const dynamicCards = available.map(t => {
    // Cek request pending milik user yang SEDANG login saja
    const sudahRequest = allNotifs.some(n =>
      n.tipe   === 'join_request' &&
      n.dari   === me &&           // ← strict: username session saat ini
      n.teamId === t.id &&
      n.status === 'pending'
    );

    const btnHTML = sudahRequest
      ? `<div class="btn-group-pending">
           <button class="btn-join-team btn-pending" disabled style="display:flex;align-items:center;justify-content:center;gap:0.5rem;"><i data-lucide="hourglass" style="width:16px;height:16px;"></i> Menunggu...</button>
           <button class="btn-batal-join" onclick="batalRequest('${t.id}')" title="Batalkan permintaan">✕</button>
         </div>`
      : `<button class="btn-join-team" onclick="kirimRequest('${t.id}')">Bergabung</button>`;

    return `
      <div class="team-card">
        <div class="team-avatar"><i data-lucide="${ICONS[t.kategori] || 'users'}"></i></div>
        <div class="team-info">
          <div class="team-name">${t.nama}</div>
          <div class="team-meta">${t.anggota.length}/${t.max} anggota &nbsp;·&nbsp; ${t.kategori}</div>
          ${t.deskripsi ? `<div class="team-desc">${t.deskripsi}</div>` : ''}
        </div>
        ${btnHTML}
      </div>`;
  }).join('');

  container.innerHTML = dynamicCards || '<p class="empty-msg" style="margin-bottom:0">Belum ada tim lain yang tersedia.</p>';
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/* ──────────────────────────────────────────────────────────
   BUAT TIM — tambahkan ID unik saat dibuat
   ────────────────────────────────────────────────────────── */
function buatTim() {
  const nama      = document.getElementById('team-nama').value.trim();
  const kategori  = document.getElementById('team-kategori').value;
  const max       = parseInt(document.getElementById('team-max').value);
  const deskripsi = document.getElementById('team-deskripsi').value.trim();

  if (!nama || !kategori || !max) {
    alert('Nama tim, kategori, dan maksimal anggota wajib diisi!');
    return;
  }

  const teams = getAllTeams();

  // Cegah user membuat 2 tim dengan nama sama
  const duplikat = teams.find(t =>
    t.ketua === currentUser.username &&
    t.nama.toLowerCase() === nama.toLowerCase()
  );
  if (duplikat) {
    alert('Kamu sudah punya tim dengan nama yang sama!');
    return;
  }

  const newTeam = {
    id       : 'team_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    nama,
    kategori,
    max,
    deskripsi,
    ketua    : currentUser.username,
    anggota  : [currentUser.username],
    createdAt: Date.now(),
  };

  teams.push(newTeam);
  saveAllTeams(teams);

  // Reset form
  ['team-nama', 'team-max', 'team-deskripsi'].forEach(id =>
    document.getElementById(id).value = '');
  document.getElementById('team-kategori').value = '';

  loadMyTeams();
  alert(`Tim "${nama}" berhasil dibuat!`);
}

/* ──────────────────────────────────────────────────────────
   HAPUS TIM & KELUAR TIM
   ────────────────────────────────────────────────────────── */
function hapusTim(teamId) {
  if (confirm("Apakah kamu yakin ingin menghapus tim ini? Semua data dan anggota akan terhapus.")) {
    let teams = getAllTeams();
    teams = teams.filter(t => t.id !== teamId);
    saveAllTeams(teams);

    // Hapus juga semua notifikasi terkait tim ini
    let notifs = getAllNotifs();
    notifs = notifs.filter(n => n.teamId !== teamId);
    saveAllNotifs(notifs);

    alert("Tim berhasil dihapus.");
    loadMyTeams();
    renderJoinTeam();
    updateNotifBadge();
  }
}

function keluarTim(teamId) {
  if (confirm("Apakah kamu yakin ingin keluar dari tim ini?")) {
    let teams = getAllTeams();
    const tIdx = teams.findIndex(t => t.id === teamId);
    if (tIdx > -1) {
      teams[tIdx].anggota = teams[tIdx].anggota.filter(username => username !== currentUser.username);
      saveAllTeams(teams);
      alert("Kamu berhasil keluar dari tim.");
      loadMyTeams();
      renderJoinTeam();
    }
  }
}

/* ──────────────────────────────────────────────────────────
   BATAL REQUEST — user membatalkan permintaan bergabung
   ────────────────────────────────────────────────────────── */
function batalRequest(teamId) {
  let notifs = getAllNotifs();
  const session = getSession();
  if (!session) return;

  const idx = notifs.findIndex(n =>
    n.tipe   === 'join_request' &&
    n.dari   === session.username &&
    n.teamId === teamId &&
    n.status === 'pending'
  );

  if (idx === -1) {
    alert('Tidak ada permintaan yang aktif.');
    return;
  }

  // Hapus request (bukan update status, agar tidak muncul di notif ketua)
  notifs.splice(idx, 1);
  saveAllNotifs(notifs);

  alert('Permintaan bergabung dibatalkan.');
  renderJoinTeam();
  updateNotifBadge();
}

function kirimRequest(teamId) {
  const team   = getTeamById(teamId);
  if (!team) { alert('Tim tidak ditemukan.'); return; }

  const notifs = getAllNotifs();

  // Cegah double request ke tim yang sama (berdasarkan ID)
  const sudah = notifs.some(n =>
    n.tipe   === 'join_request' &&
    n.dari   === currentUser.username &&
    n.teamId === teamId &&
    n.status === 'pending'
  );
  if (sudah) {
    alert('Kamu sudah mengirim permintaan ke tim ini.');
    return;
  }

  // Pastikan tim belum penuh dan user bukan anggota
  if (team.anggota.includes(currentUser.username)) {
    alert('Kamu sudah ada di tim ini.');
    return;
  }
  if (team.anggota.length >= team.max) {
    alert('Tim sudah penuh!');
    return;
  }

  const req = {
    id         : 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    tipe       : 'join_request',
    dari       : currentUser.username,
    namaDari   : currentUser.nama || currentUser.username,
    untukKetua : team.ketua,
    teamId     : teamId,           // ← ID unik tim
    namaTimNama: team.nama,        // hanya untuk display
    status     : 'pending',
    dibaca     : false,
    waktu      : Date.now(),
  };

  notifs.push(req);
  saveAllNotifs(notifs);

  alert(`Permintaan bergabung ke "${team.nama}" terkirim!`);
  renderJoinTeam();
  updateNotifBadge();
}

/* ──────────────────────────────────────────────────────────
   PENDING REQUESTS — cari berdasarkan team ID
   ────────────────────────────────────────────────────────── */
function getPendingRequestsById(teamId) {
  return getAllNotifs().filter(n =>
    n.tipe   === 'join_request' &&
    n.teamId === teamId &&
    n.status === 'pending'
  );
}

/* ──────────────────────────────────────────────────────────
   TERIMA REQUEST
   ────────────────────────────────────────────────────────── */
function terimaRequest(reqId, teamId) {
  const notifs = getAllNotifs();
  const teams  = getAllTeams();

  const reqIdx  = notifs.findIndex(n => n.id === reqId);
  const teamIdx = teams.findIndex(t => t.id === teamId);  // ← pakai ID

  if (reqIdx === -1 || teamIdx === -1) {
    alert('Data tidak ditemukan.');
    return;
  }

  const req  = notifs[reqIdx];
  const team = teams[teamIdx];

  if (team.anggota.length >= team.max) {
    showToast('Tim sudah penuh!', 'error');
    return;
  }

  // Tambahkan anggota — cegah duplikasi
  if (!team.anggota.includes(req.dari)) {
    teams[teamIdx].anggota.push(req.dari);
    saveAllTeams(teams);
  }

  // Update status request
  notifs[reqIdx].status = 'accepted';
  notifs[reqIdx].dibaca = true;

  // Notif balik ke pemohon
  notifs.push({
    id         : 'notif_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    tipe       : 'join_response',
    dari       : team.ketua,
    untukUser  : req.dari,
    teamId     : teamId,
    namaTimNama: team.nama,
    status     : 'accepted',
    dibaca     : false,
    waktu      : Date.now(),
  });

  saveAllNotifs(notifs);

  alert(`${req.namaDari} diterima ke tim "${team.nama}"!`);
  loadMyTeams();
  updateNotifBadge();
}

/* ──────────────────────────────────────────────────────────
   TOLAK REQUEST
   ────────────────────────────────────────────────────────── */
function tolakRequest(reqId, teamId) {
  const notifs  = getAllNotifs();
  const reqIdx  = notifs.findIndex(n => n.id === reqId);

  if (reqIdx === -1) {
    alert('Permintaan tidak ditemukan.');
    return;
  }

  const req  = notifs[reqIdx];
  const team = getTeamById(teamId);

  notifs[reqIdx].status = 'rejected';
  notifs[reqIdx].dibaca = true;

  // Notif balik ke pemohon
  notifs.push({
    id         : 'notif_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    tipe       : 'join_response',
    dari       : req.untukKetua,
    untukUser  : req.dari,
    teamId     : teamId,
    namaTimNama: team ? team.nama : req.namaTimNama,
    status     : 'rejected',
    dibaca     : false,
    waktu      : Date.now(),
  });

  saveAllNotifs(notifs);

  alert(`Permintaan ${req.namaDari} ditolak.`);
  loadMyTeams();
  updateNotifBadge();
}

/* ──────────────────────────────────────────────────────────
   PANEL NOTIFIKASI
   ────────────────────────────────────────────────────────── */
function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  const isOpen = panel.classList.toggle('open');
  if (isOpen) renderNotifPanel();
}

function renderNotifPanel() {
  const notifs  = getAllNotifs();
  const content = document.getElementById('notif-content');

  // Filter notif yang relevan untuk user ini (berdasarkan username)
  const mine = notifs.filter(n => {
    if (n.tipe === 'join_request')  return n.untukKetua === currentUser.username;
    if (n.tipe === 'join_response') return n.untukUser  === currentUser.username;
    return false;
  }).sort((a, b) => b.waktu - a.waktu);

  if (mine.length === 0) {
    content.innerHTML = '<p class="notif-empty">Belum ada notifikasi.</p>';
    return;
  }

  content.innerHTML = mine.map(n => {
    const time   = new Date(n.waktu).toLocaleString('id-ID', {
      hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
    });
    const unread = !n.dibaca ? 'notif-item--unread' : '';

    if (n.tipe === 'join_request') {
      const isPending = n.status === 'pending';
      return `
        <div class="notif-item ${unread}" id="notifitem-${n.id}">
          <div class="notif-icon">👤</div>
          <div class="notif-body">
            <div class="notif-text">
              <strong>${n.namaDari}</strong> ingin bergabung ke tim <strong>${n.namaTimNama}</strong>
            </div>
            <div class="notif-time">${time}</div>
            ${isPending
              ? `<div class="notif-actions">
                   <button class="btn-terima" onclick="terimaRequest('${n.id}','${n.teamId}'); renderNotifPanel();">Terima</button>
                   <button class="btn-tolak"  onclick="tolakRequest('${n.id}','${n.teamId}'); renderNotifPanel();">Tolak</button>
                 </div>`
              : `<div class="notif-status notif-status--${n.status}">
                   ${n.status === 'accepted' ? '✅ Diterima' : '❌ Ditolak'}
                 </div>`
            }
          </div>
        </div>`;
    }

    if (n.tipe === 'join_response') {
      const icon = n.status === 'accepted' ? '✅' : '❌';
      const msg  = n.status === 'accepted'
        ? `Permintaanmu bergabung ke <strong>${n.namaTimNama}</strong> <span class="notif-accept">diterima!</span>`
        : `Permintaanmu bergabung ke <strong>${n.namaTimNama}</strong> <span class="notif-reject">ditolak.</span>`;
      return `
        <div class="notif-item ${unread}">
          <div class="notif-icon">${icon}</div>
          <div class="notif-body">
            <div class="notif-text">${msg}</div>
            <div class="notif-time">${time}</div>
          </div>
        </div>`;
    }

    return '';
  }).join('');

  markAllRead();
}

function markAllRead() {
  const notifs = getAllNotifs();
  const updated = notifs.map(n => {
    if (
      (n.tipe === 'join_request'  && n.untukKetua === currentUser.username) ||
      (n.tipe === 'join_response' && n.untukUser  === currentUser.username)
    ) return { ...n, dibaca: true };
    return n;
  });
  saveAllNotifs(updated);
  updateNotifBadge();
}

function updateNotifBadge() {
  const notifs = getAllNotifs();
  const unread = notifs.filter(n =>
    !n.dibaca && (
      (n.tipe === 'join_request'  && n.untukKetua === currentUser.username) ||
      (n.tipe === 'join_response' && n.untukUser  === currentUser.username)
    )
  ).length;

  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  badge.textContent   = unread;
  badge.style.display = unread > 0 ? 'flex' : 'none';
}

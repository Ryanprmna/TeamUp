const VENDOR_COMP_KEY = 'teamup_vendor_competitions';
const TEAM_KEY = 'teamup_teams';
let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('admin');
  if (!currentUser) return;

  document.getElementById('profile-dropdown-name').textContent = currentUser.nama || 'Admin';
  document.getElementById('profile-dropdown-username').textContent = '@' + currentUser.username;

  // Initialize default categories if none exist
  let categories = JSON.parse(localStorage.getItem('teamup_categories'));
  if (!categories || categories.length === 0) {
    categories = ['UI/UX Design', 'Web Developer', 'Mobile Developer', 'Data Science', 'Capture The Flag', 'Game Developer'];
    localStorage.setItem('teamup_categories', JSON.stringify(categories));
  }

  loadStats();
  loadKategoriList();

  // Close panels on outside click
  document.addEventListener('click', event => {
    const profilePanel = document.getElementById('profile-panel');
    const avatarBtn = document.getElementById('user-avatar');
    if (profilePanel && avatarBtn && !profilePanel.contains(event.target) && !avatarBtn.contains(event.target)) {
      profilePanel.style.display = 'none';
    }
  });

  lucide.createIcons();
});

// ===== Profile Panel =====
function toggleProfilePanel(event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById('profile-panel');
  if (panel.style.display === 'none' || panel.style.display === '') {
    panel.style.display = 'flex';
  } else {
    panel.style.display = 'none';
  }
}

// ===== Stats =====
function loadStats() {
  const users = JSON.parse(localStorage.getItem('teamup_users') || '[]');
  const comps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const teams = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
  const cats = JSON.parse(localStorage.getItem('teamup_categories') || '[]');

  document.getElementById('stat-users').textContent = users.length;
  document.getElementById('stat-comps').textContent = comps.length;
  document.getElementById('stat-teams').textContent = teams.length;
  document.getElementById('stat-cats').textContent = cats.length;
}

// ===== Tab Switching =====
function switchAdminTab(tabId) {
  const tabs = ['kategori', 'users', 'comps', 'reports'];
  tabs.forEach(id => {
    const section = document.getElementById('section-' + id);
    const btn = document.getElementById('tab-' + id);
    if (section) section.style.display = id === tabId ? 'block' : 'none';
    if (btn) {
      btn.classList.toggle('admin-tab-btn--active', id === tabId);
    }
  });

  // Load data for tab
  if (tabId === 'kategori') loadKategoriList();
  else if (tabId === 'users') loadUsersList();
  else if (tabId === 'comps') loadCompsList();
  else if (tabId === 'reports') loadReportsList();
}

// ===== Kategori Management =====
function loadKategoriList() {
  const categories = JSON.parse(localStorage.getItem('teamup_categories') || '[]');
  const list = document.getElementById('kategori-list');
  if (!list) return;

  if (categories.length === 0) {
    list.innerHTML = '<div class="admin-empty"><p>Belum ada kategori. Tambahkan kategori baru.</p></div>';
    return;
  }

  list.innerHTML = categories.map((cat, index) => `
    <div class="kategori-chip">
      <span>${cat}</span>
      <button class="btn-delete-chip" onclick="hapusKategori(${index})" title="Hapus">
        <i data-lucide="x" class="lucide-icon-sm"></i>
      </button>
    </div>
  `).join('');

  if (window.lucide) lucide.createIcons();
}

function tambahKategori(event) {
  event.preventDefault();
  const input = document.getElementById('input-kategori-baru');
  const newCat = input.value.trim();
  if (!newCat) return;

  const categories = JSON.parse(localStorage.getItem('teamup_categories') || '[]');
  if (categories.map(c => c.toLowerCase()).includes(newCat.toLowerCase())) {
    alert('Kategori sudah ada!');
    return;
  }
  categories.push(newCat);
  localStorage.setItem('teamup_categories', JSON.stringify(categories));
  input.value = '';
  loadKategoriList();
  loadStats();
  alert('Kategori "' + newCat + '" berhasil ditambahkan!');
}

function hapusKategori(index) {
  if (confirm('Yakin ingin menghapus kategori ini?')) {
    const categories = JSON.parse(localStorage.getItem('teamup_categories') || '[]');
    const removed = categories.splice(index, 1);
    localStorage.setItem('teamup_categories', JSON.stringify(categories));
    loadKategoriList();
    loadStats();
  }
}

// ===== Users Management =====
function loadUsersList() {
  const users = JSON.parse(localStorage.getItem('teamup_users') || '[]');
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;

  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem;">Belum ada pengguna terdaftar.</td></tr>';
    return;
  }

  tbody.innerHTML = users.map((user, index) => {
    const roleName = user.role === 'host' ? 'Penyelenggara' : (user.role === 'vendor' ? 'Penyelenggara' : 'Pencari Tim');
    const roleClass = user.role === 'host' || user.role === 'vendor' ? 'badge-role--host' : 'badge-role--peserta';
    
    let statusBadge = '';
    let suspendActionBtn = `<button class="btn-danger-sm" onclick="toggleSuspendUser(${index}, true)" title="Nonaktifkan Akun" style="background-color: #f59e0b; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;"><i data-lucide="user-x" class="lucide-icon-xs"></i> Suspend</button>`;
    
    if (user.status === 'suspended') {
      statusBadge = ' <span class="badge-role" style="background-color: var(--red-500); color: white;">Suspended</span>';
      suspendActionBtn = `<button class="btn-danger-sm" onclick="toggleSuspendUser(${index}, false)" title="Aktifkan Akun" style="background-color: #4ade80; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;"><i data-lucide="user-check" class="lucide-icon-xs"></i> Aktifkan</button>`;
    }

    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${user.nama || user.username}</strong>${statusBadge}</td>
        <td>@${user.username}</td>
        <td><span class="badge-role ${roleClass}">${roleName}</span></td>
        <td>
          <div style="display: flex; gap: 0.5rem; flex-wrap: nowrap; min-width: max-content;">
            <button class="btn-danger-sm" onclick="showUserDetail(${index})" style="background-color: #93c5fd; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;">
              <i data-lucide="eye" class="lucide-icon-xs"></i> Detail
            </button>
            ${suspendActionBtn}
            <button class="btn-danger-sm" onclick="hapusUser(${index})" style="background-color: #f87171; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;">
              <i data-lucide="trash-2" class="lucide-icon-xs"></i> Hapus
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function hapusUser(index) {
  const users = JSON.parse(localStorage.getItem('teamup_users') || '[]');
  const user = users[index];
  if (!user) return;

  if (confirm('Yakin ingin menghapus user "' + user.username + '"? Semua data terkait (tim, kompetisi) tidak akan terhapus otomatis.')) {
    users.splice(index, 1);
    localStorage.setItem('teamup_users', JSON.stringify(users));
    loadUsersList();
    loadStats();
    alert('User "' + user.username + '" berhasil dihapus.');
  }
}

function showUserDetail(index) {
  const users = JSON.parse(localStorage.getItem('teamup_users') || '[]');
  const user = users[index];
  if (!user) return;

  document.getElementById('view-nama').textContent = user.nama || user.username;
  document.getElementById('view-username').textContent = '@' + user.username;
  document.getElementById('view-deskripsi').textContent = user.deskripsi || 'Belum ada deskripsi.';

  const avatarIcon = document.getElementById('view-avatar-icon');
  const avatarImg = document.getElementById('view-avatar-img');
  
  if (user.avatarBase64) {
    if (avatarIcon) avatarIcon.style.display = 'none';
    if (avatarImg) {
      avatarImg.src = user.avatarBase64;
      avatarImg.style.display = 'block';
    }
  } else {
    if (avatarIcon) avatarIcon.style.display = 'block';
    if (avatarImg) {
      avatarImg.style.display = 'none';
      avatarImg.src = '';
    }
  }

  const socialsContainer = document.getElementById('view-socials');
  let socialsHtml = '';
  if (user.instagram) {
    socialsHtml += `<a href="${user.instagram}" target="_blank" class="profile-social-link" title="Instagram"><i data-lucide="instagram"></i></a>`;
  }
  if (user.tiktok) {
    socialsHtml += `<a href="${user.tiktok}" target="_blank" class="profile-social-link" title="TikTok"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-music-2"><circle cx="8" cy="18" r="4"/><path d="M12 18V2l7 4"/></svg></a>`;
  }
  if (user.linkedin) {
    socialsHtml += `<a href="${user.linkedin}" target="_blank" class="profile-social-link" title="LinkedIn"><i data-lucide="linkedin"></i></a>`;
  }
  if (user.github) {
    socialsHtml += `<a href="${user.github}" target="_blank" class="profile-social-link" title="GitHub"><i data-lucide="github"></i></a>`;
  }
  if (socialsContainer) {
    socialsContainer.innerHTML = socialsHtml;
  }

  document.getElementById('modal-user-profile').style.display = 'flex';
  if (window.lucide) lucide.createIcons();
}

function closeUserDetailModal() {
  const modal = document.getElementById('modal-user-profile');
  if (modal) modal.style.display = 'none';
}

function toggleSuspendUser(index, suspend) {
  const users = JSON.parse(localStorage.getItem('teamup_users') || '[]');
  const user = users[index];
  if (!user) return;

  const actionText = suspend ? 'menonaktifkan (suspend)' : 'mengaktifkan kembali';
  if (confirm(`Yakin ingin ${actionText} user "${user.username}"?`)) {
    user.status = suspend ? 'suspended' : 'active';
    localStorage.setItem('teamup_users', JSON.stringify(users));
    loadUsersList();
    alert(`User "${user.username}" berhasil di-${suspend ? 'suspend' : 'aktifkan'}.`);
  }
}

// ===== Competitions Management =====
function loadCompsList() {
  const comps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const tbody = document.getElementById('comps-tbody');
  if (!tbody) return;

  if (comps.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem;">Belum ada kompetisi.</td></tr>';
    return;
  }

  tbody.innerHTML = comps.map((comp, index) => {
    let deadline = comp.deadline || '-';
    if (comp.deadline) {
      const d = new Date(comp.deadline);
      if (!isNaN(d.getTime())) {
        deadline = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    }
    const kategoriStr = Array.isArray(comp.kategori) ? comp.kategori.join(', ') : (comp.kategori || '-');
    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${comp.nama}</strong></td>
        <td>@${comp.vendorUsername}</td>
        <td>${deadline}</td>
        <td>${kategoriStr}</td>
        <td>
          <div style="display: flex; gap: 0.5rem; flex-wrap: nowrap; min-width: max-content;">
            <button class="btn-danger-sm" onclick="showCompDetail(${index})" style="background-color: #93c5fd; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;">
              <i data-lucide="eye" class="lucide-icon-xs"></i> Detail
            </button>
            <button class="btn-danger-sm" onclick="hapusKompetisi(${index})" style="background-color: #f87171; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;">
              <i data-lucide="trash-2" class="lucide-icon-xs"></i> Hapus
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function hapusKompetisi(index) {
  const comps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const comp = comps[index];
  if (!comp) return;

  if (confirm('Yakin ingin menghapus kompetisi "' + comp.nama + '"?')) {
    comps.splice(index, 1);
    localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(comps));
    loadCompsList();
    loadStats();
    alert('Kompetisi "' + comp.nama + '" berhasil dihapus.');
  }
}

function showCompDetail(index) {
  const comps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const comp = comps[index];
  if (!comp) return;

  document.getElementById('view-comp-nama').textContent = comp.nama;
  document.getElementById('view-comp-host').textContent = '@' + comp.vendorUsername;
  
  let deadline = comp.deadline || '-';
  if (comp.deadline) {
    const d = new Date(comp.deadline);
    if (!isNaN(d.getTime())) {
      deadline = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  document.getElementById('view-comp-deadline').textContent = deadline;
  
  const kategoriStr = Array.isArray(comp.kategori) ? comp.kategori.join(', ') : (comp.kategori || '-');
  document.getElementById('view-comp-kategori').textContent = kategoriStr;
  
  document.getElementById('view-comp-lokasi').textContent = comp.lokasi || '-';
  document.getElementById('view-comp-prize').textContent = comp.prize || '-';
  
  const medsosContainer = document.getElementById('view-comp-medsos');
  if (comp.medsos) {
    medsosContainer.innerHTML = `<a href="${comp.medsos}" target="_blank" style="color: var(--primary); font-weight: 700; text-decoration: underline;">Lihat Tautan</a>`;
  } else {
    medsosContainer.innerHTML = '-';
  }

  document.getElementById('view-comp-deskripsi').textContent = comp.deskripsi || 'Belum ada deskripsi.';

  const posterIcon = document.getElementById('view-comp-poster-icon');
  const posterImg = document.getElementById('view-comp-poster-img');
  
  if (comp.posterBase64) {
    if (posterIcon) posterIcon.style.display = 'none';
    if (posterImg) {
      posterImg.src = comp.posterBase64;
      posterImg.style.display = 'block';
    }
  } else {
    if (posterIcon) posterIcon.style.display = 'block';
    if (posterImg) {
      posterImg.style.display = 'none';
      posterImg.src = '';
    }
  }

  document.getElementById('modal-comp-detail').style.display = 'flex';
  if (window.lucide) lucide.createIcons();
}

function closeCompDetailModal() {
  const modal = document.getElementById('modal-comp-detail');
  if (modal) modal.style.display = 'none';
}

// ===== Laporan Management =====
function loadReportsList() {
  const reports = JSON.parse(localStorage.getItem('teamup_reports') || '[]');
  const tbody = document.getElementById('reports-tbody');
  if (!tbody) return;

  if (reports.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem;">Belum ada laporan.</td></tr>';
    return;
  }

  tbody.innerHTML = reports.map((rep, index) => {
    let tgl = '-';
    if (rep.timestamp) {
      tgl = new Date(rep.timestamp).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    
    return `
      <tr>
        <td>${index + 1}</td>
        <td>${tgl}</td>
        <td><strong>@${rep.reporter}</strong></td>
        <td>${rep.compName}</td>
        <td><span class="badge-role" style="background-color: var(--red-500); color: white;">${rep.reason}</span></td>
        <td>
          <button class="btn-danger-sm" onclick="showReportDetail(${index})" style="background-color: #93c5fd; border-color: var(--neutralBl); color: var(--neutralBl); display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.8rem; font-size: 0.85rem;">
            <i data-lucide="eye" class="lucide-icon-xs"></i> Detail
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function showReportDetail(index) {
  const reports = JSON.parse(localStorage.getItem('teamup_reports') || '[]');
  const rep = reports[index];
  if (!rep) return;

  document.getElementById('view-report-reporter').textContent = '@' + rep.reporter;
  document.getElementById('view-report-compName').textContent = rep.compName;
  document.getElementById('view-report-reason').textContent = rep.reason;
  
  let tgl = '-';
  if (rep.timestamp) {
    tgl = new Date(rep.timestamp).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  document.getElementById('view-report-date').textContent = tgl;
  document.getElementById('view-report-desc').textContent = rep.description || '-';

  const btnHapus = document.getElementById('btn-hapus-laporan');
  if (btnHapus) {
    btnHapus.onclick = () => hapusLaporan(index);
  }

  document.getElementById('modal-report-detail').style.display = 'flex';
  if (window.lucide) lucide.createIcons();
}

function closeReportDetailModal() {
  const modal = document.getElementById('modal-report-detail');
  if (modal) modal.style.display = 'none';
}

function hapusLaporan(index) {
  const reports = JSON.parse(localStorage.getItem('teamup_reports') || '[]');
  const rep = reports[index];
  if (!rep) return;

  if (confirm('Yakin ingin menghapus laporan ini dari sistem?')) {
    reports.splice(index, 1);
    localStorage.setItem('teamup_reports', JSON.stringify(reports));
    closeReportDetailModal();
    loadReportsList();
    alert('Laporan berhasil dihapus.');
  }
}

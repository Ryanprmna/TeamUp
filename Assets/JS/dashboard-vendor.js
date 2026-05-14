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
  
  // Tutup panel jika klik di luar
  document.addEventListener('click', e => {
    const profilePanel = document.getElementById('profile-panel');
    const avatarBtn = document.getElementById('user-avatar');
    if (profilePanel && avatarBtn && !profilePanel.contains(e.target) && !avatarBtn.contains(e.target)) {
      profilePanel.style.display = 'none';
    }
    
    const notifPanel = document.getElementById('notif-panel');
    const btnNotif = document.getElementById('btn-notif');
    if (notifPanel && btnNotif && !notifPanel.contains(e.target) && !btnNotif.contains(e.target)) {
      notifPanel.style.display = 'none';
    }
  });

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
  loadVendorNotifs();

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

  const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');

  listEl.innerHTML = myComps.map((c, idx) => {
    const posterHtml = c.posterBase64 
      ? `<img src="${c.posterBase64}" alt="Poster" style="width:100%; height:100%; object-fit:cover;">`
      : '';
      
    // Hitung pendaftar
    const registeredCount = allRegistrations.filter(r => r.compName === c.nama && r.compVendor === currentUser.username).length;
    
    const kategoriStr = Array.isArray(c.kategori) ? c.kategori.join(', ') : (c.kategori || '-');

    return `
    <div class="comp-card">
      <div class="comp-card-img">${posterHtml}</div>
      <div class="comp-card-body">
        <h3>${c.nama}</h3>
        <p>${c.deskripsi || 'Tidak ada deskripsi.'}</p>
        <div class="comp-card-meta">
          <div class="meta-row"><strong>${c.deadline || 'Waktu Kompetisi'}</strong></div>
          <div class="meta-row">${c.lokasi || 'Online'}</div>
          <div class="meta-row"><strong>Prize Pools : ${c.prize || '-'}</strong></div>
          <div class="meta-row" style="color: var(--primary); font-weight: 600;"><i data-lucide="tag" style="width:14px;height:14px;"></i> ${kategoriStr}</div>
          <div class="meta-row" style="color: #059669; font-weight: 600;"><i data-lucide="users" style="width:14px;height:14px;"></i> Pendaftar: ${registeredCount} Tim</div>
        </div>
        <div class="comp-card-footer">
          <a href="#" class="btn-lihat-detail" onclick="openEditModal(${idx}); return false;">Detail & Edit</a>
        </div>
      </div>
    </div>`
  }).join('');
    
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

  const posterInput = document.getElementById('poster-input');
  
  const saveComp = (posterBase64) => {
    const allComps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
    allComps.push({
      nama,
      deadline,
      deskripsi,
      lokasi,
      prize,
      kategori: kategoriChecked,
      vendorUsername: currentUser.username,
      posterBase64: posterBase64 || ''
    });
    localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allComps));

    // Reset form
    ['comp-nama', 'comp-deadline', 'comp-deskripsi', 'comp-lokasi', 'comp-prize'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.querySelectorAll('input[name="kategori"]').forEach(cb => cb.checked = false);

    const btnUpload = document.getElementById('btn-upload-poster');
    if (posterInput) posterInput.value = '';
    if (btnUpload) btnUpload.innerHTML = '<i data-lucide="upload"></i> Upload Poster';
    lucide.createIcons();

    loadKompetisi();
    document.getElementById('comp-card-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (posterInput && posterInput.files.length > 0) {
    const reader = new FileReader();
    reader.onload = function(e) {
      saveComp(e.target.result);
    };
    reader.readAsDataURL(posterInput.files[0]);
  } else {
    saveComp('');
  }
}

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
  document.getElementById('input-instagram').value = currentUser.instagram || '';
  document.getElementById('input-tiktok').value = currentUser.tiktok || '';
  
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
      imgEl.setAttribute('data-new-avatar', base64Data);
    };
    reader.readAsDataURL(file);
  }
}

function saveProfile() {
  const newNama = document.getElementById('input-nama').value.trim();
  const newDeskripsi = document.getElementById('input-deskripsi').value.trim();
  const newIg = document.getElementById('input-instagram').value.trim();
  const newTiktok = document.getElementById('input-tiktok').value.trim();
  
  const imgEl = document.getElementById('preview-avatar-img');
  const newAvatar = imgEl.getAttribute('data-new-avatar');
  
  // Update currentUser
  currentUser.nama = newNama || currentUser.username;
  currentUser.deskripsi = newDeskripsi;
  currentUser.instagram = newIg;
  currentUser.tiktok = newTiktok;
  if (newAvatar) {
    currentUser.avatarBase64 = newAvatar;
  }
  
  // Update users di localStorage
  const users = getUsers();
  const uIdx = users.findIndex(u => u.username === currentUser.username);
  if (uIdx > -1) {
    users[uIdx].nama = currentUser.nama;
    users[uIdx].deskripsi = currentUser.deskripsi;
    users[uIdx].instagram = currentUser.instagram;
    users[uIdx].tiktok = currentUser.tiktok;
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
  
  imgEl.removeAttribute('data-new-avatar');
  alert('Profil vendor berhasil diperbarui!');
  closeProfileModal();
}

/* ──────────────────────────────────────────────────────────
   DETAIL & EDIT KOMPETISI
   ────────────────────────────────────────────────────────── */
function openEditModal(index) {
  const allComps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const myComps  = allComps.filter(c => c.vendorUsername === currentUser.username);
  const comp = myComps[index];
  
  if (!comp) return;

  // Temukan original index di allComps
  const origIndex = allComps.findIndex(c => c.nama === comp.nama && c.vendorUsername === currentUser.username);
  
  document.getElementById('edit-comp-index').value = origIndex;
  document.getElementById('edit-comp-nama').value = comp.nama;
  document.getElementById('edit-comp-deadline').value = comp.deadline || '';
  document.getElementById('edit-comp-deskripsi').value = comp.deskripsi || '';
  document.getElementById('edit-comp-lokasi').value = comp.lokasi || '';
  document.getElementById('edit-comp-prize').value = comp.prize || '';
  
  const posterIcon = document.getElementById('edit-poster-icon');
  const posterImg = document.getElementById('edit-poster-img');
  
  if (comp.posterBase64) {
    posterIcon.style.display = 'none';
    posterImg.src = comp.posterBase64;
    posterImg.style.display = 'block';
  } else {
    posterIcon.style.display = 'block';
    posterImg.style.display = 'none';
    posterImg.src = '';
  }
  
  // Clear any temporary base64
  posterImg.removeAttribute('data-new-poster');
  
  document.getElementById('modal-edit-kompetisi').style.display = 'flex';
}

function closeEditModal() {
  document.getElementById('modal-edit-kompetisi').style.display = 'none';
}

function handleEditPosterSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const base64Data = e.target.result;
      document.getElementById('edit-poster-icon').style.display = 'none';
      const imgEl = document.getElementById('edit-poster-img');
      imgEl.src = base64Data;
      imgEl.style.display = 'block';
      imgEl.setAttribute('data-new-poster', base64Data);
    };
    reader.readAsDataURL(file);
  }
}

function saveEditKompetisi() {
  const origIndex = parseInt(document.getElementById('edit-comp-index').value, 10);
  const newNama = document.getElementById('edit-comp-nama').value.trim();
  const newDeadline = document.getElementById('edit-comp-deadline').value.trim();
  const newDeskripsi = document.getElementById('edit-comp-deskripsi').value.trim();
  const newLokasi = document.getElementById('edit-comp-lokasi').value.trim();
  const newPrize = document.getElementById('edit-comp-prize').value.trim();
  
  if (!newNama || !newPrize) {
    alert('Nama kompetisi dan PrizePool wajib diisi!');
    return;
  }
  
  const allComps = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  if (origIndex > -1 && allComps[origIndex]) {
    allComps[origIndex].nama = newNama;
    allComps[origIndex].deadline = newDeadline;
    allComps[origIndex].deskripsi = newDeskripsi;
    allComps[origIndex].lokasi = newLokasi;
    allComps[origIndex].prize = newPrize;
    
    const imgEl = document.getElementById('edit-poster-img');
    const newPoster = imgEl.getAttribute('data-new-poster');
    if (newPoster) {
      allComps[origIndex].posterBase64 = newPoster;
    }
    
    localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allComps));
    alert('Kompetisi berhasil diperbarui!');
    closeEditModal();
    loadKompetisi();
  }
}

/* ──────────────────────────────────────────────────────────
   NOTIFIKASI VENDOR
   ────────────────────────────────────────────────────────── */
function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (panel.style.display === 'none' || panel.style.display === '') {
    panel.style.display = 'flex';
  } else {
    panel.style.display = 'none';
  }
}

function loadVendorNotifs() {
  const regs = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  const myPendingRegs = regs.filter(r => r.compVendor === currentUser.username && !r.notifVendorDibaca);
  
  const badge = document.getElementById('notif-badge');
  const notifList = document.getElementById('notif-list');
  
  if (myPendingRegs.length > 0) {
    badge.style.display = 'flex';
    badge.textContent = myPendingRegs.length;
  } else {
    badge.style.display = 'none';
  }
  
  if (myPendingRegs.length === 0) {
    notifList.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--neutralLight); font-size: 0.85rem;">Belum ada pendaftaran baru.</div>';
    return;
  }
  
  notifList.innerHTML = myPendingRegs.map(r => `
    <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem;">
      <div style="font-size: 0.85rem; color: var(--neutralBl); line-height: 1.4;">
        Tim <strong>${r.teamName}</strong> telah mendaftar di <strong>${r.compName}</strong>.
      </div>
      <button onclick="tandaiDibaca('${r.id}')" title="Tandai sudah dibaca" style="background: none; border: none; cursor: pointer; color: var(--primary);"><i data-lucide="check-circle" style="width: 18px; height: 18px;"></i></button>
    </div>
  `).join('');
  
  if (window.lucide) {
    lucide.createIcons();
  }
}

function tandaiDibaca(regId) {
  const regs = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  const idx = regs.findIndex(r => r.id === regId);
  if (idx > -1) {
    regs[idx].notifVendorDibaca = true;
    localStorage.setItem('teamup_registrations', JSON.stringify(regs));
    loadVendorNotifs();
  }
}

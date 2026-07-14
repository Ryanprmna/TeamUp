const VENDOR_COMP_KEY = 'teamup_vendor_competitions';
let currentUser = null;
let isCompetitionsExpanded = false;
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('host');
  if (!currentUser) return;
  const avatarElement = document.getElementById('user-avatar');
  avatarElement.title = currentUser.nama || currentUser.username;
  document.getElementById('profile-dropdown-name').textContent = currentUser.nama || currentUser.username;
  document.getElementById('profile-dropdown-username').textContent = '@' + currentUser.username;
  if (currentUser.avatarBase64) {
    document.getElementById('header-avatar-icon').style.display = 'none';
    const headerAvatarImage = document.getElementById('header-avatar-img');
    headerAvatarImage.src = currentUser.avatarBase64;
    headerAvatarImage.style.display = 'block';
  }
  document.addEventListener('click', event => {
    const profilePanel = document.getElementById('profile-panel');
    const avatarBtn = document.getElementById('user-avatar');
    if (profilePanel && avatarBtn && !profilePanel.contains(event.target) && !avatarBtn.contains(event.target)) {
      profilePanel.style.display = 'none';
    }
    const notifPanel = document.getElementById('notif-panel');
    const btnNotif = document.getElementById('btn-notif');
    if (notifPanel && btnNotif && !notifPanel.contains(event.target) && !btnNotif.contains(event.target)) {
      notifPanel.style.display = 'none';
    }
  });

  const btnUpload = document.getElementById('btn-upload-poster');
  const posterInput = document.getElementById('poster-input');
  if (btnUpload && posterInput) {
    btnUpload.addEventListener('click', () => posterInput.click());
    posterInput.addEventListener('change', () => {
      if (posterInput.files && posterInput.files[0]) {
        let fileName = posterInput.files[0].name;
        if (fileName.length > 25) {
          fileName = fileName.substring(0, 12) + '...' + fileName.substring(fileName.length - 10);
        }
        btnUpload.innerHTML = '<i data-lucide="check-circle" class="icon-middle"></i> <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">' + fileName + '</span>';
        lucide.createIcons();
      }
    });

  }
  loadKompetisi();
  loadHostNotifs();
  loadKategoriSelect();
  
  lucide.createIcons();
});

function loadKompetisi() {
  const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const myCompetitions  = allCompetitions.filter(competition => competition.vendorUsername === currentUser.username);
  const competitionListElement = document.getElementById('comp-card-list');
  const btnLihatLainnyaWrap = document.querySelector('.lihat-lainnya-wrap');
  if (myCompetitions.length === 0) {
    if (btnLihatLainnyaWrap) btnLihatLainnyaWrap.style.display = 'none';
    competitionListElement.innerHTML = `
      <div class="empty-comp">
        <span class="empty-comp-icon"><i data-lucide="trophy" class="lucide-icon-xl"></i></span>
        <p>Belum ada kompetisi yang dibuat.<br>Gunakan form di bawah untuk membuat kompetisi pertama Anda!</p>
      </div>`;
    return;
  }
  const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  
  const MAX_COMPETITIONS_COLLAPSED = 2;
  
  const btnLihatLainnya = document.querySelector('.btn-lihat-lainnya');
  
  let displayedCompetitions = myCompetitions;
  if (!isCompetitionsExpanded && myCompetitions.length > MAX_COMPETITIONS_COLLAPSED) {
    displayedCompetitions = myCompetitions.slice(0, MAX_COMPETITIONS_COLLAPSED);
    if (btnLihatLainnyaWrap) btnLihatLainnyaWrap.style.display = 'flex';
  } else {
    if (btnLihatLainnyaWrap) btnLihatLainnyaWrap.style.display = 'none';
  }

  if (btnLihatLainnya && !btnLihatLainnya.dataset.clickEventAttached) {
    btnLihatLainnya.addEventListener('click', () => {
      isCompetitionsExpanded = true;
      loadKompetisi();
    });
    btnLihatLainnya.dataset.clickEventAttached = 'true';
  }

  competitionListElement.innerHTML = displayedCompetitions.map((competition, index) => {
    const posterHtml = competition.posterBase64 
      ? `<img src="${competition.posterBase64}" alt="Poster" class="card-img-fit">`
      : '';
    const registeredCount = allRegistrations.filter(registration => registration.compName === competition.nama && registration.compVendor === currentUser.username).length;
    const kategoriStr = Array.isArray(competition.kategori) ? competition.kategori.join(', ') : (competition.kategori || '-');
    let shortDesc = competition.deskripsi || 'Tidak ada deskripsi.';
    if (shortDesc.length > 150) {
      shortDesc = shortDesc.substring(0, 150) + '...';
    }

    let isExpired = false;
    let displayDeadline = competition.deadline || 'Waktu Kompetisi';
    if (competition.deadline) {
      const deadlineDate = new Date(competition.deadline);
      if (!isNaN(deadlineDate.getTime())) {
        displayDeadline = deadlineDate.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: '2-digit' });
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deadlineCompare = new Date(deadlineDate);
        deadlineCompare.setHours(23, 59, 59, 999);
        
        if (deadlineCompare.getTime() < new Date().getTime()) {
          isExpired = true;
        }
      }
    }

    return `
    <div class="comp-card">
      <div class="comp-card-img">${posterHtml}</div>
      <div class="comp-card-body">
        <h3>${competition.nama}</h3>
        <p>${shortDesc}</p>
        <div class="comp-card-meta" style="flex: 1;">
          <div class="meta-row"><strong>${displayDeadline}</strong></div>
          <div class="meta-row">${competition.lokasi || 'Online'}</div>
          <div class="meta-row"><strong>Prize Pools : ${competition.prize || '-'}</strong></div>
          <div class="meta-row meta-row--kategori-flex"><i data-lucide="tag" class="lucide-icon-xs"></i> ${kategoriStr}</div>
          <div class="meta-row meta-row--pendaftar-flex"><i data-lucide="users" class="lucide-icon-xs"></i> Pendaftar: ${registeredCount} Tim</div>
        </div>
        <div class="comp-card-footer" style="display: flex; gap: 1rem; margin-top: 1rem; width: 100%;">
            <a href="#" class="btn-lihat-detail ${isExpired ? 'btn-disabled' : ''}" onclick="${isExpired ? 'return false;' : 'openEditModal(' + index + '); return false;'}" style="flex: 1; text-align: center; border: 2px solid var(--neutralBl); box-shadow: 3px 3px 0px var(--neutralBl); transition: all 0.1s;">${isExpired ? 'Telah Berakhir' : 'Detail & Edit'}</a>
            ${competition.medsos ? `<a href="${competition.medsos}" target="_blank" class="btn-lihat-detail" style="flex: 1; background-color: var(--white); color: var(--neutralBl); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none; border: 2px solid var(--neutralBl); box-shadow: 3px 3px 0px var(--neutralBl); transition: all 0.1s;"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>` : `<a href="#" onclick="alert('Anda belum menambahkan link media sosial untuk kompetisi ini.'); return false;" class="btn-lihat-detail" style="flex: 1; background-color: #f1f5f9; color: var(--neutralLight); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none; cursor: not-allowed; border: 2px solid var(--border-color);"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>`}
            <button onclick="hapusKompetisiVendor(${index})" title="Hapus Kompetisi" style="background-color: #ef4444; color: white; border: 2px solid var(--neutralBl); border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0 1rem; box-shadow: 3px 3px 0px var(--neutralBl); transition: transform 0.1s;"><i data-lucide="trash-2" class="lucide-icon-sm"></i></button>
          </div>
      </div>
    </div>`
  }).join('');
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function buatKompetisi() {
  const competitionName      = (document.getElementById('comp-nama')?.value || '').trim();
  const competitionDeadline  = (document.getElementById('comp-deadline')?.value || '').trim();
  const competitionDescription = (document.getElementById('comp-deskripsi')?.value || '').trim();
  const competitionLocation    = (document.getElementById('comp-lokasi')?.value || '').trim();
  const competitionPrize     = (document.getElementById('comp-prize')?.value || '').trim();
  const competitionMedsos    = (document.getElementById('comp-medsos')?.value || '').trim();
  const kategoriElement = document.getElementById('comp-kategori');
  const checkedCategories = kategoriElement && kategoriElement.value ? [kategoriElement.value] : [];
  if (!competitionName || !competitionPrize) {
    alert('Nama kompetisi dan PrizePool wajib diisi!');
    return;
  }
  const posterInput = document.getElementById('poster-input');
  const saveCompetition = (posterBase64) => {
    const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
    allCompetitions.push({
      nama: competitionName,
      deadline: competitionDeadline,
      deskripsi: competitionDescription,
      lokasi: competitionLocation,
      prize: competitionPrize,
      medsos: competitionMedsos,
      kategori: checkedCategories,
      vendorUsername: currentUser.username,
      posterBase64: posterBase64 || ''
    });

    localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allCompetitions));
    ['comp-nama', 'comp-deadline', 'comp-deskripsi', 'comp-lokasi', 'comp-prize', 'comp-medsos'].forEach(id => {
      const inputElement = document.getElementById(id);
      if (inputElement) inputElement.value = '';
    });

    if (document.getElementById('comp-kategori')) document.getElementById('comp-kategori').value = '';
    const btnUpload = document.getElementById('btn-upload-poster');
    if (posterInput) posterInput.value = '';
    if (btnUpload) btnUpload.innerHTML = '<i data-lucide="upload"></i> Upload Poster';
    lucide.createIcons();
    loadKompetisi();
    document.getElementById('comp-card-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (posterInput && posterInput.files.length > 0) {
    const reader = new FileReader();
    reader.onload = function(event) {
      saveCompetition(event.target.result);
    };
    reader.readAsDataURL(posterInput.files[0]);
  } else {
    saveCompetition('');
  }
}

function toggleProfilePanel(event) {
  if (event) event.stopPropagation();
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
  document.getElementById('input-username').value = currentUser.username;
  document.getElementById('input-nama').value = currentUser.nama || '';
  document.getElementById('input-deskripsi').value = currentUser.deskripsi || '';
  document.getElementById('input-instagram').value = currentUser.instagram || '';
  document.getElementById('input-tiktok').value = currentUser.tiktok || '';
  const previewIcon = document.getElementById('preview-avatar-icon');
  const previewImage = document.getElementById('preview-avatar-img');
  if (currentUser.avatarBase64) {
    if (previewIcon) previewIcon.style.display = 'none';
    if (previewImage) {
      previewImage.src = currentUser.avatarBase64;
      previewImage.style.display = 'block';
    }
  } else {
    if (previewIcon) previewIcon.style.display = 'block';
    if (previewImage) {
      previewImage.style.display = 'none';
      previewImage.src = '';
    }
  }
}

function closeProfileModal() {
  document.getElementById('modal-settings').style.display = 'none';
}

function handleAvatarSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(readEvent) {
      const base64Data = readEvent.target.result;
      const previewIcon = document.getElementById('preview-avatar-icon');
      if (previewIcon) previewIcon.style.display = 'none';
      const previewImage = document.getElementById('preview-avatar-img');
      if (previewImage) {
        previewImage.src = base64Data;
        previewImage.style.display = 'block';
        previewImage.setAttribute('data-new-avatar', base64Data);
      }
    };
    reader.readAsDataURL(file);
  }
}

function saveProfile() {
  const updatedName = document.getElementById('input-nama').value.trim();
  const updatedDescription = document.getElementById('input-deskripsi').value.trim();
  const updatedInstagram = document.getElementById('input-instagram').value.trim();
  const updatedTiktok = document.getElementById('input-tiktok').value.trim();
  const previewImage = document.getElementById('preview-avatar-img');
  const updatedAvatar = previewImage.getAttribute('data-new-avatar');
  currentUser.nama = updatedName || currentUser.username;
  currentUser.deskripsi = updatedDescription;
  currentUser.instagram = updatedInstagram;
  currentUser.tiktok = updatedTiktok;
  if (updatedAvatar) {
    currentUser.avatarBase64 = updatedAvatar;
  }
  const users = getUsers();
  const userIndex = users.findIndex(existingUser => existingUser.username === currentUser.username);
  if (userIndex > -1) {
    users[userIndex].nama = currentUser.nama;
    users[userIndex].deskripsi = currentUser.deskripsi;
    users[userIndex].instagram = currentUser.instagram;
    users[userIndex].tiktok = currentUser.tiktok;
    if (updatedAvatar) users[userIndex].avatarBase64 = currentUser.avatarBase64;
    saveUsers(users);
  }
  setSession(currentUser);
  document.getElementById('profile-dropdown-name').textContent = currentUser.nama;
  if (currentUser.avatarBase64) {
    const headerAvatarIcon = document.getElementById('header-avatar-icon');
    if (headerAvatarIcon) headerAvatarIcon.style.display = 'none';
    const headerAvatarImage = document.getElementById('header-avatar-img');
    if (headerAvatarImage) {
      headerAvatarImage.src = currentUser.avatarBase64;
      headerAvatarImage.style.display = 'block';
    }
  }
  previewImage.removeAttribute('data-new-avatar');
  alert('Profil berhasil diperbarui!');
  closeProfileModal();
}

function openEditModal(index) {
  const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const myCompetitions  = allCompetitions.filter(competition => competition.vendorUsername === currentUser.username);
  const competition = myCompetitions[index];
  if (!competition) return;
  const origIndex = allCompetitions.findIndex(c => c.nama === competition.nama && c.vendorUsername === currentUser.username);
  document.getElementById('edit-comp-index').value = origIndex;
  document.getElementById('edit-comp-nama').value = competition.nama;
  document.getElementById('edit-comp-deadline').value = competition.deadline || '';
  document.getElementById('edit-comp-deskripsi').value = competition.deskripsi || '';
  document.getElementById('edit-comp-lokasi').value = competition.lokasi || '';
  document.getElementById('edit-comp-prize').value = competition.prize || '';
  document.getElementById('edit-comp-medsos').value = competition.medsos || '';
  const editPosterIcon = document.getElementById('edit-poster-icon');
  const editPosterImage = document.getElementById('edit-poster-img');
  if (competition.posterBase64) {
    if (editPosterIcon) editPosterIcon.style.display = 'none';
    if (editPosterImage) {
      editPosterImage.src = competition.posterBase64;
      editPosterImage.style.display = 'block';
    }
  } else {
    if (editPosterIcon) editPosterIcon.style.display = 'block';
    if (editPosterImage) {
      editPosterImage.style.display = 'none';
      editPosterImage.src = '';
    }
  }
  if (editPosterImage) editPosterImage.removeAttribute('data-new-poster');
  document.getElementById('modal-edit-kompetisi').style.display = 'flex';
}

function closeEditModal() {
  document.getElementById('modal-edit-kompetisi').style.display = 'none';
}

function handleEditPosterSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(readEvent) {
      const base64Data = readEvent.target.result;
      const editPosterIcon = document.getElementById('edit-poster-icon');
      if (editPosterIcon) editPosterIcon.style.display = 'none';
      const editPosterImage = document.getElementById('edit-poster-img');
      if (editPosterImage) {
        editPosterImage.src = base64Data;
        editPosterImage.style.display = 'block';
        editPosterImage.setAttribute('data-new-poster', base64Data);
      }
    };
    reader.readAsDataURL(file);
  }
}

function saveEditKompetisi() {
  const origIndex = parseInt(document.getElementById('edit-comp-index').value, 10);
  const updatedName = document.getElementById('edit-comp-nama').value.trim();
  const updatedDeadline = document.getElementById('edit-comp-deadline').value.trim();
  const updatedDescription = document.getElementById('edit-comp-deskripsi').value.trim();
  const updatedLocation = document.getElementById('edit-comp-lokasi').value.trim();
  const updatedPrize = document.getElementById('edit-comp-prize').value.trim();
  const updatedMedsos = document.getElementById('edit-comp-medsos').value.trim();
  if (!updatedName || !updatedPrize) {
    alert('Nama kompetisi dan PrizePool wajib diisi!');
    return;
  }
  const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  if (origIndex > -1 && allCompetitions[origIndex]) {
    allCompetitions[origIndex].nama = updatedName;
    allCompetitions[origIndex].deadline = updatedDeadline;
    allCompetitions[origIndex].deskripsi = updatedDescription;
    allCompetitions[origIndex].lokasi = updatedLocation;
    allCompetitions[origIndex].prize = updatedPrize;
    allCompetitions[origIndex].medsos = updatedMedsos;
    const editPosterImage = document.getElementById('edit-poster-img');
    const newPoster = editPosterImage.getAttribute('data-new-poster');
    if (newPoster) {
      allCompetitions[origIndex].posterBase64 = newPoster;
    }
    localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allCompetitions));
    alert('Kompetisi berhasil diperbarui!');
    closeEditModal();
    loadKompetisi();
  }
}

function hapusKompetisiVendor(index) {
  if (confirm('Yakin ingin menghapus kompetisi ini? Semua data pendaftar terkait juga tidak akan ditampilkan.')) {
    const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
    const myCompetitions  = allCompetitions.filter(competition => competition.vendorUsername === currentUser.username);
    const competition = myCompetitions[index];
    if (!competition) return;
    
    const origIndex = allCompetitions.findIndex(c => c.nama === competition.nama && c.vendorUsername === currentUser.username);
    if (origIndex > -1) {
      allCompetitions.splice(origIndex, 1);
      localStorage.setItem(VENDOR_COMP_KEY, JSON.stringify(allCompetitions));
      alert('Kompetisi berhasil dihapus!');
      loadKompetisi();
    }
  }
}

function toggleNotifPanel(event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById('notif-panel');
  if (panel.style.display === 'none' || panel.style.display === '') {
    panel.style.display = 'flex';
  } else {
    panel.style.display = 'none';
  }
}

function loadHostNotifs() {
  const registrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  const myPendingRegistrations = registrations.filter(registration => registration.compVendor === currentUser.username && !registration.notifVendorDibaca);
  const badge = document.getElementById('notif-badge');
  const notifList = document.getElementById('notif-content');
  if (myPendingRegistrations.length > 0) {
    badge.classList.remove('notif-badge--hidden');
    badge.style.display = 'flex';
    badge.textContent = myPendingRegistrations.length;
  } else {
    badge.classList.add('notif-badge--hidden');
    badge.style.display = 'none';
  }
  if (myPendingRegistrations.length === 0) {
    notifList.innerHTML = '<div class="notif-empty">Belum ada pendaftaran baru.</div>';
    return;
  }
  notifList.innerHTML = myPendingRegistrations.map(registration => `
    <div class="notif-item">
      <div class="notif-text">
        Tim <strong>${registration.teamName}</strong> telah mendaftar ke kompetisi <strong>${registration.compName}</strong>.
      </div>
      <button class="btn-notif-action" onclick="tandaiDibaca('${registration.id}')" title="Tandai sudah dibaca"><i data-lucide="check-circle" class="lucide-icon-md"></i></button>
    </div>
  `).join('');
  if (window.lucide) {
    lucide.createIcons();
  }
}

function tandaiDibaca(regId) {
  const registrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  const registrationIndex = registrations.findIndex(registration => registration.id === regId);
  if (registrationIndex > -1) {
    registrations[registrationIndex].notifVendorDibaca = true;
    localStorage.setItem('teamup_registrations', JSON.stringify(registrations));
    loadHostNotifs();
  }
}

function loadKategoriSelect() {
  const categories = JSON.parse(localStorage.getItem('teamup_categories')) || [];
  const select = document.getElementById('comp-kategori');
  if (select) {
    select.innerHTML = '<option value="">Pilih Kategori</option>' + 
      categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
  }
}

// ===== Pendaftar Section =====
function loadPendaftar() {
  const allCompetitions = JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
  const myCompetitions = allCompetitions.filter(c => c.vendorUsername === currentUser.username);
  const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  const container = document.getElementById('pendaftar-list');
  if (!container) return;

  if (myCompetitions.length === 0) {
    container.innerHTML = '<div class="empty-comp"><span class="empty-comp-icon"><i data-lucide="clipboard-list" class="lucide-icon-xl"></i></span><p>Anda belum membuat kompetisi apapun.</p></div>';
    if (window.lucide) lucide.createIcons();
    return;
  }

  let html = '';
  myCompetitions.forEach(comp => {
    const regs = allRegistrations.filter(r => r.compName === comp.nama && r.compVendor === currentUser.username);
    
    html += `
      <div style="margin-bottom: 2rem;">
        <h3 class="section-heading" style="font-size: 1.1rem; margin-bottom: 0.8rem;">
          <i data-lucide="trophy" class="lucide-icon-sm"></i> ${comp.nama}
          <span style="font-weight: 500; font-size: 0.85rem; color: var(--neutralLight); margin-left: 0.5rem;">(${regs.length} tim terdaftar)</span>
        </h3>`;

    if (regs.length === 0) {
      html += `<div class="empty-comp" style="padding: 1.5rem;"><p>Belum ada tim yang mendaftar.</p></div>`;
    } else {
      html += `
        <div class="table-container" style="border: 2px solid var(--neutralBl); box-shadow: 4px 4px 0px var(--neutralBl);">
          <table class="admin-table" style="border: none; box-shadow: none;">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Tim</th>
                <th>Waktu Daftar</th>
              </tr>
            </thead>
            <tbody>`;
      
      regs.forEach((reg, i) => {
        let waktu = '-';
        if (reg.waktuDaftar) {
          const d = new Date(reg.waktuDaftar);
          if (!isNaN(d.getTime())) {
            waktu = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
          }
        }
        html += `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${reg.teamName}</strong></td>
                <td>${waktu}</td>
              </tr>`;
      });
      
      html += `
            </tbody>
          </table>
        </div>`;
    }
    html += `</div>`;
  });

  container.innerHTML = html;
  if (window.lucide) lucide.createIcons();
}

// ===== Tab Switching =====
function switchHostTab(tabId) {
  const sectionEvent = document.getElementById('section-event');
  const sectionPendaftar = document.getElementById('section-pendaftar');
  const btnEvent = document.getElementById('tab-event');
  const btnPendaftar = document.getElementById('tab-pendaftar');

  if (!sectionEvent || !sectionPendaftar || !btnEvent || !btnPendaftar) return;

  if (tabId === 'event') {
    btnEvent.className = 'btn-nav-active';
    btnPendaftar.className = 'btn-nav';
    sectionEvent.style.display = 'block';
    sectionPendaftar.style.display = 'none';
  } else if (tabId === 'pendaftar') {
    btnEvent.className = 'btn-nav';
    btnPendaftar.className = 'btn-nav-active';
    sectionEvent.style.display = 'none';
    sectionPendaftar.style.display = 'block';
    loadPendaftar();
  }
}

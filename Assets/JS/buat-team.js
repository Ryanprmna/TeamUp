const REGISTRATION_KEY = 'teamup_registrations';
let currentSkills = [];

document.addEventListener('DOMContentLoaded', () => {
  loadMyTeams();
  
  let categories = JSON.parse(localStorage.getItem('teamup_categories'));
  if (!categories) {
    categories = ['UI/UX Design', 'Web Developer', 'Mobile Developer', 'Data Science', 'Capture The Flag', 'Game Developer'];
    localStorage.setItem('teamup_categories', JSON.stringify(categories));
  } else {
    const uiuxIndex = categories.indexOf('UIUX Designer');
    if (uiuxIndex !== -1) {
       categories[uiuxIndex] = 'UI/UX Design';
       localStorage.setItem('teamup_categories', JSON.stringify(categories));
    }
  }
  const selectKategori = document.getElementById('team-kategori');
  if (selectKategori) {
    selectKategori.innerHTML = '<option value="">Pilih Kategori</option>' + 
      categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
  }
});

function createRequestItemHTML(request, teamId) {
  const requesterName = request.namaDari || request.dari;
  return `
    <div class="req-item" id="req-` + request.id + `">
      <span class="req-username"><i data-lucide="user" class="lucide-icon-sm"></i> ` + requesterName + `</span>
      <div class="req-actions">
        <button class="btn-detail-req" onclick="showUserProfile('` + request.dari + `')">Detail</button>
        <button class="btn-terima" onclick="terimaRequest('` + request.id + `','` + teamId + `')">Terima</button>
        <button class="btn-tolak" onclick="tolakRequest('` + request.id + `','` + teamId + `')">Tolak</button>
      </div>
    </div>`;
}

function createMyTeamCardHTML(team, isKetua, requests) {
  let reqBadgeHTML = '';
  let reqListHTML = '';
  let actionBtnHTML = '';
  if (isKetua) {
    actionBtnHTML = '<button class="btn-hapus-tim btn-action-full" onclick="hapusTim(\'' + team.id + '\')">Hapus Tim</button>';
  } else {
    actionBtnHTML = '<button class="btn-keluar-tim btn-action-full" onclick="keluarTim(\'' + team.id + '\')"><i data-lucide="log-out" class="lucide-icon-sm"></i> Keluar Tim</button>';
  }
  const memberCount = team.anggota.length + '/' + team.max;
  const ketuaBadge = isKetua ? '<span class="badge-ketua">Ketua</span>' : '';
  let descHTML = '';
  if (team.deskripsi) {
    descHTML = '<div class="team-desc" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;">' + team.deskripsi + '</div>';
  }
  let skillsTagsHTML = '';
  if (team.skills && Array.isArray(team.skills) && team.skills.length > 0) {
    team.skills.forEach(skill => {
      skillsTagsHTML += '<span class="tag-badge">' + skill + '</span>';
    });

  }
  let avatarHTML = '<i data-lucide="users"></i>';
  if (team.logo) {
    avatarHTML = '<img src="' + team.logo + '" alt="Logo Tim" style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit;" />';
  }
  return `
    <div class="team-card team-card--large" style="margin-bottom: 1.5rem;">
      <div class="team-avatar team-avatar--large" style="overflow: hidden; padding: 0; display: flex; align-items: center; justify-content: center; background-color: var(--card-bg);">
        ` + avatarHTML + `
      </div>
      <div class="team-info team-info--large" style="min-width: 0; overflow: hidden;">
        <div class="team-name" style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          ` + team.nama + `
          ` + ketuaBadge + `
          ` + reqBadgeHTML + `
        </div>
        <div class="team-meta-row team-meta-row--center">
          <span class="team-member-count"><i data-lucide="users" class="lucide-icon-sm"></i> ` + memberCount + ` Anggota</span>
          ` + skillsTagsHTML + `
        </div>
        ` + descHTML + `
        ` + reqListHTML + `
        <div class="team-actions-main">
          <div class="team-actions-wrapper">` + actionBtnHTML + `</div>
          <button class="btn-lihat-detail" onclick="showDetailTim('` + team.id + `')">Lihat Detail</button>
        </div>
      </div>
    </div>`;
}

function loadMyTeams() {
  const allTeams = getAllTeams();
  const myTeams = allTeams.filter(team => {
    return team.ketua === currentUser.username || (Array.isArray(team.anggota) && team.anggota.includes(currentUser.username));
  });

  const section = document.getElementById('my-teams-section');
  const list = document.getElementById('my-teams-list');
  if (!section || !list) return;
  if (myTeams.length === 0) {
    list.innerHTML = '<p class="empty-msg">Kamu belum membuat atau bergabung dengan tim manapun.</p>';
  } else {
    let cardsHtml = '';
    myTeams.forEach(team => {
      const isKetua = team.ketua === currentUser.username;
      const requests = getPendingRequestsById(team.id);
      cardsHtml += createMyTeamCardHTML(team, isKetua, requests);
    });

    list.innerHTML = cardsHtml;
  }
  if (window.lucide) {
    window.lucide.createIcons();
  }
}


function hapusTim(teamId) {
  if (confirm("Apakah kamu yakin ingin menghapus tim ini? Semua data dan anggota akan terhapus.")) {
    let teams = getAllTeams();
    teams = teams.filter(team => team.id !== teamId);
    saveAllTeams(teams);
    let notifs = getAllNotifs();
    notifs = notifs.filter(notification => notification.teamId !== teamId);
    saveAllNotifs(notifs);
    alert("Tim berhasil dihapus.");
    loadMyTeams();
    updateNotifBadge();
    const detailSection = document.getElementById('detail-tim');
    if (detailSection && detailSection.style.display === 'block') {
      detailSection.style.display = 'none';
      detailSection.removeAttribute('data-team-id');
    }
  }
}

function keluarTim(teamId) {
  if (confirm("Apakah kamu yakin ingin keluar dari tim ini?")) {
    let teams = getAllTeams();
    let teamIndex = -1;
    for (let i = 0; i < teams.length; i++) {
      if (teams[i].id === teamId) {
        teamIndex = i;
        break;
      }
    }
    if (teamIndex > -1) {
      teams[teamIndex].anggota = teams[teamIndex].anggota.filter(username => username !== currentUser.username);
      saveAllTeams(teams);
      alert("Kamu berhasil keluar dari tim.");
      loadMyTeams();
      const detailSection = document.getElementById('detail-tim');
      if (detailSection && detailSection.style.display === 'block') {
        detailSection.style.display = 'none';
        detailSection.removeAttribute('data-team-id');
      }
    }
  }
}

function getPendingRequestsById(teamId) {
  return getAllNotifs().filter(notification => notification.tipe === 'join_request' && notification.teamId === teamId && notification.status === 'pending');
}

function showDetailTim(teamId) {
  const detailSection = document.getElementById('detail-tim');
  const isCurrentlyOpen = detailSection.style.display === 'block';
  const currentlyOpenTeamId = detailSection.getAttribute('data-team-id');
  if (isCurrentlyOpen && currentlyOpenTeamId === teamId) {
    detailSection.style.display = 'none';
    detailSection.removeAttribute('data-team-id');
    return;
  }
  const team = getTeamById(teamId);
  if (!team) return;
  detailSection.setAttribute('data-team-id', teamId);
  detailSection.style.display = 'block';
  let badgeHTML = '';
  if (team.ketua === currentUser.username) {
    badgeHTML = ' <span class="badge-ketua" style="vertical-align: middle; margin-left: 0.5rem;">Ketua</span>';
  }
  document.getElementById('dt-nama').innerHTML = team.nama + badgeHTML;
  document.getElementById('dt-kategori').textContent = team.kategori;
  
  const logoImg = document.getElementById('dt-logo-img');
  const logoIcon = document.getElementById('dt-logo-icon');
  const logoEditContainer = document.getElementById('dt-logo-edit-container');
  if (team.logo) {
    logoImg.src = team.logo;
    logoImg.style.display = 'block';
    logoIcon.style.display = 'none';
  } else {
    logoImg.src = '';
    logoImg.style.display = 'none';
    logoIcon.style.display = 'block';
  }
  if (team.ketua === currentUser.username) {
    logoEditContainer.style.display = 'block';
  } else {
    logoEditContainer.style.display = 'none';
  }
  
  document.getElementById('dt-deskripsi').textContent = team.deskripsi || 'Belum ada deskripsi.';
  document.getElementById('dt-count').textContent = team.anggota.length + '/' + team.max;
  const anggotaList = document.getElementById('dt-anggota');
  let anggotaHtml = '';
  const isKetuaView = team.ketua === currentUser.username;
  team.anggota.forEach(memberUsername => {
    const isMemberKetua = memberUsername === team.ketua;
    let badgeHTML = '';
    if (isMemberKetua) {
      badgeHTML = '<span class="badge-ketua ml-2">Ketua</span>';
    }
    let kickBtnHTML = '';
    if (isKetuaView && !isMemberKetua) {
      kickBtnHTML = `<button class="btn-tolak" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; margin-left: 0.5rem;" onclick="openKickMemberModal('${team.id}', '${memberUsername}')">Keluarkan</button>`;
    }
    anggotaHtml += `
      <li class="dt-anggota-item" style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; width: 100%;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <i data-lucide="user" class="lucide-icon-sm"></i> 
          <span>` + memberUsername + `</span>
          ` + badgeHTML + `
        </div>
        <div style="display: flex; align-items: center;">
          <button class="btn-detail-req" style="padding: 0.25rem 0.6rem; font-size: 0.75rem;" onclick="showUserProfile('` + memberUsername + `')">Lihat Profil</button>
          ` + kickBtnHTML + `
        </div>
      </li>`;
  });

  anggotaList.innerHTML = anggotaHtml;
  const registrations = JSON.parse(localStorage.getItem(REGISTRATION_KEY) || '[]');
  const teamRegistrations = registrations.filter(registration => registration.teamId === teamId);
  const competitionListElement = document.getElementById('dt-kompetisi-list');
  if (teamRegistrations.length === 0) {
    competitionListElement.innerHTML = '<p class="empty-msg">Tim ini belum mengikuti kompetisi apapun.</p>';
  } else {
    let compsHtml = '';
    teamRegistrations.forEach(registration => {
      compsHtml += `
        <div class="dt-comp-card">
          <strong class="dt-comp-card-title"><i data-lucide="trophy" class="lucide-icon-md"></i> ` + registration.compName + `</strong>
        </div>`;
    });

    competitionListElement.innerHTML = compsHtml;
  }
  const waContainer = document.getElementById('dt-wa-container');
  if (isKetuaView) {
    let testLinkHTML = '';
    if (team.waLink) {
      testLinkHTML = '<a href="' + team.waLink + '" target="_blank" class="link-wa-test">Test Link WA</a>';
    } else {
      testLinkHTML = '<p class="wa-hint">Tambahkan link agar anggota bisa bergabung ke grup WA tim.</p>';
    }
    waContainer.innerHTML = `
      <label class="dt-wa-label">Link Grup WhatsApp Tim</label>
      <div class="dt-wa-container">
        <input type="url" id="input-wa-link" class="dt-wa-input" value="` + (team.waLink || '') + `" placeholder="https://chat.whatsapp.com/...">
        <button onclick="simpanWaLink('` + team.id + `')" class="dt-wa-btn">Simpan Link</button>
      </div>
      ` + testLinkHTML;
  } else {
    if (team.waLink) {
      waContainer.innerHTML = `
        <h4 class="wa-title">Grup WhatsApp Tim</h4>
        <a href="` + team.waLink + `" target="_blank" class="dt-wa-join-btn"><i data-lucide="message-circle" class="lucide-icon-md"></i> Gabung Grup WA</a>`;
    } else {
      waContainer.innerHTML = '<p class="empty-msg">Ketua tim belum menambahkan link grup WhatsApp.</p>';
    }
  }
  setTimeout(() => {
    detailSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 50);
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function simpanWaLink(teamId) {
  const link = document.getElementById('input-wa-link').value.trim();
  let teams = getAllTeams();
  let teamIndex = -1;
  for (let i = 0; i < teams.length; i++) {
    if (teams[i].id === teamId) {
      teamIndex = i;
      break;
    }
  }
  if (teamIndex > -1) {
    teams[teamIndex].waLink = link;
    saveAllTeams(teams);
    alert('Link grup WhatsApp berhasil disimpan!');
    showDetailTim(teamId);
  }
}

function kembaliKeBuatTeam() {
  document.getElementById('detail-tim').style.display = 'none';
  document.getElementById('buat-team').style.display = 'block';
  loadMyTeams();
}

function handleTeamLogoChange(event) {
  const file = event.target.files[0];
  if (!file) return;
  const detailSection = document.getElementById('detail-tim');
  const teamId = detailSection.getAttribute('data-team-id');
  if (!teamId) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    let teams = getAllTeams();
    let teamIndex = -1;
    for (let i = 0; i < teams.length; i++) {
      if (teams[i].id === teamId) {
        teamIndex = i;
        break;
      }
    }
    if (teamIndex > -1) {
      teams[teamIndex].logo = e.target.result;
      saveAllTeams(teams);
      document.getElementById('dt-logo-img').src = e.target.result;
      document.getElementById('dt-logo-img').style.display = 'block';
      document.getElementById('dt-logo-icon').style.display = 'none';
      loadMyTeams();
      alert('Logo tim berhasil diperbarui!');
    }
  };
  reader.readAsDataURL(file);
}



// --- Edit Tim Modal Logic ---
function openEditTimModal() {
  const teamId = document.getElementById('detail-tim').getAttribute('data-team-id');
  if (!teamId) return;
  const allTeams = getAllTeams();
  const team = allTeams.find(t => t.id === teamId);
  if (!team) return;

  document.getElementById('edit-team-nama').value = team.nama;
  document.getElementById('edit-team-deskripsi').value = team.deskripsi;
  document.getElementById('edit-team-max').value = team.max;
  
  const icon = document.getElementById('edit-logo-icon');
  const img = document.getElementById('edit-logo-img');
  if (team.logo) {
    icon.style.display = 'none';
    img.src = team.logo;
    img.style.display = 'block';
    img.setAttribute('data-new-logo', team.logo);
  } else {
    icon.style.display = 'block';
    img.style.display = 'none';
    img.removeAttribute('data-new-logo');
  }

  document.getElementById('modal-edit-tim').style.display = 'flex';
}

function closeEditTimModal() {
  document.getElementById('modal-edit-tim').style.display = 'none';
}

function handleEditLogoChange(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const icon = document.getElementById('edit-logo-icon');
      const img = document.getElementById('edit-logo-img');
      icon.style.display = 'none';
      img.src = e.target.result;
      img.style.display = 'block';
      img.setAttribute('data-new-logo', e.target.result);
    };
    reader.readAsDataURL(file);
  }
}

function saveEditTim(event) {
  event.preventDefault();
  const teamId = document.getElementById('detail-tim').getAttribute('data-team-id');
  if (!teamId) return;
  
  const allTeams = getAllTeams();
  const teamIndex = allTeams.findIndex(t => t.id === teamId);
  if (teamIndex === -1) return;

  const newNama = document.getElementById('edit-team-nama').value.trim();
  const newDeskripsi = document.getElementById('edit-team-deskripsi').value.trim();
  const newMax = parseInt(document.getElementById('edit-team-max').value);
  const img = document.getElementById('edit-logo-img');
  const newLogo = img.getAttribute('data-new-logo');

  if (newNama) allTeams[teamIndex].nama = newNama;
  if (newDeskripsi) allTeams[teamIndex].deskripsi = newDeskripsi;
  if (newMax && newMax >= allTeams[teamIndex].anggota.length) {
    allTeams[teamIndex].max = newMax;
  } else if (newMax < allTeams[teamIndex].anggota.length) {
    alert('Jumlah maksimal anggota tidak boleh lebih kecil dari jumlah anggota saat ini!');
    return;
  }
  if (newLogo) allTeams[teamIndex].logo = newLogo;

  saveAllTeams(allTeams);
  closeEditTimModal();
  
  // Refresh view
  document.getElementById('detail-tim').style.display = 'none'; // reset to force refresh
  showDetailTim(teamId);
  loadMyTeams();
  
  // Lucide icons re-init if needed
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}


// --- Kick Member Logic ---
function openKickMemberModal(teamId, memberUsername) {
  document.getElementById('kick-team-id').value = teamId;
  document.getElementById('kick-member-username').value = memberUsername;
  document.getElementById('kick-member-name').textContent = memberUsername;
  document.getElementById('kick-member-reason').value = '';
  document.getElementById('modal-kick-member').style.display = 'flex';
}

function closeKickMemberModal() {
  document.getElementById('modal-kick-member').style.display = 'none';
}

function processKickMember(event) {
  event.preventDefault();
  const teamId = document.getElementById('kick-team-id').value;
  const memberUsername = document.getElementById('kick-member-username').value;
  const reason = document.getElementById('kick-member-reason').value.trim();

  if (!teamId || !memberUsername || !reason) return;

  const allTeams = getAllTeams();
  const teamIndex = allTeams.findIndex(t => t.id === teamId);
  if (teamIndex === -1) return;

  const team = allTeams[teamIndex];
  
  // Remove member from team
  team.anggota = team.anggota.filter(member => member !== memberUsername);
  
  saveAllTeams(allTeams);

  // Send notification to the kicked member
  const notifs = getAllNotifs();
  notifs.push({
    id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    tipe: 'kick_member',
    teamId: team.id,
    teamName: team.nama,
    username: memberUsername, // The recipient
    alasan: reason,
    waktu: new Date().toISOString()
  });
  saveAllNotifs(notifs);

  closeKickMemberModal();
  
  // Refresh detail view
  document.getElementById('detail-tim').style.display = 'none';
  showDetailTim(teamId);
  loadMyTeams();
  
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}


// --- Tab Logic ---

function buatTim() {
  const teamNameInput = document.getElementById('team-nama');
  const teamCategoryInput = document.getElementById('team-kategori');
  const teamMaxInput = document.getElementById('team-max');
  const teamDescriptionInput = document.getElementById('team-deskripsi');
  const teamName = teamNameInput.value.trim();
  const teamCategory = teamCategoryInput.value;
  const maxMemberStr = teamMaxInput.value;
  const maxMember = parseInt(maxMemberStr);
  const teamDescription = teamDescriptionInput.value.trim();
  const skills = [...currentSkills];
  if (!teamName || !teamCategory || !maxMemberStr || isNaN(maxMember)) {
    alert('Nama tim, kategori, dan maksimal anggota wajib diisi dengan benar!');
    return;
  }
  const teams = getAllTeams();
  let duplikat = false;
  for (let team of teams) {
    if (team.ketua === currentUser.username && team.nama.toLowerCase() === teamName.toLowerCase()) {
      duplikat = true;
      break;
    }
  }
  if (duplikat) {
    alert('Kamu sudah punya tim dengan nama yang sama!');
    return;
  }
  
  const myTeams = teams.filter(t => t.anggota && t.anggota.includes(currentUser.username));
  if (myTeams.some(t => t.kategori === teamCategory)) {
    alert('Kamu sudah bergabung atau memiliki tim di kategori kompetisi yang sama!');
    return;
  }
  
  const teamLogoInput = document.getElementById('team-logo');
  if (teamLogoInput && teamLogoInput.files && teamLogoInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(e) {
      finalizeBuatTim(teamName, teamCategory, maxMember, teamDescription, skills, e.target.result);
    };
    reader.readAsDataURL(teamLogoInput.files[0]);
  } else {
    finalizeBuatTim(teamName, teamCategory, maxMember, teamDescription, skills, null);
  }
}

function finalizeBuatTim(teamName, teamCategory, maxMember, teamDescription, skills, logoBase64) {
  const teams = getAllTeams();
  const newTeam = {
    id: 'team_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    nama: teamName,
    kategori: teamCategory,
    max: maxMember,
    deskripsi: teamDescription,
    skills: skills,
    logo: logoBase64,
    ketua: currentUser.username,
    anggota: [currentUser.username],
    createdAt: Date.now(),
  };
  teams.push(newTeam);
  saveAllTeams(teams);
  document.getElementById('team-nama').value = '';
  document.getElementById('team-kategori').value = '';
  document.getElementById('team-max').value = '';
  document.getElementById('team-deskripsi').value = '';
  const teamLogoInput = document.getElementById('team-logo');
  if (teamLogoInput) teamLogoInput.value = '';
  currentSkills = [];
  renderSkillChips();
  switchTeamTab('my-teams');
  loadMyTeams();
  alert('Tim "' + teamName + '" berhasil dibuat!');
}

// --- Tab Logic ---
function switchTeamTab(tabId) {
  const myTeamsSection = document.getElementById('my-teams-section');
  const buatTeamSection = document.getElementById('buat-team');
  const tabMyTeamsBtn = document.getElementById('tab-my-teams');
  const tabBuatTeamBtn = document.getElementById('tab-buat-team');

  if (tabId === 'my-teams') {
    myTeamsSection.style.display = 'block';
    buatTeamSection.style.display = 'none';
    
    tabMyTeamsBtn.style.color = 'var(--primary)';
    tabMyTeamsBtn.style.borderBottom = '3px solid var(--primary)';
    
    tabBuatTeamBtn.style.color = 'var(--neutralLight)';
    tabBuatTeamBtn.style.borderBottom = '3px solid transparent';
  } else {
    myTeamsSection.style.display = 'none';
    buatTeamSection.style.display = 'block';
    
    tabMyTeamsBtn.style.color = 'var(--neutralLight)';
    tabMyTeamsBtn.style.borderBottom = '3px solid transparent';
    
    tabBuatTeamBtn.style.color = 'var(--primary)';
    tabBuatTeamBtn.style.borderBottom = '3px solid var(--primary)';
  }
}

// --- Skill Chips Logic ---
function handleSkillEnter(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    addSkillFromInput();
  }
}

function addSkillFromInput() {
  const input = document.getElementById('skill-input');
  if (!input) return;
  const val = input.value.trim();
  if (val) {
    addSkill(val);
    input.value = '';
  }
}

function addSkill(skillName) {
  if (!currentSkills.includes(skillName)) {
    currentSkills.push(skillName);
    renderSkillChips();
  }
}

function removeSkill(skillName) {
  currentSkills = currentSkills.filter(s => s !== skillName);
  renderSkillChips();
}

function renderSkillChips() {
  const container = document.getElementById('team-skills-container');
  if (!container) return;
  let html = '';
  currentSkills.forEach(skill => {
    html += `
      <div class="skill-chip">
        <span>${skill}</span>
        <div class="remove-skill" onclick="removeSkill('${skill}')">
          <i data-lucide="x" class="lucide-icon-sm"></i>
        </div>
      </div>
    `;
  });
  container.innerHTML = html;
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

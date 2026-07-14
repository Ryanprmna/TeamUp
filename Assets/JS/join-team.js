const ICONS = {
  'UIUX Design': 'palette',
  'Web Developer': 'laptop',
  'Find The Flag': 'flag',
  'Data Science': 'bar-chart'
};
document.addEventListener('DOMContentLoaded', () => {
  renderJoinTeam();
});

function createTeamCardHTML(team, sudahRequest, isMember, isPenuh, isKategoriSama) {
  let btnHTML = '';
  if (isMember) {
    btnHTML = `<button class="btn-join-team btn-action" style="background-color: var(--primary); color: white; cursor: pointer; border: 1.5px solid var(--neutralBl);" onclick="window.location.href='buat-team.html'">Lihat Tim Kamu</button>`;
  } else if (isKategoriSama) {
    btnHTML = '<button class="btn-join-team btn-join-team--disabled-full" disabled style="font-size: 0.8rem; padding: 0.5rem;">Terdaftar di Kategori Ini</button>';
  } else if (sudahRequest) {
    btnHTML = `
      <div class="pending-actions">
        <button class="btn-join-team btn-pending" disabled>
          <i data-lucide="hourglass" class="lucide-icon-sm"></i> Menunggu...
        </button>
        <button class="btn-batal-join" onclick="batalRequest('` + team.id + `')" title="Batalkan permintaan">
          <i data-lucide="x" class="lucide-icon-xs"></i>
        </button>
      </div>`;
  } else if (isPenuh) {
    btnHTML = '<button class="btn-join-team btn-join-team--disabled-full" disabled>Penuh</button>';
  } else {
    btnHTML = '<button class="btn-join-team" onclick="kirimRequest(\'' + team.id + '\')">Bergabung</button>';
  }
  const iconName = ICONS[team.kategori] || 'users';
  const memberCount = team.anggota.length + '/' + team.max;
  
  let skillsTagsHTML = '';
  if (team.skills && Array.isArray(team.skills) && team.skills.length > 0) {
    team.skills.forEach(skill => {
      skillsTagsHTML += '<span class="tag-badge" style="font-size: 0.75rem; padding: 0.2rem 0.5rem; background: #e2e8f0; border-radius: var(--radius-full); margin-left: 0.3rem;">' + skill + '</span>';
    });
  }
  
  let descHTML = '';
  if (team.deskripsi) {
    descHTML = '<div class="team-desc" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;">' + team.deskripsi + '</div>';
  }
  let avatarHTML = '<i data-lucide="' + iconName + '"></i>';
  if (team.logo) {
    avatarHTML = '<img src="' + team.logo + '" alt="Logo Tim" style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit;" />';
  }
  return `
    <div class="team-card" style="margin-bottom: 1.5rem;">
      <div class="team-avatar" style="overflow: hidden; padding: 0; display: flex; align-items: center; justify-content: center; background-color: var(--card-bg);">` + avatarHTML + `</div>
      <div class="team-info" style="min-width: 0; overflow: hidden;">
        <div class="team-name">` + team.nama + `</div>
        <div class="team-meta" style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.2rem;">
          <span>` + memberCount + ` anggota &nbsp;&middot;&nbsp; ` + team.kategori + `</span>
          ` + (skillsTagsHTML ? `<span style="margin: 0 0.2rem;">&middot;</span>` + skillsTagsHTML : '') + `
        </div>
        ` + descHTML + `
      </div>
      ` + btnHTML + `
    </div>`;
}

function renderJoinTeam() {
  const allTeams = getAllTeams();
  const allNotifs = getAllNotifs();
  const container = document.getElementById('team-list');
  if (!container) return;
  if (!currentUser) return;
  const myUsername = currentUser.username;
  const available = allTeams;
  let cardsHtml = '';
  const myTeams = allTeams.filter(t => t.anggota && t.anggota.includes(myUsername));
  const myCategories = myTeams.map(t => t.kategori);
  
  available.forEach(team => {
    let sudahRequest = false;
    for (let notification of allNotifs) {
      if (notification.tipe === 'join_request' && notification.dari === myUsername && notification.teamId === team.id && notification.status === 'pending') {
        sudahRequest = true;
        break;
      }
    }
    const isKetua = team.ketua === myUsername;
    const isAnggota = Array.isArray(team.anggota) && team.anggota.includes(myUsername);
    const isMember = isKetua || isAnggota;
    const isPenuh = team.anggota.length >= team.max;
    const isKategoriSama = myCategories.includes(team.kategori);
    cardsHtml += createTeamCardHTML(team, sudahRequest, isMember, isPenuh, isKategoriSama);
  });

  if (cardsHtml === '') {
    container.innerHTML = '<p class="empty-msg empty-msg--no-margin">Belum ada tim lain yang tersedia.</p>';
  } else {
    container.innerHTML = cardsHtml;
  }
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function batalRequest(teamId) {
  let notifs = getAllNotifs();
  if (!currentUser) return;
  let notificationIndex = -1;
  for (let i = 0; i < notifs.length; i++) {
    const notification = notifs[i];
    if (notification.tipe === 'join_request' && notification.dari === currentUser.username && notification.teamId === teamId && notification.status === 'pending') {
      notificationIndex = i;
      break;
    }
  }
  if (notificationIndex === -1) {
    alert('Tidak ada permintaan yang aktif.');
    return;
  }
  notifs.splice(notificationIndex, 1);
  saveAllNotifs(notifs);
  alert('Permintaan bergabung dibatalkan.');
  renderJoinTeam();
  updateNotifBadge();
}

function kirimRequest(teamId) {
  const team = getTeamById(teamId);
  if (!team) {
    alert('Tim tidak ditemukan.');
    return;
  }
  const notifs = getAllNotifs();
  let sudahPending = false;
  for (let notification of notifs) {
    if (notification.tipe === 'join_request' && notification.dari === currentUser.username && notification.teamId === teamId && notification.status === 'pending') {
      sudahPending = true;
      break;
    }
  }
  if (sudahPending) {
    alert('Kamu sudah mengirim permintaan ke tim ini.');
    return;
  }
  if (team.anggota.includes(currentUser.username)) {
    alert('Kamu sudah ada di tim ini.');
    return;
  }
  
  const allTeams = getAllTeams();
  const myTeams = allTeams.filter(t => t.anggota && t.anggota.includes(currentUser.username));
  if (myTeams.some(t => t.kategori === team.kategori)) {
    alert('Kamu sudah bergabung atau memiliki tim di kategori kompetisi yang sama!');
    return;
  }
  
  if (team.anggota.length >= team.max) {
    alert('Tim sudah penuh!');
    return;
  }
  const joinRequest = {
    id: 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    tipe: 'join_request',
    dari: currentUser.username,
    namaDari: currentUser.nama || currentUser.username,
    untukKetua: team.ketua,
    teamId: teamId,
    namaTimNama: team.nama,
    status: 'pending',
    dibaca: false,
    waktu: Date.now(),
  };
  notifs.push(joinRequest);
  saveAllNotifs(notifs);
  alert('Permintaan bergabung ke "' + team.nama + '" terkirim!');
  renderJoinTeam();
  updateNotifBadge();
}


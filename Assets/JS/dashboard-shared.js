const VENDOR_COMP_KEY = "teamup_vendor_competitions";

function getVendorCompetitions() {
  return JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || "[]");
}



const TEAM_KEY = "teamup_teams";
const NOTIF_KEY = "teamup_notifications";
let currentUser = null;

function getAllTeams() {
  return JSON.parse(localStorage.getItem(TEAM_KEY) || "[]");
}

function saveAllTeams(teams) {
  localStorage.setItem(TEAM_KEY, JSON.stringify(teams));
}

function getTeamById(teamId) {
  const teams = getAllTeams();
  for (let team of teams) {
    if (team.id === teamId) return team;
  }
  return null;
}

function migrateTeams() {
  const teams = getAllTeams();
  let changed = false;
  teams.forEach((team) => {
    if (!team.id) {
      team.id =
        "team_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      changed = true;
    }
    if (typeof team.max === "string") {
      team.max = parseInt(team.max);
      changed = true;
    }
    if (!Array.isArray(team.anggota)) {
      team.anggota = [team.ketua];
      changed = true;
    }
  });

  if (changed) saveAllTeams(teams);
}

function cleanStaleNotifs() {
  const teams = getAllTeams();
  const teamIds = new Set(teams.map((team) => team.id).filter(Boolean));
  let notifs = getAllNotifs();
  const seen = new Set();
  notifs = notifs.filter((notification) => {
    if (notification.tipe !== "join_request") return true;
    if (!notification.teamId || !teamIds.has(notification.teamId)) return false;
    if (notification.status === "pending") {
      const key = notification.dari + "__" + notification.teamId;
      if (seen.has(key)) return false;
      seen.add(key);
    }
    return true;
  });

  saveAllNotifs(notifs);
}

function getAllNotifs() {
  return JSON.parse(localStorage.getItem(NOTIF_KEY) || "[]");
}

function saveAllNotifs(notifs) {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs));
}

document.addEventListener("DOMContentLoaded", () => {
  currentUser =
    typeof requireAuth !== "undefined" ? requireAuth("peserta") : null;
  if (!currentUser) return;
  migrateTeams();
  cleanStaleNotifs();
  const avatarElement = document.getElementById("user-avatar");
  if (avatarElement) {
    avatarElement.title = currentUser.nama || currentUser.username;
    const profileNameElement = document.getElementById("profile-dropdown-name");
    if (profileNameElement)
      profileNameElement.textContent = currentUser.nama || currentUser.username;
    const profileUsernameElement = document.getElementById(
      "profile-dropdown-username",
    );
    if (profileUsernameElement)
      profileUsernameElement.textContent = "@" + currentUser.username;
    if (currentUser.avatarBase64) {
      const headerAvatarIcon = document.getElementById("header-avatar-icon");
      if (headerAvatarIcon) headerAvatarIcon.style.display = "none";
      const headerAvatarImage = document.getElementById("header-avatar-img");
      if (headerAvatarImage) {
        headerAvatarImage.src = currentUser.avatarBase64;
        headerAvatarImage.style.display = "block";
      }
    }
  }
  updateNotifBadge();
  document.addEventListener("click", (event) => {
    const notifPanel = document.getElementById("notif-panel");
    const btnNotif = document.getElementById("btn-notif");
    if (
      notifPanel &&
      btnNotif &&
      !notifPanel.contains(event.target) &&
      !btnNotif.contains(event.target)
    ) {
      notifPanel.style.display = "none";
    }
    const profilePanel = document.getElementById("profile-panel");
    const avatarBtn = document.getElementById("user-avatar");
    if (
      profilePanel &&
      avatarBtn &&
      !profilePanel.contains(event.target) &&
      !avatarBtn.contains(event.target)
    ) {
      profilePanel.style.display = "none";
    }
  });

  if (window.lucide) {
    lucide.createIcons();
  }
});

function toggleProfilePanel(event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById("profile-panel");
  if (!panel) return;
  if (panel.style.display === "none" || panel.style.display === "") {
    panel.style.display = "flex";
  } else {
    panel.style.display = "none";
  }
}

function openProfileModal() {
  const panel = document.getElementById("profile-panel");
  if (panel) panel.style.display = "none";
  const modal = document.getElementById("modal-settings");
  if (modal) modal.style.display = "flex";
  document.getElementById("input-username").value = currentUser.username;
  document.getElementById("input-nama").value = currentUser.nama || "";
  document.getElementById("input-deskripsi").value =
    currentUser.deskripsi || "";
  document.getElementById("input-github").value = currentUser.github || "";
  const previewIcon = document.getElementById("preview-avatar-icon");
  const previewImage = document.getElementById("preview-avatar-img");
  if (currentUser.avatarBase64) {
    if (previewIcon) previewIcon.style.display = "none";
    if (previewImage) {
      previewImage.src = currentUser.avatarBase64;
      previewImage.style.display = "block";
    }
  } else {
    if (previewIcon) previewIcon.style.display = "block";
    if (previewImage) {
      previewImage.style.display = "none";
      previewImage.src = "";
    }
  }
}

function closeProfileModal() {
  const modal = document.getElementById("modal-settings");
  if (modal) modal.style.display = "none";
}

function handleAvatarSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (readEvent) {
      const base64Data = readEvent.target.result;
      const previewIcon = document.getElementById("preview-avatar-icon");
      if (previewIcon) previewIcon.style.display = "none";
      const previewAvatarImage = document.getElementById("preview-avatar-img");
      if (previewAvatarImage) {
        previewAvatarImage.src = base64Data;
        previewAvatarImage.style.display = "block";
        previewAvatarImage.setAttribute("data-new-avatar", base64Data);
      }
    };
    reader.readAsDataURL(file);
  }
}

function saveProfile() {
  const updatedName = document.getElementById("input-nama").value.trim();
  const updatedDescription = document
    .getElementById("input-deskripsi")
    .value.trim();
  const updatedGithub = document.getElementById("input-github").value.trim();
  const previewImage = document.getElementById("preview-avatar-img");
  const updatedAvatar = previewImage
    ? previewImage.getAttribute("data-new-avatar")
    : null;
  currentUser.nama = updatedName || currentUser.username;
  currentUser.deskripsi = updatedDescription;
  currentUser.github = updatedGithub;
  if (updatedAvatar) {
    currentUser.avatarBase64 = updatedAvatar;
  }
  if (typeof getUsers !== "undefined") {
    const users = getUsers();
    const userIndex = users.findIndex(
      (existingUser) => existingUser.username === currentUser.username,
    );
    if (userIndex > -1) {
      users[userIndex].nama = currentUser.nama;
      users[userIndex].deskripsi = currentUser.deskripsi;
      users[userIndex].github = currentUser.github;
      if (updatedAvatar)
        users[userIndex].avatarBase64 = currentUser.avatarBase64;
      saveUsers(users);
    }
  }
  if (typeof setSession !== "undefined") {
    setSession(currentUser);
  }
  const profileNameElement = document.getElementById("profile-dropdown-name");
  if (profileNameElement) profileNameElement.textContent = currentUser.nama;
  if (currentUser.avatarBase64) {
    const headerAvatarIcon = document.getElementById("header-avatar-icon");
    if (headerAvatarIcon) headerAvatarIcon.style.display = "none";
    const headerAvatarImage = document.getElementById("header-avatar-img");
    if (headerAvatarImage) {
      headerAvatarImage.src = currentUser.avatarBase64;
      headerAvatarImage.style.display = "block";
    }
  }
  if (previewImage) previewImage.removeAttribute("data-new-avatar");
  alert("Profil berhasil diperbarui!");
  closeProfileModal();
}

function showUserProfile(username) {
  if (typeof getUsers === "undefined") return;
  const users = getUsers();
  const user = users.find((existingUser) => existingUser.username === username);
  if (!user) {
    alert("Data profil tidak ditemukan.");
    return;
  }
  const viewNama = document.getElementById("view-nama");
  if (viewNama) viewNama.textContent = user.nama || user.username;
  const viewUsername = document.getElementById("view-username");
  if (viewUsername) viewUsername.textContent = "@" + user.username;
  const viewDeskripsi = document.getElementById("view-deskripsi");
  if (viewDeskripsi)
    viewDeskripsi.textContent = user.deskripsi || "Belum ada deskripsi.";
  const githubLink = document.getElementById("view-github");
  if (githubLink) {
    if (user.github) {
      githubLink.href = user.github;
      githubLink.classList.remove('hidden');
      githubLink.style.display = "inline-flex";
    } else {
      githubLink.classList.add('hidden');
      githubLink.style.display = "none";
    }
  }
  const viewAvatarIcon = document.getElementById("view-avatar-icon");
  const viewAvatarImage = document.getElementById("view-avatar-img");
  if (user.avatarBase64) {
    if (viewAvatarIcon) viewAvatarIcon.style.display = "none";
    if (viewAvatarImage) {
      viewAvatarImage.src = user.avatarBase64;
      viewAvatarImage.style.display = "block";
    }
  } else {
    if (viewAvatarIcon) viewAvatarIcon.style.display = "block";
    if (viewAvatarImage) {
      viewAvatarImage.style.display = "none";
      viewAvatarImage.src = "";
    }
  }
  const modal = document.getElementById("modal-user-profile");
  if (modal) modal.style.display = "flex";
}

function closeUserProfileModal() {
  const modal = document.getElementById("modal-user-profile");
  if (modal) modal.style.display = "none";
}

function toggleNotifPanel(event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById("notif-panel");
  if (!panel) return;
  if (panel.style.display === "none" || panel.style.display === "") {
    panel.style.display = "flex";
    renderNotifPanel();
  } else {
    panel.style.display = "none";
  }
}

function createNotifItemHTML(notification) {
  let unreadClass = "";
  if (!notification.dibaca) unreadClass = "notif-item--unread";
  if (notification.tipe === "join_request") {
    const isPending = notification.status === "pending";
    let actionHTML = "";
    if (isPending) {
      actionHTML =
        `
        <div class="notif-actions">
          <button class="btn-detail-req" onclick="showUserProfile('` + notification.dari + `')">Detail</button>
          <button class="btn-terima" onclick="terimaRequest('` +
        notification.id +
        `','` +
        notification.teamId +
        `'); renderNotifPanel();">Terima</button>
          <button class="btn-tolak" onclick="tolakRequest('` +
        notification.id +
        `','` +
        notification.teamId +
        `'); renderNotifPanel();">Tolak</button>
        </div>`;
    } else {
      let statusText =
        notification.status === "accepted" ? "Diterima" : "Ditolak";
      actionHTML =
        '<div class="notif-status notif-status--' +
        notification.status +
        '">' +
        statusText +
        "</div>";
    }
    return (
      `
      <div class="notif-item ` +
      unreadClass +
      `" id="notifitem-` +
      notification.id +
      `">
        <div class="notif-icon"><i data-lucide="user" class="lucide-icon-lg"></i></div>
        <div class="notif-body">
          <div class="notif-text">
            <strong>` +
      notification.namaDari +
      `</strong> ingin bergabung ke tim <strong>` +
      notification.namaTimNama +
      `</strong>
          </div>
          ` +
      actionHTML +
      `
        </div>
      </div>`
    );
  }
  if (notification.tipe === "join_response") {
    let iconHTML = "";
    let msgHTML = "";
    if (notification.status === "accepted") {
      iconHTML =
        '<i data-lucide="check-circle" class="lucide-icon-success"></i>';
      msgHTML =
        "Permintaanmu bergabung ke <strong>" +
        notification.namaTimNama +
        '</strong> <span class="notif-accept">diterima!</span>';
    } else {
      iconHTML = '<i data-lucide="x-circle" class="lucide-icon-error"></i>';
      msgHTML =
        "Permintaanmu bergabung ke <strong>" +
        notification.namaTimNama +
        '</strong> <span class="notif-reject">ditolak.</span>';
    }
    return (
      `
      <div class="notif-item ` +
      unreadClass +
      `">
        <div class="notif-icon">` +
      iconHTML +
      `</div>
        <div class="notif-body">
          <div class="notif-text">` +
      msgHTML +
      `</div>
        </div>
      </div>`
    );
  }
  if (notification.tipe === "kick_member") {
    let iconHTML = '<i data-lucide="alert-triangle" class="lucide-icon-error"></i>';
    let msgHTML = "Anda telah dikeluarkan dari tim <strong>" + notification.teamName + "</strong>.";
    let reasonHTML = "<div style='font-size: 0.85rem; color: var(--neutralLight); margin-top: 0.3rem;'><strong>Alasan:</strong> " + notification.alasan + "</div>";
    
    return (
      `
      <div class="notif-item ` + unreadClass + `">
        <div class="notif-icon">` + iconHTML + `</div>
        <div class="notif-body">
          <div class="notif-text">` + msgHTML + reasonHTML + `</div>
        </div>
      </div>`
    );
  }
  return "";
}

function renderNotifPanel() {
  const notifs = getAllNotifs();
  const content = document.getElementById("notif-content");
  if (!content) return;
  const mine = notifs
    .filter((notification) => {
      if (notification.tipe === "join_request")
        return notification.untukKetua === currentUser.username;
      if (notification.tipe === "join_response")
        return notification.untukUser === currentUser.username;
      if (notification.tipe === "kick_member")
        return notification.username === currentUser.username;
      return false;
    })
    .sort((first, second) => new Date(second.waktu) - new Date(first.waktu));
  if (mine.length === 0) {
    content.innerHTML = '<p class="notif-empty">Belum ada notifikasi.</p>';
    return;
  }
  let htmlResult = "";
  mine.forEach((notification) => {
    htmlResult += createNotifItemHTML(notification);
  });

  content.innerHTML = htmlResult;
  if (window.lucide) lucide.createIcons();
  markAllRead();
}

function markAllRead() {
  const notifs = getAllNotifs();
  const updated = notifs.map((notification) => {
    if (
      (notification.tipe === "join_request" &&
        notification.untukKetua === currentUser.username) ||
      (notification.tipe === "join_response" &&
        notification.untukUser === currentUser.username) ||
      (notification.tipe === "kick_member" &&
        notification.username === currentUser.username)
    ) {
      return { ...notification, dibaca: true };
    }
    return notification;
  });

  saveAllNotifs(updated);
  updateNotifBadge();
}

function updateNotifBadge() {
  const notifs = getAllNotifs();
  if (!currentUser) return;
  const unread = notifs.filter(
    (notification) =>
      !notification.dibaca &&
      ((notification.tipe === "join_request" &&
        notification.untukKetua === currentUser.username) ||
        (notification.tipe === "join_response" &&
          notification.untukUser === currentUser.username)),
  ).length;
  const badge = document.getElementById("notif-badge");
  if (!badge) return;
  badge.textContent = unread;
  badge.style.display = unread > 0 ? "flex" : "none";
}

function terimaRequest(requestId, teamId) {
  const notifs = getAllNotifs();
  const teams = getAllTeams();
  const requestIndex = notifs.findIndex(
    (notification) => notification.id === requestId,
  );
  const teamIndex = teams.findIndex((team) => team.id === teamId);
  if (requestIndex === -1 || teamIndex === -1) {
    alert("Data tidak ditemukan.");
    return;
  }
  const request = notifs[requestIndex];
  const team = teams[teamIndex];
  if (team.anggota.length >= team.max) {
    alert("Tim sudah penuh!");
    return;
  }
  if (!team.anggota.includes(request.dari)) {
    teams[teamIndex].anggota.push(request.dari);
    saveAllTeams(teams);
  }
  notifs[requestIndex].status = "accepted";
  notifs[requestIndex].dibaca = true;
  notifs.push({
    id: "notif_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    tipe: "join_response",
    dari: team.ketua,
    untukUser: request.dari,
    teamId: teamId,
    namaTimNama: team.nama,
    status: "accepted",
    dibaca: false,
    waktu: Date.now(),
  });

  saveAllNotifs(notifs);
  alert(request.namaDari + ' diterima ke tim "' + team.nama + '"!');
  if (typeof loadMyTeams === "function") loadMyTeams();
  updateNotifBadge();
}

function tolakRequest(requestId, teamId) {
  const notifs = getAllNotifs();
  const requestIndex = notifs.findIndex(
    (notification) => notification.id === requestId,
  );
  if (requestIndex === -1) {
    alert("Permintaan tidak ditemukan.");
    return;
  }
  const request = notifs[requestIndex];
  const team = getTeamById(teamId);
  notifs[requestIndex].status = "rejected";
  notifs[requestIndex].dibaca = true;
  notifs.push({
    id: "notif_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    tipe: "join_response",
    dari: request.untukKetua,
    untukUser: request.dari,
    teamId: teamId,
    namaTimNama: team ? team.nama : request.namaTimNama,
    status: "rejected",
    dibaca: false,
    waktu: Date.now(),
  });

  saveAllNotifs(notifs);
  alert("Permintaan " + request.namaDari + " ditolak.");
  if (typeof loadMyTeams === "function") loadMyTeams();
  updateNotifBadge();
}

function toggleMobileMenu() {
  const nav = document.getElementById('dash-nav-menu');
  if (nav) {
    nav.classList.toggle('show');
  }
}


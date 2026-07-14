let currentViewedComp = null;
const REGISTRATION_KEY = 'teamup_registrations';
let activeFilter = 'semua';
document.addEventListener('DOMContentLoaded', () => {
  const vendorComps = typeof getVendorCompetitions !== 'undefined' ? getVendorCompetitions() : [];
  renderKompetisi(vendorComps);
  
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
  const filterList = document.getElementById('custom-filter-list');
  if (filterList) {
    let optionsHTML = `<button class="profile-menu-btn" onclick="selectFilter('semua', 'Semua Kategori')" style="border-radius: var(--radius-sm);">Semua Kategori</button>`;
    categories.forEach(cat => {
      optionsHTML += `<button class="profile-menu-btn" onclick="selectFilter('${cat}', '${cat}')" style="border-radius: var(--radius-sm);">${cat}</button>`;
    });
    filterList.innerHTML = optionsHTML;
  }
  
  // Close dropdown if clicked outside
  document.addEventListener('click', function(event) {
    const container = document.querySelector('.custom-dropdown-container');
    const list = document.getElementById('custom-filter-list');
    if (container && list && list.style.display === 'flex' && !container.contains(event.target)) {
      list.style.display = 'none';
    }
  });
});

function createCompCardHTML(competition) {
  const kategoriStr = Array.isArray(competition.kategori) ? competition.kategori.join(', ') : (competition.kategori || '-');
  let posterHtml = '';
  if (competition.posterBase64) {
    posterHtml = '<img src="' + competition.posterBase64 + '" alt="Poster" class="card-img-fit">';
  }
  const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  let registeredCount = 0;
  for (let registration of allRegistrations) {
    if (registration.compName === competition.nama && registration.compVendor === competition.vendorUsername) {
      registeredCount++;
    }
  }
  const compNamaEscaped = competition.nama.replace(/'/g, "\\'").replace(/"/g, '&quot;');
  const vendorEscaped = competition.vendorUsername.replace(/'/g, "\\'").replace(/"/g, '&quot;');
  let defaultTime = 'Waktu Kompetisi';
  let isExpired = false;
  if (competition.deadline) {
    const deadlineDate = new Date(competition.deadline);
    if (!isNaN(deadlineDate.getTime())) {
      defaultTime = deadlineDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
      const deadlineCompare = new Date(deadlineDate);
      deadlineCompare.setHours(23, 59, 59, 999);
      if (deadlineCompare.getTime() < new Date().getTime()) {
        isExpired = true;
      }
    }
  }

  const defaultLoc = competition.lokasi || 'Online';
  const defaultPrize = competition.prize || 'Rp. 1.xxx.xxx';
  let defaultDesc = competition.deskripsi || 'Belum ada deskripsi.';
  if (defaultDesc.length > 150) {
    defaultDesc = defaultDesc.substring(0, 150) + '...';
  }

  const medsosLink = competition.medsos 
    ? `<a href="${competition.medsos}" target="_blank" class="btn-lihat-detail" style="flex: 1; background-color: var(--white); color: var(--neutralBl); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none; border: 2px solid var(--neutralBl); box-shadow: 3px 3px 0px var(--neutralBl); transition: all 0.1s;"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>` 
    : `<a href="#" onclick="alert('Vendor belum menambahkan link media sosial untuk kompetisi ini.'); return false;" class="btn-lihat-detail" style="flex: 1; background-color: #f1f5f9; color: var(--neutralLight); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none; cursor: not-allowed; border: 2px solid var(--border-color);"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>`;

  return `
    <div class="comp-card">
      <div class="comp-card-image">${posterHtml}</div>
      <div class="comp-card-body">
        <h3>${competition.nama}</h3>
        <p>${defaultDesc}</p>
        <div class="comp-card-meta" style="flex: 1;">
          <div class="meta-row meta-row--flex">
            <strong><i data-lucide="calendar" class="lucide-icon-sm"></i> ${defaultTime}</strong>
          </div>
          <div class="meta-row meta-row--flex">
            <i data-lucide="map-pin" class="lucide-icon-sm"></i> ${defaultLoc}
          </div>
          <div class="meta-row meta-row--flex">
            <strong><i data-lucide="trophy" class="lucide-icon-sm"></i> Prize Pools : ${defaultPrize}</strong>
          </div>
          <div class="meta-row meta-row--kategori-flex">
            <i data-lucide="tag" class="lucide-icon-sm"></i> ${kategoriStr}
          </div>
          <div class="meta-row meta-row--pendaftar-flex">
            <i data-lucide="users" class="lucide-icon-sm"></i> Pendaftar: ${registeredCount} Tim
          </div>
        </div>
        <div class="comp-card-footer" style="display: flex; gap: 1rem; margin-top: 1rem; width: 100%;">
            <a href="#" class="btn-lihat-detail" onclick="showDetail('${compNamaEscaped}', '${vendorEscaped}'); return false;" style="flex: 1; text-align: center; border: 2px solid var(--neutralBl); box-shadow: 3px 3px 0px var(--neutralBl); transition: all 0.1s; ${isExpired ? 'background-color: #94a3b8;' : ''}">${isExpired ? 'Detail (Berakhir)' : 'Lihat Detail'}</a>
            ${medsosLink}
          </div>
      </div>
    </div>`;
}

function renderKompetisi(list) {
  const container = document.getElementById('competition-sections');
  if (!container) return;
  const grouped = {};
  list.forEach(competition => {
    let cats = Array.isArray(competition.kategori) ? competition.kategori : [competition.kategori || 'Lainnya'];
    if (cats.length === 0) cats = ['Lainnya'];
    cats.forEach(category => {
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(competition);
    });

  });

  if (Object.keys(grouped).length === 0) {
    container.innerHTML = '<p class="empty-msg">Tidak ada kompetisi yang ditemukan.</p>';
    return;
  }
  let htmlResult = '';
  for (const category in grouped) {
    const items = grouped[category];
    let cardsHtml = '';
    items.forEach(competition => {
      cardsHtml += createCompCardHTML(competition);
    });

    htmlResult += `
      <div class="category-section">
        <h2 class="category-title">` + category + `</h2>
        <div class="comp-list">` + cardsHtml + `</div>
      </div>`;
  }
  container.innerHTML = htmlResult;
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function showDetail(namaKompetisi, vendorUsername) {
  try {
    const allCompetitions = typeof getVendorCompetitions !== 'undefined' ? getVendorCompetitions() : [];
    const competition = allCompetitions.find(c => c.nama === namaKompetisi && c.vendorUsername === vendorUsername);
    if (!competition) throw new Error("Kompetisi tidak ditemukan");
    
    const joinKomp = document.getElementById('join-kompetisi');
    const detailKomp = document.getElementById('detail-kompetisi');
    if (joinKomp) {
      joinKomp.style.display = 'none';
      joinKomp.classList.add('hidden');
    }
    if (detailKomp) {
      detailKomp.style.display = 'block';
      detailKomp.classList.remove('hidden');
    }
    document.getElementById('detail-nama').textContent = competition.nama;
    document.getElementById('detail-deskripsi').textContent = competition.deskripsi || 'Belum ada deskripsi.';
    document.getElementById('detail-lokasi').textContent = competition.lokasi || 'Online';
    document.getElementById('detail-prize').textContent = competition.prize || 'Rp. 1.xxx.xxx';
    const kategoriStr = Array.isArray(competition.kategori) ? competition.kategori.join(', ') : (competition.kategori || '-');
    document.getElementById('detail-kategori').textContent = kategoriStr;
    const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
    let registeredCount = 0;
    for (let registration of allRegistrations) {
      if (registration.compName === competition.nama && registration.compVendor === competition.vendorUsername) {
        registeredCount++;
      }
    }
    const detailPendaftarValueEl = document.getElementById('detail-pendaftar-value');
    if (detailPendaftarValueEl) {
      detailPendaftarValueEl.textContent = registeredCount + ' Tim';
    }
    const bannerEl = document.getElementById('detail-banner');
    if (competition.posterBase64) {
      bannerEl.innerHTML = '<img src="' + competition.posterBase64 + '" class="card-img-fit card-img-fit--block" alt="Poster" />';
    } else {
      bannerEl.innerHTML = '';
    }
    currentViewedComp = competition;
    const selectEl = document.getElementById('detail-team-select');
    if (selectEl) {
      selectEl.innerHTML = '<option value="">-- Pilih Tim Kamu --</option>';
      const myLedTeams = getAllTeams().filter(team => team.ketua === currentUser.username);
      myLedTeams.forEach(team => {
        const optionElement = document.createElement('option');
        optionElement.value = team.id;
        optionElement.textContent = team.nama;
        selectEl.appendChild(optionElement);
      });

    }
    let displayDeadline = competition.deadline || 'Waktu Kompetisi';
    let isExpired = false;
    if (competition.deadline) {
      const deadlineDate = new Date(competition.deadline);
      if (!isNaN(deadlineDate.getTime())) {
        displayDeadline = deadlineDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
        const deadlineCompare = new Date(deadlineDate);
        deadlineCompare.setHours(23, 59, 59, 999);
        if (deadlineCompare.getTime() < new Date().getTime()) {
          isExpired = true;
        }
      }
    }

    document.getElementById('detail-waktu').textContent = displayDeadline;

    const daftarBtn = document.querySelector('.btn-daftar-kompetisi');
    const teamLabel = document.querySelector('label[for="detail-team-select"]');
    
    if (isExpired) {
      if (daftarBtn) {
        daftarBtn.textContent = 'Kompetisi Telah Berakhir';
        daftarBtn.disabled = true;
        daftarBtn.style.backgroundColor = '#94a3b8';
        daftarBtn.style.cursor = 'not-allowed';
        daftarBtn.style.border = '2px solid #94a3b8';
        daftarBtn.style.color = '#fff';
      }
      if (selectEl) selectEl.style.display = 'none';
      if (teamLabel) teamLabel.style.display = 'none';
    } else {
      if (daftarBtn) {
        daftarBtn.textContent = 'Daftar Sekarang';
        daftarBtn.disabled = false;
        daftarBtn.style.backgroundColor = '';
        daftarBtn.style.cursor = '';
        daftarBtn.style.border = '';
        daftarBtn.style.color = '';
      }
      if (selectEl) selectEl.style.display = '';
      if (teamLabel) teamLabel.style.display = '';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    alert("Gagal memuat detail kompetisi.");
  }
}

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
  let sudahDaftar = false;
  for (let registration of regs) {
    if (registration.teamId === teamId && registration.compName === currentViewedComp.nama) {
      sudahDaftar = true;
      break;
    }
  }
  if (sudahDaftar) {
    alert('Tim "' + team.nama + '" sudah terdaftar di kompetisi ini!');
    return;
  }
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
  alert('Berhasil! Tim "' + team.nama + '" telah terdaftar pada kompetisi ' + currentViewedComp.nama + '.');
  showDetail(currentViewedComp.nama, currentViewedComp.vendorUsername);
  kembaliKeJoinKompetisi();
}

function kembaliKeJoinKompetisi() {
  const joinKomp = document.getElementById('join-kompetisi');
  const detailKomp = document.getElementById('detail-kompetisi');
  if (detailKomp) {
    detailKomp.style.display = 'none';
    detailKomp.classList.add('hidden');
  }
  if (joinKomp) {
    joinKomp.style.display = 'block';
    joinKomp.classList.remove('hidden');
  }
}

function toggleFilterDropdown(event) {
  if (event) event.stopPropagation();
  const list = document.getElementById('custom-filter-list');
  if (list) {
    list.style.display = list.style.display === 'flex' ? 'none' : 'flex';
  }
}

function selectFilter(val, text) {
  const textEl = document.getElementById('custom-filter-text');
  if (textEl) {
    textEl.textContent = text;
  }
  activeFilter = val;
  filterKompetisi();
  
  const list = document.getElementById('custom-filter-list');
  if (list) list.style.display = 'none';
}

function filterKompetisi() {
  const query = document.getElementById('search-input').value.toLowerCase();
  let filtered = typeof getVendorCompetitions !== 'undefined' ? getVendorCompetitions() : [];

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

// ===== Reporting Features =====

function openReportModal() {
  if (!currentViewedComp) {
    alert('Kompetisi tidak ditemukan.');
    return;
  }
  document.getElementById('modal-report-comp').style.display = 'flex';
}

function closeReportModal() {
  const modal = document.getElementById('modal-report-comp');
  if (modal) modal.style.display = 'none';
  const inputReason = document.getElementById('input-report-reason');
  const inputDesc = document.getElementById('input-report-desc');
  if (inputReason) inputReason.value = '';
  if (inputDesc) inputDesc.value = '';
}

function submitReport(event) {
  event.preventDefault();
  if (!currentViewedComp) return;
  
  const reason = document.getElementById('input-report-reason').value;
  const desc = document.getElementById('input-report-desc').value.trim();
  
  if (!reason || !desc) {
    alert('Harap isi alasan dan deskripsi laporan!');
    return;
  }
  
  const reports = JSON.parse(localStorage.getItem('teamup_reports') || '[]');
  reports.push({
    id: 'rep_' + Date.now(),
    reporter: currentUser ? currentUser.username : 'Unknown',
    compName: currentViewedComp.nama,
    compVendor: currentViewedComp.vendorUsername,
    reason: reason,
    description: desc,
    timestamp: new Date().toISOString()
  });
  
  localStorage.setItem('teamup_reports', JSON.stringify(reports));
  
  alert('Laporan berhasil dikirim. Terima kasih atas bantuan Anda menjaga keamanan platform.');
  closeReportModal();
}







const VENDOR_COMP_KEY = 'teamup_vendor_competitions';

function getVendorCompetitions() {
  return JSON.parse(localStorage.getItem(VENDOR_COMP_KEY) || '[]');
}

function getAllCompetitions() {
  return getVendorCompetitions().map(competition => ({
    nama: competition.nama,
    vendorUsername: competition.vendorUsername,
    deskripsi: competition.deskripsi || 'Belum ada deskripsi.',
    waktu: competition.deadline || 'Segera',
    tipe: competition.lokasi || 'Online',
    prize: competition.prize || '-',
    medsos: competition.medsos || '',
    kategori: Array.isArray(competition.kategori) ? competition.kategori.join(', ') : (competition.kategori || 'Umum'),
    posterBase64: competition.posterBase64 || null,
  }));
}

const compList = document.getElementById('competition-list');

function renderCards(list) {
  if (list.length === 0) {
    compList.innerHTML = `<div class="search-empty">
          <span class="search-empty-icon"><i data-lucide="clipboard-list" class="search-empty-icon-lucide"></i></span>
          <p>Belum ada kompetisi yang tersedia saat ini.</p>
        </div>`;
    return;
  }
  const allRegistrations = JSON.parse(localStorage.getItem('teamup_registrations') || '[]');
  
  compList.innerHTML = list.map(competition => {
    const posterHtml = competition.posterBase64
      ? `<img src="${competition.posterBase64}" alt="Poster" class="card-img-fit">`
      : ``;
      
    let shortDesc = competition.deskripsi;
    if (shortDesc.length > 150) {
      shortDesc = shortDesc.substring(0, 150) + '...';
    }
    
    let registeredCount = 0;
    for (let registration of allRegistrations) {
      if (registration.compName === competition.nama && registration.compVendor === competition.vendorUsername) {
        registeredCount++;
      }
    }
      
    return `
    <div class="comp-card" style="margin-bottom: 1.5rem;">
      <div class="comp-card-image">${posterHtml}</div>
      <div class="comp-card-body">
        <h3>${competition.nama}</h3>
        <p>${shortDesc}</p>
        <div class="comp-card-meta">
          <div class="meta-row meta-row--flex"><i data-lucide="calendar" class="lucide-icon-sm"></i> <strong>${competition.waktu}</strong></div>
          <div class="meta-row meta-row--flex"><i data-lucide="map-pin" class="lucide-icon-sm"></i> ${competition.tipe}</div>
          <div class="meta-row meta-row--flex"><i data-lucide="trophy" class="lucide-icon-sm"></i> Prize Pools : ${competition.prize}</div>
          <div class="meta-row meta-row--flex"><i data-lucide="tag" class="lucide-icon-sm"></i> ${competition.kategori}</div>
          <div class="meta-row meta-row--flex"><i data-lucide="users" class="lucide-icon-sm"></i> Pendaftar : ${registeredCount} Tim</div>
        </div>
        <div class="comp-card-footer" style="display: flex; gap: 0.5rem;">
          <a href="pages/login.html" class="btn-lihat-detail" style="flex: 1; text-align: center;">Lihat Detail</a>
          ` + (competition.medsos ? `<a href="${competition.medsos}" target="_blank" class="btn-lihat-detail" style="flex: 1; background-color: var(--white); color: var(--neutralBl); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none;"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>` : `<a href="#" onclick="alert('Vendor belum menambahkan link media sosial untuk kompetisi ini.'); return false;" class="btn-lihat-detail" style="flex: 1; background-color: #f1f5f9; color: var(--neutralLight); display: flex; justify-content: center; align-items: center; gap: 0.5rem; text-decoration: none; cursor: not-allowed;"><i data-lucide="external-link" class="lucide-icon-sm"></i> Postingan</a>`) + `
        </div>
      </div>
    </div>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  renderCards(getAllCompetitions());
  lucide.createIcons();
});



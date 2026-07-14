const STORAGE_KEY = 'teamup_users';
const SESSION_KEY = 'teamup_session';

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

function setSession(user) {
  const { password, ...safeUser } = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
}

function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function showError(id, message) {
  const errorElement = document.getElementById(id);
  if (!errorElement) return;
  errorElement.textContent = message;
  errorElement.style.display = 'block';
  setTimeout(() => { errorElement.style.display = 'none'; }, 4000);
}

function isInPages() {
  return window.location.pathname.includes('/pages/');
}

function getDashboardPath(role) {
  const base = isInPages() ? '' : 'pages/';
  if (role === 'admin') return base + 'dashboard-admin.html';
  if (role === 'host') return base + 'dashboard-host.html';
  return base + 'dashboard-peserta.html';
}

function getLoginPath() {
  return isInPages() ? 'login.html' : 'pages/login.html';
}

function redirectByRole(role) {
  window.location.href = getDashboardPath(role);
}

function handleRegister(role) {
  const nama = (document.getElementById('reg-nama')?.value || '').trim();
  const username = (document.getElementById('reg-username')?.value || '').trim();
  const password = (document.getElementById('reg-password')?.value || '').trim();
  if (!username || !password) {
    showError('auth-error', 'Username dan Password wajib diisi!');
    return;
  }
  const users = getUsers();
  if (username.toLowerCase() === 'admin' || users.find(existingUser => existingUser.username.toLowerCase() === username.toLowerCase())) {
    showError('auth-error', 'Username sudah digunakan atau tidak valid, coba yang lain.');
    return;
  }
  const newUser = { nama: nama || username, username, password, role };
  users.push(newUser);
  saveUsers(users);
  window.location.href = 'login.html?registered=1';
}

function handleLogin() {
  const username = (document.getElementById('login-username')?.value || '').trim();
  const password = (document.getElementById('login-password')?.value || '').trim();
  if (!username || !password) {
    showError('auth-error', 'Username dan Password wajib diisi!');
    return;
  }
  // Admin built-in account
  if (username === 'admin' && password === 'admin123') {
    const adminUser = { nama: 'Admin Platform', username: 'admin', role: 'admin' };
    setSession(adminUser);
    redirectByRole('admin');
    return;
  }

  const users = getUsers();
  const user = users.find(matchedUser => matchedUser.username === username && matchedUser.password === password);
  if (!user) {
    showError('auth-error', 'Username atau Password salah.');
    return;
  }

  if (user.status === 'suspended') {
    showError('auth-error', 'Akun Anda telah dinonaktifkan oleh Admin.');
    return;
  }

  // Migrate old vendor role to host
  if (user.role === 'vendor') {
    user.role = 'host';
    const allUsers = getUsers();
    const idx = allUsers.findIndex(u => u.username === user.username);
    if (idx > -1) {
      allUsers[idx].role = 'host';
      saveUsers(allUsers);
    }
  }

  setSession(user);
  redirectByRole(user.role);
}


function logout() {
  clearSession();
  window.location.href = isInPages() ? '../index.html' : 'index.html';
}

function requireAuth(expectedRole) {
  const user = getSession();
  if (!user) {
    window.location.href = getLoginPath();
    return null;
  }
  if (expectedRole && user.role !== expectedRole) {
    // Allow vendor users on host pages (migration)
    if (expectedRole === 'host' && user.role === 'vendor') {
      return user;
    }
    redirectByRole(user.role);
    return null;
  }
  return user;
}



// Data Migration for UI/UX Design category
(function() {
  const migrateData = (key) => {
    const data = localStorage.getItem(key);
    if (data && data.includes('UIUX Designer')) {
      localStorage.setItem(key, data.replace(/UIUX Designer/g, 'UI/UX Design'));
    }
  };
  migrateData('teamup_vendor_competitions');
  migrateData('teamup_registrations');
  migrateData('teamup_categories');
  migrateData('teamup_teams');
})();

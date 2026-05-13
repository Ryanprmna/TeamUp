/* ============================================================
   AUTH.JS — Logika Register & Login (localStorage)
   ============================================================ */

const STORAGE_KEY = 'teamup_users';
const SESSION_KEY = 'teamup_session';

/* ---------- Helpers ---------- */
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
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

/**
 * Deteksi apakah kita sedang di folder pages/ atau di root.
 * Digunakan untuk membuat path redirect yang benar.
 */
function isInPages() {
  return window.location.pathname.includes('/pages/');
}

function getDashboardPath(role) {
  const base = isInPages() ? '' : 'pages/';
  return role === 'vendor'
    ? base + 'dashboard-vendor.html'
    : base + 'dashboard-peserta.html';
}

function getLoginPath() {
  return isInPages() ? 'login.html' : 'pages/login.html';
}

function redirectByRole(role) {
  window.location.href = getDashboardPath(role);
}

/* ---------- Register ---------- */
function handleRegister(role) {
  const nama     = (document.getElementById('reg-nama')?.value || '').trim();
  const username = (document.getElementById('reg-username')?.value || '').trim();
  const password = (document.getElementById('reg-password')?.value || '').trim();

  if (!username || !password) {
    showError('auth-error', 'Username dan Password wajib diisi!');
    return;
  }

  const users = getUsers();

  if (users.find(u => u.username === username)) {
    showError('auth-error', 'Username sudah digunakan, coba yang lain.');
    return;
  }

  const newUser = { nama: nama || username, username, password, role };
  users.push(newUser);
  saveUsers(users);

  if (role === 'peserta') {
    // Arahkan ke login, tampilkan banner sukses
    window.location.href = 'login.html?registered=1';
  } else {
    // Vendor langsung masuk dashboard
    setSession(newUser);
    window.location.href = 'dashboard-vendor.html';
  }
}

/* ---------- Login ---------- */
function handleLogin() {
  const username = (document.getElementById('login-username')?.value || '').trim();
  const password = (document.getElementById('login-password')?.value || '').trim();

  if (!username || !password) {
    showError('auth-error', 'Username dan Password wajib diisi!');
    return;
  }

  const users = getUsers();
  const user  = users.find(u => u.username === username && u.password === password);

  if (!user) {
    showError('auth-error', 'Username atau Password salah.');
    return;
  }

  setSession(user);
  redirectByRole(user.role);
}

/* ---------- Logout ---------- */
function logout() {
  clearSession();
  window.location.href = isInPages() ? '../index.html' : 'index.html';
}

/* ---------- Guard: wajib login ---------- */
function requireAuth(expectedRole) {
  const user = getSession();

  if (!user) {
    window.location.href = getLoginPath();
    return null;
  }

  if (expectedRole && user.role !== expectedRole) {
    // User login dengan role berbeda, redirect ke dashboard yang sesuai
    redirectByRole(user.role);
    return null;
  }

  return user;
}

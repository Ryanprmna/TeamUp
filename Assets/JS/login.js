const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('registered') === '1') {
  const successNotif = document.getElementById('auth-success');
  if (successNotif) {
    successNotif.style.display = 'block';
    setTimeout(() => {
      successNotif.style.display = 'none';
      const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }, 2000);
  }
}

if (urlParams.get('role') === 'host') {
  const loginTitle = document.getElementById('login-title');
  if (loginTitle) {
    loginTitle.textContent = 'Masuk sebagai Pembuat Kompetisi';
  }
}

if (urlParams.get('role') === 'admin') {
  const loginTitle = document.getElementById('login-title');
  if (loginTitle) {
    loginTitle.textContent = 'Masuk sebagai Admin';
  }
  const registerLink = document.getElementById('auth-register-link');
  if (registerLink) {
    registerLink.style.display = 'none';
  }
}

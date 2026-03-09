/**
 * auth.js — Frontend-only authentication simulation
 * Users stored in localStorage as ssc_users array
 * Current session stored as ssc_current_user
 */

document.addEventListener('DOMContentLoaded', () => {
  const { saveData, loadData, showToast } = window.SSC;

  // ── DOM References ─────────────────────────────────────────────────────
  const loginTab    = document.getElementById('login-tab');
  const signupTab   = document.getElementById('signup-tab');
  const loginForm   = document.getElementById('login-form');
  const signupForm  = document.getElementById('signup-form');

  const loginEmail  = document.getElementById('login-email');
  const loginPass   = document.getElementById('login-password');
  const loginBtn    = document.getElementById('login-btn');

  const signupName  = document.getElementById('signup-name');
  const signupEmail = document.getElementById('signup-email');
  const signupPass  = document.getElementById('signup-password');
  const signupBtn   = document.getElementById('signup-btn');

  // ── Tab Toggle ─────────────────────────────────────────────────────────
  function switchTab(tab) {
    if (tab === 'login') {
      loginTab.classList.add('active');
      signupTab.classList.remove('active');
      loginForm.style.display = 'flex';
      signupForm.style.display = 'none';
    } else {
      signupTab.classList.add('active');
      loginTab.classList.remove('active');
      signupForm.style.display = 'flex';
      loginForm.style.display = 'none';
    }
  }

  loginTab.addEventListener('click',  () => switchTab('login'));
  signupTab.addEventListener('click', () => switchTab('signup'));

  // ── Helpers ────────────────────────────────────────────────────────────
  function getUsers() { return loadData('ssc_users', []); }
  function saveUsers(users) { saveData('ssc_users', users); }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setLoading(btn, loading) {
    btn.disabled = loading;
    btn.textContent = loading ? 'Please wait...' : btn.dataset.label;
  }

  // ── Login ──────────────────────────────────────────────────────────────
  loginBtn.dataset.label = loginBtn.textContent;
  loginBtn.addEventListener('click', () => {
    const email = loginEmail.value.trim();
    const pass  = loginPass.value.trim();

    // Basic validation
    if (!email || !pass) {
      showToast('Please fill in all fields.', 'error');
      return;
    }
    if (!validateEmail(email)) {
      showToast('Enter a valid email address.', 'error');
      return;
    }

    setLoading(loginBtn, true);

    // Simulate async check
    setTimeout(() => {
      const users = getUsers();
      const user  = users.find(u => u.email === email && u.password === pass);

      if (!user) {
        showToast('Invalid email or password.', 'error');
        setLoading(loginBtn, false);
        return;
      }

      // Save current session
      saveData('ssc_current_user', { name: user.name, email: user.email });
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');

      setTimeout(() => { location.href = 'timer.html'; }, 800);
    }, 600);
  });

  // ── Signup ─────────────────────────────────────────────────────────────
  signupBtn.dataset.label = signupBtn.textContent;
  signupBtn.addEventListener('click', () => {
    const name  = signupName.value.trim();
    const email = signupEmail.value.trim();
    const pass  = signupPass.value.trim();

    if (!name || !email || !pass) {
      showToast('Please fill in all fields.', 'error');
      return;
    }
    if (!validateEmail(email)) {
      showToast('Enter a valid email address.', 'error');
      return;
    }
    if (pass.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    setLoading(signupBtn, true);

    setTimeout(() => {
      const users = getUsers();

      if (users.find(u => u.email === email)) {
        showToast('This email is already registered.', 'error');
        setLoading(signupBtn, false);
        return;
      }

      // Add new user
      users.push({ name, email, password: pass, createdAt: new Date().toISOString() });
      saveUsers(users);

      // Auto login
      saveData('ssc_current_user', { name, email });
      showToast(`Account created! Welcome, ${name.split(' ')[0]}!`, 'success');

      setTimeout(() => { location.href = 'timer.html'; }, 800);
    }, 600);
  });

  // ── Allow Enter key ────────────────────────────────────────────────────
  [loginEmail, loginPass].forEach(el =>
    el.addEventListener('keydown', e => { if (e.key === 'Enter') loginBtn.click(); })
  );
  [signupName, signupEmail, signupPass].forEach(el =>
    el.addEventListener('keydown', e => { if (e.key === 'Enter') signupBtn.click(); })
  );
});

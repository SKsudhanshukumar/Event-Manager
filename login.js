// Simple client-side login demo using localStorage
// - Persists theme key used in main app
// - Validates minimal fields and sets an auth flag

(function(){
  const THEME_KEY = 'smart_theme';
  const AUTH_KEY = 'smart_auth';

  const $ = (sel, p=document) => p.querySelector(sel);

  // Theme load
  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }
  function toggleTheme() {
    const curr = document.documentElement.getAttribute('data-theme');
    const next = curr === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  }

  // Minimal form validation
  function setError(name, msg){ const el = document.querySelector(`[data-error-for="${name}"]`); if (el) el.textContent = msg || ''; }
  function validate(){
    let ok = true;
    const email = $('#email').value.trim();
    const pass = $('#password').value;
    setError('email'); setError('password');
    if (!email){ setError('email', 'Email is required'); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ setError('email', 'Enter a valid email'); ok = false; }
    if (!pass){ setError('password', 'Password is required'); ok = false; }
    else if (pass.length < 4){ setError('password', 'Minimum 4 characters'); ok = false; }
    return ok;
  }

  // Handle submit
  function onSubmit(e){
    e.preventDefault();
    if (!validate()) return;

    const email = $('#email').value.trim();
    const remember = $('#remember').checked;

    // Demo: accept any credentials that pass validation
    const authData = { email, ts: Date.now() };
    localStorage.setItem(AUTH_KEY, JSON.stringify(authData));
    if (remember) localStorage.setItem(AUTH_KEY + '_remember', '1');
    else localStorage.removeItem(AUTH_KEY + '_remember');

    // Navigate to main dashboard
    window.location.href = 'index.html';
  }

  // Init
  loadTheme();
  $('#themeToggle')?.addEventListener('click', toggleTheme);
  $('#loginForm')?.addEventListener('submit', onSubmit);
})();
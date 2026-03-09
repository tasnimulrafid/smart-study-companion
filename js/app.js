/**
 * app.js — Shared utilities, navigation, toast notifications
 * Smart Study Companion
 */

// ── Storage Helpers ──────────────────────────────────────────────────────────

/**
 * Save data to localStorage under a given key.
 * @param {string} key
 * @param {*} data
 */
function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('saveData error:', e);
  }
}

/**
 * Load data from localStorage.
 * @param {string} key
 * @param {*} defaultValue - value to return if key not found
 */
function loadData(key, defaultValue = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.error('loadData error:', e);
    return defaultValue;
  }
}

/**
 * Delete a key from localStorage.
 * @param {string} key
 */
function deleteData(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.error('deleteData error:', e);
  }
}

// ── Toast Notifications ──────────────────────────────────────────────────────

(function initToasts() {
  const container = document.createElement('div');
  container.className = 'toast-container';
  document.body.appendChild(container);
  window._toastContainer = container;
})();

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 * @param {number} duration  ms
 */
function showToast(message, type = 'info', duration = 3000) {
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span>${message}`;
  window._toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

// ── Navigation Active State ──────────────────────────────────────────────────

function setActiveNav() {
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    a.classList.toggle('active', href === path || (path === '' && href === 'index.html'));
  });
}

// ── Mobile Menu Toggle ───────────────────────────────────────────────────────

function initMobileMenu() {
  const toggle = document.querySelector('.nav-toggle');
  const links  = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
  });

  // Close on link click
  links.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => links.classList.remove('open'))
  );
}

// ── User Session (display name in nav) ──────────────────────────────────────

function initNavUser() {
  const user = loadData('ssc_current_user');
  const userEl = document.querySelector('.nav-user-name');
  const avatarEl = document.querySelector('.nav-avatar');
  if (!user) return;

  if (userEl) userEl.textContent = user.name.split(' ')[0];
  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
}

function logout() {
  deleteData('ssc_current_user');
  location.href = 'login.html';
}

// ── Date/Time Helpers ────────────────────────────────────────────────────────

function getToday() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = n => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function getLast30Days() {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function dayLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

function monthLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Auth Guard ───────────────────────────────────────────────────────────────

function requireLogin() {
  const user = loadData('ssc_current_user');
  if (!user) {
    location.href = 'login.html';
    return false;
  }
  return true;
}

// ── Init on Load ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  initMobileMenu();
  initNavUser();
});

// Expose globally
window.SSC = {
  saveData, loadData, deleteData,
  showToast, formatDuration, formatTime,
  getToday, getLast7Days, getLast30Days,
  dayLabel, monthLabel, requireLogin, logout
};

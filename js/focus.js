/**
 * focus.js — Focus Tracker Page
 * Handles session recording, stats calculation, and Chart.js rendering
 */

document.addEventListener('DOMContentLoaded', () => {
  const { saveData, loadData, showToast, getToday, formatDuration } = window.SSC;

  const STORAGE_KEY = 'ssc_focus_sessions';

  // ── DOM Refs ────────────────────────────────────────────────────────────
  const subjectInput  = document.getElementById('subject-input');
  const topicInput    = document.getElementById('topic-input');
  const minutesInput  = document.getElementById('minutes-input');
  const addBtn        = document.getElementById('add-session-btn');
  const sessionList   = document.getElementById('session-list');

  // Stats elements
  const totalHoursEl = document.getElementById('stat-total-hours');
  const totalSessEl  = document.getElementById('stat-total-sessions');
  const avgDurEl     = document.getElementById('stat-avg-duration');
  const topSubjEl    = document.getElementById('stat-top-subject');

  // Chart canvases
  let barChart = null;
  let pieChart = null;

  // ── Data Helpers ────────────────────────────────────────────────────────
  function getSessions() { return loadData(STORAGE_KEY, []); }

  function saveSessions(sessions) { saveData(STORAGE_KEY, sessions); }

  // ── Add Session ─────────────────────────────────────────────────────────
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const subject = subjectInput.value.trim();
      const topic   = topicInput.value.trim();
      const minutes = parseInt(minutesInput.value);

      if (!subject) { showToast('Please enter a subject name.', 'error'); return; }
      if (!topic)   { showToast('Please enter a topic.', 'error'); return; }
      if (!minutes || minutes < 1) { showToast('Enter a valid duration (min 1 minute).', 'error'); return; }

      const sessions = getSessions();
      sessions.unshift({
        id:        Date.now(),
        subject,
        topic,
        minutes,
        date:      getToday(),
        createdAt: new Date().toISOString()
      });
      saveSessions(sessions);

      // Clear form
      subjectInput.value = '';
      topicInput.value   = '';
      minutesInput.value = '';

      showToast(`Session added: ${formatDuration(minutes)} on ${subject}`, 'success');
      render();
    });
  }

  // Allow Enter key on inputs
  [subjectInput, topicInput, minutesInput].forEach(el => {
    if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn?.click(); });
  });

  // ── Delete Session ───────────────────────────────────────────────────────
  function deleteSession(id) {
    const sessions = getSessions().filter(s => s.id !== id);
    saveSessions(sessions);
    showToast('Session removed.', 'info');
    render();
  }

  // ── Render Session List ──────────────────────────────────────────────────
  function renderList(sessions) {
    if (!sessionList) return;

    if (sessions.length === 0) {
      sessionList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📚</div>
          <h3>No sessions yet</h3>
          <p>Add your first focus session using the form above.</p>
        </div>`;
      return;
    }

    sessionList.innerHTML = sessions.slice(0, 30).map(s => `
      <div class="session-item" data-id="${s.id}">
        <div class="session-info">
          <h4>${escHtml(s.subject)}</h4>
          <p>${escHtml(s.topic)} · ${s.date}</p>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <span class="session-time">${formatDuration(s.minutes)}</span>
          <button class="btn btn-sm btn-danger" onclick="focusDeleteSession(${s.id})">✕</button>
        </div>
      </div>`).join('');
  }

  // ── Render Stats ─────────────────────────────────────────────────────────
  function renderStats(sessions) {
    const totalMins = sessions.reduce((sum, s) => sum + s.minutes, 0);
    const totalH    = (totalMins / 60).toFixed(1);
    const avgMin    = sessions.length ? Math.round(totalMins / sessions.length) : 0;

    // Subject totals
    const bySubject = {};
    sessions.forEach(s => {
      bySubject[s.subject] = (bySubject[s.subject] || 0) + s.minutes;
    });
    const topSubject = Object.entries(bySubject).sort((a, b) => b[1] - a[1])[0];

    if (totalHoursEl) totalHoursEl.textContent = totalH;
    if (totalSessEl)  totalSessEl.textContent  = sessions.length;
    if (avgDurEl)     avgDurEl.textContent      = formatDuration(avgMin);
    if (topSubjEl)    topSubjEl.textContent     = topSubject ? topSubject[0] : '—';

    return bySubject;
  }

  // ── Render Charts ────────────────────────────────────────────────────────
  function renderCharts(bySubject) {
    const labels  = Object.keys(bySubject);
    const values  = Object.values(bySubject).map(m => +(m / 60).toFixed(2));

    const COLORS = [
      '#5B7BF0', '#FF7B5B', '#34C98D', '#F5C842',
      '#A78BFA', '#EC4899', '#14B8A6', '#F97316'
    ];

    // Bar chart
    const barCtx = document.getElementById('bar-chart');
    if (barCtx) {
      if (barChart) barChart.destroy();
      barChart = new Chart(barCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Hours',
            data: values,
            backgroundColor: labels.map((_, i) => COLORS[i % COLORS.length] + 'CC'),
            borderColor:     labels.map((_, i) => COLORS[i % COLORS.length]),
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => ` ${ctx.raw} hrs`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: '#E4E9F7' },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 12 }, color: '#6B7A99' }
            },
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 12 }, color: '#6B7A99' }
            }
          }
        }
      });
    }

    // Pie chart
    const pieCtx = document.getElementById('pie-chart');
    if (pieCtx) {
      if (pieChart) pieChart.destroy();
      if (labels.length === 0) {
        pieCtx.parentElement.innerHTML = '<p class="text-center text-muted" style="padding:40px">No data yet</p>';
        return;
      }
      pieChart = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: labels.map((_, i) => COLORS[i % COLORS.length] + 'CC'),
            borderColor:     labels.map((_, i) => COLORS[i % COLORS.length]),
            borderWidth: 2,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { font: { family: 'Plus Jakarta Sans', size: 12 }, color: '#6B7A99', padding: 16 }
            },
            tooltip: {
              callbacks: {
                label: ctx => ` ${ctx.label}: ${ctx.raw} hrs`
              }
            }
          }
        }
      });
    }
  }

  // ── Main Render ──────────────────────────────────────────────────────────
  function render() {
    const sessions  = getSessions();
    const bySubject = renderStats(sessions);
    renderList(sessions);
    renderCharts(bySubject);
  }

  // ── HTML escape ──────────────────────────────────────────────────────────
  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Expose delete handler globally
  window.focusDeleteSession = deleteSession;

  // Init
  render();
});

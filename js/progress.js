/**
 * progress.js — Progress Page
 * Shows weekly / monthly charts combining focus sessions and completed tasks
 */

document.addEventListener('DOMContentLoaded', () => {
  const { loadData, getLast7Days, getLast30Days, dayLabel, monthLabel, formatDuration } = window.SSC;

  let lineChart = null;
  let barChart  = null;
  let viewMode  = 'weekly'; // 'weekly' | 'monthly'

  // ── DOM Refs ────────────────────────────────────────────────────────────
  const weeklyBtn = document.getElementById('toggle-weekly');
  const monthlyBtn = document.getElementById('toggle-monthly');

  const totalHoursEl  = document.getElementById('prog-total-hours');
  const totalDaysEl   = document.getElementById('prog-active-days');
  const avgDailyEl    = document.getElementById('prog-avg-daily');
  const streakEl      = document.getElementById('prog-streak');

  // ── Data Sources ─────────────────────────────────────────────────────────
  function getFocusSessions() { return loadData('ssc_focus_sessions', []); }
  function getTasks()         { return loadData('ssc_tasks', []); }

  /**
   * Aggregate study minutes per date from both sources.
   * Focus sessions contribute their minutes.
   * Completed tasks contribute their actualTime.
   */
  function buildDailyMinutes(dates) {
    const map = {};
    dates.forEach(d => map[d] = 0);

    // From focus sessions
    getFocusSessions().forEach(s => {
      if (map.hasOwnProperty(s.date)) map[s.date] += s.minutes;
    });

    // From completed tasks
    getTasks()
      .filter(t => t.completed && t.completedDate && t.actualTime > 0)
      .forEach(t => {
        if (map.hasOwnProperty(t.completedDate)) map[t.completedDate] += t.actualTime;
      });

    return map;
  }

  // ── Stats Calculation ─────────────────────────────────────────────────────
  function calcStats(dailyMap) {
    const values     = Object.values(dailyMap);
    const totalMins  = values.reduce((a, b) => a + b, 0);
    const activeDays = values.filter(v => v > 0).length;
    const avgMins    = activeDays ? Math.round(totalMins / activeDays) : 0;

    // Streak: consecutive days (from today backward) with > 0 mins
    const sortedDates = Object.keys(dailyMap).sort().reverse();
    let streak = 0;
    for (const d of sortedDates) {
      if (dailyMap[d] > 0) streak++;
      else break;
    }

    return { totalMins, activeDays, avgMins, streak };
  }

  // ── Render Stats ─────────────────────────────────────────────────────────
  function renderStats(stats) {
    if (totalHoursEl)  totalHoursEl.textContent  = (stats.totalMins / 60).toFixed(1);
    if (totalDaysEl)   totalDaysEl.textContent    = stats.activeDays;
    if (avgDailyEl)    avgDailyEl.textContent     = formatDuration(stats.avgMins);
    if (streakEl)      streakEl.textContent       = `${stats.streak}d`;
  }

  // ── Render Charts ─────────────────────────────────────────────────────────
  function renderCharts(dailyMap) {
    const dates   = Object.keys(dailyMap).sort();
    const labels  = dates.map(d => viewMode === 'weekly' ? dayLabel(d) : monthLabel(d));
    const values  = dates.map(d => +(dailyMap[d] / 60).toFixed(2));

    const CHART_OPTS = {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => ` ${ctx.raw} hrs` }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: '#E4E9F780' },
          ticks: {
            font: { family: 'Plus Jakarta Sans', size: 11 },
            color: '#6B7A99'
          }
        },
        x: {
          grid: { display: false },
          ticks: {
            font: { family: 'Plus Jakarta Sans', size: 11 },
            color: '#6B7A99',
            maxTicksLimit: viewMode === 'weekly' ? 7 : 15
          }
        }
      }
    };

    // Line chart — trend
    const lineCtx = document.getElementById('line-chart');
    if (lineCtx) {
      if (lineChart) lineChart.destroy();
      lineChart = new Chart(lineCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Hours',
            data: values,
            borderColor: '#5B7BF0',
            backgroundColor: 'rgba(91,123,240,0.08)',
            borderWidth: 2.5,
            tension: 0.4,
            fill: true,
            pointRadius: 4,
            pointBackgroundColor: '#5B7BF0',
            pointBorderColor: 'white',
            pointBorderWidth: 2
          }]
        },
        options: CHART_OPTS
      });
    }

    // Bar chart — daily breakdown
    const barCtx = document.getElementById('bar-chart-prog');
    if (barCtx) {
      if (barChart) barChart.destroy();
      barChart = new Chart(barCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Hours',
            data: values,
            backgroundColor: values.map(v => v > 0 ? 'rgba(91,123,240,0.75)' : 'rgba(228,233,247,0.8)'),
            borderColor:     values.map(v => v > 0 ? '#5B7BF0' : '#E4E9F7'),
            borderWidth: 2,
            borderRadius: 6,
            borderSkipped: false
          }]
        },
        options: CHART_OPTS
      });
    }
  }

  // ── Main Render ───────────────────────────────────────────────────────────
  function render() {
    const dates    = viewMode === 'weekly' ? getLast7Days() : getLast30Days();
    const dailyMap = buildDailyMinutes(dates);
    const stats    = calcStats(dailyMap);
    renderStats(stats);
    renderCharts(dailyMap);
  }

  // ── Toggle ────────────────────────────────────────────────────────────────
  if (weeklyBtn) {
    weeklyBtn.addEventListener('click', () => {
      viewMode = 'weekly';
      weeklyBtn.classList.add('active');
      monthlyBtn?.classList.remove('active');
      render();
    });
  }
  if (monthlyBtn) {
    monthlyBtn.addEventListener('click', () => {
      viewMode = 'monthly';
      monthlyBtn.classList.add('active');
      weeklyBtn?.classList.remove('active');
      render();
    });
  }

  // Init
  render();
});

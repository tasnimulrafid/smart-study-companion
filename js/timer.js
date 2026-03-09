/**
 * timer.js — Stopwatch, Pomodoro, and Countdown Timer
 * All timers are independent and use requestAnimationFrame / setInterval
 */

document.addEventListener('DOMContentLoaded', () => {
  const { formatTime, showToast } = window.SSC;

  // ════════════════════════════════════════════════════════
  //  1. STOPWATCH
  // ════════════════════════════════════════════════════════
  const swDisplay = document.getElementById('sw-display');
  const swStart   = document.getElementById('sw-start');
  const swPause   = document.getElementById('sw-pause');
  const swReset   = document.getElementById('sw-reset');

  let swSeconds   = 0;
  let swInterval  = null;
  let swRunning   = false;

  function updateStopwatch() {
    if (swDisplay) swDisplay.textContent = formatTime(swSeconds);
  }

  if (swStart) {
    swStart.addEventListener('click', () => {
      if (swRunning) return;
      swRunning = true;
      swInterval = setInterval(() => {
        swSeconds++;
        updateStopwatch();
      }, 1000);
      swStart.style.display = 'none';
      swPause.style.display = 'inline-flex';
    });
  }

  if (swPause) {
    swPause.addEventListener('click', () => {
      clearInterval(swInterval);
      swRunning = false;
      swPause.style.display = 'none';
      swStart.style.display = 'inline-flex';
    });
  }

  if (swReset) {
    swReset.addEventListener('click', () => {
      clearInterval(swInterval);
      swRunning = false;
      swSeconds = 0;
      updateStopwatch();
      swPause.style.display = 'none';
      swStart.style.display = 'inline-flex';
    });
  }

  // ════════════════════════════════════════════════════════
  //  2. POMODORO
  // ════════════════════════════════════════════════════════
  const pomoDuration  = document.getElementById('pomo-focus-dur');
  const pomoBreakDur  = document.getElementById('pomo-break-dur');
  const pomoDisplay   = document.getElementById('pomo-display');
  const pomoLabel     = document.getElementById('pomo-label');
  const pomoMode      = document.getElementById('pomo-mode');
  const pomoStart     = document.getElementById('pomo-start');
  const pomoPause     = document.getElementById('pomo-pause');
  const pomoReset     = document.getElementById('pomo-reset');
  const pomoDots      = document.getElementById('pomo-dots');
  const pomoRing      = document.getElementById('pomo-ring');

  // Ring circumference for r=80 circle: 2πr ≈ 502.65
  const RING_C        = 2 * Math.PI * 80;
  let pomoSeconds     = 0;
  let pomoTotalSecs   = 0;
  let pomoInterval    = null;
  let pomoRunning     = false;
  let pomoCycle       = 'focus';   // 'focus' | 'break'
  let pomoRound       = 0;         // completed focus rounds

  function getPomoFocusSecs()  { return parseInt(pomoDuration?.value || 25) * 60; }
  function getPomoBreakSecs()  { return parseInt(pomoBreakDur?.value || 5) * 60; }

  function updatePomoRing() {
    if (!pomoRing) return;
    const progress  = pomoSeconds / pomoTotalSecs;
    const dashOffset = RING_C * (1 - progress);
    pomoRing.style.strokeDasharray  = RING_C;
    pomoRing.style.strokeDashoffset = dashOffset;
  }

  function updatePomoDots() {
    if (!pomoDots) return;
    pomoDots.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const dot = document.createElement('div');
      dot.className = 'p-dot';
      if (i < pomoRound) dot.classList.add('done');
      else if (i === pomoRound && pomoCycle === 'focus') dot.classList.add('active');
      pomoDots.appendChild(dot);
    }
  }

  function resetPomo(fullReset = true) {
    clearInterval(pomoInterval);
    pomoRunning = false;
    if (fullReset) { pomoCycle = 'focus'; pomoRound = 0; }
    pomoTotalSecs = pomoCycle === 'focus' ? getPomoFocusSecs() : getPomoBreakSecs();
    pomoSeconds   = pomoTotalSecs;
    if (pomoDisplay) pomoDisplay.textContent = formatTime(pomoSeconds);
    if (pomoMode) {
      pomoMode.textContent = pomoCycle === 'focus' ? '🎯 Focus Time' : '☕ Break Time';
      pomoMode.className   = `pomodoro-mode ${pomoCycle}`;
    }
    if (pomoLabel) pomoLabel.textContent = pomoCycle === 'focus' ? 'Focus' : 'Break';
    updatePomoRing();
    updatePomoDots();
    if (pomoPause) pomoPause.style.display = 'none';
    if (pomoStart) pomoStart.style.display = 'inline-flex';
  }

  function switchPomoCycle() {
    if (pomoCycle === 'focus') {
      pomoRound = Math.min(pomoRound + 1, 4);
      pomoCycle = 'break';
      showToast('Focus session done! Take a break 🎉', 'success');
    } else {
      if (pomoRound >= 4) { pomoRound = 0; }
      pomoCycle = 'focus';
      showToast('Break over! Back to focus 💪', 'info');
    }
    clearInterval(pomoInterval);
    pomoRunning = false;
    resetPomo(false);
    // Auto-start next
    setTimeout(() => pomoStart?.click(), 500);
  }

  if (pomoStart) {
    pomoStart.addEventListener('click', () => {
      if (pomoRunning) return;
      if (pomoSeconds === 0 || pomoSeconds === pomoTotalSecs) {
        pomoTotalSecs = pomoCycle === 'focus' ? getPomoFocusSecs() : getPomoBreakSecs();
        pomoSeconds   = pomoTotalSecs;
      }
      pomoRunning = true;
      pomoInterval = setInterval(() => {
        pomoSeconds--;
        if (pomoDisplay) pomoDisplay.textContent = formatTime(pomoSeconds);
        updatePomoRing();
        if (pomoSeconds <= 0) { switchPomoCycle(); }
      }, 1000);
      pomoStart.style.display = 'none';
      if (pomoPause) pomoPause.style.display = 'inline-flex';
    });
  }

  if (pomoPause) {
    pomoPause.addEventListener('click', () => {
      clearInterval(pomoInterval);
      pomoRunning = false;
      pomoPause.style.display = 'none';
      if (pomoStart) pomoStart.style.display = 'inline-flex';
    });
  }

  if (pomoReset) {
    pomoReset.addEventListener('click', () => resetPomo(true));
  }

  // Listen for setting changes
  [pomoDuration, pomoBreakDur].forEach(el => {
    if (el) el.addEventListener('change', () => { if (!pomoRunning) resetPomo(false); });
  });

  // Init
  resetPomo(true);

  // ════════════════════════════════════════════════════════
  //  3. COUNTDOWN TIMER
  // ════════════════════════════════════════════════════════
  const cdHours   = document.getElementById('cd-hours');
  const cdMins    = document.getElementById('cd-mins');
  const cdSecs    = document.getElementById('cd-secs');
  const cdDisplay = document.getElementById('cd-display');
  const cdLabel   = document.getElementById('cd-label');
  const cdStart   = document.getElementById('cd-start');
  const cdPause   = document.getElementById('cd-pause');
  const cdReset   = document.getElementById('cd-reset');
  const cdRing    = document.getElementById('cd-ring');

  let cdTotal    = 0;
  let cdRemain   = 0;
  let cdInterval = null;
  let cdRunning  = false;

  function getCdTotal() {
    const h = parseInt(cdHours?.value || 0) * 3600;
    const m = parseInt(cdMins?.value  || 0) * 60;
    const s = parseInt(cdSecs?.value  || 0);
    return h + m + s;
  }

  function updateCdRing() {
    if (!cdRing) return;
    const progress  = cdTotal > 0 ? cdRemain / cdTotal : 0;
    const dashOffset = RING_C * (1 - progress);
    cdRing.style.strokeDasharray  = RING_C;
    cdRing.style.strokeDashoffset = dashOffset;
  }

  function playCdSound() {
    try {
      const ctx  = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 1.5);
    } catch (e) { /* ignore audio errors */ }
  }

  if (cdStart) {
    cdStart.addEventListener('click', () => {
      if (cdRunning) return;
      cdTotal  = getCdTotal();
      cdRemain = cdTotal;

      if (cdTotal <= 0) {
        showToast('Please set a valid countdown time.', 'error');
        return;
      }

      cdRunning = true;
      if (cdDisplay) cdDisplay.textContent = formatTime(cdRemain);
      updateCdRing();

      cdInterval = setInterval(() => {
        cdRemain--;
        if (cdDisplay) cdDisplay.textContent = formatTime(cdRemain);
        if (cdLabel) cdLabel.textContent = 'Remaining';
        updateCdRing();

        if (cdRemain <= 0) {
          clearInterval(cdInterval);
          cdRunning = false;
          playCdSound();
          showToast('⏰ Countdown finished!', 'success');
          if (cdDisplay) cdDisplay.textContent = '00:00';
          if (cdLabel) cdLabel.textContent = 'Done!';
          if (cdPause) cdPause.style.display = 'none';
          if (cdStart) cdStart.style.display = 'inline-flex';
        }
      }, 1000);

      cdStart.style.display = 'none';
      if (cdPause) cdPause.style.display = 'inline-flex';
    });
  }

  if (cdPause) {
    cdPause.addEventListener('click', () => {
      clearInterval(cdInterval);
      cdRunning = false;
      cdPause.style.display = 'none';
      if (cdStart) cdStart.style.display = 'inline-flex';
    });
  }

  if (cdReset) {
    cdReset.addEventListener('click', () => {
      clearInterval(cdInterval);
      cdRunning = false;
      cdRemain  = 0;
      if (cdDisplay) cdDisplay.textContent = '00:00';
      if (cdLabel)   cdLabel.textContent   = 'Ready';
      updateCdRing();
      if (cdPause) cdPause.style.display = 'none';
      if (cdStart) cdStart.style.display = 'inline-flex';
      if (cdHours) cdHours.value = '0';
      if (cdMins)  cdMins.value  = '25';
      if (cdSecs)  cdSecs.value  = '0';
    });
  }

  // Init countdown display
  if (cdDisplay) cdDisplay.textContent = '00:00';
  if (cdMins) cdMins.value = '25';
  updateCdRing();
});

/**
 * app.js — Pomodoro app controller.
 * Wires together Timer, Storage, AudioEngine, and DOM.
 */

(() => {
  // ── Config ─────────────────────────────────────────
  const DEFAULT_FOCUS = 25;
  const DEFAULT_BREAK = 5;

  // ── State ──────────────────────────────────────────
  let focusMins  = DEFAULT_FOCUS;
  let breakMins  = DEFAULT_BREAK;
  let mode       = 'focus';   // 'focus' | 'break'
  let appState   = 'idle';    // 'idle' | 'running' | 'paused'
  let sessions   = [];

  // ── DOM refs ───────────────────────────────────────
  const app              = document.getElementById('app');
  const timerDisplay     = document.getElementById('timerDisplay');
  const timerLabel       = document.getElementById('timerLabel');
  const ringProgress     = document.getElementById('ringProgress');
  const btnStart         = document.getElementById('btnStart');
  const btnReset         = document.getElementById('btnReset');
  const btnSkip          = document.getElementById('btnSkip');
  const tabFocus         = document.getElementById('tabFocus');
  const tabBreak         = document.getElementById('tabBreak');
  const historyList      = document.getElementById('historyList');
  const historyEmpty     = document.getElementById('historyEmpty');
  const pomoDots         = document.getElementById('pomoDots');
  const sessionCountLabel= document.getElementById('sessionCountLabel');
  const settingsToggle   = document.getElementById('settingsToggle');
  const settingsPanel    = document.getElementById('settingsPanel');
  const focusDurationIn  = document.getElementById('focusDuration');
  const breakDurationIn  = document.getElementById('breakDuration');
  const applySettings    = document.getElementById('applySettings');
  const btnClear         = document.getElementById('btnClear');
  const completionOverlay= document.getElementById('completionOverlay');
  const completionText   = document.getElementById('completionText');
  const completionIcon   = document.getElementById('completionIcon');

  const RING_CIRC = 2 * Math.PI * 132; // matches CSS var

  // ── Helpers ─────────────────────────────────────────
  function fmtTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  }

  function fmtClock(date) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  }

  function currentMins() { return mode === 'focus' ? focusMins : breakMins; }

  // ── Ring ────────────────────────────────────────────
  function updateRing(remaining, total) {
    const fraction = total > 0 ? remaining / total : 0;
    const offset   = RING_CIRC * (1 - fraction);
    ringProgress.style.strokeDashoffset = offset;
  }

  // ── UI state ────────────────────────────────────────
  function setAppState(s) {
    appState = s;
    app.dataset.state = s;

    if (s === 'running') {
      btnStart.textContent = 'Pause';
      btnStart.setAttribute('aria-label', 'Pause timer');
    } else if (s === 'paused') {
      btnStart.textContent = 'Resume';
      btnStart.setAttribute('aria-label', 'Resume timer');
    } else {
      btnStart.textContent = 'Start';
      btnStart.setAttribute('aria-label', 'Start timer');
    }
  }

  function setMode(m) {
    mode = m;
    app.dataset.mode = m;

    tabFocus.classList.toggle('active', m === 'focus');
    tabFocus.setAttribute('aria-selected', m === 'focus');
    tabBreak.classList.toggle('active', m === 'break');
    tabBreak.setAttribute('aria-selected', m === 'break');

    const total = currentMins() * 60;
    Timer.set(total, onTick, onComplete);
    setAppState('idle');
    updateLabel();
  }

  function updateLabel() {
    const labels = {
      focus: { idle: 'Ready to focus', running: 'Focusing…', paused: 'Paused' },
      break: { idle: 'Break coming up', running: 'Taking a break', paused: 'Paused' },
    };
    timerLabel.textContent = labels[mode][appState];
    // Update document title too
    document.title = appState === 'running'
      ? `${timerDisplay.textContent} — ${mode === 'focus' ? '🍅 Focusing' : '☕ Break'}`
      : 'pomo — deep work timer';
  }

  // ── Timer callbacks ─────────────────────────────────
  function onTick(remaining, total) {
    timerDisplay.textContent = fmtTime(remaining);
    timerDisplay.setAttribute('aria-label', `${fmtTime(remaining)} remaining`);
    updateRing(remaining, total);
    updateLabel();
  }

  function onComplete() {
    const completedMode = mode;
    showCompletion(completedMode);

    if (completedMode === 'focus') {
      AudioEngine.playFocusComplete();
      addSession(focusMins * 60);
    } else {
      AudioEngine.playBreakComplete();
    }

    // Auto-transition
    setTimeout(() => {
      setMode(completedMode === 'focus' ? 'break' : 'focus');
      // Auto-start next phase
      setTimeout(() => {
        Timer.start();
        setAppState('running');
      }, 400);
    }, 2200);
  }

  // ── Completion overlay ──────────────────────────────
  function showCompletion(completedMode) {
    completionIcon.textContent = completedMode === 'focus' ? '✓' : '☕';
    completionText.textContent = completedMode === 'focus'
      ? 'Focus session complete!'
      : 'Break over — back to work!';

    completionOverlay.classList.remove('show');
    void completionOverlay.offsetWidth; // reflow to restart animation
    completionOverlay.classList.add('show');

    setTimeout(() => completionOverlay.classList.remove('show'), 2400);
  }

  // ── Session history ─────────────────────────────────
  function addSession(durationSecs) {
    const entry = {
      duration: durationSecs,
      time: new Date().toISOString(),
    };
    sessions.push(entry);
    Storage.save(sessions);
    renderHistory();
  }

  function renderHistory() {
    // Dots
    pomoDots.innerHTML = '';
    sessions.forEach((_, i) => {
      const dot = document.createElement('div');
      dot.className = 'pomo-dot';
      dot.style.animationDelay = `${i * 0.05}s`;
      dot.setAttribute('aria-hidden', 'true');
      pomoDots.appendChild(dot);
    });

    const count = sessions.length;
    sessionCountLabel.textContent = count === 0
      ? '0 sessions today'
      : `${count} session${count > 1 ? 's' : ''} today`;

    // List
    // Remove all items except the empty placeholder
    [...historyList.children].forEach(c => {
      if (c !== historyEmpty) historyList.removeChild(c);
    });

    if (sessions.length === 0) {
      historyEmpty.style.display = '';
      return;
    }

    historyEmpty.style.display = 'none';

    // Newest first
    [...sessions].reverse().forEach(s => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.setAttribute('role', 'listitem');

      const mins = Math.floor(s.duration / 60);
      const secs = s.duration % 60;
      const dStr = secs > 0
        ? `${mins}:${String(secs).padStart(2,'0')}`
        : `${mins}:00`;

      const timeStr = fmtClock(new Date(s.time));

      li.innerHTML = `
        <span class="history-check" aria-hidden="true">✓</span>
        <div class="history-info">
          <span class="history-duration">${dStr} focus session</span>
          <span class="history-time">${timeStr}</span>
        </div>
        <span class="history-type">focus</span>
      `;
      historyList.appendChild(li);
    });
  }

  // ── Controls ────────────────────────────────────────
  btnStart.addEventListener('click', () => {
    if (appState === 'running') {
      Timer.pause();
      setAppState('paused');
    } else {
      if (appState === 'idle') {
        const total = currentMins() * 60;
        Timer.set(total, onTick, onComplete);
        AudioEngine.playStart();
      }
      Timer.start();
      setAppState('running');
    }
    updateLabel();
  });

  btnReset.addEventListener('click', () => {
    Timer.reset(currentMins() * 60);
    setAppState('idle');
    updateLabel();
  });

  btnSkip.addEventListener('click', () => {
    Timer.stop();
    const next = mode === 'focus' ? 'break' : 'focus';
    setMode(next);
  });

  tabFocus.addEventListener('click', () => {
    if (mode !== 'focus') {
      Timer.stop();
      setMode('focus');
    }
  });

  tabBreak.addEventListener('click', () => {
    if (mode !== 'break') {
      Timer.stop();
      setMode('break');
    }
  });

  // ── Settings ────────────────────────────────────────
  settingsToggle.addEventListener('click', () => {
    const open = settingsPanel.classList.toggle('open');
    settingsToggle.setAttribute('aria-expanded', open);
    settingsPanel.setAttribute('aria-hidden', !open);
  });

  applySettings.addEventListener('click', () => {
    const f = Math.min(120, Math.max(1, parseInt(focusDurationIn.value) || DEFAULT_FOCUS));
    const b = Math.min(60,  Math.max(1, parseInt(breakDurationIn.value)  || DEFAULT_BREAK));
    focusMins = f;
    breakMins = b;
    focusDurationIn.value = f;
    breakDurationIn.value = b;
    Timer.stop();
    setMode(mode);
    settingsPanel.classList.remove('open');
    settingsToggle.setAttribute('aria-expanded', false);
    settingsPanel.setAttribute('aria-hidden', true);
  });

  // Close settings with Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && settingsPanel.classList.contains('open')) {
      settingsPanel.classList.remove('open');
      settingsToggle.setAttribute('aria-expanded', false);
      settingsPanel.setAttribute('aria-hidden', true);
      settingsToggle.focus();
    }
  });

  btnClear.addEventListener('click', () => {
    sessions = [];
    Storage.clear();
    renderHistory();
  });

  // ── Init ─────────────────────────────────────────────
  function init() {
    sessions = Storage.load();
    setMode('focus');
    renderHistory();
  }

  init();
})();

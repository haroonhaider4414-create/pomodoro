/**
 * timer.js — Accurate countdown engine using performance.now() drift correction.
 * Falls back to setInterval but corrects for execution drift each tick.
 */

const Timer = (() => {
  let _totalSeconds   = 0;
  let _remaining      = 0;
  let _intervalId     = null;
  let _lastTick       = 0;
  let _onTick         = null;   // (remaining, total) => void
  let _onComplete     = null;   // () => void
  let _running        = false;

  function set(seconds, onTick, onComplete) {
    stop();
    _totalSeconds = seconds;
    _remaining    = seconds;
    _onTick       = onTick;
    _onComplete   = onComplete;
    _onTick(_remaining, _totalSeconds);
  }

  function start() {
    if (_running) return;
    if (_remaining <= 0) return;
    _running  = true;
    _lastTick = performance.now();
    _intervalId = setInterval(_tick, 250); // check 4× per second for accuracy
  }

  function _tick() {
    const now     = performance.now();
    const elapsed = (now - _lastTick) / 1000; // seconds

    if (elapsed >= 1) {
      const ticks  = Math.floor(elapsed);
      _lastTick   += ticks * 1000;
      _remaining   = Math.max(0, _remaining - ticks);
      _onTick(_remaining, _totalSeconds);

      if (_remaining === 0) {
        stop();
        _onComplete && _onComplete();
      }
    }
  }

  function pause() {
    if (!_running) return;
    _running = false;
    clearInterval(_intervalId);
    _intervalId = null;
  }

  function stop() {
    _running = false;
    clearInterval(_intervalId);
    _intervalId = null;
  }

  function reset(seconds) {
    stop();
    _remaining = seconds !== undefined ? seconds : _totalSeconds;
    _onTick && _onTick(_remaining, _totalSeconds);
  }

  function isRunning() { return _running; }
  function getRemaining() { return _remaining; }
  function getTotal() { return _totalSeconds; }

  return { set, start, pause, stop, reset, isRunning, getRemaining, getTotal };
})();

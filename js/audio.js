/**
 * audio.js — Web Audio API tone synthesizer
 * Generates satisfying completion chimes without external assets.
 */

const AudioEngine = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playTone(freq, startTime, duration, gain = 0.35, type = 'sine') {
    const c = getCtx();
    const osc = c.createOscillator();
    const env = c.createGain();

    osc.connect(env);
    env.connect(c.destination);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  /**
   * Three-note ascending chime — played on focus session complete.
   * Notes: E4 → G#4 → B4 (major triad, bright & satisfying)
   */
  function playFocusComplete() {
    const c = getCtx();
    const t = c.currentTime;
    playTone(329.63, t,        0.6, 0.3);   // E4
    playTone(415.30, t + 0.18, 0.6, 0.28);  // G#4
    playTone(493.88, t + 0.36, 0.9, 0.32);  // B4
    // soft sub layer
    playTone(164.81, t,        1.1, 0.1, 'triangle'); // E3
  }

  /**
   * Two-note descending chime — played on break complete.
   * Notes: G4 → E4 (calm, signaling return)
   */
  function playBreakComplete() {
    const c = getCtx();
    const t = c.currentTime;
    playTone(392.00, t,        0.5, 0.25); // G4
    playTone(329.63, t + 0.22, 0.8, 0.22); // E4
  }

  /**
   * Single soft tick — subtle start cue.
   */
  function playStart() {
    const c = getCtx();
    const t = c.currentTime;
    playTone(660, t, 0.12, 0.1, 'triangle');
  }

  return { playFocusComplete, playBreakComplete, playStart };
})();

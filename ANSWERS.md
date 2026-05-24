# ANSWERS.md

## 1. How to run

No build step. No npm install.

**VS Code + Live Server (fastest)**
1. Open the `pomodoro/` folder in VS Code
2. Install [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) if you haven't
3. Right-click `index.html` → **Open with Live Server**

**Python 3 (any machine)**
```bash
cd pomodoro
python3 -m http.server 8080
# open http://localhost:8080
```

**Node.js**
```bash
npx serve pomodoro
```

Opening `index.html` as a bare `file://` URL also works — Google Fonts will fall back to system fonts but everything else functions normally.

---

## 2. Stack & design choices

**Stack:** Vanilla HTML/CSS/JS. No framework, no bundler, no `node_modules`. The task is a self-contained interactive widget, not a data-heavy app, so framework overhead buys nothing here. Everything ships in four files the browser can parse directly.

**Visual decision 1 — The ring takes up ~65% of the viewport width on mobile.**
The timer display is the thing a user glances at repeatedly throughout a 25-minute session. Making the ring large means the countdown digits (`Fraunces` serif, ~5rem) are readable without squinting from a second monitor or a phone on a desk. A smaller ring would look tidier but would require leaning in to read the time — defeating the purpose of a glanceable timer. I capped the ring at 300 px on wider screens so it doesn't feel oversized on desktop.

**Visual decision 2 — Mode colors swap the entire palette, not just an accent.**
When transitioning focus → break, the background, ring glow, button, and tab all shift from warm amber/gold tones to cool teal. This makes the current phase unmistakeable at a peripheral glance — you don't need to read any text to know you're on a break. A single accent color change would be too subtle for something you need to parse in half a second.

---

## 3. Responsive & accessibility

**360 px phone:** The ring scales down to `min(260px, 75vw)` via CSS clamp, the tab pill shrinks its padding, and the primary button narrows its horizontal padding. The settings panel stacks in a two-column grid that fits without overflow. No horizontal scroll at 360 px.

**1440 px laptop:** The `min(480px, 100%)` container width keeps the layout centred and readable — the timer doesn't balloon. Body is `align-items: center` on tall viewports so the app sits in the middle of the screen rather than hugging the top.

**Accessibility handled:** Full keyboard navigation — every interactive element is reachable by Tab, and the Start/Pause/Resume button updates its `aria-label` dynamically so a screen reader announces the current action correctly. The timer region has `role="timer"` with `aria-live="polite"` and `aria-atomic="true"` so the countdown is announced without flooding the screen reader every second. The Escape key closes the settings panel and returns focus to the gear icon.

**Accessibility skipped:** I did not implement a `prefers-reduced-motion` media query. The ring pulse animation and session-item slide-in would still play for users with vestibular disorders who have that preference set. With another hour I'd wrap all keyframe animations in a `@media (prefers-reduced-motion: no-preference)` block and provide a static fallback.

---

## 4. AI usage

I used Claude (this session) to:

1. **Generate the initial CSS layout scaffold** — it gave me a flexbox column centered with `align-items: center` and a fixed-width card. I changed the container from a card-with-background to a transparent column directly on the page background, because a white/elevated card felt like a generic "widget in a box" pattern. Making the content live directly on the ambient background lets the full-page color shift on focus/break feel more immersive.

2. **Draft the Web Audio chime logic** — it gave me a single sine oscillator with a linear gain ramp. I changed it to a three-note ascending triad (E4→G#4→B4) with a quiet sub-octave layer, because a single beep felt like a microwave timer. The chord resolves upward, which psychologically signals completion rather than interruption. I also added a separate two-note descending figure for break-end, so the two phases sound tonally distinct.

3. **Suggest the drift-corrected timer approach** — it initially wrote a naïve `setInterval(fn, 1000)` that drifts by several seconds over a 25-minute session due to JS event-loop jitter. I changed it to poll at 250 ms intervals and subtract elapsed real time using `performance.now()`, which keeps the countdown accurate to within one second across the full session.

---

## 5. Honest gap

The settings panel doesn't validate inputs with any inline feedback — if you type `0` or a letter in the focus field and hit Apply, it silently clamps to 1 minute. A user with no mental model of the clamping rule would be confused. With another day I'd add a small inline error message below each input (e.g. "Must be 1–120 min") that appears on blur, and disable the Apply button until both fields are valid. I'd also persist the last-used duration settings in `localStorage` so they survive a page reload.

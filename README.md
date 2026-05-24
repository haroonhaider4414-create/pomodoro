# pomo — deep work timer

A Pomodoro timer with daily session history. Vanilla HTML/CSS/JS — no build step, no dependencies.

## How to run

**Option 1 — VS Code Live Server (recommended)**
1. Open the `pomodoro/` folder in VS Code
2. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension
3. Right-click `index.html` → **Open with Live Server**

**Option 2 — Python (any machine with Python 3)**
```bash
cd pomodoro
python3 -m http.server 8080
# then open http://localhost:8080
```

**Option 3 — Node.js**
```bash
npx serve pomodoro
```

> **Why a server?** The Google Fonts `@import` loads over HTTPS. Opening `index.html` directly as a `file://` URL still works — fonts will fall back to a system serif/mono gracefully.

## Stack

Vanilla HTML + CSS + JS. Zero build tooling, zero npm, zero frameworks.

## Features

- Start / Pause / Resume / Reset
- Skip to next phase
- Configurable focus & break durations
- Smooth animated ring countdown
- Audible chimes via Web Audio API (no audio files)
- Session history persisted in `localStorage`, auto-resets at midnight
- Full keyboard navigation & ARIA labels
- Works at 360 px → 1440 px

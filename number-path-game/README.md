# Number Path

**Number Path** is a modular HTML5 Canvas logic-grid puzzle game built with **HTML5**, **CSS3**, **JavaScript**, and **HTML5 Canvas** (zero external runtime dependencies).

Guide the glowing Runner from **START** to the **GOAL** portal while obeying each level's active number rule and outsmarting turn-based hazards.

## Features

- **4 Distinct Rule Modes**
  - **Sequence:** Collect numbered tiles in exact ascending order (`1 → 2 → 3 ...`).
  - **Ascending:** Collect every numbered tile on the board, each strictly larger than the previous.
  - **Target Sum:** Pick up positive and negative modifier tiles (`+N` / `-N`) to reach the exact Target Sum before entering the Goal.
  - **Parity:** Alternate strictly between Odd and Even numbered tiles.
- **4 Turn-Based Hazard & Puzzle Mechanics**
  - **Pulse Spikes:** Cycle between safe and armed states on a visible move countdown.
  - **Crumble Glass:** Safe to step onto once, then collapses into a void when you leave it.
  - **Patrol Sentinels:** Advance one tile along their patrol track per player move, with next-move direction markers.
  - **Switches & Laser Gates:** Pressure switches (`⚡`) toggle matching Laser Gates open or closed.
- **5 Progressive Campaign Levels** covering all 4 rule modes and hazard types, with Level 1 unlocked initially and Levels 2–5 unlocking sequentially upon completion.
- **Introduction Screen & Complete Main Menu** with animated 2D number background, 5 level cards, completion indicators, best score & star tracking, and player progress bar saved in `localStorage`.
- **Full Undo & Restart**, smooth Canvas interpolation, particle bursts, procedural Web Audio API sound effects, and keyboard/mouse/touch/D-pad controls.

## Folder Structure

```text
number-path-game/
├── index.html      # Semantic HTML5 shell, HUD, overlays, and script loading
├── style.css       # Responsive CSS3 dark neon-slate styling and modals
├── game.js         # Main requestAnimationFrame loop, state machine, orchestration
├── player.js       # Player position, movement interpolation, trail, and bump feedback
├── board.js        # HiDPI HTML5 Canvas grid rendering, animations, and particles
├── levels.js       # 5 progressive levels with rule configs, walls, and hazards
├── rules.js        # Rule validation, state snapshots, and objective progress tracking
├── hazards.js      # Turn-based hazard resolution (spikes, crumbles, sentinels, gates)
├── controls.js     # Keyboard, canvas click/hover, touch swipe, and D-pad input handling
├── ui.js           # HUD updates, level selector, modals, toasts, and localStorage saves
├── audio.js        # Procedural Web Audio API sound effects and mute persistence
├── assets/
│   ├── favicon.svg # Browser tab SVG icon
│   └── logo.svg    # Header brand SVG emblem
└── README.md       # Project documentation
```

## Controls

| Input | Action |
| --- | --- |
| `W A S D` or `Arrow Keys` | Move Up / Left / Down / Right |
| Click / Tap adjacent tile | Move onto that tile |
| Touch Swipe / On-screen D-Pad | Move in swipe or button direction |
| `Z` or `Backspace` | Undo last move |
| `R` | Restart current level |
| `M` | Mute / Unmute sound effects |
| `Esc` | Close open modals |

## How to Run

1. **Direct Open:** Double-click `index.html` to open it directly in any modern web browser (scripts are structured to work cleanly over `file://` as well as HTTP).
2. **Local Web Server (Optional):**
   ```bash
   cd number-path-game
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.

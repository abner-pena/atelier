# ATELIER — Daily Art & Design Studio Games

A monochrome, NYT Games–style web app featuring **six colorful, tactile daily mini-games** crafted for artists, illustrators, and first-year college Art & Design students. Zero dependencies, zero build step, deterministic daily editions, streaks, 18 engraved trophies, light & dark modes, and portable Save Codes (`ATL2-...`) to move progress across browsers and websites.

## The 6 Daily Mini-Games

1. **Hexcode** (*Hex Color Wordle*) — Decode today's target swatch as a 6-digit `#RRGGBB` hex code in 5 tries with Wordle-style per-digit directional feedback (`✓`, `↑ / ↓`, `▲▲ / ▼▼`) and live swatch comparisons.
2. **Chroma** (*Color Mosaic — I Love Hue / Blendoku*) — Swap 21 scrambled tiles between 4 anchored corner colors to restore a seamless 5×5 CIELAB color gradient mosaic within Par swaps.
3. **Mixlab** (*Paint Formula Deduction — Colorfle + Real Paint Physics*) — Pick 3 paint tubes from a 7-color palette (**Red, Yellow, Blue, Cyan, Magenta, White, Black**) into weighted mixing jars (`50% / 33% / 17%`). Real **Kubelka-Munk subtractive pigment physics** blends your paint and gives Wordle-style slot feedback.
4. **Stroke** (*Freehand Sketchbook Studio*) — Draw freehand with a velocity-tapered ink brush and 5 artist ink colors across 3 daily creative prompts (**One-Stroke Form**, **Mirror Symmetry Sketch**, and **Memory Silhouette**), ending in a mini gallery triptych of your 3 drawings.
5. **Swatches** (*Color Eye, Names & Illusions*) — 6 rapid-fire colorful rounds: Name That Artist Pigment, Spot the Swatch, 4×4 Odd-Shade-Out chromatic grids, and **Josef Albers** simultaneous-contrast optical illusions.
6. **Recall** (*Color Memory Picker*) — Study 5 vivid colors for 4 seconds each before they vanish, then recreate them from memory on an interactive full-color 2D Saturation × Brightness canvas and Rainbow Hue strip, with flush edge-to-edge CIEDE2000 comparison reveals.

## Features

- **Strict Monochrome Chrome** with instant **Light Mode** (*Gallery Paper*) and **Dark Mode** (*Darkroom Charcoal*) — letting the colors inside every game shine.
- **Daily Tracker & Streaks**: Monthly monochrome heatmap calendar, Studio Streak, Full-Studio (6/6) tracking, per-game stats, and copyable daily summaries.
- **18 Engraved Trophies** across Studio Foundations, Streaks & Dedication, Discipline Mastery, and Special Honors.
- **Portable Save Codes (`ATL2-...`)**: Copy a checksummed Save Code, shareable Transfer Link (`#import=...`), or `.atelier` backup file to move or merge progress cleanly between browsers, devices, or hosted websites.
- **Practice Mode**: Every game supports unranked endless Practice sessions alongside today's official daily edition.

## Running Locally or Hosting

- **Open directly**: Double-click `index.html` in any browser.
- **Local server**:
  ```bash
  python3 -m http.server 8842
  ```
  Then open `http://127.0.0.1:8842`.
- **Host anywhere for free**: Drop this folder onto **Netlify Drop**, **Cloudflare Pages**, **Vercel**, or **GitHub Pages**.

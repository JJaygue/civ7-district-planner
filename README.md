# Civilization VII — District Planner

[![Live App](https://img.shields.io/badge/Live_App-GitHub_Pages-c9a65b?style=for-the-badge&logo=github)](https://jjaygue.github.io/civ7-district-planner/)
[![Stack](https://img.shields.io/badge/Vanilla-HTML%20%7C%20CSS%20%7C%20JS-18202a?style=for-the-badge)](https://jjaygue.github.io/civ7-district-planner/)
[![Mobile Friendly](https://img.shields.io/badge/Layout-Responsive-3ddcce?style=for-the-badge)](https://jjaygue.github.io/civ7-district-planner/)

An interactive web planner to organize optimized **Quarters** and districts in **Sid Meier's Civilization VII** across all three Ages (**Antiquity**, **Exploration**, and **Modern**).

> 🔗 **Open the Live App:** [https://jjaygue.github.io/civ7-district-planner/](https://jjaygue.github.io/civ7-district-planner/)

<!-- Optional: take a screenshot of the app, save it as docs/preview.png, and uncomment the line below -->
<!-- ![Civilization VII District Planner Preview](docs/preview.png) -->

---

## Features

* **Era & Civilization Selector:** Switch between Antiquity, Exploration, and Modern Ages across 50 civilizations, dynamically updating available Standard and Unique Buildings.
* **Syncretism Support:** Automatically enables a secondary Civilization selector whenever the chosen Age differs from your main Civilization's native era, adding its Unique Buildings and Unique Quarter to the plan.
* **Optimized Quarter Pairing:** Pairs compatible buildings into Quarters based on placement rules, shared yield roles, warehouse synergies, and adjacency targets—while keeping incompatible or single-slot buildings standalone.
* **Interactive Adjacency Demand Panel:** Summarizes how many districts require each adjacency type (Mountains, Natural Wonders, Resources, Coast, Navigable Rivers, Quarters, etc.) sorted by demand. Click any tile to filter matching districts instantly.
* **Role Color-Coding & Terrain Tags:** Backgrounds reflect each building's yield role (with diagonal splits for dual-role buildings), while header tags highlight terrain constraints and bonuses (`MARINE`, `COASTAL`, `NAVIGABLE RIVER`, `RIVER`, `ROUGH`, `FLAT`, `VEGETATED`, `DESERT`).
* **Lightweight Static App:** Built with vanilla HTML, CSS, and JavaScript—no build step, no frameworks, and responsive across desktop and mobile screens.

---

## How the Plan Is Organized

District cards are sorted automatically so the highest-impact placements appear first:

1. **Unique Quarters** — Civilization-specific building pairs highlighted in gold.
2. **Standard Quarters** — Yield buildings paired by terrain compatibility and shared adjacency targets.
3. **Warehouse Quarters & Standalone Buildings** — Ageless warehouse pairings and buildings with exclusive placement rules (e.g., `Bath`, `Lighthouse`, `Aerodrome`, `Launch Pad`, `Rail Station`).

---

## Project Structure

```text
civ7-district-planner/
├── index.html   # Self-contained app (markup, styles, game data, and pairing engine)
├── assets/      # Era, building, yield, terrain, and adjacency PNG icons
└── README.md    # Project documentation
```

---

## Running Locally

No build tools or package installation required. Clone the repository and serve the folder with any static server (or open `index.html` directly in your browser):

```bash
# Option 1: Python (serves at http://localhost:8000)
python -m http.server 8000

# Option 2: Node.js (serves at http://localhost:3000)
npx serve .
```

---

## Game Data & Contributions

Building yields, adjacencies, and placement rules reflect current **Civilization VII** data. If a game patch updates building stats or you spot a missing icon or pairing edge case, feel free to open an Issue or Pull Request.

---

## Disclaimer

*Sid Meier's Civilization VII* and all related game assets, names, and icons are trademarks and property of **Firaxis Games** and **2K**. This is an unofficial, non-commercial fan-made planning tool.

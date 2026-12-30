# CIVILIZATION VII — DISTRICT PLANNER

[![Live App](https://img.shields.io/badge/Live_App-GitHub_Pages-c9a65b?style=for-the-badge&logo=github)](https://jjaygue.github.io/civ7-district-planner/)
[![Stack](https://img.shields.io/badge/Vanilla-HTML%20%7C%20CSS%20%7C%20JS-18202a?style=for-the-badge)](https://jjaygue.github.io/civ7-district-planner/)
[![Mobile Friendly](https://img.shields.io/badge/Layout-Responsive-3ddcce?style=for-the-badge)](https://jjaygue.github.io/civ7-district-planner/)

An interactive web planner to organize **Sid Meier's Civilization VII** districts and **Quarters** by adjacency requirements, terrain constraints, and yield roles across **Antiquity**, **Exploration**, and **Modern** Ages.

> 🔗 **Open the Live App:** [https://jjaygue.github.io/civ7-district-planner/](https://jjaygue.github.io/civ7-district-planner/)

<!-- Optional: take a screenshot of the app, save it as docs/preview.png, and uncomment the line below -->
<!-- ![Civilization VII District Planner Preview](docs/preview.png) -->

---

## Features

* **Era & Civilization Selector:** Switch between Antiquity, Exploration, and Modern Ages across 50 civilizations, with live selection context displayed in the HUD header.
* **Syncretism Support:** Automatically enables a secondary Civilization selector whenever the chosen Age differs from your main Civilization's native era, adding its Unique Buildings and Unique Quarter to the plan.
* **Adjacency & Terrain Cluster Grouping:** Standard buildings are grouped into tactical clusters based on shared adjacency targets and terrain rules (such as Mountain & Natural Wonder pairs, Resource pairs, Coast & Navigable River land clusters, water/river restrictions, warehouses, and standalone slots), showing the exact district count required per group.
* **Base Yields Breakdown per Building:** Each building card displays compact flat **base yields** with yield icons (`+4 Science`, `+3 Culture`, `+6 Happiness`, etc.) right under the building name.
* **Passive Bonus vs. Placement Adjacency:** Separates true placement **Adjacency** icons (gold accent) from city-wide **Passive Bonus** tile yields (`+X [Yield] ON [Quarters / Rural Tiles / Vegetation / Natural Wonders]`, steel-cyan accent) so map placement and passive city bonuses remain clear.
* **Interactive Adjacency Demand Panel:** Calculates how many districts each adjacency requires across the active plan and lets you click any item to filter matching groups and highlight the exact buildings that trigger it.
* **Role Colors, Responsive Grid & Open Graph Metadata:** Card backgrounds reflect each building's role colors, the layout scales from desktop to 2–3 columns on mobile viewports, and Open Graph / Twitter Card tags are configured for sharing links on Discord, Reddit, and social platforms.

---

## How the Plan Is Organized

1. **Unique Quarters** — Civilization-specific building pairs highlighted in gold (`1 DISTRICT · FIXED PAIR`).
2. **Adjacency & Terrain Clusters** — Standard buildings grouped by shared adjacencies (Mountains/Natural Wonders, Resources, Coast/Navigable River) and placement rules so you can combine buildings 2-by-2 according to your actual map.
3. **Restricted, Warehouse & Standalone Slots** — Terrain-locked buildings (`Bath`, `Lighthouse`, `Port`, `Shipyard` / `Wharf`), warehouse groupings (`Fishing Quay` + `Harbor`, `Brickyard` + `Saw Pit` + `Granary`, `Gristmill` + `Sawmill`, `Stonecutter`, `Grocer` + `Ironworks`), flexible slots (`Altar`), and standalone buildings (`Rail Station`, `Aerodrome`, `Launch Pad`).

---

## Project Structure

```text
civ7-district-planner/
├── index.html
├── assets/
│   ├── buildings/
│   ├── civs/
│   ├── icons/
│   ├── improvements/
│   ├── leaders/
│   ├── naturalwonders/
│   ├── resources/
│   ├── terrain/
│   └── wonders/
├── src/
│   ├── data/
│   ├── engine/
│   ├── state/
│   └── ui/
├── styles/
├── tests/
└── asset_manifest.json
```

Sprites use lowercase `snake_case.webp` paths under their category. Strategy catalog entries without a matching sprite use an inline SVG fallback.

---

## Running Locally

No build tools or package installation required. Clone the repository and serve the folder with a static HTTP server (required for the JavaScript modules):

```bash
# Option 1: Python (serves at http://localhost:8000)
python -m http.server 8000

# Option 2: Node.js (serves at http://localhost:3000)
npx serve .
```

---

## Game Data & Contributions

Building yields, adjacencies, and placement rules reflect current **Civilization VII** data. If a game patch updates building stats or you spot a missing icon or grouping edge case, feel free to open an Issue or Pull Request.

---

## Disclaimer

*Sid Meier's Civilization VII* and all related game assets, names, and icons are trademarks and property of **Firaxis Games** and **2K**. This is an unofficial, non-commercial fan-made planning tool.
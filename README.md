Civilization VII — District Planner

An interactive web tool to plan optimized Quarters and districts in Sid Meier's Civilization VII across all three Ages (Antiquity, Exploration, and Modern).

🔗 Live App: https://jjaygue.github.io/civ7-district-planner/

Features

Era & Civilization Selector: Switch between Antiquity, Exploration, and Modern Ages and pick any available Civilization.

Syncretism Support: Automatically enables a secondary Civilization selector when planning for a later Age than your main Civilization's starting era, including its Unique Buildings and Unique Quarter.

Optimized Quarter Pairing: Automatically pairs compatible buildings into Quarters based on placement restrictions, shared yield roles, warehouse synergies, and adjacency targets, while keeping standalone buildings separate.

Adjacency Demand Overview & Filtering: Displays a breakdown of all adjacency bonuses needed across the current district plan (Mountains, Wonders, Resources, Coast, Navigable Rivers, Quarters, etc.) and lets you click any item to filter matching districts.

Terrain & Placement Tags: Highlights terrain requirements and conditional terrain bonuses (COASTAL, NAVIGABLE RIVER, RIVER, ROUGH, FLAT, VEGETATED, DESERT).

Zero-Dependency Static App: Built entirely with vanilla HTML, CSS, and JavaScript—fast, responsive, and easy to host anywhere.

Project Structure

civ7-district-planner/
├── index.html   # Complete application (markup, styles, building data, and pairing logic)
├── assets/      # Building, era, yield, terrain, and adjacency icons
└── README.md    # Project documentation


Running Locally

No build step or package manager is required. Because icons are loaded from assets/, serve the folder with any local static server (or simply open index.html in your browser):

# Using Python
python -m http.server 8000

# Or using Node.js
npx serve .


Then open http://localhost:8000 in your browser.

Disclaimer

Sid Meier's Civilization VII and all related game assets, names, and icons are trademarks and property of Firaxis Games and 2K. This is an unofficial fan-made planning tool.

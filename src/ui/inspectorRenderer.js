import { BUILD_RADIUS } from "../data/mapConstants.js";
import { STRATEGY_BUILT_WONDERS } from "../data/strategyCatalog.js";
import { NATURAL_WONDERS, NATURAL_WONDER_BY_ID, naturalWonderAsset } from "../data/naturalWonderCatalog.js";
import { allHexCoords, getHexNeighbors, hexDistance, hexKey, parseHexKey } from "../engine/hexGrid.js";
import { isWonderSelection, specialWonderAsset, specialWonderById, specialWonderIdFromSelection } from "./plannerTools.js";
import { renderMiniHex } from "./miniHexRenderer.js";
import { getMinorRiverAutoTile } from "./riverAutoTile.js";

export function createInspectorRenderer(dependencies) {
  const {
    BUILDING_BY_NAME, activeBuildingRecords, activeEra, adjacencyFallbackSvg,
    buildingAdjacencyOnNeighbors, buildingAdjacencyYieldMap, buildingAgeStatus, canPlaceBuildingOnHex,
    connectedUrbanTileKeys, countNeighborFeatures, displayBuildingName, domRefs,
    emptyYieldMap, escapeHtml, evaluateHexForBuilding, evaluateHexForWonder,
    findAllPlacedWonders, getTileData, getUniquePairFor, iconUrl,
    isUniqueQuarterTile, isUrbanConnectorTile, palaceAdjacencyYieldMap,
    quarterBonusYieldMap, sumYieldMap, getActiveBuildingName, getSelectedHexKey,
    getPlacementNotice, getPlacementNoticeWarning, getIsCapital,
    setSelectedHexKey, fallbackSvg
  } = dependencies;

  const YIELD_ASSETS = {
    Science: "assets/icons/science.webp",
    Culture: "assets/icons/culture.webp",
    Gold: "assets/icons/gold.webp",
    Food: "assets/icons/food.webp",
    Happiness: "assets/icons/happiness.webp",
    Production: "assets/icons/production.webp",
    Influence: "assets/icons/influence.webp"
  };

  function yieldPills(map, suffix = "") {
    if (!map) return '<span class="yield-empty">Empty</span>';
    const entries = Object.entries(map).filter(([, value]) => Number(value) !== 0);
    if (!entries.length) return '<span class="yield-empty">Empty</span>';
    return entries.map(([key, value]) => {
      const safeValue = Number(value);
      const sign = safeValue > 0 ? "+" : "";
      const asset = YIELD_ASSETS[key];
      return `<span class="yield-pill" title="${escapeHtml(key)}">${asset ? `<img src="${escapeHtml(asset)}" alt="">` : ""}<strong>${sign}${safeValue}</strong>${escapeHtml(suffix)}</span>`;
    }).join("");
  }

  function ringLabel(q, r) {
    const dist = hexDistance(0, 0, q, r);
    if (dist === 0) return "Center";
    if (dist <= BUILD_RADIUS) return `Ring ${dist}`;
    return "Ring 4";
  }

  function tileTitle(tile, q, r) {
    if (q === 0 && r === 0) return getIsCapital() ? "City Center · Palace" : "City Hall";
    if (tile.isWonder) {
      const wonder = specialWonderById(tile.wonderId);
      return wonder ? `Built Wonder · ${wonder.name}` : "Built Wonder";
    }
    if (tile.type === "wonder") {
      const wonder = NATURAL_WONDER_BY_ID.get(tile.naturalWonderId);
      return wonder ? wonder.name : "Generic Natural Wonder";
    }
    if (tile.buildings?.length) {
      return tile.buildings.map(record => displayBuildingName(record.name)).join(" · ");
    }
    const names = {
      mountain: "Mountain",
      coast: "Coastal",
      lake: "Lake",
      river: "Navigable River",
      minor_river: "Minor River",
      rough: "Rough",
      vegetation: "Vegetation",
      empty: "Flat Land"
    };
    let title = names[tile.type] || "Flat Land";
    if (tile.hasResource) title += tile.resourceType === "fish" ? " · Fish" : " · Resource";
    if (tile.isDesert) title += " · Desert";
    return title;
  }

  function miniTile(q, r, tile, size, selected = false) {
    const copy = tile ? { ...tile } : { type: "empty", hasResource: false, resourceType: null, isDesert: false, buildings: [], isWonder: false, specialists: 0 };
    if (copy.type === "minor_river") {
      const river = getMinorRiverAutoTile(q, r, getTileData);
      if (river) {
        copy._miniRiverAsset = river.asset;
        copy._miniRiverAngle = river.angle;
      }
    }
    return renderMiniHex({
      q, r, tile: copy, size, age: activeEra(), prefix: "inspector",
      BUILDING_BY_NAME, buildingAgeStatus, iconUrl,
      fallbackSvg: typeof fallbackSvg === "function" ? fallbackSvg : adjacencyFallbackSvg,
      getIsCapital, selected
    });
  }

  function stateYield(tile, q, r) {
    if (q === 0 && r === 0 && getIsCapital()) {
      return palaceAdjacencyYieldMap(activeEra());
    }
    const map = emptyYieldMap ? emptyYieldMap() : {};
    if (tile.buildings?.length) {
      activeBuildingRecords(tile.buildings, activeEra()).forEach(record => {
        const building = BUILDING_BY_NAME.get(record.name);
        if (!building) return;
        const counts = countNeighborFeatures(q, r, activeEra());
        const added = typeof buildingAdjacencyYieldMap === "function"
          ? buildingAdjacencyYieldMap(building, counts)
          : null;
        if (added) {
          Object.entries(added).forEach(([key, value]) => {
            map[key] = (map[key] || 0) + Number(value || 0);
          });
        }
      });
      const quarter = quarterBonusYieldMap(tile.buildings, q, r, activeEra());
      Object.entries(quarter || {}).forEach(([key, value]) => {
        map[key] = (map[key] || 0) + Number(value || 0);
      });
    }
    return map;
  }

  function summaryReason(q, r, tile, activeBuildingName, inspectorEv) {
    if (placementActiveInvalid(activeBuildingName, q, r, tile, inspectorEv)) {
      return inspectorEv?.reason || "Not valid on this tile";
    }
    if (inspectorEv?.valid) {
      const map = inspectorEv.adjMap || {};
      const sci = Number(map.Science || 0);
      const cul = Number(map.Culture || 0);
      return `Valid · +${sci} Sci / +${cul} Cul`;
    }
    if (tile.isWonder) return "Wonder placed";
    if (tile.buildings?.length) return `${tile.buildings.length}/2 ${isUniqueQuarterTile(tile, activeEra()) ? "Active Quarter" : "Building slot"}`;
    return "No building selected";
  }

  function placementActiveInvalid(activeBuildingName, q, r, tile, inspectorEv) {
    if (!activeBuildingName || isWonderSelection(activeBuildingName)) return false;
    const building = BUILDING_BY_NAME.get(activeBuildingName);
    if (!building) return false;
    if (!inspectorEv) return true;
    if (inspectorEv.valid) return false;
    return true;
  }

  function humanRankExplanation(ev, tile) {
    const parts = [];
    if (ev.uniquePair) parts.push("Unique Quarter complete");
    else if (ev.pair) parts.push("Active Quarter");
    else if (ev.overbuild) parts.push("Obsolete overbuild");
    const map = ev.adjMap || {};
    const adjNames = Object.entries(map).filter(([, value]) => Number(value) > 0).map(([key]) => key);
    if (adjNames.length) parts.push(adjNames.slice(0, 2).join(" / "));
    if (ev.palaceAdjacencyDeltaMap && sumYieldMap(ev.palaceAdjacencyDeltaMap)) parts.push("Palace Quarter");
    if (!parts.length && tile.type !== "empty") parts.push(tile.type === "minor_river" ? "Minor River" : tile.type === "mountain" ? "Mountain" : tile.type === "rough" ? "Rough terrain" : tile.type === "vegetation" ? "Vegetation" : "Terrain bonus");
    return parts.slice(0, 3).join(" · ");
  }

  function renderInspector() {
    const activeBuildingName = getActiveBuildingName();
    const selectedHexKey = getSelectedHexKey();
    const { q, r } = parseHexKey(selectedHexKey);
    const tile = getTileData(q, r);
    const age = activeEra();

    let inspectorEv = null;
    if (isWonderSelection(activeBuildingName)) {
      inspectorEv = evaluateHexForWonder(q, r, { ignoreOccupancy: true });
    } else if (activeBuildingName) {
      const building = BUILDING_BY_NAME.get(activeBuildingName);
      if (building) inspectorEv = evaluateHexForBuilding(q, r, building, { currentAge: age });
    }

    const titleEl = domRefs.get("inspTitle");
    if (titleEl) titleEl.textContent = "Selected Tile Summary";

    const selectedHex = domRefs.get("selectedTileHex");
    if (selectedHex) selectedHex.innerHTML = miniTile(q, r, tile, 68, true);

    const title = domRefs.get("selectedTileTitle");
    if (title) title.textContent = tileTitle(tile, q, r);
    const ring = domRefs.get("selectedTileRing");
    if (ring) ring.textContent = ringLabel(q, r);
    const state = domRefs.get("selectedTileState");
    if (state) {
      const count = tile.buildings?.length || 0;
      const quarter = tile.buildings?.length === 2 || (tile.buildings?.length === 1 && tile.buildings[0].singleSlot);
      state.textContent = tile.isWonder ? "Built Wonder" : `${count}/2${quarter ? " Active Quarter" : ""}`;
    }
    const yieldBox = domRefs.get("selectedTileYields");
    if (yieldBox) yieldBox.innerHTML = yieldPills(stateYield(tile, q, r));

    const notice = domRefs.get("inspSummary");
    if (notice) {
      const text = summaryReason(q, r, tile, activeBuildingName, inspectorEv);
      notice.textContent = text;
      notice.classList.toggle("is-warning", Boolean(inspectorEv && !inspectorEv.valid));
    }

    const placementNotice = getPlacementNotice();
    const warning = getPlacementNoticeWarning();
    if (notice && placementNotice) {
      notice.textContent = placementNotice;
      notice.classList.toggle("is-warning", Boolean(warning));
    }

    const naturalEditor = domRefs.get("naturalWonderEditor");
    if (naturalEditor) {
      naturalEditor.hidden = tile.type !== "wonder";
      if (tile.type === "wonder") {
        naturalEditor.innerHTML =
          `<div class="natural-wonder-editor-head"><strong>Natural Wonder</strong><button type="button" class="hex-action-btn danger" data-remove-natural-wonder>Remove</button></div>` +
          `<div class="natural-wonder-options">${NATURAL_WONDERS.map(wonder => {
            const active = tile.naturalWonderId === wonder.id;
            return `<button type="button" class="natural-wonder-option${active ? " is-active" : ""}" data-natural-wonder-id="${wonder.id || ""}" aria-pressed="${String(active)}" title="${escapeHtml(wonder.name)}">
              <span class="natural-wonder-option-icon"><img src="${naturalWonderAsset(wonder.id)}" alt="" width="32" height="32"></span>
              <span>${escapeHtml(wonder.name)}</span>
            </button>`;
          }).join("")}</div>`;
      } else {
        naturalEditor.innerHTML = "";
      }
    }

    const palace = domRefs.get("palaceAdjacencySummary");
    if (palace) {
      const show = q === 0 && r === 0 && getIsCapital();
      palace.hidden = !show;
      if (show) {
        const map = palaceAdjacencyYieldMap(activeEra());
        palace.innerHTML = `Palace · ${yieldPills(map)} · ${countNeighborFeatures(0, 0, age).quarter} active Quarter(s) in D1`;
      }
    }

    const specBox = domRefs.get("specialistBox");
    const activeRecords = activeBuildingRecords(tile.buildings, age);
    const canAssignSpec = Boolean(activeRecords.length && !tile.isWonder);
    if (specBox) specBox.hidden = !canAssignSpec;
    if (canAssignSpec) {
      const specCount = domRefs.get("specCountText");
      if (specCount) specCount.textContent = String(tile.specialists);
    }

    const neighbors = domRefs.get("inspNeighbors");
    if (neighbors) {
      const neighborDirections = [
        ["E", 1, 0], ["NE", 1, -1], ["NW", 0, -1],
        ["W", -1, 0], ["SW", -1, 1], ["SE", 0, 1]
      ];
      neighbors.innerHTML = `<div class="neighbor-cluster">
        <div class="neighbor-center">${miniTile(q, r, tile, 62, true)}</div>
        ${neighborDirections.map(([label, dq, dr], index) => {
          const nq = q + dq, nr = r + dr;
          if (hexDistance(0, 0, nq, nr) > 4) {
            return `<div class="neighbor-slot neighbor-${index}" aria-label="${label} outside board"><div class="mini-hex-out" style="--mini-size:62px"><span>OUT</span></div></div>`;
          }
          const neighborTile = getTileData(nq, nr);
          let bonusMap = null;
          if (activeBuildingName && !isWonderSelection(activeBuildingName)) {
            const building = BUILDING_BY_NAME.get(activeBuildingName);
            if (building) bonusMap = neighborTile.buildings?.length ? buildingAdjacencyOnNeighbors(building, countNeighborFeatures(nq, nr, age), neighborTile, nq, nr) : buildingAdjacencyOnNeighbors(building, countNeighborFeatures(nq, nr, age), neighborTile, nq, nr);
          }
          const bonus = Number(bonusMap) > 0 ? `+${bonusMap}` : "0";
          const terrain = neighborTile.type === "wonder" ? "Natural Wonder"
            : neighborTile.type === "coast" ? "Coastal"
            : neighborTile.type === "mountain" ? "Mountain"
            : neighborTile.type === "river" ? "Navigable River"
            : neighborTile.type === "minor_river" ? "Minor River"
            : neighborTile.type === "lake" ? "Lake"
            : neighborTile.type === "vegetation" ? "Vegetation"
            : neighborTile.type === "rough" ? "Rough"
            : neighborTile.hasResource ? (neighborTile.resourceType === "fish" ? "Fish" : "Resource")
            : neighborTile.buildings?.length ? "Urban District"
            : "Flat Land";
          return `<button type="button" class="neighbor-slot neighbor-${index}" data-neighbor-key="${hexKey(nq, nr)}" title="${escapeHtml(`${terrain} · ${bonus === "0" ? "Neutral adjacency" : `+${bonus} adjacency`}`)}" aria-label="${label}: ${escapeHtml(terrain)}">
            ${miniTile(nq, nr, neighborTile, 62)}
            <span class="neighbor-badge${bonus === "0" ? " is-neutral" : ""}">${bonus}</span>
          </button>`;
        }).join("")}
      </div>`;
    }

    const ranking = domRefs.get("optimalTilesList");
    if (ranking) {
      if (!activeBuildingName) {
        ranking.innerHTML = '<div class="optimal-empty">Select a building or wonder in <strong>BUILDINGS</strong>.</div>';
      } else if (isWonderSelection(activeBuildingName)) {
        const wonderId = specialWonderIdFromSelection(activeBuildingName);
        const rows = [];
        allHexCoords().forEach(({ q: cq, r: cr }) => {
          const ev = evaluateHexForWonder(cq, cr);
          if (ev.valid) rows.push({ key: hexKey(cq, cr), q: cq, r: cr, ev, tile: getTileData(cq, cr) });
        });
        rows.sort((a, b) => b.ev.score - a.ev.score || a.ev.dist - b.ev.dist || a.key.localeCompare(b.key));
        ranking.innerHTML = renderRankingRows(rows.slice(0, 6), wonderId ? "Wonder" : "Built Wonder");
      } else {
        const building = BUILDING_BY_NAME.get(activeBuildingName);
        const rows = [];
        if (building) {
          allHexCoords().forEach(({ q: cq, r: cr }) => {
            const ev = evaluateHexForBuilding(cq, cr, building, { currentAge: age });
            if (ev.valid) rows.push({ key: hexKey(cq, cr), q: cq, r: cr, ev, tile: getTileData(cq, cr) });
          });
        }
        rows.sort((a, b) => b.ev.score - a.ev.score || a.ev.dist - b.ev.dist || a.key.localeCompare(b.key));
        ranking.innerHTML = rows.length
          ? renderRankingRows(rows.slice(0, 6), displayBuildingName(activeBuildingName))
          : '<div class="optimal-empty">No valid tiles in the buildable area.</div>';
      }
    }

    bindInspectorInteractions();
  }

  function renderRankingRows(rows, contextLabel) {
    if (!rows.length) return '<div class="optimal-empty">No valid tiles in the buildable area.</div>';
    return rows.map((row, index) => {
      const rankClass = index === 0 ? "rank-gold" : index === 1 ? "rank-silver" : index === 2 ? "rank-bronze" : "rank-neutral";
      const evMap = row.ev.adjMap || {};
      return `<button type="button" class="optimal-row" data-hex-key="${escapeHtml(row.key)}" data-rank="${index + 1}" aria-label="Rank ${index + 1}, ${escapeHtml(contextLabel)}, tile ${row.q}, ${row.r}">
        <span class="rank-badge ${rankClass}">#${index + 1}</span>
        <span class="ranking-hex">${miniTile(row.q, row.r, row.tile, 46)}</span>
        <span class="ranking-copy"><strong>(${row.q}, ${row.r}) · ${escapeHtml(ringLabel(row.q, row.r))}</strong><small>${escapeHtml(humanRankExplanation(row.ev, row.tile))}</small></span>
        <span class="ranking-score"><strong>${row.ev.score.toFixed(1)}</strong><span>${yieldPills(evMap)}</span></span>
      </button>`;
    }).join("");
  }

  function bindInspectorInteractions() {
    const inspector = domRefs.get("hexInspector");
    if (!inspector) return;
    inspector.querySelectorAll("[data-neighbor-key]").forEach(button => {
      button.onmouseenter = () => {
        const [q, r] = button.dataset.neighborKey.split(",").map(Number);
        document.querySelector(`#hexSvg g[data-q="${q}"][data-r="${r}"]`)?.classList.add("is-inspector-pulse");
      };
      button.onmouseleave = () => {
        document.querySelectorAll("#hexSvg .is-inspector-pulse").forEach(el => el.classList.remove("is-inspector-pulse"));
      };
      button.onclick = () => {
        if (typeof setSelectedHexKey === "function") setSelectedHexKey(button.dataset.neighborKey);
      };
    });
    inspector.querySelectorAll(".optimal-row[data-hex-key]").forEach(row => {
      row.onmouseenter = () => {
        const [q, r] = row.dataset.hexKey.split(",").map(Number);
        document.querySelector(`#hexSvg g[data-q="${q}"][data-r="${r}"]`)?.classList.add("is-inspector-pulse");
      };
      row.onmouseleave = () => {
        document.querySelectorAll("#hexSvg .is-inspector-pulse").forEach(el => el.classList.remove("is-inspector-pulse"));
      };
    });
  }

  return { renderInspector };
}

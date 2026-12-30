import { BLOCKED_DISTRICT_TYPES, BUILD_RADIUS, FLAT_TILES } from "../data/mapConstants.js";
import {
  buildingAgeStatus,
  getUniquePairFor,
  isAgelessBuildingName,
  isSingleSlotBuildingName
} from "../data/buildings.js";
import { hexDistance } from "./hexGrid.js";

export function isUniqueQuarterTile(tile, currentAge) {
  if (!tile || tile.isWonder) return false;
  const active = (Array.isArray(tile.buildings) ? tile.buildings : []).filter(record => {
    const status = buildingAgeStatus(record, currentAge);
    return status === "current" || status === "ageless";
  });
  if (active.length !== 2) return false;
  const pair = getUniquePairFor(active[0].name);
  return Boolean(pair && pair.partner.name === active[1].name);
}

export function clearBuildingTile(q, r, sourceTile) {
  const tile = sourceTile && typeof sourceTile === "object" ? sourceTile : {};
  const isCenter = q === 0 && r === 0;
  const cleared = {
    ...tile,
    type: isCenter ? "center" : (tile.type || "empty"),
    hasResource: isCenter ? false : Boolean(tile.hasResource),
    resourceType: isCenter || !tile.hasResource ? null : (tile.resourceType || "generic"),
    buildings: [],
    isWonder: false,
    specialists: 0
  };
  delete cleared.placedAge;
  delete cleared.isAgeless;
  delete cleared.autoPlaced;
  delete cleared.wonderId;
  return { ok: true, tile: cleared };
}

export function clearTerrainTile(q, r, sourceTile) {
  const tile = sourceTile && typeof sourceTile === "object" ? sourceTile : {};
  const hasImprovement = Boolean(tile.improvement || tile.hasImprovement
    || (Array.isArray(tile.improvements) && tile.improvements.length));
  const naturalWonder=tile.type==="wonder"&&!tile.isWonder;
  if ((q === 0 && r === 0) || tile.isWonder
    || (Array.isArray(tile.buildings) && tile.buildings.length)
    || (hasImprovement&&!naturalWonder)) {
    return { ok: false, reason: "CLEAR TERRAIN ONLY WORKS ON UNOCCUPIED TILES." };
  }
  return {
    ok: true,
    tile: {
      type: "empty",
      hasResource: false,
      resourceType: null,
      isDesert: false,
      buildings: [],
      isWonder: false,
      specialists: 0
    }
  };
}

export function resetSettlementHexData() {
  return {
    "0,0": {
      type: "center",
      hasResource: false,
      resourceType: null,
      isDesert: false,
      buildings: [],
      placedAge: null,
      isAgeless: false,
      isWonder: false,
      specialists: 0
    }
  };
}

export function clearDistrictsForEra(sourceTiles, currentAge) {
  const tiles = Object.fromEntries(Object.entries(sourceTiles).map(([key, tile]) => [
    key,
    tile && typeof tile === "object"
      ? { ...tile, buildings: Array.isArray(tile.buildings) ? tile.buildings.map(record => ({ ...record })) : [] }
      : tile
  ]));
  let removedBuildings = 0;
  let removedWonders = 0;
  if (!tiles["0,0"] || typeof tiles["0,0"] !== "object") {
    tiles["0,0"] = {
      type: "center",
      hasResource: false,
      buildings: [],
      placedAge: null,
      isAgeless: false,
      isWonder: false,
      specialists: 0
    };
  }
  for (const key of Object.keys(tiles)) {
    const tile = tiles[key];
    if (key === "0,0") {
      tile.buildings = tile.buildings.slice(0, 1).filter(record => {
        if (record && typeof record === "object" && record.age === currentAge) {
          removedBuildings += 1;
          return false;
        }
        return true;
      });
      tile.type = "center";
      tile.hasResource = false;
      tile.placedAge = null;
      tile.isAgeless = false;
      tile.isWonder = false;
      const activeBuildings = tile.buildings.filter(record => {
        const status = buildingAgeStatus(record, currentAge);
        return status === "current" || status === "ageless";
      });
      tile.specialists = activeBuildings.length
        ? Math.max(0, Math.min(4, Number(tile.specialists || 0)))
        : 0;
      continue;
    }
    if (tile.isWonder) {
      if (!tile.autoPlaced || tile.placedAge !== currentAge) continue;
      removedWonders += 1;
      const keep = {
        type: tile.type || "empty",
        hasResource: Boolean(tile.hasResource),
        resourceType: null,
        isDesert: Boolean(tile.isDesert)
      };
      if (keep.type === "empty" && !keep.hasResource && !keep.isDesert) delete tiles[key];
      else tiles[key] = { ...keep, buildings: [], isWonder: false, specialists: 0 };
      continue;
    }
    tile.buildings = tile.buildings.filter(record => {
      if (record && typeof record === "object" && record.age === currentAge) {
        removedBuildings += 1;
        return false;
      }
      return true;
    });
    const activeBuildings = tile.buildings.filter(record => {
      const status = buildingAgeStatus(record, currentAge);
      return status === "current" || status === "ageless";
    });
    if (!activeBuildings.length) tile.specialists = 0;
    if (tile.buildings.length) continue;
    tile.specialists = 0;
    delete tile.iconSrc;
    delete tile.label;
    tile.placedAge = null;
    tile.isAgeless = false;
    tile.isWonder = false;
    if ((tile.type || "empty") === "empty" && !tile.hasResource && !tile.isDesert) delete tiles[key];
  }
  return { tiles, removedBuildings, removedWonders };
}

export function createPlacementEngine({
  getTileData,
  countNeighborFeatures,
  activeRecordsFormQuarter,
  currentStrategyContext,
  findAllPlacedWonders
}) {
  function isFlatBuildingTerrain(type) {
    return FLAT_TILES.includes(type);
  }

  function isWaterPlacementTile(type) {
    return type === "coast" || type === "lake" || type === "river";
  }

  function canPlaceBuildingOnHex(q, r, building, currentAge) {
    if (!building) return { ok: false, reason: "NO BUILDING SELECTED." };
    const isPalaceTile = q === 0 && r === 0;
    if (hexDistance(0, 0, q, r) > BUILD_RADIUS) {
      return { ok: false, reason: "RING 4 IS OUTER ADJACENCY ONLY." };
    }
    const tile = getTileData(q, r);
    if (tile.isWonder) return { ok: false, reason: "BUILT WONDERS OCCUPY THE WHOLE TILE." };
    if ((BLOCKED_DISTRICT_TYPES.has(tile.type) && !(isPalaceTile && tile.type === "center")) || tile.hasResource) {
      if (tile.type === "wonder") return { ok: false, reason: "CANNOT PLACE ON NATURAL WONDERS." };
      return { ok: false, reason: "CANNOT PLACE ON PALACE, MOUNTAIN, NATURAL WONDER OR RESOURCE." };
    }
    const requirement = building.placement.req;
    if (isPalaceTile) {
      if (building.placement.singleSlot || requirement !== "any") {
        return { ok: false, reason: building.name + " IS NOT ALLOWED ON PALACE." };
      }
      return { ok: true, reason: "" };
    }
    if (requirement === "coast" && tile.type !== "coast") {
      return { ok: false, reason: building.name + " MUST BE PLACED ON COASTAL TERRAIN." };
    }
    if (requirement === "coast_or_river" && tile.type !== "coast" && tile.type !== "river") {
      return { ok: false, reason: building.name + " MUST BE PLACED ON COAST OR NAVIGABLE RIVER." };
    }
    if (requirement === "coast_or_lake_or_river" && !["coast", "lake", "river"].includes(tile.type)) {
      return { ok: false, reason: building.name + " MUST BE PLACED ON COAST, LAKE OR NAVIGABLE RIVER." };
    }
    if (requirement === "river" && tile.type !== "minor_river" && tile.type !== "river") {
      return { ok: false, reason: building.name + " MUST BE PLACED ON A MINOR OR NAVIGABLE RIVER." };
    }
    if (requirement === "adj_coast") {
      if (isWaterPlacementTile(tile.type)) {
        return { ok: false, reason: building.name + " MUST BE ON LAND ADJACENT TO OCEAN COAST." };
      }
      if (countNeighborFeatures(q, r, currentAge).oceanCoast === 0) {
        return { ok: false, reason: building.name + " MUST BE ADJACENT TO OCEAN COAST." };
      }
    }
    if (requirement === "flat" && !isFlatBuildingTerrain(tile.type)) {
      return { ok: false, reason: building.name + " MUST BE PLACED ON FLAT TERRAIN." };
    }
    if (requirement === "any" && isWaterPlacementTile(tile.type)) {
      return { ok: false, reason: "LAND BUILDINGS CANNOT BE PLACED ON COAST, LAKE OR NAVIGABLE RIVER." };
    }
    return { ok: true, reason: "" };
  }

  function resolveBuildingPlacementOnTile(q, r, tile, building, currentAge, terrainCheck) {
    const isPalaceTile = q === 0 && r === 0;
    const invalid = reason => ({ ok: false, mode: "invalid", replaceIndex: -1, reason });
    if (tile && tile.type === "center" && !isPalaceTile) {
      return invalid("ONLY THE PALACE TILE CAN HAVE TYPE CENTER.");
    }
    if (hexDistance(0, 0, q, r) > BUILD_RADIUS) return invalid("RING 4 IS OUTER ADJACENCY ONLY.");
    if (tile?.isWonder) return invalid("TILE IS BLOCKED BY A WONDER, TERRAIN OR RESOURCE.");
    if (isPalaceTile && tile && tile.type !== "center") return invalid("BUILDING IS NOT ALLOWED ON PALACE.");
    if (!terrainCheck?.ok) return invalid(terrainCheck?.reason || "TILE NOT VALID.");
    if (!tile || tile.isWonder) return invalid("BUILT WONDERS OCCUPY THE WHOLE TILE.");
    const occupants = Array.isArray(tile.buildings) ? tile.buildings : [];
    if (occupants.some(record => record.name === building.name)) {
      return invalid("BUILDING IS ALREADY ON THIS TILE.");
    }
    if (isPalaceTile) {
      if (occupants.length === 0) return { ok: true, mode: "empty", replaceIndex: -1, reason: "" };
      if (occupants.length === 1 && buildingAgeStatus(occupants[0], currentAge) === "obsolete") {
        return { ok: true, mode: "overbuild", replaceIndex: 0, reason: "" };
      }
      return invalid("PALACE ALREADY HAS ITS ONE BUILDING SLOT OCCUPIED.");
    }
    if (occupants.length === 0) return { ok: true, mode: "empty", replaceIndex: -1, reason: "" };
    if (occupants.length === 1) {
      const status = buildingAgeStatus(occupants[0], currentAge);
      if (status === "obsolete") return { ok: true, mode: "overbuild", replaceIndex: 0, reason: "" };
      if ((status === "current" || status === "ageless")
        && !occupants[0].singleSlot
        && !isSingleSlotBuildingName(occupants[0].name)
        && !isSingleSlotBuildingName(building.name)) {
        return { ok: true, mode: "pair", replaceIndex: -1, reason: "" };
      }
      return invalid("A SINGLE-SLOT OR FUTURE BUILDING CANNOT SHARE THIS TILE.");
    }
    if (occupants.length === 2) {
      const obsoleteIndex = occupants.findIndex(record => buildingAgeStatus(record, currentAge) === "obsolete");
      if (obsoleteIndex < 0) return invalid("TILE IS FULL; OVERBUILD ONLY OBSOLETE BUILDINGS.");
      const remaining = occupants[obsoleteIndex === 0 ? 1 : 0];
      if (remaining.singleSlot || isSingleSlotBuildingName(remaining.name) || isSingleSlotBuildingName(building.name)) {
        return invalid("OVERBUILD WOULD CREATE AN ILLEGAL SINGLE-SLOT PAIR.");
      }
      return { ok: true, mode: "overbuild", replaceIndex: obsoleteIndex, reason: "" };
    }
    return invalid("TILE CANNOT HOLD MORE THAN TWO BUILDINGS.");
  }

  function canPlaceMountainWonderAt(q, r, placedWonders) {
    if (!currentStrategyContext().mountainWonder || getTileData(q, r).type !== "mountain") return false;
    const key = `${q},${r}`;
    return !placedWonders.some(wonder => wonder.key !== key && wonder.tile.type === "mountain");
  }

  return {
    canPlaceBuildingOnHex,
    canPlaceMountainWonderAt,
    isFlatBuildingTerrain,
    isWaterPlacementTile,
    resolveBuildingPlacementOnTile
  };
}

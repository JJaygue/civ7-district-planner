import { BUILD_RADIUS, FLAT_TILES, YIELD_KEYS } from "../data/mapConstants.js";
import {
  BUILDING_BY_NAME,
  buildingAgeStatus,
  isSingleSlotBuildingName
} from "../data/buildings.js";
import { ADJACENCY_SOURCE_FIELDS } from "../data/strategyCatalog.js";
import {
  allHexCoords,
  getHexNeighbors,
  hexDistance,
  isUrbanConnectorTile
} from "./hexGrid.js";
import { isUniqueQuarterTile } from "./placement.js";

function emptyYieldMap() {
  return Object.fromEntries(YIELD_KEYS.map(key => [key, 0]));
}

function addYieldMaps(target, source, factor = 1) {
  for (const key of YIELD_KEYS) target[key] += (source[key] || 0) * factor;
  return target;
}

function sumYieldMap(map) {
  return YIELD_KEYS.reduce((sum, key) => sum + (map[key] || 0), 0);
}

function buildingRoleSet(building) {
  const known = [
    "Culture", "Science", "Diplomacy", "Production", "Happiness", "Gold", "Food",
    "Military", "Water", "Fortification", "Resource", "Central", "Bridge"
  ];
  return [...new Set(building.types.flatMap(type => {
    const role = known.find(value => type === value || type.startsWith(value + " "));
    return role ? [role] : [];
  }))];
}

function baseYieldNames(building) {
  return [...new Set(String(building.effects || "").split(/[.;]/).flatMap(rawClause => {
    const clause = rawClause.trim();
    if (!clause || clause.includes("%") || /\b(?:additional|adicional(?:es)?)\b/i.test(clause)) return [];
    if (/\b(?:if|when|si se|si esta)\b/i.test(clause) && !/\s+(?:or|o)\s+/i.test(clause)) return [];
    const match = clause.match(/^\+?\d+\s+(Science|Culture|Gold|Food|Happiness|Production|Influence)\b/i);
    return match ? [match[1][0].toUpperCase() + match[1].slice(1).toLowerCase()] : [];
  }))];
}

function strategyBuildingTargetMatches(building, target, context) {
  if (target === "all" || target === "district") return true;
  const roles = buildingRoleSet(building);
  if (target === "warehouse_food") return building.types.some(type => type.includes("Warehouse")) && roles.includes("Food");
  if (target === "warehouse_prod") return building.types.some(type => type.includes("Warehouse")) && roles.includes("Production");
  if (target === "with_adj") {
    const enabled = building.adjRules.some(rule =>
      !context.disabledAdj.some(item => item.source === rule.source && roles.includes(item.role)));
    return enabled || context.extraAdj.some(rule =>
      rule.target !== "with_adj" && strategyBuildingTargetMatches(building, rule.target, context));
  }
  return roles.includes(target);
}

function strategyExtraYieldValues(building, yieldName, target = "all") {
  const base = baseYieldNames(building).map(yieldName => ({ yield: yieldName, value: 1 }));
  if (yieldName === "all_own") return base;
  if (yieldName === "own") {
    const roleYield = {
      Science: "Science", Culture: "Culture", Happiness: "Happiness", Gold: "Gold",
      Food: "Food", Production: "Production", Military: "Production", Fortification: "Production"
    };
    const preferred = roleYield[target];
    return preferred && base.some(item => item.yield === preferred)
      ? base.filter(item => item.yield === preferred)
      : base.length ? [base[0]] : [];
  }
  return YIELD_KEYS.includes(yieldName) ? [{ yield: yieldName, value: 1 }] : [];
}

function activeBuildingRecords(records, currentAge) {
  return records.filter(record => {
    const status = buildingAgeStatus(record, currentAge);
    return status === "current" || status === "ageless";
  });
}

function activeRecordsFormQuarter(records) {
  return records.length >= 2 || (records.length === 1
    && (records[0].singleSlot || isSingleSlotBuildingName(records[0].name)));
}

export function createYieldEngine({ getTileData, currentStrategyContext }) {
  function weightedYieldTotal(map, context = currentStrategyContext()) {
    return YIELD_KEYS.reduce((sum, yieldName) =>
      sum + (map[yieldName] || 0) * context.yieldWeights[yieldName], 0);
  }

  function addBuildingNeighborFeatures(counts, records, currentAge, delta, isPalaceTile = false) {
    const active = activeBuildingRecords(records, currentAge);
    if (active.length) {
      counts.district += delta;
      if (isPalaceTile || activeRecordsFormQuarter(active)) counts.quarter += delta;
    }
    for (const record of active) {
      const building = BUILDING_BY_NAME.get(record.name);
      if (!building) continue;
      const roles = buildingRoleSet(building);
      if (roles.includes("Culture")) counts.cultureBuilding += delta;
      if (roles.includes("Happiness")) counts.happinessBuilding += delta;
      if (roles.includes("Science")) counts.scienceBuilding += delta;
      if (roles.includes("Gold")) counts.goldBuilding += delta;
      if (roles.includes("Food")) counts.foodBuilding += delta;
      if (roles.includes("Production")) counts.productionBuilding += delta;
      if (roles.includes("Military")) counts.militaryBuilding += delta;
      if (roles.includes("Fortification")) counts.fortificationBuilding += delta;
    }
  }

  function countNeighborFeatures(q, r, currentAge) {
    const counts = {
      mountain: 0, naturalWonder: 0, builtWonder: 0, resource: 0, fish: 0, desert: 0,
      coast: 0, oceanCoast: 0, lake: 0, palace: 0, navigableRiver: 0, minorRiver: 0, vegetation: 0,
      quarter: 0, district: 0, cultureBuilding: 0, happinessBuilding: 0, scienceBuilding: 0,
      goldBuilding: 0, foodBuilding: 0, productionBuilding: 0, militaryBuilding: 0, fortificationBuilding: 0
    };
    const context = currentStrategyContext();
    for (const neighbor of getHexNeighbors(q, r)) {
      const tile = getTileData(neighbor.q, neighbor.r);
      if (tile.type === "mountain") counts.mountain += 1;
      if (tile.type === "wonder") counts.naturalWonder += 1;
      if (tile.isWonder) counts.builtWonder += 1;
      if (tile.hasResource) counts.resource += 1;
      if (tile.resourceType === "fish") counts.fish += 1;
      if (tile.isDesert) counts.desert += 1;
      if (tile.type === "coast") {
        counts.coast += 1;
        counts.oceanCoast += 1;
      }
      if (tile.type === "lake") counts.lake += 1;
      if (neighbor.q === 0 && neighbor.r === 0 && context.isCapital) counts.palace += 1;
      if (tile.type === "river") counts.navigableRiver += 1;
      if (tile.type === "minor_river") counts.minorRiver += 1;
      if (tile.type === "vegetation") counts.vegetation += 1;
      if (!tile.isWonder) addBuildingNeighborFeatures(counts, tile.buildings, currentAge, 1, neighbor.q === 0 && neighbor.r === 0);
    }
    return counts;
  }

  function palaceAdjacencyYieldMap(currentAge) {
    if (!currentStrategyContext().isCapital) return emptyYieldMap();
    const palace = BUILDING_BY_NAME.get("Palace");
    return palace ? buildingAdjacencyYieldMap(palace, countNeighborFeatures(0, 0, currentAge)) : emptyYieldMap();
  }

  function palaceAdjacencyDeltaForTile(q, r, beforeRecords, afterRecords, currentAge) {
    if (!currentStrategyContext().isCapital || hexDistance(0, 0, q, r) !== 1) return emptyYieldMap();
    const before = activeRecordsFormQuarter(activeBuildingRecords(beforeRecords, currentAge));
    const after = activeRecordsFormQuarter(activeBuildingRecords(afterRecords, currentAge));
    if (before === after) return emptyYieldMap();
    const palace = BUILDING_BY_NAME.get("Palace");
    return palace ? buildingAdjacencyYieldMap(palace, { quarter: after ? 1 : -1 }) : emptyYieldMap();
  }

  function buildingAdjacencyYieldMap(building, neighborCounts) {
    const map = emptyYieldMap();
    if (!building || !Array.isArray(building.adjRules)) return map;
    const context = currentStrategyContext();
    const roles = buildingRoleSet(building);
    for (const rule of building.adjRules) {
      const field = ADJACENCY_SOURCE_FIELDS[rule.source];
      const disabled = context.disabledAdj.some(item => item.source === rule.source && roles.includes(item.role));
      if (field && rule.yield in map && !disabled) map[rule.yield] += (neighborCounts[field] || 0) * rule.value;
    }
    for (const rule of context.extraAdj) {
      const field = ADJACENCY_SOURCE_FIELDS[rule.source];
      if (!field || !strategyBuildingTargetMatches(building, rule.target, context)) continue;
      for (const item of strategyExtraYieldValues(building, rule.yield, rule.target)) {
        map[item.yield] += (neighborCounts[field] || 0) * rule.value * item.value;
      }
    }
    if (building.name === "Palace") {
      for (const rule of context.palaceBonus) {
        const field = ADJACENCY_SOURCE_FIELDS[rule.source];
        if (!field) continue;
        for (const [yieldName, value] of Object.entries(rule.yields)) {
          if (yieldName in map) map[yieldName] += (neighborCounts[field] || 0) * value;
        }
      }
    }
    return map;
  }

  function selfTerrainRuleMatches(rule, tileType) {
    return rule.source === "flat"
      ? tileType === "center" || FLAT_TILES.includes(tileType)
      : rule.source === tileType;
  }

  function strategySelfConditionMatches(condition, tile, neighborCounts, q = 0, r = 0) {
    const type = typeof tile === "string" ? tile : tile.type;
    if (condition === "any") return true;
    if (condition === "on_river") return type === "river";
    if (condition === "on_river_or_minor_river") return type === "river" || type === "minor_river";
    if (condition === "on_or_adj_coast") return type === "coast" || (neighborCounts.coast || 0) > 0;
    if (condition === "adj_coast") return (neighborCounts.coast || 0) > 0;
    if (condition === "not_on_or_adj_coast") return type !== "coast" && (neighborCounts.coast || 0) === 0;
    if (condition === "on_or_adj_lake") return type === "lake" || (neighborCounts.lake || 0) > 0;
    if (condition === "on_vegetation") return type === "vegetation";
    if (condition === "on_desert") return Boolean(typeof tile === "object" && tile.isDesert);
    if (condition === "adj_natural_wonder") return (neighborCounts.naturalWonder || 0) > 0;
    if (condition === "adj_mountain") return (neighborCounts.mountain || 0) > 0;
    if (condition === "adj_free_or_rural") {
      return getHexNeighbors(q, r).some(neighbor => {
        const candidate = getTileData(neighbor.q, neighbor.r);
        return hexDistance(0, 0, neighbor.q, neighbor.r) <= BUILD_RADIUS
          && !isUrbanConnectorTile(candidate)
          && !candidate.hasResource
          && ["empty", "minor_river", "rough", "vegetation"].includes(candidate.type);
      });
    }
    return false;
  }

  function buildingTerrainYieldMap(building, tile, neighborCounts, q = 0, r = 0, context = currentStrategyContext()) {
    const map = emptyYieldMap();
    if (!building) return map;
    for (const rule of building.selfTerrainRules || []) {
      const tileType = typeof tile === "string" ? tile : tile.type;
      if (selfTerrainRuleMatches(rule, tileType) && rule.yield in map) map[rule.yield] += rule.value;
    }
    if (typeof tile === "object" && neighborCounts) {
      for (const rule of context.selfTileBonus) {
        if ((rule.onlyCapital && !context.isCapital)
          || !strategyBuildingTargetMatches(building, rule.target, context)
          || !strategySelfConditionMatches(rule.condition, tile, neighborCounts, q, r)) continue;
        for (const [yieldName, value] of Object.entries(rule.yields)) {
          if (yieldName in map) map[yieldName] += value;
        }
      }
    }
    return map;
  }

  function buildingTerrainPlacementBonus(building, tileType) {
    if (!building || !Array.isArray(building.selfTerrainRules)) return 0;
    return building.selfTerrainRules.reduce((sum, rule) =>
      sum + (selfTerrainRuleMatches(rule, tileType) ? (rule.scoreValue || 0) : 0), 0);
  }

  function buildingAdjacencyOnNeighbors(building, neighborCounts, tile = "empty", q = 0, r = 0) {
    return sumYieldMap(buildingAdjacencyYieldMap(building, neighborCounts))
      + sumYieldMap(buildingTerrainYieldMap(building, tile, neighborCounts, q, r));
  }

  function quarterBonusYieldMap(records, q, r, currentAge, context = currentStrategyContext()) {
    const map = emptyYieldMap();
    const active = activeBuildingRecords(records, currentAge);
    if (!activeRecordsFormQuarter(active)) return map;
    const roles = new Set(active.flatMap(record => {
      const building = BUILDING_BY_NAME.get(record.name);
      return building ? buildingRoleSet(building) : [];
    }));
    const unique = isUniqueQuarterTile({ buildings: active }, currentAge);
    const neighbors = countNeighborFeatures(q, r, currentAge);
    const tile = getTileData(q, r);
    for (const rule of context.quarterBonus) {
      const roleMatches = rule.requiresRole === "any" || roles.has(rule.requiresRole);
      const condition = rule.condition || "any";
      const conditionMatches = condition === "any"
        || (condition === "any_capital" && context.isCapital)
        || (condition === "unique" && unique)
        || (condition === "on_or_adj_coast" && (tile.type === "coast" || neighbors.coast > 0))
        || (condition === "adj_natural_wonder" && neighbors.naturalWonder > 0);
      if (!roleMatches || !conditionMatches || (rule.onlyCapital && !context.isCapital)) continue;
      for (const [yieldName, value] of Object.entries(rule.yields)) {
        if (yieldName in map) map[yieldName] += value;
      }
    }
    return map;
  }

  function buildingAdjacencyDeltaForNeighbors(q, r, beforeRecords, afterRecords, currentAge) {
    let delta = 0;
    const context = currentStrategyContext();
    for (const neighbor of getHexNeighbors(q, r)) {
      const neighborTile = getTileData(neighbor.q, neighbor.r);
      if (neighborTile.isWonder) continue;
      const buildings = activeBuildingRecords(neighborTile.buildings, currentAge);
      if (!buildings.length) continue;
      const beforeCounts = countNeighborFeatures(neighbor.q, neighbor.r, currentAge);
      const afterCounts = { ...beforeCounts };
      const isPalaceTile = neighbor.q === 0 && neighbor.r === 0;
      addBuildingNeighborFeatures(afterCounts, beforeRecords, currentAge, -1, isPalaceTile);
      addBuildingNeighborFeatures(afterCounts, afterRecords, currentAge, 1, isPalaceTile);
      for (const record of buildings) {
        const neighborBuilding = BUILDING_BY_NAME.get(record.name);
        if (!neighborBuilding) continue;
        delta += weightedYieldTotal(buildingAdjacencyYieldMap(neighborBuilding, afterCounts), context)
          - weightedYieldTotal(buildingAdjacencyYieldMap(neighborBuilding, beforeCounts), context);
      }
    }
    return delta;
  }

  function activeSettlementBuildings(age) {
    const records = [];
    for (const { q, r } of allHexCoords()) {
      if (hexDistance(0, 0, q, r) > BUILD_RADIUS) continue;
      const tile = getTileData(q, r);
      if (tile.isWonder) continue;
      for (const record of activeBuildingRecords(tile.buildings, age)) records.push({ q, r, tile, record });
    }
    return records;
  }

  function calculateSettlementTacticalScore(age) {
    const placed = activeSettlementBuildings(age);
    let score = 0;
    const context = currentStrategyContext();
    const buildingsByTile = new Map();
    for (const { q, r, tile, record } of placed) {
      const building = BUILDING_BY_NAME.get(record.name);
      if (!building) continue;
      const distance = hexDistance(0, 0, q, r);
      const proximityWeight = distance === 0 ? 1 : Math.max(0.55, 1 - (distance - 1) * 0.15);
      const neighborCounts = countNeighborFeatures(q, r, age);
      const yields = emptyYieldMap();
      addYieldMaps(yields, buildingAdjacencyYieldMap(building, neighborCounts));
      addYieldMaps(yields, buildingTerrainYieldMap(building, tile, neighborCounts, q, r));
      const tileYield = weightedYieldTotal(yields, context) + buildingTerrainPlacementBonus(building, tile.type);
      score += (tileYield * 2.2 + (BUILD_RADIUS + 1 - distance) * 0.75) * proximityWeight;
      const key = `${q},${r}`;
      if (!buildingsByTile.has(key)) buildingsByTile.set(key, { q, r, records: [] });
      buildingsByTile.get(key).records.push(record);
    }
    score += weightedYieldTotal(palaceAdjacencyYieldMap(age), context) * 2.2;
    for (const { q, r, records } of buildingsByTile.values()) {
      const active = activeBuildingRecords(records, age);
      if (activeRecordsFormQuarter(active)) {
        const quarterYield = quarterBonusYieldMap(active, q, r, age, context);
        const proximityWeight = q === 0 && r === 0
          ? 1
          : Math.max(0.55, 1 - (hexDistance(0, 0, q, r) - 1) * 0.15);
        score += weightedYieldTotal(quarterYield, context) * 2.2 * proximityWeight;
      }
      if ((q !== 0 || r !== 0) && records.length >= 2) score += 4.5;
      if (isUniqueQuarterTile({ buildings: records }, age)) score += 8;
      if (context.specialistConcentration > 0) {
        const neighborCounts = countNeighborFeatures(q, r, age);
        const adjacency = active.reduce((sum, record) => {
          const building = BUILDING_BY_NAME.get(record.name);
          if (!building) return sum;
          const yields = emptyYieldMap();
          addYieldMaps(yields, buildingAdjacencyYieldMap(building, neighborCounts));
          addYieldMaps(yields, buildingTerrainYieldMap(building, getTileData(q, r), neighborCounts, q, r));
          return sum + weightedYieldTotal(yields, context);
        }, 0);
        let affinity = 1;
        if (context.coastalSpecialist && (neighborCounts.coast > 0 || getTileData(q, r).type === "coast")) affinity += 0.25;
        if (context.mountainSpecialist && neighborCounts.mountain > 0) affinity += 0.25;
        score += Math.max(0, adjacency) ** 2 * context.specialistConcentration * 0.12 * affinity;
      }
    }
    return score;
  }

  return {
    activeBuildingRecords,
    activeSettlementBuildings,
    activeRecordsFormQuarter,
    addBuildingNeighborFeatures,
    addYieldMaps,
    buildingAdjacencyDeltaForNeighbors,
    buildingAdjacencyOnNeighbors,
    buildingAdjacencyYieldMap,
    buildingTerrainPlacementBonus,
    buildingTerrainYieldMap,
    calculateSettlementTacticalScore,
    countNeighborFeatures,
    emptyYieldMap,
    palaceAdjacencyDeltaForTile,
    palaceAdjacencyYieldMap,
    quarterBonusYieldMap,
    strategyBuildingTargetMatches,
    strategyExtraYieldValues,
    strategySelfConditionMatches,
    sumYieldMap,
    weightedYieldTotal
  };
}

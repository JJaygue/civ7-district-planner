import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BUILDINGS,
  BUILDING_BY_NAME,
  ICON_ALIASES,
  canonicalBuildingName,
  getUniquePairFor
} from "../src/data/buildings.js";
import { allHexCoords, allUrbanConnectorsConnected, connectedUrbanTileKeys } from "../src/engine/hexGrid.js";
import { buildStrategyContext, mergePlacedNaturalWondersIntoStrategy, mergePlacedWondersIntoStrategy } from "../src/engine/strategyContext.js";
import {
  clearBuildingTile,
  clearDistrictsForEra,
  clearTerrainTile,
  createPlacementEngine,
  isUniqueQuarterTile,
  resetSettlementHexData
} from "../src/engine/placement.js";
import { createYieldEngine } from "../src/engine/yields.js";
import { autoPlaceCurrentEra, computeTilePotentialMap } from "../src/engine/autoPlace.js";
import { createPlannerStore } from "../src/state/store.js";
import { createBrushController } from "../src/ui/brushController.js";
import { SPECIAL_WONDER_SELECTION_PREFIX } from "../src/ui/plannerTools.js";
import { getMinorRiverAutoTile, RIVER_BASE_ANGLES } from "../src/ui/riverAutoTile.js";
import { NATURAL_WONDERS, NATURAL_WONDER_BY_ID } from "../src/data/naturalWonderCatalog.js";
import { resolveStrategyAsset } from "../src/ui/strategyIcons.js";
import {
  CIVILIZATIONS,
  STRATEGY_BUILT_WONDERS,
  STRATEGY_LEADERS,
  STRATEGY_NATURAL_WONDERS
} from "../src/data/strategyCatalog.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tiles = {};
const getTileData = (q, r) => tiles[`${q},${r}`] || {
  type: "empty",
  hasResource: false,
  resourceType: null,
  isDesert: false,
  isWonder: false,
  buildings: []
};
const context = () => buildStrategyContext({});
const yields = createYieldEngine({ getTileData, currentStrategyContext: context });
const placement = createPlacementEngine({
  getTileData,
  countNeighborFeatures: yields.countNeighborFeatures,
  activeRecordsFormQuarter: yields.activeRecordsFormQuarter,
  currentStrategyContext: context,
  findAllPlacedWonders: () => []
});
let checks = 0;
const setTile = (q, r, value) => { tiles[`${q},${r}`] = value; };
const building = name => {
  const found = BUILDING_BY_NAME.get(name);
  assert.ok(found, `catalog entry missing: ${name}`);
  return found;
};
const eraFixtures = {
  Antiquity: ["Academy","Altar","Amphitheater","Arena","Barracks","Bath","Blacksmith","Brickyard","Fishing Quay","Garden","Granary","Harbor","Library","Lighthouse","Market","Monument","Saw Pit","Villa","Basilica","Temple of Jupiter"],
  Exploration: ["Armorer","Bank","Bazaar","Dungeon","Gristmill","Guildhall","Hospital","Inn","Kiln","Menagerie","Observatory","Pavilion","Sawmill","Shipyard","Stonecutter","Temple","University","Wharf","Mosque","Madrasa"],
  Modern: ["Aerodrome","Cannery","City Park","Department Store","Factory","Grocer","Ironworks","Laboratory","Launch Pad","Military Academy","Museum","Opera House","Port","Radio Station","Rail Station","Schoolhouse","Stock Exchange","Tenement","Railyard","Steel Mill"]
};
const check = async (name, action) => {
  for (const key of Object.keys(tiles)) delete tiles[key];
  await action();
  checks++;
  console.log(`PASS ${name}`);
};

await check("catalog and module imports", () => {
  assert.ok(BUILDINGS.length > 100);
  assert.equal(BUILDING_BY_NAME.get("Cothon").placement.req, "coast");
  assert.equal(canonicalBuildingName("Parthenon (Coligny Quinquennium)"), "Nemeton");
  assert.equal(BUILDING_BY_NAME.get("Harbor").bridgeEligible, false);
  assert.equal(BUILDING_BY_NAME.get("Granary").bridgeEligible, true);
});

await check("minor river sprite edge calibration aligns line, branch, and navigable mouths", () => {
  assert.deepEqual(RIVER_BASE_ANGLES, { line: 0, branch: 0, intoNavigable: 0 });
  setTile(0, 0, { ...getTileData(0, 0), type: "minor_river" });
  assert.deepEqual(getMinorRiverAutoTile(0, 0, getTileData), {
    variant: "line",
    asset: "assets/terrain/river_line.webp",
    angle: RIVER_BASE_ANGLES.line
  });

  setTile(0, 1, { ...getTileData(0, 1), type: "minor_river" });
  assert.equal(getMinorRiverAutoTile(0, 0, getTileData).angle, 60);

  setTile(0, 1, { ...getTileData(0, 1), type: "empty" });
  setTile(1, 0, { ...getTileData(1, 0), type: "river" });
  assert.deepEqual(getMinorRiverAutoTile(0, 0, getTileData), {
    variant: "intoNavigable",
    asset: "assets/terrain/river_into_navigable.webp",
    angle: 0
  });

  setTile(1, 0, { ...getTileData(1, 0), type: "empty" });
  for (const [q, r] of [[1, -1], [-1, 0], [0, 1]]) {
    setTile(q, r, { ...getTileData(q, r), type: "minor_river" });
  }
  assert.deepEqual(getMinorRiverAutoTile(0, 0, getTileData), {
    variant: "branch",
    asset: "assets/terrain/river_branch.webp",
    angle: 60
  });
  for(const [q,r] of [[1,-1],[-1,0],[0,1]])setTile(q,r,{...getTileData(q,r),type:"empty"});
  for(const [q,r] of [[1,0],[0,-1],[-1,1]])setTile(q,r,{...getTileData(q,r),type:"minor_river"});
  assert.equal(getMinorRiverAutoTile(0,0,getTileData).angle,0);
});

await check("Natural Wonder sprites have a catalog entry and strategy effects map to real tiles", async () => {
  const assetNames = new Set((await readdir(path.join(root, "assets", "naturalwonders")))
    .filter(name => name.endsWith(".webp")).map(name => name.slice(0, -5)));
  assert.equal(NATURAL_WONDERS.length, assetNames.size);
  NATURAL_WONDERS.filter(wonder => wonder.id).forEach(wonder => {
    assert.ok(assetNames.has(wonder.id), `natural wonder sprite missing: ${wonder.id}`);
  });
  assert.equal(NATURAL_WONDER_BY_ID.get("iguazu_falls").strategyWonder, "Iguazu");
});

await check("lake is not coast adjacency; Fishing Quay and Harbor place on lake", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "lake" });
  const counts = yields.countNeighborFeatures(0, 0, "Antiquity");
  assert.equal(counts.coast, 0);
  assert.equal(counts.lake, 1);
  for (const name of ["Fishing Quay", "Harbor"]) {
    assert.equal(placement.canPlaceBuildingOnHex(1, 0, building(name), "Antiquity").ok, true);
  }
});

await check("Cothon receives coast, river, and built-wonder Production", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "coast" });
  setTile(0, 1, { ...getTileData(0, 1), type: "river" });
  setTile(-1, 1, { ...getTileData(-1, 1), isWonder: true });
  const counts = yields.countNeighborFeatures(0, 0, "Antiquity");
  assert.equal(yields.buildingAdjacencyYieldMap(building("Cothon"), counts).Production, 3);
});

await check("Mosque receives Culture and Happiness from opposite building roles", () => {
  const happiness = BUILDINGS.find(item => item.age === "Exploration" && item.types.includes("Happiness"));
  const culture = BUILDINGS.find(item => item.age === "Exploration" && item.types.includes("Culture"));
  assert.ok(happiness && culture);
  setTile(1, 0, { ...getTileData(1, 0), buildings: [{ name: happiness.name, age: "Exploration" }] });
  setTile(0, 1, { ...getTileData(0, 1), buildings: [{ name: culture.name, age: "Exploration" }] });
  const counts = yields.countNeighborFeatures(0, 0, "Exploration");
  const result = yields.buildingAdjacencyYieldMap(building("Mosque"), counts);
  assert.equal(result.Culture, 1);
  assert.equal(result.Happiness, 1);
});

await check("Cannery distinguishes Fish from generic resources", () => {
  assert.deepEqual(BUILDINGS.filter(item => item.adjRules.some(rule => rule.source === "fish"))
    .map(item => item.name), ["Cannery"]);
  setTile(1, 0, { ...getTileData(1, 0), type: "empty", hasResource: true, resourceType: "fish" });
  let counts = yields.countNeighborFeatures(0, 0, "Modern");
  assert.equal(counts.resource, 1);
  assert.equal(counts.fish, 1);
  assert.equal(yields.buildingAdjacencyYieldMap(building("Cannery"), counts).Food, 1);
  const genericResourceBuilding = BUILDINGS.find(item => item.adjRules.some(rule => rule.source === "resource"));
  assert.ok(genericResourceBuilding);
  assert.ok(yields.buildingAdjacencyYieldMap(genericResourceBuilding, counts)
    [genericResourceBuilding.adjRules.find(rule => rule.source === "resource").yield] > 0);
  setTile(1, 0, { ...getTileData(1, 0), type: "empty", hasResource: true, resourceType: "generic" });
  counts = yields.countNeighborFeatures(0, 0, "Modern");
  assert.equal(yields.buildingAdjacencyYieldMap(building("Cannery"), counts).Food, 0);
  assert.equal(counts.resource, 1);
  assert.equal(counts.fish, 0);
});

await check("Mastaba receives Gold from adjacent Desert", () => {
  setTile(1, 0, { ...getTileData(1, 0), isDesert: true });
  const counts = yields.countNeighborFeatures(0, 0, "Antiquity");
  assert.equal(yields.buildingAdjacencyYieldMap(building("Mastaba"), counts).Gold, 1);
});

await check("Unique Quarter pairs and own-terrain rules remain declarative", () => {
  for (const [member, partner] of [["K'uh Nah", "Jalaw"], ["Langi", "Vaikaukau"]]) {
    const pair = getUniquePairFor(member);
    assert.ok(pair);
    assert.equal(pair.partner.name, partner);
    assert.equal(pair.partner.uniquePairId, pair.building.uniquePairId);
  }
  assert.ok(building("Motte").selfTerrainRules.some(rule => rule.source === "rough" && rule.value === 4));
  assert.ok(building("K'uh Nah").selfTerrainRules.some(rule => rule.source === "vegetation" && rule.value === 2));
  assert.ok(building("Citadel").selfTerrainRules.some(rule => rule.source === "flat" && rule.value === 2));
  assert.equal(building("Parthenon (Agoge)").name, "Parthenon (Agoge)");
});

await check("AUTO-PLACE potential map imports real engine rules", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "coast" });
  const potential = computeTilePotentialMap({ tiles, era: "Antiquity", buildings: [building("Market")], strategyContext: context(), isCapital: false });
  assert.equal(potential.size, 36);
  assert.ok(potential.get("2,0").opportunityCost > 0);
});

await check("lake is not Coast for Market or Bath", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "lake" });
  const counts = yields.countNeighborFeatures(0, 0, "Antiquity");
  for (const name of ["Market", "Bath"]) {
    assert.equal(yields.buildingAdjacencyYieldMap(building(name), counts).Gold + yields.buildingAdjacencyYieldMap(building(name), counts).Food, 0);
  }
});

await check("Cothon gives exactly one Production per Coast, River, or wonder", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "coast" });
  setTile(0, 1, { ...getTileData(0, 1), type: "river" });
  setTile(-1, 1, { ...getTileData(-1, 1), isWonder: true });
  const result = yields.buildingAdjacencyYieldMap(building("Cothon"), yields.countNeighborFeatures(0, 0, "Antiquity"));
  assert.equal(result.Production, 3);
});

await check("Motte, K'uh Nah, Citadel, and Parthenon own-terrain bonuses remain declarative", () => {
  assert.ok(building("Motte").selfTerrainRules.some(rule => rule.source === "rough" && rule.value === 4));
  assert.ok(building("K'uh Nah").selfTerrainRules.some(rule => rule.source === "vegetation" && rule.value === 2));
  assert.ok(building("Citadel").selfTerrainRules.some(rule => rule.source === "flat" && rule.value === 2));
  assert.ok(building("Parthenon (Agoge)").selfTerrainRules.some(rule => rule.source === "rough" && rule.value === 2));
});

await check("Maya and Tonga Unique pairs remain atomic and are recognized as Unique Quarters", () => {
  for (const [firstName, partnerName] of [["Jalaw", "K'uh Nah"], ["Langi", "Vaikaukau"]]) {
    const pair = getUniquePairFor(firstName);
    assert.ok(pair);
    assert.equal(pair.partner.name, partnerName);
    assert.equal(isUniqueQuarterTile({
      buildings: [
        { name: firstName, age: "Antiquity" },
        { name: partnerName, age: "Antiquity" }
      ]
    }, "Antiquity"), true);
  }
});

await check("Harbor is not a terrestrial bridge", () => {
  assert.equal(building("Harbor").bridgeEligible, false);
  assert.equal(building("Granary").bridgeEligible, true);
});

await check("AUTO-PLACE consumes explicit snapshots without mutating input", () => {
  const inputTiles = {
    "0,0": { type: "center", hasResource: false, buildings: [], specialists: 0 },
    "1,0": { type: "empty", hasResource: false, buildings: [], specialists: 0 },
    "0,1": { type: "empty", hasResource: false, buildings: [], specialists: 0 }
  };
  const original = structuredClone(inputTiles);
  const result = autoPlaceCurrentEra({
    tiles: inputTiles,
    era: "Antiquity",
    buildings: [building("Library"), building("Granary")],
    strategyContext: context(),
    isCapital: false
  });
  assert.ok(result.success);
  assert.deepEqual(inputTiles, original);
  assert.ok(result.placedNames.length > 0);
  assert.notDeepEqual(result.tiles, inputTiles);
  const second = autoPlaceCurrentEra({
    tiles: result.tiles,
    era: "Antiquity",
    buildings: [building("Library"), building("Granary")],
    strategyContext: context(),
    isCapital: false
  });
  assert.deepEqual(second.tiles, result.tiles);
});

await check("neutral 20-building era fixtures match tracked monolith scores and layouts", () => {
  const expected = {
    Antiquity: { score: 138.095, placed: 16, wonders: 3 },
    Exploration: { score: 149.095, placed: 16, wonders: 3 },
    Modern: { score: 132.93, placed: 19, wonders: 3 }
  };
  for (const era of ["Antiquity", "Exploration", "Modern"]) {
    const inputTiles = {
      "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 }
    };
    const selected = eraFixtures[era].map(name => building(name));
    const start = performance.now();
    const result = autoPlaceCurrentEra({
      tiles: inputTiles,
      era,
      buildings: selected,
      strategyContext: context(),
      isCapital: true
    });
    const elapsed = performance.now() - start;
    const getTile = (q, r) => result.tiles[`${q},${r}`] || {
      type: "empty",
      hasResource: false,
      resourceType: null,
      isDesert: false,
      isWonder: false,
      buildings: [],
      specialists: 0
    };
    const eraYields = createYieldEngine({ getTileData: getTile, currentStrategyContext: context });
    const placed = Object.values(result.tiles).reduce((sum, tile) => sum + (tile.buildings || []).length, 0);
    const wonders = Object.values(result.tiles).filter(tile => tile.isWonder).length;
    assert.equal(result.success, true);
    assert.equal(placed, expected[era].placed);
    assert.equal(wonders, expected[era].wonders);
    assert.ok(Math.abs(eraYields.calculateSettlementTacticalScore(era) - expected[era].score) < 1e-9);
    assert.ok(elapsed < 200, `${era} AUTO-PLACE exceeded 200 ms: ${elapsed}`);
    const second = autoPlaceCurrentEra({
      tiles: result.tiles,
      era,
      buildings: selected,
      strategyContext: context(),
      isCapital: true
    });
    assert.deepEqual(second.tiles, result.tiles);
  }
});

await check("AUTO-PLACE places a Wonder for already placed per-Wonder beneficiaries", () => {
  const result = autoPlaceCurrentEra({
    tiles: {
      "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 },
      "1,0": { type: "empty", hasResource: false, buildings: [{ name: "Academy", age: "Antiquity", isAgeless: false, singleSlot: false }], specialists: 0 }
    },
    era: "Antiquity",
    buildings: [building("Academy")],
    strategyContext: context(),
    isCapital: true
  });
  assert.equal(result.success, true);
  assert.equal(result.autoWondersPlaced, 1);
  assert.equal(Object.values(result.tiles).filter(tile => tile.isWonder).length, 1);
});

await check("AUTO-PLACE ignores future Wonder potential on incompatible neighbor terrain", () => {
  const tiles = {
    "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 }
  };
  for (const { q, r } of allHexCoords()) {
    if (q === 0 && r === 0) continue;
    tiles[`${q},${r}`] = { type: "mountain", hasResource: false, buildings: [], specialists: 0 };
  }
  tiles["0,1"] = { type: "empty", hasResource: false, buildings: [], specialists: 0 };
  tiles["1,0"] = { type: "lake", hasResource: false, buildings: [], specialists: 0 };
  const result = autoPlaceCurrentEra({
    tiles,
    era: "Antiquity",
    buildings: [building("Cothon")],
    strategyContext: context(),
    isCapital: true
  });
  assert.equal(Object.values(result.tiles).filter(tile => tile.isWonder).length, 0);
});

await check("null-icon catalog entries use confirmed sprites or retain their SVG fallback", async () => {
  const assetNames = new Set(await readdir(path.join(root, "assets", "buildings")));
  for (const name of ["Ancient Bridge", "Ancient Walls", "City Hall", "Medieval Bridge", "Medieval Walls", "Modern Bridge"]) {
    assert.equal(BUILDING_BY_NAME.get(name).icon, null);
  }
  assert.deepEqual(
    Object.fromEntries(["Ancient Bridge", "Ancient Walls", "Medieval Bridge", "Medieval Walls", "Modern Bridge"]
      .map(name => [name, ICON_ALIASES[name]])),
    {
      "Ancient Bridge": "ancient_bridge",
      "Ancient Walls": "ancient_walls",
      "Medieval Bridge": "medieval_bridge",
      "Medieval Walls": "medieval_walls",
      "Modern Bridge": "modern_bridge"
    }
  );
  assert.equal(ICON_ALIASES.Nemeton, null);
  assert.deepEqual(BUILDINGS.filter(entry => entry.icon === null && !ICON_ALIASES[entry.name])
    .map(entry => entry.name), ["City Hall"]);
  for (const entry of BUILDINGS) {
    if (ICON_ALIASES[entry.name] === null || (entry.icon === null && !ICON_ALIASES[entry.name])) continue;
    const slug = ICON_ALIASES[entry.name] || entry.name.toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    assert.ok(assetNames.has(`${slug}.webp`), `${entry.name} references missing sprite ${slug}.webp`);
  }
});

await check("strategy icon aliases resolve to exact WebP files or the sole missing-civ fallback", async () => {
  const groups = [
    ["leader", STRATEGY_LEADERS.map(item => item.name)],
    ["civilization", Object.values(CIVILIZATIONS).flat()],
    ["wonder", STRATEGY_BUILT_WONDERS.map(item => item.name)],
    ["naturalWonder", Object.keys(STRATEGY_NATURAL_WONDERS)]
  ];
  for (const [kind, names] of groups) {
    for (const name of names) {
      const asset = resolveStrategyAsset(kind, name);
      if (!asset) {
        assert.equal(kind, "civilization");
        assert.equal(name, "Norman");
        continue;
      }
      const [assetRoot, directory, filename] = asset.split("/");
      const files = new Set(await readdir(path.join(root, assetRoot, directory)));
      assert.ok(files.has(filename), `${name} references missing or mis-cased sprite ${asset}`);
    }
  }
  assert.equal(resolveStrategyAsset("civilization", "Heian Japan"), resolveStrategyAsset("civilization", "Heian"));
  assert.equal(resolveStrategyAsset("civilization", "Babylonian"), "assets/civs/babylon.webp");
  assert.equal(resolveStrategyAsset("leader", "Ashoka (Conquistador)"), "assets/leaders/ashoka_world_conqueror.webp");
  assert.ok(STRATEGY_BUILT_WONDERS.every(wonder => ["Antiquity", "Exploration", "Modern"].includes(wonder.era)));
  assert.deepEqual(
    Object.fromEntries([...new Set(STRATEGY_BUILT_WONDERS.map(wonder => wonder.era))]
      .map(era => [era, STRATEGY_BUILT_WONDERS.filter(wonder => wonder.era === era).length])),
    { Antiquity: 4, Exploration: 4, Modern: 1 }
  );
});

await check("AUTO-PLACE opportunity-cost map favors cheap bridge terrain over premium adjacent terrain", () => {
  setTile(1, 0, { ...getTileData(1, 0), type: "empty" });
  setTile(0, 1, { ...getTileData(0, 1), type: "empty" });
  setTile(1, 1, { ...getTileData(1, 1), type: "mountain" });
  setTile(-1, 2, { ...getTileData(-1, 2), type: "mountain" });
  setTile(2, -1, { ...getTileData(2, -1), type: "empty", hasResource: true });
  const potential = computeTilePotentialMap({
    tiles,
    era: "Antiquity",
    buildings: [building("Amphitheater")],
    strategyContext: context(),
    isCapital: true
  });
  assert.ok(potential.get("1,0").opportunityCost < potential.get("0,1").opportunityCost);
});

await check("AUTO-PLACE wonders stay off coast and retain 100 percent urban connectivity", () => {
  const selected = eraFixtures.Antiquity.map(name => building(name));
  const result = autoPlaceCurrentEra({
    tiles: { "0,0": { type: "center", hasResource: false, buildings: [], specialists: 0 } },
    era: "Antiquity",
    buildings: selected,
    strategyContext: context(),
    isCapital: true
  });
  const wonders = Object.entries(result.tiles).filter(([, tile]) => tile.isWonder);
  assert.equal(wonders.length, 3);
  assert.ok(wonders.every(([, tile]) => tile.type !== "coast"));
  assert.equal(allUrbanConnectorsConnected(result.tiles), true);
});

await check("multi-era overbuild preserves specialists and only replaces obsolete occupants", () => {
  const tile = {
    type: "empty",
    hasResource: false,
    buildings: [{ name: "Library", age: "Antiquity", isAgeless: false, singleSlot: false }],
    specialists: 3
  };
  const result = placement.resolveBuildingPlacementOnTile(
    1, 0, tile, building("Madrasa"), "Exploration",
    placement.canPlaceBuildingOnHex(1, 0, building("Madrasa"), "Exploration")
  );
  assert.equal(result.ok, true);
  assert.equal(result.mode, "overbuild");
  assert.equal(tile.specialists, 3);
});

await check("Palace Quarter adjacency excludes obsolete buildings", () => {
  setTile(1, 0, {
    ...getTileData(1, 0),
    buildings: [
      { name: "Library", age: "Antiquity" },
      { name: "Amphitheater", age: "Antiquity" }
    ]
  });
  let result = yields.palaceAdjacencyYieldMap("Antiquity");
  assert.equal(result.Science, 1);
  assert.equal(result.Culture, 1);
  result = yields.palaceAdjacencyYieldMap("Exploration");
  assert.equal(result.Science, 0);
  assert.equal(result.Culture, 0);
});

await check("Palace active Quarter and single-slot roles award Science and Culture", () => {
  setTile(1, 0, {
    ...getTileData(1, 0),
    buildings: [{ name: "Rail Station", age: "Modern" }]
  });
  let result = yields.palaceAdjacencyYieldMap("Modern");
  assert.equal(result.Science, 1);
  assert.equal(result.Culture, 1);
  setTile(1, 0, {
    ...getTileData(1, 0),
    buildings: [{ name: "Library", age: "Antiquity" }]
  });
  result = yields.palaceAdjacencyYieldMap("Modern");
  assert.equal(result.Science, 0);
  assert.equal(result.Culture, 0);
});

await check("Nemeton migration alias and self-terrain rule are preserved", () => {
  assert.equal(canonicalBuildingName("Parthenon (Coligny Quinquennium)"), "Nemeton");
  assert.ok(building("Parthenon (Agoge)").selfTerrainRules.some(rule => rule.source === "rough"));
});

await check("planner store persists multi-settlement hex data and global strategy", () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, value)
  };
  const store = createPlannerStore({ storage });
  store.state.era = "Exploration";
  store.state.strategy = { ...store.state.strategy, focus: "Science", isCapital: false };
  store.setTileData(1, 0, { type: "empty", hasResource: false, buildings: [{ name: "Madrasa", age: "Exploration" }], specialists: 2 });
  store.setTileData(2, 0, { type: "empty", hasResource: false, isWonder: true, wonderId: "colosseum", placedAge: "Antiquity" });
  assert.equal(store.saveState(), true);
  const payload = JSON.parse(values.get("civ7_district_planner_v2"));
  assert.ok(Array.isArray(payload.settlements));
  assert.equal(payload.settlements[0].hexData["1,0"].buildings[0].name, "Madrasa");
  assert.equal(payload.settlements[0].hexData["2,0"].wonderId, "colosseum");
  assert.equal(payload.strategy.focus, "Science");
  assert.equal(Object.hasOwn(payload.strategy, "isCapital"), false);
  assert.equal(Object.hasOwn(store.state.strategy, "isCapital"), false);
  const restored = createPlannerStore({ storage });
  restored.loadState();
  assert.equal(restored.state.era, "Exploration");
  assert.equal(restored.state.strategy.focus, "Science");
  assert.equal(restored.getTileData(1, 0).specialists, 2);
  assert.equal(restored.getTileData(2, 0).wonderId, "colosseum");
  const snapshot = restored.snapshot();
  restored.resetActiveSettlement();
  restored.restoreSnapshot(snapshot);
  assert.equal(restored.getTileData(1, 0).buildings[0].name, "Madrasa");
});

await check("legacy single-map payload migrates into a capital settlement", () => {
  const values = new Map([["civ7_district_planner_v2", JSON.stringify({
    tiles: {
      "0,0": { type: "center", hasResource: false, buildings: [], specialists: 0 },
      "1,0": { type: "coast", hasResource: false, buildings: [] }
    },
    era: "Antiquity",
    strategy: {}
  })]]);
  const store = createPlannerStore({ storage: { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) } });
  store.loadState();
  assert.equal(store.state.settlements.length, 1);
  assert.equal(store.activeSettlement().name, "Capital");
  assert.equal(store.activeSettlement().isCapital, true);
  assert.equal(store.activeSettlement().hexData["1,0"].type, "coast");
  const saved = JSON.parse(values.get("civ7_district_planner_v2"));
  assert.ok(Array.isArray(saved.settlements));
  assert.equal(saved.settlements[0].hexData["1,0"].type, "coast");
  const objectFormat = new Map([["civ7_district_planner_v2", JSON.stringify({
    settlements: {
      "capital-1": { id: "capital-1", name: "Legacy Capital", tiles: { "0,0": { type: "center", buildings: [] } } },
      "frontier-2": { id: "frontier-2", name: "Legacy City", tiles: { "0,0": { type: "center", buildings: [] } } }
    },
    activeSettlementId: "frontier-2",
    strategy: { isCapital: false }
  })]]);
  const objectStore = createPlannerStore({
    storage: { getItem: key => objectFormat.get(key) || null, setItem: (key, value) => objectFormat.set(key, value) }
  });
  objectStore.loadState();
  assert.ok(Array.isArray(JSON.parse(objectFormat.get("civ7_district_planner_v2")).settlements));
  assert.equal(objectStore.state.settlements.filter(settlement => settlement.isCapital).length, 1);
  assert.equal(objectStore.state.settlements.find(settlement => settlement.id === "capital-1").isCapital, true);
  assert.equal(objectStore.state.activeSettlementId, "frontier-2");
});

await check("settlement selection isolates maps and capital role stays unique", () => {
  const store = createPlannerStore({ storage: { getItem: () => null, setItem: () => {} } });
  const capitalId = store.activeSettlement().id;
  const cityId = store.addSettlement();
  const city = store.activeSettlement();
  assert.equal(city.name, "City 3");
  assert.equal(city.isCapital, false);
  assert.equal(city.hexData["0,0"].type, "center");
  store.setTileData(1, 0, { type: "mountain", hasResource: false, buildings: [] });
  assert.equal(store.selectSettlement(capitalId), true);
  store.setTileData(1, 0, { type: "coast", hasResource: false, buildings: [] });
  store.state.selectedHexKey = "1,0";
  assert.equal(store.selectSettlement(cityId), true);
  assert.equal(store.getTileData(1, 0).type, "mountain");
  assert.equal(store.state.selectedHexKey, "0,0");
  assert.equal(store.selectSettlement(capitalId), true);
  assert.equal(store.state.selectedHexKey, "1,0");
  assert.equal(store.selectSettlement(cityId), true);
  assert.equal(store.setCapitalSettlement(cityId), true);
  assert.equal(store.activeSettlement().isCapital, true);
  assert.equal(store.state.settlements.filter(settlement => settlement.isCapital).length, 1);
  assert.equal(store.state.settlements.find(settlement => settlement.id === capitalId).isCapital, false);
  assert.equal(store.deleteSettlement(capitalId), true);
  assert.equal(store.deleteSettlement(cityId), true);
  assert.equal(store.deleteSettlement("frontier-2"), false);
  assert.equal(store.state.settlements.length, 1);
  assert.equal(store.activeSettlement().isCapital, true);
});

await check("CLEAR building preserves terrain and CLEAR terrain rejects occupied tiles", () => {
  const buildingTile = {
    type: "coast",
    hasResource: true,
    resourceType: "fish",
    isDesert: true,
    buildings: [{ name: "Harbor", age: "Antiquity" }],
    specialists: 2
  };
  const clearedBuilding = clearBuildingTile(1, 0, buildingTile);
  assert.equal(clearedBuilding.ok, true);
  assert.equal(clearedBuilding.tile.type, "coast");
  assert.equal(clearedBuilding.tile.hasResource, true);
  assert.equal(clearedBuilding.tile.resourceType, "fish");
  assert.equal(clearedBuilding.tile.isDesert, true);
  assert.deepEqual(clearedBuilding.tile.buildings, []);
  assert.equal(clearTerrainTile(1, 0, buildingTile).ok, false);
  assert.equal(clearTerrainTile(1, 0, { type: "empty", improvements: ["Farm"] }).ok, false);
  const clearedNaturalWonder = clearTerrainTile(1, 0, {
    type: "wonder", naturalWonderId: "uluru", buildings: [], hasResource: false
  });
  assert.equal(clearedNaturalWonder.ok, true);
  assert.deepEqual(clearedNaturalWonder.tile, {
    type: "empty", hasResource: false, resourceType: null, isDesert: false,
    buildings: [], isWonder: false, specialists: 0
  });
  assert.equal(clearTerrainTile(0, 0, { type: "center", buildings: [] }).ok, false);
  const clearedTerrain = clearTerrainTile(1, 0, { type: "vegetation", hasResource: true, isDesert: true, buildings: [] });
  assert.equal(clearedTerrain.ok, true);
  assert.equal(clearedTerrain.tile.type, "empty");
  assert.equal(clearedTerrain.tile.hasResource, false);
  assert.equal(clearedTerrain.tile.isDesert, false);
});

await check("CLEAR TERRAIN removes a natural wonder and its mapped strategy effect", () => {
  const values=new Map();
  const storage = {
    getItem:key=>values.get(key)||null,
    setItem:(key,value)=>values.set(key,value)
  };
  const store = createPlannerStore({ storage });
  const state = store.state;
  const brush = createBrushController({
    state,
    BLOCKED_DISTRICT_TYPES: new Set(["center", "mountain", "wonder"]),
    getTileData: store.getTileData,
    setTileData: store.setTileData,
    clearTerrainTile,
    clearBuildingTile,
    isBuildingsMode: () => false
  });
  state.activeBrush = "wonder";
  brush.applyBrushToHex(1, 0);
  store.setTileData(1, 0, { type: "wonder", naturalWonderId: "iguazu_falls" });
  assert.equal(store.getTileData(1, 0).naturalWonderId, "iguazu_falls");
  const restored=createPlannerStore({storage});
  restored.loadState();
  assert.equal(restored.getTileData(1, 0).naturalWonderId,"iguazu_falls");

  const withWonder = buildStrategyContext(mergePlacedNaturalWondersIntoStrategy(
    state.strategy, store.activeSettlement().hexData
  ));
  assert.ok(withWonder.extraAdj.some(rule =>
    rule.source === "natural_wonder" && rule.yield === "Production" && rule.value === 2
  ));

  state.activeBrush = "clear";
  brush.applyBrushToHex(1, 0);
  assert.equal(store.getTileData(1, 0).type, "empty");
  assert.equal(store.getTileData(1, 0).naturalWonderId || null, null);
  const withoutWonder = buildStrategyContext(mergePlacedNaturalWondersIntoStrategy(
    state.strategy, store.activeSettlement().hexData
  ));
  assert.equal(withoutWonder.extraAdj.some(rule => rule.source === "natural_wonder"), false);

  store.setTileData(1,0,{type:"wonder",naturalWonderId:"iguazu_falls"});
  store.resetActiveSettlement();
  const afterReset=buildStrategyContext(mergePlacedNaturalWondersIntoStrategy(
    state.strategy,store.activeSettlement().hexData
  ));
  assert.equal(afterReset.extraAdj.some(rule=>rule.source==="natural_wonder"),false);
});

await check("RESET replaces only the active map with its center", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  const store = createPlannerStore({ storage });
  const capitalId = store.activeSettlement().id;
  store.setTileData(1, 0, { type: "coast", hasResource: true, buildings: [{ name: "Library", age: "Antiquity" }] });
  const cityId = store.addSettlement();
  store.setTileData(2, 0, { type: "river", hasResource: false, isWonder: true, placedAge: "Antiquity", specialists: 0 });
  store.state.strategy = { ...store.state.strategy, leader: "Ada Lovelace" };
  assert.equal(store.resetActiveSettlement(), true);
  assert.deepEqual(Object.keys(store.activeSettlement().hexData), ["0,0"]);
  assert.deepEqual(store.activeSettlement().hexData, resetSettlementHexData());
  assert.equal(store.activeSettlement().isCapital, false);
  assert.equal(store.state.strategy.leader, "Ada Lovelace");
  assert.equal(store.selectSettlement(capitalId), true);
  assert.equal(store.getTileData(1, 0).type, "coast");
  assert.equal(store.selectSettlement(cityId), true);
  assert.equal(store.activeSettlement().hexData["2,0"], undefined);
});

await check("special wonder placement activates one local effect and CLEAR/RESET remove it", () => {
  const storage = { getItem: () => null, setItem: () => {} };
  const store = createPlannerStore({ storage });
  const state = store.state;
  state.activeBrush = "district";
  state.activeBuildingName = SPECIAL_WONDER_SELECTION_PREFIX + "colosseum";
  store.setTileData(0, 1, {
    type: "empty",
    hasResource: false,
    buildings: [
      { name: "Library", age: "Antiquity" },
      { name: "Amphitheater", age: "Antiquity" }
    ]
  });
  const getPlaced = id => Object.entries(store.activeSettlement().hexData)
    .map(([key, tile]) => {
      const [q, r] = key.split(",").map(Number);
      return { key, tile, q, r };
    })
    .find(item => item.tile.isWonder && item.tile.wonderId === id) || null;
  const findAll = () => Object.entries(store.activeSettlement().hexData)
    .filter(([, tile]) => tile.isWonder)
    .map(([key, tile]) => {
      const [q, r] = key.split(",").map(Number);
      return { key, q, r, tile };
    });
  const strategyContext = () => buildStrategyContext(
    mergePlacedWondersIntoStrategy(state.strategy, store.activeSettlement().hexData)
  );
  const localYields = createYieldEngine({
    getTileData: store.getTileData,
    currentStrategyContext: strategyContext
  });
  const quarter = store.getTileData(0, 1).buildings;
  const brush = createBrushController({
    state,
    domRefs: { get: () => null },
    BLOCKED_DISTRICT_TYPES: new Set(["center", "mountain", "wonder"]),
    getTileData: store.getTileData,
    setTileData: store.setTileData,
    activeEra: () => state.era,
    findBuildingPosition: () => null,
    findSpecialWonderPosition: id => getPlaced(id),
    resolveBuildingPlacementOnTile: () => ({ ok: false }),
    canPlaceBuildingOnHex: () => ({ ok: false }),
    findAllPlacedWonders: findAll,
    displayBuildingName: name => name,
    renderHexMap: () => {},
    refreshClustersOnly: () => {},
    renderInspector: () => {},
    clearBuildingTile,
    clearTerrainTile,
    isBuildingsMode: () => true,
    evaluateHexForWonder: (q, r) => {
      const tile = store.getTileData(q, r);
      const distance = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      const valid = distance > 0 && distance <= 3
        && !tile.isWonder && !tile.hasResource && tile.buildings.length === 0
        && !["mountain", "wonder", "coast", "lake", "river"].includes(tile.type);
      return { valid, reason: valid ? "" : "CANNOT PLACE BUILT WONDER ON THIS TILE." };
    }
  });
  assert.equal(localYields.quarterBonusYieldMap(quarter, 0, 1, "Antiquity").Happiness, 0);
  brush.applyBrushToHex(1, 0);
  assert.equal(store.getTileData(1, 0).isWonder, true);
  assert.equal(store.getTileData(1, 0).wonderId, "colosseum");
  assert.equal(store.getTileData(1, 0).placedAge, "Antiquity");
  assert.equal(localYields.quarterBonusYieldMap(quarter, 0, 1, "Antiquity").Happiness, 2);
  brush.applyBrushToHex(2, 0);
  assert.equal(store.getTileData(2, 0).isWonder, false);
  assert.match(state.placementNotice, /ALREADY ON MAP/);

  state.strategy = { ...state.strategy, builtWonders: ["colosseum"] };
  const merged = mergePlacedWondersIntoStrategy(state.strategy, store.activeSettlement().hexData);
  assert.deepEqual(merged.builtWonders, ["colosseum"]);
  assert.equal(localYields.quarterBonusYieldMap(quarter, 0, 1, "Antiquity").Happiness, 2);

  state.strategy = { ...state.strategy, builtWonders: [] };
  state.activeBrush = "clear";
  brush.applyBrushToHex(1, 0);
  assert.equal(store.getTileData(1, 0).isWonder, false);
  assert.equal(mergePlacedWondersIntoStrategy(state.strategy, store.activeSettlement().hexData).builtWonders.length, 0);
  assert.equal(localYields.quarterBonusYieldMap(quarter, 0, 1, "Antiquity").Happiness, 0);

  state.activeBrush = "district";
  brush.applyBrushToHex(1, 0);
  assert.equal(store.getTileData(1, 0).wonderId, "colosseum");
  store.resetActiveSettlement();
  assert.deepEqual(Object.keys(store.activeSettlement().hexData), ["0,0"]);
  assert.equal(mergePlacedWondersIntoStrategy(state.strategy, store.activeSettlement().hexData).builtWonders.length, 0);
});

await check("syncretism civilization persists and restores exactly", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  const first = createPlannerStore({ storage });
  first.state.savedSynCiv = "Aksumite";
  assert.equal(first.saveState(), true);
  const restored = createPlannerStore({ storage });
  restored.loadState();
  assert.equal(restored.state.savedSynCiv, "Aksumite");
});

await check("Pachacuti and Tirakuna mountain bonuses compose in strategy context", () => {
  const neutral = buildStrategyContext({});
  const pachacuti = buildStrategyContext({ leader: "Pachacuti" });
  const tirakuna = buildStrategyContext({ options: ["tirakuna-ii"] });
  assert.equal(neutral.extraAdj.length, 0);
  assert.ok(pachacuti.extraAdj.some(rule => rule.source === "mountain" && rule.yield === "Food"));
  assert.ok(tirakuna.extraAdj.some(rule => rule.source === "mountain" && rule.target === "Gold"));
});

await check("Sengoku disables Culture/Mountain and Science/Resource adjacencies", () => {
  const strategy = buildStrategyContext({ civilization: "Sengoku" });
  assert.ok(strategy.disabledAdj.some(rule => rule.role === "Culture" && rule.source === "mountain"));
  assert.ok(strategy.disabledAdj.some(rule => rule.role === "Science" && rule.source === "resource"));
});

await check("Buganda lake and Ebika strategy bonuses compose", () => {
  const strategy = buildStrategyContext({
    civilization: "Bugandan",
    options: ["interlacustrine-ii", "ebika-ii"]
  });
  assert.ok(strategy.extraAdj.some(rule => rule.source === "lake"));
  assert.ok(strategy.selfTileBonus.some(rule => rule.condition === "on_or_adj_lake"));
});

await check("Abbasid palace and Maya palace bonuses compose", () => {
  const strategy = buildStrategyContext({
    civilization: "Maya",
    options: ["city-of-peace-ii", "rasool-ii"]
  });
  assert.ok(strategy.palaceBonus.length > 0);
  assert.ok(strategy.extraAdj.some(rule => rule.source === "palace" && rule.yield === "Science"));
  assert.ok(strategy.extraAdj.some(rule => rule.source === "palace" && rule.yield === "Happiness"));
});

await check("Municipal Charters and Developmentalism warehouse bonuses compose", () => {
  const strategy = buildStrategyContext({
    options: ["municipal-charters", "developmentalism"]
  });
  assert.ok(strategy.extraAdj.some(rule => rule.target === "warehouse_food"));
  assert.ok(strategy.extraAdj.some(rule => rule.target === "warehouse_prod"));
});

await check("Sedef Kakma and Brethren of the Coast effects remain active", () => {
  const strategy = buildStrategyContext({
    options: ["sedef-kakma-ii", "brethren-coast-ii"]
  });
  assert.ok(strategy.quarterBonus.length > 0);
  assert.ok(strategy.selfTileBonus.some(rule => rule.condition === "on_or_adj_coast"));
});

await check("specialist concentration rises from neutral level zero to level three", () => {
  assert.equal(buildStrategyContext({ specialistLevel: 0 }).specialistConcentration, 0);
  assert.equal(buildStrategyContext({ specialistLevel: 3 }).specialistConcentration, 3);
});

await check("Clear Districts removes only active-era buildings", () => {
  const result = clearDistrictsForEra({
    "0,0": { type: "center", buildings: [{ name: "Library", age: "Antiquity" }] },
    "1,0": { type: "vegetation", buildings: [
      { name: "Library", age: "Antiquity" },
      { name: "Madrasa", age: "Exploration" }
    ] }
  }, "Exploration");
  assert.equal(result.tiles["0,0"].buildings[0].name, "Library");
  assert.deepEqual(result.tiles["1,0"].buildings.map(item => item.name), ["Library"]);
});

await check("data and engine modules contain no browser globals", async () => {
  for (const folder of ["src/data", "src/engine"]) {
    const files = await readdir(path.join(root, folder));
    for (const file of files.filter(name => name.endsWith(".js"))) {
      const source = await readFile(path.join(root, folder, file), "utf8");
      assert.doesNotMatch(source, /\b(?:document|window|localStorage)\b/);
    }
  }
});

console.log(`Verified ${checks} focused checks.`);

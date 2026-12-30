import { isWonderSelection, specialWonderIdFromSelection } from "./plannerTools.js";

export function createBrushController(dependencies) {
  const {
    state, BLOCKED_DISTRICT_TYPES, getTileData, setTileData,
    activeEra, findBuildingPosition, resolveBuildingPlacementOnTile,
    canPlaceBuildingOnHex, findAllPlacedWonders,
    displayBuildingName,
    clearBuildingTile,clearTerrainTile,isBuildingsMode,evaluateHexForWonder,
    findSpecialWonderPosition
  } = dependencies;

  function applyBrushToHex(q, r) {
    state.placementNotice = "";
    state.placementNoticeIsWarning = false;
    if (state.activeBrush === "inspect") return;
    if (q === 0 && r === 0 && state.activeBrush !== "district" && state.activeBrush !== "clear") return;
    const cur = getTileData(q, r);
    const emptyDistrict = { isWonder: false, buildings: [], specialists: 0 };
    if (state.activeBrush === "mountain") setTileData(q, r, { type: "mountain", hasResource: false, resourceType: null, ...emptyDistrict });
    else if (state.activeBrush === "wonder") setTileData(q, r, { type: "wonder", hasResource: false, resourceType: null, ...emptyDistrict });
    else if (["coast", "lake", "river", "minor_river", "rough", "vegetation"].includes(state.activeBrush)) {
      setTileData(q, r, { type: state.activeBrush, hasResource: cur.hasResource, resourceType: cur.resourceType, ...emptyDistrict });
    } else if (state.activeBrush === "resource") paintResource(q, r, cur);
    else if (state.activeBrush === "desert") setTileData(q, r, { ...cur, isDesert: !cur.isDesert });
    else if (state.activeBrush === "clear") {
      const result=isBuildingsMode()
        ?clearBuildingTile(q,r,cur)
        :clearTerrainTile(q,r,cur);
      if(!result.ok){
        state.placementNotice=result.reason;
        state.placementNoticeIsWarning=true;
        return;
      }
      setTileData(q,r,result.tile);
      state.placementNotice=isBuildingsMode()
        ?"CLEARED BUILDINGS AND WONDERS FROM ("+q+", "+r+")."
        :"CLEARED TERRAIN FROM ("+q+", "+r+").";
    }
    else if (state.activeBrush === "district") placeDistrict(q, r, cur, emptyDistrict);
  }

  function paintResource(q, r, cur) {
    const baseTerrain = BLOCKED_DISTRICT_TYPES.has(cur.type) ? "empty" : cur.type;
    if (state.resourcePaintType === "fish" && cur.type !== "coast" && cur.type !== "lake") {
      state.placementNotice = "FISH CAN ONLY BE MARKED ON COAST OR LAKE.";
      state.placementNoticeIsWarning = true;
      return;
    }
    setTileData(q, r, { type: baseTerrain, hasResource: state.resourcePaintValue, resourceType: state.resourcePaintValue ? state.resourcePaintType : null, isWonder: false, buildings: [], specialists: 0 });
  }

  function placeDistrict(q, r, cur, emptyDistrict) {
    if (!state.activeBuildingName) return;
    if (isWonderSelection(state.activeBuildingName)) {
      placeWonder(q, r, cur, emptyDistrict, specialWonderIdFromSelection(state.activeBuildingName));
    }
    else placeBuilding(q, r, cur, emptyDistrict);
  }

  function placeWonder(q, r, cur, emptyDistrict, wonderId = null) {
    if (cur.isWonder) {
      if (wonderId && cur.wonderId !== wonderId) {
        state.placementNotice = "THIS TILE IS OCCUPIED BY A DIFFERENT BUILT WONDER.";
        state.placementNoticeIsWarning = true;
        return;
      }
      setTileData(q, r, { type: cur.type, hasResource: false, ...emptyDistrict });
      state.placementNotice = "REMOVED " + (cur.wonderId ? "SPECIAL " : "") +
        "BUILT WONDER FROM (" + q + ", " + r + ").";
      return;
    }
    if (wonderId) {
      const existing = findSpecialWonderPosition(wonderId);
      if (existing) {
        state.placementNotice = "THIS WONDER IS ALREADY ON MAP AT (" + existing.q + ", " + existing.r + ").";
        state.placementNoticeIsWarning = true;
        return;
      }
    }
    const placement = evaluateHexForWonder(q, r);
    if (!placement.valid) {
      state.placementNotice = placement.reason || "CANNOT PLACE BUILT WONDER ON THIS TILE.";
      state.placementNoticeIsWarning = true;
      return;
    }
    setTileData(q, r, {
      type: cur.type,
      hasResource: false,
      placedAge: activeEra(),
      isAgeless: true,
      isWonder: true,
      ...(wonderId ? { wonderId } : {}),
      specialists: 0
    });
    state.placementNotice = "PLACED " + (wonderId ? "SPECIAL " : "") +
      "BUILT WONDER AT (" + q + ", " + r + ")" +
      (wonderId ? "." : " · " + findAllPlacedWonders().length + " ON MAP (NO LIMIT).");
  }

  function placeBuilding(q, r, cur, emptyDistrict) {
    const building = dependencies.BUILDING_BY_NAME.get(state.activeBuildingName);
    if (!building) return;
    const existing = findBuildingPosition(building.name);
    if (cur.buildings.some(item => item.name === building.name)) {
      cur.buildings = cur.buildings.filter(item => item.name !== building.name);
      setTileData(q, r, { type: cur.type, hasResource: false, ...cur, buildings: cur.buildings });
      state.placementNotice = "REMOVED " + displayBuildingName(building.name) + " FROM (" + q + ", " + r + ") ONLY.";
      return;
    }
    const resolution = resolveBuildingPlacementOnTile(q, r, cur, building, activeEra(), canPlaceBuildingOnHex(q, r, building));
    if (!resolution.ok) {
      state.placementNotice = resolution.reason;
      state.placementNoticeIsWarning = true;
      return;
    }
    const targetBuildings = [...cur.buildings];
    if (resolution.replaceIndex >= 0) targetBuildings.splice(resolution.replaceIndex, 1);
    if (existing) {
      const source = getTileData(existing.q, existing.r);
      source.buildings = source.buildings.filter(item => item.name !== building.name);
      setTileData(existing.q, existing.r, { type: source.type, hasResource: source.hasResource, ...source, buildings: source.buildings });
    }
    targetBuildings.push({ ...dependencies.buildingRecordFromCatalog(building), age: activeEra() });
    setTileData(q, r, { type: cur.type, hasResource: false, ...emptyDistrict, buildings: targetBuildings, specialists: cur.specialists });
    state.placementNotice = existing
      ? "MOVED " + displayBuildingName(building.name) + " FROM (" + existing.q + ", " + existing.r + ") TO (" + q + ", " + r + ") ."
      : "PLACED " + displayBuildingName(building.name) + " AT (" + q + ", " + r + ") .";
  }

  return {
    applyBrushToHex,
    initBrushEvents: () => initBrushEvents(dependencies, applyBrushToHex)
  };
}

function initBrushEvents(dependencies, applyBrushToHex) {
  const { state, domRefs, getTileData, renderHexMap, refreshClustersOnly, renderInspector } = dependencies;
  window.addEventListener("planner:layout-tab-change",renderHexMap);
  document.querySelectorAll(".brush-btn").forEach(button => button.addEventListener("click", () => {
    state.activeBrush = button.dataset.brush === "fish" ? "resource" : button.dataset.brush;
    if (button.dataset.brush !== "district") state.activeBuildingName = null;
    state.resourcePaintType = button.dataset.brush === "fish" ? "fish" : "generic";
    state.placementNotice = "";
    document.querySelectorAll(".brush-btn").forEach(item => item.classList.toggle("active", item === button));
    document.querySelectorAll(".edit-mode-btn").forEach(item => item.classList.toggle("active", item === button));
    renderHexMap();
    renderInspector();
  }));
  document.querySelectorAll(".edit-mode-btn").forEach(button => button.addEventListener("click", () => {
    state.activeBrush = button.dataset.brush;
    state.activeBuildingName = null;
    state.resourcePaintType = "generic";
    state.placementNotice = "";
    document.querySelectorAll(".brush-btn").forEach(item => item.classList.remove("active"));
    document.querySelectorAll(".edit-mode-btn").forEach(item => item.classList.toggle("active", item === button));
    renderHexMap();
    renderInspector();
  }));
  const svg = domRefs.get("hexSvg");
  domRefs.get("hexInspector").addEventListener("click",event=>editNaturalWonderFromEvent(dependencies,event));
  svg.addEventListener("mousedown", event => {
    const group = event.target.closest("g[data-q]");
    if (!group) return;
    state.isPointerPainting = state.activeBrush !== "inspect" && state.activeBrush !== "district";
    const q = Number(group.dataset.q), r = Number(group.dataset.r);
    if (state.activeBrush === "resource") {
      const tile = getTileData(q, r);
      state.resourcePaintValue = !(tile.hasResource && tile.resourceType === state.resourcePaintType);
    }

    state.selectedHexKey = `${q},${r}`;
    applyBrushToHex(q, r);
    renderHexMap();
    refreshClustersOnly();
  });
  svg.addEventListener("mouseover", event => {
    if (!state.isPointerPainting) return;
    const group = event.target.closest("g[data-q]");
    if (!group) return;
    const q = Number(group.dataset.q), r = Number(group.dataset.r);
    state.selectedHexKey = `${q},${r}`;
    applyBrushToHex(q, r);
    renderHexMap();
    refreshClustersOnly();
  });
  window.addEventListener("mouseup", () => { state.isPointerPainting = false; });
}

function editNaturalWonderFromEvent(dependencies,event) {
  const {state,getTileData,setTileData,clearTerrainTile,renderHexMap}=dependencies;
  const option=event.target.closest("[data-natural-wonder-id]");
  const remove=event.target.closest("[data-remove-natural-wonder]");
  if(!option&&!remove)return;
  const [q,r]=String(state.selectedHexKey||"0,0").split(",").map(Number);
  const tile=getTileData(q,r);
  if(tile.type!=="wonder")return;
  if(remove){
    const result=clearTerrainTile(q,r,tile);
    if(!result.ok){
      state.placementNotice=result.reason;
      state.placementNoticeIsWarning=true;
      renderHexMap();
      return;
    }
    setTileData(q,r,result.tile);
    state.placementNotice="REMOVED NATURAL WONDER FROM ("+q+", "+r+").";
  }else{
    const naturalWonderId=option.dataset.naturalWonderId||null;
    if(tile.naturalWonderId===naturalWonderId)return;
    setTileData(q,r,{...tile,naturalWonderId});
    state.placementNotice="UPDATED NATURAL WONDER TO "+
      (option.querySelector("strong")?.textContent||"Natural Wonder").toUpperCase()+
      " AT ("+q+", "+r+").";
  }
  state.placementNoticeIsWarning=false;
  renderHexMap();
}

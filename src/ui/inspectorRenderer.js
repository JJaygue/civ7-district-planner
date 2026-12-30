import { BUILD_RADIUS } from "../data/mapConstants.js";
import { STRATEGY_BUILT_WONDERS, STRATEGY_NATURAL_WONDERS } from "../data/strategyCatalog.js";
import { NATURAL_WONDERS, NATURAL_WONDER_BY_ID, naturalWonderAsset } from "../data/naturalWonderCatalog.js";
import { allHexCoords, getHexNeighbors, hexDistance, hexKey, parseHexKey } from "../engine/hexGrid.js";
import { isWonderSelection, specialWonderAsset, specialWonderById, specialWonderIdFromSelection } from "./plannerTools.js";

export function createInspectorRenderer(dependencies) {
  const {
    BUILDING_BY_NAME, activeBuildingRecords, activeEra, activeRecordsFormQuarter,
    adjacencyFallbackSvg, buildingAdjacencyOnNeighbors, buildingAgeStatus,
    buildingRoleSet, canPlaceBuildingOnHex, connectedUrbanTileKeys, countNeighborFeatures,
    displayBuildingName, domRefs, emptyYieldMap, escapeHtml, evaluateHexForBuilding,
    evaluateHexForWonder, findAllPlacedWonders, findBuildingPosition,
    getTileData, getUniquePairFor, iconUrl, isUniqueQuarterTile, isUrbanConnectorTile,
    palaceAdjacencyYieldMap, quarterBonusYieldMap, sumYieldMap,
    getActiveBuildingName, getSelectedHexKey, getPlacementNotice, getPlacementNoticeWarning,getIsCapital
  } = dependencies;
  function renderInspector(){
    const activeBuildingName=getActiveBuildingName();
    const selectedHexKey=getSelectedHexKey();
    const placementNotice=getPlacementNotice();
    const placementNoticeIsWarning=getPlacementNoticeWarning();
  const {q,r}=parseHexKey(selectedHexKey);
  const tile=getTileData(q,r);
  const age=activeEra();
  const specialWonder=specialWonderById(tile.wonderId);
  const naturalWonder=NATURAL_WONDER_BY_ID.get(tile.naturalWonderId);
  let typeLabel="FLAT LAND";
  if(tile.type==="center")typeLabel=getIsCapital()
    ?(tile.buildings.length?"PALACE · BUILDING SLOT USED":"PALACE · ONE BUILDING SLOT")
    :(tile.buildings.length?"CITY HALL · BUILDING SLOT USED":"CITY HALL · ONE BUILDING SLOT");
  else if(tile.isWonder)typeLabel="PLACED · "+(specialWonder?specialWonder.name.toUpperCase():"BUILT WONDER")+" (AGELESS URBAN)";
  else if(tile.type==="mountain")typeLabel="MOUNTAIN (BLOCKED)";
  else if(tile.type==="wonder")typeLabel="NATURAL WONDER · "+(naturalWonder?naturalWonder.name.toUpperCase():"GENERIC");
  else if(tile.type==="coast")typeLabel=tile.hasResource
    ?(tile.resourceType==="fish"?"COASTAL + FISH (BLOCKED)":"COASTAL + RESOURCE (BLOCKED)"):"COASTAL";
  else if(tile.type==="lake")typeLabel=tile.hasResource
    ?(tile.resourceType==="fish"?"LAKE + FISH (BLOCKED)":"LAKE + RESOURCE (BLOCKED)"):"LAKE";
  else if(tile.type==="river")typeLabel=tile.hasResource?"NAVIGABLE RIVER + RESOURCE (BLOCKED)": "NAVIGABLE RIVER";
  else if(tile.type==="minor_river")typeLabel="MINOR RIVER";
  else if(tile.type==="rough")typeLabel="ROUGH TERRAIN";
  else if(tile.type==="vegetation")typeLabel="VEGETATION";
  else if(tile.hasResource)typeLabel=tile.resourceType==="fish"?"FISH RESOURCE (BLOCKED)":"RESOURCE (BLOCKED)";
  if(tile.isDesert)typeLabel+=" · DESERT";
  if(hexDistance(0,0,q,r)>BUILD_RADIUS)typeLabel+=" · RING 4 (ADJ ONLY)";
  const building=tile.buildings.length?BUILDING_BY_NAME.get(tile.buildings[0].name):null;
  const featureIcon=building?iconUrl(building)
    :tile.isWonder?specialWonderAsset(tile.wonderId)
      :tile.type==="center"?(getIsCapital()?"assets/buildings/palace.webp":adjacencyFallbackSvg("City Hall"))
        :tile.type==="wonder"?naturalWonderAsset(tile.naturalWonderId)
          :tile.type==="mountain"?"assets/terrain/mountain.webp"
            :tile.type==="coast"?"assets/terrain/coastal.webp"
              :tile.type==="lake"?"assets/terrain/lake.webp"
                :tile.type==="river"?"assets/terrain/navigable_river.webp"
                  :tile.type==="vegetation"?"assets/terrain/redwood_forest.webp"
                    :tile.isDesert?"assets/terrain/desert.webp"
                      :tile.hasResource?(tile.resourceType==="fish"?"assets/resources/fish.webp":"assets/resources/resource.webp"):"";
  domRefs.get("inspTitle").innerHTML=(featureIcon?'<img src="'+escapeHtml(featureIcon)+'" alt="">':"")
    +"TILE ("+q+", "+r+") · "+escapeHtml(typeLabel);

  const summaryEl=domRefs.get("inspSummary");
  const naturalWonderEditor=domRefs.get("naturalWonderEditor");
  naturalWonderEditor.hidden=tile.type!=="wonder";
  if(tile.type==="wonder"){
    naturalWonderEditor.innerHTML='<div class="natural-wonder-editor-head"><strong>EDIT NATURAL WONDER</strong>'+
      '<button type="button" class="hex-action-btn danger" data-remove-natural-wonder>REMOVE NATURAL WONDER</button></div>'+
      '<div class="natural-wonder-options">'+NATURAL_WONDERS.map(wonder=>{
        const active=tile.naturalWonderId===wonder.id;
        const effect=wonder.effect||"No special strategic effect";
        return '<button type="button" class="natural-wonder-option'+(active?" is-active":"")+
          '" data-natural-wonder-id="'+(wonder.id||"")+'" aria-pressed="'+String(active)+'" title="'+
          escapeHtml(wonder.name+(wonder.effect?" · "+wonder.effect:""))+'">'+
          '<span class="natural-wonder-option-icon"><img src="'+naturalWonderAsset(wonder.id)+'" alt="" width="40" height="40"></span>'+
          '<span class="natural-wonder-option-copy"><strong>'+escapeHtml(wonder.name)+
          '</strong><small>'+escapeHtml(effect)+'</small></span></button>';
      }).join("")+'</div>';
  }else{
    naturalWonderEditor.innerHTML="";
  }
  const palaceSummaryEl=domRefs.get("palaceAdjacencySummary");
  const palaceYield=q===0&&r===0?palaceAdjacencyYieldMap(age):emptyYieldMap();
  const palaceQuarterCount=q===0&&r===0?countNeighborFeatures(0,0,age).quarter:0;
  palaceSummaryEl.hidden=q!==0||r!==0||!getIsCapital();
  if(q===0&&r===0&&getIsCapital()){
    palaceSummaryEl.innerHTML="PALACE ADJACENCY · +"+palaceYield.Science
      +'<img src="assets/icons/science.webp" alt=""> · +'+palaceYield.Culture
      +'<img src="assets/icons/culture.webp" alt=""> · '+palaceQuarterCount
      +" ACTIVE QUARTER"+(palaceQuarterCount===1?"":"S")+" IN D1.";
  }
  summaryEl.classList.toggle("is-warning",placementNoticeIsWarning);
  summaryEl.classList.remove("is-disconnected");
  if(placementNotice){
    summaryEl.textContent=placementNotice;
  }else if(tile.isWonder){
    const wEval=evaluateHexForWonder(q,r,{ignoreOccupancy:true});
    summaryEl.textContent=(specialWonder
      ?specialWonder.name.toUpperCase()+" · "+specialWonder.bonusLabel+" · ACTIVE IN THIS SETTLEMENT. "
      :"BUILT WONDER · ")+
      "+"+wEval.adjYield+" ADJACENCY TO "+wEval.boostedDistricts+" ADJACENT DISTRICTS.";
  }else if(tile.type==="wonder"){
    summaryEl.textContent=naturalWonder
      ?naturalWonder.name.toUpperCase()+(naturalWonder.effect?" · "+naturalWonder.effect.toUpperCase():"")+
        (naturalWonder.strategyWonder?" · STRATEGY EFFECT ACTIVE IN THIS SETTLEMENT.":"")
      :"GENERIC NATURAL WONDER · SELECT A REAL WONDER BELOW.";
  }else if(isUniqueQuarterTile(tile,age)){
    const pair=getUniquePairFor(tile.buildings[0].name);
    summaryEl.textContent="UNIQUE QUARTER · "+(pair?pair.civ:"")+" · PERMANENT AGELESS QUARTER.";
  }else if(tile.buildings.length){
    summaryEl.textContent=tile.type==="center"
      ?"PALACE / CITY HALL WITH "+displayBuildingName(tile.buildings[0].name)+"."
      :"INDIVIDUAL BUILDINGS ON TILE.";
  }else if(activeBuildingName && !isWonderSelection(activeBuildingName)){
    const building=BUILDING_BY_NAME.get(activeBuildingName);
    const check=building?canPlaceBuildingOnHex(q,r,building):null;
    summaryEl.textContent=check?(check.ok?"EVALUATING: "+displayBuildingName(building.name):check.reason):"";
  }else{
    const selectedWonder=specialWonderById(specialWonderIdFromSelection(activeBuildingName));
    summaryEl.textContent=isWonderSelection(activeBuildingName)
      ?"EVALUATING "+(selectedWonder?selectedWonder.name.toUpperCase():"BUILT WONDER")
      :"NO BUILDING SELECTED";
  }
  const isDisconnected=isUrbanConnectorTile(tile)&&!connectedUrbanTileKeys().has(hexKey(q,r));
  summaryEl.classList.toggle("is-disconnected",isDisconnected);
  if(isDisconnected){
    summaryEl.textContent+=(summaryEl.textContent?" ":"")+"DISCONNECTED FROM CITY CENTER.";
  }

  const nCounts=countNeighborFeatures(q,r,age);
  let placedAdj=0;
  if(tile.buildings.length){
    activeBuildingRecords(tile.buildings,age).forEach(record=>{
      const building=BUILDING_BY_NAME.get(record.name);
      if(building){
        placedAdj+=buildingAdjacencyOnNeighbors(building,nCounts,tile,q,r);
      }
    });
    placedAdj+=sumYieldMap(quarterBonusYieldMap(tile.buildings,q,r,age));
  }
  const dist=hexDistance(0,0,q,r);
  let inspectorEv=null;
  if(isWonderSelection(activeBuildingName)){
    inspectorEv=evaluateHexForWonder(q,r,{ignoreOccupancy:true});
  }else if(activeBuildingName){
    const activeBuilding=BUILDING_BY_NAME.get(activeBuildingName);
    if(activeBuilding)inspectorEv=evaluateHexForBuilding(q,r,activeBuilding,{currentAge:age});
  }
  const proximity=inspectorEv?inspectorEv.proximityWeight:Math.max(.55,1-(dist-1)*.15);
  domRefs.get("inspDist").textContent=dist+" HEX"+(dist>BUILD_RADIUS?" (OUTER)": "");
  const shownAdjacency=placedAdj+(q===0&&r===0?sumYieldMap(palaceYield):0);
  domRefs.get("inspAdj").textContent=inspectorEv?"+"+inspectorEv.adjYield:"+"+shownAdjacency;
  domRefs.get("inspProx").textContent=dist>BUILD_RADIUS?"OUTER RING":Math.round(proximity*100)+"%";
  domRefs.get("inspScore").textContent=inspectorEv?(inspectorEv.valid||tile.isWonder||tile.buildings.some(record=>record.name===activeBuildingName)?inspectorEv.score.toFixed(1):"BLOCKED"):"EVALUATE";

  const specBox=domRefs.get("specialistBox");
  const activeRecords=activeBuildingRecords(tile.buildings,age);
  const canAssignSpec=Boolean(activeRecords.length&&!tile.isWonder);
  specBox.hidden=!canAssignSpec;
  if(canAssignSpec)domRefs.get("specCountText").textContent=String(tile.specialists);

  const neighbors=getHexNeighbors(q,r);
  domRefs.get("inspNeighbors").innerHTML=neighbors.map(n=>{
    const nt=getTileData(n.q,n.r);
    let label="LAND";
    if(nt.type==="center")label="PALACE";
    else if(nt.isWonder){
      const neighborWonder=STRATEGY_BUILT_WONDERS.find(wonder=>wonder.id===nt.wonderId);
      label=neighborWonder?neighborWonder.name:"Built Wonder";
    }
    else if(nt.buildings.length){
      const roles=[...new Set(activeBuildingRecords(nt.buildings,age).flatMap(record=>{
        const building=BUILDING_BY_NAME.get(record.name);
        return building?buildingRoleSet(building):[];
      }))].slice(0,2);
      label=roles.join("/")||"BUILDING";
    }    else if(nt.type==="wonder"){
      const neighborNaturalWonder=NATURAL_WONDER_BY_ID.get(nt.naturalWonderId);
      label=neighborNaturalWonder?neighborNaturalWonder.name:"Natural Wonder";
    }
    else if(nt.type==="coast")label="Coastal";
    else if(nt.type==="lake")label="Lake";
    else if(nt.type==="river")label="Navigable River";
    else if(nt.type==="minor_river")label="Minor River";
    else if(nt.type==="rough")label="Rough";
    else if(nt.type==="vegetation")label="Vegetation";
    else if(nt.hasResource)label=nt.resourceType==="fish"?"Fish":"Resource";
    if(nt.isDesert)label+=" · Desert";
    return '<span class="neighbor-chip"><span class="neighbor-coord">('+n.q+','+n.r+') </span><span class="neighbor-label">'+escapeHtml(label)+'</span></span>';
  }).join("");

  const listRows=[];
  if(tile.buildings.length){
    tile.buildings.forEach(record=>{
      const status=buildingAgeStatus(record,age);
      listRows.push('<div class="optimal-row is-placed" data-building-row="'+escapeHtml(record.name)+'"><strong>'+escapeHtml(displayBuildingName(record.name))+' · '+status.toUpperCase()+' ('+q+', '+r+')</strong><button type="button" class="specialist-btn" data-remove-building="'+escapeHtml(record.name)+'" aria-label="Remove '+escapeHtml(record.name)+'">×</button></div>');
    });
  }
  if(isWonderSelection(activeBuildingName)){
    const activeWonderId=specialWonderIdFromSelection(activeBuildingName);
    const placedWonders=findAllPlacedWonders().filter(w=>!activeWonderId||w.tile.wonderId===activeWonderId);
    placedWonders.forEach(w=>{
      const ev=evaluateHexForWonder(w.q,w.r,{ignoreOccupancy:true});
      const wonder=STRATEGY_BUILT_WONDERS.find(item=>item.id===w.tile.wonderId);
      listRows.push('<div class="optimal-row is-placed" data-hex-key="'+escapeHtml(w.key)+'"><strong>PLACED · '+escapeHtml(wonder?wonder.name:"WONDER")+' ('+w.q+', '+w.r+') · D'+ev.dist+'</strong><span>ADJ +'+ev.adjYield+' · SCORE '+ev.score.toFixed(1)+' · AGELESS</span></div>');
    });
    if(!activeWonderId||placedWonders.length===0)allHexCoords().forEach(({q:cq,r:cr})=>{
      if(findAllPlacedWonders().some(w=>w.q===cq&&w.r===cr))return;
      const ev=evaluateHexForWonder(cq,cr);
      if(ev.valid)listRows.push({key:hexKey(cq,cr),q:cq,r:cr,ev,ranked:true});
    });
  }else if(activeBuildingName){
    const building=BUILDING_BY_NAME.get(activeBuildingName);
    if(building){
      const placed=findBuildingPosition(building.name);
      if(placed){
        const ev=evaluateHexForBuilding(placed.q,placed.r,building,{currentAge:age});
        listRows.push('<div class="optimal-row is-placed" data-hex-key="'+escapeHtml(placed.key)+'"><strong>PLACED · '+escapeHtml(displayBuildingName(building.name))+' ('+placed.q+', '+placed.r+') · D'+ev.dist+'</strong><span>ADJ +'+ev.adjYield+' · SCORE '+ev.score.toFixed(1)+'</span></div>');
      }
      allHexCoords().forEach(({q:cq,r:cr})=>{
        if(placed&&placed.q===cq&&placed.r===cr)return;
        const ev=evaluateHexForBuilding(cq,cr,building,{currentAge:age});
        if(ev.valid)listRows.push({key:hexKey(cq,cr),q:cq,r:cr,ev,ranked:true});
      });
    }
  }

  const rankedRows=listRows.filter(row=>typeof row==="object");
  rankedRows.sort((a,b)=>b.ev.score-a.ev.score||a.ev.dist-b.ev.dist||a.key.localeCompare(b.key));
  const rankedHtml=rankedRows.slice(0,5).map((item,index)=>{
    const tag=item.ev.overbuild?" · OVERBUILD":(item.ev.uniquePair?" · UNIQUE PAIR":(item.ev.pair?" · PAIR":""));
    return '<div class="optimal-row" data-hex-key="'+escapeHtml(item.key)+'"><strong>#'+(index+1)+' ('+item.q+', '+item.r+') · D'+item.ev.dist+tag+'</strong><span>ADJ +'+item.ev.adjYield+' · SCORE '+item.ev.score.toFixed(1)+'</span></div>';
  });
  const placedHtml=listRows.filter(row=>typeof row==="string");
  const combined=[...placedHtml,...rankedHtml];
  domRefs.get("optimalTilesList").innerHTML=combined.length
    ? combined.join("")
    : '<div class="optimal-empty">'+(activeBuildingName
      ?"NO VALID TILES IN THE CITY CENTER OR RINGS 1–3."
      :"Select a building in the Buildings tab to rank optimal tiles.")+'</div>';
}

  return { renderInspector };
}
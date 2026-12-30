import { ALL_WONDER_TILES, BLOCKED_DISTRICT_TYPES, BUILD_RADIUS, VALID_TILE_TYPES } from "../data/mapConstants.js";
import {
  BUILDING_BY_NAME,
  buildingAgeStatus,
  buildingRecordFromCatalog,
  canonicalBuildingName,
  getUniquePairFor,
  isAgelessBuildingName,
  isSingleSlotBuildingName
} from "../data/buildings.js";
import { createPlacementEngine, isUniqueQuarterTile } from "./placement.js";
import { createYieldEngine } from "./yields.js";
import {
  allUrbanConnectorsConnected as allUrbanConnectorsConnectedInMap,
  allHexCoords,
  connectedUrbanTileKeys as connectedUrbanTileKeysInMap,
  getHexNeighbors,
  hexDistance,
  hexKey,
  isConnectedUrbanPlacement as isConnectedUrbanPlacementInMap,
  isUrbanConnectorTile,
  parseHexKey
} from "./hexGrid.js";

function createAutoPlaceEngine(dependencies) {
  const {
    activeBuildingRecords,
    activeEra,
    activeSettlement,
    activeSettlementBuildings,
    availableIndividualBuildings,
    buildingAdjacencyOnNeighbors,
    buildingAdjacencyYieldMap,
    buildingRoleSet,
    buildingTerrainPlacementBonus,
    canPlaceBuildingOnHex,
    canPlaceMountainWonderAt,
    calculateSettlementTacticalScore,
    connectedUrbanTileKeys,
    countNeighborFeatures,
    currentStrategyContext,
    emptyYieldMap,
    evaluateHexForBuilding,
    evaluateHexForUniquePair,
    evaluateHexForWonder,
    findAllPlacedWonders,
    findBuildingPosition,
    getTileData,
    isFlatBuildingTerrain,
    isUniqueQuarterTile,
    isConnectedUrbanPlacement,
    isWarehouse,
    resolveBuildingPlacementOnTile,
    setTileData,
    strategyBuildingTargetMatches,
    strategyExtraYieldValues,
    sumYieldMap,
    weightedYieldTotal
  } = dependencies;
  const SINGLE_WONDER_NEIGHBOR = {
    mountain: 0, naturalWonder: 0, builtWonder: 1, resource: 0,
    fish: 0, desert: 0,
    coast: 0, navigableRiver: 0, minorRiver: 0, vegetation: 0,
    quarter: 0, district: 0,
    cultureBuilding: 0, happinessBuilding: 0, scienceBuilding: 0,
    goldBuilding: 0, foodBuilding: 0, productionBuilding: 0,
    militaryBuilding: 0, fortificationBuilding: 0
  };
  function buildingWonderBonus(building) {
    return sumYieldMap(buildingAdjacencyYieldMap(building, SINGLE_WONDER_NEIGHBOR));
  }
function compareHexCoords(a,b){
  return a.q-b.q||a.r-b.r;
}

function adjacencyFamilyForSource(source){
  if(["coast","river","fish","lake"].includes(source))return "water";
  if(["mountain","natural_wonder"].includes(source))return "mountain";
  if(source==="resource")return "resource";
  if(source==="desert")return "desert";
  if(["vegetation","rough","flat"].includes(source))return "selfTerrain";
  return null;
}

function effectiveBuildingAdjacencySources(building,context=currentStrategyContext()){
  const roles=buildingRoleSet(building);
  const sources=[];
  building.adjRules.forEach(rule=>{
    if(context.disabledAdj.some(item=>item.source===rule.source&&roles.includes(item.role)))return;
    sources.push({
      source:rule.source,
      value:rule.value*context.yieldWeights[rule.yield]
    });
  });
  context.extraAdj.forEach(rule=>{
    if(!strategyBuildingTargetMatches(building,rule.target,context))return;
    const yieldValue=strategyExtraYieldValues(building,rule.yield,rule.target)
      .reduce((sum,item)=>sum+item.value*context.yieldWeights[item.yield],0);
    if(yieldValue>0)sources.push({source:rule.source,value:rule.value*yieldValue});
  });
  return sources;
}
function strategyConditionFamily(condition){
  if(["on_river","on_river_or_minor_river","on_or_adj_coast","adj_coast","not_on_or_adj_coast","on_or_adj_lake"].includes(condition))return "water";
  if(condition==="adj_mountain"||condition==="adj_natural_wonder")return "mountain";
  if(condition==="on_desert")return "desert";
  if(condition==="on_vegetation")return "selfTerrain";
  return null;
}
function computeTilePotentialMap(buildings=availableIndividualBuildings().filter(building=>building.age===activeEra()),age=activeEra()){
  const context=currentStrategyContext();
  const demand={water:0,mountain:0,resource:0,desert:0,selfTerrain:0};
  buildings.forEach(building=>{
    effectiveBuildingAdjacencySources(building,context).forEach(rule=>{
      const family=adjacencyFamilyForSource(rule.source);
      if(family)demand[family]+=rule.value;
    });
    building.selfTerrainRules.forEach(rule=>{
      if(["vegetation","rough","flat"].includes(rule.source))demand.selfTerrain+=Math.max(rule.value,rule.scoreValue||0);
    });
    context.selfTileBonus.forEach(rule=>{
      if(strategyBuildingTargetMatches(building,rule.target,context)){
        const family=strategyConditionFamily(rule.condition);
        if(family)demand[family]+=Math.max(0,sumYieldMap(rule.yields));
      }
    });
    demand.selfTerrain+=buildingTerrainPlacementBonus(building,"rough");
  });
  const potentials=new Map();
  allHexCoords().forEach(({q,r})=>{
    const distance=hexDistance(0,0,q,r);
    if(distance<1||distance>BUILD_RADIUS)return;
    const tile=getTileData(q,r);
    if(tile.isWonder||tile.hasResource||BLOCKED_DISTRICT_TYPES.has(tile.type))return;
    const neighbors=countNeighborFeatures(q,r,age);
    const water={coast:neighbors.coast,river:neighbors.navigableRiver,fish:neighbors.fish,lake:neighbors.lake};
    const mountain={mountain:neighbors.mountain,naturalWonder:neighbors.naturalWonder};
    const selfTerrain={
      vegetation:tile.type==="vegetation"?1:0,
      rough:tile.type==="rough"?1:0,
      flat:isFlatBuildingTerrain(tile.type)?1:0
    };
    const urbanDegree=getHexNeighbors(q,r).filter(neighbor=>{
      if(hexDistance(0,0,neighbor.q,neighbor.r)<1||hexDistance(0,0,neighbor.q,neighbor.r)>BUILD_RADIUS)return false;
      const neighborTile=getTileData(neighbor.q,neighbor.r);
      return !neighborTile.isWonder&&!neighborTile.hasResource
        &&!BLOCKED_DISTRICT_TYPES.has(neighborTile.type);
    }).length;
    const familyPotential={
      water:water.coast+water.river+water.fish+water.lake,
      mountain:mountain.mountain+mountain.naturalWonder,
      resource:neighbors.resource,
      desert:neighbors.desert,
      selfTerrain:selfTerrain.vegetation+selfTerrain.rough+selfTerrain.flat
    };
    const opportunityCost=
      familyPotential.water*demand.water*0.45
      +familyPotential.mountain*demand.mountain*0.5
      +familyPotential.resource*demand.resource*0.55
      +familyPotential.desert*demand.desert*0.4
      +familyPotential.selfTerrain*demand.selfTerrain*0.5;
    potentials.set(hexKey(q,r),{
      q,r,distance,water,mountain,resource:neighbors.resource,desert:neighbors.desert,
      selfTerrain,urbanDegree,familyPotential,opportunityCost
    });
  });
  return potentials;
}

function autoPlacePriority(building){
  if(building.category==="Unique")return 0;
  if(isTerrainRestrictedAutoBuilding(building))return 1;
  if(effectiveBuildingAdjacencySources(building).some(rule=>adjacencyFamilyForSource(rule.source))
    ||building.selfTerrainRules.some(rule=>["vegetation","rough","flat"].includes(rule.source)))return 2;
  if(effectiveBuildingAdjacencySources(building).some(rule=>
    ["quarter","district","Culture","Happiness","Science","Gold","Military","Fortification"].includes(rule.source)))return 3;
  return 4;
}

function orderBuildingsForAutoPlace(buildings,age=activeEra()){
  return buildings.map((building,index)=>({
    building,index,priority:autoPlacePriority(building),
    domain:allHexCoords().reduce((count,{q,r})=>count+(evaluateHexForBuilding(q,r,building,{currentAge:age}).valid?1:0),0)
  })).sort((a,b)=>a.priority-b.priority
    ||(a.priority===1?a.domain-b.domain:0)
    ||a.building.name.localeCompare(b.building.name)
    ||a.index-b.index
  ).map(item=>item.building);
}

function buildAutoPlaceUnits(buildings,age=activeEra()){
  const ordered=orderBuildingsForAutoPlace(buildings,age);
  const remaining=new Map(ordered.map(building=>[building.name,building]));
  const units=[];
  while(remaining.size){
    const building=remaining.values().next().value;
    remaining.delete(building.name);
    const pair=getUniquePairFor(building);
    const partner=pair&&remaining.get(pair.partner.name);
    const unitBuildings=partner?[building,partner]:[building];
    if(partner)remaining.delete(partner.name);
    unitBuildings.sort((a,b)=>a.name.localeCompare(b.name));
    units.push({
      key:unitBuildings.map(item=>item.name).join("|"),
      buildings:unitBuildings,
      uniquePair:unitBuildings.length===2&&unitBuildings.every(item=>item.category==="Unique"),
      bridgeEligible:unitBuildings.length===1&&isBridgeWarehouse(unitBuildings[0],age),
      priority:Math.min(...unitBuildings.map(autoPlacePriority))
    });
  }
  return units;
}

function evaluateAutoPlaceUnitAtTile(unit,q,r,age){
  if(!unit||!unit.buildings.length)return null;
  if(unit.uniquePair)return evaluateHexForUniquePair(q,r,unit.buildings[0],unit.buildings[1],age);
  if(unit.buildings[0].category==="Unique"&&q===0&&r===0)return null;
  return evaluateHexForBuilding(q,r,unit.buildings[0],{currentAge:age});
}

function countValidUnitTiles(unit,age){
  return allHexCoords().reduce((count,{q,r})=>
    count+(evaluateAutoPlaceUnitAtTile(unit,q,r,age)?.valid?1:0),0);
}

function countTerrainUnitTiles(unit,age){
  return allHexCoords().reduce((count,{q,r})=>{
    if(unit.uniquePair&&q===0&&r===0)return count;
    return count+(unit.buildings.every(building=>canPlaceBuildingOnHex(q,r,building,age).ok)?1:0);
  },0);
}

function orderAutoPlaceUnits(units,age){
  return units.map((unit,index)=>({
    unit,index,
    domain:countValidUnitTiles(unit,age),
    terrainDomain:countTerrainUnitTiles(unit,age),
    value:unit.buildings.reduce((sum,building)=>sum
      +effectiveBuildingAdjacencySources(building).reduce((adj,rule)=>adj+rule.value,0)
      +building.selfTerrainRules.reduce((self,rule)=>self+Math.max(rule.value,rule.scoreValue||0),0),0)
  })).sort((a,b)=>a.unit.priority-b.unit.priority
    ||(a.unit.priority===1?a.domain-b.domain:0)
    ||(a.unit.priority>=2?b.value-a.value:0)
    ||a.unit.key.localeCompare(b.unit.key)
    ||a.index-b.index
  ).map(item=>{
    item.unit.hasTerrainCandidate=item.terrainDomain>0;
    return item.unit;
  });
}

function autoPlaceCandidateScore(unit,q,r,evaluation,pendingUnits,potentialMap,age=activeEra()){
  let score=evaluation.score;
  score-=autoPlaceOpportunityCost(q,r,unit,evaluation,potentialMap,age);
  if(unit.bridgeEligible&&(q===0&&r===0))score-=1.5;
  unit.buildings.forEach(building=>{
    if(building.ageless&&building.placement.singleSlot
      &&building.adjRules.some(rule=>rule.source==="quarter")){
      const potential=potentialMap.get(hexKey(q,r));
      score+=(potential?potential.urbanDegree:0)*0.45+(evaluation.dist<=2?1.25:0);
    }
  });
  if(!unit.uniquePair&&evaluation.afterRecords&&evaluation.afterRecords.length===1
    &&!unit.buildings.some(building=>building.placement.singleSlot)){
    const tile=getTileData(q,r);
    const firstTerrain=canPlaceBuildingOnHex(q,r,unit.buildings[0],age);
    const firstPlacement=resolveBuildingPlacementOnTile(q,r,tile,unit.buildings[0],age,firstTerrain);
    if(firstPlacement.ok&&pendingUnits.some(other=>other!==unit&&!other.uniquePair
      &&other.buildings.length===1&&!other.buildings[0].placement.singleSlot
      &&(()=>{const terrain=canPlaceBuildingOnHex(q,r,other.buildings[0],age);
        return resolveBuildingPlacementOnTile(q,r,{...tile,buildings:evaluation.afterRecords},other.buildings[0],age,terrain).ok;
      })()))score+=2.25;
  }
  return score;
}

function restoreSettlementTiles(snapshot){
  activeSettlement().hexData=JSON.parse(JSON.stringify(snapshot));
}

function isBridgeWarehouse(building,age){
  return Boolean(building&&building.bridgeEligible&&building.age===age);
}

function compareCoordinatePaths(a,b){
  const length=Math.min(a.length,b.length);
  for(let index=0;index<length;index++){
    const difference=compareHexCoords(a[index],b[index]);
    if(difference)return difference;
  }
  return a.length-b.length;
}

function findMinimumOpportunityPath(q,r,pendingUnits,age,potentialMap){
  const targetKey=hexKey(q,r);
  const connected=connectedUrbanTileKeys();
  if(connected.has(targetKey))return {steps:[],cost:0};
  const queue=[...connected].map(key=>({coord:parseHexKey(key),path:[],cost:0}))
    .sort((a,b)=>compareHexCoords(a.coord,b.coord));
  const bestCosts=new Map(queue.map(state=>[hexKey(state.coord.q,state.coord.r),0]));
  while(queue.length){
    queue.sort((a,b)=>a.cost-b.cost||compareCoordinatePaths(a.path,b.path)
      ||compareHexCoords(a.coord,b.coord));
    const state=queue.shift();
    const stateKey=hexKey(state.coord.q,state.coord.r);
    if(state.cost>bestCosts.get(stateKey)+0.0001)continue;
    if(stateKey===targetKey)return {steps:state.path,cost:state.cost};
    getHexNeighbors(state.coord.q,state.coord.r).sort(compareHexCoords).forEach(next=>{
      const distance=hexDistance(0,0,next.q,next.r);
      if(distance<1||distance>BUILD_RADIUS)return;
      const key=hexKey(next.q,next.r);
      if(connected.has(key)||state.path.some(step=>step.q===next.q&&step.r===next.r))return;
      const tile=getTileData(next.q,next.r);
      const isTarget=key===targetKey;
      const isExistingConnector=isUrbanConnectorTile(tile);
      if(!isTarget&&!isExistingConnector
        &&!pendingUnits.some(unit=>evaluateAutoPlaceUnitAtTile(unit,next.q,next.r,age)?.valid))return;
      const potential=potentialMap.get(key);
      const nextCost=state.cost+(isTarget||isExistingConnector?0:(potential?potential.opportunityCost:0));
      if(bestCosts.has(key)&&bestCosts.get(key)<=nextCost+0.0001)return;
      bestCosts.set(key,nextCost);
      queue.push({coord:next,path:[...state.path,next],cost:nextCost});
    });
  }
  return null;
}

function findBridgeWarehousePlacement(targetUnit,targetCandidate,pendingUnits,age,potentialMap){
  const path=findMinimumOpportunityPath(targetCandidate.q,targetCandidate.r,pendingUnits,age,potentialMap);
  if(!path||path.steps.length<2)return null;
  const targetKey=hexKey(targetCandidate.q,targetCandidate.r);
  const bridgeStep=path.steps.find(step=>hexKey(step.q,step.r)!==targetKey
    &&!isUrbanConnectorTile(getTileData(step.q,step.r)));
  if(!bridgeStep)return null;
  const connected=connectedUrbanTileKeys();
  const options=pendingUnits.filter(unit=>unit!==targetUnit)
    .sort((a,b)=>Number(b.bridgeEligible)-Number(a.bridgeEligible)
      ||b.priority-a.priority||a.key.localeCompare(b.key));
  let best=null;
  options.forEach(unit=>{
    const evaluation=evaluateAutoPlaceUnitAtTile(unit,bridgeStep.q,bridgeStep.r,age);
    if(!evaluation||!evaluation.valid||!isConnectedUrbanPlacement(bridgeStep.q,bridgeStep.r,connected))return;
    const score=autoPlaceCandidateScore(unit,bridgeStep.q,bridgeStep.r,evaluation,pendingUnits,potentialMap,age)
      +(unit.bridgeEligible?3:0);
    if(!best||score>best.score+0.0001)best={unit,q:bridgeStep.q,r:bridgeStep.r,evaluation,score,path};
  });
  return best;
}

function hasPendingUniquePartner(building){
  return building.category==="Unique"&&availableIndividualBuildings().some(candidate=>
    candidate.category==="Unique"&&candidate.uniqueTo===building.uniqueTo&&candidate.name!==building.name
    &&!findBuildingPosition(candidate.name)
  );
}

function isAutoPlaceEvaluationAllowed(building,evaluation,uniquePartnerPending){
  return Boolean(evaluation&&evaluation.valid
    &&!(uniquePartnerPending&&evaluation.mode==="pair"&&!evaluation.uniquePair));
}

function findBestAutoPlaceUnitCandidate(unit,pendingUnits,age,potentialMap,connectedOnly=true,avoidCenterWhileDeep=false){
  let best=null;
  const connected=connectedOnly?connectedUrbanTileKeys():null;
  const avoidCenter=avoidCenterWhileDeep&&unit.bridgeEligible;
  if(unit.uniquePair){
    const pairBest=findBestUniquePairPlacement({
      building:unit.buildings[0],partner:unit.buildings[1]
    },age,connectedOnly);
    if(!pairBest)return null;
    return {
      ...pairBest,
      dist:hexDistance(0,0,pairBest.q,pairBest.r),
      score:autoPlaceCandidateScore(unit,pairBest.q,pairBest.r,pairBest.evaluation,pendingUnits,potentialMap,age)
    };
  }
  const uniquePair=unit.buildings.length===1&&unit.buildings[0].category==="Unique"
    ?getUniquePairFor(unit.buildings[0]):null;
  if(uniquePair&&pendingUnits.some(other=>other!==unit&&other.buildings.some(building=>
    building.name===uniquePair.partner.name)))return null;
  allHexCoords().sort(compareHexCoords).forEach(({q,r})=>{
    if(avoidCenter&&q===0&&r===0)return;
    const evaluation=evaluateAutoPlaceUnitAtTile(unit,q,r,age);
    if(!evaluation||!evaluation.valid)return;
    if(unit.buildings.length===1&&!isAutoPlaceEvaluationAllowed(unit.buildings[0],evaluation,
      hasPendingUniquePartner(unit.buildings[0])))return;
    if(connectedOnly&&!isConnectedUrbanPlacement(q,r,connected))return;
    const score=autoPlaceCandidateScore(unit,q,r,evaluation,pendingUnits,potentialMap,age);
    if(!best||score>best.score+0.0001
      ||(Math.abs(score-best.score)<=0.0001&&compareHexCoords({q,r},best)<0)){
      best={q,r,dist:hexDistance(0,0,q,r),evaluation,score};
    }
  });
  return best;
}

function autoPlaceOpportunityWeight(building){
  const roles=buildingRoleSet(building);
  if(roles.some(role=>["Culture","Happiness","Science"].includes(role)))return 1.5;
  if(isWarehouse(building)||roles.some(role=>["Food","Gold","Production"].includes(role)))return 0.8;
  return 1;
}

function autoPlaceOpportunityCost(q,r,unit,evaluation,potentialMap,age){
  const potential=potentialMap.get(hexKey(q,r));
  if(!potential)return 0;
  const gain=weightedYieldTotal(evaluation.adjMap||emptyYieldMap())
    +(evaluation.placementTerrainBonus||0);
  const weight=unit.buildings.reduce((total,building)=>total+autoPlaceOpportunityWeight(building),0)
    /unit.buildings.length;
  if(gain<=0.001)return potential.opportunityCost*weight*0.8;
  return Math.max(0,potential.opportunityCost*weight*0.35-gain*0.75);
}

function uniqueQuarterSignatures(age){
  const signatures=new Set();
  allHexCoords().forEach(({q,r})=>{
    const key=hexKey(q,r);
    const records=activeBuildingRecords(getTileData(q,r).buildings,age);
    if(isUniqueQuarterTile({buildings:records},age))signatures.add(key+"|"+records.map(record=>record.name).sort().join("|"));
  });
  return signatures;
}

function preservesUrbanConnectivity(previousConnected,requiredKeys){
  const connected=connectedUrbanTileKeys();
  for(const key of previousConnected){
    const {q,r}=parseHexKey(key);
    if(isUrbanConnectorTile(getTileData(q,r))&&!connected.has(key))return false;
  }
  return requiredKeys.every(key=>connected.has(key))
    &&Object.keys(activeSettlement().hexData).every(key=>{
      const {q,r}=parseHexKey(key);
      return !isUrbanConnectorTile(getTileData(q,r))||connected.has(key);
    });
}

function isTerrainRestrictedAutoBuilding(building){
  return building.placement.req!=="any";
}

function areUrbanConnectorsConnected(){
  return allUrbanConnectorsConnectedInMap(activeSettlement().hexData);
}

function calculateAutoPlaceObjectiveScore(age,potentialMap){
  let score=calculateSettlementTacticalScore(age);
  allHexCoords().forEach(({q,r})=>{
    const key=hexKey(q,r);
    const potential=potentialMap.get(key);
    if(!potential)return;
    const tile=getTileData(q,r);
    if(tile.isWonder){
      score-=potential.opportunityCost*0.35;
      return;
    }
    const active=activeBuildingRecords(tile.buildings,age);
    if(!active.length)return;
    const counts=countNeighborFeatures(q,r,age);
    const realized=active.reduce((sum,record)=>{
      const building=BUILDING_BY_NAME.get(record.name);
      return sum+(building?buildingAdjacencyOnNeighbors(building,counts,tile,q,r)
        +buildingTerrainPlacementBonus(building,tile.type):0);
    },0);
    if(realized<=0.001)score-=potential.opportunityCost*0.35;
  });
  return score;
}

function unitCanMoveInEra(unit,age){
  return unit.buildings.every(building=>!isAgelessBuildingName(building.name)
    &&building.age===age);
}

function getPlacedAutoPlaceUnits(age){
  const units=[];
  allHexCoords().sort(compareHexCoords).forEach(({q,r})=>{
    const tile=getTileData(q,r);
    activeBuildingRecords(tile.buildings,age).forEach(record=>{
      if(record.age!==age||isAgelessBuildingName(record.name))return;
      const building=BUILDING_BY_NAME.get(record.name);
      if(building)units.push({
        key:record.name,buildings:[building],q,r,
        uniquePair:false
      });
    });
  });
  return units.sort((a,b)=>a.key.localeCompare(b.key)||compareHexCoords(a,b));
}

function removeAutoPlaceUnit(unit,age){
  const tile=getTileData(unit.q,unit.r);
  if(!unitCanMoveInEra(unit,age)||!unit.buildings.every(building=>
    tile.buildings.some(record=>record.name===building.name&&record.age===age)))return false;
  const names=new Set(unit.buildings.map(building=>building.name));
  setTileData(unit.q,unit.r,{
    type:tile.type,hasResource:tile.hasResource,resourceType:tile.resourceType,
    isDesert:tile.isDesert,isWonder:false,
    buildings:tile.buildings.filter(record=>!names.has(record.name)),
    specialists:tile.specialists
  },true);
  return true;
}

function commitAutoPlaceUnit(unit,q,r,age){
  const evaluation=evaluateAutoPlaceUnitAtTile(unit,q,r,age);
  if(!evaluation||!evaluation.valid)return false;
  const tile=getTileData(q,r);
  setTileData(q,r,{
    type:tile.type,hasResource:tile.hasResource,resourceType:tile.resourceType,
    isDesert:tile.isDesert,isWonder:false,
    buildings:evaluation.afterRecords,specialists:tile.specialists
  },true);
  return true;
}

function refineAutoPlacements(age,potentialMap){
  let accepted=0;
  let totalScoreChecks=0;
  for(let pass=0;pass<4&&accepted<60&&totalScoreChecks<24;pass++){
    const baseline=JSON.parse(JSON.stringify(activeSettlement().hexData));
    const connectedBefore=connectedUrbanTileKeys();
    const uniqueBefore=uniqueQuarterSignatures(age);
    const currentScore=calculateAutoPlaceObjectiveScore(age,potentialMap);
    let bestScore=currentScore;
    let bestTiles=null;
    const movable=getPlacedAutoPlaceUnits(age);
    let relocationScoreChecks=0;
    const coordinates=allHexCoords().sort(compareHexCoords);
    const relocationStride=Math.max(1,Math.ceil(movable.length*coordinates.length/24));
    let relocationIndex=0;

    movable.forEach(unit=>{
      if(relocationScoreChecks>=8||totalScoreChecks>=24)return;
      let unitScoreChecks=0;
      const sourceKey=hexKey(unit.q,unit.r);
      coordinates.forEach(({q,r})=>{
        const sampled=relocationIndex++%relocationStride===0;
        if(!sampled)return;
        if(relocationScoreChecks>=8||unitScoreChecks>=1||totalScoreChecks>=24)return;
        const destinationKey=hexKey(q,r);
        if(destinationKey===sourceKey)return;
        restoreSettlementTiles(baseline);
        if(!removeAutoPlaceUnit(unit,age))return;
        const evaluation=evaluateAutoPlaceUnitAtTile(unit,q,r,age);
        if(!evaluation||!evaluation.valid||!commitAutoPlaceUnit(unit,q,r,age))return;
        if(!preservesUrbanConnectivity(connectedBefore,[destinationKey]))return;
        const uniqueAfter=uniqueQuarterSignatures(age);
        if([...uniqueBefore].some(signature=>!uniqueAfter.has(signature)))return;
        const score=calculateAutoPlaceObjectiveScore(age,potentialMap);
        relocationScoreChecks++;
        unitScoreChecks++;
        totalScoreChecks++;
        if(score>bestScore+0.001){
          bestScore=score;
          bestTiles=JSON.parse(JSON.stringify(activeSettlement().hexData));
        }
      });
    });

    let swapChecks=0;
    let swapScoreChecks=0;
    for(let first=0;first<movable.length&&swapChecks<24&&totalScoreChecks<24;first++){
      let firstSwapScoreChecks=0;
      for(let second=first+1;second<movable.length&&swapChecks<24&&totalScoreChecks<24;second++){
        const a=movable[first],b=movable[second];
        if(hexKey(a.q,a.r)===hexKey(b.q,b.r))continue;
        swapChecks++;
        restoreSettlementTiles(baseline);
        if(!removeAutoPlaceUnit(a,age)||!removeAutoPlaceUnit(b,age))continue;
        const evaluationA=evaluateAutoPlaceUnitAtTile(a,b.q,b.r,age);
        if(!evaluationA||!evaluationA.valid||!commitAutoPlaceUnit(a,b.q,b.r,age))continue;
        const evaluationB=evaluateAutoPlaceUnitAtTile(b,a.q,a.r,age);
        if(!evaluationB||!evaluationB.valid||!commitAutoPlaceUnit(b,a.q,a.r,age))continue;
        if(!preservesUrbanConnectivity(connectedBefore,[hexKey(a.q,a.r),hexKey(b.q,b.r)]))continue;
        const uniqueAfter=uniqueQuarterSignatures(age);
        if([...uniqueBefore].some(signature=>!uniqueAfter.has(signature)))continue;
        if(swapScoreChecks>=4||firstSwapScoreChecks>=1)continue;
        const score=calculateAutoPlaceObjectiveScore(age,potentialMap);
        swapScoreChecks++;
        firstSwapScoreChecks++;
        totalScoreChecks++;
        if(score>bestScore+0.001){
          bestScore=score;
          bestTiles=JSON.parse(JSON.stringify(activeSettlement().hexData));
        }
      }
    }
    if(!bestTiles){
      restoreSettlementTiles(baseline);
      break;
    }
    restoreSettlementTiles(bestTiles);
    accepted++;
  }
  return accepted;
}

function isAutoWonderCandidate(q,r){
  if((q===0&&r===0)||hexDistance(0,0,q,r)>BUILD_RADIUS)return false;
  const tile=getTileData(q,r);
  const placeableTerrain=tile.type==="mountain"?canPlaceMountainWonderAt(q,r):ALL_WONDER_TILES.includes(tile.type);
  return placeableTerrain&&tile.type!=="coast"
    &&!tile.hasResource&&!tile.isWonder&&tile.buildings.length===0;
}

function wonderAdjacencyWeight(building){
  return effectiveBuildingAdjacencySources(building).some(rule=>rule.source==="built_wonder")?1.75:1;
}

function wonderPotentialAtTile(q,r,pendingUnits,age){
  const tile=getTileData(q,r);
  const options=[];
  pendingUnits.forEach(unit=>{
    const evaluation=evaluateAutoPlaceUnitAtTile(unit,q,r,age);
    if(!evaluation||!evaluation.valid)return;
    const occupiedSlots=tile.buildings.length;
    if(unit.uniquePair){
      if(occupiedSlots>0)return;
    }else{
      const hasFreeSlot=occupiedSlots<2;
      const terrain=canPlaceBuildingOnHex(q,r,unit.buildings[0],age);
      if(!hasFreeSlot||!terrain.ok)return;
    }
    const gain=unit.buildings.reduce((sum,building)=>sum
      +weightedYieldTotal(buildingAdjacencyYieldMap(building,SINGLE_WONDER_NEIGHBOR))
        *wonderAdjacencyWeight(building)*2.2,0);
    if(gain>0)options.push({unit,gain});
  });
  options.sort((a,b)=>b.gain-a.gain||a.unit.key.localeCompare(b.unit.key));
  if(tile.buildings.length>=2)return 0;
  const picked=[];
  let slots=(q===0&&r===0?1:2)-tile.buildings.length;
  for(const option of options){
    if(option.unit.buildings.length>slots)continue;
    if(option.unit.buildings.some(building=>building.placement.singleSlot)&&tile.buildings.length>0)continue;
    picked.push(option);
    slots-=option.unit.buildings.length;
    if(slots<=0)break;
  }
  return picked.reduce((sum,option)=>sum+option.gain,0);
}

function autoPlaceWonders(age,plannedUnits,potentialMap){
  const placedBeneficiaries=activeSettlementBuildings(age).some(({record})=>{
    const building=BUILDING_BY_NAME.get(record.name);
    return Boolean(building&&buildingWonderBonus(building)>0);
  });
  const pendingBeneficiaries=plannedUnits.some(unit=>unit.buildings.some(building=>buildingWonderBonus(building)>0));
  const beneficiaries=placedBeneficiaries||pendingBeneficiaries;
  if(!beneficiaries)return 0;
  const activeCount=activeSettlementBuildings(age).length
    +plannedUnits.reduce((sum,unit)=>sum+unit.buildings.length,0);
  const targetCount=Math.min(3,Math.max(1,Math.ceil(activeCount/3)));
  let remaining=Math.max(0,targetCount-findAllPlacedWonders().length);
  let placed=0;
  const targetCache=plannedUnits.map(unit=>
    findBestAutoPlaceUnitCandidate(unit,plannedUnits,age,potentialMap,false)
  );
  const futurePotentialCache=new Map();
  while(remaining>0){
    let best=null;
    allHexCoords().sort(compareHexCoords).forEach(({q,r})=>{
      if(!isAutoWonderCandidate(q,r)||!isConnectedUrbanPlacement(q,r))return;
      if(!evaluateHexForWonder(q,r).valid)return;
      const actualGain=getHexNeighbors(q,r).reduce((sum,neighbor)=>{
        const distance=hexDistance(0,0,neighbor.q,neighbor.r);
        if(distance>BUILD_RADIUS)return sum;
        const proximityWeight=distance===0?1:Math.max(0.55,1-(distance-1)*0.15);
        return sum+activeBuildingRecords(getTileData(neighbor.q,neighbor.r).buildings,age)
          .reduce((gain,record)=>{
            const building=BUILDING_BY_NAME.get(record.name);
            return gain+(building?weightedYieldTotal(
              buildingAdjacencyYieldMap(building,SINGLE_WONDER_NEIGHBOR)
            )*2.2*proximityWeight:0);
          },0);
      },0);
      const futureGain=getHexNeighbors(q,r).reduce((sum,neighbor)=>{
        if(hexDistance(0,0,neighbor.q,neighbor.r)>BUILD_RADIUS)return sum;
        const neighborTile=getTileData(neighbor.q,neighbor.r);
        if(neighborTile.isWonder)return sum;
        const placedGain=activeBuildingRecords(neighborTile.buildings,age).reduce((gain,record)=>{
          const building=BUILDING_BY_NAME.get(record.name);
          return gain+(building?weightedYieldTotal(
            buildingAdjacencyYieldMap(building,SINGLE_WONDER_NEIGHBOR)
          )*2.2:0);
        },0);
        const key=hexKey(neighbor.q,neighbor.r);
        if(!futurePotentialCache.has(key)){
          futurePotentialCache.set(key,wonderPotentialAtTile(neighbor.q,neighbor.r,plannedUnits,age));
        }
        return sum+placedGain+futurePotentialCache.get(key);
      },0);
      if(futureGain<=0)return;
      if(targetCache.some(target=>target&&hexKey(target.q,target.r)===hexKey(q,r)))return;
      const potential=potentialMap.get(hexKey(q,r));
      const netGain=actualGain-(potential?potential.opportunityCost*0.35:0)+futureGain*0.55;
      if(netGain>0&&(!best||netGain>best.netGain+0.0001)){
        best={q,r,netGain};
      }
    });
    if(!best)break;
    const snapshot=JSON.parse(JSON.stringify(activeSettlement().hexData));
    const tile=getTileData(best.q,best.r);
    setTileData(best.q,best.r,{
      type:tile.type,hasResource:false,resourceType:null,
      isDesert:tile.isDesert,isWonder:true,placedAge:age,
      autoPlaced:true,buildings:[],specialists:0
    },true);
    if(!areUrbanConnectorsConnected()){
      restoreSettlementTiles(snapshot);
      break;
    }
    placed++;
    remaining--;
  }
  return placed;
}

function findBestUniquePairPlacement(pair,age,connectedOnly=true){
  if(!pair)return null;
  const connected=connectedOnly?connectedUrbanTileKeys():null;
  let best=null;
  allHexCoords().sort(compareHexCoords).forEach(({q,r})=>{
    if(q===0&&r===0)return;
    const evaluation=evaluateHexForUniquePair(q,r,pair.building,pair.partner,age);
    if(!evaluation||(connectedOnly&&!isConnectedUrbanPlacement(q,r,connected)))return;
    if(!best||evaluation.score>best.evaluation.score+0.0001
      ||(Math.abs(evaluation.score-best.evaluation.score)<=0.0001
        &&compareHexCoords({q,r},best)<0))best={q,r,evaluation};
  });
  return best;
}

function autoPlaceCurrentEra(availableBuildings=availableIndividualBuildings(),age=activeEra()){
  const eraBuildings=availableBuildings.filter(building=>building.age===age);
  const unplaced=eraBuildings.filter(building=>!findBuildingPosition(building.name));
  const units=buildAutoPlaceUnits(unplaced,age);
  const potentialMap=computeTilePotentialMap(eraBuildings,age);
  if(!areUrbanConnectorsConnected())return {success:false,reason:"disconnected"};
  const ordered=orderAutoPlaceUnits(units,age);
  const viableUnits=ordered.filter(unit=>unit.hasTerrainCandidate);
  const snapshotBeforeWonders=JSON.parse(JSON.stringify(activeSettlement().hexData));
  const autoWondersPlaced=autoPlaceWonders(age,viableUnits,potentialMap);
  if(!unplaced.length&&!autoWondersPlaced){
    return {success:true,noOp:true,placedNames:[],autoWondersPlaced:0,refinementMoves:0};
  }
  let pending=viableUnits.slice();
  const placedNames=[];
  while(pending.length){
    let placedUnit=null;
    const targetUnit=pending[0];
    const disconnectedTarget=findBestAutoPlaceUnitCandidate(
      targetUnit,pending,age,potentialMap,false
    );
    if(disconnectedTarget&&disconnectedTarget.dist>=2
      &&!isConnectedUrbanPlacement(disconnectedTarget.q,disconnectedTarget.r)){
      const bridge=findBridgeWarehousePlacement(targetUnit,disconnectedTarget,pending,age,potentialMap);
      if(bridge){
        const snapshot=JSON.parse(JSON.stringify(activeSettlement().hexData));
        if(commitAutoPlaceUnit(bridge.unit,bridge.q,bridge.r,age)&&areUrbanConnectorsConnected()){
          placedUnit=bridge.unit;
          pending=pending.filter(unit=>unit!==bridge.unit);
          bridge.unit.buildings.forEach(building=>placedNames.push(building.name));
        }else restoreSettlementTiles(snapshot);
      }
    }
    if(!placedUnit&&disconnectedTarget
      &&isConnectedUrbanPlacement(disconnectedTarget.q,disconnectedTarget.r)){
      const snapshot=JSON.parse(JSON.stringify(activeSettlement().hexData));
      if(commitAutoPlaceUnit(targetUnit,disconnectedTarget.q,disconnectedTarget.r,age)
        &&areUrbanConnectorsConnected()){
        placedUnit=targetUnit;
        placedNames.push(...targetUnit.buildings.map(building=>building.name));
        pending=pending.filter(unit=>unit!==targetUnit);
      }else restoreSettlementTiles(snapshot);
    }
    if(placedUnit)continue;
    const avoidCenter=Boolean(disconnectedTarget&&disconnectedTarget.dist>=2
      &&!isConnectedUrbanPlacement(disconnectedTarget.q,disconnectedTarget.r));
    for(const unit of pending){
      const best=findBestAutoPlaceUnitCandidate(unit,pending,age,potentialMap,true,avoidCenter);
      if(!best)continue;
      const snapshot=JSON.parse(JSON.stringify(activeSettlement().hexData));
      if(!commitAutoPlaceUnit(unit,best.q,best.r,age)||!areUrbanConnectorsConnected()){
        restoreSettlementTiles(snapshot);
        continue;
      }
      placedUnit=unit;
      placedNames.push(...unit.buildings.map(building=>building.name));
      pending=pending.filter(candidate=>candidate!==unit);
      break;
    }
    if(!placedUnit)break;
  }
  if(unplaced.length&&!placedNames.length){
    restoreSettlementTiles(snapshotBeforeWonders);
    return {
      success:false,
      reason:"no-placement",
      remaining:unplaced.filter(building=>!findBuildingPosition(building.name)).map(building=>building.name)
    };
  }
  if(!areUrbanConnectorsConnected()){
    restoreSettlementTiles(snapshotBeforeWonders);
    return {success:false,reason:"disconnected-placement"};
  }
  const refinementMoves=refineAutoPlacements(age,potentialMap);
  return {success:true,placedNames,autoWondersPlaced,refinementMoves};
}
  return {
    autoPlaceCurrentEra,
    autoPlaceWonders,
    buildAutoPlaceUnits,
    computeTilePotentialMap,
    findBestAutoPlaceUnitCandidate,
    orderAutoPlaceUnits,
    orderBuildingsForAutoPlace,
    refineAutoPlacements
  };
}

function createRuntimeDependencies(input) {
  let tiles = JSON.parse(JSON.stringify(input.tiles || {}));
  const era = input.era || "Antiquity";
  const buildings = input.buildings || [];
  const context = { ...input.strategyContext, isCapital: Boolean(input.isCapital ?? input.strategyContext?.isCapital) };
  const getTileData = (q, r) => {
    const raw = tiles[hexKey(q, r)];
    if (!raw) return { type: q === 0 && r === 0 ? "center" : "empty", hasResource: false, resourceType: null, isDesert: false, isWonder: false, buildings: [], specialists: 0 };
    return { ...raw, type: q === 0 && r === 0 ? "center" : raw.type, buildings: Array.isArray(raw.buildings) ? raw.buildings : [] };
  };
  const findAllPlacedWonders = () => Object.entries(tiles).flatMap(([key, tile]) => {
    if (!tile?.isWonder) return [];
    const { q, r } = parseHexKey(key);
    return [{ key, q, r, tile: getTileData(q, r) }];
  });
  const yieldEngine = createYieldEngine({ getTileData, currentStrategyContext: () => context });
  const placementEngine = createPlacementEngine({
    getTileData,
    countNeighborFeatures: (...args) => yieldEngine.countNeighborFeatures(...args),
    activeRecordsFormQuarter: records => yieldEngine.activeRecordsFormQuarter(records),
    currentStrategyContext: () => context,
    findAllPlacedWonders
  });
  const activeBuildingRecords = (records, currentAge = era) => yieldEngine.activeBuildingRecords(records, currentAge);
  const findBuildingPosition = name => {
    for (const [key, tile] of Object.entries(tiles)) {
      if ((tile.buildings || []).some(record => record.name === name)) {
        const { q, r } = parseHexKey(key);
        return { key, q, r, tile: getTileData(q, r) };
      }
    }
    return null;
  };
  const setTileData = (q, r, data) => {
    const key = hexKey(q, r);
    const isCenter = q === 0 && r === 0;
    const previous = tiles[key];
    const isWonder = !isCenter && Boolean(data.isWonder);
    const records = (isWonder ? [] : (data.buildings || [])).slice(0, isCenter ? 1 : 2).map(record => {
      const catalog = BUILDING_BY_NAME.get(canonicalBuildingName(typeof record === "string" ? record : record?.name));
      if (!catalog) return null;
      return {
        name: catalog.name,
        age: typeof record === "object" && record.age ? record.age : era,
        isAgeless: isAgelessBuildingName(catalog.name),
        singleSlot: Boolean(record?.singleSlot || isSingleSlotBuildingName(catalog.name))
      };
    }).filter(Boolean);
    const active = records.some(record => ["current", "ageless"].includes(buildingAgeStatus(record, era)));
    const clean = {
      type: isCenter ? "center" : (VALID_TILE_TYPES.has(data.type) ? data.type : "empty"),
      hasResource: isCenter ? false : Boolean(data.hasResource),
      resourceType: isCenter || !data.hasResource ? null : (data.resourceType === "fish" || (!data.resourceType && previous?.resourceType === "fish") ? "fish" : "generic"),
      isDesert: isCenter ? false : Boolean(data.isDesert),
      buildings: records,
      placedAge: isCenter ? null : (isWonder ? (data.placedAge || era) : null),
      isAgeless: isCenter ? false : isWonder,
      isWonder,
      ...(isWonder && data.autoPlaced ? { autoPlaced: true } : {}),
      specialists: !isWonder && active ? Math.max(0, Math.min(4, Number(data.specialists || 0))) : 0
    };
    if (!isCenter && clean.type === "empty" && !clean.hasResource && !clean.isWonder && !clean.buildings.length && !clean.isDesert) delete tiles[key];
    else tiles[key] = clean;
  };
  const canPlaceMountainWonderAt = (q, r) => context.mountainWonder
    && getTileData(q, r).type === "mountain"
    && !findAllPlacedWonders().some(wonder => wonder.key !== hexKey(q, r) && wonder.tile.type === "mountain");
  const evaluateHexForBuilding = (q, r, building, options = {}) => {
    const age = options.currentAge || era;
    const dist = hexDistance(0, 0, q, r);
    const isOuter = dist > BUILD_RADIUS;
    const proximityWeight = isOuter ? 0 : (dist === 0 ? 1 : Math.max(0.55, 1 - (dist - 1) * 0.15));
    const tile = getTileData(q, r);
    const alreadyPlaced = tile.buildings.some(record => record.name === building.name);
    const beforeRecords = alreadyPlaced ? tile.buildings.filter(record => record.name !== building.name) : tile.buildings.slice();
    const terrain = placementEngine.canPlaceBuildingOnHex(q, r, building, age);
    const placement = placementEngine.resolveBuildingPlacementOnTile(q, r, { ...tile, buildings: beforeRecords }, building, age, terrain);
    const afterRecords = beforeRecords.slice();
    if (placement.ok && placement.replaceIndex >= 0) afterRecords.splice(placement.replaceIndex, 1);
    if (placement.ok) afterRecords.push({ ...buildingRecordFromCatalog(building), age });
    const neighborCounts = yieldEngine.countNeighborFeatures(q, r, age);
    const map = yieldEngine.emptyYieldMap();
    yieldEngine.addYieldMaps(map, yieldEngine.buildingAdjacencyYieldMap(building, neighborCounts));
    yieldEngine.addYieldMaps(map, yieldEngine.buildingTerrainYieldMap(building, tile, neighborCounts, q, r));
    yieldEngine.addYieldMaps(map, yieldEngine.quarterBonusYieldMap(afterRecords, q, r, age));
    yieldEngine.addYieldMaps(map, yieldEngine.quarterBonusYieldMap(beforeRecords, q, r, age), -1);
    const neighborDelta = placement.ok ? yieldEngine.buildingAdjacencyDeltaForNeighbors(q, r, beforeRecords, afterRecords, age) : 0;
    const neighborAdjacencyDelta = neighborDelta;
    const palaceDelta = yieldEngine.palaceAdjacencyDeltaForTile(q, r, beforeRecords, afterRecords, age);
    const pair = placement.ok && placement.mode === "pair";
    const overbuild = placement.ok && placement.mode === "overbuild";
    const uniquePair = placement.ok && building.category === "Unique" && afterRecords.some(record => getUniquePairFor(building)?.partner.name === record.name);
    const mode = alreadyPlaced ? "placed" : placement.mode;
    const score = placement.ok
      ? ((yieldEngine.weightedYieldTotal(map, context) + yieldEngine.buildingTerrainPlacementBonus(building, tile.type)
        + neighborDelta + yieldEngine.weightedYieldTotal(palaceDelta, context)) * 2.2
        + (BUILD_RADIUS + 1 - dist) * 0.75) * proximityWeight
        + (pair ? 4.5 : 0) + (overbuild ? 2.5 + context.overbuildIncentive : 0) + (uniquePair ? 8 : 0)
      : 0;
    return {
      dist, isOuter, proximityWeight, valid: placement.ok, score, reason: placement.reason,
      mode, replaceIndex: placement.replaceIndex, afterRecords, adjYield: yieldEngine.sumYieldMap(map),
      neighborCounts, pair, overbuild, uniquePair,
      placementTerrainBonus: yieldEngine.buildingTerrainPlacementBonus(building, tile.type),
      neighborAdjacencyDelta
    };
  };
  const evaluateHexForUniquePair = (q, r, first, second, age) => {
    const tile = getTileData(q, r);
    const firstPlacement = placementEngine.resolveBuildingPlacementOnTile(q, r, tile, first, age, placementEngine.canPlaceBuildingOnHex(q, r, first, age));
    if (!firstPlacement.ok) return null;
    const afterFirst = tile.buildings.slice();
    if (firstPlacement.replaceIndex >= 0) afterFirst.splice(firstPlacement.replaceIndex, 1);
    afterFirst.push({ ...buildingRecordFromCatalog(first), age });
    const secondPlacement = placementEngine.resolveBuildingPlacementOnTile(q, r, { ...tile, buildings: afterFirst }, second, age, placementEngine.canPlaceBuildingOnHex(q, r, second, age));
    if (!secondPlacement.ok) return null;
    const afterRecords = afterFirst.slice();
    if (secondPlacement.replaceIndex >= 0) afterRecords.splice(secondPlacement.replaceIndex, 1);
    afterRecords.push({ ...buildingRecordFromCatalog(second), age });
    if (!isUniqueQuarterTile({ buildings: afterRecords }, age)) return null;
    const dist = hexDistance(0, 0, q, r);
    const proximity = dist === 0 ? 1 : Math.max(0.55, 1 - (dist - 1) * 0.15);
    const neighborCounts = yieldEngine.countNeighborFeatures(q, r, age);
    const neighborDelta = yieldEngine.buildingAdjacencyDeltaForNeighbors(q, r, tile.buildings, afterRecords, age);
    const palaceDelta = yieldEngine.weightedYieldTotal(yieldEngine.palaceAdjacencyDeltaForTile(q, r, tile.buildings, afterRecords, age), context);
    const quarterBefore = yieldEngine.quarterBonusYieldMap(tile.buildings, q, r, age, context);
    const quarterAfter = yieldEngine.quarterBonusYieldMap(afterRecords, q, r, age, context);
    const terrainScore = yieldEngine.buildingTerrainPlacementBonus(first, tile.type) + yieldEngine.buildingTerrainPlacementBonus(second, tile.type);
    const ownScore = yieldEngine.weightedYieldTotal(yieldEngine.buildingAdjacencyYieldMap(first, neighborCounts), context)
      + yieldEngine.weightedYieldTotal(yieldEngine.buildingTerrainYieldMap(first, tile, neighborCounts, q, r), context)
      + yieldEngine.weightedYieldTotal(yieldEngine.buildingAdjacencyYieldMap(second, neighborCounts), context)
      + yieldEngine.weightedYieldTotal(yieldEngine.buildingTerrainYieldMap(second, tile, neighborCounts, q, r), context);
    const score = ((ownScore + terrainScore + neighborDelta + palaceDelta
      + yieldEngine.weightedYieldTotal(quarterAfter, context) - yieldEngine.weightedYieldTotal(quarterBefore, context)) * 2.2
      + 2 * (BUILD_RADIUS + 1 - dist) * 0.75) * proximity + 4.5 + 8;
    const adjYield = yieldEngine.sumYieldMap(yieldEngine.buildingAdjacencyYieldMap(first, neighborCounts))
      + yieldEngine.sumYieldMap(yieldEngine.buildingTerrainYieldMap(first, tile, neighborCounts, q, r))
      + yieldEngine.sumYieldMap(yieldEngine.buildingAdjacencyYieldMap(second, neighborCounts))
      + yieldEngine.sumYieldMap(yieldEngine.buildingTerrainYieldMap(second, tile, neighborCounts, q, r))
      + yieldEngine.sumYieldMap(quarterAfter) - yieldEngine.sumYieldMap(quarterBefore);
    return {
      q, r, valid: true, score, afterRecords, mode: "pair", uniquePair: true, neighborCounts,
      adjYield, placementTerrainBonus: terrainScore, neighborAdjacencyDelta: neighborDelta
    };
  };
  const evaluateHexForWonder = (q, r, options = {}) => {
    const tile = getTileData(q, r);
    const dist = hexDistance(0, 0, q, r);
    const isOuter = dist > BUILD_RADIUS;
    const proximityWeight = isOuter ? 0 : (dist === 0 ? 1 : Math.max(0.55, 1 - (dist - 1) * 0.15));
    let valid = true;
    let reason = "";
    if (q === 0 && r === 0) { valid = false; reason = "CANNOT PLACE WONDERS ON PALACE."; }
    else if (isOuter) { valid = false; reason = "RING 4 IS OUTER ADJACENCY ONLY."; }
    else if (tile.type === "river" || tile.type === "lake") { valid = false; reason = "BUILT WONDERS CANNOT BE PLACED ON NAVIGABLE RIVERS OR LAKES."; }
    else if ((BLOCKED_DISTRICT_TYPES.has(tile.type) && !canPlaceMountainWonderAt(q, r)) || tile.hasResource) { valid = false; reason = "CANNOT PLACE ON PALACE, MOUNTAIN, NATURAL WONDER OR RESOURCE."; }
    else if (tile.isWonder && !options.ignoreOccupancy) { valid = false; reason = "A BUILT WONDER ALREADY OCCUPIES THIS TILE."; }
    else if (tile.buildings.length > 0 && !options.ignoreOccupancy) { valid = false; reason = "A BUILT WONDER OCCUPIES THE WHOLE TILE."; }
    let placedGain = 0;
    let openBuildNeighbors = 0;
    let boostedDistricts = 0;
    const adjMap = yieldEngine.emptyYieldMap();
    if (!isOuter) getHexNeighbors(q, r).forEach(neighbor => {
      const adjacent = getTileData(neighbor.q, neighbor.r);
      if (!adjacent.isWonder && adjacent.buildings.length) {
        const records = activeBuildingRecords(adjacent.buildings, era);
        let tileGain = 0;
        for (const record of records) {
          const catalog = BUILDING_BY_NAME.get(record.name);
          if (catalog) {
            const wonderMap = yieldEngine.buildingAdjacencyYieldMap(catalog, { builtWonder: 1 });
            yieldEngine.addYieldMaps(adjMap, wonderMap);
            tileGain += yieldEngine.weightedYieldTotal(wonderMap, context);
          }
        }
        if (tileGain > 0) { placedGain += tileGain; boostedDistricts++; }
        else openBuildNeighbors++;
      } else if (!adjacent.isWonder && !adjacent.buildings.length && !adjacent.hasResource
        && (!BLOCKED_DISTRICT_TYPES.has(adjacent.type) || (neighbor.q === 0 && neighbor.r === 0))
        && adjacent.type !== "river" && adjacent.type !== "lake") openBuildNeighbors++;
    });
    const score = valid ? (placedGain * 2.5 + openBuildNeighbors * 1.15 + (BUILD_RADIUS + 1 - dist) * 0.65) * proximityWeight : 0;
    return {
      valid, score, adjYield: placedGain, adjMap, boostedDistricts, openBuildNeighbors,
      reason, dist, isOuter, proximityWeight, neighborCounts: yieldEngine.countNeighborFeatures(q, r, era)
    };
  };
  const activeSettlement = () => ({ get hexData() { return tiles; }, set hexData(value) { tiles = value; } });
  const connected = () => connectedUrbanTileKeysInMap(tiles);
  const deps = {
    activeBuildingRecords,
    activeEra: () => era,
    activeSettlement,
    activeSettlementBuildings: age => yieldEngine.activeSettlementBuildings(age),
    availableIndividualBuildings: () => buildings,
    buildingAdjacencyOnNeighbors: (...args) => yieldEngine.buildingAdjacencyOnNeighbors(...args),
    buildingAdjacencyYieldMap: (...args) => yieldEngine.buildingAdjacencyYieldMap(...args),
    buildingRoleSet: building => {
      const known = ["Culture", "Science", "Diplomacy", "Production", "Happiness", "Gold", "Food", "Military", "Water", "Fortification", "Resource", "Central", "Bridge"];
      return [...new Set((building.types || []).flatMap(type => {
        const role = known.find(value => type === value || type.startsWith(value + " "));
        return role ? [role] : [];
      }))];
    },
    buildingTerrainPlacementBonus: (...args) => yieldEngine.buildingTerrainPlacementBonus(...args),
    canPlaceBuildingOnHex: (...args) => placementEngine.canPlaceBuildingOnHex(...args),
    canPlaceMountainWonderAt,
    calculateSettlementTacticalScore: age => yieldEngine.calculateSettlementTacticalScore(age),
    connectedUrbanTileKeys: connected,
    countNeighborFeatures: (...args) => yieldEngine.countNeighborFeatures(...args),
    currentStrategyContext: () => context,
    emptyYieldMap: yieldEngine.emptyYieldMap,
    evaluateHexForBuilding,
    evaluateHexForUniquePair,
    evaluateHexForWonder,
    findAllPlacedWonders,
    findBuildingPosition,
    getTileData,
    isFlatBuildingTerrain: placementEngine.isFlatBuildingTerrain,
    isUniqueQuarterTile: (tile, age) => isUniqueQuarterTile(tile, age),
    isConnectedUrbanPlacement: (q, r, values = connected()) => isConnectedUrbanPlacementInMap(q, r, values, tiles),
    isWarehouse: building => building.types.some(type => type.includes("Warehouse")),
    resolveBuildingPlacementOnTile: (...args) => placementEngine.resolveBuildingPlacementOnTile(...args),
    setTileData,
    strategyBuildingTargetMatches: (...args) => yieldEngine.strategyBuildingTargetMatches(...args),
    strategyExtraYieldValues: (...args) => yieldEngine.strategyExtraYieldValues(...args),
    sumYieldMap: yieldEngine.sumYieldMap,
    weightedYieldTotal: (...args) => yieldEngine.weightedYieldTotal(...args)
  };
  return { deps, getTiles: () => tiles };
}

export function autoPlaceCurrentEra(input) {
  const { deps, getTiles } = createRuntimeDependencies(input);
  const result = createAutoPlaceEngine(deps).autoPlaceCurrentEra(input.buildings || [], input.era || "Antiquity");
  return { ...result, tiles: JSON.parse(JSON.stringify(getTiles())) };
}

export function computeTilePotentialMap(input) {
  const { deps } = createRuntimeDependencies(input);
  return createAutoPlaceEngine(deps).computeTilePotentialMap(input.buildings || [], input.era || "Antiquity");
}
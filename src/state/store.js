import { AGE_ORDER, STORAGE_KEY, VALID_TILE_TYPES, WONDER_CLUSTER_ID } from "../data/mapConstants.js";
import { BUILDING_BY_NAME, buildingAgeStatus, buildingRecordFromCatalog, canonicalBuildingName, isAgelessBuildingName, isSingleSlotBuildingName, legacyClusterBuildingNames } from "../data/buildings.js";
import { CIVILIZATIONS, DEFAULT_STRATEGY_STATE } from "../data/strategyCatalog.js";
import { normalizeStrategyState } from "../engine/strategyContext.js";
import { hexKey } from "../engine/hexGrid.js";

export function createPlannerStore({ storage = globalThis.localStorage } = {}) {
  let settlements=defaultSettlements();
  let activeSettlementId="capital-1";
  let settlementCounter=3;
  let savedEra=null;
  let savedMainCiv=null;
  let savedSynCiv=null;
  let strategyState={...DEFAULT_STRATEGY_STATE,options:[],builtWonders:[]};
  let era="Antiquity";
  let activeAdjacencyFilter=null;
  let currentClusters=[];
  let activeBrush="mountain";
  let selectedHexKey="0,0";
  let isPointerPainting=false;
  let placementNotice="";
  let placementNoticeIsWarning=false;
  let resourcePaintValue=true;
  let resourcePaintType="generic";
  let activeBuildingName=null;
  const state={};
  for(const [key,accessors] of Object.entries({
    settlements:[()=>settlements,value=>settlements=value],activeSettlementId:[()=>activeSettlementId,value=>activeSettlementId=value],
    settlementCounter:[()=>settlementCounter,value=>settlementCounter=value],savedEra:[()=>savedEra,value=>savedEra=value],
    savedMainCiv:[()=>savedMainCiv,value=>savedMainCiv=value],savedSynCiv:[()=>savedSynCiv,value=>savedSynCiv=value],
    strategy:[()=>strategyState,value=>strategyState=value],era:[()=>era,value=>era=value],
    activeAdjacencyFilter:[()=>activeAdjacencyFilter,value=>activeAdjacencyFilter=value],currentClusters:[()=>currentClusters,value=>currentClusters=value],
    activeBrush:[()=>activeBrush,value=>activeBrush=value],selectedHexKey:[()=>selectedHexKey,value=>selectedHexKey=value],
    isPointerPainting:[()=>isPointerPainting,value=>isPointerPainting=value],placementNotice:[()=>placementNotice,value=>placementNotice=value],
    placementNoticeIsWarning:[()=>placementNoticeIsWarning,value=>placementNoticeIsWarning=value],
    resourcePaintValue:[()=>resourcePaintValue,value=>resourcePaintValue=value],resourcePaintType:[()=>resourcePaintType,value=>resourcePaintType=value],
    activeBuildingName:[()=>activeBuildingName,value=>activeBuildingName=value]
  }))Object.defineProperty(state,key,{enumerable:true,get:accessors[0],set:accessors[1]});
  const snapshot=()=>JSON.parse(JSON.stringify(settlements));
  const restoreSnapshot=value=>{settlements=JSON.parse(JSON.stringify(value))};
  function activeEra(){return era}
function defaultSettlements(){
  return {
    "capital-1": {
      id: "capital-1",
      name: "SETTLEMENT I · CAPITAL",
      tiles: {
        "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 },
        "1,-1": { type: "mountain", hasResource: false },
        "2,-1": { type: "wonder", hasResource: false },
        "-1,1": { type: "empty", hasResource: true },
        "-2,2": { type: "empty", hasResource: true },
        "0,2": { type: "coast", hasResource: true },
        "1,2": { type: "river", hasResource: false },
        "-1,0": { type: "minor_river", hasResource: false },
        "1,-4": { type: "mountain", hasResource: false }
      }
    },
    "frontier-2": {
      id: "frontier-2",
      name: "SETTLEMENT II · FRONTIER",
      tiles: {
        "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 },
        "-1,-1": { type: "mountain", hasResource: false },
        "0,-2": { type: "mountain", hasResource: false },
        "2,-2": { type: "empty", hasResource: true },
        "1,1": { type: "river", hasResource: true },
        "2,1": { type: "river", hasResource: false },
        "0,1": { type: "minor_river", hasResource: false }
      }
    }
  };
}

function normalizeSettlementRecord(s, fallbackId){
  if(!s||typeof s!=="object")return;
  if(!s.id)s.id=fallbackId || ("settlement-"+Date.now());
  if(!s.name||typeof s.name!=="string"||!s.name.trim())s.name=String(s.id).toUpperCase();
  if(!s.tiles||typeof s.tiles!=="object")s.tiles={"0,0":{type:"center",hasResource:false}};
  if(!s.tiles["0,0"]||typeof s.tiles["0,0"]!=="object")s.tiles["0,0"]={type:"center",hasResource:false,buildings:[],specialists:0};
  Object.keys(s.tiles).forEach(key=>{
    const t=s.tiles[key];
    if(!t||typeof t!=="object")return;
    const isPalaceTile=key==="0,0";
    let legacyNames=(Array.isArray(t.buildingNames)&&t.buildingNames.length)
      ? t.buildingNames.filter(Boolean)
      : legacyClusterBuildingNames(t.clusterId).slice(0,2);
    if(!(Array.isArray(t.buildingNames)&&t.buildingNames.length)&&legacyNames.length){
      const clusterNames=legacyClusterBuildingNames(t.clusterId);
      const match=String(t.slotId||"").match(/#(\d+)$/);
      const slotIndex=match?Number(match[1]):0;
      legacyNames=clusterNames.length>2?clusterNames.slice(slotIndex*2,slotIndex*2+2):clusterNames.slice(0,1);
    }
    const migratedBuildings=[];
    legacyNames.forEach(name=>{
      const building=BUILDING_BY_NAME.get(canonicalBuildingName(name));
      if(building){
        migratedBuildings.push({
          name:building.name,
          age: t.placedAge || building.age,
          isAgeless: isAgelessBuildingName(building.name),
          singleSlot: building.placement.singleSlot
        });
      }
    });
    if(Array.isArray(t.buildings)){
      t.buildings=t.buildings.slice(0,isPalaceTile?1:2).map(building=>{
        const name=canonicalBuildingName(typeof building==="string"?building:building&&building.name);
        const catalog=BUILDING_BY_NAME.get(name);
        if(!catalog)return null;
        const record=typeof building==="object"?building:{};
        return {
          name: catalog.name,
          age: record.age || t.placedAge || catalog.age,
          isAgeless: isAgelessBuildingName(catalog.name),
          singleSlot: record.singleSlot===true || catalog.placement.singleSlot
        };
      }).filter(Boolean);
    }else if(migratedBuildings.length){
      t.buildings=migratedBuildings;
    }else{
      t.buildings=[];
    }
    if(!isPalaceTile&&(t.type==="built_wonder" || t.clusterId===WONDER_CLUSTER_ID || t.isWonder)){
      // Navigable rivers and lakes cannot host buildable wonders
      if(t.type==="river"||t.type==="lake"){
        s.tiles[key]={
          type: t.type,
          hasResource: false,
          resourceType: null,
          isDesert: Boolean(t.isDesert),
          buildings: [],
          isWonder: false,
          specialists: 0
        };
        return;
      }
      s.tiles[key]={
        type: t.type==="built_wonder" ? "empty" : (VALID_TILE_TYPES.has(t.type)?t.type:"empty"),
        hasResource: false,
        resourceType: null,
        isDesert: Boolean(t.isDesert),
        buildings: [],
        placedAge: t.placedAge || savedEra || "Antiquity",
        isAgeless: true,
        isWonder: true,
        ...(t.autoPlaced?{autoPlaced:true}:{}),
        specialists: 0
      };
      return;
    }
    if(t.type==="resource"){
      t.type="empty";
      t.hasResource=true;
    }else if(!VALID_TILE_TYPES.has(t.type)){
      t.type="empty";
    }
    delete t.clusterId;
    delete t.slotId;
    delete t.iconSrc;
    delete t.label;
    delete t.placedAge;
    delete t.isAgeless;
    delete t.buildingNames;
    t.isWonder=false;
    t.hasResource=Boolean(t.hasResource);
    t.resourceType=t.hasResource?(t.resourceType==="fish"?"fish":"generic"):null;
    t.isDesert=Boolean(t.isDesert);
    const activeBuildings=t.buildings.filter(record=>{
      const status=buildingAgeStatus(record, savedEra || "Antiquity");
      return status==="current"||status==="ageless";
    });
    if(isPalaceTile){
      t.type="center";
      t.hasResource=false;
      t.resourceType=null;
      t.isDesert=false;
      t.buildings=t.buildings.slice(0,1);
      t.placedAge=null;
      t.isAgeless=false;
      t.isWonder=false;
      const activePalaceBuildings=t.buildings.filter(record=>{
        const status=buildingAgeStatus(record,savedEra||"Antiquity");
        return status==="current"||status==="ageless";
      });
      t.specialists=activePalaceBuildings.length
        ? Math.max(0,Math.min(4,Number(t.specialists||0)))
        : 0;
      return;
    }
    t.specialists=activeBuildings.length
      ? Math.max(0,Math.min(4,Number(t.specialists||0)))
      : 0;
  });
}

function saveState(){
  try {
    storage.setItem(STORAGE_KEY,JSON.stringify({
      settlements,activeSettlementId,settlementCounter,era,
      mainCiv:savedMainCiv,synCiv:savedSynCiv,strategy:strategyState
    }));
  } catch (error) {
    return false;
  }
  return true;
}

function loadState(){
  try {
    const raw=storage.getItem(STORAGE_KEY);
    if(!raw)return;
    const data=JSON.parse(raw);
    if(data?.era&&CIVILIZATIONS[data.era])savedEra=data.era;
    era=savedEra||"Antiquity";
    if(data?.mainCiv)savedMainCiv=data.mainCiv;
    if(data?.synCiv)savedSynCiv=data.synCiv;
    const legacyCapital=typeof data?.isCapital==="boolean" ? data.isCapital : undefined;
    if(data?.strategy)strategyState=normalizeStrategyState({
      ...data.strategy,
      isCapital:data?.strategy?.isCapital===undefined&&legacyCapital!==undefined
        ? legacyCapital
        : data.strategy.isCapital
    });
    if(data&&data.settlements&&typeof data.settlements==="object"&&Object.keys(data.settlements).length>0){
      settlements=data.settlements;
      Object.entries(settlements).forEach(([id,s])=>normalizeSettlementRecord(s,id));
      activeSettlementId=settlements[data.activeSettlementId] ? data.activeSettlementId : Object.keys(settlements)[0];
      settlementCounter=Math.max(Number(data.settlementCounter)||3, Object.keys(settlements).length+1);
    }
  } catch (err) {
    console.warn("Could not load planner state.", err);
  }
}

function activeSettlement(){
  if(!settlements[activeSettlementId])activeSettlementId=Object.keys(settlements)[0];
  return settlements[activeSettlementId];
}

function getTileData(q, r){
  const isPalaceTile=q===0&&r===0;
  const raw=activeSettlement().tiles[hexKey(q, r)];
  if(!raw)return isPalaceTile
    ?{type:"center",hasResource:false,resourceType:null,isDesert:false,placedAge:null,isAgeless:false,isWonder:false,buildings:[],specialists:0}
    :{type:"empty",hasResource:false,resourceType:null,isDesert:false,isWonder:false,buildings:[],specialists:0};
  const type=isPalaceTile?"center":(raw.type==="resource" ? "empty" : (raw.type || "empty"));
  const hasResource=isPalaceTile?false:Boolean(raw.hasResource || raw.type==="resource");
  const isWonder=isPalaceTile?false:Boolean(raw.isWonder);
  const buildings=Array.isArray(raw.buildings)
    ? raw.buildings.slice(0,isPalaceTile?1:2).map(record=>{
        if(typeof record==="string"){
          const catalog=BUILDING_BY_NAME.get(canonicalBuildingName(record));
          return catalog?buildingRecordFromCatalog(catalog):null;
        }
        if(!record||typeof record!=="object")return null;
        const catalog=BUILDING_BY_NAME.get(canonicalBuildingName(record.name));
        if(!catalog)return null;
        return {
          name: catalog.name,
          age: record.age || catalog.age,
          isAgeless: isAgelessBuildingName(catalog.name),
          singleSlot: record.singleSlot===true || isSingleSlotBuildingName(catalog.name)
        };
      }).filter(Boolean)
    : [];
  return {
    type,
    hasResource,
    resourceType:hasResource?(raw.resourceType==="fish"?"fish":"generic"):null,
    isDesert:Boolean(raw.isDesert),
    placedAge: isPalaceTile?null:(raw.placedAge || null),
    isAgeless: isPalaceTile?false:Boolean(raw.isAgeless || isWonder),
    isWonder,
    buildings,
    specialists: isWonder ? 0 : Math.max(0, Math.min(4, Number(raw.specialists || 0)))
  };
}

function setTileData(q, r, data, skipSave=false){
  const isPalaceTile=q===0&&r===0;
  const s=activeSettlement(), k=hexKey(q, r);
  const previous=s.tiles[k];
  const isWonder=!isPalaceTile&&Boolean(data.isWonder);
  const buildings=(isWonder?[]:(Array.isArray(data.buildings)?data.buildings:[])).slice(0,isPalaceTile?1:2).map(record=>{
    if(typeof record==="string"){
      const building=BUILDING_BY_NAME.get(canonicalBuildingName(record));
      return building?{...buildingRecordFromCatalog(building),age:activeEra()}:null;
    }
    if(!record||typeof record!=="object")return null;
    const building=BUILDING_BY_NAME.get(canonicalBuildingName(record.name));
    return building?{
      name:building.name,
      age:record.age||activeEra(),
      isAgeless:isAgelessBuildingName(building.name),
      singleSlot:record.singleSlot===true||isSingleSlotBuildingName(building.name)
    }:null;
  }).filter(Boolean);
  const hasActiveBuilding=buildings.some(record=>{
    const status=buildingAgeStatus(record,activeEra());
    return status==="current"||status==="ageless";
  });
  const clean={
    type: isPalaceTile?"center":(VALID_TILE_TYPES.has(data.type)?data.type:"empty"),
    hasResource: isPalaceTile?false:Boolean(data.hasResource),
    resourceType:isPalaceTile||!data.hasResource?null:
      (data.resourceType==="fish"||(!data.resourceType&&previous&&previous.resourceType==="fish")?"fish":"generic"),
    isDesert:isPalaceTile?false:(data.isDesert===undefined?Boolean(previous&&previous.isDesert):Boolean(data.isDesert)),
    buildings,
    placedAge: isPalaceTile?null:(isWonder ? (data.placedAge || activeEra()) : null),
    isAgeless: isPalaceTile?false:isWonder,
    isWonder,
    ...(isWonder&&data.autoPlaced?{autoPlaced:true}:{}),
    specialists: !isWonder&&hasActiveBuilding ? Math.max(0,Math.min(4,Number(data.specialists||0))) : 0
  };
  if(!isPalaceTile&&clean.type==="empty"&&!clean.hasResource&&!clean.isWonder&&!clean.buildings.length&&!clean.isDesert)delete s.tiles[k];
  else s.tiles[k]=clean;
  if(!skipSave)saveState();
}
  function createSettlement(name){
    const id="settlement-"+Date.now()+"-"+settlementCounter;
    settlements[id]={id,name,tiles:{"0,0":{type:"center",hasResource:false,buildings:[],placedAge:null,isAgeless:false,isWonder:false,specialists:0}}};
    settlementCounter++;
    activeSettlementId=id;
    return id;
  }
  function deleteActiveSettlement(){
    const ids=Object.keys(settlements);
    if(ids.length<=1)return false;
    delete settlements[activeSettlementId];
    activeSettlementId=Object.keys(settlements)[0];
    return true;
  }
  function renameActiveSettlement(name){activeSettlement().name=name}
  function replaceActiveTiles(nextTiles){activeSettlement().tiles=nextTiles}
  function setActiveSettlement(id){
    if(!settlements[id])return false;
    activeSettlementId=id;
    return true;
  }
  function reset(){
    settlements=defaultSettlements();
    activeSettlementId="capital-1";
    settlementCounter=3;
    savedEra=null;
    savedMainCiv=null;
    savedSynCiv=null;
    strategyState={...DEFAULT_STRATEGY_STATE,options:[],builtWonders:[]};
    era="Antiquity";
  }
  return {state,defaultSettlements,normalizeSettlementRecord,saveState,loadState,activeSettlement,getTileData,setTileData,snapshot,restoreSnapshot,createSettlement,deleteActiveSettlement,renameActiveSettlement,replaceActiveTiles,setActiveSettlement,reset};
}

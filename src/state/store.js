import { AGE_ORDER, STORAGE_KEY, VALID_TILE_TYPES, WONDER_CLUSTER_ID } from "../data/mapConstants.js";
import { BUILDING_BY_NAME, buildingAgeStatus, buildingRecordFromCatalog, canonicalBuildingName, isAgelessBuildingName, isSingleSlotBuildingName, legacyClusterBuildingNames } from "../data/buildings.js";
import { CIVILIZATIONS, DEFAULT_STRATEGY_STATE, STRATEGY_BUILT_WONDERS } from "../data/strategyCatalog.js";
import { normalizeStrategyState } from "../engine/strategyContext.js";
import { resetSettlementHexData } from "../engine/placement.js";
import { hexKey } from "../engine/hexGrid.js";
import { NATURAL_WONDER_BY_ID } from "../data/naturalWonderCatalog.js";

const SPECIAL_WONDER_IDS = new Set(STRATEGY_BUILT_WONDERS.map(wonder => wonder.id));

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
    strategy:[()=>strategyState,value=>strategyState=normalizeStrategyState(value)],era:[()=>era,value=>era=value],
    activeAdjacencyFilter:[()=>activeAdjacencyFilter,value=>activeAdjacencyFilter=value],currentClusters:[()=>currentClusters,value=>currentClusters=value],
    activeBrush:[()=>activeBrush,value=>activeBrush=value],selectedHexKey:[()=>activeSettlement()?.selectedHexKey||"0,0",value=>{
      const settlement=activeSettlement();
      if(settlement)settlement.selectedHexKey=value;
    }],
    isPointerPainting:[()=>isPointerPainting,value=>isPointerPainting=value],placementNotice:[()=>placementNotice,value=>placementNotice=value],
    placementNoticeIsWarning:[()=>placementNoticeIsWarning,value=>placementNoticeIsWarning=value],
    resourcePaintValue:[()=>resourcePaintValue,value=>resourcePaintValue=value],resourcePaintType:[()=>resourcePaintType,value=>resourcePaintType=value],
    activeBuildingName:[()=>activeBuildingName,value=>activeBuildingName=value]
  }))Object.defineProperty(state,key,{enumerable:true,get:accessors[0],set:accessors[1]});
  function activeEra(){return era}
  function emptySettlementHexData(){
    return resetSettlementHexData();
  }
function defaultSettlements(){
  return [
    {
      id: "capital-1",
      name: "Capital",
      isCapital: true,
      selectedHexKey: "0,0",
      hexData: {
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
    {
      id: "frontier-2",
      name: "City 2",
      isCapital: false,
      selectedHexKey: "0,0",
      hexData: {
        "0,0": { type: "center", hasResource: false, buildings: [], placedAge: null, isAgeless: false, isWonder: false, specialists: 0 },
        "-1,-1": { type: "mountain", hasResource: false },
        "0,-2": { type: "mountain", hasResource: false },
        "2,-2": { type: "empty", hasResource: true },
        "1,1": { type: "river", hasResource: true },
        "2,1": { type: "river", hasResource: false },
        "0,1": { type: "minor_river", hasResource: false }
      }
    }
  ];
}

function normalizeSettlementRecord(s, fallbackId){
  if(!s||typeof s!=="object")return;
  if(!s.id)s.id=fallbackId || ("settlement-"+Date.now());
  if(!s.name||typeof s.name!=="string"||!s.name.trim())s.name=String(s.id).toUpperCase();
  s.name=s.name.trim();
  s.isCapital=Boolean(s.isCapital);
  s.selectedHexKey=typeof s.selectedHexKey==="string"&&/^-?\d+,-?\d+$/.test(s.selectedHexKey)
    ?s.selectedHexKey:"0,0";
  const hexData=s.hexData&&typeof s.hexData==="object"?s.hexData:
    (s.tiles&&typeof s.tiles==="object"?s.tiles:{"0,0":{type:"center",hasResource:false}});
  s.hexData=hexData;
  delete s.tiles;
  if(!s.hexData["0,0"]||typeof s.hexData["0,0"]!=="object")s.hexData["0,0"]={type:"center",hasResource:false,buildings:[],specialists:0};
  Object.keys(s.hexData).forEach(key=>{
    const t=s.hexData[key];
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
        s.hexData[key]={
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
      s.hexData[key]={
        type: t.type==="built_wonder" ? "empty" : (VALID_TILE_TYPES.has(t.type)?t.type:"empty"),
        hasResource: false,
        resourceType: null,
        isDesert: Boolean(t.isDesert),
        buildings: [],
        placedAge: t.placedAge || savedEra || "Antiquity",
        isAgeless: true,
        isWonder: true,
        ...(SPECIAL_WONDER_IDS.has(t.wonderId) ? { wonderId: t.wonderId } : {}),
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
    if(t.type==="wonder"){
      t.naturalWonderId=NATURAL_WONDER_BY_ID.has(t.naturalWonderId)?t.naturalWonderId:null;
    }else{
      delete t.naturalWonderId;
    }
    delete t.clusterId;
    delete t.slotId;
    delete t.iconSrc;
    delete t.label;
    delete t.placedAge;
    delete t.isAgeless;
    delete t.buildingNames;
    delete t.wonderId;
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
  return s;
}

function saveState(){
  try {
    storage.setItem(STORAGE_KEY,JSON.stringify({
      settlements,activeSettlementId,settlementCounter,era,
      mainCiv:savedMainCiv,synCiv:savedSynCiv,strategy:strategyState
    }));
  } catch (error) {
    console.warn("Could not save planner state.", error);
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
    if(data?.strategy)strategyState=normalizeStrategyState(data.strategy);
    let records=[];
    let migrated=!Array.isArray(data?.settlements);
    if(Array.isArray(data?.settlements)){
      records=data.settlements;
    }else if(data?.settlements&&typeof data.settlements==="object"){
      records=Object.entries(data.settlements).map(([id,record])=>({...record,id:record?.id||id}));
    }else if(data?.hexData||data?.tiles||Object.keys(data||{}).some(key=>/^-?\d+,-?\d+$/.test(key))){
      records=[{
        id:"capital-1",
        name:"Capital",
        isCapital:true,
        hexData:data.hexData||data.tiles||data,
        selectedHexKey:data.selectedHexKey||"0,0"
      }];
    }
    if(records.length){
      const needsSettlementMigration=migrated||records.some(record=>record?.tiles||!record?.hexData||typeof record?.isCapital!=="boolean");
      settlements=records.map((record,index)=>normalizeSettlementRecord(record,`settlement-${index+1}`)).filter(Boolean);
      if(!settlements.length)settlements=defaultSettlements();
      const capital=settlements.find(settlement=>settlement.isCapital)||settlements[0];
      settlements.forEach(settlement=>{settlement.isCapital=settlement===capital});
      activeSettlementId=settlements.some(settlement=>settlement.id===data.activeSettlementId)
        ?data.activeSettlementId:settlements[0].id;
      settlementCounter=Math.max(Number(data.settlementCounter)||3,settlements.length+1);
      if(needsSettlementMigration){
        if(!saveState())console.warn("Could not persist migrated planner state.");
      }
    }
  } catch (err) {
    console.warn("Could not load planner state.", err);
  }
}

function activeSettlement(){
  let active=settlements.find(settlement=>settlement.id===activeSettlementId);
  if(!active){
    active=settlements[0];
    activeSettlementId=active?.id;
  }
  return active;
}

function getTileData(q, r){
  const isPalaceTile=q===0&&r===0;
  const raw=activeSettlement().hexData[hexKey(q, r)];
  if(!raw)return isPalaceTile
    ?{type:"center",hasResource:false,resourceType:null,isDesert:false,placedAge:null,isAgeless:false,isWonder:false,buildings:[],specialists:0,improvement:null,improvements:[]}
    :{type:"empty",hasResource:false,resourceType:null,isDesert:false,isWonder:false,buildings:[],specialists:0,improvement:null,improvements:[]};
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
    wonderId:isWonder&&SPECIAL_WONDER_IDS.has(raw.wonderId)?raw.wonderId:null,
    naturalWonderId:type==="wonder"&&NATURAL_WONDER_BY_ID.has(raw.naturalWonderId)
      ?raw.naturalWonderId:null,
    buildings,
    specialists: isWonder ? 0 : Math.max(0, Math.min(4, Number(raw.specialists || 0))),
    improvement:raw.improvement||null,
    improvements:Array.isArray(raw.improvements)?raw.improvements.slice():[],
    hasImprovement:Boolean(raw.hasImprovement)
  };
}

function setTileData(q, r, data, skipSave=false){
  const isPalaceTile=q===0&&r===0;
  const s=activeSettlement(), k=hexKey(q, r);
  const previous=s.hexData[k];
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
    ...(isWonder&&SPECIAL_WONDER_IDS.has(data.wonderId)?{wonderId:data.wonderId}:{}),
    ...(isWonder&&data.autoPlaced?{autoPlaced:true}:{}),
    ...(data.type==="wonder"&&NATURAL_WONDER_BY_ID.has(data.naturalWonderId)
      ?{naturalWonderId:data.naturalWonderId}
      :(data.type==="wonder"?{naturalWonderId:null}:{})),
    specialists: !isWonder&&hasActiveBuilding ? Math.max(0,Math.min(4,Number(data.specialists||0))) : 0,
    ...(data.improvement!==undefined
      ?(data.improvement?{improvement:data.improvement}:{})
      :(previous?.improvement?{improvement:previous.improvement}:{})),
    ...((Array.isArray(data.improvements)?data.improvements:previous?.improvements||[]).length
      ?{improvements:(Array.isArray(data.improvements)?data.improvements:previous.improvements).slice()}
      :{}),
    ...((data.hasImprovement===undefined?previous?.hasImprovement:data.hasImprovement)?{hasImprovement:true}:{})
  };
  const hasImprovement=Boolean(clean.improvement||clean.hasImprovement||clean.improvements?.length);
  if(!isPalaceTile&&clean.type==="empty"&&!clean.hasResource&&!clean.isWonder&&!clean.buildings.length&&!clean.isDesert&&!hasImprovement)delete s.hexData[k];
  else s.hexData[k]=clean;
  if(!skipSave)saveState();
}
  function selectSettlement(id){
    if(!settlements.some(settlement=>settlement.id===id))return false;
    activeSettlementId=id;
    return true;
  }
  function addSettlement(name){
    const usedNames=new Set(settlements.map(settlement=>settlement.name.toLowerCase()));
    let nextName=name&&String(name).trim();
    if(!nextName){
      let index=2;
      while(usedNames.has(`city ${index}`))index++;
      nextName=`City ${index}`;
    }
    const id="settlement-"+Date.now()+"-"+settlementCounter;
    const settlement={
      id,
      name:nextName.slice(0,32),
      isCapital:false,
      selectedHexKey:"0,0",
      hexData:emptySettlementHexData()
    };
    settlements=[...settlements,settlement];
    settlementCounter++;
    activeSettlementId=id;
    return id;
  }
  function renameSettlement(id,name){
    const settlement=settlements.find(item=>item.id===id);
    const cleaned=String(name||"").trim().slice(0,32);
    if(!settlement||!cleaned)return false;
    settlement.name=cleaned;
    return true;
  }
  function deleteSettlement(id){
    if(settlements.length<=1)return false;
    const deleted=settlements.find(settlement=>settlement.id===id);
    if(!deleted)return false;
    settlements=settlements.filter(settlement=>settlement.id!==id);
    if(deleted.isCapital)settlements[0].isCapital=true;
    if(activeSettlementId===id)activeSettlementId=settlements[0].id;
    return true;
  }
  function setCapitalSettlement(id){
    if(!settlements.some(settlement=>settlement.id===id))return false;
    settlements.forEach(settlement=>{settlement.isCapital=settlement.id===id});
    return true;
  }
  function replaceActiveHexData(nextHexData){activeSettlement().hexData=nextHexData}
  function resetActiveSettlement(){
    const settlement=activeSettlement();
    if(!settlement)return false;
    settlement.hexData=emptySettlementHexData();
    settlement.selectedHexKey="0,0";
    return true;
  }
  function snapshot(){return JSON.parse(JSON.stringify(settlements))}
  function restoreSnapshot(value){
    if(!Array.isArray(value))return false;
    const restored=value.map((record,index)=>normalizeSettlementRecord(record,`settlement-${index+1}`)).filter(Boolean);
    if(!restored.length)return false;
    settlements=restored;
    if(!settlements.some(settlement=>settlement.id===activeSettlementId))activeSettlementId=settlements[0].id;
    const capital=settlements.find(settlement=>settlement.isCapital)||settlements[0];
    settlements.forEach(settlement=>{settlement.isCapital=settlement===capital});
    return true;
  }
  return {
    state,defaultSettlements,normalizeSettlementRecord,saveState,loadState,activeSettlement,
    getTileData,setTileData,snapshot,restoreSnapshot,selectSettlement,addSettlement,
    renameSettlement,deleteSettlement,setCapitalSettlement,replaceActiveHexData,resetActiveSettlement
  };
}

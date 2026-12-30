import * as MapConstants from "../data/mapConstants.js";
import * as BuildingCatalog from "../data/buildings.js";
import * as StrategyCatalog from "../data/strategyCatalog.js";
import { buildStrategyContext as buildStrategyContextFromCatalog, listPlacedNaturalWonders, mergePlacedNaturalWondersIntoStrategy, mergePlacedWondersIntoStrategy, normalizeStrategyState as normalizeStrategyStateFromCatalog } from "../engine/strategyContext.js";
import { clearBuildingTile, clearDistrictsForEra, clearTerrainTile, createPlacementEngine, isUniqueQuarterTile as isUniqueQuarterTileFromPlacement } from "../engine/placement.js";
import { createYieldEngine } from "../engine/yields.js";
import { autoPlaceCurrentEra as runAutoPlaceCurrentEra } from "../engine/autoPlace.js";
import { createDomRefs } from "./domRefs.js";
import { createPlannerStore } from "../state/store.js";
import { createBoardRenderer, createClusterRenderer } from "./boardRenderer.js";
import { createInspectorRenderer } from "./inspectorRenderer.js";
import { createStrategyModal } from "./strategyModal.js";
import { strategyIcon } from "./strategyIcons.js";
import { createBrushController } from "./brushController.js";
import { createSelectorsController } from "./selectorsController.js";
import { initLayoutController } from "./layoutController.js";
import { isWonderSelection, renderEraWonderPicker, specialWonderIdFromSelection } from "./plannerTools.js";
import {
  allHexCoords,
  allUrbanConnectorsConnected as allUrbanConnectorsConnectedInMap,
  axialToPixel,
  connectedUrbanTileKeys as connectedUrbanTileKeysInMap,
  getHexNeighbors,
  hexDistance,
  hexKey,
  hexPolygonPoints,
  isConnectedUrbanPlacement as isConnectedUrbanPlacementInMap,
  isUrbanConnectorTile,
  parseHexKey
} from "../engine/hexGrid.js";

export function bootstrapPlanner(){
const domRefs=createDomRefs();
const store=createPlannerStore();
const state=store.state;
function defaultSettlements(){return store.defaultSettlements()}
function saveState(){
  const saved=store.saveState();
  if(!saved)showPersistenceWarning();
  return saved;
}
function loadState(){return store.loadState()}
function showPersistenceWarning(){
  let banner=document.getElementById("storageWarning");
  if(!banner){
    banner=document.createElement("div");
    banner.id="storageWarning";
    banner.setAttribute("role","status");
    banner.setAttribute("aria-live","polite");
    banner.style.cssText="position:fixed;z-index:999;left:50%;bottom:18px;max-width:min(92vw,520px);transform:translateX(-50%);padding:10px 14px;border:1px solid #ed8a38;border-radius:8px;color:#f7ead4;background:#29170ee8;box-shadow:0 10px 30px #000a;font-size:.72rem;font-weight:700;text-align:center;";
    document.body.appendChild(banner);
  }
  banner.textContent="CHANGES COULD NOT BE SAVED. BROWSER STORAGE MAY BE BLOCKED OR FULL.";
  clearTimeout(showPersistenceWarning.timeout);
  showPersistenceWarning.timeout=setTimeout(()=>banner.remove(),6000);
}
function activeSettlement(){return store.activeSettlement()}
function getTileData(q,r){return store.getTileData(q,r)}
function setTileData(q,r,data,skipSave=false){return store.setTileData(q,r,data,skipSave)}
const { HEX_RADIUS, BUILD_RADIUS, HEX_SIZE, HEX_DIRS, BLOCKED_DISTRICT_TYPES, VALID_TILE_TYPES, LAND_TILES, FLAT_TILES, ALL_WONDER_TILES, WONDER_CLUSTER_ID, AGE_ORDER, STORAGE_KEY, YIELD_KEYS } = MapConstants;
const { BUILDINGS, BUILDING_BY_NAME, BUILDING_NAME_ALIASES, ICON_ALIASES, buildingRecordFromCatalog, canonicalBuildingName, getUniquePairFor, isAgelessBuildingName, isSingleSlotBuildingName, legacyClusterBuildingNames } = BuildingCatalog;
const { CIVILIZATIONS, ADJACENCY_SOURCE_FIELDS, ADJACENCY_SOURCE_LABELS, STRATEGY_LEADERS, STRATEGY_ATTRIBUTE_WEIGHTS, STRATEGY_CIVILIZATION_RULES, STRATEGY_OPTIONS, STRATEGY_NATURAL_WONDERS, DEFAULT_STRATEGY_STATE } = StrategyCatalog;

const roleColors={Culture:"var(--culture)",Science:"var(--science)",Diplomacy:"var(--diplomacy)",Production:"var(--production)",Happiness:"var(--happiness)",Gold:"var(--yield-gold)",Food:"var(--food)",Military:"var(--military)",Water:"var(--water)",Fortification:"var(--military)",Resource:"var(--production)",Central:"var(--yield-gold)",Bridge:"var(--yield-gold)",Warehouse:"var(--yield-gold)"};
const YIELD_META={
  Culture:{asset:"culture",color:"var(--culture)"},
  Science:{asset:"science",color:"var(--science)"},
  Gold:{asset:"gold",color:"var(--yield-gold)"},
  Food:{asset:"food",color:"var(--food)"},
  Happiness:{asset:"happiness",color:"var(--happiness)"},
  Production:{asset:"production",color:"var(--production)"},
  Influence:{asset:"influence",color:"var(--diplomacy)"}
};
const ASSET_DIRECTORY_BY_ICON={
  antiquity:"icons",exploration:"icons",modern_age:"icons",
  science:"icons",culture:"icons",production:"icons",gold:"icons",food:"icons",happiness:"icons",influence:"icons",quarter:"icons",
  coastal:"terrain",lake:"terrain",mountain:"terrain",navigable_river:"terrain",desert:"terrain",redwood_forest:"terrain",
  natural_wonder:"naturalwonders",wonder:"wonders",
  fish:"resources",resource:"resources",quinine:"resources",camels:"resources",citrus:"resources",clay:"resources",coal:"resources",
  warehouse:"improvements",camp:"improvements",farm:"improvements",pasture:"improvements",plantation:"improvements",
  fishing_boat:"improvements",woodcutter:"improvements",mine:"improvements",quarry:"improvements",clay_pit:"improvements",
  defensive_fortifications:"buildings",barracks:"buildings"
};
const terrainTagRules=[
  [/\brough terrain\b/i,"ROUGH"],
  [/\bflat terrain\b|\bflat tiles?\b/i,"FLAT"],
  [/\bvegetation\b/i,"VEGETATED"],
  [/\bcoasts?\b|\bcoastal(?: tiles?)?\b/i,"COASTAL"],
  [/\bnavigable rivers?\b/i,"MARINE"],
  [/\bdesert\b/i,"DESERT"]
];
let cachedStrategyState=null;
let cachedStrategyContext=null;
let cachedStrategyCapital=null;
let cachedStrategyWonders="";

function isUniqueQuarterTile(tile,currentAge=activeEra()){
  return isUniqueQuarterTileFromPlacement(tile,currentAge);
}

function buildingAgeStatus(record,currentAge=activeEra()){
  return BuildingCatalog.buildingAgeStatus(record,currentAge);
}
// Default per-settlement hex maps (persisted in localStorage)

// Migrates legacy cluster records and normalizes individual buildings and built wonders.



// String and text utilities (escapes &, <, >, ", and ' for safe HTML/SVG attribute and text interpolation)
function escapeHtml(v){return String(v||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function safeAttrJsString(v){return escapeHtml(JSON.stringify(String(v||"")))}
function normalizeText(text){return String(text||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
function isWarehouse(b){return b.types.some(t=>t.includes("Warehouse"))}

// Axial hexagonal coordinate helpers
function connectedUrbanTileKeys(){
  return connectedUrbanTileKeysInMap(activeSettlement().hexData);
}
function isConnectedUrbanPlacement(q,r,connected=connectedUrbanTileKeys()){
  return isConnectedUrbanPlacementInMap(q,r,connected,activeSettlement().hexData);
}
// Settlement tile getters and setters

// Role, icon, and image helpers
function roleKeys(types){
  const map={Cultura:"Culture",Ciencia:"Science",Diplomacia:"Diplomacy",Producción:"Production",Felicidad:"Happiness",Oro:"Gold",Comida:"Food"};
  return types.map(t=>Object.keys(map).find(k=>map[k]===t)?map[t]:t).filter(t=>roleColors[t]).slice(0,3);
}
function buildingRoleSet(b){
  const known=["Culture","Science","Diplomacy","Production","Happiness","Gold","Food","Military","Water","Fortification","Resource","Central","Bridge"];
  return [...new Set(b.types.flatMap(type=>{
    const role=known.find(value=>type===value||type.startsWith(value+" "));
    return role?[role]:[];
  }))];
}
function buildStrategyContext(state){
  return buildStrategyContextFromCatalog(state);
}
function currentStrategyContext(){
  const isCapital=activeSettlement().isCapital;
  const tiles=activeSettlement().hexData;
  const placedWonders=Object.values(tiles)
    .filter(tile=>tile&&tile.isWonder&&tile.wonderId)
    .map(tile=>tile.wonderId);
  const placedNaturalWonders=listPlacedNaturalWonders(tiles);
  const wonderSignature=[...new Set(placedWonders)].sort().join("|")+"#"+
    placedNaturalWonders.map(wonder=>wonder.q+","+wonder.r+":"+wonder.naturalWonderId).sort().join("|");
  if(cachedStrategyState!==state.strategy||cachedStrategyCapital!==isCapital||cachedStrategyWonders!==wonderSignature){
    cachedStrategyState=state.strategy;
    cachedStrategyCapital=isCapital;
    cachedStrategyWonders=wonderSignature;
    cachedStrategyContext=buildStrategyContext({
      ...mergePlacedNaturalWondersIntoStrategy(
        mergePlacedWondersIntoStrategy(state.strategy,tiles),tiles
      ),
      isCapital
    });
  }
  return cachedStrategyContext;
}
function normalizeStrategyState(raw){
  return normalizeStrategyStateFromCatalog(raw);
}function roleLabel(role){
  return {Culture:"Culture",Science:"Science",Diplomacy:"Diplomacy",Production:"Production",Happiness:"Happiness",Gold:"Gold",Food:"Food",Military:"Military",Water:"Water",Fortification:"Fortification",Resource:"Resource",Central:"Central",Bridge:"Bridge"}[role]||role;
}
function displayBuildingName(name){
  return {"Casa Consistorial":"Town Hall","Casa de Contratación":"House of Trade","Jardin à la Française":"French Garden","Portal de Mercaderes":"Merchants' Portal"}[canonicalBuildingName(name)]||canonicalBuildingName(name);
}
function iconUrl(b){
  if(ICON_ALIASES[b.name]===null||(b.icon===null&&!ICON_ALIASES[b.name]))return fallbackSvg(b);
  const slug=ICON_ALIASES[b.name]||b.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
  return "assets/buildings/"+slug+".webp";
}
function fallbackSvg(b){
  const roles=roleKeys(b.types),palette={Culture:"#9b7bd1",Science:"#3ddcce",Diplomacy:"#4d79b8",Production:"#ed8a38",Happiness:"#e1b84c",Gold:"#dfc64a",Food:"#67b84d",Military:"#d95a54",Water:"#70b7dc"};
  const label=escapeHtml((roles[0]||"Building").slice(0,2).toUpperCase());
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="'+(palette[roles[0]]||"#26313a")+'"/><circle cx="32" cy="32" r="24" fill="#151b21" opacity=".78"/><text x="32" y="38" text-anchor="middle" fill="white" font-family="Arial" font-size="18" font-weight="700">'+label+'</text></svg>');
}
function lakeTerrainFallbackSvg(){
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="lake" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#278d9a"/><stop offset="1" stop-color="#123f59"/></linearGradient></defs><rect width="100" height="100" fill="url(#lake)"/><path d="M-5 30c12-12 22 12 35 0s23-12 36 0 23 12 39 0M-5 58c12-12 22 12 35 0s23-12 36 0 23 12 39 0M-5 84c12-12 22 12 35 0s23-12 36 0 23 12 39 0" fill="none" stroke="#a0f0e5" stroke-width="4" stroke-linecap="round" opacity=".78"/></svg>');
}
function adjacencyFallbackSvg(label){
  if(String(label||"").toLowerCase()==="wonder"){
    return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#18202a"/><rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#c9a65b" stroke-width="2.5"/><path d="M32 13 52 48H12L32 13Z" fill="#c9a65b" stroke="#f0d892" stroke-width="2"/><path d="M32 25 42 43H22L32 25Z" fill="#3a2d15"/></svg>');
  }
  const initials=escapeHtml(String(label||"?").trim().split(/\s+/).map(word=>word[0]).join("").slice(0,2).toUpperCase());
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#18202a"/><rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#c9a65b" stroke-width="2.5"/><text x="32" y="39" text-anchor="middle" fill="#e6cb86" font-family="Arial,sans-serif" font-size="22" font-weight="700">'+initials+'</text></svg>');
}
function iconHtml(b,extra){
  const fallback=b.icon===null&&!ICON_ALIASES[b.name];
  return '<img class="building-icon '+escapeHtml(extra||"")+'" src="'+escapeHtml(iconUrl(b))+'" alt=""'+(fallback?"":' onerror="this.onerror=null;this.src='+safeAttrJsString(fallbackSvg(b))+'"')+'>';
}
function adjacencyImgHtml(asset,label,className,customTitle){
  const fallback=safeAttrJsString(adjacencyFallbackSvg(label));
  const cls=className?' class="'+escapeHtml(className)+'"':"";
  const alt=className?escapeHtml(label):"";
  const tip=customTitle||label;
  const title=className?' title="'+escapeHtml(tip.toUpperCase())+'"':"";
  const directory=ASSET_DIRECTORY_BY_ICON[asset];
  if(!directory)throw new Error("No asset directory registered for icon: "+asset);
  return '<img'+cls+' src="assets/'+directory+'/'+escapeHtml(asset)+'.webp" alt="'+alt+'"'+title+' onerror="this.onerror=null;this.src='+fallback+'">';
}

function availableBuildings(){
  const era=domRefs.get("eraSelect").value,main=domRefs.get("mainCiv").value,syn=domRefs.get("synCiv").value;
  const selected=[main,syn].filter(Boolean),allowed={Antiquity:0,Exploration:1,Modern:2},ageLevel=allowed[era];
  return BUILDINGS.filter(b=>allowed[b.age]===ageLevel&&!b.defenseOnly
    &&!b.types.includes("Bridge")&&!b.types.includes("Central")
    &&(b.category==="Standard"||selected.includes(b.uniqueTo)));
}

const selectorsController=createSelectorsController({
  state,domRefs,CIVILIZATIONS,saveState,renderPlanner
});

const strategyStateRef={get value(){return state.strategy},set value(value){state.strategy=value}};
const strategyModal=createStrategyModal({
  domRefs,escapeHtml,normalizeStrategyState,renderHexMap,saveState,
  invalidateStrategyContext:()=>{cachedStrategyState=null},
  strategy:strategyStateRef,
  getPlacedWonderIds:()=>[...new Set(Object.values(activeSettlement().hexData)
    .filter(tile=>tile&&tile.isWonder&&tile.wonderId).map(tile=>tile.wonderId))],
  getStrategyContext:currentStrategyContext,
  getActiveSettlement:activeSettlement,
  getActiveCivilization:()=>domRefs.get("mainCiv").value,
  setActiveSettlementAsCapital:()=>{
    const settlement=activeSettlement();
    store.setCapitalSettlement(settlement.id);
    refreshSettlementViews();
  }
});
function renderStrategyControls(){strategyModal.renderStrategyControls()}
function getStrategyBonusCount(){return strategyModal.getStrategyBonusCount()}
function updateStrategyCivilizations(){strategyModal.updateStrategyCivilizations()}
function applyStrategyControlState(syncMainCiv=false){return strategyModal.applyStrategyControlState(syncMainCiv)}
function initStrategyControls(){strategyModal.initStrategyControls()}
// Building card rendering helpers
function roleChips(building){
  return buildingRoleSet(building).map(role=>'<span class="role-chip" style="--role-color:'+roleColors[role]+'">'+escapeHtml(roleLabel(role))+"</span>").join("");
}
function baseYieldDetails(building){
  return String(building.effects||"").split(/[.;]/).flatMap(rawClause=>{
    let clause=rawClause.trim();
    if(!clause||clause.includes("%"))return [];
    const norm=normalizeText(clause);
    if(/\b(?:adicional(?:es)?|additional)\b/i.test(norm))return [];
    if(/\b(?:si se|si esta|if|when)\b/i.test(norm)){
      const alt=clause.split(/\s+(?:o|or)\s+/i);
      if(alt.length<2)return [];
      clause=alt[0].trim();
    }
    const match=clause.match(/^\+?(\d+)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence)\b/i);
    if(!match)return [];
    const stat=match[2][0].toUpperCase()+match[2].slice(1).toLowerCase();
    const meta=YIELD_META[stat];
    return meta?[{amount:match[1],stat,asset:meta.asset,color:meta.color}]:[];
  });
}
function baseYieldsHtml(building){
  const yields=baseYieldDetails(building);
  if(!yields.length)return "";
  return '<div class="district-base-yields" aria-label="BASE YIELDS">'+yields.map(y=>
    '<span class="base-yield-pill" style="--yield-color:'+y.color+'" title="+'+escapeHtml(y.amount)+' '+escapeHtml(y.stat.toUpperCase())+'">+'+escapeHtml(y.amount)+adjacencyImgHtml(y.asset,y.stat,"base-yield-icon","+"+y.amount+" "+y.stat)+'</span>'
  ).join("")+"</div>";
}
function displayAdjacency(building){
  if(!building)return "";
  return building.adjRules.map(rule=>
    "+"+rule.value+" "+rule.yield+" per "+ADJACENCY_SOURCE_LABELS[rule.source]
  ).join("; ");
}
function passiveBonusDetails(building){
  if(building.name==="Altar")return [];
  return String(building.adjacencyText||"").split(";").flatMap(clause=>{
    const text=normalizeText(clause);
    if(!/\b(?:on|en)\b/i.test(text)||/\bper\b/i.test(text)||/\b(?:if|when|si se|si esta)\b/i.test(text))return [];
    const match=clause.match(/\+(\d+)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence)\b/i);
    if(!match)return [];
    const stat=match[2][0].toUpperCase()+match[2].slice(1).toLowerCase();
    const meta=YIELD_META[stat];
    const targets=adjacencyIconEntries(clause);
    if(!meta||!targets.length)return [];
    return [{amount:match[1],stat,yieldAsset:meta.asset,targets}];
  });
}
function passiveBonusHtml(building){
  const bonuses=passiveBonusDetails(building);
  if(!bonuses.length)return "";
  return '<div class="district-passive"><span class="district-passive-label">PASSIVE BONUS</span><div class="passive-bonus-list">'+
    bonuses.map(bonus=>{
      const targetNames=bonus.targets.map(target=>target.label).join(" & ");
      const pillTitle="+"+bonus.amount+" "+bonus.stat+" ON "+targetNames;
      return '<div class="passive-bonus-pill" title="'+escapeHtml(pillTitle.toUpperCase())+'">'+
        '<span class="passive-yield">+'+escapeHtml(bonus.amount)+adjacencyImgHtml(bonus.yieldAsset,bonus.stat,"passive-yield-icon",bonus.stat)+'</span>'+
        '<span class="passive-on">ON</span>'+
        '<span class="passive-targets">'+bonus.targets.map(({asset,label})=>adjacencyImgHtml(asset,label,"passive-target-icon",label)).join("")+'</span>'+
        '</div>';
    }).join("")+
    '</div></div>';
}
function terrainEffectDetails(building){
  const effectStats=["Culture","Science","Gold","Food","Happiness","Production","Influence","Resource Capacity"];
  return String(building.effects||"").split(/[.;]/).flatMap(clause=>{
    const terrainTags=terrainTagRules.filter(([pattern])=>pattern.test(clause)).map(([,tag])=>tag);
    if(!terrainTags.length)return [];
    const yields=[...clause.matchAll(/\+(\d+(?:\.\d+)?%?)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence|Resource Capacity)\b/gi)];
    const effects=new Map();
    yields.forEach(match=>{
      const stat=effectStats.find(value=>value.toLowerCase()===match[2].toLowerCase());
      effects.set(stat,{amount:match[1],stat});
      const continuation=clause.slice(match.index+match[0].length).match(/^\s*(?:and|y)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence|Resource Capacity)\b/i);
      if(continuation){
        const nextStat=effectStats.find(value=>value.toLowerCase()===continuation[1].toLowerCase());
        effects.set(nextStat,{amount:match[1],stat:nextStat});
      }
    });
    return [...effects.values()].map(effect=>({...effect,terrainTags}));
  });
}
function terrainEffectHtml(building){
  const assets={Culture:"culture",Science:"science",Gold:"gold",Food:"food",Happiness:"happiness",Production:"production",Influence:"influence","Resource Capacity":"resource"};
  const effects=terrainEffectDetails(building);
  if(!effects.length)return "";
  return '<div class="district-effects"><span class="district-effects-label">EFFECTS</span>'+effects.map(effect=>
    '<span class="district-effect"><b>+'+escapeHtml(effect.amount)+'</b><img src="assets/icons/'+escapeHtml(assets[effect.stat])+'.webp" alt="'+escapeHtml(effect.stat.toUpperCase())+'"><span>'+escapeHtml(effect.terrainTags.join(" / "))+"</span></span>"
  ).join("")+"</div>";
}
function uniqueQuarterTags(buildings){
  const tags=new Set();
  buildings.forEach(building=>{
    const placement=normalizeText(building.placementText||"");
    if(/\bcoast(?:al)?\b/.test(placement))tags.add("COASTAL");
    if(/\bnavigable river\b/.test(placement))tags.add("NAVIGABLE RIVER");
    else if(/\briver\b/.test(placement))tags.add("RIVER");
    const text=String(building.effects||"")+" "+String(building.placementText||"");
    terrainTagRules.forEach(([pattern,tag])=>{if(pattern.test(text))tags.add(tag)});
    terrainEffectDetails(building).forEach(effect=>effect.terrainTags.forEach(tag=>tags.add(tag)));
  });
  const order=["MARINE","COASTAL","NAVIGABLE RIVER","RIVER","ROUGH","FLAT","VEGETATED","DESERT"];
  return [...tags].sort((a,b)=>order.indexOf(a)-order.indexOf(b));
}
function adjacencyIconEntries(text){
  const icons=[
    [/\bNavigable Rivers?\b/gi,"navigable_river","Navigable River"],
    [/\bNatural Wonders?\b/gi,"natural_wonder","Natural Wonder"],
    [/\bWonders?\b/gi,"wonder","Wonder"],
    [/\bBreathtaking tiles?\b/gi,"natural_wonder","Breathtaking tile"],
    [/\bMountains?\b/gi,"mountain","Mountain"],
    [/\bResources?\b/gi,"resource","Resource"],
    [/\bCoasts?\b|\bCoastal(?: tiles?)?\b/gi,"coastal","Coast"],
    [/\bRivers?\b/gi,"navigable_river","River"],
    [/\bDesert\b/gi,"desert","Desert"],
    [/\bFish\b/gi,"fish","Fish"],
    [/\bQuinine\b/gi,"quinine","Quinine"],
    [/\bVegetation\b/gi,"redwood_forest","Vegetation"],
    [/\bRural tiles?\b/gi,"warehouse","Rural Tile"],
    [/\bFortifications?\b/gi,"defensive_fortifications","Fortification"],
    [/\bDistricts?\b/gi,"quarter","District"],
    [/\bCamps?\b/gi,"camp","Camp"],
    [/\bFarms?\b/gi,"farm","Farm"],
    [/\bPastures?\b/gi,"pasture","Pasture"],
    [/\bPlantations?\b/gi,"plantation","Plantation"],
    [/\bFishing Boats?\b/gi,"fishing_boat","Fishing Boat"],
    [/\bWoodcutters?\b/gi,"woodcutter","Woodcutter"],
    [/\bMines?\b/gi,"mine","Mine"],
    [/\bQuarr(?:y|ies)\b/gi,"quarry","Quarry"],
    [/\bClay Pits?\b/gi,"clay_pit","Clay Pit"],
    [/\bQuarters?\b/gi,"quarter","Quarter"],
    [/\bScience Buildings?\b/gi,"science","Science Building"],
    [/\bCulture Buildings?\b/gi,"culture","Culture Building"],
    [/\bGold Buildings?\b/gi,"gold","Gold Building"],
    [/\bHappiness Buildings?\b/gi,"happiness","Happiness Building"],
    [/\bMilitary Buildings?\b/gi,"barracks","Military Building"]
  ];
  const combined=new RegExp(icons.map(([pattern])=>pattern.source).join("|"),"gi");
  const seen=new Set();
  const entries=[];
  let match;
  while((match=combined.exec(text))){
    const [,asset,label]=icons.find(([pattern])=>new RegExp("^(?:"+pattern.source+")$","i").test(match[0]));
    if(seen.has(label))continue;
    seen.add(label);
    entries.push({asset,label});
  }
  return entries;
}
function adjacencyIcons(entries){
  return entries.map(({asset,label})=>adjacencyImgHtml(asset,label,"adjacency-icon")).join("");
}
function buildingBackground(building){
  const roles=buildingRoleSet(building);
  if(!roles.length)return "#26313a";
  const stops=roles.map((role,index)=>{
    const start=Math.round(index*100/roles.length),end=Math.round((index+1)*100/roles.length);
    const tint="color-mix(in srgb,"+roleColors[role]+" 28%,#171d24)";
    return tint+" "+start+"% "+end+"%";
  });
  return "linear-gradient(120deg,"+stops.join(",")+")";
}
function districtBuilding(building){
  const adjacency=displayAdjacency(building);
  const icons=adjacencyIconEntries(adjacency);
  return '<div class="district-building" style="background:'+buildingBackground(building)+'"><div class="district-roles">'+roleChips(building)+'</div>'+iconHtml(building,"district-icon")+'<div class="district-name"><strong>'+escapeHtml(displayBuildingName(building.name))+'</strong></div>'+baseYieldsHtml(building)+(icons.length?'<div class="district-adjacency"><span>ADJACENCY</span><div class="district-adjacency-icons">'+adjacencyIcons(icons)+"</div></div>":"")+passiveBonusHtml(building)+terrainEffectHtml(building)+"</div>";
}

function comboRuleLabel(count,minDistricts,maxDistricts,singleSlot){
  if(singleSlot){
    return count===1?"1 BUILDING · CANNOT PAIR":count+" BUILDINGS · 1 PER TILE (CANNOT PAIR)";
  }
  if(count===1)return "1 BUILDING · SINGLE SLOT";
  if(count===2)return minDistricts===maxDistricts?"2 BUILDINGS · 1 QUARTER":"2 BUILDINGS · TOGETHER OR SEPARATE";
  if(count===3)return "3 BUILDINGS · ANY 2+1 COMBO (1 OPEN SLOT)";
  if(count===4)return "4 BUILDINGS · ANY 2+2 COMBO";
  if(count===5)return "5 BUILDINGS · ANY 2+2+1 COMBO (1 OPEN SLOT)";
  return count+" BUILDINGS · GROUP 2 BY 2";
}
function districtsBadgeLabel(minD,maxD){
  if(minD===maxD)return minD+" "+(minD===1?"DISTRICT":"DISTRICTS");
  return minD+"–"+maxD+" DISTRICTS";
}

// Groups available buildings into tactical adjacency & terrain clusters per Era
function buildDistrictClusters(eligible,age){
  const clusters=[];
  const used=new Set();
  const byName=new Map(eligible.map(b=>[b.name,b]));

  function pick(names){
    return names.map(n=>byName.get(n)).filter(b=>b&&!used.has(b.name)).map(b=>{used.add(b.name);return b});
  }

  const uniqueByCiv=new Map();
  eligible.filter(b=>b.category==="Unique").forEach(b=>{
    if(!uniqueByCiv.has(b.uniqueTo))uniqueByCiv.set(b.uniqueTo,[]);
    uniqueByCiv.get(b.uniqueTo).push(b);
    used.add(b.name);
  });
  uniqueByCiv.forEach((buildings,civ)=>{
    const isWaterUnique=buildings.every(b=>b.types.includes("Water"));
    const isAdjCoastUnique=buildings.some(b=>b.placement.req==="adj_coast");
    clusters.push({
      id:"unique-"+civ,
      kind:"unique",
      title:"UNIQUE QUARTER · "+civ,
      minDistricts:1,
      maxDistricts:1,
      singleSlot:false,
      isAgeless:true,
      allowedTiles:isWaterUnique?["coast"]:LAND_TILES,
      requiresCoastNeighbor:isAdjCoastUnique,
      ruleText:buildings.length+" UNIQUE BUILDINGS · FIXED PAIR · AGELESS",
      note:"",
      spanDesktop:12,
      tags:uniqueQuarterTags(buildings),
      buildings
    });
  });

  const standard=eligible.filter(b=>!used.has(b.name));

  if(age==="Antiquity"){
    const mountainBldgs=pick(["Arena","Villa","Monument","Amphitheater"]);
    if(mountainBldgs.length)clusters.push({
      id:"ant-mountain",kind:"adjacency",title:"MOUNTAIN & NATURAL WONDER",
      minDistricts:Math.ceil(mountainBldgs.length/2),maxDistricts:Math.ceil(mountainBldgs.length/2),singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(mountainBldgs.length,2,2,false),
      note:"HAPPINESS, CULTURE & INFLUENCE · PAIR ANY 2+2 NEAR MOUNTAINS OR NATURAL WONDERS.",
      spanDesktop:12,tags:[],buildings:mountainBldgs
    });

    const resourceBldgs=pick(["Barracks","Library","Academy","Blacksmith"]);
    if(resourceBldgs.length)clusters.push({
      id:"ant-resource",kind:"adjacency",title:"RESOURCES",
      minDistricts:Math.ceil(resourceBldgs.length/2),maxDistricts:Math.ceil(resourceBldgs.length/2),singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(resourceBldgs.length,2,2,false),
      note:"PRODUCTION & SCIENCE · PAIR ANY 2+2 ADJACENT TO RESOURCES.",
      spanDesktop:12,tags:[],buildings:resourceBldgs
    });

    const coastLandBldgs=pick(["Garden","Market"]);
    if(coastLandBldgs.length)clusters.push({
      id:"ant-coast-land",kind:"adjacency",title:"COASTAL & NAVIGABLE RIVER",
      minDistricts:1,maxDistricts:1,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:"2 LAND BUILDINGS · PAIRED BY EXCLUSION",
      note:"PAIRED TOGETHER BECAUSE BATH (RIVER / NAV. RIVER) AND LIGHTHOUSE (COASTAL) HAVE STRICT TERRAIN LOCKS.",
      spanDesktop:6,tags:[],buildings:coastLandBldgs
    });

    const bathBldg=pick(["Bath"]);
    if(bathBldg.length)clusters.push({
      id:"ant-bath",kind:"restricted",title:"RIVER RESTRICTED",
      minDistricts:1,maxDistricts:1,singleSlot:true,
      isAgeless:false,allowedTiles:["minor_river","river"],ruleText:"1 BUILDING · MINOR OR NAVIGABLE RIVER",
      note:"REQUIRES MINOR RIVER OR NAVIGABLE RIVER PLACEMENT · SEPARATE FROM LAND COASTAL PAIR.",
      spanDesktop:3,tags:["RIVER","NAVIGABLE RIVER"],buildings:bathBldg
    });

    const lightBldg=pick(["Lighthouse"]);
    if(lightBldg.length)clusters.push({
      id:"ant-lighthouse",kind:"restricted",title:"COASTAL RESTRICTED",
      minDistricts:1,maxDistricts:1,singleSlot:true,
      isAgeless:false,allowedTiles:["coast"],ruleText:"1 BUILDING · COASTAL TILE ONLY",
      note:"REQUIRES COASTAL PLACEMENT · SEPARATE FROM LAND COASTAL PAIR.",
      spanDesktop:3,tags:["COASTAL"],buildings:lightBldg
    });

    const marineWh=pick(["Fishing Quay","Harbor"]);
    if(marineWh.length)clusters.push({
      id:"ant-wh-marine",kind:"warehouse",title:"MARINE WAREHOUSES",
      minDistricts:1,maxDistricts:1,singleSlot:false,
      isAgeless:true,allowedTiles:["coast","lake","river"],ruleText:"2 MARINE BUILDINGS · 1 QUARTER · AGELESS",
      note:"PLACE TOGETHER ON A COASTAL, LAKE OR NAVIGABLE RIVER TILE.",
      spanDesktop:4,tags:["MARINE"],buildings:marineWh
    });

    const landWh=pick(["Brickyard","Saw Pit","Granary"]);
    if(landWh.length)clusters.push({
      id:"ant-wh-land",kind:"warehouse",title:"LAND WAREHOUSES",
      minDistricts:2,maxDistricts:2,singleSlot:false,
      isAgeless:true,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(landWh.length,2,2,false)+" · AGELESS",
      note:"ANY 2+1 COMBINATION ACROSS 2 LAND DISTRICTS · LEAVES 1 OPEN SLOT FOR STONECUTTER LATER.",
      spanDesktop:5,tags:[],buildings:landWh
    });

    const altarBldg=pick(["Altar"]);
    if(altarBldg.length)clusters.push({
      id:"ant-altar",kind:"free",title:"FREE / PANTHEON",
      minDistricts:1,maxDistricts:1,singleSlot:true,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:"1 FLEXIBLE BUILDING · FREE DISTRICT",
      note:"NO FIXED PAIR · PLACEMENT DEPENDS ON YOUR CHOSEN PANTHEON.",
      spanDesktop:3,tags:[],buildings:altarBldg
    });
  } else if(age==="Exploration"){
    const coastLandBldgs=pick(["Bazaar","Inn","Hospital","Bank","Guildhall"]);
    if(coastLandBldgs.length)clusters.push({
      id:"exp-coast-land",kind:"adjacency",title:"COASTAL & NAVIGABLE RIVER",
      minDistricts:3,maxDistricts:3,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(coastLandBldgs.length,3,3,false),
      note:"5 LAND BUILDINGS (GOLD, FOOD & INFLUENCE) · REQUIRES 3 DISTRICTS ADJACENT TO COASTAL OR NAVIGABLE RIVER.",
      spanDesktop:12,tags:[],buildings:coastLandBldgs
    });

    const resourceBldgs=pick(["Armorer","Dungeon","University","Observatory"]);
    if(resourceBldgs.length)clusters.push({
      id:"exp-resource",kind:"adjacency",title:"RESOURCES",
      minDistricts:2,maxDistricts:2,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(resourceBldgs.length,2,2,false),
      note:"OBSERVATORY ALSO SCALES WITH MOUNTAINS · FLEX IT INTO THE MOUNTAIN GROUP IF YOUR MAP FAVORS MOUNTAINS.",
      spanDesktop:12,tags:[],buildings:resourceBldgs
    });

    const mountainBldgs=pick(["Kiln","Pavilion","Menagerie","Temple"]);
    if(mountainBldgs.length)clusters.push({
      id:"exp-mountain",kind:"adjacency",title:"MOUNTAIN & NATURAL WONDER",
      minDistricts:2,maxDistricts:2,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(mountainBldgs.length,2,2,false),
      note:"AT LEAST 2 DISTRICTS NEAR MOUNTAINS OR NATURAL WONDERS · CAN ALSO PAIR WITH OBSERVATORY.",
      spanDesktop:12,tags:[],buildings:mountainBldgs
    });

    const coastTileBldgs=pick(["Shipyard","Wharf"]);
    if(coastTileBldgs.length)clusters.push({
      id:"exp-coast-tile",kind:"restricted",title:"COASTAL / NAVIGABLE TILE",
      minDistricts:1,maxDistricts:2,singleSlot:false,
      isAgeless:false,allowedTiles:["coast","river"],ruleText:"2 WATER-TILE BUILDINGS · TOGETHER OR SEPARATE",
      note:"PAIR ON 1 COASTAL/RIVER TILE OR SPLIT INTO 2 DEPENDING ON MAP RESOURCE VS. COAST ADJACENCIES.",
      spanDesktop:5,tags:["COASTAL","NAVIGABLE RIVER"],buildings:coastTileBldgs
    });

    const riverWh=pick(["Gristmill","Sawmill"]);
    if(riverWh.length)clusters.push({
      id:"exp-wh-river",kind:"warehouse",title:"RIVER WAREHOUSES",
      minDistricts:1,maxDistricts:1,singleSlot:false,
      isAgeless:true,allowedTiles:["minor_river","river"],ruleText:"2 RIVER BUILDINGS · 1 QUARTER · AGELESS",
      note:"SHARE THE SAME MINOR RIVER OR NAVIGABLE RIVER TILE DUE TO RIVER PLACEMENT RESTRICTION.",
      spanDesktop:4,tags:["RIVER","NAVIGABLE RIVER"],buildings:riverWh
    });

    const stoneWh=pick(["Stonecutter"]);
    if(stoneWh.length)clusters.push({
      id:"exp-wh-land",kind:"warehouse",title:"OPEN LAND WAREHOUSE",
      minDistricts:0,maxDistricts:1,singleSlot:true,
      isAgeless:true,allowedTiles:LAND_TILES,ruleText:"1 BUILDING · FREE OR EXISTING SLOT · AGELESS",
      note:"PLACE FREE OR COMBINE INTO THE OPEN ANTIQUITY SLOT (GRANARY, BRICKYARD OR SAW PIT).",
      spanDesktop:3,tags:[],buildings:stoneWh
    });
  } else if(age==="Modern"){
    const mountainBldgs=pick(["Radio Station","City Park","Department Store","Museum","Opera House"]);
    if(mountainBldgs.length)clusters.push({
      id:"mod-mountain",kind:"adjacency",title:"MOUNTAIN & NATURAL WONDER",
      minDistricts:3,maxDistricts:3,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(mountainBldgs.length,3,3,false),
      note:"5 BUILDINGS (HAPPINESS, CULTURE & INFLUENCE) · REQUIRES 3 DISTRICTS NEAR MOUNTAINS OR NATURAL WONDERS.",
      spanDesktop:12,tags:[],buildings:mountainBldgs
    });

    const resourceBldgs=pick(["Factory","Military Academy","Laboratory","Schoolhouse"]);
    if(resourceBldgs.length)clusters.push({
      id:"mod-resource",kind:"adjacency",title:"RESOURCES",
      minDistricts:2,maxDistricts:2,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(resourceBldgs.length,2,2,false),
      note:"PRODUCTION & SCIENCE · PAIR ANY 2+2 ADJACENT TO RESOURCES.",
      spanDesktop:12,tags:[],buildings:resourceBldgs
    });

    const coastLandBldgs=pick(["Tenement","Cannery","Stock Exchange"]);
    if(coastLandBldgs.length)clusters.push({
      id:"mod-coast-land",kind:"adjacency",title:"COASTAL & NAVIGABLE RIVER",
      minDistricts:2,maxDistricts:2,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(coastLandBldgs.length,2,2,false),
      note:"FOOD & PAIRABLE GOLD · ANY 2+1 COMBINATION ADJACENT TO COASTAL OR NAVIGABLE RIVER.",
      spanDesktop:8,tags:[],buildings:coastLandBldgs
    });

    const portBldg=pick(["Port"]);
    if(portBldg.length)clusters.push({
      id:"mod-port",kind:"restricted",title:"COASTAL RESTRICTED",
      minDistricts:1,maxDistricts:1,singleSlot:true,
      isAgeless:false,allowedTiles:["coast"],ruleText:"1 BUILDING · COASTAL TILE ONLY",
      note:"REQUIRES COASTAL PLACEMENT · SEPARATE FROM LAND COASTAL CLUSTER.",
      spanDesktop:4,tags:["COASTAL"],buildings:portBldg
    });

    const landWh=pick(["Grocer","Ironworks"]);
    if(landWh.length)clusters.push({
      id:"mod-wh-land",kind:"warehouse",title:"LAND WAREHOUSES",
      minDistricts:1,maxDistricts:1,singleSlot:false,
      isAgeless:true,allowedTiles:LAND_TILES,ruleText:"2 WAREHOUSE BUILDINGS · 1 QUARTER · AGELESS",
      note:"NO ADJACENCY DEMAND · PAIR TOGETHER ON ANY AVAILABLE LAND TILE.",
      spanDesktop:4,tags:[],buildings:landWh
    });

    const railBldg=pick(["Rail Station"]);
    if(railBldg.length)clusters.push({
      id:"mod-rail",kind:"standalone",title:"STANDALONE · QUARTERS",
      minDistricts:1,maxDistricts:1,singleSlot:true,
      isAgeless:true,allowedTiles:LAND_TILES,ruleText:"1 BUILDING · CANNOT PAIR · AGELESS",
      note:"MUST OCCUPY ITS OWN TILE · PLACE SURROUNDED BY 2-BUILDING QUARTERS FOR GOLD ADJACENCY.",
      spanDesktop:3,tags:[],buildings:railBldg
    });

    const flatStandalone=pick(["Aerodrome","Launch Pad"]);
    if(flatStandalone.length)clusters.push({
      id:"mod-flat-standalone",kind:"standalone",title:"STANDALONE · FLAT TERRAIN",
      minDistricts:flatStandalone.length,maxDistricts:flatStandalone.length,singleSlot:true,
      isAgeless:false,allowedTiles:FLAT_TILES,ruleText:comboRuleLabel(flatStandalone.length,flatStandalone.length,flatStandalone.length,true),
      note:"NO ADJACENCIES · EACH BUILDING REQUIRES ITS OWN DEDICATED FLAT LAND TILE.",
      spanDesktop:5,tags:["FLAT"],buildings:flatStandalone
    });
  }

  const leftover=standard.filter(b=>!used.has(b.name));
  if(leftover.length){
    const count=Math.ceil(leftover.length/2);
    clusters.push({
      id:"extra-standard",kind:"adjacency",title:"OTHER BUILDINGS",
      minDistricts:count,maxDistricts:count,singleSlot:false,
      isAgeless:false,allowedTiles:LAND_TILES,ruleText:comboRuleLabel(leftover.length,count,count,false),
      note:"",spanDesktop:12,tags:[],buildings:leftover
    });
  }

  return clusters;
}

function activeEra(){
  return state.era;
}

// Multi-era status: determines whether a placed district is current, ageless, obsolete (overbuildable), or future
function tileEraStatus(tile, currentAge=activeEra()){
  if(!tile)return "none";
  if(tile.isWonder)return "ageless";
  if(Array.isArray(tile.buildings)&&tile.buildings.length){
    const statuses=tile.buildings.map(record=>buildingAgeStatus(record,currentAge));
    if(statuses.every(status=>status==="ageless"))return "ageless";
    if(statuses.every(status=>status==="obsolete"))return "obsolete";
    if(statuses.every(status=>status==="future"))return "future";
    if(statuses.includes("current")||statuses.includes("ageless"))return "current";
    return statuses[0]||"none";
  }
  return "none";
}

function availableIndividualBuildings(){
  return availableBuildings();
}

function buildingPlacementLabel(building){
  if(!building)return "LAND";
  const labels={
    any:"LAND",coast:"COASTAL",coast_or_river:"COAST OR NAVIGABLE RIVER",
    coast_or_lake_or_river:"COAST, LAKE OR NAVIGABLE RIVER",
    river:"MINOR OR NAVIGABLE RIVER",adj_coast:"ADJACENT TO COAST",flat:"FLAT TERRAIN"
  };
  const label=labels[building.placement.req]||"LAND";
  return building.placement.singleSlot?label+" · SINGLE SLOT":label;
}

function findBuildingPosition(buildingName){
  buildingName=canonicalBuildingName(buildingName);
  for(const key of Object.keys(activeSettlement().hexData)){
    const {q,r}=parseHexKey(key);
    const tile=getTileData(q,r);
    if(tile.buildings.some(record=>record.name===buildingName))return {key,q,r,tile};
  }
  return null;
}
function findSpecialWonderPosition(wonderId){
  for(const key of Object.keys(activeSettlement().hexData)){
    const {q,r}=parseHexKey(key);
    const tile=getTileData(q,r);
    if(tile.isWonder&&tile.wonderId===wonderId)return {key,q,r,tile};
  }
  return null;
}

const yieldEngine=createYieldEngine({getTileData,currentStrategyContext});
const placementEngine=createPlacementEngine({
  getTileData,
  countNeighborFeatures:(...args)=>yieldEngine.countNeighborFeatures(...args),
  activeRecordsFormQuarter:records=>yieldEngine.activeRecordsFormQuarter(records),
  currentStrategyContext,
  findAllPlacedWonders:()=>findAllPlacedWonders()
});
function isFlatBuildingTerrain(type){return placementEngine.isFlatBuildingTerrain(type)}
function isWaterPlacementTile(type){return placementEngine.isWaterPlacementTile(type)}
function canPlaceBuildingOnHex(q,r,building,currentAge=activeEra()){
  return placementEngine.canPlaceBuildingOnHex(q,r,building,currentAge);
}
function resolveBuildingPlacementOnTile(q,r,tile,building,currentAge,terrainCheck){
  return placementEngine.resolveBuildingPlacementOnTile(q,r,tile,building,currentAge,terrainCheck);
}
function getTileBuildings(tile){
  if(!tile||tile.isWonder)return [];
  return Array.isArray(tile.buildings)
    ?tile.buildings.map(record=>BUILDING_BY_NAME.get(record.name)).filter(Boolean)
    :[];
}
function addBuildingNeighborFeatures(...args){return yieldEngine.addBuildingNeighborFeatures(...args)}
function activeRecordsFormQuarter(records){return yieldEngine.activeRecordsFormQuarter(records)}
function countNeighborFeatures(q,r,currentAge=activeEra()){
  return yieldEngine.countNeighborFeatures(q,r,currentAge);
}
function palaceAdjacencyYieldMap(currentAge=activeEra()){
  return yieldEngine.palaceAdjacencyYieldMap(currentAge);
}
function palaceAdjacencyDeltaForTile(q,r,beforeRecords,afterRecords,currentAge){
  return yieldEngine.palaceAdjacencyDeltaForTile(q,r,beforeRecords,afterRecords,currentAge);
}
function emptyYieldMap(){return yieldEngine.emptyYieldMap()}
function addYieldMaps(...args){return yieldEngine.addYieldMaps(...args)}
function sumYieldMap(map){return yieldEngine.sumYieldMap(map)}
function weightedYieldTotal(map,context=currentStrategyContext()){
  return yieldEngine.weightedYieldTotal(map,context);
}
function strategyBuildingTargetMatches(building,target,context=currentStrategyContext()){
  return yieldEngine.strategyBuildingTargetMatches(building,target,context);
}
function strategyExtraYieldValues(building,yieldName,target="all"){
  return yieldEngine.strategyExtraYieldValues(building,yieldName,target);
}
function buildingAdjacencyYieldMap(building,neighborCounts){
  return yieldEngine.buildingAdjacencyYieldMap(building,neighborCounts);
}
function selfTerrainRuleMatches(rule,tileType){
  return rule.source==="flat"
    ?tileType==="center"||isFlatBuildingTerrain(tileType)
    :rule.source===tileType;
}
function strategySelfConditionMatches(condition,tile,neighborCounts,q=0,r=0){
  return yieldEngine.strategySelfConditionMatches(condition,tile,neighborCounts,q,r);
}
function buildingTerrainYieldMap(building,tile,neighborCounts,q=0,r=0,context=currentStrategyContext()){
  return yieldEngine.buildingTerrainYieldMap(building,tile,neighborCounts,q,r,context);
}
function buildingTerrainPlacementBonus(building,tileType){
  return yieldEngine.buildingTerrainPlacementBonus(building,tileType);
}
function buildingAdjacencyOnNeighbors(building,neighborCounts,tile="empty",q=0,r=0){
  return yieldEngine.buildingAdjacencyOnNeighbors(building,neighborCounts,tile,q,r);
}
function quarterBonusYieldMap(records,q,r,currentAge,context=currentStrategyContext()){
  return yieldEngine.quarterBonusYieldMap(records,q,r,currentAge,context);
}
function activeBuildingRecords(records,currentAge){
  return yieldEngine.activeBuildingRecords(records,currentAge);
}
function buildingAdjacencyDeltaForNeighbors(q,r,beforeRecords,afterRecords,currentAge){
  return yieldEngine.buildingAdjacencyDeltaForNeighbors(q,r,beforeRecords,afterRecords,currentAge);
}
// Exact adjacency yield gained by a single building from +1 adjacent Built Wonder
const SINGLE_WONDER_NEIGHBOR = {
  mountain:0, naturalWonder:0, builtWonder:1, resource:0,
  fish:0, desert:0,
  coast:0, navigableRiver:0, minorRiver:0, vegetation:0,
  quarter:0, district:0,
  cultureBuilding:0, happinessBuilding:0, scienceBuilding:0,
  goldBuilding:0, foodBuilding:0, productionBuilding:0,
  militaryBuilding:0, fortificationBuilding:0
};

function buildingWonderBonus(building){
  return sumYieldMap(buildingAdjacencyYieldMap(building, SINGLE_WONDER_NEIGHBOR));
}

// Evaluates an individual building with the same occupancy and score rules used by AUTO-PLACE.
function evaluateHexForBuilding(q,r,building,options={}){
  const age=options.currentAge||activeEra();
  const dist=hexDistance(0,0,q,r);
  const isOuter=dist>BUILD_RADIUS;
  const proximityWeight=isOuter?0:(dist===0?1:Math.max(0.55,1-(dist-1)*0.15));
  const tile=getTileData(q,r);
  const alreadyPlaced=tile.buildings.some(record=>record.name===building.name);
  const beforeRecords=alreadyPlaced
    ?tile.buildings.filter(record=>record.name!==building.name)
    :tile.buildings.slice();
  const terrainCheck=canPlaceBuildingOnHex(q,r,building,age);
  const placement=resolveBuildingPlacementOnTile(q,r,{...tile,buildings:beforeRecords},building,age,terrainCheck);
  const afterRecords=beforeRecords.slice();
  if(placement.ok){
    if(placement.replaceIndex>=0)afterRecords.splice(placement.replaceIndex,1);
    afterRecords.push(buildingRecordFromCatalog(building));
  }
  const neighborCounts=countNeighborFeatures(q,r,age);
  const adjMap=emptyYieldMap();
  addYieldMaps(adjMap,buildingAdjacencyYieldMap(building,neighborCounts));
  addYieldMaps(adjMap,buildingTerrainYieldMap(building,tile,neighborCounts,q,r));
  const quarterBefore=quarterBonusYieldMap(beforeRecords,q,r,age);
  const quarterAfter=quarterBonusYieldMap(afterRecords,q,r,age);
  addYieldMaps(adjMap,quarterAfter);
  addYieldMaps(adjMap,quarterBefore,-1);
  const adjYield=sumYieldMap(adjMap);
  const placementTerrainBonus=buildingTerrainPlacementBonus(building,tile.type);
  const neighborAdjacencyDelta=placement.ok
    ?buildingAdjacencyDeltaForNeighbors(q,r,beforeRecords,afterRecords,age)
    :0;
  const palaceAdjacencyDeltaMap=palaceAdjacencyDeltaForTile(q,r,beforeRecords,afterRecords,age);
  const pair=placement.ok&&placement.mode==="pair";
  const overbuild=placement.ok&&placement.mode==="overbuild";
  const uniquePair=placement.ok&&building.category==="Unique"&&afterRecords.some(record=>{
    const pair=getUniquePairFor(building);
    return pair&&record.name===pair.partner.name&&buildingAgeStatus(record,age)!=="obsolete";
  });
  const mode=alreadyPlaced?"placed":placement.mode;
  const score=placement.ok
    ?((weightedYieldTotal(adjMap)+placementTerrainBonus+neighborAdjacencyDelta
      +weightedYieldTotal(palaceAdjacencyDeltaMap))*2.2
      +(BUILD_RADIUS+1-dist)*0.75)*proximityWeight
      +(pair?4.5:0)+(overbuild?2.5+currentStrategyContext().overbuildIncentive:0)+(uniquePair?8:0)
    :0;

  return {
    dist,isOuter,proximityWeight,adjYield,adjMap,score,neighborCounts,
    valid:placement.ok,overbuild,pair,uniquePair,mode,reason:placement.reason,
    replaceIndex:placement.replaceIndex,afterRecords,placementTerrainBonus,
    neighborAdjacencyDelta,palaceAdjacencyDeltaMap
  };
}

function evaluateHexForUniquePair(q,r,first,second,currentAge){
  const tile=getTileData(q,r);
  const firstTerrain=canPlaceBuildingOnHex(q,r,first,currentAge);
  const firstPlacement=resolveBuildingPlacementOnTile(q,r,tile,first,currentAge,firstTerrain);
  if(!firstPlacement.ok)return null;
  const recordsAfterFirst=tile.buildings.slice();
  if(firstPlacement.replaceIndex>=0)recordsAfterFirst.splice(firstPlacement.replaceIndex,1);
  recordsAfterFirst.push(buildingRecordFromCatalog(first));
  const intermediate={...tile,buildings:recordsAfterFirst};
  const secondTerrain=canPlaceBuildingOnHex(q,r,second,currentAge);
  const secondPlacement=resolveBuildingPlacementOnTile(q,r,intermediate,second,currentAge,secondTerrain);
  if(!secondPlacement.ok)return null;
  const afterRecords=recordsAfterFirst.slice();
  if(secondPlacement.replaceIndex>=0)afterRecords.splice(secondPlacement.replaceIndex,1);
  afterRecords.push(buildingRecordFromCatalog(second));
  if(afterRecords.length!==2||!isUniqueQuarterTile({buildings:afterRecords},currentAge))return null;

  const dist=hexDistance(0,0,q,r);
  const proximityWeight=dist===0?1:Math.max(0.55,1-(dist-1)*0.15);
  const neighborCounts=countNeighborFeatures(q,r,currentAge);
  const firstYield=sumYieldMap(buildingAdjacencyYieldMap(first,neighborCounts))
    +sumYieldMap(buildingTerrainYieldMap(first,tile,neighborCounts,q,r));
  const secondYield=sumYieldMap(buildingAdjacencyYieldMap(second,neighborCounts))
    +sumYieldMap(buildingTerrainYieldMap(second,tile,neighborCounts,q,r));
  const terrainScore=buildingTerrainPlacementBonus(first,tile.type)
    +buildingTerrainPlacementBonus(second,tile.type);
  const neighborDelta=buildingAdjacencyDeltaForNeighbors(q,r,tile.buildings,afterRecords,currentAge);
  const palaceDelta=weightedYieldTotal(palaceAdjacencyDeltaForTile(q,r,tile.buildings,afterRecords,currentAge));
  const quarterBefore=quarterBonusYieldMap(tile.buildings,q,r,currentAge);
  const quarterAfter=quarterBonusYieldMap(afterRecords,q,r,currentAge);
  const quarterDelta=weightedYieldTotal(quarterAfter)-weightedYieldTotal(quarterBefore);
  const overbuild=firstPlacement.mode==="overbuild"||secondPlacement.mode==="overbuild";
  const score=((weightedYieldTotal(buildingAdjacencyYieldMap(first,neighborCounts))
      +weightedYieldTotal(buildingTerrainYieldMap(first,tile,neighborCounts,q,r))
      +weightedYieldTotal(buildingAdjacencyYieldMap(second,neighborCounts))
      +weightedYieldTotal(buildingTerrainYieldMap(second,tile,neighborCounts,q,r))
      +terrainScore+neighborDelta+palaceDelta+quarterDelta)*2.2
    +2*(BUILD_RADIUS+1-dist)*0.75)*proximityWeight
    +4.5+8+(overbuild?2.5+currentStrategyContext().overbuildIncentive:0);
  return {
    q,r,afterRecords,score,neighborCounts,overbuild,uniquePair:true,valid:true,mode:"pair",
    adjYield:firstYield+secondYield+sumYieldMap(quarterAfter)-sumYieldMap(quarterBefore),
    placementTerrainBonus:terrainScore,
    neighborAdjacencyDelta:neighborDelta
  };
}

// Evaluates how much total Wonder adjacency a Built Wonder at (q, r) provides to adjacent placed & future districts
function canPlaceMountainWonderAt(q,r){
  return placementEngine.canPlaceMountainWonderAt(q,r,findAllPlacedWonders());
}

function evaluateHexForWonder(q,r,options={}){
  const dist=hexDistance(0, 0, q, r);
  const isOuter=dist>BUILD_RADIUS;
  const proximityWeight=isOuter ? 0 : (dist===0?1:Math.max(0.55, 1 - (dist - 1) * 0.15));
  const neighborCounts=countNeighborFeatures(q, r);
  const tile=getTileData(q,r);
  const context=currentStrategyContext();
  const key=hexKey(q,r);
  const mountainWonderAllowed=canPlaceMountainWonderAt(q,r);
  let placement={ok:true,overbuild:false,reason:""};
  if(q===0&&r===0)placement={ok:false,overbuild:false,reason:"CANNOT PLACE WONDERS ON PALACE."};
  else if(isOuter)placement={ok:false,overbuild:false,reason:"RING 4 IS OUTER ADJACENCY ONLY."};
  else if(tile.type==="river"||tile.type==="lake")placement={ok:false,overbuild:false,reason:"BUILT WONDERS CANNOT BE PLACED ON NAVIGABLE RIVERS OR LAKES."};
  else if((BLOCKED_DISTRICT_TYPES.has(tile.type)&&!mountainWonderAllowed)||tile.hasResource)placement={ok:false,overbuild:false,reason:"CANNOT PLACE ON PALACE, MOUNTAIN, NATURAL WONDER OR RESOURCE."};
  else if(tile.isWonder&&!options.ignoreOccupancy)placement={ok:false,overbuild:false,reason:"A BUILT WONDER ALREADY OCCUPIES THIS TILE."};
  else if(tile.buildings.length>0&&!options.ignoreOccupancy)placement={ok:false,overbuild:false,reason:"A BUILT WONDER OCCUPIES THE WHOLE TILE."};
  const adjMap=emptyYieldMap();
  let placedGain=0;
  let boostedDistricts=0;
  let openBuildNeighbors=0;
  const age=activeEra();

  if(!isOuter){
    getHexNeighbors(q, r).forEach(n=>{
      if(hexDistance(0, 0, n.q, n.r)>BUILD_RADIUS)return;
      const nt=getTileData(n.q, n.r);
      if(!nt.isWonder&&nt.buildings.length){
        const bldgs=activeBuildingRecords(nt.buildings,age).map(record=>BUILDING_BY_NAME.get(record.name)).filter(Boolean);
        if(bldgs.length){
          let tileGain=0;
          bldgs.forEach(b=>{
            const wm=buildingAdjacencyYieldMap(b, SINGLE_WONDER_NEIGHBOR);
            addYieldMaps(adjMap, wm);
            tileGain+=weightedYieldTotal(wm,context);
          });
          if(tileGain>0){
            placedGain+=tileGain;
            boostedDistricts++;
          }
        }else{
          openBuildNeighbors++;
        }
      } else if(!nt.buildings.length&&!nt.isWonder
        &&(!BLOCKED_DISTRICT_TYPES.has(nt.type)||(n.q===0&&n.r===0))
        &&nt.type!=="river"&&nt.type!=="lake"&&!nt.hasResource){
        openBuildNeighbors++;
      }
    });
  }

  const score=placement.ok
    ? (placedGain * 2.5 + openBuildNeighbors * 1.15 + (BUILD_RADIUS + 1 - dist) * 0.65) * proximityWeight
    : 0;
  return {
    dist, isOuter, proximityWeight,
    adjYield: placedGain, adjMap, boostedDistricts, openBuildNeighbors,
    score, neighborCounts, valid: placement.ok, overbuild: placement.overbuild, reason: placement.reason
  };
}
function evaluateHexForActiveWonder(q,r,options={}){
  const evaluation=evaluateHexForWonder(q,r,options);
  const wonderId=specialWonderIdFromSelection(state.activeBuildingName);
  const placed=wonderId?findSpecialWonderPosition(wonderId):null;
  if(placed&&(placed.q!==q||placed.r!==r)){
    const wonder=StrategyCatalog.STRATEGY_BUILT_WONDERS.find(item=>item.id===wonderId);
    return {
      ...evaluation,
      valid:false,
      score:0,
      reason:(wonder?wonder.name:"SPECIAL WONDER")+" IS ALREADY PLACED AT ("+placed.q+", "+placed.r+")."
    };
  }
  return evaluation;
}

function findAllPlacedWonders(){
  const tiles=activeSettlement().hexData;
  const list=[];
  Object.keys(tiles).forEach(key=>{
    const t=tiles[key];
    if(t&&t.isWonder){
      const {q, r}=parseHexKey(key);
      list.push({key, q, r, tile:t});
    }
  });
  return list.sort((a,b)=>hexDistance(0,0,a.q,a.r)-hexDistance(0,0,b.q,b.r) || a.q-b.q || a.r-b.r);
}

function renderDistrictPicker(){
  const picker=domRefs.get("districtPicker");
  if(!picker)return;
  const wonderCount=findAllPlacedWonders().length;
  let html=renderEraWonderPicker({
    era:activeEra(),
    activeSelection:state.activeBuildingName,
    findPosition:findSpecialWonderPosition,
    genericCount:wonderCount,
    escapeHtml
  })+'<section class="picker-section" aria-labelledby="buildingPickerHeading">'+
    '<h3 class="picker-section-title" id="buildingPickerHeading">BUILDINGS</h3>'+
    '<div class="picker-grid building-picker-grid">';
  availableIndividualBuildings().forEach(building=>{
    const pos=findBuildingPosition(building.name);
    const active=state.activeBuildingName===building.name;
    const fallback=safeAttrJsString(fallbackSvg(building));
    const name=displayBuildingName(building.name);
    const iconColor=roleColors[buildingRoleSet(building)[0]]||"var(--gold)";
    html+='<button type="button" class="district-pick-btn'+(active?" active":"")+(pos?" is-placed":"")+'" data-building-name="'+escapeHtml(building.name)+'" aria-pressed="'+String(active)+'" title="'+escapeHtml(name)+'">'+
      '<span class="picker-card-image" style="--picker-yield-color:'+iconColor+'"><img src="'+escapeHtml(iconUrl(building))+'" alt="" onerror="this.onerror=null;this.src='+fallback+'"></span>'+
      '<span class="district-pick-copy"><strong>'+escapeHtml(name)+'</strong></span>'+
      '<span class="district-pick-state">'+(pos?"Placed":"")+'</span></button>';
  });
  picker.innerHTML=html+"</div></section>";
  const badge=domRefs.get("clusterQuotaBadge");
  if(badge){
    const placed=Object.values(activeSettlement().hexData).reduce((sum,tile)=>{
      if(tile&&tile.buildings)sum+=tile.buildings.length;
      return sum;
    },0);
    badge.textContent=placed+" BUILDINGS PLACED";
  }
}

function getOptimalHexKeys(topN=4){
  const scored=[];
  const age=activeEra();
  if(isWonderSelection(state.activeBuildingName)){
    allHexCoords().forEach(({q,r})=>{
      const ev=evaluateHexForActiveWonder(q,r);
      if(ev.valid)scored.push({key:hexKey(q,r),ev});
    });
  }else if(state.activeBuildingName){
    const building=BUILDING_BY_NAME.get(state.activeBuildingName);
    if(building){
      allHexCoords().forEach(({q,r})=>{
        const ev=evaluateHexForBuilding(q,r,building,{currentAge:age});
        if(ev.valid)scored.push({key:hexKey(q,r),ev});
      });
    }
  }
  scored.sort((a,b)=>b.ev.score-a.ev.score||a.ev.dist-b.ev.dist||a.key.localeCompare(b.key));
  return new Set(scored.slice(0,topN).map(item=>item.key));
}

function tileFillColor(tileData, isOptimal, isOuter, eraStatus){
  if(tileData.type==="center")return "#43341b";
  if(isOptimal)return "#18313a";
  if(tileData.isWonder)return "#3d3017";
  if(tileData.buildings.length){
    if(eraStatus==="obsolete")return "#2d2217";
    if(eraStatus==="ageless")return "#2a2b1d";
    return "#1d352e";
  }
  if(tileData.type==="mountain")return "#2a3542";
  if(tileData.type==="wonder")return "#223447";
  if(tileData.type==="coast")return "#132b3d";
  if(tileData.type==="lake")return "#145e6c";
  if(tileData.type==="river")return "#163b4a";
  if(tileData.type==="minor_river")return "#163034";
  if(tileData.type==="rough")return "#2c2620";
  if(tileData.type==="vegetation")return "#162b1f";
  if(tileData.hasResource)return "#362d1b";
  if(isOuter)return "#0a0e14";
  if(isOptimal)return "#1b2733";
  return "#131a23";
}

// Renders the 4-ring SVG hexagonal grid with muted Ring 4, exact #hex-clip terrain, unlimited Built Wonders, and era/specialist badges
const boardRenderer=createBoardRenderer({BUILDING_BY_NAME,activeEra,adjacencyFallbackSvg,buildingAgeStatus,domRefs,escapeHtml,evaluateHexForBuilding,evaluateHexForWonder:evaluateHexForActiveWonder,fallbackSvg,findAllPlacedWonders,getOptimalHexKeys,getTileBuildings,getTileData,iconUrl,lakeTerrainFallbackSvg,renderDistrictPicker,safeAttrJsString,tileEraStatus,tileFillColor,getActiveBuildingName:()=>state.activeBuildingName,getSelectedHexKey:()=>state.selectedHexKey,getIsCapital:()=>activeSettlement().isCapital,getActiveBrush:()=>state.activeBrush,isBuildingsMode:()=>document.querySelector('[data-layout-tab="buildings"].active')!==null});
function renderHexMap(){
  boardRenderer.renderHexMap();
  renderInspector();
  if(domRefs.get("strategyDialog").open)renderStrategyControls();
}

// Updates the right-hand tile inspector, specialist controls, and top candidate / placed-tile list
const inspectorRenderer=createInspectorRenderer({BUILDING_BY_NAME,activeBuildingRecords,activeEra,activeRecordsFormQuarter,adjacencyFallbackSvg,buildingAdjacencyOnNeighbors,buildingAdjacencyYieldMap,buildingAgeStatus,buildingRoleSet,canPlaceBuildingOnHex,connectedUrbanTileKeys,countNeighborFeatures,displayBuildingName,domRefs,emptyYieldMap,escapeHtml,evaluateHexForBuilding,evaluateHexForWonder:evaluateHexForActiveWonder,findAllPlacedWonders,findBuildingPosition,getTileData,getUniquePairFor,iconUrl,isUniqueQuarterTile,isUrbanConnectorTile,palaceAdjacencyYieldMap,quarterBonusYieldMap,sumYieldMap,getActiveBuildingName:()=>state.activeBuildingName,getSelectedHexKey:()=>state.selectedHexKey,getPlacementNotice:()=>state.placementNotice,getPlacementNoticeWarning:()=>state.placementNoticeIsWarning,getIsCapital:()=>activeSettlement().isCapital,setSelectedHexKey:key=>{state.selectedHexKey=key;renderHexMap();},fallbackSvg});
function renderInspector(){inspectorRenderer.renderInspector()}
// Applies the selected terrain, resource, or urban district / wonder brush to hex (q, r)

function activeSettlementBuildings(age){
  return yieldEngine.activeSettlementBuildings(age);
}
function calculateSettlementTacticalScore(age){
  return yieldEngine.calculateSettlementTacticalScore(age);
}
function autoPlaceCurrentEra(){
  const result=runAutoPlaceCurrentEra({
    tiles:activeSettlement().hexData,
    era:activeEra(),
    buildings:availableIndividualBuildings(),
    strategyContext:currentStrategyContext(),
    isCapital:activeSettlement().isCapital
  });
  if(result.success)store.replaceActiveHexData(result.tiles);
  if(!result.success){
    state.placementNoticeIsWarning=true;
    if(result.reason==="disconnected"){
      state.placementNotice="AUTO-PLACE STOPPED: RECONNECT EXISTING URBAN TILES FIRST.";
    }else if(result.reason==="no-placement"){
      const remaining=result.remaining.map(name=>{
        const building=BUILDING_BY_NAME.get(name);
        return building?displayBuildingName(name)+" — "+buildingPlacementLabel(building):name;
      }).join("; ");
      state.placementNotice="NO BUILDINGS PLACED. STILL REQUIRE VALID TERRAIN: "+remaining+".";
    }else{
      state.placementNotice="AUTO-PLACE STOPPED: A PLACEMENT WOULD DISCONNECT URBAN TILES.";
    }
    renderHexMap();
    return;
  }
  state.placementNoticeIsWarning=false;
  if(result.noOp){
    state.placementNotice="ALL CURRENT-ERA BUILDINGS ARE ALREADY PLACED.";
    renderHexMap();
    return;
  }
  saveState();
  const wonderInfo=result.autoWondersPlaced
    ?" AND "+result.autoWondersPlaced+" BUILT "+(result.autoWondersPlaced===1?"WONDER":"WONDERS")
    :"";
  state.placementNotice="AUTO-PLACED "+result.placedNames.length+" "+(result.placedNames.length===1?"BUILDING":"BUILDINGS")
    +" OF "+activeEra()+wonderInfo+(result.refinementMoves?" · "+result.refinementMoves+" LOCAL IMPROVEMENTS":"")+".";
  renderHexMap();
  refreshClustersOnly();
}
function syncSettlementBar(){
  const bar=domRefs.get("settlementBar");
  const active=activeSettlement();
  const canDelete=state.settlements.length>1;
  bar.innerHTML=state.settlements.map(settlement=>{
    const icon=settlement.isCapital
      ?'<img src="assets/buildings/palace.webp" alt="" width="24" height="24">'
      :'<span class="settlement-role-icon" aria-label="City Hall">CH</span>';
    return '<div class="settlement-chip'+(settlement.id===active.id?" is-active":"")+(settlement.isCapital?" is-capital":"")+'">'+
      '<button type="button" class="settlement-select-btn" data-select-settlement="'+escapeHtml(settlement.id)+'" aria-label="'+(settlement.isCapital?"Capital":"City Hall")+' settlement '+escapeHtml(settlement.name)+'" aria-current="'+(settlement.id===active.id?"page":"false")+'">'+
      icon+'<span>'+escapeHtml(settlement.name)+'</span></button>'+
      '<button type="button" class="settlement-edit-btn" data-edit-settlement="'+escapeHtml(settlement.id)+'" aria-label="Rename '+escapeHtml(settlement.name)+'" title="Rename settlement">✎</button>'+
      (canDelete?'<button type="button" class="settlement-delete-btn" data-delete-settlement="'+escapeHtml(settlement.id)+'" aria-label="Delete '+escapeHtml(settlement.name)+'" title="Delete settlement">×</button>':"")+
      '</div>';
  }).join("")+
    '<button type="button" class="settlement-action-btn" id="newSettlementBtn">+ NEW CITY</button>'+
    '<button type="button" class="settlement-action-btn set-capital-btn" id="setCapitalBtn"'+(active.isCapital?' disabled aria-pressed="true"':' aria-pressed="false"')+'>SET CAPITAL</button>';
  const capitalButton=domRefs.get("capitalToggleBtn");
  capitalButton.textContent=active.isCapital?"CAPITAL · PALACE":"SET CAPITAL";
  capitalButton.setAttribute("aria-pressed",String(active.isCapital));
}
function refreshSettlementViews(){
  cachedStrategyState=null;
  cachedStrategyCapital=null;
  syncSettlementBar();
  renderHexMap();
  refreshClustersOnly();
  saveState();
}

const brushController=createBrushController({
  state,domRefs,BLOCKED_DISTRICT_TYPES,hexDistance,getTileData,setTileData,
  activeEra,findBuildingPosition,findSpecialWonderPosition,resolveBuildingPlacementOnTile,
  canPlaceBuildingOnHex,canPlaceMountainWonderAt,findAllPlacedWonders,
  displayBuildingName,renderHexMap,refreshClustersOnly,renderInspector,evaluateHexForWonder:evaluateHexForActiveWonder,
  BUILDING_BY_NAME,buildingRecordFromCatalog,clearBuildingTile,clearTerrainTile,
  isBuildingsMode:()=>document.querySelector('[data-layout-tab="buildings"].active')!==null
});

function initHexMapControls(){
  syncSettlementBar();
  const settlementBar=domRefs.get("settlementBar");
  function renameSettlement(id){
    const settlement=state.settlements.find(item=>item.id===id);
    if(!settlement)return;
    const name=window.prompt("Rename settlement",settlement.name);
    if(name!==null&&store.renameSettlement(id,name)){
      state.placementNotice="";
      refreshSettlementViews();
    }
  }
  settlementBar.addEventListener("click",event=>{
    const select=event.target.closest("[data-select-settlement]");
    const rename=event.target.closest("[data-edit-settlement]");
    const remove=event.target.closest("[data-delete-settlement]");
    if(select&&store.selectSettlement(select.dataset.selectSettlement)){
      state.placementNotice="";
      refreshSettlementViews();
    }else if(rename){
      renameSettlement(rename.dataset.editSettlement);
    }else if(remove&&store.deleteSettlement(remove.dataset.deleteSettlement)){
      state.placementNotice="SETTLEMENT DELETED.";
      state.placementNoticeIsWarning=false;
      refreshSettlementViews();
    }else if(event.target.closest("#newSettlementBtn")){
      store.addSettlement();
      state.placementNotice="";
      refreshSettlementViews();
    }else if(event.target.closest("#setCapitalBtn")){
      store.setCapitalSettlement(activeSettlement().id);
      state.placementNotice=activeSettlement().name.toUpperCase()+" IS NOW THE CAPITAL.";
      state.placementNoticeIsWarning=false;
      refreshSettlementViews();
    }
  });
  settlementBar.addEventListener("dblclick",event=>{
    const select=event.target.closest("[data-select-settlement]");
    if(select)renameSettlement(select.dataset.selectSettlement);
  });
  domRefs.get("capitalToggleBtn").addEventListener("click",()=>{
    store.setCapitalSettlement(activeSettlement().id);
    refreshSettlementViews();
  });
  domRefs.get("resetMapBtn").addEventListener("click",()=>{
    const settlement=activeSettlement();
    if(!window.confirm("Reset the map for "+settlement.name+"? Other cities and strategy will be kept."))return;
    store.resetActiveSettlement();
    state.placementNotice="RESET "+settlement.name.toUpperCase()+" MAP.";
    state.placementNoticeIsWarning=false;
    refreshSettlementViews();
  });

  domRefs.get("autoPlaceBtn").addEventListener("click",autoPlaceCurrentEra);

  domRefs.get("clearDistrictsBtn").addEventListener("click",clearDistrictsForActiveEra);

  // Specialist stepper buttons (urban districts only, not Wonders)
  function adjustSpecialists(delta){
    const {q, r}=parseHexKey(state.selectedHexKey);
    const tile=getTileData(q, r);
    if(tile.isWonder)return;
    const activeRecords=activeBuildingRecords(tile.buildings,activeEra());
    if(!activeRecords.length)return;
    const next=Math.max(0, Math.min(4, tile.specialists + delta));
    setTileData(q, r, {...tile, specialists: next});
    renderHexMap();
  }
  domRefs.get("specMinusBtn").addEventListener("click",()=>adjustSpecialists(-1));
  domRefs.get("specPlusBtn").addEventListener("click",()=>adjustSpecialists(1));
  brushController.initBrushEvents();

  domRefs.get("districtPicker").addEventListener("click",e=>{
    const btn=e.target.closest(".district-pick-btn");
    if(!btn)return;
    state.activeBuildingName=btn.dataset.buildingName;
    state.activeBrush="district";
    state.placementNotice="";
    document.querySelectorAll("#hexToolbar .brush-btn").forEach(b=>b.classList.remove("active"));
    renderHexMap();
  });


  domRefs.get("optimalTilesList").addEventListener("click",e=>{
    const remove=e.target.closest("[data-remove-building]");
    if(remove){
      const {q,r}=parseHexKey(state.selectedHexKey);
      const tile=getTileData(q,r);
      tile.buildings=tile.buildings.filter(record=>record.name!==remove.dataset.removeBuilding);
      setTileData(q,r,{...tile,buildings:tile.buildings});
      state.placementNotice="REMOVED "+displayBuildingName(remove.dataset.removeBuilding)+" FROM THIS TILE.";
      state.placementNoticeIsWarning=false;
      renderHexMap();
      refreshClustersOnly();
      return;
    }
    const row=e.target.closest(".optimal-row");
    if(!row)return;
    state.selectedHexKey=row.dataset.hexKey;
    state.placementNotice="";
    renderHexMap();
  });
}

function initMobilePanels(){
  const picker=domRefs.get("districtPicker");
  const pickerToggle=domRefs.get("districtPickerToggleBtn");
  const pickerClose=domRefs.get("districtPickerCloseBtn");
  const inspector=domRefs.get("hexInspector");
  const inspectorToggle=domRefs.get("inspectorToggleBtn");
  const inspectorClose=domRefs.get("inspectorCloseBtn");
  if(!picker||!pickerToggle||!inspector||!inspectorToggle)return;

  const setPickerOpen=open=>{
    picker.classList.toggle("is-open",open);
    pickerToggle.setAttribute("aria-expanded",String(open));
  };
  const setInspectorOpen=open=>{
    inspector.classList.toggle("is-open",open);
    inspectorToggle.setAttribute("aria-expanded",String(open));
  };

  pickerToggle.addEventListener("click",()=>{
    const open=!picker.classList.contains("is-open");
    setPickerOpen(open);
    if(open)setInspectorOpen(false);
  });
  pickerClose?.addEventListener("click",()=>setPickerOpen(false));
  inspectorToggle.addEventListener("click",()=>{
    const open=!inspector.classList.contains("is-open");
    setInspectorOpen(open);
    if(open)setPickerOpen(false);
  });
  inspectorClose?.addEventListener("click",()=>setInspectorOpen(false));
  picker.addEventListener("click",event=>{
    if(event.target.closest(".district-pick-btn"))setPickerOpen(false);
  });
  window.addEventListener("keydown",event=>{
    if(event.key==="Escape"){
      setPickerOpen(false);
      setInspectorOpen(false);
    }
  });
}

function clearDistrictsForActiveEra(){
  const currentAge=activeEra();
  const result=clearDistrictsForEra(activeSettlement().hexData,currentAge);
  store.replaceActiveHexData(result.tiles);
  state.placementNotice="CLEARED "+result.removedBuildings+" "+(result.removedBuildings===1?"BUILDING":"BUILDINGS")+
    " AND "+result.removedWonders+" "+(result.removedWonders===1?"WONDER":"WONDERS")+" FROM "+currentAge+".";
  state.placementNoticeIsWarning=false;
  saveState();
  renderHexMap();
  refreshClustersOnly();
}
// Cluster cards and adjacency demand summary
const clusterRenderer=createClusterRenderer({adjacencyIconEntries,adjacencyImgHtml,displayAdjacency,domRefs,districtBuilding,districtsBadgeLabel,escapeHtml,getActiveAdjacencyFilter:()=>state.activeAdjacencyFilter,getCurrentClusters:()=>state.currentClusters});
function renderAdjacencySummary(clusters){clusterRenderer.renderAdjacencySummary(clusters)}
function refreshClustersOnly(){clusterRenderer.refreshClustersOnly()}
function applyAdjacencyFilter(){clusterRenderer.applyAdjacencyFilter()}

function initAdjacencyControls(){
  domRefs.get("adjacencySummary").addEventListener("click",event=>{
    const button=event.target.closest(".adjacency-demand-item");
    if(!button)return;
    state.activeAdjacencyFilter=state.activeAdjacencyFilter===button.dataset.adjacency?null:button.dataset.adjacency;
    applyAdjacencyFilter();
  });
  domRefs.get("showAllDistricts").addEventListener("click",()=>{
    state.activeAdjacencyFilter=null;
    applyAdjacencyFilter();
  });
}

function updateHudContext(){
  const era=domRefs.get("eraSelect").value;
  const main=domRefs.get("mainCiv").value;
  const syn=domRefs.get("synCiv");
  const synVisible=domRefs.get("synLabel").style.display!=="none"&&syn.value;
  const context=[era,main,synVisible?"SYNCRETISM "+syn.value:""].filter(Boolean).join(" · ").toUpperCase();
  const eraIcon={Antiquity:"antiquity",Exploration:"exploration",Modern:"modern_age"}[era];
  const eraLabel=escapeHtml(era.toUpperCase());
  const civItems=[main,...(synVisible?[syn.value]:[])].filter(Boolean);
  domRefs.get("hudContextText").innerHTML=
    '<span class="hud-context-item"><img src="assets/icons/'+eraIcon+'.webp" alt=""><span>'+eraLabel+'</span></span>'+
    civItems.map(civ=>'<span class="hud-context-item">'+strategyIcon("civilization",civ)+'<span>'+escapeHtml(civ.toUpperCase())+'</span></span>').join("");
  domRefs.get("hudContext").setAttribute("aria-label","ACTIVE SELECTION: "+context);
}

function renderPlanner(){
  state.activeAdjacencyFilter=null;
  updateHudContext();
  const age=domRefs.get("eraSelect").value;
  const eligible=availableBuildings();
  state.currentClusters=buildDistrictClusters(eligible,age);
  refreshClustersOnly();
  renderAdjacencySummary(state.currentClusters);
  renderHexMap();
}

// Application bootstrap with safety guard
try {
  loadState();
  initLayoutController();
  initHexMapControls();
  initMobilePanels();
  initAdjacencyControls();
  selectorsController.initSelectors();
  initStrategyControls();
} catch (error) {
  console.error("Failed to initialize Civilization VII District Planner:", error);
}
}

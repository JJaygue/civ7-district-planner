import {
  CIVILIZATIONS, DEFAULT_STRATEGY_STATE, STRATEGY_BUILT_WONDERS,
  STRATEGY_CIVILIZATION_RULES, STRATEGY_LEADERS, STRATEGY_NATURAL_WONDERS, STRATEGY_OPTIONS
} from "../data/strategyCatalog.js";
import { effectPills, eraIcon, strategyIcon, yieldIcon } from "./strategyIcons.js";
import { listPlacedNaturalWonders } from "../engine/strategyContext.js";

const TRADITION_TAGS = {
  "shell-tempered-pottery-i": ["Mississippian", "Antiquity"],
  "shell-tempered-pottery-ii": ["Mississippian", "Antiquity"],
  "ammi-ditanas-hymn": ["Babylonian", "Antiquity"],
  ugarum: ["Aksumite", "Antiquity"],
  "xiu-taixue": ["Han", "Antiquity"],
  "akhet-i": ["Egyptian", "Antiquity"],
  "akhet-ii": ["Egyptian", "Antiquity"],
  "kemet-i": ["Egyptian", "Antiquity"],
  "kemet-ii": ["Egyptian", "Antiquity"],
  "milpa-i": ["Maya", "Antiquity"],
  "milpa-ii": ["Maya", "Antiquity"],
  "city-of-peace-i": ["Abbasid", "Exploration"],
  "city-of-peace-ii": ["Abbasid", "Exploration"],
  "rasool-i": ["Abbasid", "Exploration"],
  "rasool-ii": ["Abbasid", "Exploration"],
  "familia-regis": ["Roman", "Antiquity"],
  "tirakuna-i": ["Incan", "Exploration"],
  "tirakuna-ii": ["Incan", "Exploration"],
  sagarmatha: ["Nepalese", "Modern"],
  "shusei-kokubo-ii": ["Meiji Japanese", "Modern"],
  "interlacustrine-i": ["Bugandan", "Modern"],
  "interlacustrine-ii": ["Bugandan", "Modern"],
  "ebika-i": ["Bugandan", "Modern"],
  "ebika-ii": ["Bugandan", "Modern"],
  "hokulea-i": ["Hawaiian", "Exploration"],
  "hokulea-ii": ["Hawaiian", "Exploration"],
  "corregidor-i": ["Spanish", "Exploration"],
  "corregidor-ii": ["Spanish", "Exploration"],
  "brethren-coast-i": ["Pirate", "Exploration"],
  "brethren-coast-ii": ["Pirate", "Exploration"],
  "subak-i": ["Majapahit", "Exploration"],
  "subak-ii": ["Majapahit", "Exploration"],
  "negarakertagama-ii": ["Majapahit", "Exploration"],
  "royal-society-i": ["British", "Modern"],
  "royal-society-ii": ["British", "Modern"],
  "reidi-gudanna": ["Icelandic", "Exploration"],
  "classical-revival": ["Greek", "Antiquity"],
  "sedef-kakma-i": ["Ottoman", "Modern"],
  "sedef-kakma-ii": ["Ottoman", "Modern"]
};
const POLICY_IDS = new Set([
  "municipal-charters", "developmentalism", "rationalism", "religious-orders",
  "zapadnichestvo", "commune", "alchemy", "civil-engineering"
]);
const YIELD_NAMES = ["Science", "Culture", "Production", "Gold", "Food", "Happiness", "Influence"];
const CONDITION_LABELS = {
  adj_coast: "adjacent to Coast",
  adj_free_or_rural: "adjacent to an empty tile or rural improvement",
  adj_natural_wonder: "adjacent to a Natural Wonder",
  not_on_or_adj_coast: "inland (not on or adjacent to Coast)",
  on_desert: "on Desert",
  on_or_adj_coast: "on or adjacent to Coast",
  on_or_adj_lake: "on or adjacent to Lake",
  on_river: "on a Navigable River",
  on_river_or_minor_river: "on a river",
  on_vegetation: "on Vegetation",
  any_capital: "in the Capital",
  unique: "in a Unique Quarter"
};

export function createStrategyModal(dependencies) {
  const {
    domRefs, escapeHtml, normalizeStrategyState, renderHexMap, saveState,
    invalidateStrategyContext, strategy, getPlacedWonderIds, getStrategyContext,
    getActiveSettlement, getActiveCivilization, setActiveSettlementAsCapital
  } = dependencies;
  let selectedWonderFilter = "all";
  let selectedOptionFilter = "all";
  function getPlacedNaturalWonders(){
    return listPlacedNaturalWonders(getActiveSettlement()?.hexData);
  }

function numberText(value){
  return Number.isInteger(value)?String(value):Number(value).toFixed(2).replace(/0+$/,"").replace(/\.$/,"");
}
function signedValue(value){
  return (value>0?"+":"")+numberText(value);
}
function targetLabel(target){
  const labels={
    all:"All districts",district:"Districts",with_adj:"Districts with active adjacencies",
    warehouse_food:"Food Warehouses",warehouse_prod:"Production Warehouses"
  };
  if(labels[target])return labels[target];
  return target?target+" buildings":"Districts";
}
function adjacencySourceLabel(source){
  const labels={
    coast:"Coast",river:"Navigable River",minor_river:"Minor River",mountain:"Mountain",
    natural_wonder:"Natural Wonder",built_wonder:"Built Wonder",resource:"Resource",fish:"Fish",
    desert:"Desert",vegetation:"Vegetation",lake:"Lake",palace:"Palace",
    quarter:"Quarter",district:"District",fortification:"Fortification"
  };
  return labels[source]||String(source||"").replace(/_/g," ");
}
function yieldsAsPills(yields,suffix){
  return Object.entries(yields||{}).filter(([yieldName,value])=>YIELD_NAMES.includes(yieldName)&&value!==0)
    .map(([yieldName,value])=>signedValue(value)+" "+yieldName+(suffix?" "+suffix:""));
}
function effectDescriptions(effect){
  const descriptions=[];
  (effect.extraAdj||[]).forEach(rule=>{
    const target=targetLabel(rule.target);
    const source=rule.source==="own"?"on own terrain":"per adjacent "+adjacencySourceLabel(rule.source);
    if(rule.yield==="own"||rule.yield==="all_own"){
      descriptions.push(target+" · own "+(rule.yield==="all_own"?"yields":"yield")+" "+signedValue(rule.value)+" "+source);
    }else{
      descriptions.push(...yieldsAsPills({[rule.yield]:rule.value},source+" · "+target));
    }
  });
  (effect.selfTileBonus||[]).forEach(rule=>{
    const condition=CONDITION_LABELS[rule.condition]||String(rule.condition||"matching terrain").replace(/_/g," ");
    descriptions.push(...yieldsAsPills(rule.yields," "+condition+" · "+targetLabel(rule.target)));
  });
  (effect.quarterBonus||[]).forEach(rule=>{
    const condition=CONDITION_LABELS[rule.condition]||"";
    const role=rule.requiresRole&&rule.requiresRole!=="any"?" · "+rule.requiresRole+" Quarter":"";
    descriptions.push(...yieldsAsPills(rule.yields,"per Quarter"+role+(condition?" · "+condition:"")));
  });
  (effect.palaceBonus||[]).forEach(rule=>{
    descriptions.push(...yieldsAsPills(rule.yields,"for Palace · per adjacent "+adjacencySourceLabel(rule.source)));
  });
  (effect.yieldWeights?Object.entries(effect.yieldWeights):[]).forEach(([yieldName,value])=>{
    if(YIELD_NAMES.includes(yieldName)&&value!==1)
      descriptions.push(yieldName+" ×"+numberText(value)+" AUTO-PLACE weight");
  });
  if(effect.specialistConcentration)
    descriptions.push("+"+numberText(effect.specialistConcentration)+" Specialist concentration");
  if(effect.overbuildIncentive)
    descriptions.push("+"+numberText(effect.overbuildIncentive)+" Overbuild preference");
  if(effect.mountainWonder)descriptions.push("Built Wonders may use Mountain tiles");
  if(effect.mountainSpecialist)descriptions.push("Mountain adjacency boosts specialist placement");
  if(effect.coastalSpecialist)descriptions.push("Coastal adjacency boosts specialist placement");
  (effect.disabledAdj||[]).forEach(rule=>{
    descriptions.push("No "+rule.role+" adjacency from "+adjacencySourceLabel(rule.source));
  });
  return descriptions;
}
function renderEffectPills(effect){
  const descriptions=typeof effect==="string"?[effect]:Array.isArray(effect)?effect:effectDescriptions(effect||{});
  return '<span class="effect-pills">'+effectPills(descriptions)+'</span>';
}
function optionMetadata(option){
  const tradition=TRADITION_TAGS[option.id];
  const policy=POLICY_IDS.has(option.id)||option.category==="specialist";
  return {
    type:policy?"policy":"tradition",
    civilization:tradition?tradition[0]:"",
    era:tradition?tradition[1]:(option.era||"Cross-Era")
  };
}
function renderStrategyOption(option){
  const metadata=optionMetadata(option);
  const selected=strategy.value.options.includes(option.id);
  const civBadge=metadata.type==="tradition"
    ?'<span class="strategy-option-civ">'+strategyIcon("civilization",metadata.civilization)+'<span>'+escapeHtml(metadata.civilization)+'</span></span>'
    :'<span class="strategy-option-civ is-policy"><img class="strategy-icon" src="assets/icons/policies.webp" width="40" height="40" alt=""><span>Policy</span></span>';
  const eraBadge=eraIcon(metadata.era);
  return '<label class="strategy-option '+(selected?"is-active ":"")+(metadata.type==="policy"?"policy-card":"tradition-card")+
    '" data-option-type="'+metadata.type+'" data-option-civ="'+escapeHtml(metadata.civilization)+'" data-option-era="'+escapeHtml(metadata.era)+
    '" data-option-category="'+escapeHtml(option.category)+'">'+
    '<input type="checkbox" data-strategy-option="'+escapeHtml(option.id)+'"'+(selected?" checked":"")+'>'+
    '<span class="strategy-card-icon">'+civBadge+'</span>'+
    '<span class="strategy-card-copy"><strong>'+escapeHtml(option.name)+'</strong><small>'+eraBadge+
    escapeHtml(metadata.era.toUpperCase()+" · "+metadata.type.toUpperCase())+'</small>'+
    renderEffectPills(option)+'</span>'+
    '<span class="strategy-card-state">'+(selected?"ACTIVE":"")+'</span></label>';
}
function renderTraditionGroups(){
  const traditionOptions=STRATEGY_OPTIONS.filter(option=>optionMetadata(option).type==="tradition");
  const policyOptions=STRATEGY_OPTIONS.filter(option=>optionMetadata(option).type==="policy");
  const activeCiv=getActiveCivilization();
  const available=traditionOptions.filter(option=>optionMetadata(option).civilization===activeCiv);
  const other=traditionOptions.filter(option=>optionMetadata(option).civilization!==activeCiv);
  const activeGroup=domRefs.get("activeCivTraditions");
  const otherGroup=domRefs.get("otherCivTraditions");
  const policiesGroup=domRefs.get("strategyPolicies");
  if(activeGroup)activeGroup.querySelector(".strategy-options").innerHTML=available.map(renderStrategyOption).join("");
  if(otherGroup)otherGroup.querySelector(".strategy-options").innerHTML=other.map(renderStrategyOption).join("");
  if(policiesGroup)policiesGroup.querySelector(".strategy-options").innerHTML=policyOptions.map(renderStrategyOption).join("");
  const label=domRefs.get("strategyActiveCivLabel");
  if(label)label.textContent=activeCiv?"· "+activeCiv.toUpperCase():"· SELECT A CIVILIZATION";
}
const NATURAL_WONDER_LABELS={
  generic:"Generic Natural Wonder",
  Hoerikwaggo:"Hoerikwaggo",
  Iguazu:"Cataracts of Iguazu",
  Redwood:"Redwood Forest",
  Bermuda:"Bermuda Triangle",
  Mapua:"Mapu'a 'A Vaea Geysers"
};
function renderNaturalWonderOptions(containerId,selectedValue){
  const container=domRefs.get(containerId);
  if(!container)return;
  const placedWonders=getPlacedNaturalWonders();
  container.innerHTML=Object.keys(STRATEGY_NATURAL_WONDERS).map(name=>{
    const placed=placedWonders.find(wonder=>wonder.id===name);
    const active=name===selectedValue||Boolean(placed);
    const effect=STRATEGY_NATURAL_WONDERS[name];
    return '<label class="strategy-option wonder-card natural-wonder-card '+(active?"is-active":"")+'" data-wonder-type="natural">'+
      '<input type="radio" name="strategyNaturalWonderOption" data-strategy-natural-wonder value="'+escapeHtml(name)+'"'+(name===selectedValue?" checked":"")+'>'+
      '<span class="strategy-card-icon wonder-card-icon">'+strategyIcon("naturalWonder",name)+'</span>'+
      '<span class="strategy-card-copy"><strong>'+escapeHtml(NATURAL_WONDER_LABELS[name])+'</strong><small>'+
      (placed?"ON MAP ("+placed.q+", "+placed.r+")":"NATURAL WONDER EFFECT")+'</small>'+
      renderEffectPills(effect)+'</span>'+
      '<span class="strategy-card-state">'+(placed?"ON MAP ("+placed.q+", "+placed.r+")":name===selectedValue?"ACTIVE":"")+'</span></label>';
  }).join("");
}
function renderBuiltWonderOptions(){
  const container=domRefs.get("strategyWonderOptions");
  if(!container)return;
  const selected=new Set(strategy.value.builtWonders);
  const onMap=new Set(getPlacedWonderIds());
  container.innerHTML=STRATEGY_BUILT_WONDERS.map(wonder=>{
    const placed=onMap.has(wonder.id);
    const active=selected.has(wonder.id)||placed;
    const disabledNote="wonder-map-note-"+wonder.id;
    return '<label class="strategy-option wonder-card built-wonder-card '+(active?"is-active ":"")+(placed?"is-on-map":"")+
      '" data-wonder-type="built" data-wonder-era="'+escapeHtml(wonder.era)+'">'+
      '<input type="checkbox" data-strategy-wonder="'+escapeHtml(wonder.id)+'"'+
      (selected.has(wonder.id)?" checked":"")+(placed?' disabled aria-describedby="'+disabledNote+'"':"")+'>'+
      '<span class="strategy-card-icon wonder-card-icon">'+strategyIcon("wonder",wonder.name)+'</span>'+
      '<span class="strategy-card-copy"><strong>'+escapeHtml(wonder.name)+'</strong><small>'+eraIcon(wonder.era)+
      escapeHtml(wonder.era.toUpperCase()+" · BUILT WONDER")+'</small>'+
      renderEffectPills(wonder)+
      (placed?'<small class="strategy-map-note" id="'+disabledNote+'">PLACED ON ACTIVE SETTLEMENT · REMOVE WITH CLEAR ON MAP</small>':"")+
      '</span><span class="strategy-card-state">'+(placed?"ON MAP ("+getWonderPosition(wonder.id)+")":selected.has(wonder.id)?"ACTIVE":"")+
      '</span></label>';
  }).join("");
}
function getWonderPosition(wonderId){
  const settlement=getActiveSettlement();
  if(!settlement)return "";
  const entry=Object.entries(settlement.hexData||{}).find(([,tile])=>tile&&tile.isWonder&&tile.wonderId===wonderId);
  return entry?entry[0].replace(",",", "):"";
}
function renderActiveSettlementRole(){
  const container=domRefs.get("strategySettlementRole");
  const settlement=getActiveSettlement();
  if(!container||!settlement)return;
  const isCapital=settlement.isCapital;
  const icon=isCapital
    ?'<img class="settlement-role-image" src="assets/buildings/palace.webp" width="44" height="44" alt="">'
    :strategyIcon("building","City Hall");
  const detail=isCapital
    ?"Capital — Palace in (0,0): +1 Science &amp; +1 Culture per adjacent Active Quarter."
    :"City — City Hall in (0,0): standard urban center.";
  container.innerHTML='<div class="settlement-role-mark">'+icon+'</div><div class="settlement-role-copy">'+
    '<small>ACTIVE SETTLEMENT ROLE</small><strong>'+escapeHtml(settlement.name)+'</strong><p>'+detail+'</p></div>'+
    '<button type="button" class="hex-action-btn" id="strategySetCapitalBtn"'+
    (isCapital?' disabled aria-pressed="true"':' aria-pressed="false"')+'>'+
    (isCapital?"CAPITAL":"SET AS CAPITAL")+'</button>';
}
function renderActiveBonusSummary(){
  const container=domRefs.get("strategyBonusSummary");
  if(!container)return;
  const content=container.querySelector(".strategy-bonus-content");
  const context=getStrategyContext();
  if(!content||!context)return;
  const weights=Object.entries(context.yieldWeights||{})
    .filter(([,weight])=>Number.isFinite(weight)&&Math.abs(weight-1)>0.0001)
    .map(([yieldName,weight])=>yieldName+" ×"+numberText(weight)+" AUTO-PLACE weight");
  const groups=[
    ["ADJACENCY",context.extraAdj||[],"extra"],
    ["TERRAIN",context.selfTileBonus||[],"terrain"],
    ["QUARTER / PALACE",[
      ...(context.quarterBonus||[]).map(rule=>({...rule,_effectKind:"quarter"})),
      ...(context.palaceBonus||[]).map(rule=>({...rule,_effectKind:"palace"}))
    ],"combined"]
  ];
  const rows=[];
  if(weights.length)rows.push('<section><h5>AUTO-PLACE YIELD PRIORITIES</h5>'+renderEffectPills(weights)+'</section>');
  groups.forEach(([label,rules,kind])=>{
    const descriptions=rules.flatMap(rule=>{
      if(kind==="extra")return effectDescriptions({extraAdj:[rule]});
      if(kind==="terrain")return effectDescriptions({selfTileBonus:[rule]});
      return effectDescriptions(rule._effectKind==="palace"?{palaceBonus:[rule]}:{quarterBonus:[rule]});
    });
    if(descriptions.length)rows.push('<section><h5>'+label+'</h5>'+renderEffectPills(descriptions)+'</section>');
  });
  const strategyEffects=[];
  if(context.specialistConcentration>0)strategyEffects.push("+"+numberText(context.specialistConcentration)+" Specialist concentration");
  if(context.overbuildIncentive>0)strategyEffects.push("+"+numberText(context.overbuildIncentive)+" Overbuild preference");
  if(context.mountainWonder)strategyEffects.push("Built Wonders may use Mountain tiles");
  if(context.mountainSpecialist)strategyEffects.push("Mountain adjacency specialist affinity");
  if(context.coastalSpecialist)strategyEffects.push("Coastal specialist affinity");
  if((context.disabledAdj||[]).length)
    strategyEffects.push(...effectDescriptions({disabledAdj:context.disabledAdj}));
  if(strategyEffects.length)
    rows.push('<section><h5>SPECIAL STRATEGY EFFECTS</h5>'+renderEffectPills(strategyEffects)+'</section>');
  const sources=[];
  const leader=STRATEGY_LEADERS.find(item=>item.name===strategy.value.leader);
  if(leader)sources.push({
    type:"LEADER",name:leader.name,effect:leader,
    extra:(leader.attributes||[]).map(attribute=>attribute+" leader attribute weight")
  });
  const civEffect=STRATEGY_CIVILIZATION_RULES[strategy.value.civilization];
  if(civEffect)sources.push({type:"CIVILIZATION",name:strategy.value.civilization,effect:civEffect});
  STRATEGY_OPTIONS.filter(option=>strategy.value.options.includes(option.id)).forEach(option=>{
    sources.push({
      type:optionMetadata(option).type.toUpperCase(),
      name:option.name,
      effect:option
    });
  });
  const activeWonderIds=new Set([...strategy.value.builtWonders,...getPlacedWonderIds()]);
  STRATEGY_BUILT_WONDERS.filter(wonder=>activeWonderIds.has(wonder.id)).forEach(wonder=>{
    sources.push({
      type:getPlacedWonderIds().includes(wonder.id)?"BUILT WONDER · ON MAP":"BUILT WONDER",
      name:wonder.name,effect:wonder
    });
  });
  const naturalSourceNames=new Set();
  if(strategy.value.naturalWonder!=="generic"){
    naturalSourceNames.add(strategy.value.naturalWonder);
    sources.push({
      type:"NATURAL WONDER",name:NATURAL_WONDER_LABELS[strategy.value.naturalWonder]||strategy.value.naturalWonder,
      effect:STRATEGY_NATURAL_WONDERS[strategy.value.naturalWonder]
    });
  }
  getPlacedNaturalWonders().forEach(wonder=>{
    if(naturalSourceNames.has(wonder.id))return;
    naturalSourceNames.add(wonder.id);
    sources.push({
      type:"NATURAL WONDER · ON MAP ("+wonder.q+", "+wonder.r+")",
      name:wonder.name,
      effect:STRATEGY_NATURAL_WONDERS[wonder.id]
    });
  });
  if(sources.length){
    const sourceRows=sources.map(source=>{
      const details=[...effectDescriptions(source.effect),...(source.extra||[])];
      return '<article class="strategy-bonus-source"><div><small>'+escapeHtml(source.type)+'</small><strong>'+
        escapeHtml(source.name)+'</strong></div>'+renderEffectPills(details)+'</article>';
    }).join("");
    rows.push('<section class="strategy-bonus-sources"><h5>ACTIVE SOURCES</h5>'+sourceRows+'</section>');
  }
  content.innerHTML=rows.length?rows.join(""):'<p class="strategy-empty">No active strategy modifiers for this settlement.</p>';
}
function renderStrategyControls(){
  renderTraditionGroups();
  renderBuiltWonderOptions();
  renderNaturalWonderOptions("strategyNaturalWonderOptions",strategy.value.naturalWonder);
  const button=domRefs.get("strategyToggleBtn");
  if(button)button.textContent="STRATEGY ("+getStrategyBonusCount()+")";
  const leader=domRefs.get("strategyLeader");
  if(leader)leader.value=strategy.value.leader;
  const focus=domRefs.get("strategyFocus");
  if(focus)focus.value=strategy.value.focus;
  document.querySelectorAll("[data-focus]").forEach(button=>{
    const active=button.dataset.focus===strategy.value.focus;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  const specialist=domRefs.get("strategySpecialistLevel");
  if(specialist)specialist.value=String(strategy.value.specialistLevel);
  document.querySelectorAll("[data-specialist-level]").forEach(button=>{
    const active=Number(button.dataset.specialistLevel)===strategy.value.specialistLevel;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  const concentration=domRefs.get("strategySpecialistDescription");
  if(concentration)concentration.textContent=specialistDescription(strategy.value.specialistLevel);
  renderVisualSelector("strategyLeaderPicker",STRATEGY_LEADERS,strategy.value.leader,"leader");
  renderVisualSelector("strategyCivPicker",
    (CIVILIZATIONS[domRefs.get("eraSelect").value]||[]).map(name=>({name,era:domRefs.get("eraSelect").value})),
    strategy.value.civilization,"civilization");
  renderActiveSettlementRole();
  renderActiveBonusSummary();
  const activeCount=domRefs.get("strategyActiveCount");
  if(activeCount)activeCount.textContent=getStrategyBonusCount()+" ACTIVE";
  applyStrategyFilters();
}
function specialistDescription(level){
  if(level===0)return "AUTO-PLACE uses the base settlement score with no specialist-concentration preference.";
  return "AUTO-PLACE favors districts with stronger adjacency yields; level "+level+" increases that concentration preference.";
}
function renderVisualSelector(containerId,items,selectedValue,kind){
  const container=domRefs.get(containerId);
  if(!container)return;
  const trigger=container.querySelector(".visual-select-trigger");
  const list=container.querySelector(".visual-select-list");
  const selected=items.find(item=>item.name===selectedValue);
  const era=domRefs.get("eraSelect")?.value||"";
  if(trigger){
    trigger.innerHTML='<span class="visual-select-icon">'+(selected?strategyIcon(kind,selected.name,selected.attributes):'<span class="strategy-card-glyph">—</span>')+'</span>'+
      '<span class="visual-select-copy"><strong>'+escapeHtml(selected?selected.name:"None")+'</strong><small>'+escapeHtml(selected?(kind==="leader"?(selected.attributes||[]).join(" · "):era+" · Spatial bonus"): "CLEAR SELECTION")+'</small></span>';
  }
  if(list){
    list.innerHTML=items.map(item=>{
      const active=item.name===selectedValue;
      const attrs=kind==="leader"?(item.attributes||[]).join(" · "):item.era+" · Civilization";
      return '<button type="button" class="visual-select-option '+(active?"is-active":"")+'" data-kind="'+kind+'" data-value="'+escapeHtml(item.name)+'">'+
        '<span class="visual-select-icon">'+strategyIcon(kind,item.name,item.attributes)+'</span>'+
        '<span><strong>'+escapeHtml(item.name)+'</strong><small>'+escapeHtml(attrs)+'</small><em>'+escapeHtml(kind==="leader"?"Leader spatial effects":"Civilization spatial effects")+'</em></span></button>';
    }).join("");
  }
}
function getStrategyBonusCount(){
  const naturalWonders=new Set([
    ...(strategy.value.naturalWonder!=="generic"?[strategy.value.naturalWonder]:[]),
    ...getPlacedNaturalWonders().map(wonder=>wonder.id)
  ]);
  return Number(Boolean(strategy.value.leader))+Number(Boolean(strategy.value.civilization))
    +Number(strategy.value.focus!=="balanced")+strategy.value.options.length
    +new Set([...strategy.value.builtWonders,...getPlacedWonderIds()]).size
    +naturalWonders.size
    +Number(strategy.value.specialistLevel>0);
}
function updateStrategyCivilizations(){
  const era=domRefs.get("eraSelect").value;
  const civilizations=CIVILIZATIONS[era]||[];
  let resetCivilization=false;
  if(!civilizations.includes(strategy.value.civilization)){
    resetCivilization=Boolean(strategy.value.civilization);
    strategy.value={...strategy.value,civilization:""};
    invalidateStrategyContext();
  }
  const button=domRefs.get("strategyToggleBtn");
  if(button)button.textContent="STRATEGY ("+getStrategyBonusCount()+")";
  renderStrategyControls();
  if(resetCivilization){
    saveState();
    renderHexMap();
  }
}
function applyStrategyControlState(syncMainCiv=false){
  const status=domRefs.get("strategyStatus");
  if(status)status.textContent="";
  strategy.value=normalizeStrategyState({
    ...strategy.value,
    leader:strategy.value.leader,
    civilization:strategy.value.civilization,
    focus:domRefs.get("strategyFocus").value,
    specialistLevel:domRefs.get("strategySpecialistLevel").value,
    naturalWonder:document.querySelector("[data-strategy-natural-wonder]:checked")?.value||"generic",
    options:[...document.querySelectorAll("[data-strategy-option]:checked")].map(input=>input.dataset.strategyOption),
    builtWonders:[...document.querySelectorAll("[data-strategy-wonder]:checked")].map(input=>input.dataset.strategyWonder)
  });
  invalidateStrategyContext();
  renderStrategyControls();
  saveState();
  if(syncMainCiv&&strategy.value.civilization){
    const main=domRefs.get("mainCiv");
    if(main.value!==strategy.value.civilization){
      main.value=strategy.value.civilization;
      main.dispatchEvent(new Event("change"));
      return true;
    }
  }
  renderHexMap();
  return true;
}
function initStrategyControls(){
  const dialog=domRefs.get("strategyDialog");
  setupVisualSelect("strategyLeaderPicker","leader");
  setupVisualSelect("strategyCivPicker","civilization");
  updateStrategyCivilizations();
  renderStrategyControls();
  domRefs.get("strategyToggleBtn").addEventListener("click",()=>{
    renderStrategyControls();
    dialog.showModal();
    domRefs.get("strategyToggleBtn").setAttribute("aria-expanded","true");
  });
  const close=()=>domRefs.get("strategyToggleBtn").setAttribute("aria-expanded","false");
  domRefs.get("strategyCloseBtn").addEventListener("click",()=>dialog.close());
  domRefs.get("strategyApplyBtn").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",close);
  dialog.addEventListener("cancel",close);
  domRefs.get("strategyResetBtn").addEventListener("click",()=>{
    strategy.value={...DEFAULT_STRATEGY_STATE,options:[],builtWonders:[]};
    invalidateStrategyContext();
    updateStrategyCivilizations();
    renderStrategyControls();
    saveState();
    renderHexMap();
  });
  domRefs.get("strategyCategoryFilter").addEventListener("change",renderStrategyControls);
  domRefs.get("strategySearch").addEventListener("input",filterStrategyCards);
  domRefs.get("strategyTypeFilters").addEventListener("click",event=>{
    const button=event.target.closest("[data-strategy-filter]");
    if(!button)return;
    selectedOptionFilter=button.dataset.strategyFilter;
    domRefs.get("strategyTypeFilters").querySelectorAll("[data-strategy-filter]").forEach(item=>{
      item.setAttribute("aria-pressed",String(item===button));
    });
    applyStrategyFilters();
  });
  domRefs.get("strategyWonderFilters").addEventListener("click",event=>{
    const button=event.target.closest("[data-wonder-filter]");
    if(!button)return;
    selectedWonderFilter=button.dataset.wonderFilter;
    domRefs.get("strategyWonderFilters").querySelectorAll("[data-wonder-filter]").forEach(item=>{
      item.setAttribute("aria-pressed",String(item===button));
    });
    applyStrategyFilters();
  });
  document.querySelectorAll("[data-focus]").forEach(button=>button.addEventListener("click",()=>{
    domRefs.get("strategyFocus").value=button.dataset.focus;
    applyStrategyControlState();
  }));
  domRefs.get("strategySpecialistSelector").addEventListener("click",event=>{
    const button=event.target.closest("[data-specialist-level]");
    if(!button)return;
    domRefs.get("strategySpecialistLevel").value=button.dataset.specialistLevel;
    applyStrategyControlState();
  });
  domRefs.get("strategySettlementRole").addEventListener("click",event=>{
    if(!event.target.closest("#strategySetCapitalBtn"))return;
    setActiveSettlementAsCapital();
    renderStrategyControls();
  });
  document.querySelectorAll(".strategy-tab").forEach(tab=>tab.addEventListener("click",()=>{
    document.querySelectorAll(".strategy-tab").forEach(item=>item.classList.toggle("active",item===tab));
    document.querySelectorAll(".strategy-tab-panel").forEach(panel=>panel.classList.toggle("active",panel.dataset.strategyPanel===tab.dataset.strategyTab));
  }));
  domRefs.get("strategyOptions").addEventListener("change",()=>applyStrategyControlState());
  domRefs.get("strategyWonderOptions").addEventListener("change",()=>applyStrategyControlState());
  domRefs.get("strategyNaturalWonderOptions").addEventListener("change",()=>applyStrategyControlState());
  ["strategyFocus","strategySpecialistLevel"]
    .forEach(id=>domRefs.get(id).addEventListener("change",()=>applyStrategyControlState()));
  domRefs.get("eraSelect").addEventListener("change",updateStrategyCivilizations);
  domRefs.get("mainCiv").addEventListener("change",renderStrategyControls);
}

function setupVisualSelect(containerId,kind){
  const container=domRefs.get(containerId);
  if(!container)return;
  const trigger=container.querySelector(".visual-select-trigger");
  const search=container.querySelector(".visual-select-search");
  const list=container.querySelector(".visual-select-list");
  trigger.addEventListener("click",()=>{
    const open=container.classList.toggle("is-open");
    trigger.setAttribute("aria-expanded",String(open));
    if(open)search.focus();
  });
  search.addEventListener("input",()=>{
    const query=search.value.trim().toLowerCase();
    list.querySelectorAll(".visual-select-option").forEach(option=>{
      option.hidden=!option.textContent.toLowerCase().includes(query);
    });
  });
  list.addEventListener("click",event=>{
    const option=event.target.closest(".visual-select-option");
    if(!option)return;
    if(kind==="leader"){
      strategy.value={...strategy.value,leader:option.dataset.value};
    }else{
      strategy.value={...strategy.value,civilization:option.dataset.value};
      const main=domRefs.get("mainCiv");
      if(main.value!==option.dataset.value){
        main.value=option.dataset.value;
        main.dispatchEvent(new Event("change"));
      }
    }
    container.classList.remove("is-open");
    trigger.setAttribute("aria-expanded","false");
    invalidateStrategyContext();
    renderStrategyControls();
    saveState();
    renderHexMap();
  });
  container.querySelector(".visual-select-clear").addEventListener("click",()=>{
    strategy.value={...strategy.value,[kind==="leader"?"leader":"civilization"]:""};
    container.classList.remove("is-open");
    invalidateStrategyContext();
    renderStrategyControls();
    saveState();
    renderHexMap();
  });
}

function filterStrategyCards(){
  applyStrategyFilters();
}
function applyStrategyFilters(){
  const query=(domRefs.get("strategySearch").value||"").trim().toLowerCase();
  const category=domRefs.get("strategyCategoryFilter").value;
  const activeCiv=getActiveCivilization();
  const optionRoot=domRefs.get("strategyOptions");
  optionRoot.querySelectorAll(".strategy-option").forEach(card=>{
    const type=card.dataset.optionType;
    const typeMatch=selectedOptionFilter==="all"
      ||(selectedOptionFilter==="active-civ"&&type==="tradition"&&card.dataset.optionCiv===activeCiv)
      ||(selectedOptionFilter==="traditions"&&type==="tradition")
      ||(selectedOptionFilter==="policies"&&type==="policy");
    const categoryMatch=category==="all"||card.dataset.optionCategory===category;
    card.hidden=!typeMatch||!categoryMatch||!card.textContent.toLowerCase().includes(query);
  });
  optionRoot.querySelectorAll(".strategy-option-group").forEach(group=>{
    group.hidden=!group.querySelector(".strategy-option:not([hidden])");
  });
  const builtFilter=selectedWonderFilter==="all"||selectedWonderFilter==="natural"
    ?null:selectedWonderFilter;
  document.querySelectorAll("#strategyWonderOptions .strategy-option").forEach(card=>{
    card.hidden=(selectedWonderFilter==="natural"||Boolean(builtFilter&&card.dataset.wonderEra!==builtFilter))
      ||!card.textContent.toLowerCase().includes(query);
  });
  document.querySelectorAll("#strategyNaturalWonderOptions .strategy-option").forEach(card=>{
    card.hidden=(selectedWonderFilter!=="all"&&selectedWonderFilter!=="natural")
      ||!card.textContent.toLowerCase().includes(query);
  });
}

  return {
    applyStrategyControlState,
    getStrategyBonusCount,
    initStrategyControls,
    renderStrategyControls,
    updateStrategyCivilizations
  };
}
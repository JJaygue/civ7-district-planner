import {
  CIVILIZATIONS, DEFAULT_STRATEGY_STATE, STRATEGY_BUILT_WONDERS,
  STRATEGY_LEADERS, STRATEGY_NATURAL_WONDERS, STRATEGY_OPTIONS
} from "../data/strategyCatalog.js";
import { effectPills, strategyIcon } from "./strategyIcons.js";

export function createStrategyModal(dependencies) {
  const {
    domRefs, escapeHtml, normalizeStrategyState, renderHexMap, saveState,
    invalidateStrategyContext, strategy, getPlacedWonderIds
  } = dependencies;function renderStrategyOptions(containerId,options,selectedIds,dataAttribute){
  const container=domRefs.get(containerId);
  if(!container)return;
  const selected=new Set(selectedIds);
  const onMap=new Set(dataAttribute==="strategy-wonder"?getPlacedWonderIds():[]);
  container.innerHTML=options.map(option=>{
    const effectSummary=optionSummary(option);
    const summary=effectSummary==="Spatial effect"&&option.bonusLabel?option.bonusLabel:effectSummary;
    const active=selected.has(option.id)||onMap.has(option.id);
    return '<label class="strategy-option '+(active?"is-active ":"")+(dataAttribute==="strategy-wonder"?"wonder-card ":"")+'">'+
      '<input type="checkbox" data-'+dataAttribute+'="'+escapeHtml(option.id)+'"'+(selected.has(option.id)?" checked":"")+'>'+
      '<span class="strategy-card-icon">'+(dataAttribute==="strategy-wonder"?strategyIcon("wonder",option.name):'<span class="strategy-card-glyph">◆</span>')+'</span>'+
      '<span class="strategy-card-copy"><strong>'+escapeHtml(option.name)+'</strong><small>'+
      escapeHtml(option.era?option.era.toUpperCase()+" · "+option.category.toUpperCase():option.category.toUpperCase())+
      '</small><span class="effect-pills">'+effectPills(summary)+'</span></span>'+
      '<span class="strategy-card-state">'+(onMap.has(option.id)?"ON MAP":selected.has(option.id)?"ACTIVE":"")+'</span></label>';
  }).join("");
}
function optionSummary(option){
  const effect=option.effects||option.extraAdj||option.selfTileBonus||option.quarterBonus||option.palaceBonus||option;
  if(typeof effect==="string")return effect;
  const rules=[...(effect.extraAdj||[]),...(effect.selfTileBonus||[]),...(effect.quarterBonus||[]),...(effect.palaceBonus||[])];
  const values=[];
  rules.forEach(rule=>{
    Object.entries(rule.yields||{}).forEach(([yieldName,value])=>values.push((value>0?"+" :"")+value+" "+yieldName));
  });
  return values.join(" · ")||"Spatial effect";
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
  container.innerHTML=Object.keys(STRATEGY_NATURAL_WONDERS).map(name=>{
    const active=name===selectedValue;
    return '<label class="strategy-option wonder-card natural-wonder-card '+(active?"is-active":"")+'">'+
      '<input type="radio" name="strategyNaturalWonderOption" data-strategy-natural-wonder value="'+escapeHtml(name)+'"'+(active?" checked":"")+'>'+
      '<span class="strategy-card-icon">'+strategyIcon("naturalWonder",name)+'</span>'+
      '<span class="strategy-card-copy"><strong>'+escapeHtml(NATURAL_WONDER_LABELS[name])+'</strong><small>NATURAL WONDER EFFECT</small></span>'+
      '<span class="strategy-card-state">ACTIVE</span></label>';
  }).join("");
}
function renderStrategyControls(){
  const category=domRefs.get("strategyCategoryFilter")?.value||"all";
  renderStrategyOptions("strategyOptions",
    STRATEGY_OPTIONS.filter(option=>category==="all"||option.category===category),
    strategy.value.options,"strategy-option");
  renderStrategyOptions("strategyWonderOptions",STRATEGY_BUILT_WONDERS,
    strategy.value.builtWonders,"strategy-wonder");
  renderNaturalWonderOptions("strategyNaturalWonderOptions",strategy.value.naturalWonder);
  const button=domRefs.get("strategyToggleBtn");
  if(button)button.textContent="STRATEGY ("+getStrategyBonusCount()+")";
  const leader=domRefs.get("strategyLeader");
  if(leader)leader.value=strategy.value.leader;
  const focus=domRefs.get("strategyFocus");
  if(focus)focus.value=strategy.value.focus;
  document.querySelectorAll("[data-focus]").forEach(button=>{
    button.classList.toggle("active",button.dataset.focus===strategy.value.focus);
  });
  const specialist=domRefs.get("strategySpecialistLevel");
  if(specialist)specialist.value=String(strategy.value.specialistLevel);
  renderVisualSelector("strategyLeaderPicker",STRATEGY_LEADERS,strategy.value.leader,"leader");
  renderVisualSelector("strategyCivPicker",
    (CIVILIZATIONS[domRefs.get("eraSelect").value]||[]).map(name=>({name,era:domRefs.get("eraSelect").value})),
    strategy.value.civilization,"civilization");
  const activeCount=domRefs.get("strategyActiveCount");
  if(activeCount)activeCount.textContent=getStrategyBonusCount()+" ACTIVE";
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
  return Number(Boolean(strategy.value.leader))+Number(Boolean(strategy.value.civilization))
    +Number(strategy.value.focus!=="balanced")+strategy.value.options.length
    +strategy.value.builtWonders.length+Number(strategy.value.naturalWonder!=="generic")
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
  const leaderInput=domRefs.get("strategyLeader");
  const leaderName=leaderInput.value.trim();
  const leader=STRATEGY_LEADERS.find(item=>item.name.toLowerCase()===leaderName.toLowerCase());
  const status=domRefs.get("strategyStatus");
  if(leaderName&&!leader){
    status.textContent="SELECT A LEADER FROM THE SUGGESTIONS OR CLEAR THE FIELD.";
    leaderInput.setAttribute("aria-invalid","true");
    return false;
  }
  leaderInput.removeAttribute("aria-invalid");
  status.textContent="";
  strategy.value=normalizeStrategyState({
    ...strategy.value,
    leader:leader?leader.name:"",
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
  document.querySelectorAll("[data-focus]").forEach(button=>button.addEventListener("click",()=>{
    domRefs.get("strategyFocus").value=button.dataset.focus;
    applyStrategyControlState();
  }));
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
  const query=(domRefs.get("strategySearch").value||"").trim().toLowerCase();
  document.querySelectorAll("#strategyOptions .strategy-option,#strategyWonderOptions .strategy-option,#strategyNaturalWonderOptions .strategy-option").forEach(card=>{
    card.hidden=!card.textContent.toLowerCase().includes(query);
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
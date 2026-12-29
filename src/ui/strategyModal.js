import {
  CIVILIZATIONS, DEFAULT_STRATEGY_STATE, STRATEGY_BUILT_WONDERS,
  STRATEGY_LEADERS, STRATEGY_OPTIONS
} from "../data/strategyCatalog.js";

export function createStrategyModal(dependencies) {
  const {
    domRefs, escapeHtml, normalizeStrategyState, renderHexMap, saveState,
    invalidateStrategyContext, strategy
  } = dependencies;function renderStrategyOptions(containerId,options,selectedIds,dataAttribute){
  const container=domRefs.get(containerId);
  if(!container)return;
  const selected=new Set(selectedIds);
  container.innerHTML=options.map(option=>
    '<label class="strategy-option'+(selected.has(option.id)?" is-active":"")+'">'+
    '<input type="checkbox" data-'+dataAttribute+'="'+escapeHtml(option.id)+'"'+(selected.has(option.id)?" checked":"")+'>'+
    '<span>'+escapeHtml(option.name)+'</span></label>'
  ).join("");
}
function renderStrategyControls(){
  const category=domRefs.get("strategyCategoryFilter")?.value||"all";
  renderStrategyOptions("strategyOptions",
    STRATEGY_OPTIONS.filter(option=>category==="all"||option.category===category),
    strategy.value.options,"strategy-option");
  renderStrategyOptions("strategyWonderOptions",STRATEGY_BUILT_WONDERS,
    strategy.value.builtWonders,"strategy-wonder");
  const button=domRefs.get("strategyToggleBtn");
  if(button)button.textContent="STRATEGY ("+getStrategyBonusCount()+")";
  const leader=domRefs.get("strategyLeader");
  if(leader)leader.value=strategy.value.leader;
  const focus=domRefs.get("strategyFocus");
  if(focus)focus.value=strategy.value.focus;
  const specialist=domRefs.get("strategySpecialistLevel");
  if(specialist)specialist.value=String(strategy.value.specialistLevel);
  const capital=domRefs.get("strategyCapital");
  if(capital)capital.checked=strategy.value.isCapital;
  const natural=domRefs.get("strategyNaturalWonder");
  if(natural)natural.value=strategy.value.naturalWonder;
}
function getStrategyBonusCount(){
  return Number(Boolean(strategy.value.leader))+Number(Boolean(strategy.value.civilization))
    +Number(strategy.value.focus!=="balanced")+strategy.value.options.length
    +strategy.value.builtWonders.length+Number(strategy.value.naturalWonder!=="generic")
    +Number(strategy.value.specialistLevel>0)+Number(!strategy.value.isCapital);
}
function updateStrategyCivilizations(){
  const select=domRefs.get("strategyCiv");
  if(!select)return;
  const era=domRefs.get("eraSelect").value;
  const civilizations=CIVILIZATIONS[era]||[];
  let resetCivilization=false;
  if(!civilizations.includes(strategy.value.civilization)){
    resetCivilization=Boolean(strategy.value.civilization);
    strategy.value={...strategy.value,civilization:""};
    invalidateStrategyContext();
  }
  select.innerHTML='<option value="">NO STRATEGIC CIVILIZATION BONUS</option>'
    +civilizations.map(civ=>'<option value="'+escapeHtml(civ)+'">'+escapeHtml(civ.toUpperCase())+"</option>").join("");
  select.value=strategy.value.civilization;
  const button=domRefs.get("strategyToggleBtn");
  if(button)button.textContent="STRATEGY ("+getStrategyBonusCount()+")";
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
    civilization:domRefs.get("strategyCiv").value,
    focus:domRefs.get("strategyFocus").value,
    specialistLevel:domRefs.get("strategySpecialistLevel").value,
    isCapital:domRefs.get("strategyCapital").checked,
    naturalWonder:domRefs.get("strategyNaturalWonder").value,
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
  const datalist=domRefs.get("strategyLeaderOptions");
  datalist.innerHTML=STRATEGY_LEADERS.map(leader=>
    '<option value="'+escapeHtml(leader.name)+'"></option>'
  ).join("");
  updateStrategyCivilizations();
  renderStrategyControls();
  domRefs.get("strategyToggleBtn").addEventListener("click",()=>{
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
  domRefs.get("strategyOptions").addEventListener("change",()=>applyStrategyControlState());
  domRefs.get("strategyWonderOptions").addEventListener("change",()=>applyStrategyControlState());
  ["strategyLeader","strategyFocus","strategySpecialistLevel","strategyCapital","strategyNaturalWonder"]
    .forEach(id=>domRefs.get(id).addEventListener("change",()=>applyStrategyControlState()));
  domRefs.get("strategyCiv").addEventListener("change",()=>applyStrategyControlState(true));
  domRefs.get("eraSelect").addEventListener("change",updateStrategyCivilizations);
}

  return {
    applyStrategyControlState,
    getStrategyBonusCount,
    initStrategyControls,
    renderStrategyControls,
    updateStrategyCivilizations
  };
}
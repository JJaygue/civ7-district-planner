export function createSelectorsController({ state, domRefs, CIVILIZATIONS, saveState, renderPlanner }) {
  function civOptions(select, items) {
    select.innerHTML = items.map(value => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value.toUpperCase()) + "</option>").join("");
  }
  function escapeHtml(value) {
    return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function syncEraButtons(era, eraButtons) {
    eraButtons.forEach(button => {
      const active = button.dataset.era === era.value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  function initSelectors() {
    const era = domRefs.get("eraSelect"), main = domRefs.get("mainCiv"), syn = domRefs.get("synCiv");
    const controlsGrid = domRefs.get("controlsGrid");
    const eraButtons = [...document.querySelectorAll(".era-button")];
    const allCivs = [...CIVILIZATIONS.Antiquity, ...CIVILIZATIONS.Exploration, ...CIVILIZATIONS.Modern];
    civOptions(main, allCivs);
    main.value = state.savedMainCiv && allCivs.includes(state.savedMainCiv) ? state.savedMainCiv : "Roman";
    state.savedMainCiv = main.value;
    era.value = state.savedEra && CIVILIZATIONS[state.savedEra] ? state.savedEra : "Antiquity";
    state.era = era.value;
    syncEraButtons(era, eraButtons);
    era.addEventListener("change", () => { state.era = era.value; state.savedEra = era.value; syncEraButtons(era, eraButtons); updateCivilizations(); });
    main.addEventListener("change", () => { state.savedMainCiv = main.value; updateCivilizations(); });
    syn.addEventListener("change", () => { state.savedSynCiv = syn.value; saveState(); renderPlanner(); });
    eraButtons.forEach(button => button.addEventListener("click", () => { era.value = button.dataset.era; era.dispatchEvent(new Event("change")); }));
    function updateCivilizations() {
      const eraName = era.value, allEra = CIVILIZATIONS[eraName], mainAge = Object.keys(CIVILIZATIONS).find(key => CIVILIZATIONS[key].includes(main.value));
      const synLabel = domRefs.get("synLabel");
      if (mainAge === eraName) {
        synLabel.style.display = "none";
        syn.innerHTML = "";
        syn.value = "";
        controlsGrid.classList.add("single-civ");
      } else {
        synLabel.style.display = "";
        const options = allEra.filter(civ => civ !== main.value);
        civOptions(syn, options);
        syn.value = state.savedSynCiv && options.includes(state.savedSynCiv) ? state.savedSynCiv : (options[0] || "");
        controlsGrid.classList.remove("single-civ");
      }
      state.savedSynCiv = syn.value || null;
      saveState();
      renderPlanner();
    }
    updateCivilizations();
  }
  return { initSelectors };
}

import { STRATEGY_BUILT_WONDERS } from "../data/strategyCatalog.js";

export const SPECIAL_WONDER_SELECTION_PREFIX = "__SPECIAL_WONDER__:";

export function specialWonderIdFromSelection(selection) {
  return typeof selection === "string" && selection.startsWith(SPECIAL_WONDER_SELECTION_PREFIX)
    ? selection.slice(SPECIAL_WONDER_SELECTION_PREFIX.length)
    : null;
}

export function isWonderSelection(selection) {
  return selection === "__WONDER__" || specialWonderIdFromSelection(selection) !== null;
}

export function specialWonderById(id) {
  return STRATEGY_BUILT_WONDERS.find(wonder => wonder.id === id) || null;
}

export function specialWonderAsset(id) {
  const wonder = specialWonderById(id);
  return wonder ? "assets/wonders/" + wonder.asset + ".webp" : "assets/wonders/wonder.webp";
}

export function renderEraWonderPicker({
  era,
  activeSelection,
  findPosition,
  genericCount,
  escapeHtml
}) {
  const genericActive = activeSelection === "__WONDER__";
  let html = '<section class="picker-section" aria-labelledby="eraWonderHeading">' +
    '<h3 class="picker-section-title" id="eraWonderHeading">ERA WONDERS</h3>' +
    '<div class="picker-grid wonder-picker-grid">' +
    '<button type="button" class="district-pick-btn wonder' + (genericActive ? " active" : "") +
    '" data-building-name="__WONDER__" aria-pressed="' + String(genericActive) + '" title="Built Wonder">' +
    '<span class="picker-card-image"><img src="assets/wonders/wonder.webp" alt=""></span>' +
    '<span class="district-pick-copy"><strong>Built Wonder</strong><small>Any Wonder · Per-Wonder adjacency</small></span>' +
    '<span class="district-pick-state">' + genericCount + " placed</span></button>";
  STRATEGY_BUILT_WONDERS.filter(wonder => wonder.era === era).forEach(wonder => {
    const selection = SPECIAL_WONDER_SELECTION_PREFIX + wonder.id;
    const active = activeSelection === selection;
    const position = findPosition(wonder.id);
    const status = position ? "ON MAP · (" + position.q + ", " + position.r + ")" : wonder.bonusLabel;
    html += '<button type="button" class="district-pick-btn wonder special-wonder' +
      (active ? " active" : "") + (position ? " is-placed" : "") +
      '" data-building-name="' + escapeHtml(selection) + '" aria-pressed="' + String(active) +
      '" title="' + escapeHtml(wonder.name + " · " + wonder.bonusLabel) + '">' +
      '<span class="picker-card-image"><img src="' + specialWonderAsset(wonder.id) + '" alt=""></span>' +
      '<span class="district-pick-copy"><strong>' + escapeHtml(wonder.name) + '</strong><small>' +
      escapeHtml(status) + '</small></span>' +
      '<span class="district-pick-state">' + (position ? "ON MAP" : "AVAILABLE") + '</span></button>';
  });
  return html + "</div></section>";
}

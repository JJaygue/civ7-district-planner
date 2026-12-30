const ATTRIBUTE_COLORS = {
  Scientific: "#55b9e8", Cultural: "#b79de8", Economic: "#d4af37",
  Diplomatic: "#55d2d2", Expansionist: "#66c36c", Militaristic: "#df6b66",
  Wildcard: "#d4af37"
};

const ASSET_DIRECTORIES = {
  leader: "leaders",
  civilization: "civs",
  wonder: "wonders",
  naturalWonder: "naturalwonders"
};

const ASSET_ALIASES = {
  leader: {
    alexander: "alexander_the_great",
    "ashoka renunciante": "ashoka_world_renouncer",
    "ashoka conquistador": "ashoka_world_conqueror",
    "friedrich baroque": "friedrich_baroque",
    "friedrich oblique": "friedrich_oblique",
    "himiko suma sacerdotisa": "himiko_suma_sacerdotisa",
    "himiko reina de wa": "himiko_reina_de_wa",
    elizabeth: "elizabeth_i",
    "napoleon emperor": "napoleon_emperor",
    "napoleon revolutionary": "napoleon_revolutionary",
    "xerxes achaemenid": "xerxes_the_achaemenid",
    "xerxes king of kings": "xerxes_king_of_kings"
  },
  civilization: {
    babylon: "babylon",
    babylonian: "babylon",
    english: "england",
    gauls: "gallic",
    gallic: "gallic",
    heian: "heian",
    "heian japan": "heian",
    maya: "maya",
    mayan: "maya",
    "meiji japanese": "meiji_japanese",
    norman: null,
    sengoku: "sengoku",
    "sengoku japan": "sengoku"
  },
  wonder: {
    "temple of brihadisvara": "brihadeeswarar_temple",
    "angkor wat eram garden": "angkor_wat"
  },
  naturalWonder: {
    bermuda: "bermuda_triangle",
    generic: "natural_wonder",
    iguazu: "iguazu_falls",
    mapua: "mapua_a_vaea_geysers",
    redwood: "redwood_forest"
  }
};

const normalize = value => String(value || "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[()'’./-]+/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

export function resolveStrategyAsset(kind, name) {
  const directory = ASSET_DIRECTORIES[kind];
  if (!directory) return null;
  const normalizedName = normalize(name);
  const aliases = ASSET_ALIASES[kind] || {};
  if (Object.prototype.hasOwnProperty.call(aliases, normalizedName) && aliases[normalizedName] === null) {
    return null;
  }
  const stem = aliases[normalizedName] || normalizedName.replace(/\s+/g, "_");
  return `assets/${directory}/${stem}.webp`;
}

function emblem(label, color) {
  const initials = String(label).split(/[\s()]+/).filter(Boolean).slice(0, 2)
    .map(word => word[0]).join("").toUpperCase();
  return '<svg class="strategy-emblem" viewBox="0 0 40 40" aria-hidden="true">' +
    '<rect x="2" y="2" width="36" height="36" rx="9" fill="#111820" stroke="' + color + '" stroke-width="1.5"/>' +
    '<circle cx="20" cy="20" r="12" fill="' + color + '" fill-opacity=".16" stroke="' + color + '" stroke-opacity=".7"/>' +
    '<text x="20" y="24" text-anchor="middle" fill="' + color + '" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="800">' + initials + '</text>' +
    '</svg>';
}

export function strategyIcon(kind, name, attributes = []) {
  const color = kind === "leader"
    ? ATTRIBUTE_COLORS[attributes[0]] || "#d4af37"
    : kind === "civilization" ? "#55d2d2" : "#d4af37";
  const asset = resolveStrategyAsset(kind, name);
  if (asset) return '<img class="strategy-icon" src="' + asset + '" width="40" height="40" alt="">';
  return emblem(name, color);
}

export function effectPills(effect) {
  const text = String(effect || "").replace(/^\+/, "+");
  if (!text) return '<span class="effect-pill neutral">Spatial effect</span>';
  const parts = text.match(/[+-]?\d+(?:\.\d+)?\s+[A-Za-z]+/g) || [text];
  return parts.slice(0, 3).map(part => {
    const yieldName = ["Science", "Culture", "Production", "Gold", "Food", "Happiness", "Influence"].find(name =>
      part.toLowerCase().includes(name.toLowerCase()));
    const cls = yieldName ? "effect-" + yieldName.toLowerCase() : "neutral";
    const icon = yieldName
      ? '<img src="assets/icons/' + yieldName.toLowerCase() + '.webp" alt="" width="24" height="24">'
      : "";
    return '<span class="effect-pill ' + cls + '">' + icon + part + '</span>';
  }).join("");
}

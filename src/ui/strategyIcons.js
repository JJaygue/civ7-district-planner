const ATTRIBUTE_COLORS = {
  Scientific: "#55b9e8", Cultural: "#b79de8", Economic: "#d4af37",
  Diplomatic: "#55d2d2", Expansionist: "#66c36c", Militaristic: "#df6b66",
  Wildcard: "#d4af37"
};

const ASSET_FILES = new Set([
  "antiquity.png","exploration.webp","modern_age.webp","wonder.webp","natural_wonder.webp",
  "science.webp","culture.webp","production.webp","gold.webp","food.webp","happiness.webp",
  "influence.webp","quarter.webp","palace.webp","coastal.webp","lake.webp","navigable_river.webp",
  "mountain.webp","desert.webp","fish.webp","resource.webp"
]);

const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();

const resolveAsset = (kind, name) => {
  const target=normalize(name);
  const candidates=[target.replace(/ /g,"_"),target.replace(/ /g,"-"),target.replace(/ /g,"")];
  for(const file of ASSET_FILES){
    const stem=file.replace(/\.(webp|png)$/,"");
    if(candidates.includes(normalize(stem).replace(/ /g,"_"))||normalize(stem)===target)return "assets/"+file;
  }
  return null;
};

function emblem(label, color, kind = "strategy") {
  const initials = String(label).split(/[\s()]+/).filter(Boolean).slice(0, 2)
    .map(word => word[0]).join("").toUpperCase();
  return '<svg class="strategy-emblem" viewBox="0 0 40 40" aria-hidden="true">' +
    '<rect x="2" y="2" width="36" height="36" rx="9" fill="#111820" stroke="'+color+'" stroke-width="1.5"/>' +
    '<circle cx="20" cy="20" r="12" fill="'+color+'" fill-opacity=".16" stroke="'+color+'" stroke-opacity=".7"/>' +
    '<text x="20" y="24" text-anchor="middle" fill="'+color+'" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="800">'+initials+'</text>' +
    '</svg>';
}

export function strategyIcon(kind, name, attributes = []) {
  const color = kind === "leader"
    ? ATTRIBUTE_COLORS[attributes[0]] || "#d4af37"
    : kind === "civilization" ? "#55d2d2" : "#d4af37";
  const asset=resolveAsset(kind,name);
  if(asset)return '<img class="strategy-icon" src="'+asset+'" width="40" height="40" alt="" onerror="this.replaceWith('+JSON.stringify(emblem(name,color,kind))+')">';
  return emblem(name, color, kind);
}

export function effectPills(effect) {
  const text = String(effect || "").replace(/^\+/, "+");
  if (!text) return '<span class="effect-pill neutral">Spatial effect</span>';
  const parts = text.match(/[+-]?\d+(?:\.\d+)?\s+[A-Za-z]+/g) || [text];
  return parts.slice(0, 3).map(part => {
    const yieldName = ["Science","Culture","Production","Gold","Food","Happiness","Influence"].find(name =>
      part.toLowerCase().includes(name.toLowerCase()));
    const cls = yieldName ? "effect-" + yieldName.toLowerCase() : "neutral";
    return '<span class="effect-pill '+cls+'">'+part+'</span>';
  }).join("");
}

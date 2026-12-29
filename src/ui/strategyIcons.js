const ATTRIBUTE_COLORS = {
  Scientific: "#55b9e8", Cultural: "#b79de8", Economic: "#d4af37",
  Diplomatic: "#55d2d2", Expansionist: "#66c36c", Militaristic: "#df6b66",
  Wildcard: "#d4af37"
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

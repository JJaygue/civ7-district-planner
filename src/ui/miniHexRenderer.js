import { hexDistance, hexPolygonPoints } from "../engine/hexGrid.js";
import { HEX_SIZE } from "../data/mapConstants.js";
import { getMinorRiverAutoTile } from "./riverAutoTile.js";
import { NATURAL_WONDER_BY_ID, naturalWonderAsset } from "../data/naturalWonderCatalog.js";
import { specialWonderAsset } from "./plannerTools.js";

let miniHexInstance = 0;

export function renderMiniHex({
  q,
  r,
  tile,
  size = 48,
  age,
  prefix = "mini",
  BUILDING_BY_NAME,
  buildingAgeStatus,
  iconUrl,
  fallbackSvg,
  getIsCapital,
  selected = false,
  outside = false
}) {
  miniHexInstance += 1;
  const clipId = `mini-hex-${prefix}-${miniHexInstance}`;
  const scale = size / (HEX_SIZE * 2);
  const points = hexPolygonPoints(0, 0, size / 2);
  const safeEscape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const fallback = fallbackSvg ? fallbackSvg : () => "";
  const isCenter = q === 0 && r === 0;
  const riverAutoTile = tile?.type === "minor_river" ? getMinorRiverAutoTile(q, r, () => {
    // The neighbor lookup is supplied through tile context by callers when needed.
    return null;
  }) : null;

  if (outside) {
    return `<div class="mini-hex-out" style="--mini-size:${size}px" aria-label="Outside board"><span>OUT</span></div>`;
  }

  let terrainAsset = "";
  let rotation = "";
  if (tile?.type === "mountain") terrainAsset = "assets/terrain/mountain.webp";
  else if (tile?.type === "coast") terrainAsset = "assets/terrain/coastal.webp";
  else if (tile?.type === "lake") terrainAsset = "assets/terrain/lake.webp";
  else if (tile?.type === "river") terrainAsset = "assets/terrain/navigable_river.webp";
  else if (tile?.type === "minor_river") {
    // River rotation needs the real settlement lookup; the inspector passes a resolved asset.
    terrainAsset = tile._miniRiverAsset || "assets/terrain/river_line.webp";
    rotation = tile._miniRiverAngle != null ? ` transform="rotate(${Number(tile._miniRiverAngle)} 0 0)"` : "";
  } else if (tile?.type === "rough") terrainAsset = "assets/terrain/rough.webp";
  else if (tile?.type === "vegetation") terrainAsset = "assets/terrain/redwood_forest.webp";

  let content = "";
  const individualBuildings = tile?.buildings?.filter(Boolean) || [];
  if (isCenter) {
    const centerAsset = getIsCapital ? "assets/buildings/palace.webp" : "assets/buildings/city_hall.webp";
    content += `<image href="${safeEscape(centerAsset)}" preserveAspectRatio="xMidYMid meet" x="${-size * .36}" y="${-size * .28}" width="${size * .72}" height="${size * .72}" clip-path="url(#${clipId})"></image>`;
  }
  if (tile?.type === "wonder") {
    const asset = naturalWonderAsset(tile.naturalWonderId);
    content += `<image href="${safeEscape(asset)}" preserveAspectRatio="xMidYMid meet" x="${-size * .34}" y="${-size * .34}" width="${size * .68}" height="${size * .68}" clip-path="url(#${clipId})"></image>`;
  } else if (tile?.isWonder) {
    content += `<polygon points="0,${-size * .24} ${size * .28},${size * .18} ${-size * .28},${size * .18}" fill="#c9a65b" stroke="#f5dfa0" stroke-width="1"></polygon>`;
    content += `<image href="${safeEscape(specialWonderAsset(tile.wonderId))}" preserveAspectRatio="xMidYMid meet" x="${-size * .34}" y="${-size * .34}" width="${size * .68}" height="${size * .68}" clip-path="url(#${clipId})"></image>`;
  } else if (individualBuildings.length) {
    const iconSize = individualBuildings.length === 2 ? size * .48 : size * .66;
    individualBuildings.slice(0, 2).forEach((record, index) => {
      const building = BUILDING_BY_NAME?.get(record.name);
      if (!building) return;
      const cx = individualBuildings.length === 2 ? (index === 0 ? -size * .22 : size * .22) : 0;
      const status = buildingAgeStatus ? buildingAgeStatus(record, age) : "current";
      const fallbackUrl = fallback(building);
      content += `<image href="${safeEscape(iconUrl(building))}" ${fallbackUrl ? `onerror="this.onerror=null;this.setAttribute('href','${safeEscape(fallbackUrl)}')" ` : ""}preserveAspectRatio="xMidYMid meet" x="${cx - iconSize / 2}" y="${-iconSize / 2}" width="${iconSize}" height="${iconSize}" opacity="${status === "obsolete" ? ".58" : "1"}" clip-path="url(#${clipId})"></image>`;
    });
  } else if (tile?.hasResource) {
    const resourceAsset = tile.resourceType === "fish" ? "assets/resources/fish.webp" : "assets/resources/resource.webp";
    content += `<image href="${resourceAsset}" preserveAspectRatio="xMidYMid meet" x="${-size * .27}" y="${-size * .25}" width="${size * .54}" height="${size * .54}" clip-path="url(#${clipId})"></image>`;
  }

  const fill = isCenter ? "#43341b"
    : tile?.isWonder ? "#3d3017"
    : tile?.buildings?.length ? "#1d352e"
    : tile?.type === "mountain" ? "#2a3542"
    : tile?.type === "wonder" ? "#223447"
    : tile?.type === "coast" ? "#132b3d"
    : tile?.type === "lake" ? "#145e6c"
    : tile?.type === "river" ? "#163b4a"
    : tile?.type === "minor_river" ? "#163034"
    : tile?.type === "rough" ? "#2c2620"
    : tile?.type === "vegetation" ? "#162b1f"
    : tile?.hasResource ? "#362d1b"
    : "#131a23";

  const fullSize = size * 1.03;
  const terrain = terrainAsset ? `<image href="${safeEscape(terrainAsset)}" preserveAspectRatio="xMidYMid slice" x="${-fullSize / 2}" y="${-fullSize / 2}" width="${fullSize}" height="${fullSize}"${rotation} clip-path="url(#${clipId})"></image>` : "";
  const stateClass = selected ? " is-selected" : isCenter ? " is-capital" : tile?.buildings?.length ? " is-active" : "";

  return `<svg class="mini-hex-svg${stateClass}" viewBox="${-size / 2} ${-size / 2} ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Tile ${q}, ${r}" style="--mini-scale:${scale}">
    <defs><clipPath id="${clipId}"><polygon points="${points}"></polygon></clipPath></defs>
    <polygon class="mini-hex-fill" points="${points}" fill="${fill}"></polygon>
    ${terrain}
    ${content}
    <polygon class="mini-hex-border${stateClass}" points="${points}"></polygon>
    <text class="mini-hex-coord" x="0" y="${size * .31}">(${q},${r})</text>
  </svg>`;
}

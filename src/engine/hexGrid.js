import {
  BUILD_RADIUS,
  HEX_DIRS,
  HEX_RADIUS,
  HEX_SIZE
} from "../data/mapConstants.js";

export function hexKey(q, r) {
  return `${q},${r}`;
}

export function parseHexKey(key) {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

export function hexDistance(q1, r1, q2, r2) {
  const dq = q1 - q2;
  const dr = r1 - r2;
  const ds = -q1 - r1 + q2 + r2;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}

export function getHexNeighbors(q, r) {
  return HEX_DIRS
    .map(direction => ({ q: q + direction.q, r: r + direction.r }))
    .filter(neighbor => hexDistance(0, 0, neighbor.q, neighbor.r) <= HEX_RADIUS);
}

export function axialToPixel(q, r, size = HEX_SIZE) {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r };
}

export function hexPolygonPoints(cx, cy, size = HEX_SIZE) {
  const points = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = Math.PI / 180 * (60 * index - 30);
    points.push(
      `${(cx + size * Math.cos(angle)).toFixed(1)},${(cy + size * Math.sin(angle)).toFixed(1)}`
    );
  }
  return points.join(" ");
}

export function allHexCoords() {
  const coordinates = [];
  for (let q = -HEX_RADIUS; q <= HEX_RADIUS; q += 1) {
    const firstR = Math.max(-HEX_RADIUS, -q - HEX_RADIUS);
    const lastR = Math.min(HEX_RADIUS, -q + HEX_RADIUS);
    for (let r = firstR; r <= lastR; r += 1) coordinates.push({ q, r });
  }
  return coordinates;
}

export function isUrbanConnectorTile(tile) {
  return Boolean(tile && (
    tile.type === "center" || tile.buildings?.length || tile.isWonder
  ));
}

export function connectedUrbanTileKeys(tiles) {
  const connected = new Set(["0,0"]);
  const queue = [{ q: 0, r: 0 }];
  for (let index = 0; index < queue.length; index += 1) {
    for (const neighbor of getHexNeighbors(queue[index].q, queue[index].r)) {
      const key = hexKey(neighbor.q, neighbor.r);
      if (connected.has(key) || !isUrbanConnectorTile(tiles[key])) continue;
      connected.add(key);
      queue.push(neighbor);
    }
  }
  return connected;
}

export function isConnectedUrbanPlacement(q, r, connected, tiles) {
  const key = hexKey(q, r);
  return connected.has(key) || getHexNeighbors(q, r)
    .some(neighbor => connected.has(hexKey(neighbor.q, neighbor.r)));
}

export function allUrbanConnectorsConnected(tiles) {
  const connected = connectedUrbanTileKeys(tiles);
  return Object.entries(tiles).every(([key, tile]) =>
    !isUrbanConnectorTile(tile) || connected.has(key)
  );
}

export { BUILD_RADIUS };

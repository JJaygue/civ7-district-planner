const DIRECTIONS = Object.freeze([
  { q: 1, r: 0, angle: 0 },
  { q: 1, r: -1, angle: 300 },
  { q: 0, r: -1, angle: 240 },
  { q: -1, r: 0, angle: 180 },
  { q: -1, r: 1, angle: 120 },
  { q: 0, r: 1, angle: 60 }
]);
const LINE_AXIS_ANGLES = [0, 60, 120];
const BRANCH_DIRECTIONS = [0, 3, 4];

export const RIVER_BASE_ANGLES = Object.freeze({
  line: 0,
  branch: 0,
  intoNavigable: 60
});

function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

function directionIndices(getTileData, q, r, type) {
  return DIRECTIONS.flatMap((direction, index) =>
    getTileData(q + direction.q, r + direction.r)?.type === type ? [index] : []
  );
}

function lineRotation(indices) {
  if (indices.length === 0) return normalizeAngle(-RIVER_BASE_ANGLES.line);
  const bestAxis = LINE_AXIS_ANGLES.reduce((best, angle) => {
    const radians = angle * Math.PI / 180;
    const score = indices.reduce((total, index) => {
      const neighborRadians = DIRECTIONS[index].angle * Math.PI / 180;
      return total + Math.abs(Math.cos(neighborRadians - radians));
    }, 0);
    return score > best.score ? { angle, score } : best;
  }, { angle: LINE_AXIS_ANGLES[0], score: -Infinity }).angle;
  return normalizeAngle(bestAxis - RIVER_BASE_ANGLES.line);
}

function branchRotation(indices) {
  const bestShift = Array.from({ length: 6 }, (_, shift) => {
    const branches = new Set(BRANCH_DIRECTIONS.map(index => (index + shift) % 6));
    return {
      shift,
      score: indices.reduce((total, index) => total + Number(branches.has(index)), 0)
    };
  }).reduce((best, candidate) => candidate.score > best.score ? candidate : best);
  return normalizeAngle(bestShift.shift * 60 - RIVER_BASE_ANGLES.branch);
}

export function getMinorRiverAutoTile(q, r, getTileData) {
  if (typeof getTileData !== "function") {
    throw new TypeError("getMinorRiverAutoTile requires a tile lookup function.");
  }
  if (getTileData(q, r)?.type !== "minor_river") return null;

  const navigableDirections = directionIndices(getTileData, q, r, "river");
  if (navigableDirections.length > 0) {
    const direction = DIRECTIONS[navigableDirections[0]];
    return {
      variant: "intoNavigable",
      asset: "assets/terrain/river_into_navigable.webp",
      angle: normalizeAngle(direction.angle - RIVER_BASE_ANGLES.intoNavigable)
    };
  }

  const minorRiverDirections = directionIndices(getTileData, q, r, "minor_river");
  if (minorRiverDirections.length >= 3) {
    return {
      variant: "branch",
      asset: "assets/terrain/river_branch.webp",
      angle: branchRotation(minorRiverDirections)
    };
  }

  return {
    variant: "line",
    asset: "assets/terrain/river_line.webp",
    angle: lineRotation(minorRiverDirections)
  };
}

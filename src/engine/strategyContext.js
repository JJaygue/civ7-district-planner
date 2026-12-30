import { YIELD_KEYS } from "../data/mapConstants.js";
import {
  CIVILIZATIONS,
  DEFAULT_STRATEGY_STATE,
  STRATEGY_ATTRIBUTE_WEIGHTS,
  STRATEGY_BUILT_WONDERS,
  STRATEGY_CIVILIZATION_RULES,
  STRATEGY_LEADERS,
  STRATEGY_NATURAL_WONDERS,
  STRATEGY_OPTIONS
} from "../data/strategyCatalog.js";
import { NATURAL_WONDER_BY_ID } from "../data/naturalWonderCatalog.js";

export function mergePlacedWondersIntoStrategy(strategyState, tiles) {
  const validWonders = new Set(STRATEGY_BUILT_WONDERS.map(wonder => wonder.id));
  const placedWonders = Object.values(tiles && typeof tiles === "object" ? tiles : {})
    .filter(tile => tile && tile.isWonder && validWonders.has(tile.wonderId))
    .map(tile => tile.wonderId);
  return {
    ...strategyState,
    builtWonders: [...new Set([
      ...(Array.isArray(strategyState?.builtWonders) ? strategyState.builtWonders : []),
      ...placedWonders
    ])]
  };
}

export function listPlacedNaturalWonders(tiles) {
  const placed = new Map();
  Object.entries(tiles && typeof tiles === "object" ? tiles : {}).forEach(([key, tile]) => {
    if (!tile || tile.type !== "wonder" || !NATURAL_WONDER_BY_ID.has(tile.naturalWonderId)) return;
    const wonder = NATURAL_WONDER_BY_ID.get(tile.naturalWonderId);
    const coordinates = key.match(/^(-?\d+),(-?\d+)$/);
    if (wonder.strategyWonder && coordinates && !placed.has(wonder.strategyWonder)) {
      placed.set(wonder.strategyWonder, {
        id: wonder.strategyWonder,
        naturalWonderId: wonder.id,
        name: wonder.name,
        q: Number(coordinates[1]),
        r: Number(coordinates[2])
      });
    }
  });
  return [...placed.values()];
}

export function mergePlacedNaturalWondersIntoStrategy(strategyState, tiles) {
  return {
    ...strategyState,
    placedNaturalWonders: listPlacedNaturalWonders(tiles).map(wonder => wonder.id)
  };
}

function mergeStrategyEffect(context, effect) {
  if (!effect) return;
  for (const [yieldName, multiplier] of Object.entries(effect.yieldWeights || {})) {
    if (YIELD_KEYS.includes(yieldName)) context.yieldWeights[yieldName] *= multiplier;
  }
  for (const key of ["extraAdj", "disabledAdj", "selfTileBonus", "palaceBonus", "quarterBonus"]) {
    for (const rule of effect[key] || []) {
      context[key].push({
        ...rule,
        ...(rule.yields ? { yields: { ...rule.yields } } : {})
      });
    }
  }
  context.specialistConcentration += effect.specialistConcentration || 0;
  context.overbuildIncentive += effect.overbuildIncentive || 0;
  context.coastalSpecialist ||= Boolean(effect.coastalSpecialist);
  context.mountainSpecialist ||= Boolean(effect.mountainSpecialist);
  context.mountainWonder ||= Boolean(effect.mountainWonder);
  context.capitalSpecialistConcentration += effect.capitalSpecialistConcentration || 0;
}

export function buildStrategyContext(strategyState = DEFAULT_STRATEGY_STATE) {
  const context = {
    yieldWeights: Object.fromEntries(YIELD_KEYS.map(yieldName => [yieldName, 1])),
    extraAdj: [],
    disabledAdj: [],
    selfTileBonus: [],
    palaceBonus: [],
    quarterBonus: [],
    specialistConcentration: 0,
    overbuildIncentive: 0,
    coastalSpecialist: false,
    mountainSpecialist: false,
    mountainWonder: false,
    isCapital: strategyState?.isCapital !== false,
    capitalSpecialistConcentration: 0
  };
  const leader = STRATEGY_LEADERS.find(item => item.name === strategyState?.leader);
  if (leader) {
    for (const attribute of leader.attributes) {
      for (const [yieldName, multiplier] of Object.entries(STRATEGY_ATTRIBUTE_WEIGHTS[attribute] || {})) {
        context.yieldWeights[yieldName] *= multiplier;
      }
    }
    mergeStrategyEffect(context, leader);
  }
  mergeStrategyEffect(context, STRATEGY_CIVILIZATION_RULES[strategyState?.civilization]);
  const selectedOptions = new Set(Array.isArray(strategyState?.options) ? strategyState.options : []);
  STRATEGY_OPTIONS.filter(option => selectedOptions.has(option.id))
    .forEach(option => mergeStrategyEffect(context, option));
  const selectedWonders = new Set(Array.isArray(strategyState?.builtWonders) ? strategyState.builtWonders : []);
  STRATEGY_BUILT_WONDERS.filter(wonder => selectedWonders.has(wonder.id))
    .forEach(wonder => mergeStrategyEffect(context, wonder));
  const naturalWonders = new Set([
    strategyState?.naturalWonder,
    ...(Array.isArray(strategyState?.placedNaturalWonders) ? strategyState.placedNaturalWonders : [])
  ]);
  naturalWonders.forEach(name => mergeStrategyEffect(context, STRATEGY_NATURAL_WONDERS[name] || {}));
  const focus = strategyState?.focus;
  if (YIELD_KEYS.includes(focus)) context.yieldWeights[focus] *= 1.25;
  if (focus === "HappinessInfluence") {
    context.yieldWeights.Happiness *= 1.25;
    context.yieldWeights.Influence *= 1.25;
  }
  context.specialistConcentration += Math.max(0, Math.min(3, Number(strategyState?.specialistLevel) || 0));
  if (context.isCapital) context.specialistConcentration += context.capitalSpecialistConcentration;
  else context.capitalSpecialistConcentration = 0;
  return context;
}

export function normalizeStrategyState(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const validOptions = new Set(STRATEGY_OPTIONS.map(option => option.id));
  const validWonders = new Set(STRATEGY_BUILT_WONDERS.map(wonder => wonder.id));
  const validFocuses = new Set(["balanced", ...YIELD_KEYS, "HappinessInfluence"]);
  return {
    leader: STRATEGY_LEADERS.some(item => item.name === source.leader) ? source.leader : "",
    civilization: Object.values(CIVILIZATIONS).flat().includes(source.civilization)
      ? source.civilization
      : "",
    focus: validFocuses.has(source.focus) ? source.focus : "balanced",
    options: [...new Set(Array.isArray(source.options)
      ? source.options.filter(id => validOptions.has(id))
      : [])],
    builtWonders: [...new Set(Array.isArray(source.builtWonders)
      ? source.builtWonders.filter(id => validWonders.has(id))
      : [])],
    naturalWonder: Object.prototype.hasOwnProperty.call(STRATEGY_NATURAL_WONDERS, source.naturalWonder)
      ? source.naturalWonder
      : "generic",
    specialistLevel: Math.max(0, Math.min(3, Number(source.specialistLevel) || 0))
  };
}

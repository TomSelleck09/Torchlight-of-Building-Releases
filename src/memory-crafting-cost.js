// Hero memory crafting cost, Epic and Ultimate (user request 2026-12-03; research/hero-memory-crafting-2026-12-03.md). Pure: the
// Hero Memory Craft cost box (src/hero-memory-cost-panel.js) reads it; no planner figure, stored state or build code does.
//
// From a dropped base memory (a price input: fixed affixes cannot be crafted) the plan is: enhance from the table's starting level
// (Lv 1) to the target level (40, or 50 on Ultimate), then reconstruct the random slots until each wanted random affix sits at its
// tier or better. Enhancement is deterministic (config_hero_item_enhance). A Reconstruction draws one (family, tier) row by weight
// from every row the rarity and item level allow, the memory's own affixes counted (observed; src/data/heroes/memory-crafting-ss14.js).
// The draw does not depend on the slots' contents, so the optimal two-target method is "keep whichever target lands first, then roll
// the other slot for the remaining one". The Lv 20 and Lv 40 slot unlocks give each slot a free first roll, read as the same draw
// (inferred; option freeFirstRolls).

import {
  MEMORY_ENHANCE, MEMORY_LIGHT_FAMILY_PATTERNS, MEMORY_RANDOM_WEIGHTS, MEMORY_RECONSTRUCT, MEMORY_SCRAP, MEMORY_THREAD_EPIC,
} from "./data/heroes/memory-crafting-ss14.js";

/** The stored rarity keys the box covers: `legendary` (the game's Epic) and `ultimate`. Stored `epic` is the game's Rare. */
export const MEMORY_COST_RARITIES = Object.freeze(["legendary", "ultimate"]);

export const memoryCostCovers = (rarity) => MEMORY_COST_RARITIES.includes(rarity);

/** The enhancement targets the rarity offers: Epic 40, Ultimate 40 or 50. */
export const enhancementTargets = (rarity) => (rarity === "ultimate" ? [40, 50] : rarity === "legendary" ? [40] : []);

/** "light" or "heavy" by the family's text (the planner's random affix family label). */
export const familyWeightClass = (family) => (MEMORY_LIGHT_FAMILY_PATTERNS.some((pattern) => pattern.test(String(family || "").split(" · ")[0].trim())) ? "light" : "heavy");

/** The tiers a reconstruct may roll for the rarity at the item level (the reroll table's band). */
export function allowedTiers(rarity, itemLevel = 86) {
  const bands = MEMORY_RECONSTRUCT[rarity]?.bands || [];
  const band = bands.find((entry) => itemLevel >= entry.itemLevel[0] && itemLevel <= entry.itemLevel[1]) || bands[bands.length - 1];
  return band ? Object.keys(band.tiers).map(Number).sort((a, b) => a - b) : [];
}

/** The pool's total row weight: every (family, tier) row the rarity and item level allow. */
export function poolWeight(rarity, itemLevel = 86, counts = { light: 8, heavy: 28 }) {
  return allowedTiers(rarity, itemLevel).reduce((sum, tier) => sum + counts.light * MEMORY_RANDOM_WEIGHTS.light[tier] + counts.heavy * MEMORY_RANDOM_WEIGHTS.heavy[tier], 0);
}

/** One row's chance per reconstruct (the game's Affix Details Probability). 0 when the tier is not allowed. */
export function rowChance(weightClass, tier, rarity, itemLevel = 86) {
  if (!allowedTiers(rarity, itemLevel).includes(tier)) return 0;
  return MEMORY_RANDOM_WEIGHTS[weightClass][tier] / poolWeight(rarity, itemLevel);
}

/** The chance per reconstruct that a family lands at `tier` or better. */
export function targetChance(weightClass, tier, rarity, itemLevel = 86) {
  return allowedTiers(rarity, itemLevel).filter((entry) => entry <= tier).reduce((sum, entry) => sum + rowChance(weightClass, entry, rarity, itemLevel), 0);
}

/** Materials and steps from `from` to `to`: { scrap, thread, steps, randomSlots, traitLevels }. */
export function enhancementCost(rarity, to, from = MEMORY_ENHANCE[rarity]?.startLevel ?? 1) {
  const table = MEMORY_ENHANCE[rarity];
  if (!table) return null;
  const target = Math.min(table.maxLevel, Math.max(from, to));
  let scrap = 0, thread = 0;
  for (let level = from; level < target; level += 1) {
    const step = table.steps[level - table.startLevel];
    if (Array.isArray(step)) { scrap += step[0]; thread += step[1]; } else scrap += step;
  }
  return {
    from, to: target, steps: target - from, scrap, thread,
    randomSlots: table.randomAffixSlotAt.filter((level) => level > from && level <= target),
    traitLevels: table.traitLevelAt.filter((level) => level > from && level <= target),
  };
}

/**
 * Expected reconstructs for up to two targets with per-roll chances `chances` ([p] or [pA, pB]), two random slots. With
 * freeFirstRolls each slot starts from one free draw. Returns { total, first, second }: `first` the rolls until a target lands
 * (two targets) or the target lands (one), `second` the rolls for the remaining target.
 */
export function expectedReconstructs(chances, { freeFirstRolls = true } = {}) {
  const list = chances.filter((p) => p >= 0);
  if (list.length === 0) return { total: 0, first: 0, second: 0 };
  if (list.some((p) => !(p > 0))) return { total: Infinity, first: Infinity, second: Infinity };
  if (list.length === 1) {
    const [p] = list;
    const start = freeFirstRolls ? (1 - p) ** 2 : 1; // the chance neither free roll lands it
    return { total: start / p, first: start / p, second: 0 };
  }
  const [a, b] = list;
  // From no target held: the first landing is A with a / (a + b), then the other slot rolls for B (1 / b), and the same for B.
  const none = { first: 1 / (a + b), second: (a / (a + b)) / b + (b / (a + b)) / a };
  if (!freeFirstRolls) return { total: none.first + none.second, first: none.first, second: none.second };
  // Each free roll: A with a, B with b, neither with 1 - a - b (no exclusion, so a slot may repeat the other's family).
  const n = 1 - a - b;
  const pOnlyA = a * a + 2 * a * n; // A held, B not
  const pOnlyB = b * b + 2 * b * n;
  const pNone = n * n;
  const first = pNone * none.first;
  const second = pNone * none.second + pOnlyA / b + pOnlyB / a;
  return { total: first + second, first, second };
}

/**
 * The plan. memory: { type, rarity, itemLevel?, targetLevel, targets: [{ family, tier, label }] (at most 2) }.
 * prices: { [5140]: fe, [5144]: fe }, baseMemoryCost: fe or null. Returns { ok, message?, enhancement, reconstruct, materials,
 * totals, unpriced, steps }.
 */
export function memoryCraftingCostPlan(memory, { prices = {}, baseMemoryCost = null, freeFirstRolls = true } = {}) {
  const rarity = memory?.rarity;
  if (!memoryCostCovers(rarity)) return { ok: false, message: "rarity" };
  const itemLevel = Number.isFinite(memory.itemLevel) ? memory.itemLevel : 86;
  const targetsOffered = enhancementTargets(rarity);
  const targetLevel = targetsOffered.includes(memory.targetLevel) ? memory.targetLevel : targetsOffered[targetsOffered.length - 1];
  const targets = (memory.targets || []).filter((entry) => entry?.family).slice(0, 2).map((entry) => {
    const weightClass = familyWeightClass(entry.family);
    const tier = Number(entry.tier);
    const allowed = allowedTiers(rarity, itemLevel).includes(tier);
    return { ...entry, tier, weightClass, allowed, chance: allowed ? targetChance(weightClass, tier, rarity, itemLevel) : 0 };
  });
  if (targets.some((entry) => !entry.allowed)) return { ok: false, message: "tier", targets };
  if (targets.length === 2 && targets[0].family === targets[1].family) return { ok: false, message: "same", targets };
  const enhancement = enhancementCost(rarity, targetLevel);
  const rolls = expectedReconstructs(targets.map((entry) => entry.chance), { freeFirstRolls });
  const perRoll = MEMORY_RECONSTRUCT[rarity].cost;
  const resources = {
    [MEMORY_SCRAP]: enhancement.scrap + rolls.total * (perRoll[MEMORY_SCRAP] || 0),
    [MEMORY_THREAD_EPIC]: enhancement.thread + rolls.total * (perRoll[MEMORY_THREAD_EPIC] || 0),
  };
  const priced = (id) => Number.isFinite(Number(prices[String(id)])) && prices[String(id)] !== "" && prices[String(id)] != null;
  const unpriced = [MEMORY_SCRAP, MEMORY_THREAD_EPIC].filter((id) => resources[id] > 0 && !priced(id));
  const fe = (id) => (priced(id) ? resources[id] * Number(prices[String(id)]) : 0);
  const base = Number.isFinite(Number(baseMemoryCost)) && baseMemoryCost !== "" && baseMemoryCost != null ? Number(baseMemoryCost) : 0;
  const materialsFe = fe(MEMORY_SCRAP) + fe(MEMORY_THREAD_EPIC);
  const stepFe = (scrap, thread) => (priced(MEMORY_SCRAP) ? scrap * Number(prices[String(MEMORY_SCRAP)]) : 0) + (priced(MEMORY_THREAD_EPIC) ? thread * Number(prices[String(MEMORY_THREAD_EPIC)]) : 0);
  const steps = [{ kind: "enhance", to: targetLevel, scrap: enhancement.scrap, thread: enhancement.thread, fe: stepFe(enhancement.scrap, enhancement.thread) }];
  const rollStep = (kind, tries, extra) => ({ kind, tries, scrap: tries * perRoll[MEMORY_SCRAP], thread: tries * perRoll[MEMORY_THREAD_EPIC], fe: stepFe(tries * perRoll[MEMORY_SCRAP], tries * perRoll[MEMORY_THREAD_EPIC]), ...extra });
  if (targets.length === 1) steps.push(rollStep("reconstruct", rolls.total, { targets }));
  if (targets.length === 2) {
    steps.push(rollStep("either", rolls.first, { targets }));
    steps.push(rollStep("remaining", rolls.second, { targets }));
  }
  return {
    ok: true, rarity, itemLevel, targetLevel, targets, enhancement, reconstruct: { ...rolls, perRoll },
    materials: resources, unpriced, baseMemoryCost: base, baseMissing: !(base > 0) && baseMemoryCost == null,
    totals: { materialsFe, fe: base + materialsFe }, steps,
  };
}

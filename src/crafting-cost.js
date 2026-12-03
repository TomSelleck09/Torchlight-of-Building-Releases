// Expected crafting cost of one non-legendary item (Craft at the Arms Dealer), pure. Reads the season's crafting tables
// (src/data/gear/crafting-ss14.js), the craft catalog's per-item-type pools (src/data/gear/craft-affixes-ss13.generated.js: families,
// library, tiers with craft level and weight) and per-resource prices in Flame Elementium (FE = 1). The UI is not part of this file.
// Research: research/gear-crafting-costs-2026-12-03.md.
//
// The odds of one attempt (CRAFTING_SS14.oddsModel): TIER FIRST, settled 2026-12-03 in game (research note §0). It reproduces the
// game's own Affix Details "Probability" column to the shown digit (item level 86: Base Wilt 3.33 / 8.56 / 0.61%, Reaping Duration
// 3.33 / 9.34 / 11.99%; item level 100: Reaps 1.00 / 3.33 / 5.49 / 5.35 / 4.76 / 1.01%) and the user's tally (15 of 15 Basic crafts
// T3 or better at 86-99). One function (attemptOutcomes) gives the outcome distribution, by option `oddsModel`:
// - "tierFirst" (the default; tierFirstDraw): walk the Craft band row's tiers best first. A T1 / T2 "chance" entry is a chance per
//   family: each live family holding that tier gets value / 10,000 of what is left (so every family's T1 is 3.33% at 86-99, whatever
//   the pool's size); a T3-T7 "weight" entry takes value / 10,000 of what is left for the whole tier, split among its holders by row
//   weight (at 86-99 T3 is 10000, so T4-T7 never roll). T1 at 100+ uses the row's FakeSuceessT1, 100 / 500 per 10,000, as the game's
//   Probability column does (user decision 2026-12-03; option `useShownT1: false` rolls with the table's 94 / 479 instead). A tier no live family holds takes nothing, and what is left at
//   the end is not redistributed (Q2, settled 2026-12-03 by the game's column: Combo Damage Enhancement reads 5.00 / 14.00% with
//   Reaping Recovery Speed, the only T3 holder, out of the pool, and the Craft panel shows "Success Rate: 76.00%" there, the summed
//   outcome probability: observed). Such a roll is a failed craft: it spends the roll's materials and leaves a Blemish in the slot
//   (sourced, the game's Success rate tooltip: "the gear will have a Blemish, which occupies an affix slot"): the slot's previous
//   affix is gone, the slot holds no family until a later craft replaces the Blemish. craftSuccessRate gives the rate; the blocking
//   solver puts the Blemish in the slot's empty class.
// - "affixFirst" (rejected by the in-game evidence; kept for comparison): the affix family first, by its weight in the pool (the sum
//   of its eligible tiers' config_modifier weights, as the Affix List shows it), then the tier from that family's own tiers by their
//   weights. Option `itemLevelTierAdjust` is a provisional guess for the band's T1 / T2 values under this reading only.
// Auto Craft with a Target Tier (the Craft screen's option) rolls the same slot until the family reaches that tier or better, at the
// same cost per roll: the plain method's expected cost.
// Both: the tiers the item level allows (proven); a family already on the item cannot roll again in another slot (user-confirmed in
// game 2026-12-03; a rule, no switch); the slot being replaced does not block its own family. At most 2 Advanced and 2 Ultimate
// affixes per item, any slots (user-confirmed 2026-12-03, the manual's 2002020123).
//
// Two methods. The plain method crafts each target in its own slot, in the stored order, until it lands (geometric: E = 1 / p). The
// optimised method is a Markov decision process over the item's slot contents (src/crafting-blocking.js), solved exactly: it may
// keep a non-target affix in another slot of the same side as a blocker (its family leaves the pool, so the target's share grows)
// and overwrite it later, it keeps whichever target lands first, it honours the caps (a kept Advanced / Ultimate blocker counts), and
// it picks the item level band. Crafting never ruins an item (a roll only replaces its slot), so there is no abandon branch. With
// `order` (the panel's picked order) it works on the targets in that order; a target that lands early is kept. A result below the
// target tier is not the target (Craft has no "keep and improve" step). T0 is a T1 then Affix Upgrade at 30% per attempt (a failure
// keeps the T1; Q8).

import { CRAFTING_SS14 } from "./data/gear/crafting-ss14.js";
import { craftAffixesSs13 } from "./data/gear/craft-affixes-ss13.generated.js";
import { craftTierEligibility } from "./affix-tier-eligibility.js";
import { solveCraftPlan } from "./crafting-blocking.js";

export const FLAME_ELEMENTIUM = 100300;
const FLAME_SAND = 100200;
const FLAME_RESIDUE = 100400;
const FE_BOUND = 101300;
const CRAFT_TIERS = [1, 2, 3, 4, 5, 6, 7];

export const DEFAULT_CRAFTING_OPTIONS = Object.freeze({
  // The optimised method blocks pools (src/crafting-blocking.js). false: the older chain plan (pools as sets, no blockers), kept for
  // comparison and the hand-checked figures of tests/crafting-cost.test.js.
  blocking: true,
  // The optimised method's target order: null (any order: the optimal plan) or the targets' slot indexes (0-5) in the order to work
  // on them (the panel's picked order). A target that lands early is kept (user decision 2026-12-03).
  order: null,
  // Provisional, off, affix-first only (the role of the band's T1 / T2 values under that draw is unproven): scale a family's T1 / T2 row
  // weights by the band's T1 / T2 value over the item level 100 row's (86-99: T1 x333/94, T2 x1167/350; 100+: x1).
  itemLevelTierAdjust: false,
  // The odds of one attempt (research note §0): "tierFirst" (settled 2026-12-03 in game: the Craft band row's tiers best first, T1 /
  // T2 a chance per family, T3-T7 a share of the rest per tier) | "affixFirst" (the rejected alternative: the family by its tier-sum weight,
  // then its tier).
  oddsModel: "tierFirst",
  // T1 at 100+: the row's FakeSuceessT1, 100 / 500 per 10,000, which the game's Affix Details Probability column uses (true, the default:
  // user decision 2026-12-03), or the table's own 94 / 479 (false; the alternative). Research note §0.
  useShownT1: true,
  // Factor on Craft costs while an Ultimate affix is on the item (another slot). Observed 1 in game 2026-12-03 (an Ultimate Replace on
  // an item level 100 Scepter holding Ailment Damage Enhancement in another slot cost 30 FE + 1 Ultimate Ember, the base cost); the
  // warning's "following Ultimate Affixes" may name only some affixes (Q4), so the factor stays adjustable (an older dev blog's 2).
  ultimateSurcharge: 1,
  surchargeCountsReplacedSlot: false, // Q4: does the Ultimate affix in the slot being replaced trigger the surcharge?
  upgradeCraftedAffixes: true, // Q8: can a crafted T1 be upgraded to T0?
  upgradeRemovesAffix: false, // Q8: the table's removal rule is 0; the help text says another affix goes
  fuelShop: true, // FE can be bought for 300 Flame Sand (bound FE, 1,000 purchases), Flame Sand for 100 Flame Residue
  energyPercent: null, // optional Empower target: the Energy roll's percentile (1-100) of the item's range
  candidateItemLevels: [75, 85, 99, 100], // the optimised method also tries these (each band's top level)
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Item basics

/** The config_item_base type code of an item type name (the catalog's key, the crafter's `base`), or null. */
export function typeCodeForBase(base, data = CRAFTING_SS14) {
  const entry = Object.entries(data.typeCodes).find(([, name]) => name === base);
  return entry ? Number(entry[0]) : null;
}

/** "1H" (one-handed weapons, armour, shields, jewellery) or "2H" as the Craft rows split them, or null for an unknown type. */
export function handsForBase(base, data = CRAFTING_SS14) {
  const code = typeCodeForBase(base, data);
  if (code === null) return null;
  return data.twoHandedTypeCodes.includes(code) ? "2H" : "1H";
}

const inRange = (range, level) => range[0] <= level && level <= range[1];

/** The Craft band of a pool at an item level: { library, itemLevel, cost, tierTable, offered }, or null when there is none. */
export function craftBandFor(library, itemLevel, hands, data = CRAFTING_SS14) {
  const band = data.craftBands.find((entry) => entry.library === library && inRange(entry.itemLevel, itemLevel));
  if (!band || band.offered === false) return null;
  return { library, itemLevel: band.itemLevel, cost: hands === "2H" ? band.cost2H : band.cost1H, tierTable: data.tierTables[band.tierTable], tierTableKey: band.tierTable, shownT1Chance: band.shownT1Chance ?? null };
}

/** The Affix Upgrade row of a pool (T1 -> T0), or null. */
export function affixUpgradeFor(library, itemLevel, hands, data = CRAFTING_SS14) {
  const row = data.affixUpgrade.find((entry) => entry.library === library && inRange(entry.itemLevel, itemLevel));
  return row ? { successChance: row.successPercent / 100, cost: hands === "2H" ? row.cost2H : row.cost1H, removalRule: row.removalRule } : null;
}

/** A family's tier rows that Craft can roll at an item level: [{ tier: 1..7, weight }] (T0 / T0+ have weight 0; craft-level gate). */
export function eligibleRows(family, itemLevel) {
  return (family?.tiers || [])
    .filter((tier) => /^[1-7]$/.test(String(tier.tier)) && Number(tier.weight) > 0 && craftTierEligibility(family, tier, itemLevel).allowed)
    .map((tier) => ({ tier: Number(tier.tier), weight: Number(tier.weight) }));
}

/** The families of one pool (item type, side, library) in the catalog. */
export function poolFamilies(base, side, library, catalog = craftAffixesSs13) {
  return (catalog?.[base]?.[side] || []).filter((family) => family.library === library);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// One attempt

/**
 * A family's tier weights for one attempt: [{ tier, weight }] of its eligible rows (the item-level gate), optionally with the
 * provisional item-level T1 / T2 adjustment (`itemLevelTierAdjust`: the band's T1 / T2 value over the reference row's).
 */
export function familyTierWeights(family, itemLevel, { itemLevelTierAdjust = false, tierTable = null, referenceTierTable = null } = {}) {
  const rows = eligibleRows(family, itemLevel);
  if (!itemLevelTierAdjust || !tierTable || !referenceTierTable) return rows;
  const valueOf = (table, tier) => table.find((entry) => entry.tier === tier && entry.kind === "chance")?.value;
  return rows.map((row) => {
    if (row.tier > 2) return row;
    const own = valueOf(tierTable, row.tier), reference = valueOf(referenceTierTable, row.tier);
    return own && reference ? { ...row, weight: (row.weight * own) / reference } : row;
  });
}

/** A family's weight as the Affix List shows it: the sum of its eligible tiers' weights (the affix-first draw weight). */
export function familyDrawWeight(family, itemLevel, options = {}) {
  return familyTierWeights(family, itemLevel, options).reduce((sum, row) => sum + row.weight, 0);
}

/**
 * The tier-first draw of one attempt (settled 2026-12-03, research note §0; it reproduces the game's own Affix Details "Probability"
 * column to the shown digit on three families at item level 86 and 100). Walk the band's tier table best tier first, with `left` the
 * probability not yet given out (1 at the start); `holders(tier)` are the live families of the pool with an eligible row of that tier,
 * [{ id, weight }]:
 * - a "chance" entry (flag 1, T1 / T2) is a chance per holder: each holder gets left x value / 10,000 (the tier left x min(1,
 *   holders x value / 10,000), split by row weight; T1 / T2 rows all weigh 100 / 200, so equally). So every family has the same T1
 *   chance whatever the pool's size: 3.33% at item level 86-99 (the game shows 3.33% on every family).
 * - a "weight" entry (flag 2, T3-T7) takes left x value / 10,000 for the whole tier, split among the holders by row weight. A 10000
 *   entry takes all the rest: at 86-99 T3 does, so T4-T7 never roll there (the user's tally: 15 of 15 Basic crafts T3 or better).
 * - a tier with no holder gets nothing and leaves `left` as it was (the next tier draws on it).
 * - whatever is left after T7 (no holder took it: a pool with no family down to the last tiers) is not redistributed (Q2, settled by
 *   the game's column 2026-12-03): the outcomes then sum to less than 1, and the planners treat the rest as a roll that lands nothing.
 * `shownT1Chance` (option): the row's FakeSuceessT1 (100 at 100+, 500 for Ultimate) in place of the T1 value. The game's Probability
 * column uses it (item level 100: T1 1.00%, T2 3.33% on a 5-family pool fit 100, not the table's 94, whose T2 would read 3.34%); the
 * planners pass it by default (option useShownT1, user decision 2026-12-03). Without it the table's 94 / 479 apply.
 * Returns Map(familyId -> Map(tier -> probability)).
 */
export function tierFirstDraw(tierTable, holders, { shownT1Chance = null } = {}) {
  const out = new Map();
  const add = (id, tier, p) => {
    if (!(p > 0)) return;
    if (!out.has(id)) out.set(id, new Map());
    out.get(id).set(tier, (out.get(id).get(tier) || 0) + p);
  };
  let left = 1;
  for (const entry of [...(tierTable || [])].sort((x, y) => x.tier - y.tier)) {
    const list = holders(entry.tier).filter((holder) => holder.weight > 0);
    if (!list.length || !(left > 0)) continue;
    const value = entry.tier === 1 && shownT1Chance ? shownT1Chance : entry.value;
    const share = Math.max(0, value / 10000);
    const mass = entry.kind === "chance" ? left * Math.min(1, list.length * share) : left * Math.min(1, share);
    const total = list.reduce((sum, holder) => sum + holder.weight, 0);
    for (const holder of list) add(holder.id, entry.tier, (mass * holder.weight) / total);
    left -= mass;
  }
  return out;
}

/** The tier-first outcome of one attempt in a pool: the live families' holders per tier, then tierFirstDraw. */
function tierFirstOutcomes(families, itemLevel, excluded, tierTable, shownT1Chance = null) {
  const live = families.filter((family) => !excluded.has(family.id)).map((family) => ({ id: family.id, rows: eligibleRows(family, itemLevel) })).filter((family) => family.rows.length);
  const holders = (tier) => live.map((family) => ({ id: family.id, weight: family.rows.filter((row) => row.tier === tier).reduce((sum, row) => sum + row.weight, 0) })).filter((family) => family.weight > 0);
  return tierFirstDraw(tierTable, holders, { shownT1Chance });
}

/**
 * The outcome of one attempt in a pool: Map(familyId -> Map(tier -> probability)), families in `excluded` left out. Option
 * `oddsModel` (research note §0):
 * - "tierFirst" (default, settled 2026-12-03): the tier from `tierTable` (the band's), then a family with that tier by its row weight.
 * - "affixFirst" (rejected alternative): the family by its weight in the pool (the sum of its eligible tiers' weights), then its tier
 *   by the family's own tier weights. `tierTable` / `referenceTierTable` are read there only by the provisional `itemLevelTierAdjust`.
 */
export function attemptOutcomes(families, itemLevel, excluded = new Set(), options = {}) {
  const { oddsModel = "tierFirst", itemLevelTierAdjust = false, tierTable = null, referenceTierTable = null, shownT1Chance = null } = options;
  if (oddsModel !== "affixFirst") return tierFirstOutcomes(families, itemLevel, excluded, tierTable, shownT1Chance);
  const pool = [];
  for (const family of families) {
    if (excluded.has(family.id)) continue;
    const tiers = familyTierWeights(family, itemLevel, { itemLevelTierAdjust, tierTable, referenceTierTable });
    const tierTotal = tiers.reduce((sum, row) => sum + row.weight, 0);
    if (tierTotal > 0) pool.push({ id: family.id, tiers, tierTotal, weight: tierTotal });
  }
  const poolTotal = pool.reduce((sum, family) => sum + family.weight, 0);
  const out = new Map();
  for (const family of pool) {
    const byTier = new Map();
    for (const row of family.tiers) byTier.set(row.tier, (byTier.get(row.tier) || 0) + (family.weight / poolTotal) * (row.weight / family.tierTotal));
    out.set(family.id, byTier);
  }
  return out;
}

/**
 * The Craft panel's Success Rate of one attempt: the summed outcome probability (observed 2026-12-03: 76.00% on the Scepter's Ultimate
 * suffix with Reaping Recovery Speed out of the pool, as tier first gives). Below 1 when some probability has no live family (Q2).
 */
export function craftSuccessRate(outcomes) {
  let p = 0;
  for (const byTier of outcomes.values()) for (const value of byTier.values()) p += value;
  return Math.min(1, p);
}

/** P(one attempt lands family `id` at tier `minTier` or better). */
export function successChance(outcomes, id, minTier) {
  let p = 0;
  for (const [tier, value] of outcomes.get(id) || []) if (tier <= minTier) p += value;
  return p;
}

/**
 * Expected attempts to land every target of one pool, exact. Every attempt is in one slot of the side; a landed target is kept (the
 * crafting moves to another free slot), anything else is replaced.
 * targets: [{ id }]; chanceOf(remainingIds) -> Map(id -> p) for one attempt in that state; multiplierOf(remainingIds) -> the cost
 * factor of an attempt in that state (the Ultimate surcharge).
 * With `optimise` false every missing target is kept as it lands (a set). With `optimise` true each state keeps only the subset of
 * targets that minimises the expected weighted attempts (a small Markov decision problem, solved exactly by enumerating the
 * subsets: k <= 3 targets). Keeping every target is optimal when the factor is constant; under the surcharge it can pay to replace
 * an easy target that lands before a hard one.
 * Returns { attempts, weightedAttempts, policy } (weightedAttempts = expected sum of the per-attempt factors; policy: state -> kept ids).
 */
export function expectedSetAttempts(targets, chanceOf, multiplierOf = () => 1, { optimise = false } = {}) {
  const memo = new Map();
  const policy = {};
  const subsets = (ids) => {
    const out = [];
    for (let mask = 1; mask < 1 << ids.length; mask++) out.push(ids.filter((_, i) => mask & (1 << i)));
    return out;
  };
  const solve = (remaining) => {
    if (!remaining.length) return { attempts: 0, weightedAttempts: 0 };
    const key = remaining.slice().sort().join("|");
    if (memo.has(key)) return memo.get(key);
    const chances = chanceOf(remaining);
    const factor = multiplierOf(remaining);
    let best = null;
    for (const kept of optimise ? subsets(remaining) : [remaining]) {
      let total = 0, attempts = 1, weighted = factor;
      for (const id of kept) {
        const p = chances.get(id) || 0;
        if (!(p > 0)) continue;
        total += p;
        const next = solve(remaining.filter((other) => other !== id));
        attempts += p * next.attempts;
        weighted += p * next.weightedAttempts;
      }
      const result = total > 0 ? { attempts: attempts / total, weightedAttempts: weighted / total, kept } : { attempts: Infinity, weightedAttempts: Infinity, kept };
      if (!best || result.weightedAttempts < best.weightedAttempts - 1e-12 || (Math.abs(result.weightedAttempts - best.weightedAttempts) <= 1e-12 && kept.length > best.kept.length)) best = result;
    }
    policy[key] = best.kept;
    const result = { attempts: best.attempts, weightedAttempts: best.weightedAttempts };
    memo.set(key, result);
    return result;
  };
  return { ...solve(targets.map((target) => target.id)), policy };
}

/** Attempts by which a geometric step has succeeded 90% of the time. */
export const attempts90 = (p) => (p >= 1 ? 1 : p > 0 ? Math.ceil(Math.log(0.1) / Math.log(1 - p)) : Infinity);

// ---------------------------------------------------------------------------------------------------------------------------------
// Prices

/** The FE price of each resource after the fixed conversions: { prices: Map(id -> FE per unit), notes }. FE is 1. */
export function effectivePrices(prices = {}, { fuelShop = true } = {}) {
  const map = new Map(Object.entries(prices).filter(([, value]) => Number.isFinite(Number(value)) && value !== null && value !== "").map(([id, value]) => [Number(id), Number(value)]));
  const notes = [];
  map.set(FLAME_ELEMENTIUM, 1);
  if (fuelShop) {
    if (map.has(FLAME_RESIDUE)) {
      const viaResidue = 100 * map.get(FLAME_RESIDUE);
      if (!map.has(FLAME_SAND) || viaResidue < map.get(FLAME_SAND)) { map.set(FLAME_SAND, viaResidue); notes.push("Flame Sand priced as 100 Flame Residue (Fuel Shop)."); }
    }
    if (map.has(FLAME_SAND) && 300 * map.get(FLAME_SAND) < 1) {
      map.set(FLAME_ELEMENTIUM, 300 * map.get(FLAME_SAND));
      notes.push(`FE priced as 300 Flame Sand (${(300 * map.get(FLAME_SAND)).toFixed(4)} FE): the Fuel Shop's bound FE, at most 1,000 a refresh.`);
    }
  }
  return { prices: map, notes };
}

/** FE of a resource bag: { fe, unpriced: [ids] }. */
export function priceResources(resources, prices) {
  let fe = 0;
  const unpriced = [];
  for (const [id, quantity] of Object.entries(resources)) {
    if (!(quantity > 0)) continue;
    const price = prices.get(Number(id));
    if (price === undefined) unpriced.push(Number(id));
    else fe += price * quantity;
  }
  return { fe, unpriced };
}

const scaleCost = (cost, factor) => Object.fromEntries(Object.entries(cost).map(([id, quantity]) => [id, quantity * factor]));
const addInto = (bag, cost) => {
  for (const [id, quantity] of Object.entries(cost)) bag[id] = (bag[id] || 0) + quantity;
  return bag;
};

// ---------------------------------------------------------------------------------------------------------------------------------
// Targets of an item

const SIDES = ["prefix", "suffix"];

/** Reads the crafter's item into targets; see research note §10 for the fields. */
export function readCraftTargets(item, catalog = craftAffixesSs13) {
  const ids = item?.craftAffixFamilyIds || [];
  const tiers = item?.craftAffixTierIds || [];
  const targets = [];
  const notCraftable = [];
  ids.forEach((id, index) => {
    if (!id) return;
    const side = SIDES.find((name) => String(id).startsWith(`${name}-`)) || (index < 3 ? "prefix" : "suffix");
    const family = (catalog?.[item.base]?.[side] || []).find((entry) => entry.id === id);
    const storedTier = String(tiers[index] ?? "");
    const label = family?.label || id;
    if (item?.craftAffixLegendary?.[index] || storedTier === "L") { notCraftable.push({ index, id, label, reason: "a Vorax legendary line is grafted, not crafted" }); return; }
    if (!family) { notCraftable.push({ index, id, label, reason: `not in the craft pool of ${item?.base}` }); return; }
    if (storedTier === "0+") { notCraftable.push({ index, id, label, reason: "T0+ is not reachable by Craft or Affix Upgrade (corrosion only, open Q10)" }); return; }
    const tierNumber = storedTier === "0" ? 0 : Number(storedTier);
    const craftTier = storedTier === "0" ? 1 : Number.isFinite(tierNumber) && tierNumber >= 1 ? Math.min(7, tierNumber) : 7;
    targets.push({ index, id, side, library: family.library, label, storedTier: storedTier || null, craftTier, needsUpgrade: storedTier === "0", family });
  });
  return { targets, notCraftable };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The plan

function settle(options, data) {
  const merged = { ...DEFAULT_CRAFTING_OPTIONS, ...options };
  const surcharge = merged.ultimateSurcharge ?? data.limits.ultimateSurcharge.observedFactor ?? 1;
  return { ...merged, ultimateSurcharge: surcharge };
}

/** Why a set of targets cannot be crafted on this item type at an item level (empty = it can). */
function infeasibility(targets, itemLevel, hands, data, { upgradeCraftedAffixes }) {
  const reasons = [];
  for (const side of SIDES) {
    const count = targets.filter((target) => target.side === side).length;
    const max = side === "prefix" ? data.limits.prefixes : data.limits.suffixes;
    if (count > max) reasons.push(`${count} ${side}es, at most ${max}`);
  }
  for (const [library, max] of Object.entries(data.limits.perLibrary)) {
    const count = targets.filter((target) => target.library === library).length;
    if (count > max) reasons.push(`${count} ${library}es, at most ${max} per item`);
  }
  for (const target of targets) {
    const band = craftBandFor(target.library, itemLevel, hands, data);
    if (!band) { reasons.push(`${target.label}: no ${target.library} Craft at item level ${itemLevel}`); continue; }
    const reachable = eligibleRows(target.family, itemLevel).some((row) => row.tier <= target.craftTier);
    if (!reachable) reasons.push(`${target.label}: T${target.craftTier} or better cannot roll at item level ${itemLevel}`);
    if (target.needsUpgrade) {
      if (!upgradeCraftedAffixes) reasons.push(`${target.label}: T0 needs a T1 that was not crafted (open Q8)`);
      else if (!affixUpgradeFor(target.library, itemLevel, hands, data)) reasons.push(`${target.label}: Affix Upgrade to T0 needs item level 100`);
    }
  }
  return reasons;
}

/** Runs one pool chain. Returns a step. */
function chainStep({ base, side, library, targets, itemLevel, hands, data, catalog, odds, prices, method, ultimateOnItem, firstUltimateOfPlan, onItem }) {
  const band = craftBandFor(library, itemLevel, hands, data);
  const families = poolFamilies(base, side, library, catalog);
  const surcharge = odds.ultimateSurcharge;
  const isUltimate = library === "Ultimate Affix";
  const referenceTierTable = craftBandFor(library, 100, hands, data)?.tierTable || null;
  const outcomesFor = (excluded) => attemptOutcomes(families, itemLevel, excluded, { ...odds, tierTable: band.tierTable, referenceTierTable, shownT1Chance: odds.useShownT1 ? band.shownT1Chance : null });
  let attempts, weightedAttempts, chance = null, keepPolicy = null;
  // The game's Success Rate of a roll here (the first roll's pool): below 1 when some probability has no live family (a Blemish).
  const successRate = craftSuccessRate(outcomesFor(new Set(onItem)));
  if (method === "fixedSlot") {
    const [target] = targets;
    const excluded = new Set(onItem);
    chance = successChance(outcomesFor(excluded), target.id, target.craftTier);
    attempts = chance > 0 ? 1 / chance : Infinity;
    weightedAttempts = attempts * (ultimateOnItem ? surcharge : 1);
    if (isUltimate && !ultimateOnItem && odds.surchargeCountsReplacedSlot && Number.isFinite(attempts)) weightedAttempts = attempts * surcharge - (surcharge - 1);
  } else {
    const all = new Set(targets.map((target) => target.id));
    const chanceOf = (remaining) => {
      const excluded = new Set([...onItem, ...[...all].filter((id) => !remaining.includes(id))]);
      const outcomes = outcomesFor(excluded);
      return new Map(remaining.map((id) => [id, successChance(outcomes, id, targets.find((target) => target.id === id).craftTier)]));
    };
    // An Ultimate affix on the item (another chain's, or a target of this chain that landed) raises every Craft attempt's cost.
    const multiplierOf = (remaining) => (ultimateOnItem || (isUltimate && remaining.length < targets.length) ? surcharge : 1);
    if (isUltimate && !ultimateOnItem && odds.surchargeCountsReplacedSlot) {
      // Every Ultimate attempt but the plan's very first finds an Ultimate affix in the slot being replaced.
      const plain = expectedSetAttempts(targets, chanceOf, () => 1);
      attempts = plain.attempts;
      weightedAttempts = firstUltimateOfPlan ? attempts * surcharge - (surcharge - 1) : attempts * surcharge;
    } else {
      const solved = expectedSetAttempts(targets, chanceOf, multiplierOf, { optimise: true });
      ({ attempts, weightedAttempts } = solved);
      const labelOf = (id) => targets.find((target) => target.id === id).label;
      keepPolicy = Object.entries(solved.policy).filter(([state]) => state.includes("|")).map(([state, kept]) => ({ missing: state.split("|").map(labelOf), keep: kept.map(labelOf) }));
    }
    if (targets.length === 1) chance = 1 / attempts;
  }
  const perAttempt = band.cost;
  const expectedResources = scaleCost(perAttempt, weightedAttempts);
  const priced = priceResources(expectedResources, prices);
  return {
    action: "craft",
    pool: library,
    side,
    slotRule: method === "fixedSlot" ? "one slot, Add then Replace until this target lands" : keepPolicy?.some((entry) => entry.keep.length < entry.missing.length) ? "keep only the targets the keep policy names; replace the rest" : "any free slot of this side keeps whichever missing target lands",
    keepPolicy,
    targets: targets.map((target) => ({ index: target.index, familyId: target.id, label: target.label, minTier: target.craftTier })),
    itemLevel,
    band: band.itemLevel,
    tierTable: band.tierTableKey,
    perAttempt: { resources: { ...perAttempt }, fe: priceResources(perAttempt, prices).fe },
    successChance: chance,
    successRate,
    expectedAttempts: attempts,
    attempts90: chance ? attempts90(chance) : null,
    surchargeFactor: Number.isFinite(attempts) && attempts > 0 ? weightedAttempts / attempts : 1,
    expectedResources,
    fe: priced.fe,
    unpriced: priced.unpriced,
  };
}

function upgradeStep(target, itemLevel, hands, data, prices) {
  const row = affixUpgradeFor(target.library, itemLevel, hands, data);
  const attempts = 1 / row.successChance;
  const expectedResources = scaleCost(row.cost, attempts);
  const priced = priceResources(expectedResources, prices);
  return {
    action: "upgrade",
    pool: target.library,
    side: target.side,
    targets: [{ index: target.index, familyId: target.id, label: target.label, minTier: 0 }],
    itemLevel,
    perAttempt: { resources: { ...row.cost }, fe: priceResources(row.cost, prices).fe },
    successChance: row.successChance,
    expectedAttempts: attempts,
    attempts90: attempts90(row.successChance),
    expectedResources,
    fe: priced.fe,
    unpriced: priced.unpriced,
  };
}

/** P(Energy roll >= percent) by the Empower roll weights (uniform inside a band; inferred). */
export function energyAtLeastChance(percent, data = CRAFTING_SS14) {
  const weights = data.empower.rollWeights;
  const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
  let mass = 0;
  for (const { percent: [low, high], weight } of weights) {
    const width = high - low + 1;
    const counted = Math.max(0, high - Math.max(low, Math.ceil(percent)) + 1);
    mass += (weight * Math.min(width, counted)) / width;
  }
  return mass / total;
}

function empowerStep(percent, itemLevel, data, prices) {
  const band = data.empower.bands.find((entry) => inRange(entry.itemLevel, itemLevel));
  const chance = energyAtLeastChance(percent, data);
  const attempts = 1 / chance;
  const expectedResources = scaleCost(band.cost, attempts);
  const priced = priceResources(expectedResources, prices);
  return { action: "empower", targets: [{ energyPercent: percent }], itemLevel, perAttempt: { resources: { ...band.cost }, fe: priceResources(band.cost, prices).fe }, successChance: chance, expectedAttempts: attempts, attempts90: attempts90(chance), expectedResources, fe: priced.fe, unpriced: priced.unpriced };
}

function totalsOf(steps, prices) {
  const resources = {};
  for (const step of steps) addInto(resources, step.expectedResources);
  const priced = priceResources(resources, prices);
  return { resources, fe: priced.fe, unpriced: priced.unpriced, attempts: steps.reduce((sum, step) => sum + step.expectedAttempts, 0) };
}

/** The straightforward method: the item's own level, each target in its own slot (stored order), Replace until it lands. */
function straightforwardPlan(ctx) {
  const { item, targets, hands, data, catalog, odds, prices, itemLevel } = ctx;
  const reasons = infeasibility(targets, itemLevel, hands, data, odds);
  if (reasons.length) return { feasible: false, reasons, itemLevel, steps: [], totals: null };
  const steps = [];
  const onItem = [];
  let ultimateOnItem = false;
  let firstUltimate = true;
  for (const target of targets) {
    const step = chainStep({ base: item.base, side: target.side, library: target.library, targets: [target], itemLevel, hands, data, catalog, odds, prices, method: "fixedSlot", ultimateOnItem, firstUltimateOfPlan: firstUltimate, onItem });
    steps.push(step);
    onItem.push(target.id);
    if (target.library === "Ultimate Affix") { ultimateOnItem = true; firstUltimate = false; }
  }
  if (odds.upgradeCraftedAffixes) for (const target of targets.filter((entry) => entry.needsUpgrade)) steps.push(upgradeStep(target, itemLevel, hands, data, prices));
  if (odds.energyPercent) steps.push(empowerStep(odds.energyPercent, itemLevel, data, prices));
  return { feasible: steps.every((step) => Number.isFinite(step.expectedAttempts)), reasons: [], itemLevel, baseItemLevelChanged: false, steps, totals: totalsOf(steps, prices) };
}

/** The older optimised method at one item level (option `blocking: false`): pools as sets, no blockers, the Ultimate chains in the cheaper order. */
function chainPlanAt(ctx, itemLevel) {
  const { item, targets, hands, data, catalog, odds, prices } = ctx;
  const reasons = infeasibility(targets, itemLevel, hands, data, odds);
  if (reasons.length) return { feasible: false, reasons, itemLevel, steps: [], totals: null };
  const chains = [];
  for (const side of SIDES) for (const library of data.libraries) {
    const list = targets.filter((target) => target.side === side && target.library === library);
    if (list.length) chains.push({ side, library, targets: list });
  }
  const plain = chains.filter((chain) => chain.library !== "Ultimate Affix");
  const ultimate = chains.filter((chain) => chain.library === "Ultimate Affix");
  const orders = ultimate.length === 2 ? [ultimate, [ultimate[1], ultimate[0]]] : [ultimate];
  let best = null;
  for (const order of orders) {
    const steps = [];
    let ultimateOnItem = false;
    let firstUltimate = true;
    for (const chain of [...plain, ...order]) {
      const step = chainStep({ base: item.base, side: chain.side, library: chain.library, targets: chain.targets, itemLevel, hands, data, catalog, odds, prices, method: "set", ultimateOnItem, firstUltimateOfPlan: firstUltimate, onItem: [] });
      steps.push(step);
      if (chain.library === "Ultimate Affix") { ultimateOnItem = true; firstUltimate = false; }
    }
    if (odds.upgradeCraftedAffixes) for (const target of targets.filter((entry) => entry.needsUpgrade)) steps.push(upgradeStep(target, itemLevel, hands, data, prices));
    if (odds.energyPercent) steps.push(empowerStep(odds.energyPercent, itemLevel, data, prices));
    const totals = totalsOf(steps, prices);
    if (!best || totals.fe < best.totals.fe || (totals.fe === best.totals.fe && totals.attempts < best.totals.attempts)) best = { feasible: steps.every((step) => Number.isFinite(step.expectedAttempts)), reasons: [], itemLevel, steps, totals, ultimateOrder: order.map((chain) => chain.side) };
  }
  return best;
}

/** The cap predicate of the blocking plan: an Advanced / Ultimate roll needs fewer than the cap of that library in the other slots. */
function capRule(data) {
  const caps = data.limits.perLibrary;
  return { libs: new Set(Object.keys(caps)), allows: (lib, counts) => (counts.get(lib) || 0) < caps[lib] };
}

/**
 * The MDP's per-roll cost: the band's FE at the prices. A band with no priced material counts as a tiny cost (a millionth of the
 * cheapest priced roll, or 1 when none is priced), so the plan still spends as few of those rolls as it can.
 */
function rollCosts(bands, prices) {
  const fe = bands.map((band) => priceResources(band.cost, prices).fe);
  const cheapest = Math.min(...fe.filter((value) => value > 0));
  const floor = Number.isFinite(cheapest) ? cheapest * 1e-6 : 1;
  return fe.map((value) => (value > 0 ? value : floor));
}

/**
 * The optimised method at one item level with pool blocking: the MDP of src/crafting-blocking.js over the item's slots. Sides are
 * solved apart when nothing couples them (no capped library with targets on both sides, no Ultimate surcharge across sides, no
 * picked order across sides), else jointly. `order`: the targets' slot indexes in the order to work on them, or null.
 */
function blockingPlanAt(ctx, itemLevel, order = null) {
  const { item, targets, hands, data, catalog, odds, prices } = ctx;
  const reasons = infeasibility(targets, itemLevel, hands, data, odds);
  if (reasons.length) return { feasible: false, reasons, itemLevel, steps: [], totals: null };
  const referenceTierTable = craftBandFor("Basic Affix", 100, hands, data)?.tierTable || null;
  const cap = capRule(data);
  const sidesWithTargets = SIDES.filter((side) => targets.some((target) => target.side === side));
  const libsOn = (side) => new Set(targets.filter((target) => target.side === side).map((target) => target.library));
  const surchargeCouples = odds.ultimateSurcharge !== 1 && targets.some((target) => target.library === "Ultimate Affix") && sidesWithTargets.length > 1;
  const capCouples = [...cap.libs].some((lib) => sidesWithTargets.every((side) => libsOn(side).has(lib))) && sidesWithTargets.length > 1;
  const orderedIndexes = Array.isArray(order) && order.length ? [...order.filter((index) => targets.some((target) => target.index === index)), ...targets.map((target) => target.index).filter((index) => !order.includes(index))] : null;
  const joint = sidesWithTargets.length > 1 && (capCouples || surchargeCouples || Boolean(orderedIndexes));
  const groups = joint ? [sidesWithTargets] : sidesWithTargets.map((side) => [side]);

  const solveGroup = (sideNames) => {
    const groupTargets = targets.filter((target) => sideNames.includes(target.side));
    const pools = [];
    const bands = [];
    sideNames.forEach((sideName, sideIndex) => {
      const libs = new Set([...libsOn(sideName), "Basic Affix"]);
      for (const lib of data.libraries) {
        if (!libs.has(lib)) continue;
        const band = craftBandFor(lib, itemLevel, hands, data);
        if (!band) continue;
        const families = poolFamilies(item.base, sideName, lib, catalog);
        const tierOptions = { oddsModel: odds.oddsModel, itemLevelTierAdjust: odds.itemLevelTierAdjust, tierTable: band.tierTable, shownT1Chance: odds.useShownT1 ? band.shownT1Chance : null, referenceTierTable: craftBandFor(lib, 100, hands, data)?.tierTable || referenceTierTable };
        bands.push(band);
        pools.push({
          side: sideIndex, lib, band,
          // `key`: the family's eligible tier rows. Families with the same rows are interchangeable under any odds reading built
          // from the rows (affix-first, tier-first), so the solver lumps them by it; `weight` is the Affix List's tier sum.
          families: families.map((family) => ({ id: family.id, label: family.label, weight: familyDrawWeight(family, itemLevel, tierOptions), key: JSON.stringify(familyTierWeights(family, itemLevel, tierOptions)) })),
          outcomes: (excluded) => attemptOutcomes(families, itemLevel, excluded, tierOptions),
        });
      }
    });
    const costs = rollCosts(bands, prices);
    pools.forEach((pool, index) => { pool.cost = costs[index]; });
    const problemTargets = groupTargets.map((target) => ({
      side: sideNames.indexOf(target.side), lib: target.library, familyId: target.id, label: target.label, minTier: target.craftTier,
      trackBelow: groupTargets.filter((other) => other.side === target.side && other.library === target.library).length > 1,
    }));
    const solveOrder = orderedIndexes ? orderedIndexes.map((index) => groupTargets.findIndex((target) => target.index === index)).filter((index) => index >= 0) : null;
    const solved = solveCraftPlan({
      sides: sideNames.map((name) => ({ name, slots: name === "prefix" ? data.limits.prefixes : data.limits.suffixes })),
      targets: problemTargets, pools, cap,
      surcharge: { factor: odds.ultimateSurcharge, lib: "Ultimate Affix" },
      order: solveOrder,
    });
    return { solved, pools, sideNames, groupTargets };
  };

  const results = groups.map(solveGroup);
  const failed = results.find((entry) => !entry.solved.feasible);
  if (failed) return { feasible: false, reasons: [failed.solved.reason], itemLevel, steps: [], totals: null, tooLarge: Boolean(failed.solved.tooLarge) };
  // A solve that did not settle (more sweeps than allowed, or its policy's evaluated cost off its value) is not shown as exact.
  if (results.some((entry) => !entry.solved.converged)) return { feasible: false, reasons: ["the blocking plan did not converge"], itemLevel, steps: [], totals: null, unsettled: true };

  const poolSummary = [];
  const steps = [];
  for (const { solved, pools, sideNames, groupTargets } of results) {
    for (const { pool, factor, attempts } of solved.rollsByPool) {
      const entry = pools[pool];
      const perAttempt = scaleCost(entry.band.cost, factor);
      const expectedResources = scaleCost(perAttempt, attempts);
      poolSummary.push({ side: sideNames[entry.side], pool: entry.lib, surchargeFactor: factor, expectedAttempts: attempts, perAttempt: { resources: perAttempt, fe: priceResources(perAttempt, prices).fe }, expectedResources, fe: priceResources(expectedResources, prices).fe });
    }
    const targetOf = (index) => { const target = groupTargets[index]; return { index: target.index, familyId: target.id, label: target.label, minTier: target.craftTier }; };
    for (const step of solved.steps) {
      const entry = pools[step.pool];
      const perAttempt = scaleCost(entry.band.cost, step.factor || 1);
      const perFe = priceResources(perAttempt, prices).fe;
      const side = sideNames[step.side];
      const replaced = step.replaced?.kind === "blocker" ? "blocker" : step.replaced?.kind === "target" ? "target" : step.replaced?.kind === "below" ? "below" : null;
      if (step.kind === "clear") {
        steps.push({ action: "clear", pool: entry.lib, side, slot: step.slot + 1, overwrites: replaced, targets: [], blockers: [], itemLevel, perAttempt: { resources: perAttempt, fe: perFe }, expectedAttempts: step.expectedAttempts, successChance: 1 / step.expectedAttempts, successRate: step.successRate, fe: perFe * step.expectedAttempts });
        continue;
      }
      const blockerLabels = (list) => list.map((blocker) => (blocker.kind === "below" ? { below: true, labels: [groupTargets[blocker.target].label], familyIds: [groupTargets[blocker.target].id], p: blocker.p } : { below: false, labels: blocker.labels, familyIds: blocker.familyIds, p: blocker.p }));
      steps.push({
        action: "craft", pool: entry.lib, side, slot: step.slot + 1, overwrites: replaced,
        targets: step.targets.map((kept) => targetOf(kept.target)),
        blockers: blockerLabels(step.blockers),
        keepsAnyOther: step.blockers.length > 0 && !step.skipped.some((skip) => skip.kind === "blocker" || skip.kind === "below"),
        afterBlocker: step.afterBlocker, landed: step.landed, itemLevel,
        perAttempt: { resources: perAttempt, fe: perFe },
        successChance: step.targetChance, keepChance: step.chance, successRate: step.successRate, expectedAttempts: step.expectedAttempts, attempts90: attempts90(step.chance), fe: perFe * step.expectedAttempts,
      });
    }
  }
  if (odds.upgradeCraftedAffixes) for (const target of targets.filter((entry) => entry.needsUpgrade)) steps.push(upgradeStep(target, itemLevel, hands, data, prices));
  if (odds.energyPercent) steps.push(empowerStep(odds.energyPercent, itemLevel, data, prices));
  const resources = {};
  for (const entry of poolSummary) addInto(resources, entry.expectedResources);
  for (const step of steps.filter((entry) => entry.action === "upgrade" || entry.action === "empower")) addInto(resources, step.expectedResources);
  const priced = priceResources(resources, prices);
  const attempts = poolSummary.reduce((sum, entry) => sum + entry.expectedAttempts, 0) + steps.filter((entry) => entry.action === "upgrade" || entry.action === "empower").reduce((sum, entry) => sum + entry.expectedAttempts, 0);
  const method = {
    feasible: true, reasons: [], itemLevel, blocking: true, ordered: Boolean(orderedIndexes), order: orderedIndexes,
    steps, pools: poolSummary,
    totals: { resources, fe: priced.fe, unpriced: priced.unpriced, attempts },
    solver: { joint, groups: results.map((entry) => ({ sides: entry.sideNames, states: entry.solved.states })) },
  };
  // The solved policies (tests and simulations): not enumerable, so the plan stays a plain data object.
  Object.defineProperty(method, "policies", { value: results.map((entry) => ({ sides: entry.sideNames, pools: entry.pools, targets: entry.groupTargets, policy: entry.solved.policy })), enumerable: false });
  return method;
}

/**
 * Levels never cheaper than another level: same eligible rows in every pool the plan may roll (the targets' pools and Basic on
 * each side with a target), and every material per roll no lower. Map(level -> the dominating level). Only with blocking on (the
 * older chain plan keeps its full list of alternatives).
 */
function dominatedLevels(ctx, levels) {
  const { item, targets, hands, data, catalog, odds } = ctx;
  const out = new Map();
  if (odds.blocking === false) return out;
  const pools = [];
  for (const side of SIDES) {
    const libs = new Set(targets.filter((target) => target.side === side).map((target) => target.library));
    if (!libs.size) continue;
    libs.add("Basic Affix");
    for (const lib of libs) pools.push({ side, lib, families: poolFamilies(item.base, side, lib, catalog) });
  }
  // The band's tier table enters the odds under tier-first (and the provisional item-level adjustment): then it is part of the pool.
  const tableMatters = odds.oddsModel !== "affixFirst" || odds.itemLevelTierAdjust;
  const signature = (level) => JSON.stringify(pools.map(({ lib, families }) => [lib, tableMatters ? craftBandFor(lib, level, hands, data)?.tierTableKey ?? null : null, families.map((family) => eligibleRows(family, level))]));
  const costs = (level) => pools.map(({ lib }) => craftBandFor(lib, level, hands, data)?.cost ?? null);
  const noLower = (a, b) => a.every((cost, i) => cost && b[i] && Object.keys({ ...cost, ...b[i] }).every((id) => (cost[id] || 0) <= (b[i][id] || 0)));
  const info = levels.map((level) => ({ level, signature: signature(level), costs: costs(level), feasible: !infeasibility(targets, level, hands, data, odds).length }));
  for (const entry of info) {
    if (!entry.feasible) continue;
    const better = info.find((other) => other !== entry && other.feasible && other.signature === entry.signature && noLower(other.costs, entry.costs) && !noLower(entry.costs, other.costs));
    if (better) out.set(entry.level, better.level);
  }
  return out;
}

/** The optimised method at one item level: the blocking plan, or the older chain plan with `blocking: false`. */
function optimisedAt(ctx, itemLevel, order = null) {
  return ctx.odds.blocking === false ? chainPlanAt(ctx, itemLevel) : blockingPlanAt(ctx, itemLevel, order);
}

/**
 * The crafting cost plan of one item.
 * item: the crafter's stored item (base, itemLevel, craftAffixFamilyIds, craftAffixTierIds, rarity, baseAffixModifiers, ...).
 * prices: { [materialId]: FE per unit } (FE itself is 1; missing prices are listed as unpriced and left out of the FE totals).
 * options: DEFAULT_CRAFTING_OPTIONS overrides; data / catalog: injectable tables (tests, next season).
 */
export function craftingCostPlan(item, { prices = {}, options = {}, data = CRAFTING_SS14, catalog = craftAffixesSs13 } = {}) {
  const odds = settle(options, data);
  const { prices: priceMap, notes: priceNotes } = effectivePrices(prices, odds);
  const plan = { season: data.season, inScope: true, reasons: [], notes: [...priceNotes], assumptions: [], item: null, targets: [], notCraftable: [], methods: null, effectivePrices: Object.fromEntries(priceMap) };
  const rarity = item?.rarity || "rare";
  if (rarity !== "rare") { plan.inScope = false; plan.reasons.push(`only non-legendary crafted gear is in scope (rarity "${rarity}")`); return plan; }
  const hands = handsForBase(item?.base, data);
  if (!hands) { plan.inScope = false; plan.reasons.push(`unknown item type "${item?.base}"`); return plan; }
  const itemLevel = Math.max(1, Math.min(100, Number(item?.itemLevel) || 100));
  plan.item = { base: item.base, typeCode: typeCodeForBase(item.base, data), hands, itemLevel };
  const { targets, notCraftable } = readCraftTargets(item, catalog);
  plan.targets = targets.map(({ family, ...rest }) => rest);
  plan.notCraftable = notCraftable;
  if ((item.baseAffixModifiers || []).length) plan.notes.push("Base affixes come with the base (drop or Imprint); not crafted.");
  if ((item.corrosionModifiers || []).length || item.corrupted) plan.notes.push("Corrosion is a one-shot final step (corroded gear cannot be crafted again); its outcome is not costed.");
  if (notCraftable.length) plan.notes.push(`${notCraftable.length} line(s) are not craftable and are left out.`);

  plan.assumptions.push(
    odds.oddsModel === "affixFirst"
      ? "Odds: affix first (an alternative, rejected by the in-game tally of 2026-12-03): the family by its weight in the pool (the sum of its eligible tiers' weights, as the Affix List shows), then its tier by the family's own tier weights; the tiers the item level allows."
      : "Odds (settled 2026-12-03 in game, research note §0; it reproduces the Craft screen's Affix Details Probability column): tier first, best tier first: T1 and T2 a chance per affix family (T1 3.33% at item level 86-99, 1% at 100+, 5% for Ultimate), then T3-T7 each a share of what is left for the whole tier, split by row weight (at 86-99 T3 takes all of it); the tiers the item level allows. Auto Craft with a Target Tier costs the same as rolling the slot until that tier or better.",
    odds.oddsModel === "affixFirst" ? (odds.itemLevelTierAdjust ? "Item level T1 / T2 adjustment on: a family's T1 / T2 weights scaled by the band's T1 / T2 values over the item level 100 row's (provisional guess)." : "The band's T1 / T2 table values are not applied under the affix-first reading.") : odds.useShownT1 ? "T1 at 100+ uses the row's shown value, 1% (Ultimate 5%), as the game's Probability column does (user decision 2026-12-03)." : "T1 at 100+ uses the table's own 0.94% (Ultimate 4.79%) (option); the game's Probability column and the default use 1% (5%).",
    "A family already on the item cannot roll again in another slot (user-confirmed in game 2026-12-03); the slot being replaced does not block its own family.",
    "At most 3 prefixes, 3 suffixes, 2 Advanced and 2 Ultimate affixes per item, any slots (user-confirmed 2026-12-03); a kept blocker counts.",
    odds.blocking === false ? "Optimised method without pool blocking (option)." : "Optimised method: pool blocking, solved exactly over the item's slots (a non-target affix kept in another slot of the same side leaves its pool; it is overwritten later when the slot or the cap is needed). Crafting never ruins the item, so every plan can keep rolling.",
    `Ultimate surcharge: x${odds.ultimateSurcharge} on Craft costs while an Ultimate affix is on the item${odds.surchargeCountsReplacedSlot ? ", the one in the slot being replaced included" : " (other slots only)"} (observed x1 in game 2026-12-03 with Ailment Damage Enhancement on the item; adjustable, since the warning may name only some Ultimate affixes, Q4).`,
    odds.upgradeCraftedAffixes ? `T0: a crafted T1 can take Affix Upgrade at 30% per attempt, a failure keeps the T1${odds.upgradeRemovesAffix ? "" : ", and an upgrade removes no other affix"} (Q8 open).` : "T0: crafted affixes cannot be upgraded.",
  );
  if (odds.upgradeRemovesAffix) plan.notes.push("upgradeRemovesAffix is not modelled: the T0 steps are a lower bound.");
  if (odds.surchargeCountsReplacedSlot && odds.blocking !== false && odds.ultimateSurcharge !== 1) plan.notes.push("surchargeCountsReplacedSlot is not modelled in the optimised plan (it counts the other slots only).");

  const ctx = { item, targets, hands, data, catalog, odds, prices: priceMap, itemLevel };
  const straightforward = straightforwardPlan(ctx);
  const forcesPriceless = targets.some((target) => target.library === "Ultimate Affix" || target.needsUpgrade);
  const keepsBase = (item.baseAffixModifiers || []).length > 0;
  const levels = keepsBase ? [itemLevel] : [...new Set([itemLevel, ...odds.candidateItemLevels.filter((level) => !forcesPriceless || level >= 100)])];
  const pickLevel = (alternatives, notes) => {
    // Keep the item's own level unless an alternative is surely cheaper: both fully priced and less FE, or no more of any resource
    // (an unpriced Flame Sand band must never look free; with no prices at all, 86-99 still beats 100 on every resource).
    const dominates = (b, a) => {
      const ids = new Set([...Object.keys(a.totals.resources), ...Object.keys(b.totals.resources)]);
      let strictly = false;
      for (const id of ids) {
        const [x, y] = [b.totals.resources[id] || 0, a.totals.resources[id] || 0];
        if (x > y * (1 + 1e-12) + 1e-12) return false;
        if (x < y) strictly = true;
      }
      return strictly;
    };
    const surelyBetter = (b, a) => (!a.totals.unpriced.length && !b.totals.unpriced.length ? b.totals.fe < a.totals.fe : dominates(b, a));
    const feasibleAlternatives = alternatives.filter((entry) => entry.feasible);
    // Start from the item's own level, or the level that dominates it when its solve was skipped.
    const own = alternatives.find((entry) => entry.itemLevel === itemLevel);
    let best = feasibleAlternatives.find((entry) => entry.itemLevel === (own?.dominated ? own.dominatedBy : itemLevel)) || feasibleAlternatives[0] || null;
    const unranked = [];
    for (const entry of feasibleAlternatives) {
      if (!best || entry === best) continue;
      if (surelyBetter(entry, best)) best = entry;
      else if ((entry.totals.unpriced.length || best.totals.unpriced.length) && !dominates(best, entry)) unranked.push(entry.itemLevel);
    }
    if (unranked.length && notes) notes.push(`Item level ${unranked.join(", ")} could not be compared without the missing prices; the plan keeps the cheaper it can prove.`);
    const method = best ? { ...best, baseItemLevelChanged: best.itemLevel !== itemLevel } : { feasible: false, reasons: [...new Set(alternatives.flatMap((entry) => entry.reasons))], itemLevel, steps: [], totals: null };
    if (best?.policies) Object.defineProperty(method, "policies", { value: best.policies, enumerable: false });
    method.alternatives = alternatives.map((entry) => ({ itemLevel: entry.itemLevel, feasible: entry.feasible, fe: entry.totals?.fe ?? null, attempts: entry.totals?.attempts ?? null, reasons: entry.reasons }));
    return method;
  };
  // A level whose pools hold the same rows as another level's, at no lower cost of any material per roll, is never cheaper: skip
  // its solve (any plan there costs no less at the other level, material by material). 86-99 against 100 for Basic / Advanced
  // targets is the usual case.
  const dominatedBy = dominatedLevels(ctx, levels);
  const solveLevels = (solve) => levels.map((level) => (dominatedBy.has(level) ? { itemLevel: level, feasible: false, dominated: true, dominatedBy: dominatedBy.get(level), reasons: [`item level ${level} is never cheaper than ${dominatedBy.get(level)} (the same rows at no lower cost)`], steps: [], totals: null } : solve(level)));
  const optimised = pickLevel(solveLevels((level) => optimisedAt(ctx, level)), plan.notes);
  if (optimised.baseItemLevelChanged) plan.notes.push(`The optimised plan crafts on an item level ${optimised.itemLevel} base of the same type (the game recommends high-level normal gear: hyperlink 30002).`);
  if (keepsBase) plan.notes.push("The item has base affixes, so the optimised plan keeps its item level.");
  const order = Array.isArray(odds.order) && odds.order.length && odds.blocking !== false ? odds.order.map(Number).filter((index) => targets.some((target) => target.index === index)) : null;
  const ordered = order && order.length ? pickLevel(solveLevels((level) => blockingPlanAt(ctx, level, order)), null) : null;
  plan.methods = { straightforward, optimised, ...(ordered ? { ordered } : {}) };
  return plan;
}

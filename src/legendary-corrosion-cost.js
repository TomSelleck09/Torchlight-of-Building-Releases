// Legendary corrosion cost (user request 2026-12-03): the average Flame Elementium (FE) to get a wanted corrosion outcome on a
// legendary item, with Aemberon Cores or a Familiar Nexus. Pure; display only (no planner calculation, stored state or build code
// reads it). Tables: src/data/gear/crafting-ss14.js LEGENDARY_CORROSION (config_corrosion_type rows 5 / 6, proven); research note
// research/gear-crafting-costs-2026-12-03.md §5.7.
//
// One attempt corrodes the item once and for all (a corroded item cannot be corroded again), so every failed attempt uses up an
// item: an attempt costs the item's price plus the material, and the average cost is that ÷ the chance per attempt.
//
// Two target kinds, exclusive (a Mutation outcome corrodes no line):
// - lines: the wanted legendary affix lines turned Corroded. Arrogance corrodes 1 of the n eligible lines, Desecration (Familiar
//   Nexus only) 2 distinct ones, each pick even among the n (user-confirmed 2026-12-03). An outcome that corrodes every wanted line
//   succeeds (extra corroded lines are fine). Eligible: the line has a Corroded form that differs from its normal text.
// - base: one Aember base affix of the item type's corrosion pool, from the Mutation outcome, drawn by the pool's weights
//   (src/data/gear/corrosion-base-weights-ss14.generated.js).

import { LEGENDARY_CORROSION } from "./data/gear/crafting-ss14.js";
import { corrodedLinesFor } from "./legendary-corroded-lines.js";
import { normalizePercentageText } from "./percentage-text.js";
import { corrosionImplicitsForBase } from "./data/gear/corrosion-implicits-ss13.js";
import { corrosionBaseWeightsSs14 } from "./data/gear/corrosion-base-weights-ss14.generated.js";

export const LEGENDARY_CORROSION_METHODS = Object.freeze(["aemberonCore", "familiarNexus"]);

const sameText = (a, b) => normalizePercentageText(String(a ?? "")).replace(/\s+/g, " ").trim() === normalizePercentageText(String(b ?? "")).replace(/\s+/g, " ").trim();

/**
 * A legendary catalog entry's lines: [{ index, text, corrodedText, eligible }]. Eligible: a Corroded form exists and differs from
 * the normal text (the dialog's Normal / Corroded toggle only checks that it exists).
 */
export function legendaryCorrosionLines(entry) {
  const corroded = corrodedLinesFor(entry);
  return (entry?.modifiers || []).map((text, index) => {
    const corrodedText = corroded[index] || "";
    return { index, text, corrodedText, eligible: Boolean(corrodedText) && !sameText(corrodedText, text) };
  });
}

/** The material count one attempt takes at an item level. */
export function corrosionMaterialCount(method, itemLevel) {
  const row = LEGENDARY_CORROSION[method];
  const level = Math.max(1, Math.round(Number(itemLevel) || 100));
  return row?.costByItemLevel.find((entry) => level >= entry.itemLevel[0] && level <= entry.itemLevel[1])?.count ?? null;
}

/** An outcome's probability for a method: weight ÷ the row's total weight. */
export function outcomeChance(method, name) {
  const outcomes = LEGENDARY_CORROSION[method]?.outcomes || [];
  const total = outcomes.reduce((sum, outcome) => sum + outcome.weight, 0);
  const outcome = outcomes.find((entry) => entry.name === name);
  return outcome && total ? outcome.weight / total : 0;
}

/**
 * The chance per attempt that k wanted lines (of n eligible) all end up Corroded. Arrogance covers one wanted line with 1/n;
 * Desecration (two distinct picks) covers one with min(1, 2/n) and two with 1 / C(n, 2). Three or more: impossible.
 */
export function lineCorrosionChance(method, k, n) {
  if (!(k >= 1) || !(n >= 1) || k > n) return 0;
  const arrogance = outcomeChance(method, "Arrogance"), desecration = outcomeChance(method, "Desecration");
  if (k === 1) return arrogance / n + desecration * Math.min(1, 2 / n);
  if (k === 2) return desecration / ((n * (n - 1)) / 2);
  return 0;
}

/** A base type's corrosion pool with each line's weight and share: [{ index, label, weight, share }]. */
export function mutationPool(base) {
  const pool = corrosionImplicitsForBase(base);
  const weights = corrosionBaseWeightsSs14[base] || [];
  const total = weights.reduce((sum, weight) => sum + (Number(weight) || 0), 0);
  return pool.map((entry, index) => {
    const weight = Number(weights[index]);
    return { index, label: entry.label, weight: Number.isFinite(weight) ? weight : null, share: total && Number.isFinite(weight) ? weight / total : null };
  });
}

/** The chance per attempt to get one base affix (pool index) from Mutation. */
export function mutationChance(method, base, index) {
  const share = mutationPool(base)[index]?.share;
  return share == null ? 0 : outcomeChance(method, "Mutation") * share;
}

/**
 * The average cost of a target. target: { kind: "lines", count: k, eligible: n } | { kind: "base", base, index }. itemLevel sets
 * the Aemberon Core count; itemCost is the legendary's price in FE (blank: 0); prices { [materialId]: FE each } (blank: 0).
 * Returns { methods: { [method]: { method, material, count, chance, perAttempt, total, items, materials, feasible } }, best, other,
 * unpriced: [ids], itemCostMissing, reason }.
 */
export function legendaryCorrosionCost(target, { itemLevel = 100, itemCost = null, prices = {}, coreCount = null } = {}) {
  const price = (id) => {
    const value = prices?.[String(id)];
    return value === "" || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  };
  const cost = Number.isFinite(Number(itemCost)) && itemCost !== "" && itemCost != null ? Math.max(0, Number(itemCost)) : null;
  const out = { methods: {}, best: null, other: null, unpriced: [], itemCostMissing: cost == null, reason: "" };
  if (!target) { out.reason = "nothing"; return out; }
  if (target.kind === "lines") {
    if (!(target.eligible > 0)) { out.reason = "noLines"; return out; }
    if (!(target.count > 0)) { out.reason = "nothing"; return out; }
    if (target.count > 2) { out.reason = "tooMany"; return out; }
  } else if (target.kind === "base") {
    if (!mutationPool(target.base).length) { out.reason = "noPool"; return out; }
    if (!Number.isInteger(target.index)) { out.reason = "nothing"; return out; }
  }
  for (const method of LEGENDARY_CORROSION_METHODS) {
    const row = LEGENDARY_CORROSION[method];
    // coreCount: a fixed Aemberon Core count per try in place of the item-level table (the box's 7, user decision 2026-12-03).
    const count = method === "aemberonCore" && Number.isFinite(coreCount) && coreCount > 0 ? coreCount : corrosionMaterialCount(method, itemLevel);
    const chance = target.kind === "lines" ? lineCorrosionChance(method, target.count, target.eligible) : mutationChance(method, target.base, target.index);
    const each = price(row.material);
    const perAttempt = (cost ?? 0) + count * (each ?? 0);
    const feasible = chance > 0;
    out.methods[method] = { method, material: row.material, count, chance, perAttempt, feasible, priced: each != null,
      total: feasible ? perAttempt / chance : null, items: feasible ? 1 / chance : null, materials: feasible ? count / chance : null };
  }
  const feasible = LEGENDARY_CORROSION_METHODS.map((method) => out.methods[method]).filter((entry) => entry.feasible);
  if (!feasible.length) { out.reason = "impossible"; return out; }
  // Cheaper first; on a tie (both priced alike, or nothing priced) the higher chance per attempt.
  feasible.sort((a, b) => (Math.abs(a.total - b.total) > 1e-9 * Math.max(1, a.total) ? a.total - b.total : b.chance - a.chance));
  out.best = feasible[0];
  out.other = feasible[1] || null;
  out.unpriced = feasible.filter((entry) => !entry.priced).map((entry) => entry.material);
  return out;
}

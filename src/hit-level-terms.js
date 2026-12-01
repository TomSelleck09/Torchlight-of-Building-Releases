// The hit model's own speed and crit as terms and reducers (unification step 3, slice 3.7, 2026-11-28; the step 3 brief B.2 row 3.7).
//
// src/skill-hit-model.js calculateSkillHit reads, beside the planner's aggregates (the weapon model's Attack Speed and crit, the cast-rate
// ledger's factor, the spell crit's tag-scoped rating), the speed and crit lines of the hit itself: its setup's support speed clauses, the
// Auras' Melee Attack Speed and Melee crit (auraTagLines), an Empower's tag-scoped speed (Archery Bond's Euphoria), Bladerunner's Movement
// Speed share on a Mobility skill, the Mobility attacks' own Movement Speed share (record 811059904), Dual Onslaught's averaged speed, the
// Multistrike speed lines ("+X% [additional] Attack Speed when performing Multistrikes", attr 6351 in HitPool), its own "+X% additional
// Attack Speed for this skill", the Multistrike sequence's own speed (Keen Edge's repeat speed, record 491653184; the cast buff's speed half,
// field 2600252) and its setup's support crit rating lines. Each reading is here a list of terms and one reducer, today's arithmetic in
// today's order:
//   - hitSpeedTerms / reduceHitSpeedTerms: supportIncreasedSpeed = Σ supports' increased + Σ Multistrike increased (two sums from 0, then
//     added), supportAdditionalSpeed = Π supports' additional × Π Multistrike additional, the pooled / unpooled support speed factor and
//     the hit's speed factor (own Attack Speed line, the Math.max clamps);
//   - reduceHitAlternatingPool: Dual Onslaught's increased pool, read before its own line is pushed, (weapon + supports) + Multistrike;
//   - hitCritTerms / reduceHitCritTerms: an attack hit's crit rating, (weapon + flat + (support flat + tagged flat)) × (1 + (increased +
//     (support % + tagged %)) / 100) × Π support additional, clamped, at the hit (supportCrit), each hand (alternate dual wielding) and the
//     Combo cast crit chance (the Finisher crit points);
//   - hitSequenceSpeedTerms / reduceHitSequenceSpeedTerms: Keen Edge's repeat speed, (Π(1 + v / 100) − 1) × 100, and the cast buff's speed
//     half, Σ.
// Without a handle (ledger mode, TLI_POOL_SPEED=ledger since slice 3.9's flip, and every direct caller) each reducer runs on the one-term-per-operand
// list (each aggregate one term, read as today: HitPool's reads with TLI_POOL_HIT=pool, else the lists' sums). With one (src/speed-pool.js
// hitLevelHandle, TLI_POOL_SPEED=pool / oracle) the terms are each line's part, registered in the pass pool by producer (the layers below,
// speedRunsAt with the setup's key), read back, checked entry by entry (===) and reduced; the parts must rebuild every aggregate (Object.is),
// else the site keeps today's reading, counted as a fallback. The support writes stay HitPool's per-call writes (the 3.7 row) and its reads
// keep conversions: "legacy".
//
// This module imports nothing (src/skill-hit-model.js, src/scorching-beam-critical.js, src/vendetta-model.js and src/speed-pool.js import it).

/** The hit speed's producer layers (src/speed-pool.js SPEED_SWITCHED_SITES lists each one's sub-site). */
export const HIT_SPEED_LAYERS = Object.freeze([
  "base", // the hit's incoming speed: the weapon model's Attack Speed aggregates, the cast-rate ledger's factor (each read through the pool at its own site)
  "support", // the setup's support speed clauses (supportLayers), Dual Onslaught's averaged speed
  "auraBuff", // an Aura's Melee Attack Speed (Precise: Fearless, auraTagLines)
  "empowerBuff", // an Empower buff's tag-scoped speed (Archery Bond's Euphoria, tagSpeedLines)
  "line", // a build line read at the hit: Bladerunner's Movement Speed share (record 970091904), the Multistrike speed lines
  "model" // the skill's own: the Mobility attacks' Movement Speed share (record 811059904), its own additional Attack Speed line
]);
/** The attack crit rating's producer layers. */
export const HIT_CRIT_LAYERS = Object.freeze([
  "base", // the weapon model's crit (its weapon rating, flat rating and increased rating: the hand's weapon rating per hand)
  "support", // the setup's support crit rating clauses
  "auraBuff", // an Aura's Melee crit rating (Fearless, auraTagLines)
  "line" // the tag-scoped crit rating lines (src/scorching-beam-critical.js taggedCritLines, read for the setup's tags)
]);
/** The Multistrike sequence speed's producer layers: its lines ("repeatSpeed", "buffSpeed") are the setup's support clauses only (src/support-effects.js;
 * the build's passive Multistrike lines, marked "line", and the skill's own chance, "model", hold no speed). */
export const HIT_SEQUENCE_LAYERS = Object.freeze(["support"]);
/** A line no push site marked: a layer no site lists (a new push site must mark its lines). */
export const HIT_LEVEL_UNMARKED = "unmarked";

// The tag-scoped crit lines' parts (src/scorching-beam-critical.js spellCritInputs: taggedCritLines' { line, kind, value } in list order),
// keyed by the `tagged` object the spell crit result echoes as `taggedCrit` (a WeakMap: no field is added to an echoed object).
const TAGGED_PARTS = new WeakMap();
export function markTaggedCritParts(tagged, parts) { if (tagged && typeof tagged === "object" && Array.isArray(parts)) TAGGED_PARTS.set(tagged, parts); return tagged; }
export const taggedCritPartsOf = (tagged) => (tagged && typeof tagged === "object" ? TAGGED_PARTS.get(tagged) ?? null : null);

let corruptInputs = null; // test hook: (site, inputs) → inputs, a changed copy of a site's inputs before its per-line terms (the guard must fall back)
export const setHitLevelPartsCorruption = (fn) => { corruptInputs = typeof fn === "function" ? fn : null; };

// An operand's fold: "value" one term (its aggregate); "sum" Σ from 0; "factor" Π(1 + v / 100) from 1 (product / productValues' form).
function fold(rule, values) {
  if (rule === "value") return values[0];
  if (rule === "sum") return values.reduce((total, item) => total + item, 0);
  return values.reduce((factor, item) => factor * (1 + item / 100), 1);
}
function collect(terms) {
  const out = { base: new Map(), operands: new Map(), own: null };
  for (const entry of terms) {
    if (entry.group === "base") out.base.set(entry.operand, entry.value);
    else if (entry.group === "own") out.own = entry;
    else {
      if (!out.operands.has(entry.operand)) out.operands.set(entry.operand, { rule: entry.rule, values: [] });
      out.operands.get(entry.operand).values.push(entry.value);
    }
  }
  return out;
}
const operandOf = (collected, operand, rule) => { const held = collected.operands.get(operand); return fold(held?.rule ?? rule, held?.values ?? []); };
// The guard: the per-line form's operands rebuild the aggregates (Object.is).
const rebuilds = (fine, coarse, operands) => { const a = collect(fine), b = collect(coarse); return operands.every(([operand, rule]) => Object.is(operandOf(a, operand, rule), operandOf(b, operand, rule))); };

// ---------------------------------------------------------------------------------------------------------------------------------
// The hit's speed.
export const HIT_SPEED_OPERANDS = Object.freeze([["supportIncreased", "sum"], ["multistrikeIncreased", "sum"], ["supportAdditional", "factor"], ["multistrikeAdditional", "factor"]]);
/**
 * The hit speed's terms in reducer order (each { term, group, operand, rule?, value, item? }) and each term's producer layer
 * (HIT_SPEED_LAYERS). `inputs`: { weaponIncreased, weaponAttacksPerSecond, weaponFactor, castFactor (the incoming aggregates, raw),
 * supportLines (supports.castSpeed), multistrikeLines, ownLine, aggregates: { supportIncreased, multistrikeIncreased, supportAdditional,
 * multistrikeAdditional } (today's reads), layerOf(line) }. Without `lineParts` each operand one "value" term, its aggregate; with it each
 * line its own term, in its list's order (the order HitPool writes and sums them), carrying its operand's rule. `valid` (with `lineParts`):
 * the parts rebuild every aggregate (Object.is).
 */
export function hitSpeedTerms(inputs, { lineParts = false } = {}) {
  const { aggregates = {}, layerOf = () => HIT_LEVEL_UNMARKED } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  for (const operand of ["weaponIncreased", "weaponAttacksPerSecond", "weaponFactor", "castFactor", "castIncreased"]) add("base", { term: `base:${operand}`, group: "base", operand, value: inputs[operand] });
  if (!lineParts) for (const [operand] of HIT_SPEED_OPERANDS) add(operand.startsWith("multistrike") ? "line" : "support", { term: `speed:${operand}`, group: "speed", operand, rule: "value", value: aggregates[operand] });
  else {
    for (const line of inputs.supportLines || []) add(layerOf(line), { term: "speed:support", group: "speed", operand: line.additional ? "supportAdditional" : "supportIncreased", rule: line.additional ? "factor" : "sum", value: line.value, item: line });
    for (const line of inputs.multistrikeLines || []) add(layerOf(line), { term: "speed:multistrike", group: "speed", operand: line.additional ? "multistrikeAdditional" : "multistrikeIncreased", rule: line.additional ? "factor" : "sum", value: line.value, item: line });
  }
  if (inputs.ownLine) add("model", { term: "own", group: "own", value: inputs.ownLine.value, item: inputs.ownLine });
  return { terms, layers, valid: lineParts ? rebuilds(terms, hitSpeedTerms(inputs).terms, HIT_SPEED_OPERANDS) : true };
}
const speedOperands = (collected) => ({
  supportIncreased: operandOf(collected, "supportIncreased", "sum"), multistrikeIncreased: operandOf(collected, "multistrikeIncreased", "sum"),
  supportAdditional: operandOf(collected, "supportAdditional", "factor"), multistrikeAdditional: operandOf(collected, "multistrikeAdditional", "factor")
});
/**
 * The hit speed's reducer (calculateSkillHit at 2884f54, the support speed block): `speedType` and `hasAttackSpeed` (an attackSpeed object
 * was handed in) are the call's context. Returns the operands, supportIncreasedSpeed, supportAdditionalSpeed, pooledAttackSpeed (a
 * boolean: today's read it as a condition only), supportSpeedFactor and speedFactor.
 */
export function reduceHitSpeedTerms(terms, { speedType = "cast-speed", hasAttackSpeed = false } = {}) {
  const collected = collect(terms);
  const weaponIncreased = collected.base.get("weaponIncreased"), weaponAttacksPerSecond = collected.base.get("weaponAttacksPerSecond"), weaponFactor = collected.base.get("weaponFactor"), castFactor = collected.base.get("castFactor"), castIncreased = collected.base.get("castIncreased");
  const { supportIncreased, multistrikeIncreased, supportAdditional, multistrikeAdditional } = speedOperands(collected);
  const supportIncreasedSpeed = supportIncreased + multistrikeIncreased;
  const supportAdditionalSpeed = supportAdditional * multistrikeAdditional;
  const pooledAttackSpeed = speedType === "attack-speed" && Boolean(hasAttackSpeed) && Number.isFinite(weaponIncreased) && Number.isFinite(weaponAttacksPerSecond) && (weaponFactor || 0) > 0;
  // A cast skill's support increased Cast Speed joins the cast-rate ledger's increased pool (summed, one 1 + Σ factor) the same way: the
  // panel's Cast Speed Bonus is the sum (36 T Gemma audit G3, 2026-11-30: 157 + Psychic Burst's 16 = 173), not × (1 + 16%).
  const pooledCastSpeed = speedType !== "attack-speed" && Number.isFinite(castIncreased) && (castFactor || 0) > 0;
  const supportSpeedFactor = pooledAttackSpeed
    ? Math.max(0, 1 + (weaponIncreased + supportIncreasedSpeed) / 100) / Math.max(1e-9, 1 + weaponIncreased / 100) * supportAdditionalSpeed
    : pooledCastSpeed
      ? Math.max(0, 1 + (castIncreased + supportIncreasedSpeed) / 100) / Math.max(1e-9, 1 + castIncreased / 100) * supportAdditionalSpeed
      : Math.max(0, 1 + supportIncreasedSpeed / 100) * supportAdditionalSpeed;
  const own = collected.own;
  const speedFactor = speedType === "attack-speed" ? Math.max(0.0001, weaponFactor ?? 1) * supportSpeedFactor * (own ? 1 + own.value / 100 : 1) : Math.max(0.0001, castFactor || 1) * supportSpeedFactor;
  return { supportIncreased, multistrikeIncreased, supportAdditional, multistrikeAdditional, supportIncreasedSpeed, supportAdditionalSpeed, pooledAttackSpeed, supportSpeedFactor, speedFactor };
}
/** Dual Onslaught's increased pool (read before its own line is pushed): (the weapon's increased on an attack + supports') + Multistrike's. */
export function reduceHitAlternatingPool(terms, { speedType = "cast-speed" } = {}) {
  const collected = collect(terms);
  const weaponIncreased = collected.base.get("weaponIncreased");
  const { supportIncreased, multistrikeIncreased } = speedOperands(collected);
  return { pool: (speedType === "attack-speed" && Number.isFinite(weaponIncreased) ? weaponIncreased : 0) + supportIncreased + multistrikeIncreased };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// An attack hit's crit rating.
export const HIT_CRIT_OPERANDS = Object.freeze([["ownFlat", "sum"], ["ownPercent", "sum"], ["ownAdditional", "factor"], ["taggedFlat", "sum"], ["taggedPercent", "sum"]]);
const CRIT_KIND_OPERANDS = Object.freeze({ ratingFlat: ["ownFlat", "sum"], ratingPercent: ["ownPercent", "sum"], ratingAdditional: ["ownAdditional", "factor"] });
const TAGGED_KIND_OPERANDS = Object.freeze({ ratingFlat: "taggedFlat", ratingPercent: "taggedPercent" });
/**
 * The attack crit rating's terms in reducer order and each term's layer (HIT_CRIT_LAYERS). `inputs`: { weaponRating, flatRating,
 * increasedRatingPercent (the weapon model's crit, raw; a hand's weapon rating per hand), supportLines (supports.critRating), own: { flat,
 * percent, additionalFactor } (supportCritSums: HitPool's critRating read, else the lists'), tagged: { ratingFlat, ratingPercent },
 * taggedParts (taggedCritPartsOf(tagged), or null: then each tagged operand stays one term), layerOf(line) }. A support line of another
 * kind writes nothing (HitPool and the lists leave it out): no term.
 */
export function hitCritTerms(inputs, { lineParts = false } = {}) {
  const { own = {}, tagged = {}, layerOf = () => HIT_LEVEL_UNMARKED } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  for (const operand of ["weaponRating", "flatRating", "increasedRatingPercent"]) add("base", { term: `base:${operand}`, group: "base", operand, value: inputs[operand] });
  const aggregate = { ownFlat: own.flat, ownPercent: own.percent, ownAdditional: own.additionalFactor, taggedFlat: tagged.ratingFlat, taggedPercent: tagged.ratingPercent };
  const one = (layer, operand) => add(layer, { term: `crit:${operand}`, group: "crit", operand, rule: "value", value: aggregate[operand] });
  if (!lineParts) for (const [operand] of HIT_CRIT_OPERANDS) one(operand.startsWith("tagged") ? "line" : "support", operand);
  else {
    for (const line of inputs.supportLines || []) { const target = CRIT_KIND_OPERANDS[line.kind]; if (target) add(layerOf(line), { term: "crit:support", group: "crit", operand: target[0], rule: target[1], value: line.value, item: line }); }
    if (inputs.taggedParts) { for (const part of inputs.taggedParts) { const operand = TAGGED_KIND_OPERANDS[part.kind]; if (operand) add("line", { term: "crit:tagged", group: "crit", operand, rule: "sum", value: part.value, item: part.line }); } }
    else { one("line", "taggedFlat"); one("line", "taggedPercent"); }
  }
  return { terms, layers, valid: lineParts ? rebuilds(terms, hitCritTerms(inputs).terms, HIT_CRIT_OPERANDS) : true };
}
/** The attack crit rating's reducer (calculateSkillHit at 2884f54: supportCrit, each hand, the Combo cast crit chance). */
export function reduceHitCritTerms(terms) {
  const collected = collect(terms);
  const weaponRating = collected.base.get("weaponRating"), flatRating = collected.base.get("flatRating"), increasedRatingPercent = collected.base.get("increasedRatingPercent");
  const ownFlat = operandOf(collected, "ownFlat", "sum"), ownPercent = operandOf(collected, "ownPercent", "sum"), additionalFactor = operandOf(collected, "ownAdditional", "factor");
  const taggedFlat = operandOf(collected, "taggedFlat", "sum"), taggedPercent = operandOf(collected, "taggedPercent", "sum");
  const flat = ownFlat + taggedFlat;
  const percent = ownPercent + taggedPercent;
  const rating = Math.max(0, ((weaponRating || 0) + (flatRating || 0) + flat) * Math.max(0, 1 + ((increasedRatingPercent || 0) + percent) / 100) * additionalFactor);
  return { ownFlat, ownPercent, additionalFactor, taggedFlat, taggedPercent, flat, percent, rating };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The Multistrike sequence's own speed.
export const HIT_SEQUENCE_OPERANDS = Object.freeze([["repeat", "factor"], ["buff", "sum"]]);
/** Today's folds of the sequence's two lists (calculateSkillHit at 2884f54): the repeat factor Π(1 + v / 100) from 1, the buff speed Σ from 0. */
export const sequenceSpeedAggregates = (repeatLines = [], buffLines = []) => ({ repeat: repeatLines.reduce((factor, line) => factor * (1 + line.value / 100), 1), buff: buffLines.reduce((total, line) => total + line.value, 0) });
/**
 * The sequence speed's terms and layers (HIT_SEQUENCE_LAYERS). `inputs`: { repeatLines (Keen Edge's "repeatSpeed" lines), buffLines (the
 * cast buff's "buffSpeed" lines), aggregates: { repeat, buff } (sequenceSpeedAggregates of the two lists, today's folds), layerOf(line) }.
 */
export function hitSequenceSpeedTerms(inputs, { lineParts = false } = {}) {
  const { repeatLines = [], buffLines = [], aggregates = sequenceSpeedAggregates(repeatLines, buffLines), layerOf = () => HIT_LEVEL_UNMARKED } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  if (!lineParts) {
    add("support", { term: "sequence:repeat", group: "sequence", operand: "repeat", rule: "value", value: aggregates.repeat });
    add("support", { term: "sequence:buff", group: "sequence", operand: "buff", rule: "value", value: aggregates.buff });
  } else {
    for (const line of repeatLines) add(layerOf(line), { term: "sequence:repeat", group: "sequence", operand: "repeat", rule: "factor", value: line.value, item: line });
    for (const line of buffLines) add(layerOf(line), { term: "sequence:buff", group: "sequence", operand: "buff", rule: "sum", value: line.value, item: line });
  }
  return { terms, layers, valid: lineParts ? rebuilds(terms, hitSequenceSpeedTerms(inputs).terms, HIT_SEQUENCE_OPERANDS) : true };
}
/** Keen Edge's repeat speed ((Π(1 + v / 100) − 1) × 100) and the cast buff's speed half (Σ). */
export function reduceHitSequenceSpeedTerms(terms) {
  const collected = collect(terms);
  return { repeatSpeedAdditionalPercent: (operandOf(collected, "repeat", "factor") - 1) * 100, castBuffSpeed: operandOf(collected, "buff", "sum") };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// A trigger setup's own speed and crit (slice 3.8; src/vendetta-model.js ownSupportSpeedFactor / vendettaCritChances: Vendetta and
// Endless Vendetta under their supports key, trait:Vendetta). Vendetta's arithmetic is its own (not the hit's): its use time takes one
// increased chain (its own supports' speed clauses, the Auras' Melee Attack Speed, the build's tag-scoped Attack Speed lines, in the list's
// order) by the pooled formula (1 + (I_weapon + I) / 100) ÷ (1 + I_weapon / 100) × Π(1 + additional / 100), always; its crit is
// ((weapon + flat) + (own flat + tagged flat)) × (1 + (increased + ((own % + tagged %) + Aura %)) / 100) × Π own additional, clamped.

/** Vendetta's own speed's producer layers (src/speed-pool.js SPEED_TRIGGER_SITES lists each one's sub-site). */
export const TRIGGER_SPEED_LAYERS = Object.freeze([
  "base", // the weapon model's increased Attack Speed (the pooled formula's I_weapon)
  "support", // its own setup's support speed clauses (src/skill-hit-model.js supportLayers on the trigger setup)
  "auraBuff", // an Aura's Melee Attack Speed (Precise: Fearless, auraTagLines)
  "scoped" // the build's tag-scoped Attack Speed lines its tags take (src/recipe-hit-aggregates.js scopedAttackSpeedAdjuster)
]);
/** Vendetta's own crit rating's producer layers. */
export const TRIGGER_CRIT_LAYERS = Object.freeze([
  "base", // the Main Skill hit's attack crit base (weapon rating, flat rating, increased rating)
  "support", // its own setup's support crit clauses (Critical Strike Rating Increase, Attack Focus)
  "auraBuff", // the Auras' Melee crit rating (Precise: Fearless)
  "line" // the tag-scoped crit rating lines its tags take (src/scorching-beam-critical.js taggedCritLines)
]);
export const TRIGGER_SPEED_OPERANDS = Object.freeze([["increased", "sum"], ["additional", "factor"]]);
/**
 * Vendetta's own speed's terms and layers. `inputs`: { lines (its speed lines: own supports, Aura Melee, scoped; each { value, additional }),
 * weaponIncreased (the weapon model's increased Attack Speed, 0 when not finite), layerOf(line) }. Without `lineParts` each operand one
 * "value" term (today's folds: the increased lines Σ from 0, the additional Π from 1, each in the list's order).
 */
/** Today's folds of Vendetta's speed lines (src/vendetta-model.js at ac3dc5e): the increased lines Σ from 0, the additional Π from 1, in order. */
export const triggerSpeedAggregates = (lines = []) => ({ increased: lines.filter((line) => !line.additional).reduce((total, line) => total + line.value, 0), additional: lines.filter((line) => line.additional).reduce((factor, line) => factor * (1 + line.value / 100), 1) });
export function triggerSpeedTerms(inputs, { lineParts = false } = {}) {
  const { lines = [], aggregates = triggerSpeedAggregates(lines), layerOf = () => HIT_LEVEL_UNMARKED } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  add("base", { term: "base:weaponIncreased", group: "base", operand: "weaponIncreased", value: inputs.weaponIncreased });
  if (!lineParts) {
    add("support", { term: "speed:increased", group: "speed", operand: "increased", rule: "value", value: aggregates.increased });
    add("support", { term: "speed:additional", group: "speed", operand: "additional", rule: "value", value: aggregates.additional });
  } else for (const line of lines) add(layerOf(line), { term: "speed:line", group: "speed", operand: line.additional ? "additional" : "increased", rule: line.additional ? "factor" : "sum", value: line.value, item: line });
  return { terms, layers, valid: lineParts ? rebuilds(terms, triggerSpeedTerms(inputs).terms, TRIGGER_SPEED_OPERANDS) : true };
}
/** Vendetta's own speed's reducer (src/vendetta-model.js ownSupportSpeedFactor at ac3dc5e): the factor on its use time. */
export function reduceTriggerSpeedTerms(terms) {
  const collected = collect(terms);
  const weaponIncreased = collected.base.get("weaponIncreased");
  const increased = operandOf(collected, "increased", "sum"), additional = operandOf(collected, "additional", "factor");
  return { weaponIncreased, increased, additional, factor: Math.max(0, 1 + (weaponIncreased + increased) / 100) / Math.max(1e-9, 1 + weaponIncreased / 100) * additional };
}

export const TRIGGER_CRIT_OPERANDS = Object.freeze([["ownFlat", "sum"], ["ownPercent", "sum"], ["ownAdditional", "factor"], ["taggedFlat", "sum"], ["taggedPercent", "sum"], ["auraPercent", "sum"]]);
/**
 * Vendetta's own crit rating's terms and layers. `inputs`: { weaponRating, flatRating, increasedRatingPercent (the Main Skill hit's attack
 * crit base, raw), ownCrit (its own setup's support crit lines; a line of another kind writes nothing: no term), tagged ({ ratingFlat,
 * ratingPercent }: taggedCritLines on its tags), taggedParts (taggedCritLines' parts in list order, or null: each tagged operand one term),
 * aura (the Auras' Melee crit rating lines), layerOf(line) }.
 */
/** Today's folds of Vendetta's crit inputs (src/vendetta-model.js at ac3dc5e): each kind's own lines Σ from 0 (the additional Π from 1), the
 * tagged sums as taggedCritLines returns them, the Aura lines Σ from 0. */
export function triggerCritAggregates({ ownCrit = [], tagged = {}, aura = [] } = {}) {
  const sumOf = (kind) => ownCrit.filter((line) => line.kind === kind).reduce((total, line) => total + line.value, 0);
  return { ownFlat: sumOf("ratingFlat"), ownPercent: sumOf("ratingPercent"), ownAdditional: ownCrit.filter((line) => line.kind === "ratingAdditional").reduce((factor, line) => factor * (1 + line.value / 100), 1), taggedFlat: tagged.ratingFlat, taggedPercent: tagged.ratingPercent, auraPercent: aura.reduce((total, line) => total + line.value, 0) };
}
export function triggerCritTerms(inputs, { lineParts = false } = {}) {
  const { ownCrit = [], aura = [], aggregates = triggerCritAggregates(inputs), layerOf = () => HIT_LEVEL_UNMARKED } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  for (const operand of ["weaponRating", "flatRating", "increasedRatingPercent"]) add("base", { term: `base:${operand}`, group: "base", operand, value: inputs[operand] });
  const aggregate = aggregates;
  const one = (layer, operand) => add(layer, { term: `crit:${operand}`, group: "crit", operand, rule: "value", value: aggregate[operand] });
  if (!lineParts) for (const [operand] of TRIGGER_CRIT_OPERANDS) one(operand.startsWith("tagged") ? "line" : operand === "auraPercent" ? "auraBuff" : "support", operand);
  else {
    for (const line of ownCrit) { const target = CRIT_KIND_OPERANDS[line.kind]; if (target) add(layerOf(line), { term: "crit:support", group: "crit", operand: target[0], rule: target[1], value: line.value, item: line }); }
    if (inputs.taggedParts) { for (const part of inputs.taggedParts) { const operand = TAGGED_KIND_OPERANDS[part.kind]; if (operand) add("line", { term: "crit:tagged", group: "crit", operand, rule: "sum", value: part.value, item: part.line }); } }
    else { one("line", "taggedFlat"); one("line", "taggedPercent"); }
    for (const line of aura) add("auraBuff", { term: "crit:aura", group: "crit", operand: "auraPercent", rule: "sum", value: line.value, item: line });
  }
  return { terms, layers, valid: lineParts ? rebuilds(terms, triggerCritTerms(inputs).terms, TRIGGER_CRIT_OPERANDS) : true };
}
/** Vendetta's own crit rating's reducer (src/vendetta-model.js vendettaCritChances at ac3dc5e). */
export function reduceTriggerCritTerms(terms) {
  const collected = collect(terms);
  const weaponRating = collected.base.get("weaponRating"), flatRating = collected.base.get("flatRating"), increasedRatingPercent = collected.base.get("increasedRatingPercent");
  const ownFlat = operandOf(collected, "ownFlat", "sum"), ownPercent = operandOf(collected, "ownPercent", "sum"), additional = operandOf(collected, "ownAdditional", "factor");
  const taggedFlat = operandOf(collected, "taggedFlat", "sum"), taggedPercent = operandOf(collected, "taggedPercent", "sum"), auraPercent = operandOf(collected, "auraPercent", "sum");
  const flat = ownFlat + taggedFlat;
  const percent = ownPercent + taggedPercent + auraPercent;
  const rating = Math.max(0, ((weaponRating || 0) + (flatRating || 0) + flat) * Math.max(0, 1 + ((increasedRatingPercent || 0) + percent) / 100) * additional);
  return { flat, percent, additional, rating };
}

// ---------------------------------------------------------------------------------------------------------------------------------
/**
 * One hit-level reading: `termsOf(inputs)` and `reduce(terms)`. Without a handle the reducer on the one-term-per-operand list (today's
 * reading). With one the per-line terms go through the handle (src/speed-pool.js hitLevelHandle: registered by producer, read back,
 * checked, reduced), the one-term reading its legacy (the fallback and the oracle's compare), `valid` the parts' rebuild; `part` a sub-key
 * (a hand's index).
 */
export function hitLevelReading(handle, stat, site, { inputs, termsOf, reduce, part = null }) {
  const legacy = () => reduce(termsOf(inputs).terms);
  if (!handle) return legacy();
  // (The test hook changes a copy's lines, never its aggregates: its parts are checked against today's aggregates.)
  const pooled = termsOf(corruptInputs ? corruptInputs(site, inputs) : inputs, { lineParts: true });
  return handle.terms(stat, site, pooled.terms, pooled.layers, reduce, { legacy, valid: pooled.valid, part });
}

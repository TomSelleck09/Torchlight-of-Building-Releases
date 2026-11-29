import { selenaScorchingBeamStrippedBaseline } from "./data/stats/selena-scorching-beam-stripped-baseline.js";
import { speedPathMode } from "./recipe-hit-layers.js";
import { castSpeedSourceLayer } from "./cast-speed-producers.js";

const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

// Conditional Aim speed uses its configured uptime in the five-second forecast.
// `speedAdjust` (recipe step 3, research/recipe-interpreter-step1-2026-10-25.md §15): src/recipe-hit-aggregates.js speedRecipeAdjuster —
// each line the game recipe places takes the recipe's Cast Speed (6002 by skill tag), and every additional Cast Speed write (mod 4) is its
// own factor (the text ledger, which sums the gear additional lines with Quick Decision into one term, runs only while the recipe table
// is not loaded: the TLI_SPEED_PATH toggle was retired in slice 3.10).
//
// Slice 3.5 (unification step 3, 2026-11-28; the step 3 brief B.2 row 3.5): the ledger is its terms (castRateTerms) and one reducer
// (reduceCastRateTerms), today's arithmetic in today's order. Without a `speedPool` handle (ledger mode, TLI_POOL_SPEED=ledger since slice 3.9's flip,
// and every direct caller) the reducer runs on the terms. With one (src/speed-pool.js castRateHandle, TLI_POOL_SPEED=pool / oracle) the terms
// are registered in the pass pool by producer and read back, checked entry by entry, and the reducer runs on the read-back; the resolver's
// Cast Speed (`lineSpeed`) is registered source by source there (its producers: src/cast-speed-producers.js), its increased sum rebuilt
// from 0 in source order and checked against `lineSpeed.increasedPercent` (Object.is) and its additional values against
// `lineSpeed.additionalPercents`: a miss keeps today's reading, counted as a fallback.
export function scorchingBeamCastRate(args = {}) {
  const speedPool = args.speedPool ?? null;
  const inputs = castRateInputs(args);
  const ledger = () => castRateTerms(inputs);
  if (!speedPool) { const { terms, meta } = ledger(); return reduceCastRateTerms(terms, meta); }
  const pooled = castRateTerms(inputs, { lineParts: true });
  return speedPool.terms(pooled.terms, pooled.layers, (list) => reduceCastRateTerms(list, pooled.meta), {
    legacy: () => { const { terms, meta } = ledger(); return reduceCastRateTerms(terms, meta); },
    valid: pooled.valid
  });
}

/** The ledger's inputs from its call's arguments (the baseline, the key owners, the recipe adjuster's reading, the beam's support clauses). */
export function castRateInputs({ blessings, ceaselessTide = false, main, talentSlate, equipment, pact, aimCastSpeedPercent = 0, lineSpeed = null, speedAdjust = null } = {}) {
  const baseRate = selenaScorchingBeamStrippedBaseline.damage.castsPerSecond;
  const talent = talentSlate?.candidateTalent || {};
  const slate = talentSlate?.candidateSlate || {};
  const gear = equipment?.candidate || {};
  const spirits = pact?.totals || {};
  // Scorching Beam is a Channeled Skill, so channel-only speed applies to it.
  const channeledCounted = number(talent.channeledAttackAndCastSpeedPercent) + number(slate.channeledAttackAndCastSpeedPercent) !== 0;
  const recipe = speedAdjust && speedPathMode() === "recipe" ? speedAdjust(main, { channeledCounted }) : null;
  // Support Cast Speed (2026-11-14, validation refresh item 1). Scorching Beam reads every enabled support's resolved speed clause
  // (src/support-effects.js effects.speed, kind "cast" or "both"; Tangle Surge's recipe 101010457 "-10% additional Cast Speed", this skill):
  // increased joins the pool, each additional write is its own factor (mod 4). Other setups keep Quick Decision only: the skill-hit model
  // reads every other support's speed clause itself (src/skill-hit-model.js supportLayers skips only Quick Decision on spells).
  const beamSpeed = main?.name === "Scorching Beam" && Array.isArray(main?.supportEffects?.speed)
    ? main.supportEffects.speed.filter((line) => line.kind === "cast" || line.kind === "both") : null;
  return { baseRate, recipe, blessings, aimCastSpeedPercent, talent, slate, gear, spirits, lineSpeed, main, beamSpeed, ceaselessTide, speedAdjust };
}

const QUICK_DECISION_SPEED = /([+-]\d+(?:\.\d+)?)\s*%\s+additional Attack and Cast Speed/i;
// The increased chain's key terms, in the chain's order (after the recipe delta, the Agility Blessing and Aim).
const KEY_TERMS = Object.freeze([
  ["talent", "attackAndCastSpeedPercent"], ["talent", "castSpeedPercent"], ["talent", "channeledAttackAndCastSpeedPercent"],
  // Talent and slate lines share one parser (src/talent-text-effects.js); before talent batch T1 only captured
  // Selena nodes filled the talent keys, and slates had no channel-only key.
  ["slate", "attackAndCastSpeedPercent"], ["slate", "castSpeedPercent"], ["slate", "channeledAttackAndCastSpeedPercent"],
  ["gear", "castSpeedPercent:increased"],
  ["spirits", "attackAndCastSpeedPercent"], ["spirits", "castSpeedPercent"]
]);

/**
 * The ledger's terms in reducer order (each { term, group, value, source?, text? }) and each term's producer layer
 * (src/cast-speed-producers.js CAST_SPEED_LAYERS). Groups: "base" the baseline's casts per second; "chain" the increased chain's operands
 * (the recipe delta, the Agility Blessing, Aim, the key totals; with `lineParts` false also the resolver's increasedPercent, the chain's last
 * operand); "lineIncreased" (with `lineParts`) the resolver's increased sources, summed from 0 into that last operand; "supportIncreased" /
 * "supportAdditional" the setup's support clauses (Scorching Beam every enabled support's, another setup Quick Decision's, one term summed
 * from 0); "gearMore" the gear additional key; "recipeAdditional" the recipe's additional lines; "recipeTextAdditional" what the text
 * ledger's gear additional key held from the lines (the gear remainder's subtrahend); "model" Ceaseless Tide's ×0.8; "lineAdditional" the
 * resolver's additional values. `valid` (with `lineParts`): the resolver's sources rebuild its increasedPercent (Object.is) and its
 * additionalPercents (entry by entry): false keeps today's reading at a switched site.
 */
export function castRateTerms(inputs, { lineParts = false } = {}) {
  const { baseRate, recipe, blessings, aimCastSpeedPercent, talent, slate, gear, spirits, lineSpeed, main, beamSpeed, ceaselessTide, speedAdjust } = inputs;
  const owners = { talent, slate, gear, spirits };
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  add("base", { term: "base", group: "base", value: baseRate });
  add("line", { term: "recipe", group: "chain", value: number(recipe?.increased) });
  add("heldBuff", { term: "agility", group: "chain", value: number(blessings?.castSpeedPercent) });
  add("heldBuff", { term: "aim", group: "chain", value: number(aimCastSpeedPercent) });
  for (const [owner, key] of KEY_TERMS) add("line", { term: `${owner}.${key}`, group: "chain", value: number(owners[owner][key]) });
  // Conditional and per-stat lines the shared resolver made active (src/line-effects.js, talent batch chunk 2), and the lines the planner
  // adds to its castSpeed (the Auras' added Cast Speed, Periodic Burst, the Empower and support buffs).
  let valid = true;
  const sources = lineParts && lineSpeed ? (Array.isArray(lineSpeed.sources) ? lineSpeed.sources : null) : [];
  if (!lineParts) add("resolver", { term: "lineSpeed", group: "chain", value: number(lineSpeed?.increasedPercent) });
  else if (!sources) valid = false;
  else for (const item of sources) if (!item?.additional) add(castSpeedSourceLayer(item), { term: "lineSpeed", group: "lineIncreased", source: item.source, text: item.text, value: item.value });
  if (lineParts && sources && lineSpeed) {
    const increased = sources.filter((item) => !item?.additional), additional = sources.filter((item) => item?.additional);
    const held = lineSpeed.additionalPercents || [];
    valid = Object.is(increased.reduce((total, item) => total + item.value, 0), lineSpeed.increasedPercent)
      && additional.length === held.length && additional.every((item, index) => Object.is(number(item.value), number(held[index])));
  }
  if (beamSpeed) {
    for (const line of beamSpeed.filter((item) => !item.additional)) add("support", { term: "support", group: "supportIncreased", source: line.source, text: line.text, value: number(line.value) });
    for (const line of beamSpeed.filter((item) => item.additional)) add("support", { term: "support", group: "supportAdditional", source: line.source, text: line.text, value: number(line.value) });
  } else for (const support of (main?.supports || []).filter((item) => item.enabled !== false && item.name === "Quick Decision")) {
    add("support", { term: "support", group: "supportAdditional", source: `Support: ${support.name}`, value: Number(support.effects?.join(" ").match(QUICK_DECISION_SPEED)?.[1]) || 0 });
  }
  add("line", { term: "gearMore", group: "gearMore", value: number(gear["castSpeedPercent:more"]) });
  if (recipe) {
    for (const line of recipe.additional) add("line", { term: "recipeAdditional", group: "recipeAdditional", source: line.source, text: line.text, value: number(line.value) });
    add("line", { term: "recipeTextAdditional", group: "recipeTextAdditional", value: number(recipe.textAdditional) });
  }
  if (ceaselessTide) add("model", { term: "ceaselessTide", group: "model", value: 0.8 });
  if (!lineParts) for (const value of lineSpeed?.additionalPercents || []) add("resolver", { term: "lineSpeed", group: "lineAdditional", value });
  else for (const item of sources || []) if (item?.additional) add(castSpeedSourceLayer(item), { term: "lineSpeed", group: "lineAdditional", source: item.source, text: item.text, value: item.value });
  return { terms, layers, valid, meta: { lineParts, beamSupports: Boolean(beamSpeed), recipe, speedAdjust } };
}

const TERM_GROUPS = Object.freeze(["base", "chain", "lineIncreased", "supportIncreased", "supportAdditional", "gearMore", "recipeAdditional", "recipeTextAdditional", "model", "lineAdditional"]);
/**
 * The ledger's reducer on its terms (castRateTerms; or their read-back from the pass pool): today's arithmetic in today's order. The increased
 * chain summed from its first operand (never from 0: a -0 first operand stays -0 until a later one), the support increased sum added to it;
 * the support additional values (Quick Decision's one sum on another setup), the gear additional key, and in recipe mode each support
 * value, each recipe additional line and the gear remainder its own factor; × Ceaseless Tide; × the resolver's additional factors.
 */
export function reduceCastRateTerms(terms, { lineParts = false, beamSupports = false, recipe = null, speedAdjust = null } = {}) {
  const groups = Object.fromEntries(TERM_GROUPS.map((group) => [group, []]));
  for (const entry of terms) groups[entry.group].push(entry);
  const baseRate = groups.base[0].value;
  const chain = groups.chain.map((entry) => entry.value);
  if (lineParts) chain.push(number(groups.lineIncreased.reduce((total, entry) => total + entry.value, 0)));
  let increasedPercent = chain.reduce((total, value) => total + value);
  const supportAdditional = beamSupports ? groups.supportAdditional.map((entry) => entry.value) : [groups.supportAdditional.reduce((total, entry) => total + entry.value, 0)];
  const supportIncreased = beamSupports ? groups.supportIncreased.reduce((total, entry) => total + entry.value, 0) : 0;
  const supportPercent = supportAdditional.reduce((total, value) => total + value, 0);
  increasedPercent += supportIncreased;
  const gearMore = groups.gearMore[0].value;
  const additionalPercent = gearMore + supportPercent;
  const increasedFactor = Math.max(0, 1 + increasedPercent / 100);
  // Recipe: the support's and each line's additional Cast Speed multiply on their own; what the gear key holds beyond the lines stays one term.
  const gearRemainder = recipe ? gearMore - groups.recipeTextAdditional[0].value : 0;
  const additionalTerms = recipe ? [...(supportAdditional.length ? supportAdditional : [0]), ...groups.recipeAdditional.map((entry) => entry.value), ...(Math.abs(gearRemainder) > 1e-9 ? [gearRemainder] : [])] : [additionalPercent];
  const tide = groups.model.length ? groups.model[0].value : 1;
  const additionalFactor = additionalTerms.reduce((factor, value) => factor * Math.max(0, 1 + value / 100), 1) * tide
    * groups.lineAdditional.reduce((factor, entry) => factor * Math.max(0, 1 + number(entry.value) / 100), 1);
  return {
    recipe: recipe ? { mode: "recipe", additionalLines: recipe.additional, unread: { differences: recipe.differences } } : { mode: speedAdjust ? speedPathMode() : "text" },
    baseRate,
    ceaselessTideSpeedFactor: tide,
    aimCastSpeedPercent: groups.chain.find((entry) => entry.term === "aim").value,
    increasedPercent,
    additionalPercent,
    castsPerSecond: baseRate * increasedFactor * additionalFactor
  };
}

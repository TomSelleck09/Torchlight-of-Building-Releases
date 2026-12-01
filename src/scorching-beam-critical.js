import { critOnlyLinesFor } from "./crit-only-lines.js";
import { selenaScorchingBeamStrippedBaseline } from "./data/stats/selena-scorching-beam-stripped-baseline.js";
import { supportEffectsFor, criticalStrikeRatingIncreasePercent } from "./support-effects.js";
import { controlSpellCriticalRatingPercent } from "./support-model.js";
import { critPathMode } from "./recipe-hit-layers.js";
import { critChanceOverTime, timeShareOf } from "./crit-time-states.js";
import { ailmentRecordTags } from "./ailment-record-tags.js";
import { markTaggedCritParts } from "./hit-level-terms.js";

const value = (object, key) => Number(object?.[key]) || 0;

// Which Critical Strike Damage an ailment's own read (Instant Smash) admits (W9 step 4; research/node-114-trace-2026-11-03.md §8 #3;
// research/oq-r1-r2-rea-2026-11-04.md "Instant Smash first"): "record" (default since the user decision of 2026-11-04, the SS14 client's
// reading) leaves out the writes scoped to a skill type or tag, because the ailment request's tags pass a filter that keeps only the
// inflicting skill's own id and the 7 whitelisted config_skill_tag rows (src/ailment-record-tags.js); "legacy" (the parity toggle) reads
// the model's crit damage, every scoped line included. TLI_AILMENT_CRIT_SCOPE=legacy (environment or globalThis) or setAilmentCritScopeMode.
let ailmentCritScopeOverride = null;
export const ailmentCritScopeMode = () => ((ailmentCritScopeOverride ?? globalThis.TLI_AILMENT_CRIT_SCOPE ?? globalThis.process?.env?.TLI_AILMENT_CRIT_SCOPE) === "legacy" ? "legacy" : "record");
export const setAilmentCritScopeMode = (mode) => { ailmentCritScopeOverride = mode === "record" || mode === "legacy" ? mode : null; };

// The stripped Scorching Beam panel has 5% spell crit chance, equivalent to
// 500 rating at 100 rating per chance point. Rating is never a chance bonus.
// Conditional crit lines that only apply in combat (the town panel omits them).
// Two wordings (2026-10-15): "per recent Critical Strike" (stacks from crit hits) and "per recent non-Critical Strike"
// (stacks from non-crit hits). Nether King's Ultimate node is the second (reference data current text and the SS14 game record 298044,
// whose effect is unchanged from SS13; the SS13 catalog's "per recent Critical Strike" was a mis-wording, normalized on read
// in src/talent-text-migrations.js). The first wording stays for any item that really says it.
const recentCritStack = /^\+([\d.]+)% Critical Strike Damage per recent (non-)?Critical Strike, up to (\d+) stacks?$/i;
// The "recent" window for both wordings: 4 s (the planner's convention for "recently"; provisional).
export const RECENT_STRIKE_WINDOW_SECONDS = 4;
const versusAilment = /^\+([\d.]+)% Critical Strike Damage against enemies affected by Ailments$/i;
const perFireResistance = /^For every 1% Fire Resistance, \+([\d.]+)% Critical Strike Damage, up to \+([\d.]+)%$/i;

// Expected number of recent-crit stacks: crits in the last `windowSeconds`, capped.
// The same count serves "recent non-Critical Strike" stacks when given the non-crit hit rate.
export function expectedRecentCritStacks(critsPerSecond, cap, windowSeconds = RECENT_STRIKE_WINDOW_SECONDS) {
  const mean = Math.max(0, critsPerSecond) * windowSeconds;
  let expected = 0, probability = Math.exp(-mean), cumulative = 0;
  for (let count = 0; count < cap; count++) { expected += count * probability; cumulative += probability; probability *= mean / (count + 1); }
  return expected + cap * Math.max(0, 1 - cumulative);
}

// Scoped crit damage from origins no total counts (gear-pact batch G8 / G10): gear, kismet, pact and memory copies of
// "+X% Spell Critical Strike Damage" (Spell-only, like the talent / slate totals: the attack path removes it) and
// "+X% Fire Skill Critical Strike Damage" (skills with the Fire tag, Spell or Attack). Talent and slate copies of the
// Spell line stay with their totals above; a Fire Skill line on a talent or slate has no reader yet.
const SCOPED_CRIT_ORIGINS = new Set(["gear", "kismet", "pact", "memory"]);
const SCOPED_CRIT_DAMAGE = /^\+(\d+(?:\.\d+)?)% (Spell|Fire Skill) Critical Strike Damage$/i;
// Residual batch: crit lines scoped to a skill tag no total reads ("+30% Projectile Critical Strike Rating", "+160% Ranged
// Attack Critical Strike Rating", "+80% Critical Strike Rating for Melee Skills", "+35 Attack Projectile Skill Critical Strike
// Rating", "+65% Cold Skill Critical Strike Damage", "+15% Projectile Critical Strike Damage"), from every origin: they reach the
// hits of a skill carrying every tag the scope names. (Spell / Fire Skill keep the origin-limited reader above.)
// "Fire Spell" (Fiery Oath, chunk 12; game record 261970880: attr 4802 flat on the tags Spell 6001100 and Fire 6001030 together).
// "Tangle" (Old Grudge, record 1378893: attr 4802 mod 1 on tag 6400008, the tag the Tangle trigger routine puts on a Tangle's casts;
// research/use-events-rea-2026-11-04.md §1): it reaches a Tangle-fired cast, whose crit main carries TANGLE_CAST_TAG
// (src/tangle-model.js tangleCastCritMain).
const TAG_SCOPE = "(Projectile|Ranged|Melee|Area|Attack Projectile Skill|Ranged Attack|Melee Attack|Physical Skill|Cold Skill|Lightning Skill|Erosion Skill|Fire Spell|Tangle)";
const TAGGED_CRIT = [
  [new RegExp(`^\\+(\\d+(?:\\.\\d+)?)% ${TAG_SCOPE} Critical Strike (Rating|Damage)$`, "i"), (m) => ({ value: Number(m[1]), scope: m[2], kind: m[3].toLowerCase() === "rating" ? "ratingPercent" : "damage" })],
  [new RegExp(`^\\+(\\d+(?:\\.\\d+)?)% Critical Strike (Rating|Damage) for ${TAG_SCOPE} Skills$`, "i"), (m) => ({ value: Number(m[1]), scope: m[3], kind: m[2].toLowerCase() === "rating" ? "ratingPercent" : "damage" })],
  // "+X% Attack Critical Strike Damage" (also the lower-case "attack" wording: Memory of Origin, Fury Heart): crit damage on Attack
  // hits (batch 1 2026-10-27; before, no reader). Attack Critical Strike Rating stays the weapon model's (src/weapon-damage-model.js).
  [/^([+-]?\d+(?:\.\d+)?)% Attack Critical Strike Damage$/i, (m) => ({ value: Number(m[1]), scope: "Attack", kind: "damage" })],
  [new RegExp(`^([+-]\\d+(?:\\.\\d+)?) ${TAG_SCOPE} Critical Strike Rating$`, "i"), (m) => ({ value: Number(m[1]), scope: m[2], kind: "ratingFlat" })]
];
const scopeTags = (scope) => String(scope).replace(/ Skill$/i, "").split(/\s+/).map((tag) => tag[0].toUpperCase() + tag.slice(1).toLowerCase());
/** The tag-scoped crit rule a line follows ({ value, tags, kind }) or null. */
export function classifyTaggedCritLine(text) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  for (const [pattern, build] of TAGGED_CRIT) { const match = clean.match(pattern); if (match) { const rule = build(match); return { ...rule, tags: scopeTags(rule.scope) }; } }
  return null;
}
// `parts` (slice 3.6, optional): each rating line's { line, kind, value } is pushed there in list order, beside the sums (the spell crit
// terms register them line by line; the returned object is unchanged).
export function taggedCritLines(modifierTexts, main, parts = null) {
  const tags = new Set(main?.tags || []);
  const out = { ratingPercent: 0, ratingFlat: 0, damage: [] };
  for (const line of modifierTexts) {
    const rule = classifyTaggedCritLine(line.text);
    if (!rule || !rule.tags.every((tag) => tags.has(tag))) continue;
    const value = rule.value * (line.multiplier ?? 1);
    if (rule.kind === "damage") out.damage.push({ source: line.source, text: line.text, value });
    else { out[rule.kind] += value; if (parts) parts.push({ line, kind: rule.kind, value }); }
  }
  return out;
}

function scopedCritDamageLines(modifierTexts, main) {
  const tags = new Set(main?.tags || []);
  const out = [];
  for (const line of modifierTexts) {
    if (!SCOPED_CRIT_ORIGINS.has(line.origin)) continue;
    const match = String(line.text).trim().match(SCOPED_CRIT_DAMAGE);
    if (!match) continue;
    const valueOf = Number(match[1]) * (line.multiplier ?? 1);
    if (/^Spell$/i.test(match[2])) out.push({ source: line.source, text: line.text, value: valueOf, spellOnly: true });
    else if (tags.has("Fire")) out.push({ source: line.source, text: line.text, value: valueOf });
  }
  return out;
}

// The crit this model's own line readers take from one modifier line (the tag-scoped, origin-scoped, Sentry and additional-rating
// readers below), for the recipe step's per-line comparison (src/recipe-hit-aggregates.js; research/recipe-interpreter-step1-2026-10-25.md
// §15). The talent / slate / gear / pact totals are read there with their own parsers. Derived lines (resolved conditions) and the
// combat-only lines (recent strikes, against ailing enemies, per Fire Resistance) are not included: they keep their readers.
export function critLineReading(line, main) {
  const out = { flat: 0, increased: 0, additional: [], damage: 0, spellOnlyDamage: 0 };
  if (!line || line.lineEffect) return out;
  const tagged = taggedCritLines([line], main);
  out.flat += tagged.ratingFlat; out.increased += tagged.ratingPercent;
  for (const item of tagged.damage) out.damage += item.value;
  for (const item of scopedCritDamageLines([line], main)) { out.damage += item.value; if (item.spellOnly) out.spellOnlyDamage += item.value; }
  if ((main?.tags || []).includes("Sentry")) {
    const match = String(line.text).trim().match(/^([+-]?\d+(?:\.\d+)?)% Sentry Skill Critical Strike (Rating|Damage)$/i);
    if (match) { const amount = Number(match[1]) * (line.multiplier ?? 1); if (match[2].toLowerCase() === "rating") out.increased += amount; else out.damage += amount; }
  }
  if (line.origin !== "derived") {
    const match = String(line.text).trim().match(/^([+-]?\d+(?:\.\d+)?)% additional (?:Spell |Attack and Spell )?Critical Strike Rating$/i);
    if (match) out.additional.push(Number(match[1]) * (line.multiplier ?? 1));
  }
  return out;
}

// `castsPerSecond` is the hit-event rate the recent-strike stacks count (the beam's cast rate; a skill hit's deduped
// hits/s, src/skill-hit-model.js strikeHitsPerUse). `strikeCritChancePercent` overrides the crit chance those strikes roll
// (an attack's weapon crit chance); it defaults to this model's spell crit chance.
/** "Guaranteed to land Critical Strikes" on the player (a gear / Dirge line; a Follower skill's own "This skill is …" is not it). */
export const GUARANTEED_CRIT_LINE = /^Guaranteed to land Critical Strikes$/i;
export const CRIT_NO_EXTRA_DAMAGE_LINE = /^Critical Strikes cannot deal additional damage$/i;
/** "Cannot inflict Critical Strike(s)" on the player (label 3001211: game affix 101070012; SS14 client 0x141fc07a0 checks it first). */
export const CANNOT_CRIT_LINE = /^Cannot inflict Critical Strikes?\.?$/i;
/**
 * The share of time the player cannot crit (label 3001211): 1 with a held "Cannot inflict Critical Strike" line, else the part-time
 * windows marked `lineEffect.cannotCrit` (Ash, src/combat-states.js) combined as independent states. SS14 client (research/oq-r3-r4-rea-2026-11-04.md
 * legendary-guaranteed-crit): "cannot crit" is checked before "guaranteed" (label 3001120), so it wins over a guaranteed crit.
 */
export function cannotCritShare(modifierTexts = []) {
  const own = (line) => !["follower", "minion"].includes(line?.origin);
  if (modifierTexts.some((line) => own(line) && !line.lineEffect?.timeShare && CANNOT_CRIT_LINE.test(String(line?.text ?? "").trim()))) return 1;
  let none = 1;
  for (const line of modifierTexts) if (own(line) && line.lineEffect?.cannotCrit) none *= 1 - Math.min(1, Math.max(0, Number(line.lineEffect.timeShare ?? 1)));
  return 1 - none;
}
export const hasGuaranteedCrit = (modifierTexts = []) => modifierTexts.some((line) => GUARANTEED_CRIT_LINE.test(String(line?.text ?? "").trim()) && !["follower", "minion"].includes(line?.origin));

// `critAdjust` (recipe step 3, research/recipe-interpreter-step1-2026-10-25.md §15): src/recipe-hit-aggregates.js critRecipeAdjuster —
// each line the game recipe places takes the recipe's crit (4802 / 4803 by skill tag) in place of the text reading (the TLI_CRIT_PATH
// toggle that kept the text readers was retired in slice 3.10).
//
// Slice 3.6 (unification step 3, 2026-11-28; the step 3 brief B.2 row 3.6): the spell crit rating is its terms (spellCritTerms) and one
// reducer (reduceSpellCritTerms), today's arithmetic in today's order: the flat chain (the four key totals, the resolved lines' flat rating,
// the tag-scoped flat rating, the recipe's flat delta), the increased chain (the seven key totals, Critical Strike Rating Increase, the
// resolved and Sentry lines' rating, the tag-scoped rating, Control Spell, the census support crit, the recipe's increased delta), the
// additional chain (the resolved and plain additional lines' factor, the recipe's additional factor), the part-time terms and the Lucky
// Critical Strike sources, which critChanceOverTime reads unchanged (src/crit-time-states.js: the time states and Lucky per state stay
// its own). Without a `speedPool` handle (ledger mode, TLI_POOL_SPEED=ledger since slice 3.9's flip, and every direct caller) the reducer runs on the
// terms with each aggregate as one operand. With one (src/speed-pool.js spellCritHandle, TLI_POOL_SPEED=pool / oracle) the terms are
// registered in the pass pool line by line, by producer (CRIT_RATING_LAYERS), and read back, checked entry by entry, and reduced; the
// per-line parts rebuild each aggregate in the order the scan accumulates it, checked by Object.is: a miss keeps today's reading, counted
// as a fallback. Crit damage (attr 4803), the crit-only lines, the guaranteed and cannot-crit flags and the Instant Smash ailment-record
// scope stay outside (the brief B.3: not step 3's).
let corruptParts = null; // test hook: (parts) → void, mutates a copy of the scan's parts before the pooled terms (the guard must fall back)
export const setSpellCritPartsCorruption = (fn) => { corruptParts = typeof fn === "function" ? fn : null; };
export function scorchingBeamCritical(args = {}) {
  const { main, fireResistanceTotalPercent = 0, castsPerSecond = 0, targetHasAilment = false, strikeCritChancePercent = null, critAdjust = null, speedPool = null } = args;
  const inputs = spellCritInputs(args);
  const { modifierTexts, baseline, talent, slate, gear, spirits, lineCrit, tagged, recipeAdjust } = inputs;
  const legacyRating = () => reduceSpellCritTerms(spellCritTerms(inputs).terms);
  let ratingPart;
  if (!speedPool) ratingPart = legacyRating();
  else {
    let partsInputs = inputs;
    if (corruptParts) { partsInputs = { ...inputs, parts: Object.fromEntries(Object.entries(inputs.parts).map(([name, list]) => [name, [...list]])) }; corruptParts(partsInputs.parts); }
    const pooled = spellCritTerms(partsInputs, { lineParts: true });
    ratingPart = speedPool.terms(pooled.terms, pooled.layers, reduceSpellCritTerms, { legacy: legacyRating, valid: pooled.valid });
  }
  const { baseRating, flatRating, increasedRatingPercent, luckyCrit, luckyCritCombat, timeStates } = ratingPart;
  // The rating shown is the time average (the single-rating reading before 2026-10-27); the chance comes from the states.
  const rating = timeStates.averagedRating;
  // "Guaranteed to land Critical Strikes" (Pantheon's Elegy: God of War's Dirge; game affix 937538880, node 107 label 3001120, a
  // flag): every hit crits (legendary audit batch 1, 2026-10-22). Crit never reaches ailments or Reaps (user-confirmed), so only
  // the hit share changes. Whether it overrides a "-100% Critical Strike Rating" line (Genius Battlegear) is not sourced: it does
  // here (SS14 client: the guaranteed branch never reads the chance). "Cannot inflict Critical Strike" (label 3001211) is checked first
  // and wins (research/oq-r3-r4-rea-2026-11-04.md), so a guaranteed crit holds only outside those windows (Ash's uptime).
  const guaranteedCrit = hasGuaranteedCrit(modifierTexts);
  const noCritShare = cannotCritShare(modifierTexts);
  // "Critical Strikes cannot deal additional damage" (Silent Aria): record 861697408 fixes attr 4803 at 100, so the hit engines give a crit 100% and keep the crit-only additional
  // lines (chunk 12). The crit damage figures below stay as the panel shows them (Instant Smash reads them; provisional).
  const critNoExtraDamage = modifierTexts.some((line) => CRIT_NO_EXTRA_DAMAGE_LINE.test(String(line?.text ?? "").trim()) && !["follower", "minion"].includes(line?.origin));
  const criticalChancePercent = noCritShare >= 1 ? 0 : guaranteedCrit ? 100 * (1 - noCritShare) : timeStates.chancePercent;
  // Per-group breakdown for display; the sum is unchanged.
  const increasedCriticalDamageSources = [
    { source: "Gear", value: value(gear, "criticalStrikeDamagePercent:increased") },
    { source: "Talents", value: value(talent, "criticalStrikeDamagePercent") },
    { source: "Slates", value: value(slate, "criticalStrikeDamagePercent") },
    { source: "Pacts", value: value(spirits, "criticalStrikeDamagePercent") },
    // "+X% Spell Critical Strike Damage" talents and slate copies (talent batch T2; shared parser
    // src/talent-text-effects.js). Spell-only: the attack path removes it (spellOnlyCriticalDamagePercent).
    { source: "Talents (Spell)", value: value(talent, "spellCriticalStrikeDamagePercent"), spellOnly: true },
    { source: "Slates (Spell)", value: value(slate, "spellCriticalStrikeDamagePercent"), spellOnly: true },
    ...lineCrit.damage,
    ...scopedCritDamageLines(modifierTexts, main).map((item) => ({ ...item, scoped: true })),
    ...tagged.damage.map((item) => ({ ...item, scoped: true })),
    // The recipe's crit damage where it differs from the text reading of a line (one entry per line; none when they agree).
    ...(recipeAdjust?.sources || []).map((item) => ({ ...item, recipeAdjust: true }))
  ].filter((item) => item.value);
  const spellOnlyCriticalDamagePercent = increasedCriticalDamageSources.filter((item) => item.spellOnly).reduce((sum, item) => sum + item.value, 0);
  const increasedCriticalDamagePercent = increasedCriticalDamageSources.reduce((sum, item) => sum + item.value, 0);
  const fireResistanceSources = modifierTexts.map((line) => ({ line, match: line.text.match(perFireResistance) })).filter((item) => item.match)
    .map(({ line, match }) => ({ source: line.source, text: line.text, value: Math.min(Number(match[2]), Number(match[1]) * Math.max(0, fireResistanceTotalPercent)) }));
  const fireResistanceCriticalDamagePercent = fireResistanceSources.reduce((sum, item) => sum + item.value, 0);
  const criticalDamagePercent = Math.max(100, baseline.spellCriticalStrikeDamagePercent + increasedCriticalDamagePercent + fireResistanceCriticalDamagePercent);
  // Combat-only additions: recent-crit stacks and bonuses against ailing targets.
  const strikeChance = Math.max(0, Math.min(100, strikeCritChancePercent ?? criticalChancePercent));
  // Crit hits/s keep this model's spell chance (unchanged; the ailment model's recent-crit lines read it too).
  const critsPerSecond = castsPerSecond * criticalChancePercent / 100;
  // Non-crit hits/s for "per recent non-Critical Strike" (2026-10-15): hits/s × (1 − crit chance), with the strikes' own
  // chance (an attack's weapon crit when given).
  const nonCritsPerSecond = Math.max(0, castsPerSecond) * (1 - strikeChance / 100);
  const conditionalSources = [];
  for (const line of modifierTexts) {
    let match = String(line.text).match(recentCritStack);
    if (match) {
      const nonCrit = Boolean(match[2]);
      const rate = nonCrit ? nonCritsPerSecond : critsPerSecond;
      const shownChance = nonCrit ? strikeChance : criticalChancePercent;
      const stacks = expectedRecentCritStacks(rate, Number(match[3]));
      const round = (number) => Math.round(number * 1000) / 1000;
      const reason = `${nonCrit ? "non-Critical Strikes" : "Critical Strikes"} in the last ${RECENT_STRIKE_WINDOW_SECONDS} s (provisional window): ${round(rate)}/s${nonCrit ? ` (${round(castsPerSecond)} hits/s × (1 − ${round(shownChance)}% crit))` : ` (${round(castsPerSecond)} hits/s × ${round(shownChance)}% crit)`}, cap ${match[3]}`;
      conditionalSources.push({ source: line.source, text: line.text, value: Number(match[1]) * stacks * (line.multiplier ?? 1), stacks, nonCrit, strikesPerSecond: rate, reason });
      continue;
    }
    match = line.text.match(versusAilment);
    if (match && targetHasAilment) conditionalSources.push({ source: line.source, text: line.text, value: Number(match[1]) * line.multiplier });
  }
  const combatCriticalDamagePercent = criticalDamagePercent + conditionalSources.reduce((sum, item) => sum + item.value, 0);
  // The Critical Strike Damage an ailment's own read admits (Instant Smash, game affix 11688709: node 114 from 48031 fromMod 5, read
  // with the Trauma record's query; research/node-114-trace-2026-11-03.md §8 #3): the untagged writes and the ailment's own, never a
  // write scoped to a skill type or tag (Spell, Attack, Fire Skill, Projectile, Sentry, Channeled, Area, Persistent, Terra, Main Skill …),
  // because the ailment request keeps only the inflicting skill's id and the 7 whitelisted config_skill_tag rows (SS14 client, proven filter;
  // the record's own build has two inferred links: research/oq-r1-r2-rea-2026-11-04.md, open question `ailment-record-skill-tags`). The
  // recipe's per-line differences are read again with only the whitelisted tags the skill carries (src/ailment-record-tags.js; the model's
  // Spell reach, its Spell-only part left out). The Fire Resistance crit damage and the conditional (recent-strike) lines stay.
  // Default since the user decision of 2026-11-04 (was held behind TLI_AILMENT_CRIT_SCOPE=record); TLI_AILMENT_CRIT_SCOPE=legacy reads the
  // model's crit damage, every scoped line included.
  const scoped = ailmentCritScopeMode() === "record";
  const recipeUntagged = scoped && critAdjust && critPathMode() === "recipe" ? critAdjust({ ...(main || {}), tags: ailmentRecordTags(main?.tags) }, modifierTexts) : null;
  const ailmentSources = [
    ...increasedCriticalDamageSources.filter((item) => !item.spellOnly && !item.scoped && !item.recipeAdjust),
    ...(recipeUntagged?.sources || []).filter((item) => !item.spellOnly && item.value)
  ];
  const ailmentCriticalDamagePercent = scoped ? Math.max(100, baseline.spellCriticalStrikeDamagePercent + ailmentSources.reduce((sum, item) => sum + item.value, 0) + fireResistanceCriticalDamagePercent) : criticalDamagePercent;
  const ailmentCombatCriticalDamagePercent = scoped ? ailmentCriticalDamagePercent + conditionalSources.reduce((sum, item) => sum + item.value, 0) : combatCriticalDamagePercent;
  const ailmentExcludedCriticalDamageSources = scoped ? increasedCriticalDamageSources.filter((item) => item.spellOnly || item.scoped) : [];
  // Crit-only support lines ("+X% additional damage for the supported skill when it lands a Critical Strike": Critical
  // Strike Damage Increase) multiply the crit hits only (research/support-batch-2026-10-12.md B1). The factor is applied
  // by the caller to the beam hit cycle (src/planner.js); it never reaches Ignite or any DoT, and the crit damage
  // figures above stay without it (Instant Smash and the town panel read those). Skill hits apply their own.
  const critOnlySources = [...(supportEffectsFor(main, { engine: main?.name === "Scorching Beam" ? "scorching-beam" : undefined }).critOnlyAdditional || [])
    .map((line) => ({ source: line.source, text: line.text, value: line.value })),
    // Build-wide "+X% additional damage on [<Tag>] Critical Strike" lines (src/crit-only-lines.js; residual batch A-2).
    ...critOnlyLinesFor(modifierTexts, main?.tags || [])];
  const critOnlyFactor = critOnlySources.reduce((factor, line) => factor * (1 + line.value / 100), 1);
  return { recipe: recipeAdjust ? { mode: "recipe", unread: { differences: recipeAdjust.differences } } : { mode: critAdjust ? critPathMode() : "text" }, guaranteedCrit, cannotCritShare: noCritShare, critNoExtraDamage, taggedCrit: tagged, critOnlyFactor, critOnlySources, spellOnlyCriticalDamagePercent, luckyCrit, luckyCritCombat, critStates: timeStates.terms.length ? { states: timeStates.states, terms: timeStates.terms, averagedChancePercent: timeStates.averagedChancePercent } : null, lineCrit, baseRating, flatRating, increasedRatingPercent, rating, criticalChancePercent, baseCriticalDamagePercent: baseline.spellCriticalStrikeDamagePercent, increasedCriticalDamageSources, criticalDamagePercent, fireResistanceCriticalDamagePercent, fireResistanceSources, combatCriticalDamagePercent, conditionalSources, ailmentCriticalDamagePercent, ailmentCombatCriticalDamagePercent, ailmentExcludedCriticalDamageSources, critsPerSecond, nonCritsPerSecond };
}

// The spell crit rating's producer layers (slice 3.6; src/speed-pool.js SPEED_SWITCHED_SITES lists each one's sub-site): "base" the stripped
// Scorching Beam panel's 500 rating; "line" the build's own lines (the talent / slate / gear / pact key totals, a plain line's tagged,
// Sentry or additional rating, the Lucky Critical Strike line, the recipe's deltas); "resolver" a line the line resolver made active (a
// conditional or per-stat body, and the planner's own line transforms: per level, Damage Enhancement, Spell to Attack); "combatState",
// "follower", "heroModule", "origin", "empowerBuff" those producers' derived lines (their lineEffect key); "auraBuff" an Aura's added effect
// (src/aura-gained-effects.js, key auraGainedEffect); "support" the setup's support crit (Critical Strike Rating Increase, Control Spell, the
// census support crit); "model" Towering Presence's share of the main-hand weapon's rating (src/towering-presence.js).
export const CRIT_RATING_LAYERS = Object.freeze(["base", "line", "resolver", "combatState", "follower", "heroModule", "origin", "auraBuff", "empowerBuff", "support", "model"]);
const LINE_EFFECT_LAYERS = Object.freeze({ combatState: "combatState", follower: "follower", heroModule: "heroModule", origin: "origin", empowerBuff: "empowerBuff", auraGainedEffect: "auraBuff" });
/** A line's crit rating producer layer (CRIT_RATING_LAYERS): a planner-made line by its lineEffect key, any other line "line". */
export const critRatingLayerOf = (line) => (line?.lineEffect ? LINE_EFFECT_LAYERS[line.lineEffect.key] ?? "resolver" : "line");

/**
 * The spell crit model's scan of its call's inputs (slice 3.6): today's loops, unchanged, build the aggregates the result echoes (`lineCrit`,
 * `tagged`, the part-time terms) and the recipe adjuster's reading; beside them each line's part is recorded in the order it is accumulated
 * (`parts`), for the terms' per-line form. `modifierTexts` is the call's own list (the recipe adjuster's memo is keyed by its identity).
 */
export function spellCritInputs({ main, talentSlate, equipment, pact, modifierTexts = [], critAdjust = null } = {}) {
  const baseline = selenaScorchingBeamStrippedBaseline.damage;
  const baseRating = baseline.spellCriticalStrikeChancePercent * 100;
  const talent = talentSlate?.candidateTalent || {};
  const slate = talentSlate?.candidateSlate || {};
  const gear = equipment?.candidate || {};
  const spirits = pact?.totals || {};
  // Each part: { value, layer, line?, source, text }, in the order its aggregate accumulates it.
  const parts = { ratingSupport: [], lineRating: [], lineFlat: [], lineAdditional: [], taggedFlat: [], taggedPercent: [], census: [], partTimeLines: [], lucky: [] };
  const partOf = (line, amount, layer = critRatingLayerOf(line)) => ({ value: amount, layer, line, source: line?.source, text: line?.text });
  const criticalRatingSupportPercent = (main?.supports || [])
    .filter((support) => support.name === "Critical Strike Rating Increase" && support.enabled !== false)
    // +5% per support level with no cap (reference data Support_Skill: Lv1 +135%, Lv21 +235%, Lv41 +335%); the earlier Lv.21 cap was
    // unsourced (B6, research/support-batch-2026-10-12.md) and is removed.
    .reduce((total, support) => { const amount = criticalStrikeRatingIncreasePercent(support.effectiveLevel || support.level || 20); parts.ratingSupport.push({ value: amount, layer: "support", source: `Support: ${support.name}`, text: "Critical Strike Rating" }); return total + amount; }, 0);
  // Derived lines (origin buff / resolved conditions) carrying crit: "+X% [Spell ]Critical Strike Rating / Damage".
  const lineCrit = { rating: 0, damage: [] };
  // Sentry Skill crit lines (talent batch chunk 4, §5.4): Sentries use the player's stats (manual rule 1001011723), so
  // "+X% Sentry Skill Critical Strike Rating / Damage" are the player's crit lines scoped to Sentry skills.
  const sentrySkill = (main?.tags || []).includes("Sentry");
  for (const line of sentrySkill ? modifierTexts : []) {
    const match = String(line.text).trim().match(/^([+-]?\d+(?:\.\d+)?)% Sentry Skill Critical Strike (Rating|Damage)$/i);
    if (!match) continue;
    const amount = Number(match[1]) * (line.multiplier ?? 1);
    if (match[2].toLowerCase() === "rating") lineCrit.rating += amount, lineCrit.sentryRating = (lineCrit.sentryRating || 0) + amount, parts.lineRating.push(partOf(line, amount));
    else lineCrit.damage.push({ source: line.source, value: amount, text: line.text, scoped: true });
  }
  // Part-time crit terms (`lineEffect.timeShare`; research/lucky-crit-mechanics-2026-10-27.md): read at their full value (the line's
  // time average ÷ its share) as on / off states (src/crit-time-states.js); their crit damage stays time-averaged.
  const partTime = [];
  const partTimeOf = (line, term) => { partTime.push(term); parts.partTimeLines.push(line); };
  for (const line of modifierTexts.filter((item) => item.lineEffect)) {
    const text = String(line.text).trim();
    const share = timeShareOf(line);
    // A conditional Lucky Critical Strike grant (src/combat-states.js luckyCritGrants): permanent, or a part-time term.
    if (line.lineEffect.luckyCrit) { if (share) partTimeOf(line, { share, luckyRolls: 2, source: line.source, text }); else { lineCrit.luckyGrant = true; parts.lucky.push({ ...partOf(line, 1), kind: "grant" }); } continue; }
    let match = text.match(/^([+-]?\d+(?:\.\d+)?)% (?:Spell )?Critical Strike Rating$/i);
    if (match && share) { partTimeOf(line, { share, increased: Number(match[1]) * (line.multiplier ?? 1) / share, source: line.source, text }); continue; }
    if (match) { const amount = Number(match[1]) * (line.multiplier ?? 1); lineCrit.rating += amount; parts.lineRating.push(partOf(line, amount)); continue; }
    // "+X% additional Critical Strike Rating" (Cohesion × its next-Main-Skill share; core audit batch B3, game node 624 on attr
    // 4802): its own multiplier on the rating after the increased layer.
    match = text.match(/^([+-]?\d+(?:\.\d+)?)% additional (?:Spell |Attack and Spell )?Critical Strike Rating$/i);
    if (match && share) { partTimeOf(line, { share, additionalFactor: Math.max(0, 1 + Number(match[1]) * (line.multiplier ?? 1) / share / 100), source: line.source, text }); continue; }
    if (match) { const factor = Math.max(0, 1 + Number(match[1]) * (line.multiplier ?? 1) / 100); lineCrit.additionalFactor = (lineCrit.additionalFactor ?? 1) * factor; parts.lineAdditional.push(partOf(line, factor)); continue; }
    // Flat rating from a derived line (Origin of Fire: "+115 Attack and Spell Critical Strike Rating"; residual batch A2-origin).
    // A plain "+N Critical Strike Rating" body (the revived Frostbitten Critical Strike Rating family; "… when Unarmed") is the
    // general rating, which Spells take too.
    match = text.match(/^([+-]\d+(?:\.\d+)?) (?:(?:Attack and )?Spell )?Critical Strike Rating$/i);
    if (match && share) { partTimeOf(line, { share, flat: Number(match[1]) * (line.multiplier ?? 1) / share, source: line.source, text }); continue; }
    if (match) { const amount = Number(match[1]) * (line.multiplier ?? 1); lineCrit.flat = (lineCrit.flat || 0) + amount; parts.lineFlat.push(partOf(line, amount)); continue; }
    match = text.match(/^([+-]?\d+(?:\.\d+)?)% (Spell )?Critical Strike Damage$/i);
    if (match) lineCrit.damage.push({ source: line.source, value: Number(match[1]) * (line.multiplier ?? 1), text: line.derivedFrom || text, ...(match[2] ? { spellOnly: true } : {}) });
  }
  // A plain "+X% additional Critical Strike Rating" line (a Momentum legendary's second line) multiplies the rating the same way.
  for (const line of modifierTexts.filter((item) => !item.lineEffect && item.origin !== "derived")) {
    const match = String(line.text).trim().match(/^([+-]?\d+(?:\.\d+)?)% additional (?:Spell |Attack and Spell )?Critical Strike Rating$/i);
    if (match) { const factor = Math.max(0, 1 + Number(match[1]) * (line.multiplier ?? 1) / 100); lineCrit.additionalFactor = (lineCrit.additionalFactor ?? 1) * factor; parts.lineAdditional.push(partOf(line, factor)); }
  }
  // Towering Presence (src/towering-presence.js; core audit batch B5): a share of the main-hand weapon's rating joins the base rating
  // of Spell skills (game affix 838374, node 339: flat 4802 tagged Spell), before the increased layer like the other flat rating.
  if ((main?.tags || []).includes("Spell")) for (const line of modifierTexts) if (line.spellBaseCritRating?.value > 0) { lineCrit.flat = (lineCrit.flat || 0) + line.spellBaseCritRating.value; parts.lineFlat.push(partOf(line, line.spellBaseCritRating.value, "model")); }
  // Tag-scoped crit lines: a part-time one's rating joins the states, its crit damage stays time-averaged.
  const taggedParts = [];
  const tagged = taggedCritLines(modifierTexts.filter((line) => !timeShareOf(line)), main, taggedParts);
  for (const part of taggedParts) (part.kind === "ratingFlat" ? parts.taggedFlat : parts.taggedPercent).push(partOf(part.line, part.value));
  // Slice 3.7: an attack hit reads this object as its tag-scoped crit (src/skill-hit-model.js, `crit.taggedCrit`): its parts in list order,
  // kept beside it (a WeakMap, src/hit-level-terms.js), so the hit's crit terms register each line.
  markTaggedCritParts(tagged, taggedParts);
  for (const line of modifierTexts.filter((item) => timeShareOf(item))) {
    const share = timeShareOf(line), one = taggedCritLines([line], main);
    tagged.damage.push(...one.damage);
    if (one.ratingPercent || one.ratingFlat) partTimeOf(line, { share, increased: one.ratingPercent / share, flat: one.ratingFlat / share, source: line.source, text: line.text });
  }
  const recipeAdjust = critAdjust && critPathMode() === "recipe" ? critAdjust(main, modifierTexts) : null;
  // Control Spell's "-50% Critical Strike Rating for the supported skill" (support progression data).
  const controlSpellPercent = (main?.supports || []).some((support) => support.name === "Control Spell" && support.enabled !== false) ? controlSpellCriticalRatingPercent() : 0;
  // Census item #2 support crit (Frostbloom's Frostbite-scaled rating; src/support-effects.js "censusCrit").
  // A census clause of kind "ratingFlat" (Deep Chill's "+80 Critical Strike Rating against Frozen enemies", record 758886208: node 101,
  // attr 4802 mod 1) is flat rating, before the increased layer; the others (Frostbloom's) join the increased percent.
  const censusCrit = (main?.supportEffects?.crit || []).filter((line) => line.census);
  for (const line of censusCrit.filter((item) => item.kind === "ratingFlat")) { lineCrit.flat = (lineCrit.flat || 0) + line.value; parts.lineFlat.push({ value: line.value, layer: "support", source: line.source, text: line.text }); }
  const censusPercent = censusCrit.filter((line) => line.kind !== "ratingFlat").reduce((total, line) => { parts.census.push({ value: line.value, layer: "support", source: line.source, text: line.text }); return total + line.value; }, 0);
  // Lucky Critical Strike (manual "Lucky & Unlucky": rolled twice, the more favourable kept): 1 − (1 − p)², applied per crit
  // determination against that determination's own chance (research/lucky-crit-mechanics-2026-10-27.md, verdict A): each time-shared
  // state converts on its own (capped at 100% each) and the chances are averaged over time (src/crit-time-states.js). `luckyCrit`
  // stays the panel's unconditional flag (label 3000101, no target); `luckyCritCombat` adds the conditional grants holding on the dummy.
  const luckyLines = modifierTexts.filter((line) => !line.lineEffect && /^Lucky Critical Strike$/i.test(String(line.text).trim()));
  for (const line of luckyLines) parts.lucky.push({ ...partOf(line, 1), kind: "flag" });
  return { main, modifierTexts, critAdjust, baseline, baseRating, talent, slate, gear, spirits, lineCrit, partTime, tagged, recipeAdjust, criticalRatingSupportPercent, controlSpellPercent, censusPercent, luckyCrit: luckyLines.length > 0, parts };
}

// The three rating chains' operands in today's order (the flat and increased chains summed from their first operand, the additional chain
// multiplied): [operand, the rule its per-line parts rebuild it by]. "value" one term; "sum" Σ from 0; "product" Π from 1; "orZero" the
// resolved lines' flat rating, accumulated as (acc || 0) + part and read as acc || 0 (lineCrit.flat's own form).
export const SPELL_CRIT_CHAINS = Object.freeze({
  flat: Object.freeze([["gear", "value"], ["talent", "value"], ["slate", "value"], ["spirits", "value"], ["lineFlat", "orZero"], ["taggedFlat", "sum"], ["recipe", "value"]]),
  increased: Object.freeze([["gear", "value"], ["talent", "value"], ["talentSpell", "value"], ["slate", "value"], ["slateSpell", "value"], ["spirits", "value"], ["spiritsSpell", "value"],
    ["ratingSupport", "sum"], ["lineRating", "sum"], ["taggedPercent", "sum"], ["controlSpell", "value"], ["census", "sum"], ["recipe", "value"]]),
  additional: Object.freeze([["lineAdditional", "product"], ["recipe", "value"]])
});
function foldOperand(rule, values) {
  if (rule === "value") return values[0];
  if (rule === "sum") return values.reduce((total, item) => total + item, 0);
  if (rule === "product") return values.reduce((product, item) => product * item, 1);
  let acc;
  for (const item of values) acc = (acc || 0) + item;
  return acc || 0;
}

/**
 * The spell crit rating's terms in reducer order (each { term, group, operand?, rule?, value, kind?, item?, source?, text? }) and each term's
 * producer layer (CRIT_RATING_LAYERS). Groups: "base" the panel's base rating; "flat" / "increased" / "additional" the chains' operands
 * (SPELL_CRIT_CHAINS; without `lineParts` each operand one "value" term, its aggregate; with `lineParts` the per-line parts of the "sum",
 * "product" and "orZero" operands, each its own term carrying its operand's rule, none for an operand with no part); "partTime" the
 * part-time terms (`item` the term object critChanceOverTime reads, in the scan's order); "lucky" the Lucky Critical Strike sources
 * (`kind` "flag" the unconditional line, "grant" a held conditional grant). `valid` (with `lineParts`): the parts rebuild every operand
 * (Object.is), each part-time term has its line, the Lucky flags agree: false keeps today's reading at a switched site.
 */
export function spellCritTerms(inputs, { lineParts = false } = {}) {
  const { baseRating, talent, slate, gear, spirits, lineCrit, partTime, tagged, recipeAdjust, criticalRatingSupportPercent, controlSpellPercent, censusPercent, luckyCrit, parts } = inputs;
  const terms = [], layers = [];
  const add = (layer, entry) => { terms.push(entry); layers.push(layer); };
  const one = (layer, group, operand, amount) => add(layer, { term: `${group}:${operand}`, group, operand, rule: "value", value: amount });
  const each = (group, operand, rule, list, aggregate, layer = "line") => {
    if (!lineParts) { one(layer, group, operand, aggregate); return; }
    for (const part of list) add(part.layer, { term: `${group}:${operand}`, group, operand, rule, value: part.value, source: part.source, text: part.text });
  };
  add("base", { term: "base", group: "base", value: baseRating });
  one("line", "flat", "gear", value(gear, "spellCriticalStrikeRating:flat"));
  one("line", "flat", "talent", value(talent, "spellCriticalStrikeRating"));
  one("line", "flat", "slate", value(slate, "spellCriticalStrikeRating"));
  one("line", "flat", "spirits", value(spirits, "spellCriticalStrikeRating"));
  each("flat", "lineFlat", "orZero", parts.lineFlat, lineCrit.flat || 0);
  each("flat", "taggedFlat", "sum", parts.taggedFlat, tagged.ratingFlat);
  one("line", "flat", "recipe", recipeAdjust?.flat || 0);
  one("line", "increased", "gear", value(gear, "spellCriticalStrikeRatingPercent:increased"));
  one("line", "increased", "talent", value(talent, "criticalStrikeRatingPercent"));
  one("line", "increased", "talentSpell", value(talent, "spellCriticalStrikeRatingPercent"));
  one("line", "increased", "slate", value(slate, "criticalStrikeRatingPercent"));
  one("line", "increased", "slateSpell", value(slate, "spellCriticalStrikeRatingPercent"));
  one("line", "increased", "spirits", value(spirits, "criticalStrikeRatingPercent"));
  one("line", "increased", "spiritsSpell", value(spirits, "spellCriticalStrikeRatingPercent"));
  each("increased", "ratingSupport", "sum", parts.ratingSupport, criticalRatingSupportPercent, "support");
  // Resolved conditional lines and combat states (src/line-effects.js, src/combat-states.js: Fervor, per-Blessing-stack lines), and the
  // Sentry Skill lines before them (the scan's order).
  each("increased", "lineRating", "sum", parts.lineRating, lineCrit.rating);
  each("increased", "taggedPercent", "sum", parts.taggedPercent, tagged.ratingPercent);
  one("support", "increased", "controlSpell", controlSpellPercent);
  each("increased", "census", "sum", parts.census, censusPercent, "support");
  one("line", "increased", "recipe", recipeAdjust?.increased || 0);
  each("additional", "lineAdditional", "product", parts.lineAdditional, lineCrit.additionalFactor ?? 1);
  one("line", "additional", "recipe", recipeAdjust?.additionalFactor ?? 1);
  partTime.forEach((item, index) => add(lineParts ? critRatingLayerOf(parts.partTimeLines[index]) : "line", { term: "partTime", group: "partTime", item, value: item.share, source: item.source, text: item.text }));
  if (!lineParts) {
    if (luckyCrit) add("line", { term: "lucky", group: "lucky", kind: "flag", value: 1 });
    if (lineCrit.luckyGrant) add("line", { term: "lucky", group: "lucky", kind: "grant", value: 1 });
    return { terms, layers, valid: true };
  }
  for (const part of parts.lucky) add(part.layer, { term: "lucky", group: "lucky", kind: part.kind, value: part.value, source: part.source, text: part.text });
  // The guard: the parts rebuild each aggregate operand (the scan accumulated both from the same values: a part the scan did not record, or
  // one it recorded twice, would show here), each part-time term has its line (the layer it is registered under), the Lucky flags agree.
  // (Both forms register the scan's own part-time objects, in its order: those need no compare.)
  const coarse = spellCritTerms(inputs).terms;
  const fine = collectSpellCritTerms(terms), held = collectSpellCritTerms(coarse);
  const valid = Object.keys(SPELL_CRIT_CHAINS).every((group) => SPELL_CRIT_CHAINS[group].every(([operand, rule]) => Object.is(operandValue(fine, group, operand, rule), operandValue(held, group, operand, rule))))
    && parts.partTimeLines.length === partTime.length
    && fine.flag === held.flag && fine.grant === held.grant;
  return { terms, layers, valid };
}

function collectSpellCritTerms(terms) {
  const out = { baseRating: 0, flat: new Map(), increased: new Map(), additional: new Map(), partTime: [], flag: false, grant: false };
  for (const entry of terms) {
    if (entry.group === "base") out.baseRating = entry.value;
    else if (entry.group === "partTime") out.partTime.push(entry.item);
    else if (entry.group === "lucky") { if (entry.kind === "flag") out.flag = true; else out.grant = true; }
    else {
      const byOperand = out[entry.group];
      if (!byOperand.has(entry.operand)) byOperand.set(entry.operand, { rule: entry.rule, values: [] });
      byOperand.get(entry.operand).values.push(entry.value);
    }
  }
  return out;
}
const operandValue = (collected, group, operand, rule) => { const held = collected[group].get(operand); return foldOperand(held?.rule ?? rule, held?.values ?? []); };

/**
 * The spell crit rating's reducer on its terms (spellCritTerms; or their read-back from the pass pool): today's arithmetic in today's order.
 * Each operand folded by its terms' rule (an operand with no part by its own: Σ 0, Π 1, the flat rating's acc || 0), the flat and increased
 * chains summed from their first operand, the additional chain multiplied; the time states (src/crit-time-states.js critChanceOverTime) on
 * the base + flat rating, the increased rating, the additional factor, the part-time terms (the scan's own objects, in order) and the Lucky
 * roll count (2 with the unconditional line or a held grant).
 */
export function reduceSpellCritTerms(terms) {
  const collected = collectSpellCritTerms(terms);
  const chain = (group) => SPELL_CRIT_CHAINS[group].map(([operand, rule]) => operandValue(collected, group, operand, rule));
  const baseRating = collected.baseRating;
  const flatRating = chain("flat").reduce((total, item) => total + item);
  const increasedRatingPercent = chain("increased").reduce((total, item) => total + item);
  const additionalFactor = chain("additional").reduce((product, item) => product * item);
  const luckyCrit = collected.flag;
  const luckyCritCombat = luckyCrit || collected.grant;
  const timeStates = critChanceOverTime({ baseRating: baseRating + flatRating, increased: increasedRatingPercent, additionalFactor, terms: collected.partTime, luckyRolls: luckyCritCombat ? 2 : 1 });
  return { baseRating, flatRating, increasedRatingPercent, additionalFactor, luckyCrit, luckyCritCombat, timeStates };
}

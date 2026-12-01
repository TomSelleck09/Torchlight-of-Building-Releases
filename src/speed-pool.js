// The speed / crit oracle (unification step 3, slice 3.0b, 2026-11-27; research/attribute-pool-unification-design-2026-11-24.md §3.2 row 3,
// the step 3 brief B.1, B.4 / B.4.1). TLI_POOL_SPEED=oracle only: at each read site of the player's Cast Speed (attr 6002), Attack Speed
// (6001, and Multistrike speed 6351) and Critical Strike Rating (4802) the site's own value is set beside the record view (src/stat-pool.js
// recordView: the line list's game record writes, the held buffs' record writes × share, the node 114 records traced with the site's
// query), entry by entry, and every difference is a finding (speedPoolFindings(), a side channel). Nothing in the planner reads the oracle:
// it returns nothing a site uses, and every figure is the same in every mode (scripts/fingerprint.mjs).
//
// Modes (TLI_POOL_SPEED, the flagOf pattern of src/attribute-pool-hit.js): "pool" (the default since slice 3.9's flip, 2026-11-29: unset or
// any value but "ledger" / "oracle") makes each switched read site (SPEED_SWITCHED_SITES) take its lists from the pass's pool; "ledger"
// reads no pool and observes nothing (the old readers, reachable until step 4's first commit retires it); "oracle" (the audit) drives
// exactly as pool does, and beside it observes the record view (below) and computes each switched site's legacy value and compares it
// with the pool's (speedPoolShadowReport(), speedPoolSwitchCounts()).
//
// The switched read sites (slice 3.2 on; speedAt / speedListAt below, the step 2 statAt pattern of src/stat-pool.js): a site's model hands
// its lists to the pass's StatPool (register under the site's key, then read back) and runs its own unchanged reducer on the read-back
// list. Phase a: the read-back is today's list (the guard checks it entry by entry, `===`); a pool reading that differs from today's is a
// phase-b finding (the record view's backlog), never applied here.
//
// The sites (SPEED_ORACLE_SITES; the trace's labels, scripts/speed-crit-hook.mjs): the cast-rate ledger's calls (src/scorching-beam-cast-rate.js;
// the site's listing rebuilt from the call's inputs: each line's text reading, the recipe's reading where the adjuster placed it, the
// resolver's lines, the Agility Blessing, Aim's average, the supports, Ceaseless Tide; its Σ / Π checked against the call's own numbers,
// a mismatch a "reconstruction" finding), the weapon model's calls (src/weapon-damage-model.js: its listed Attack Speed and crit lines), the
// spell crit model's calls (src/scorching-beam-critical.js: the listing rebuilt the same way, checked against its flat, increased and
// additional parts), and each skill hit's own speed and attack crit (src/skill-hit-model.js: the hit's listed speed sources and support crit).
//
// The record view's preconditions (the brief B.4.1), applied here only (never in recordView, which the stat oracle also reads):
//   V1 a held weapon's base stat line ("500 Critical Strike Rating", "1.6 Attack Speed" on the Weapon 1 / Weapon 2 item) is that weapon's
//      own stat (the weapon model's weaponRating / attacks per second), not an untagged player write: marked local, left out of the compare.
//   V2 a Blessing whose base effect the Blessing model replaced (Eternity · Divine Grace, a changed base effect: src/blessing-model.js
//      baseReplaced, its per-stack speed 0) writes none of its record row "0" speed: left out.
//   V3 Secret Origin Unleash's buff 10270 affix 737724 is per Focus Blessing stack (src/empower-buffs.js: perStack × stacks, up to p1): the
//      record write × the held Focus stacks.
//   V4 an Aura's added effect ("Precise: Swiftness gains an additional effect: +120% Attack and Cast Speed", src/aura-gained-effects.js) is
//      part of that Aura's buff: written on its record × the Aura's effect × share.
//   V5 a write the record view drops for its conditions is settled from the line resolver (a derived line it holds from that line) or from
//      the site's own model (an entry it lists under a condition it checked, the weapon model's "while Dual Wielding"): the parent line's
//      conditional writes join the record side for those lines only.
// Each correction is counted (speedPoolCorrections()) and its items keep the correction's name, so a finding says which one it went through.
//
// A finding: { label, stat, site, kind, class, known, key, mod, legacy, record, detail, size, count }. `kind`: "pair" (two forms, equal),
// "value", "recordOnly", "modelOnly", "corrected", "reconstruction", "error". `class` (SPEED_FINDING_CLASSES) says why; `known` marks
// the classes the brief names (B.4: the corrections, the equal two-form pairs, the setup's per-call support writes, the keys-only reads),
// the rest is the step's phase-b backlog. `size`: the factor the observation's residual findings would make on its value (record ÷ today).
import { recordView } from "./stat-pool.js";
import { makeQuery, POOL_TAG, admits, normalizeRequirement } from "./attribute-pool.js";
import { tagKey } from "./attribute-pool-hit.js";
import { lineKeyOf, resolveLine, staticWrite, encodedKey } from "./attribute-pool-build.js";
import { textSpeedOfLine, textCritOfLine, memoryIndexOf, reduceScopedAttackSpeed } from "./recipe-hit-aggregates.js";
import { critLineReading, taggedCritLines, CRIT_RATING_LAYERS } from "./scorching-beam-critical.js";
import { timeShareOf } from "./crit-time-states.js";
import { auraGainedEffects } from "./aura-gained-effects.js";
import { buffRecordRows } from "./unit-buff-writes.js";
import { gameLevelValue } from "./game-skill-data.js";
import { criticalStrikeRatingIncreasePercent } from "./support-effects.js";
import { controlSpellCriticalRatingPercent } from "./support-model.js";
import { skillTagsWithSupportChanges } from "./support-compatibility.js";
import { normalizePercentageText } from "./percentage-text.js";
import { canonical } from "./line-intake.js";
import { CAST_SPEED_LAYERS } from "./cast-speed-producers.js";
import { HIT_SPEED_LAYERS, HIT_CRIT_LAYERS, HIT_SEQUENCE_LAYERS, TRIGGER_SPEED_LAYERS, TRIGGER_CRIT_LAYERS } from "./hit-level-terms.js";

// ---------------------------------------------------------------------------------------------------------------------------------
// Mode.
let override = null;
const flagOf = (name) => override ?? globalThis[name] ?? globalThis.process?.env?.[name] ?? null;
const SPEED_MODES = new Set(["ledger", "pool", "oracle"]);
/** "pool" (the default: the switched sites read the pool), "ledger" (no pool, nothing observed) or "oracle" (pool drives; the audit beside it). */
export const speedPoolMode = () => { const value = flagOf("TLI_POOL_SPEED"); return value === "oracle" || value === "ledger" ? value : "pool"; };
export const setSpeedPoolMode = (mode) => { override = SPEED_MODES.has(mode) ? mode : null; };

export const SPEED_ATTR = Object.freeze({ castSpeed: [6002], attackSpeed: [6001], multistrikeSpeed: [6351], critRating: [4802] });
// The read sites (the step 3 brief B.1; scripts/speed-crit-hook.mjs labels): stat → sites; "*" a per-setup suffix; "feature:*" a reading
// the site exercises (a fixture that reaches it), counted with the site's observations.
export const SPEED_ORACLE_SITES = Object.freeze({
  castSpeed: ["castRate:lineState", "castRate:beamFirst", "castRate:beamFinal", "castRate:hit:*", "castRate:hitCharacter:*", "castRate:illusionCharacter", "castRate:dot:*", "skillHit:*"],
  attackSpeed: ["weapon:lineState", "weapon:base", "weapon:agility", "weapon:supportBuffs", "skillHit:*", "skillHit:multistrike:*", "vendetta:*", "insatiableGreed:*", "feature:scopedAttackSpeed"],
  critRating: ["weapon:lineState", "weapon:base", "weapon:agility", "weapon:supportBuffs", "crit:beam", "skillHit:*", "vendetta:*", "feature:dualWieldHands", "feature:critTimeStates"]
});
/** A site's wired form: a per-setup suffix is "*". */
export const speedSiteOf = (site) => String(site).replace(/^(castRate:hit|castRate:hitCharacter|castRate:dot|skillHit:multistrike|skillHit|vendetta|insatiableGreed):.*$/, "$1:*");
// The B.1 call sites (scripts/speed-crit-hook.mjs labels) the oracle does not observe on their own, and why.
export const SPEED_UNOBSERVED_SITES = Object.freeze({
  "crit:blessingCanCritBeam": "a crit chance > 0 check on the keys-only spell crit (no line list): nothing to list (a switched site since slice 3.6: its terms go through the pool, SPEED_SWITCHED_SITES)",
  "crit:blessingCanCritHit": "the same check per hit source (switched since slice 3.6, as crit:blessingCanCritBeam)",
  "castRate:lineStateMainUses": "the same call and inputs as castRate:lineState (its casts per second, read for a beam Main Skill)",
  "weapon:twoHandedCheck": "reads the two-handed flag only",
  "weapon:rehan": "Rehan's line swap: its speed and crit reach that hit, observed at skillHit:* (a switched site since slice 3.3: its lists go through the pool, SPEED_SWITCHED_SITES)",
  "castRate:beamFirst / castRate:beamFinal / crit:beam without Scorching Beam on the board": "the calls run on every state, but on an inert stub (a disabled Scorching Beam with no supports, src/planner.js main): observed only with the beam on the board",
  "crit:hit (the first of its two calls)": "the first hit's crit (no casts yet) is settled again; the kept hit's crit is observed at skillHit:* (same lines; every call a switched site since slice 3.6, crit:hit)",
  "weapon:supportBuffs (wired)": "runs only when a support writes \"+X% additional Attack Speed\" (Howling Gale: Eye of the Gale), which no fixture carries; no trace anchor",
  "feature:scopedAttackSpeed (wired)": "a tag-scoped Attack Speed line joins the hit's attackSpeed.sources (src/planner.js), so the 253 attack-hit observations would have seen one: none on the 39 states"
});

// The finding classes. Known (the brief B.4): the corrections, the equal two-form pairs, the setup's per-call writes, the keys-only reads.
export const SPEED_FINDING_CLASSES = Object.freeze({
  V1: "a held weapon's own stat: its base stat line or a gear-local line (weapon-local; B.4.1 V1)",
  V2: "a Blessing base effect the Blessing model replaced (B.4.1 V2)",
  V3: "Secret Origin Unleash's speed per Focus Blessing stack (B.4.1 V3)",
  V4: "an Aura's added effect on its record (B.4.1 V4)",
  V5: "a conditional write settled by the line resolver or the site's model (B.4.1 V5)",
  heldBuffTwoForms: "a held buff in two forms (a planner-made line and its record × share), equal",
  node114TwoForms: "a node 114 record and its derived line, equal to 1e-3 (the derived line rounds to 4 dp)",
  roundingTwoForms: "a held buff in two forms, equal to 1e-3 (one side rounds its share or value to 4 dp: a float-form choice, P11 of step 2)",
  setupSupport: "a setup support's line (a per-call write; the line-based record view holds none)",
  ownSkill: "the skill's own line (its stone's write; not in the line list)",
  lineStateRead: "a line-state read (before the line resolver and the held buffs; the cast rate also keys only: the second reading phase a keeps; its lines' findings repeat at the later sites)",
  deferredFamily: "a planner-made line of an Effect family step 3 keeps as a model write (Focus Buff, Empower / Warcry, Elixir, Blur, Origin; the brief B.3)",
  followerBuff: "the follower's buff on you (out of step 3: the design's step 6, the follower's stat buffs as writes at their uptime)",
  minionBuff: "a Minion's buff on you (a module's ally buff, src/module-protocols.js; out of step 3: the design's step 4, Minion holders and their ally buffs)",
  heroModule: "a hero module's own line (out of step 3: the design's step 8, the hero modules' writes with a fact provider)",
  beforeBlessings: "a Blessing's record write at a site that reads before the Blessing model (the first beam rate, the first weapon model: the later site reads it)",
  heldBuffValue: "a held buff in two forms, values differ",
  node114Value: "a node 114 record and its derived line, values differ",
  lineValue: "a line's record value differs from the site's reading",
  recordLine: "a record write the site does not read",
  recordHeldBuff: "a held buff's record write the site does not read",
  recordNode114: "a node 114 record the site does not read",
  conditionalUnsettled: "a held conditional line with no record write on the attribute (V5 not settled)",
  conditionalFact: "a held conditional line whose record write is an expression (a per-count line: the resolver's count is a fact the view lacks)",
  heldBuffModel: "a planner-made line of a held buff with no record write the view evaluates (a status with no buff entry, or a record value needing a fact: a Rating, stacks)",
  modelLine: "a planner-made line with no record",
  textLine: "a line the site reads that has no record write",
  reconstruction: "the oracle's listing of a key-aggregate ledger does not sum to the ledger's own number (an oracle limitation)",
  error: "an oracle error"
});
export const KNOWN_CLASSES = new Set(["V1", "V2", "V3", "V4", "V5", "heldBuffTwoForms", "node114TwoForms", "roundingTwoForms", "setupSupport", "ownSkill", "lineStateRead", "deferredFamily", "followerBuff", "minionBuff", "heroModule", "beforeBlessings"]);
// How the report groups the classes: the corrections, the two-form pairs, the per-call and own writes, out of step 3's scope, the early
// reads, and the rest (the step's phase-b backlog).
export const CLASS_GROUPS = Object.freeze({
  corrections: ["V1", "V2", "V3", "V4", "V5"], pairs: ["heldBuffTwoForms", "node114TwoForms", "roundingTwoForms"], perCall: ["setupSupport", "ownSkill"],
  outOfScope: ["deferredFamily", "followerBuff", "minionBuff", "heroModule"], earlyReads: ["lineStateRead", "beforeBlessings"]
});
export const classGroupOf = (cls) => Object.entries(CLASS_GROUPS).find(([, list]) => list.includes(cls))?.[0] ?? (cls === "reconstruction" ? "reconstruction" : cls === "error" ? "error" : "backlog");

// ---------------------------------------------------------------------------------------------------------------------------------
// Side channels.
const findings = new Map();
const observations = {};
const corrections = {};
let label = null;
let corruptRecord = null; // test hook: (stat, site, item) → item for each record item, to prove a seeded record value is reported
export const speedPoolFindings = () => [...findings.values()].map((finding) => ({ ...finding }));
export function clearSpeedPoolFindings() { findings.clear(); }
export const speedPoolObservationCounts = () => ({ ...observations });
export function clearSpeedPoolObservationCounts() { for (const key of Object.keys(observations)) delete observations[key]; }
/** The corrections applied, by `${V}|${stat}|${wired site}`: items corrected. */
export const speedPoolCorrections = () => ({ ...corrections });
export function clearSpeedPoolCorrections() { for (const key of Object.keys(corrections)) delete corrections[key]; }
export const setSpeedPoolLabel = (value) => { label = value ?? null; };
export const setSpeedPoolRecordCorruption = (fn) => { corruptRecord = typeof fn === "function" ? fn : null; };
const countObservation = (stat, site) => { const key = `${stat}|${speedSiteOf(site)}`; observations[key] = (observations[key] || 0) + 1; };
const countCorrection = (name, stat, site, items = 1) => { const key = `${name}|${stat}|${speedSiteOf(site)}`; corrections[key] = (corrections[key] || 0) + items; };
function noteFinding(finding) {
  const key = canonical([label, finding.stat, finding.site, finding.kind, finding.class, finding.key ?? null, finding.mod ?? null]);
  const held = findings.get(key);
  if (held) { held.count += 1; if (Number.isFinite(finding.size) && Math.abs(finding.size - 1) > Math.abs((held.size ?? 1) - 1)) held.size = finding.size; return; }
  findings.set(key, { label, ...finding, known: KNOWN_CLASSES.has(finding.class), count: 1 });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The switched read sites (slice 3.2 on): stat → the sites that take their lists from the pass's pool under TLI_POOL_SPEED=pool (and compare
// the legacy reading beside it under oracle). speedPoolSwitchCounts() keys `${stat}|${site}|${how}`: "pool" (pool mode took the pool's
// reading), "compared" (oracle: the pool's reading drove and the legacy one was compared), "fallback" (the pool's reading was not today's or
// threw: the legacy reading was kept; never expected). Kept apart from src/stat-pool.js statPoolSwitchCounts (its golden,
// tests/fixtures/stat-switches-0fa53a9.json, holds the stat sites only).
//   - slice 3.2: the weapon model's Attack Speed and crit rating lists (src/weapon-damage-model.js calculateWeaponAttack `speedPool`) at the
//     base model, the Agility Blessing rebuild and the support-buff rebuild (src/planner.js). Not switched in slice 3.2 (they kept the legacy
//     reading): the line state's weapon read (weapon:lineState, before the line resolver), the two-handed check (it reads the flag only) and
//     Rehan's line swap (weapon:rehan, switched in slice 3.3 below).
//   - slice 3.3: the same model's per-hand lists at those three call sites, each under a sub-site `${site}:${part}` (SPEED_HAND_PARTS; the
//     handle's `list(stat, list, reduce, part)`): "fixed" the fixed weapon values another item sets (the lowest wins: "The Critical Strike
//     Rating is fixed at N for the Weapon", "Weapon Attack Speed is fixed at N"); "item:main" / "item:off" each held weapon's own speed and
//     crit lines (src/weapon-damage-model.js readWeapon: its base "N Attack Speed" / "N Critical Strike Rating", its "+X% gear Attack
//     Speed", "+X% Attack Critical Strike Rating for this gear", "+N Critical Strike Rating for this gear"); "mainHand" the build's
//     Main-Hand lines ("+X% Main-Hand Weapon Attack Speed"; "+X% Critical Strike Rating for the Main-Hand Weapon" with Kismet: Double
//     Blade's main-hand rating); "joinedForce" Joined Force's source list ("Off-Hand Weapons do not participate in Attacks while Dual
//     Wielding": every attack the main hand's, its speed, crit rating and damage; registered under attackSpeed). The alternate dual-wield
//     hands (`hands`, `crit.hands`: the oracle's feature:dualWieldHands) and Joined Force's main-hand speed and crit are reduced from
//     these lists (user-confirmed readings, 2026-10-14: unchanged).
//   - slice 3.3 (the producer layers): the weapon model's build-wide Attack Speed and crit rating lists are registered by producer
//     (SPEED_WEAPON_LAYERS), each entry under the producer of the line it came from (the handle's layerOf): "line" the build's own lines
//     (planner.modifierTexts as the call site hands them), "combatBuff" the support buffs' lines (src/support-buff-effects.js: Howling Gale:
//     Eye of the Gale's additional Attack and Cast Speed), "swap" Rehan's swap list (the Rage-phase lines a hit source takes in place of the
//     time-averaged ones, src/rehan-traits.js rehanPhaseLines), "model" Selena's Loud Song (Ceaseless Tide's -20% additional Attack Speed),
//     "auraBuff" an active Aura's added Attack Speed (Pantheon's Elegy on Precise: Swiftness, src/aura-gained-effects.js
//     auraAttackSpeedLines), "heldBuff" Aim's average and the Agility Blessing's line, "status" the weapon model's own Dual Wielding status
//     (+10% additional Attack Speed). A list is cut into runs, each a stretch of consecutive entries of one producer, in the model's order
//     (the order every reducer walks it; grouping by layer would reorder it: the support buffs' lines sit mid-list at Rehan's swap, and the
//     status entry follows the held lines); each run is registered in its producer's layer under `${site}#${index}`, every layer's runs read
//     back by explicit layer and key, checked entry by entry (===) under the layer sub-site `${site}:layer:${layer}` (its own switch count,
//     only where that layer holds entries for the stat), and the model's unchanged reducer runs on the runs joined in order. Rehan's swap
//     (weapon:rehan) is switched too: its build-wide lists, its per-hand lists and its layers. The line state's weapon read
//     (weapon:lineState) and the two-handed check (weapon:twoHandedCheck) keep the legacy reading.
//   - slice 3.4: the tag-scoped Attack Speed lines and Insatiable Greed's charge pool (SPEED_SCOPED_SITES; scopedSpeedAt, chargePoolAt).
//   - slice 3.5: the cast-rate ledger's terms at its eight calls (SPEED_CAST_RATE_SITES, stat castSpeed; castRateHandle): each call's terms
//     in reducer order (src/scorching-beam-cast-rate.js castRateTerms: the baseline's casts per second, the increased chain's operands, the
//     resolver's Cast Speed source by source, the setup's support clauses, the gear additional key, the recipe's additional lines and the
//     gear remainder's operand, Ceaseless Tide, the resolver's additional values), registered by producer (src/cast-speed-producers.js
//     CAST_SPEED_LAYERS: "base", "line" the build's own lines and key totals, "heldBuff" the Agility Blessing, Aim and Periodic Burst,
//     "resolver" / "combatState" / "follower" / "heroModule" / "origin" the line resolver's Cast Speed by its producer, "auraBuff" an
//     Aura's added Cast Speed, "empowerBuff" an Empower buff's, "combatBuff" a support buff's, "support" the setup's support clauses,
//     "model" Ceaseless Tide) in runs as the weapon's lists (speedRunsAt with the site's key), read back, checked, and reduced by the
//     ledger's reducer (reduceCastRateTerms); the resolver's increased sources rebuild its increasedPercent (Object.is) or the site falls back.
//   - slice 3.6: the spell crit rating's terms at its four calls (SPEED_SPELL_CRIT_SITES, stat critRating; spellCritHandle): each call's terms
//     in reducer order (src/scorching-beam-critical.js spellCritTerms: the panel's base rating, the flat chain's operands, the increased
//     chain's, the additional chain's, the part-time terms critChanceOverTime reads, the Lucky Critical Strike sources), the resolved, Sentry,
//     tag-scoped, additional and support lines line by line, registered by producer (CRIT_RATING_LAYERS: "base", "line" the build's own lines
//     and key totals and the recipe's deltas, "resolver" / "combatState" / "follower" / "heroModule" / "origin" / "empowerBuff" /
//     "auraBuff" a planner-made line by its producer, "support" the setup's support crit, "model" Towering Presence) in runs (speedRunsAt
//     with the site's key), read back, checked, and reduced by the model's reducer (reduceSpellCritTerms); the per-line parts rebuild each
//     aggregate operand (Object.is) or the site falls back.
//   - slice 3.7: the hit model's own speed and crit at every calculateSkillHit call the planner makes (SPEED_HIT_SITES; hitLevelHandle; src/hit-level-terms.js):
//     its speed (hitLevel:speed, stat attackSpeed on an attack hit, else castSpeed: the incoming aggregates, the supports' speed clauses, the
//     Auras' Melee Attack Speed, an Empower's tag-scoped speed, Bladerunner's Movement Speed share, the Mobility attacks' own share, Dual
//     Onslaught's averaged line, the Multistrike speed lines, its own Attack Speed line), Dual Onslaught's increased pool read before its own
//     line (hitLevel:speed:alternating), the Multistrike sequence's own speed (hitLevel:multistrike: Keen Edge's repeat speed, the cast buff's
//     speed half), an attack hit's crit rating at the hit, each hand and the Combo cast crit chance (hitLevel:crit, hitLevel:crit:hand,
//     hitLevel:crit:combo: the weapon model's crit, the supports' and Auras' crit lines, the tag-scoped lines), each line's part registered
//     by producer (HIT_SPEED_LAYERS, HIT_SEQUENCE_LAYERS, HIT_CRIT_LAYERS) in runs (speedRunsAt with the setup's key), read back, checked,
//     and reduced by the hit's reducers; the parts must rebuild each aggregate (Object.is: HitPool's reads with TLI_POOL_HIT=pool, else the
//     lists' sums) or the site falls back. The support writes stay HitPool's per-call writes, its reads conversions: "legacy".
//   - slice 3.8: a trigger setup's own speed and crit (Vendetta / Endless Vendetta, src/vendetta-model.js; SPEED_TRIGGER_SITES): its scoped
//     Attack Speed lines (scoped:vendetta, scopedSpeedAt under the trigger setup's key), its use time's speed (vendetta:ownSpeed: the weapon
//     model's increased Attack Speed, its own supports' speed clauses, the Auras' Melee Attack Speed, the scoped lines; TRIGGER_SPEED_LAYERS)
//     and its crit rating (vendetta:ownCrit: the Main Skill hit's attack crit base, its own supports' crit, the Auras' Melee crit, the
//     tag-scoped crit lines; TRIGGER_CRIT_LAYERS), each line's part registered by producer through hitLevelHandle (key the trigger setup),
//     read back, checked and reduced by src/hit-level-terms.js reduceTriggerSpeedTerms / reduceTriggerCritTerms; the parts must rebuild each
//     aggregate (Object.is) or the site falls back. A stand-in crit (no attack crit base) registers nothing.
const SPEED_WEAPON_CALL_SITES = Object.freeze(["weapon:base", "weapon:agility", "weapon:supportBuffs", "weapon:rehan"]);
export const SPEED_HAND_PARTS = Object.freeze({
  attackSpeed: Object.freeze(["fixed", "item:main", "item:off", "mainHand", "joinedForce"]),
  critRating: Object.freeze(["fixed", "item:main", "item:off", "mainHand"])
});
// The producer layers, in the order the model's lists hold them (each a run of the list; "line" may hold more than one run).
export const SPEED_WEAPON_LAYERS = Object.freeze(["line", "combatBuff", "swap", "model", "auraBuff", "heldBuff", "status"]);
// The layers each call site's lists can hold: the support buffs resolve after the base model and the Agility rebuild; the swap is Rehan's.
// The Dual Wielding status writes Attack Speed only.
const SITE_LAYERS = Object.freeze({
  "weapon:base": ["line", "model", "auraBuff", "heldBuff", "status"],
  "weapon:agility": ["line", "model", "auraBuff", "heldBuff", "status"],
  "weapon:supportBuffs": ["line", "combatBuff", "model", "auraBuff", "heldBuff", "status"],
  "weapon:rehan": ["line", "combatBuff", "swap", "model", "auraBuff", "heldBuff", "status"]
});
export const speedLayerSite = (site, layer) => `${site}:layer:${layer}`;
const withHandParts = (stat) => SPEED_WEAPON_CALL_SITES.flatMap((site) => [site, ...SPEED_HAND_PARTS[stat].map((part) => `${site}:${part}`), ...SITE_LAYERS[site].filter((layer) => stat === "attackSpeed" || layer !== "status").map((layer) => speedLayerSite(site, layer))]);
// Slice 3.4: the tag-scoped Attack Speed lines (src/recipe-hit-aggregates.js scopedAttackSpeedAdjuster) at an attack hit (scoped:hit) and in
// Insatiable Greed's charge pool (scoped:insatiableGreed), and that pool's two terms (chargePool:insatiableGreed): per-setup sites, each
// counted under its wired name and registered under a key carrying the setup's key (scopedSpeedAt, chargePoolAt).
export const SPEED_SCOPED_SITES = Object.freeze(["scoped:hit", "scoped:insatiableGreed", "chargePool:insatiableGreed"]);
// Slice 3.5: the cast-rate ledger's calls (src/scorching-beam-cast-rate.js scorchingBeamCastRate, from src/planner.js): the line state's two
// keys-only reads (the Main Skill's speed factor; its casts per second for a beam Main Skill), the beam's first and final rate, each hit's
// cast rate and its character rate (Play Safe: supports emptied), the Spacetime Illusion's character rate, each skill DoT's cast rate. Each
// call's terms (src/scorching-beam-cast-rate.js castRateTerms) are registered by producer (src/cast-speed-producers.js CAST_SPEED_LAYERS)
// and read back (castRateHandle). The per-setup sites (hit, hitCharacter, dot) are counted under their wired name; their pool keys carry
// the setup. The layers each site's terms can hold: the line state reads keys only (no resolver Cast Speed, no setup, no Blessing or Aim:
// their terms are 0, still registered); the beam's first rate reads the resolver's Cast Speed before the planner adds the Empower and
// support buffs' to it.
export const SPEED_CAST_RATE_SITES = Object.freeze(["castRate:lineState", "castRate:lineStateMainUses", "castRate:beamFirst", "castRate:beamFinal", "castRate:hit", "castRate:hitCharacter", "castRate:illusionCharacter", "castRate:dot"]);
const LINE_STATE_LAYERS = Object.freeze(["base", "line", "heldBuff"]);
export const SPEED_CAST_RATE_SITE_LAYERS = Object.freeze(Object.fromEntries(SPEED_CAST_RATE_SITES.map((site) => [site, Object.freeze(
  site.startsWith("castRate:lineState") ? [...LINE_STATE_LAYERS] : site === "castRate:beamFirst" ? CAST_SPEED_LAYERS.filter((layer) => layer !== "empowerBuff" && layer !== "combatBuff") : [...CAST_SPEED_LAYERS])])));
// Slice 3.6: the spell crit model's calls (src/scorching-beam-critical.js scorchingBeamCritical, from src/planner.js): the two Blessing crit
// checks (the keys-only spell crit of the beam and of each hit source: no line list, so no planner-made line, Lucky or part-time term), the
// beam's crit, and each hit's (critFor: its first and settled calls and the attack path's, one pool key per setup). Each call's terms
// (src/scorching-beam-critical.js spellCritTerms) are registered by producer (CRIT_RATING_LAYERS) and read back (spellCritHandle); the
// per-setup sites (blessingCanCritHit, hit) are counted under their wired name, their pool keys carry the setup.
export const SPEED_SPELL_CRIT_SITES = Object.freeze(["crit:blessingCanCritBeam", "crit:blessingCanCritHit", "crit:beam", "crit:hit"]);
const BLESSING_CRIT_LAYERS = Object.freeze(["base", "line", "support"]);
export const SPEED_SPELL_CRIT_SITE_LAYERS = Object.freeze(Object.fromEntries(SPEED_SPELL_CRIT_SITES.map((site) => [site, Object.freeze(site.startsWith("crit:blessingCanCrit") ? [...BLESSING_CRIT_LAYERS] : [...CRIT_RATING_LAYERS])])));
// Slice 3.7: the hit level's sites by stat (each listed after the stat's earlier sites, with its layer sub-sites) and the layers each can hold:
// a cast hit's speed holds no Aura Melee Attack Speed and no line of the skill's own (both attack-only); the sequence's speed lines are
// the setup's supports' (Keen Edge, Swift Strike: support clauses only).
export const SPEED_HIT_SITES = Object.freeze({
  attackSpeed: Object.freeze(["hitLevel:speed", "hitLevel:speed:alternating", "hitLevel:multistrike"]),
  critRating: Object.freeze(["hitLevel:crit", "hitLevel:crit:hand", "hitLevel:crit:combo"]),
  castSpeed: Object.freeze(["hitLevel:speed", "hitLevel:speed:alternating"])
});
const CAST_HIT_SPEED_LAYERS = Object.freeze(HIT_SPEED_LAYERS.filter((layer) => layer !== "auraBuff" && layer !== "model"));
export const SPEED_HIT_SITE_LAYERS = Object.freeze({
  attackSpeed: Object.freeze({ "hitLevel:speed": HIT_SPEED_LAYERS, "hitLevel:speed:alternating": HIT_SPEED_LAYERS, "hitLevel:multistrike": HIT_SEQUENCE_LAYERS }),
  critRating: Object.freeze({ "hitLevel:crit": HIT_CRIT_LAYERS, "hitLevel:crit:hand": HIT_CRIT_LAYERS, "hitLevel:crit:combo": HIT_CRIT_LAYERS }),
  castSpeed: Object.freeze({ "hitLevel:speed": CAST_HIT_SPEED_LAYERS, "hitLevel:speed:alternating": CAST_HIT_SPEED_LAYERS })
});
/** Is `site` one of slice 3.7's hit-level sites or their layer sub-sites? */
export const isHitLevelSite = (site) => String(site).startsWith("hitLevel:");
const withHitSites = (stat) => SPEED_HIT_SITES[stat].flatMap((site) => [site, ...SPEED_HIT_SITE_LAYERS[stat][site].map((layer) => speedLayerSite(site, layer))]);
// Slice 3.8: a trigger setup's own sites by stat (listed last, after the hit-level sites), with each one's layer sub-sites. Vendetta is an
// attack-speed use, so it reads no Cast Speed site.
export const SPEED_TRIGGER_SITES = Object.freeze({
  attackSpeed: Object.freeze(["scoped:vendetta", "vendetta:ownSpeed"]),
  critRating: Object.freeze(["vendetta:ownCrit"]),
  castSpeed: Object.freeze([])
});
export const SPEED_TRIGGER_SITE_LAYERS = Object.freeze({ "scoped:vendetta": Object.freeze([]), "vendetta:ownSpeed": TRIGGER_SPEED_LAYERS, "vendetta:ownCrit": TRIGGER_CRIT_LAYERS });
/** Is `site` one of slice 3.8's trigger-setup sites or their layer sub-sites? */
export const isTriggerSetupSite = (site) => /^(?:vendetta:own(?:Speed|Crit)(?::|$)|scoped:vendetta$)/.test(String(site));
const withTriggerSites = (stat) => SPEED_TRIGGER_SITES[stat].flatMap((site) => [site, ...SPEED_TRIGGER_SITE_LAYERS[site].map((layer) => speedLayerSite(site, layer))]);
export const SPEED_SWITCHED_SITES = Object.freeze({
  attackSpeed: Object.freeze([...withHandParts("attackSpeed"), ...SPEED_SCOPED_SITES, ...withHitSites("attackSpeed"), ...withTriggerSites("attackSpeed")]),
  critRating: Object.freeze([...withHandParts("critRating"), ...SPEED_SPELL_CRIT_SITES.flatMap((site) => [site, ...SPEED_SPELL_CRIT_SITE_LAYERS[site].map((layer) => speedLayerSite(site, layer))]), ...withHitSites("critRating"), ...withTriggerSites("critRating")]),
  castSpeed: Object.freeze([...SPEED_CAST_RATE_SITES.flatMap((site) => [site, ...SPEED_CAST_RATE_SITE_LAYERS[site].map((layer) => speedLayerSite(site, layer))]), ...withHitSites("castSpeed"), ...withTriggerSites("castSpeed")])
});
// The pool layer the switched per-hand lists are registered under (one block per sub-site: StatPool.register's `key`). The build-wide
// lists are registered by producer (SPEED_WEAPON_LAYERS).
export const SPEED_LIST_LAYER = "speedList";
const switchCounts = {};
const shadowReport = [];
let corruptSelection = null; // test hook: (stat, site, out) → out, the compared copy of the pool's reading (oracle): a seeded difference must be reported
let corruptReadBack = null; // test hook: (stat, site, list) → list, the pool's read-back before the guard: a seeded difference must fall back
/** The switch counts by `${stat}|${site}|${how}` (how: pool, compared, fallback): a copy. */
export const speedPoolSwitchCounts = () => ({ ...switchCounts });
export function clearSpeedPoolSwitchCounts() { for (const key of Object.keys(switchCounts)) delete switchCounts[key]; }
/** The oracle's mismatches at the switched sites (the pool's value against the legacy one, canonical): a copy. */
export const speedPoolShadowReport = () => shadowReport.map((item) => ({ ...item }));
export function clearSpeedPoolShadowReport() { shadowReport.length = 0; }
export const setSpeedPoolSelectionCorruption = (fn) => { corruptSelection = typeof fn === "function" ? fn : null; };
export const setSpeedPoolReadBackCorruption = (fn) => { corruptReadBack = typeof fn === "function" ? fn : null; };
const noteSwitch = (key) => { switchCounts[key] = (switchCounts[key] || 0) + 1; };

/**
 * One switched read site (the statAt pattern of src/stat-pool.js). `legacy()`: the site's own reading (its value). `pooled()`: { value, … }
 * from the pool with the site's unchanged reducer. `guard(out)` (optional): false when the pool's reading is not today's: the site keeps
 * legacy(), counted "fallback". No pool, or ledger mode: legacy() only, nothing counted. Pool: pooled().value, counted "pool" (a throw falls
 * back to legacy(), counted "fallback"). Oracle: the pool drives exactly as in pool mode (counted "compared"), and legacy() is computed beside
 * it and compared (canonical: every number by Object.is); a difference is a mismatch (speedPoolShadowReport()). The test hook
 * (setSpeedPoolSelectionCorruption) changes only the compared copy, never the returned value.
 */
export function speedAt(pool, stat, site, { legacy, pooled, guard = null }) {
  const mode = pool ? speedPoolMode() : "ledger";
  if (mode === "ledger") return legacy();
  const audit = mode === "oracle";
  const counted = `${stat}|${site}`;
  let out;
  try { out = pooled(); } catch (error) {
    noteSwitch(`${counted}|fallback`);
    const today = legacy();
    if (audit) shadowReport.push({ label, stat, site, field: "error", legacy: canonical(today), pool: String(error?.message || error) });
    return today;
  }
  if (guard && !guard(out)) { noteSwitch(`${counted}|fallback`); return legacy(); }
  if (!audit) { noteSwitch(`${counted}|pool`); return out.value; }
  noteSwitch(`${counted}|compared`);
  const today = legacy();
  const mine = corruptSelection ? corruptSelection(stat, site, out) : out;
  const a = canonical(today), b = canonical(mine.value);
  if (a !== b) shadowReport.push({ label, stat, site, field: "value", legacy: a.slice(0, 2000), pool: b.slice(0, 2000) });
  return out.value;
}

/**
 * A model's list at a switched read site (slice 3.2): the list's entries, in the model's order (the order every reducer of the list walks
 * it, its filters included), are registered in the pass's `pool` under the site's key (StatPool.register, layer SPEED_LIST_LAYER) and read
 * back (StatPool.read with that key); the model's unchanged `reduce(list)` runs on the read-back. The guard: the read-back is the model's
 * list, entry by entry (the same length, each entry the same object, `===`). Phase a: so the pool's value is today's, the read-back's
 * reduction (an equal list in a new array).
 */
const sameEntries = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);
export function speedListAt(pool, stat, site, list, reduce) {
  return speedAt(pool, stat, site, {
    legacy: () => reduce(list),
    pooled: () => {
      pool.register(stat, SPEED_LIST_LAYER, [...list], { key: site });
      const read = pool.read(stat, { layers: [SPEED_LIST_LAYER], key: site }).items;
      const back = corruptReadBack ? corruptReadBack(stat, site, read) : read;
      // (A read-back that is not today's list is not reduced: the guard falls back.)
      const same = sameEntries(back, list);
      return { same, value: same ? reduce(back) : null };
    },
    guard: (out) => out.same
  });
}

/**
 * A model's build-wide list at a switched call site, by producer (slice 3.3, the producer layers): `layers[i]` names the producer of
 * `list[i]` (a SPEED_WEAPON_LAYERS name). The list is cut into runs (consecutive entries of one producer, in the list's order); each run is
 * registered in its producer's layer under `${site}#${index}` and read back by that layer and key (a call site that runs again with another
 * run count, Rehan's swap, leaves no stale block a read could take). Each layer's runs are one read under the layer sub-site
 * speedLayerSite(site, layer) (its own counts, oracle compare and fallback: a layer whose read-back is not today's keeps today's runs); the
 * joined read-back is checked against the list (the same length, each entry ===) and the model's unchanged `reduce` runs on it. Phase a:
 * the value is today's (the reduction of an equal list in a new array).
 * Options (slice 3.5, the cast-rate ledger): `key` the registration prefix (default the site: a per-setup site's key carries the setup, its
 * counts stay under the wired `site`); `legacy` the site's own reading where it is not `reduce(list)` (the ledger reads the resolver's Cast
 * Speed as one term there); `valid` false when the list is not today's input (the ledger's resolver sources do not rebuild its aggregate):
 * the site keeps the legacy reading, counted as a fallback, and registers nothing.
 */
export function speedRunsAt(pool, stat, site, list, layers, reduce, { key = site, legacy = null, valid = true } = {}) {
  return speedAt(pool, stat, site, {
    legacy: legacy ?? (() => reduce(list)),
    pooled: () => {
      if (!valid) return { same: false, value: null };
      const runs = [];
      list.forEach((_, index) => {
        const layer = layers?.[index] ?? "line";
        const last = runs[runs.length - 1];
        if (last && last.layer === layer) last.end = index + 1; else runs.push({ layer, start: index, end: index + 1 });
      });
      runs.forEach((run, index) => pool.register(stat, run.layer, list.slice(run.start, run.end), { key: `${key}#${index}` }));
      const back = new Array(runs.length);
      for (const layer of [...new Set(runs.map((run) => run.layer))]) {
        const indexes = runs.flatMap((run, index) => (run.layer === layer ? [index] : []));
        const sub = speedLayerSite(site, layer);
        const today = indexes.map((index) => list.slice(runs[index].start, runs[index].end));
        const read = speedAt(pool, stat, sub, {
          legacy: () => today,
          pooled: () => {
            const reads = indexes.map((index) => { const items = pool.read(stat, { layers: [layer], key: `${key}#${index}` }).items; return corruptReadBack ? corruptReadBack(stat, sub, items) : items; });
            const same = reads.every((items, k) => sameEntries(items, today[k]));
            return { same, value: same ? reads : null };
          },
          guard: (out) => out.same
        });
        indexes.forEach((index, k) => { back[index] = read[k]; });
      }
      const joined = back.flat();
      const whole = corruptReadBack ? corruptReadBack(stat, site, joined) : joined;
      const same = sameEntries(whole, list);
      return { same, value: same ? reduce(whole) : null };
    },
    guard: (out) => out.same
  });
}

/**
 * The handle a switched model takes ({ site, list(stat, list, reduce, part), runs(stat, list, layers, reduce), layerOf(line) };
 * src/weapon-damage-model.js calculateWeaponAttack and readWeapon `speedPool`): made by the planner for each switched call site, on the
 * pass's StatPool. `part` (slice 3.3, a SPEED_HAND_PARTS name) puts a per-hand list under its own sub-site `${site}:${part}` (its own pool
 * key and switch counts); without one the list is the call site's own. `runs` (slice 3.3, the producer layers) puts a build-wide list
 * through speedRunsAt; `layerOf(line)` names a line's producer: `producers()` (a thunk, read once when the handle is made) lists
 * [layer, lines] pairs, the line objects the call site added by hand; `swap(line)` (Rehan's swap) marks the swap list's lines; any other
 * line is "line". Null without a pool or in ledger mode, so the model keeps today's code path. (The model must not import this module:
 * src/speed-pool.js's import closure reaches src/weapon-damage-model.js.)
 */
export function speedListHandle(pool, site, { producers = null, swap = null } = {}) {
  if (!pool || speedPoolMode() === "ledger") return null;
  const byLine = new Map();
  for (const [layer, lines] of (typeof producers === "function" ? producers() : producers) || []) for (const line of lines || []) byLine.set(line, layer);
  return {
    site,
    list: (stat, list, reduce, part = null) => speedListAt(pool, stat, part ? `${site}:${part}` : site, list, reduce),
    runs: (stat, list, layers, reduce) => speedRunsAt(pool, stat, site, list, layers, reduce),
    layerOf: (line) => byLine.get(line) ?? (swap && swap(line) ? "swap" : "line")
  };
}

/**
 * The cast-rate ledger's handle at a switched call site (slice 3.5; src/scorching-beam-cast-rate.js scorchingBeamCastRate's `speedPool`):
 * `terms(terms, layers, reduce, { legacy, valid })` registers the call's terms in the pass pool's Cast Speed by producer (`layers[i]`, a
 * src/cast-speed-producers.js CAST_SPEED_LAYERS name) under `${key}#${index}` (speedRunsAt), reads each layer back under its sub-site,
 * checks the joined read-back entry by entry (===) and runs the ledger's reducer on it. `legacy` is the ledger's own reading (its terms
 * with the resolver's Cast Speed as one operand): the fallback, and the oracle's compare. `valid` false (the resolver's sources do not
 * rebuild its aggregate) falls back. `site`: the wired name (SPEED_CAST_RATE_SITES); `key` (default the site) carries a per-setup site's
 * setup. Null without a pool or in ledger mode, so the ledger keeps today's path. (The ledger does not import this module.)
 */
export function castRateHandle(pool, site, { key = site } = {}) {
  if (!pool || speedPoolMode() === "ledger") return null;
  return { site, key, terms: (terms, layers, reduce, { legacy = null, valid = true } = {}) => speedRunsAt(pool, "castSpeed", site, terms, layers, reduce, { key, legacy, valid }) };
}

/**
 * The spell crit model's handle at a switched call site (slice 3.6; src/scorching-beam-critical.js scorchingBeamCritical's `speedPool`):
 * `terms(terms, layers, reduce, { legacy, valid })` registers the call's terms in the pass pool's Critical Strike Rating by producer
 * (`layers[i]`, a CRIT_RATING_LAYERS name) under `${key}#${index}` (speedRunsAt), reads each layer back under its sub-site, checks the joined
 * read-back entry by entry (===) and runs the model's reducer on it. `legacy` is the model's own reading (its terms with each aggregate one
 * operand): the fallback, and the oracle's compare. `valid` false (the per-line parts do not rebuild an aggregate) falls back. `site`: the
 * wired name (SPEED_SPELL_CRIT_SITES); `key` (default the site) carries a per-setup site's setup. Null without a pool or in ledger mode, so
 * the model keeps today's path. (The model does not import this module.)
 */
export function spellCritHandle(pool, site, { key = site } = {}) {
  if (!pool || speedPoolMode() === "ledger") return null;
  return { site, key, terms: (terms, layers, reduce, { legacy = null, valid = true } = {}) => speedRunsAt(pool, "critRating", site, terms, layers, reduce, { key, legacy, valid }) };
}

/**
 * The hit model's handle (slice 3.7; src/skill-hit-model.js calculateSkillHit's `speedPool`, src/hit-level-terms.js hitLevelReading): made
 * by the planner once per hit source on the pass's StatPool, `key` the source's setup key. `terms(stat, site, terms, layers, reduce, {
 * legacy, valid, part })` registers a reading's terms in that stat's pool by producer (`layers[i]`) under `${site}#${key}` (`:${part}` a
 * hand's index), through speedRunsAt (each layer read back under its sub-site, the joined read-back checked entry by entry, the hit's
 * reducer run on it). `legacy`: the hit's own reading (the one-term-per-operand terms; the fallback and the oracle's compare); `valid` false
 * (the parts do not rebuild an aggregate) falls back. `site` a SPEED_HIT_SITES name. Null without a pool or in ledger mode. (The hit model
 * does not import this module.)
 */
export function hitLevelHandle(pool, { key = null } = {}) {
  if (!pool || speedPoolMode() === "ledger") return null;
  return { key, terms: (stat, site, terms, layers, reduce, { legacy = null, valid = true, part = null } = {}) => speedRunsAt(pool, stat, site, terms, layers, reduce, { key: `${site}#${key}${part === null ? "" : `:${part}`}`, legacy, valid }) };
}

/**
 * The tag-scoped Attack Speed lines at a per-setup switched site (slice 3.4): `out` is the adjuster's own result for the setup's tags
 * ({ increased, additional, lines }, src/recipe-hit-aggregates.js scopedAttackSpeedAdjuster, memoised by tag key, so two setups with the
 * same tags share its line objects). Its lines are registered in the pass pool's layer SPEED_SCOPED_LAYER under `${site}#${setupKey}` (each
 * setup and each site its own block: an attack hit and Insatiable Greed's pool read their own, the Rehan path's fresh adjuster too), read
 * back by that layer and key, checked entry by entry (===), and the adjuster's own reducer (reduceScopedAttackSpeed) runs on the read-back:
 * the same float sequence, so the pool's value is today's. Counted under the wired `site` (SPEED_SCOPED_SITES), an empty list included.
 * No pool, or ledger mode: `out` itself.
 */
export const SPEED_SCOPED_LAYER = "scoped";
export function scopedSpeedAt(pool, site, setupKey, out) {
  const key = `${site}#${setupKey}`;
  return speedAt(pool, "attackSpeed", site, {
    legacy: () => out,
    pooled: () => {
      pool.register("attackSpeed", SPEED_SCOPED_LAYER, [...out.lines], { key });
      const read = pool.read("attackSpeed", { layers: [SPEED_SCOPED_LAYER], key }).items;
      const back = corruptReadBack ? corruptReadBack("attackSpeed", site, read) : read;
      const same = sameEntries(back, out.lines);
      return { same, value: same ? reduceScopedAttackSpeed(back) : null };
    },
    guard: (result) => result.same
  });
}

/**
 * Insatiable Greed's charge pool at a per-setup switched site (slice 3.4; src/planner.js attackSpeedToChargePool): its two terms in the
 * reducer's order, the weapon model's increased Attack Speed (`weaponIncreased`, as Number(x) || 0) then the scoped lines' increased sum
 * (`scopedIncreased`), registered in the layer SPEED_CHARGE_POOL_LAYER under `${site}#${setupKey}`, read back, checked entry by entry and
 * reduced as today ({ increasedPercent: weapon + scoped }). The weapon term stays one term (re-summing its per-line sources here would
 * change the float order: a phase-b candidate, not applied). No pool, or ledger mode: today's object.
 */
export const SPEED_CHARGE_POOL_LAYER = "chargePool";
const reduceChargePool = (terms) => ({ increasedPercent: terms[0].value + terms[1].value });
export function chargePoolAt(pool, site, setupKey, { weaponIncreased, scopedIncreased }) {
  const terms = [{ term: "weapon", value: Number(weaponIncreased) || 0 }, { term: "scoped", value: scopedIncreased }];
  const key = `${site}#${setupKey}`;
  return speedAt(pool, "attackSpeed", site, {
    legacy: () => reduceChargePool(terms),
    pooled: () => {
      pool.register("attackSpeed", SPEED_CHARGE_POOL_LAYER, [...terms], { key });
      const read = pool.read("attackSpeed", { layers: [SPEED_CHARGE_POOL_LAYER], key }).items;
      const back = corruptReadBack ? corruptReadBack("attackSpeed", site, read) : read;
      const same = sameEntries(back, terms);
      return { same, value: same ? reduceChargePool(back) : null };
    },
    guard: (result) => result.same
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Helpers.
const squash = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").trim();
const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const close = (a, b, rel = 1e-9) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b)) : a === b);
const factor = (values) => values.reduce((product, value) => product * Math.max(0, 1 + value / 100), 1);
const SYNTHETIC_ORIGINS = new Set(["derived", "buff", "follower"]);
const isModelLine = (line) => Boolean(line?.lineEffect) || SYNTHETIC_ORIGINS.has(line?.origin);
const WEAPON_SLOTS = new Set(["mainHand", "secondaryHand"]);
// A held weapon's own stats (src/weapon-damage-model.js readWeapon: BASE_CRIT, BASE_SPEED, LOCAL_SPEED, LOCAL_CRIT, LOCAL_CRIT_FLAT).
const WEAPON_OWN = /^(?:\d+(?:\.\d+)? (?:Critical Strike Rating|Attack Speed)|[+-]?\d+(?:\.\d+)?% gear Attack Speed|[+-]?\d+(?:\.\d+)?% Attack Critical Strike Rating for this gear|\+\d+(?:\.\d+)? (?:Attack )?Critical Strike Rating for this gear)$/i;
const SUPPORT_SOURCE = /^Support: /;
const AURA_SOURCE = /^Aura: /;
// The performing-Multistrike state (config_char_state 4000810), the tag the Multistrike speed lines' Attack Speed writes need.
const MULTISTRIKE_STATE = 4000810;
// The per-Focus-Blessing-stack affix of V3 (src/empower-buffs.js "Secret Origin Unleash": perStack = 737724 p0, cap p1).
const PER_STACK_AFFIXES = Object.freeze({ 737724: { blessing: "Focus", capParam: 1, source: "Secret Origin Unleash (src/empower-buffs.js: +p0% Cast Speed × Focus Blessing stacks, up to p1)" } });

let objectIds = new WeakMap(), nextObjectId = 1;
const idOf = (object) => { if (!object || typeof object !== "object") return 0; let id = objectIds.get(object); if (!id) objectIds.set(object, (id = nextObjectId++)); return id; };
const memoryIndexes = new WeakMap();
const memoryIndexFor = (heroMemories) => { if (!heroMemories || typeof heroMemories !== "object") return new Map(); let index = memoryIndexes.get(heroMemories); if (!index) memoryIndexes.set(heroMemories, (index = memoryIndexOf(heroMemories))); return index; };

/** A setup's query as the hit pool builds it: its tags with its supports' tag changes, Hit, Main Skill on the Main Skill, its id. */
export function setupQuery(setup, { tags = null, isMain = false, spell = false } = {}) {
  let set = skillTagsWithSupportChanges(tags || setup?.tags || [], setup);
  if (spell) { set = new Set([...set].filter((tag) => tag !== "Attack")); set.add("Spell"); }
  return { mine: [...[...set].map(tagKey), POOL_TAG.hit, ...(isMain ? [POOL_TAG.mainSkill] : [])], skillId: setup?.setupKey ?? null };
}

// One legacy entry: { key, source, text, value, mod, model, support, ownSkill, heldBuff, parentKey, conditional, timeShare }.
const entry = (item) => ({ key: lineKeyOf(item.source, item.text), parentKey: null, model: false, ...item, value: num(item.value) });
// A resolver line's parent line (its `derivedFrom`, when that line is in the list), by the resolver line's source and text: the weapon
// model and the hit list a resolver line by its text only.
const PARENTS = new WeakMap();
function lineInfoOf(list, source, text) {
  let held = PARENTS.get(list);
  if (!held || held.length !== list.length) {
    const plain = new Set(list.filter((line) => line && !isModelLine(line)).map((line) => lineKeyOf(line.source, line.text)));
    const map = new Map(), model = new Set();
    for (const line of list) {
      if (!line || !isModelLine(line)) continue;
      model.add(lineKeyOf(line.source, line.text));
      if (line.lineEffect && line.derivedFrom && plain.has(lineKeyOf(line.source, line.derivedFrom))) map.set(lineKeyOf(line.source, line.text), lineKeyOf(line.source, line.derivedFrom));
    }
    PARENTS.set(list, (held = { length: list.length, map, model }));
  }
  const key = lineKeyOf(source, text);
  return { parentKey: held.map.get(key) ?? null, model: held.model.has(key) };
}
const parentKeyOf = (list, source, text) => lineInfoOf(list, source, text).parentKey;
// The Effect families step 2 deferred and step 3 keeps as model writes (the brief B.3: Focus Buff, Empower / Warcry, Elixir, Blur, Origin):
// a planner-made line of theirs with no record write is out of step 3's scope.
const DEFERRED_FAMILY = /^Origin of |Focus(?: Buff)?\b|Euphoria|Warcry|Elixir|Distillate|\bDew\b|\bBlur\b/i;
const FOLLOWER_SOURCE = /^Follower: /;
// A hero module's own line (its source names the hero, a trait module, a hero memory effect the module models).
// A hero trait's line the module made (a planner-made "Hero trait: <name> (Lv N)" line: Berserk's, Frenzy's) is the module's too.
const HERO_MODULE_SOURCE = /^(?:Selena|Erika|Youga|Thea|Moto|Iris|Carino|Bing|Rehan|Rosa|Gemma|Sage)\b|\(hero memory\)$|^Hero trait(?: module)?:? /i;
// A Minion's ally buff on you (a module's Protocol: "Module: <name>: <Protocol>").
const MINION_SOURCE = /^Module: /;

// ---------------------------------------------------------------------------------------------------------------------------------
// The record side.
function recordItem(write) {
  const source = write.source || {};
  const conversion = write.conversion || null;
  const buff = source.kind === "buff" ? { id: source.buff ?? null, name: source.name ?? null, affix: source.affix ?? null, stage: source.stage ?? null } : null;
  const lineKey = conversion ? conversion.lineKey ?? null : source.lineKey ?? (source.lineSource != null || source.line != null ? lineKeyOf(source.lineSource, source.line) : null);
  return { key: buff ? `buff:${buff.name ?? buff.id}` : lineKey, lineKey, mod: write.mod, value: num(write.value), kind: buff ? "buff" : conversion ? "conversion" : source.kind === "text" ? "text" : "recipe", buff, affix: source.affixId ?? source.affix ?? conversion?.source?.affixId ?? null, local: Boolean(write.local), text: squash(source.line ?? conversion?.source?.line ?? ""), lineSource: source.lineSource ?? conversion?.source?.lineSource ?? null };
}
// The held weapons' own stat lines (V1: their base stat lines and gear-local lines): their line keys.
const weaponOwnKeys = (list) => new Set(list.filter((line) => line?.origin === "gear" && WEAPON_SLOTS.has(line.slot) && WEAPON_OWN.test(squash(line.text))).map((line) => lineKeyOf(line.source, line.text)));
const blessingEntries = (playerBuffs) => (playerBuffs?.list || []).filter((item) => item.stage === "blessing");
// config_char_state ids (4000000–4999999): a tag-borne condition on the holder's own state.
const isStateTag = (tag) => Number.isInteger(tag) && tag >= 4000000 && tag < 5000000;
// Does some alternative of `requirement` miss only state tags of the query's own list (and admit with them)?
function stateOnlyMissing(requirement, query) {
  if (!Array.isArray(requirement)) return false;
  return requirement.some((alt) => {
    const missing = [...(alt.mine || [])].filter((tag) => !query.mine.has(tag));
    if (!missing.length || !missing.every(isStateTag)) return false;
    return admits([{ ...alt, mine: (alt.mine || []).filter((tag) => !isStateTag(tag)) }], query);
  });
}
/** The held states of your buff set (its entries held some of the time): a reader's own tag list carries them (the GetAttr rule). */
export const heldStateTags = (playerBuffs) => [...new Set((playerBuffs?.list || []).filter((item) => item.view == null && (item.share > 0 || item.share === undefined)).flatMap((item) => item.states || []).filter(isStateTag))];
// A parent line's writes the record view drops for their conditions (V5), on the site's attributes and mods, as record items.
function conditionalWrites(line, { attrs, mods, query }) {
  const resolved = resolveLine(line);
  const effects = resolved?.chosen?.result?.effects || [];
  const scale = num(line.multiplier ?? 1) || 1;
  const out = [];
  effects.forEach((effect, index) => {
    if (effect.understood === false) return;
    // A per-stat write (node 119: "for every 1% of Life lost") on the attribute: its value needs the stat the resolver read, a fact.
    if (effect.kind === "perStat" && attrs.includes(encodedKey(effect.attr))) { out.push({ key: lineKeyOf(line.source, line.text), lineKey: lineKeyOf(line.source, line.text), mod: null, value: null, kind: "conditionalFact", affix: resolved.chosen.id ?? null, text: squash(line.text), lineSource: line.source ?? null, dynamic: [`node ${effect.node ?? 119} per stat`] }); return; }
    if (effect.kind !== "attr") return;
    const attr = effect.base ?? effect.attr;
    if (!attrs.includes(attr) || !mods.includes(effect.mod) || (effect.target ?? "self") !== "self") return;
    const requirement = normalizeRequirement(effect.tagIds ?? null);
    const admitted = admits(requirement, query);
    // A static write the query admits is in the view already; one it does not admit only for a state tag (a tag-borne condition: Dual
    // Wielding 4000530, a held buff's state) is the model's settled condition, as a non-static (gated) write is.
    if (admitted && staticWrite(effect)) return;
    if (!admitted && !stateOnlyMissing(requirement, query)) return;
    // A write whose value is an expression (a per-count line: "for each time you have Regained …, up to N"): its value needs the resolver's
    // count, a fact the record view does not have.
    if (!Number.isFinite(effect.value)) { out.push({ key: lineKeyOf(line.source, line.text), lineKey: lineKeyOf(line.source, line.text), mod: effect.mod, value: null, kind: "conditionalFact", affix: resolved.chosen.id ?? null, text: squash(line.text), lineSource: line.source ?? null, dynamic: effect.dynamic ?? null }); return; }
    out.push({ key: lineKeyOf(line.source, line.text), lineKey: lineKeyOf(line.source, line.text), mod: effect.mod, value: effect.value * scale, kind: "conditional", buff: null, affix: resolved.chosen.id ?? null, local: false, text: squash(line.text), lineSource: line.source ?? null, correction: "V5", conditions: (effect.conditions || []).map((condition) => condition.kind).filter(Boolean), row: effect.row ?? index });
  });
  // A line whose speed or crit sits in a buff it grants (node 374 / 301: "for every 3m of movement made recently. Stacks up to 3"): the
  // buff's stacks are a fact the record view does not have.
  if (!out.length && effects.some((effect) => effect.kind === "buffStacks" || effect.kind === "gainBuff")) out.push({ key: lineKeyOf(line.source, line.text), lineKey: lineKeyOf(line.source, line.text), mod: null, value: null, kind: "conditionalFact", affix: resolved?.chosen?.id ?? null, text: squash(line.text), lineSource: line.source ?? null, dynamic: ["a buff the line grants (node 374 / 301): its stacks"] });
  return out;
}

/**
 * The record side of one site: the record view read with the site's query, then the B.4.1 corrections (V1 to V5). Returns { items,
 * corrected } (`corrected`: the items V1 / V2 left out, each with its correction's name).
 */
// The record view of a list, kept per list object for its length, buff set, buff count and stat inputs (a hit is computed several times a
// pass; the view is an AttributePool built from the compiled record layer, src/stat-pool.js).
const VIEWS = new WeakMap();
function viewFor(list, { stats, movementSpeedPercent, playerBuffs }) {
  const seeds = ["strength", "dexterity", "intelligence", "maxLife", "maxMana", "maxEnergyShield", "evasion", "armor"].map((name) => stats?.[name] ?? "").join(",");
  const key = `${list.length}|${idOf(playerBuffs)}|${playerBuffs?.list?.length ?? -1}|${seeds}|${movementSpeedPercent ?? ""}`;
  const held = VIEWS.get(list);
  if (held && held.key === key) return held.view;
  const view = recordView(list, { stats, movementSpeedPercent, playerBuffs });
  VIEWS.set(list, { key, view });
  return view;
}

function recordSide(stat, site, { list, query, attrs, mods, playerBuffs, stats, movementSpeedPercent, legacy, requireTag = null }) {
  const view = viewFor(list, { stats, movementSpeedPercent, playerBuffs });
  const read = view.query("player", attrs, { query: makeQuery(query), mods, layers: ["record"], conversions: "traced", requireTag });
  let items = read.writes.map(recordItem).map((item) => (corruptRecord ? corruptRecord(stat, site, item) : item));
  const corrected = [];
  // V1: a held weapon's own stat (its base stat line, a gear-local line; a write the record view marked local, node 363 / 364).
  const own = weaponOwnKeys(list);
  items = items.filter((item) => { if (item.kind === "recipe" && (item.local || own.has(item.lineKey))) { corrected.push({ ...item, correction: "V1" }); return false; } return true; });
  // V2: Divine Grace replaced the Blessings' base effect (src/blessing-model.js: the Blessing model's replacement, `divineGrace` on the buff
  // set's entry; Eternity, Eternal Sea Fog, Vorax Limb: Waist on the fixtures): no record row "0" speed. Gated on the model's own flag, not
  // on its speed reading 0, so a model that wrongly read 0 would still show.
  const replaced = new Set(blessingEntries(playerBuffs).filter((item) => item.divineGrace === true && num(item.stacks) > 0).map((item) => item.name));
  if (replaced.size && (attrs.includes(6001) || attrs.includes(6002))) items = items.filter((item) => { if (item.kind === "buff" && item.buff?.stage === "blessing" && replaced.has(item.buff.name)) { corrected.push({ ...item, correction: "V2" }); return false; } return true; });
  // V3: an affix per Blessing stack.
  items = items.map((item) => {
    const rule = item.kind === "buff" ? PER_STACK_AFFIXES[item.affix] : null;
    if (!rule) return item;
    const holder = (playerBuffs?.list || []).find((buffEntry) => buffEntry.buff === item.buff.id || buffEntry.name === item.buff.name);
    const args = (buffRecordRows(item.buff.id)?.rows?.["0"] || []).find(([affix]) => affix === Number(item.affix))?.[1] || [];
    const cap = Number.isFinite(gameLevelValue(args[rule.capParam], Number.isFinite(holder?.level) ? holder.level : 20)) ? gameLevelValue(args[rule.capParam], Number.isFinite(holder?.level) ? holder.level : 20) : Infinity;
    const stacks = Math.min(cap, Math.max(0, Math.floor(num(playerBuffs?.stacks?.(rule.blessing, { stage: "blessing" })))));
    countCorrection("V3", stat, site);
    return { ...item, value: item.value * stacks, correction: "V3", detail: { perStack: item.value, stacks, cap, rule: rule.source } };
  });
  // V4: an Aura's added effect, written on its record.
  const gained = auraGainedEffects(list);
  for (const aura of (playerBuffs?.list || []).filter((item) => item.stage === "aura" && gained[item.name])) {
    const share = Number.isFinite(aura.share) && aura.share < 1 ? aura.share : 1;
    for (const [attr, keyName] of [[6002, "castSpeedPercent"], [6001, "attackSpeedPercent"]]) {
      const value = num(gained[aura.name][keyName]);
      if (!value || !attrs.includes(attr) || !mods.includes(3)) continue;
      items.push({ key: `buff:${aura.name}`, lineKey: null, mod: 3, value: value * num(aura.effect ?? 1) * share, kind: "buff", buff: { id: aura.buff ?? null, name: aura.name, affix: "added effect", stage: "aura" }, affix: null, local: false, text: squash(gained[aura.name].sources?.[0]?.text ?? ""), lineSource: gained[aura.name].sources?.[0]?.source ?? null, correction: "V4" });
      countCorrection("V4", stat, site);
    }
  }
  // V5: the conditional writes of the lines the resolver or the site's model holds.
  // (Each copy of a parent line is its own write: two equal slate lines give two derived lines.)
  const byKey = new Map();
  for (const line of list) if (line && !isModelLine(line)) { const key = lineKeyOf(line.source, line.text); byKey.set(key, [...(byKey.get(key) || []), line]); }
  const parents = new Set(legacy.filter((item) => item.parentKey || item.conditional).map((item) => item.parentKey || item.key));
  for (const key of parents) {
    for (const line of byKey.get(key) || []) {
      const extra = conditionalWrites(line, { attrs, mods, query: makeQuery(query) });
      if (extra.length) items.push(...extra);
    }
  }
  for (const item of corrected) countCorrection(item.correction, stat, site);
  return { items, corrected };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The compare.
const sameName = (source, name) => Boolean(name) && String(source ?? "").toLowerCase().includes(String(name).toLowerCase());
function compareSite(stat, site, legacy, items, { lineState = false, heldNames = [], beforeBlessings = false } = {}) {
  const out = [];
  const unused = new Set(items.map((_, index) => index));
  const take = (predicate) => { for (const index of unused) if (predicate(items[index])) { unused.delete(index); return items[index]; } return null; };
  const unpaired = [];
  const push = (finding) => out.push({ stat, site, ...finding, ...(lineState && !KNOWN_CLASSES.has(finding.class) && finding.class !== "reconstruction" ? { class: "lineStateRead", residualClass: finding.class } : {}) });
  for (const item of legacy) {
    // A line the record reads by its own key (and bucket).
    let pair = take((other) => (other.kind === "recipe" || other.kind === "text") && other.key === item.key && other.mod === item.mod) ?? take((other) => (other.kind === "recipe" || other.kind === "text") && other.key === item.key);
    if (pair) { if (!close(pair.value, item.value) || pair.mod !== item.mod) push({ kind: "value", class: "lineValue", key: item.key, mod: item.mod, legacy: item.value, record: pair.value, detail: { text: item.text, recordMod: pair.mod, affix: pair.affix } }); continue; }
    // A derived or conditional entry against its parent's node 114 record or its settled conditional write (V5).
    const parentKey = item.parentKey || (item.conditional ? item.key : null);
    // (A line's node 114 reading the hit model makes under the line's own source: Bladerunner's Movement Speed share on a Mobility skill.)
    if (!item.ownSkill && !FOLLOWER_SOURCE.test(String(item.source ?? ""))) {
      pair = take((other) => other.kind === "conversion" && other.mod === item.mod && ((parentKey && other.lineKey === parentKey) || (other.lineSource && other.lineSource === item.source)));
      if (pair) { const equal = close(pair.value, item.value, 1e-3); push({ kind: equal ? "pair" : "value", class: equal ? "node114TwoForms" : "node114Value", key: item.key, mod: item.mod, legacy: item.value, record: pair.value, detail: { text: item.text, record: pair.text, affix: pair.affix } }); continue; }
    }
    if (parentKey) {
      // The parent's write the query admits with your held states (a tag-borne condition the unit buff set settles: Hasten, Focus Blessing).
      pair = item.parentKey ? take((other) => (other.kind === "recipe" || other.kind === "text") && other.lineKey === parentKey && other.mod === item.mod) : null;
      if (pair) { push({ kind: "pair", class: "V5", key: item.key, mod: item.mod, legacy: item.value, record: pair.value, detail: { text: item.text, record: pair.text, affix: pair.affix, settledBy: "a held state on your buff set", ratio: pair.value ? item.value / pair.value : null } }); continue; }
      pair = take((other) => other.kind === "conditional" && other.lineKey === parentKey && other.mod === item.mod);
      if (pair) { push({ kind: "pair", class: "V5", key: item.key, mod: item.mod, legacy: item.value, record: pair.value, detail: { text: item.text, record: pair.text, affix: pair.affix, conditions: pair.conditions, ratio: pair.value ? item.value / pair.value : null } }); continue; }
      pair = take((other) => other.kind === "conditionalFact" && other.lineKey === parentKey && (other.mod === item.mod || other.mod === null));
      if (pair) { push({ kind: "value", class: "conditionalFact", key: item.key, mod: item.mod, legacy: item.value, record: null, detail: { text: item.text, record: pair.text, affix: pair.affix, dynamic: pair.dynamic } }); continue; }
    }
    // A planner-made line standing for a held buff against that buff's record: an equal write of a buff its source names first, else the
    // longest buff name it names. (The follower's buffs on you are its own, never a buff of your set that shares their name.)
    if ((item.model || item.heldBuff) && !FOLLOWER_SOURCE.test(String(item.source ?? ""))) {
      let best = null;
      const names = (other) => other.kind === "buff" && other.mod === item.mod && (item.heldBuff ? other.buff?.name === item.heldBuff || sameName(other.buff?.name, item.heldBuff) : sameName(item.source, other.buff?.name));
      const rank = (other) => [close(other.value, item.value, 1e-6) ? 1 : 0, String(other.buff?.name ?? "").length];
      for (const index of unused) {
        const other = items[index];
        if (!names(other)) continue;
        if (best === null) { best = index; continue; }
        const [equal, length] = rank(other), [bestEqual, bestLength] = rank(items[best]);
        if (equal > bestEqual || (equal === bestEqual && length > bestLength)) best = index;
      }
      if (best !== null) {
        pair = items[best]; unused.delete(best);
        const equal = close(pair.value, item.value, 1e-6), rounded = !equal && close(pair.value, item.value, 1e-3);
        push({ kind: equal || rounded ? "pair" : "value", class: equal ? (pair.correction || "heldBuffTwoForms") : rounded ? "roundingTwoForms" : "heldBuffValue", key: item.key, mod: item.mod, legacy: item.value, record: pair.value, detail: { text: item.text, buff: pair.buff?.name, buffId: pair.buff?.id ?? null, affix: pair.buff?.affix ?? null, ...(pair.correction ? { correction: pair.correction, correctionDetail: pair.detail ?? null } : {}) } });
        continue;
      }
    }
    // A line a multi-line gear modifier holds.
    pair = item.text ? take((other) => other.kind === "recipe" && other.text && squash(item.text).includes(other.text) && other.mod === item.mod && close(other.value, item.value)) : null;
    if (pair) continue;
    unpaired.push(item);
  }
  for (const item of unpaired) {
    const heldNamed = item.model && heldNames.some((name) => sameName(item.source, name));
    const source = String(item.source ?? "");
    const cls = item.reconstruction ? "reconstruction" : item.support ? "setupSupport" : item.ownSkill ? "ownSkill" : item.parentKey || item.conditional ? "conditionalUnsettled"
      : item.model && FOLLOWER_SOURCE.test(source) ? "followerBuff" : item.model && MINION_SOURCE.test(source) ? "minionBuff" : item.model && HERO_MODULE_SOURCE.test(source) ? "heroModule" : item.model && DEFERRED_FAMILY.test(source) ? "deferredFamily"
      : item.heldBuff || heldNamed || (item.model && (AURA_SOURCE.test(source) || item.buffLike)) ? "heldBuffModel" : item.model ? "modelLine" : "textLine";
    push({ kind: "modelOnly", class: cls, key: item.key, mod: item.mod, legacy: item.value, record: null, detail: { text: item.text, source: item.source } });
  }
  for (const index of unused) {
    const item = items[index];
    if (item.kind === "conditionalFact") continue;
    const cls = item.kind === "buff" && beforeBlessings && item.buff?.stage === "blessing" ? "beforeBlessings" : item.kind === "buff" ? "recordHeldBuff" : item.kind === "conversion" ? "recordNode114" : item.kind === "conditional" ? "conditionalUnsettled" : "recordLine";
    push({ kind: "recordOnly", class: item.correction && item.kind === "buff" ? item.correction : cls, key: item.key, mod: item.mod, legacy: null, record: item.value, detail: { text: item.text, source: item.lineSource, affix: item.affix, ...(item.buff ? { buff: item.buff.name, buffId: item.buff.id } : {}), ...(item.correction ? { correction: item.correction } : {}) } });
  }
  return out;
}

// The factor the residual findings make on the site's value: increased Σ and additional Π (and the crit rating's flat part).
// The factor one residual finding would make on its site's value if the record's reading replaced today's (record ÷ today): an increased
// entry on the site's Σ increased, an additional one its own factor, a flat one on base + Σ flat. Null for an unread record value (a fact).
function findingSize(finding, legacy, { base = 0 } = {}) {
  if (KNOWN_CLASSES.has(finding.class) || ["reconstruction", "error", "conditionalFact"].includes(finding.class)) return null;
  const delta = (finding.record ?? 0) - (finding.legacy ?? 0);
  if (finding.mod === 3) { const inc = legacy.filter((item) => item.mod === 3).reduce((total, item) => total + item.value, 0); return Math.max(0, 1 + (inc + delta) / 100) / Math.max(1e-9, Math.max(0, 1 + inc / 100)); }
  if (finding.mod === 4) return Math.max(0, 1 + (finding.record ?? 0) / 100) / Math.max(1e-9, Math.max(0, 1 + (finding.legacy ?? 0) / 100));
  if (finding.mod === 1) { const flat = legacy.filter((item) => item.mod === 1).reduce((total, item) => total + item.value, 0); return base + flat > 0 ? Math.max(0, base + flat + delta) / (base + flat) : null; }
  return null;
}

/**
 * The oracle at one read site. `legacy`: the site's entries ({ source, text, value, mod, … }: entry hints `model`, `support`, `ownSkill`,
 * `heldBuff`, `parentKey`, `conditional`); `totals`: the site's own numbers to check the entries against ({ increased, additionalFactor,
 * additionalSum, flat }: a mismatch is a "reconstruction" finding); options: the record view's inputs and the site's query.
 */
export function observeSpeed(stat, site, legacy, { list = [], query = {}, attrs = SPEED_ATTR[stat] || [], mods = stat === "critRating" ? [1, 3, 4] : [3, 4], playerBuffs = null, stats = null, movementSpeedPercent = null, totals = null, lineState = false, beforeBlessings = false, base = 0, note = null, requireTag = null } = {}) {
  if (speedPoolMode() !== "oracle") return;
  countObservation(stat, site);
  try {
    // (A zero-valued entry adds nothing: a record write it stands for, if any, shows as record-only.)
    const entries = legacy.map(entry).filter((item) => item.value !== 0);
    // The listing against the site's own numbers.
    const recon = [];
    if (totals) {
      // The spell crit model keeps its part-time terms out of its totals (src/crit-time-states.js); the weapon model and the cast rate sum them.
      const counted = totals.excludeTimeShare ? entries.filter((item) => !item.timeShare) : entries;
      const check = (name, mine, theirs, rel = 1e-9) => { if (Number.isFinite(theirs) && !close(mine, theirs, rel)) recon.push({ stat, site, kind: "reconstruction", class: "reconstruction", key: `${site}:${name}`, mod: null, legacy: theirs, record: mine, detail: { part: name, note } }); };
      if ("increased" in totals) check("increased", counted.filter((item) => item.mod === 3).reduce((total, item) => total + item.value, 0), totals.increased);
      if ("flat" in totals) check("flat", counted.filter((item) => item.mod === 1).reduce((total, item) => total + item.value, 0), totals.flat);
      if ("additionalFactor" in totals) check("additionalFactor", factor(counted.filter((item) => item.mod === 4).map((item) => item.value)), totals.additionalFactor);
      if ("additionalSum" in totals) check("additionalSum", counted.filter((item) => item.mod === 4).reduce((total, item) => total + item.value, 0), totals.additionalSum);
      // A rating total (Vendetta's crit): (base + Σ flat) × (1 + Σ increased) × Π additional.
      if ("rating" in totals) {
        const sumOf = (mod) => counted.filter((item) => item.mod === mod).reduce((total, item) => total + item.value, 0);
        check("rating", Math.max(0, (Number(base) || 0) + sumOf(1)) * Math.max(0, 1 + sumOf(3) / 100) * factor(counted.filter((item) => item.mod === 4).map((item) => item.value)), totals.rating);
      }
    }
    // V5: your held states join the query's own list (a tag-borne condition, "when having Hasten", is settled by the unit buff set).
    const states = heldStateTags(playerBuffs);
    const settledQuery = states.length ? { ...query, mine: [...(query.mine || []), ...states] } : query;
    const { items, corrected } = recordSide(stat, site, { list, query: settledQuery, attrs, mods, playerBuffs, stats, movementSpeedPercent, legacy: entries, requireTag });
    // The held buffs' names (a planner-made line naming one with no record write the view evaluates is a held buff's model line).
    const heldNames = [...new Set((playerBuffs?.list || []).filter((item) => item.share > 0 || item.share === undefined).map((item) => item.name).filter((name) => name && String(name).length > 3))];
    const found = compareSite(stat, site, entries, items, { lineState, heldNames, beforeBlessings });
    for (const item of corrected) found.push({ stat, site, kind: "corrected", class: item.correction, key: item.key, mod: item.mod, legacy: null, record: item.value, detail: { text: item.text, source: item.lineSource, ...(item.buff ? { buff: item.buff.name, buffId: item.buff.id } : {}) } });
    // V5 is counted where it settles a pair (a conditional write, or a write the held states admit).
    const settled = found.filter((finding) => finding.class === "V5").length;
    if (settled) countCorrection("V5", stat, site, settled);
    for (const finding of [...recon, ...found]) noteFinding({ ...finding, size: findingSize(finding, entries, { base }), ...(note ? { note } : {}) });
  } catch (error) {
    noteFinding({ stat, site, kind: "error", class: "error", key: `${site}:error`, mod: null, legacy: null, record: null, detail: { message: String(error?.stack || error).slice(0, 400) }, size: null });
  }
}
/** Count a feature a site exercises (scoped Attack Speed, per-hand dual-wield crit, crit time-states). */
export function observeSpeedFeature(stat, feature) { if (speedPoolMode() === "oracle") countObservation(stat, `feature:${feature}`); }

// ---------------------------------------------------------------------------------------------------------------------------------
// Site listings.

/**
 * The cast-rate ledger's listing (src/scorching-beam-cast-rate.js) from its call's `args` and `result`: each line's text reading, the
 * recipe's reading where the adjuster placed it (result.recipe), the resolver's lines (args.lineSpeed.sources), the Agility Blessing, Aim's
 * average, the supports, Ceaseless Tide. `list`: the lines the call's adjuster read; `memory`: whether the call's gear is memory-merged.
 * Returns { entries, totals }.
 */
export function castRateListing(args = {}, result = {}, { list = [], heroMemories = null, memory = true } = {}) {
  const talent = args.talentSlate?.candidateTalent || {}, slate = args.talentSlate?.candidateSlate || {};
  const channeledCounted = num(talent.channeledAttackAndCastSpeedPercent) + num(slate.channeledAttackAndCastSpeedPercent) !== 0;
  const recipe = result.recipe?.mode === "recipe";
  const diffs = new Map((result.recipe?.unread?.differences || []).map((diff) => [lineKeyOf(diff.source, diff.text), diff]));
  const memoryIndex = memory ? memoryIndexFor(heroMemories) : new Map();
  const entries = [];
  for (const line of list) {
    if (!line || isModelLine(line)) continue;
    const key = lineKeyOf(line.source, line.text);
    const reading = (recipe && diffs.get(key)?.recipeReading) || textSpeedOfLine(line, { channeledCounted, memoryIndex });
    if (reading.increased) entries.push({ source: line.source, text: line.text, value: reading.increased, mod: 3 });
    if (!recipe) for (const value of reading.additional || []) if (value) entries.push({ source: line.source, text: line.text, value, mod: 4 });
  }
  if (recipe) for (const line of result.recipe.additionalLines || []) if (num(line.value)) entries.push({ source: line.source, text: line.text, value: line.value, mod: 4 });
  if (num(args.blessings?.castSpeedPercent)) entries.push({ source: "Agility Blessing (blessing model)", text: "Cast Speed", value: args.blessings.castSpeedPercent, mod: 3, model: true, heldBuff: "Agility" });
  if (num(args.aimCastSpeedPercent)) entries.push({ source: "Aim (average)", text: "Cast Speed", value: args.aimCastSpeedPercent, mod: 3, model: true, heldBuff: "Aim" });
  // The resolver's lines name their parent line in their text ("<body> (<line>)", src/line-effects.js castSpeed.sources).
  for (const item of args.lineSpeed?.sources || []) {
    const text = String(item.text ?? "");
    const parent = list.find((line) => line && !isModelLine(line) && line.source === item.source && text.endsWith(` (${line.text})`));
    entries.push({ source: item.source, text: item.text, value: item.value, mod: item.additional ? 4 : 3, model: true, parentKey: parent ? lineKeyOf(parent.source, parent.text) : null });
  }
  // The supports: Scorching Beam reads every enabled support's speed clause, another setup Quick Decision's additional only.
  const main = args.main;
  const beamSpeed = main?.name === "Scorching Beam" && Array.isArray(main?.supportEffects?.speed) ? main.supportEffects.speed.filter((line) => line.kind === "cast" || line.kind === "both") : null;
  if (beamSpeed) for (const line of beamSpeed) entries.push({ source: line.source || `Support: ${line.support ?? "?"}`, text: line.text ?? "", value: line.value, mod: line.additional ? 4 : 3, model: true, support: true });
  else for (const support of (main?.supports || []).filter((item) => item.enabled !== false && item.name === "Quick Decision")) {
    const value = Number(support.effects?.join(" ").match(/([+-]\d+(?:\.\d+)?)\s*%\s+additional Attack and Cast Speed/i)?.[1]) || 0;
    if (value) entries.push({ source: `Support: ${support.name}`, text: `${value > 0 ? "+" : ""}${value}% additional Attack and Cast Speed`, value, mod: 4, model: true, support: true });
  }
  if (args.ceaselessTide) entries.push({ source: "Ceaseless Tide (hero memory)", text: "×0.8 Cast Speed", value: -20, mod: 4, model: true });
  // Recipe mode: what the gear's additional key holds beyond its lines' text readings stays one term (the ledger's gearRemainder).
  if (recipe) {
    const textAdditional = list.filter((line) => line && !isModelLine(line)).reduce((total, line) => total + (textSpeedOfLine(line, { channeledCounted, memoryIndex }).additional || []).reduce((sum, value) => sum + value, 0), 0);
    const remainder = num(args.equipment?.candidate?.["castSpeedPercent:more"]) - textAdditional;
    if (Math.abs(remainder) > 1e-9) entries.push({ source: "Gear additional Cast Speed key (remainder)", text: "beyond its listed lines", value: remainder, mod: 4, model: true, reconstruction: true });
  }
  // The ledger's own numbers: the increased Σ, and in recipe mode the additional product (casts ÷ the press share ÷ base ÷ the increased
  // factor). The text mode sums its additional lines into one term with the support's: its product is not checked.
  const baseRate = num(result.baseRate), press = Number.isFinite(result.pressShare) && result.pressShare > 0 ? result.pressShare : 1;
  const increasedFactor = Math.max(0, 1 + num(result.increasedPercent) / 100);
  const totals = { increased: result.increasedPercent };
  if (recipe && baseRate > 0 && increasedFactor > 0) totals.additionalFactor = num(result.castsPerSecond) / press / baseRate / increasedFactor;
  return { entries, totals };
}

/** The weapon model's listing (src/weapon-damage-model.js calculateWeaponAttack): its Attack Speed lines and its crit lines. */
// A listed line (the weapon model's, the hit's) as a legacy entry: a resolver line's parent, whether it is planner-made.
function listedEntry(item, list, mod) {
  const info = lineInfoOf(list, item.source, item.text);
  return { source: item.source, text: item.text, value: item.value, mod, model: info.model || isModelLine(item) || AURA_SOURCE.test(String(item.source)) || SUPPORT_SOURCE.test(String(item.source)), parentKey: info.parentKey, conditional: Boolean(item.condition), timeShare: item.timeShare ?? null, buffLike: item.origin === "derived",
    support: SUPPORT_SOURCE.test(String(item.source)), ownSkill: / own Attack Speed$|: Movement Speed share$/.test(String(item.source)) };
}
export function weaponListing(result = {}, { list = [] } = {}) {
  const speed = (result.attackSpeed?.sources || []).map((item) => listedEntry(item, list, item.additional ? 4 : 3));
  const crit = (result.crit?.sources || []).map((item) => listedEntry(item, list, item.layer === "flat" ? 1 : item.layer === "additional" ? 4 : 3));
  return {
    speed, crit,
    speedTotals: result.attackSpeed ? { increased: result.attackSpeed.increasedPercent, additionalFactor: result.attackSpeed.additionalFactor } : null,
    critTotals: result.crit ? { flat: result.crit.flatRating, increased: result.crit.increasedRatingPercent, additionalFactor: result.crit.additionalRatingFactor } : null
  };
}

// The spell crit model's own reading of a planner-made line (src/scorching-beam-critical.js, its lineEffect loop): { flat, increased,
// additional, timeShare }.
const RATING_PERCENT = /^([+-]?\d+(?:\.\d+)?)% (?:Spell )?Critical Strike Rating$/i;
const RATING_ADDITIONAL = /^([+-]?\d+(?:\.\d+)?)% additional (?:Spell |Attack and Spell )?Critical Strike Rating$/i;
const RATING_FLAT = /^([+-]\d+(?:\.\d+)?) (?:(?:Attack and )?Spell )?Critical Strike Rating$/i;
const SENTRY_RATING = /^([+-]?\d+(?:\.\d+)?)% Sentry Skill Critical Strike Rating$/i;
function lineEffectCrit(line, main) {
  const out = [];
  const text = String(line.text ?? "").trim(), share = timeShareOf(line), scale = num(line.multiplier ?? 1) || 1;
  const sentry = (main?.tags || []).includes("Sentry");
  if (sentry) { const match = text.match(SENTRY_RATING); if (match) out.push({ value: Number(match[1]) * scale, mod: 3 }); }
  if (!line.lineEffect.luckyCrit) {
    let match = text.match(RATING_PERCENT);
    if (match) out.push({ value: Number(match[1]) * scale, mod: 3, timeShare: share });
    else if ((match = text.match(RATING_ADDITIONAL))) out.push({ value: Number(match[1]) * scale, mod: 4, timeShare: share });
    else if ((match = text.match(RATING_FLAT))) out.push({ value: Number(match[1]) * scale, mod: 1, timeShare: share });
  }
  const tagged = taggedCritLines([line], main);
  if (tagged.ratingPercent) out.push({ value: tagged.ratingPercent, mod: 3, timeShare: share });
  if (tagged.ratingFlat) out.push({ value: tagged.ratingFlat, mod: 1, timeShare: share });
  return out;
}

/**
 * The spell crit model's listing (src/scorching-beam-critical.js scorchingBeamCritical) from its call's `main`, `list` and `result`:
 * each line's reading (the text and key readers, the recipe's where the adjuster placed it; a planner-made line by the model's own
 * loop), Towering Presence, the supports (Critical Strike Rating Increase, Control Spell, the census crit). Returns { entries, totals }.
 */
export function spellCritListing(main = {}, result = {}, { list = [], heroMemories = null } = {}) {
  const recipe = result.recipe?.mode === "recipe";
  const diffs = new Map((result.recipe?.unread?.differences || []).map((diff) => [lineKeyOf(diff.source, diff.text), diff]));
  const memoryIndex = memoryIndexFor(heroMemories);
  const entries = [];
  let recipeAdditional = 1;
  for (const diff of result.recipe?.unread?.differences || []) recipeAdditional *= factor(diff.recipeReading?.additional || []) / Math.max(1e-12, factor(diff.textReading?.additional || []));
  const plainKeys = new Set(list.filter((line) => line && !isModelLine(line)).map((line) => lineKeyOf(line.source, line.text)));
  for (const line of list) {
    if (!line) continue;
    // A resolver line names its parent line (`derivedFrom`) when one is in the list.
    const parentKey = line.derivedFrom && plainKeys.has(lineKeyOf(line.source, line.derivedFrom)) ? lineKeyOf(line.source, line.derivedFrom) : null;
    if (line.lineEffect) { for (const item of lineEffectCrit(line, main)) entries.push({ source: line.source, text: line.text, ...item, model: true, parentKey }); continue; }
    const key = lineKeyOf(line.source, line.text);
    const reading = (recipe && diffs.get(key)?.recipeReading) || textCritOfLine(line, main, memoryIndex, critLineReading);
    if (reading.flat) entries.push({ source: line.source, text: line.text, value: reading.flat, mod: 1, model: isModelLine(line) });
    if (reading.increased) entries.push({ source: line.source, text: line.text, value: reading.increased, mod: 3, model: isModelLine(line) });
    for (const value of reading.additional || []) if (value) entries.push({ source: line.source, text: line.text, value, mod: 4, model: isModelLine(line) });
  }
  if ((main?.tags || []).includes("Spell")) for (const line of list) if (line?.spellBaseCritRating?.value > 0) entries.push({ source: line.source, text: `${line.text} (Towering Presence: base rating for Spell skills)`, value: line.spellBaseCritRating.value, mod: 1, model: true });
  for (const support of (main?.supports || []).filter((item) => item.enabled !== false)) {
    if (support.name === "Critical Strike Rating Increase") entries.push({ source: `Support: ${support.name}`, text: "Critical Strike Rating", value: criticalStrikeRatingIncreasePercent(support.effectiveLevel || support.level || 20), mod: 3, model: true, support: true });
    if (support.name === "Control Spell") entries.push({ source: `Support: ${support.name}`, text: "Critical Strike Rating", value: controlSpellCriticalRatingPercent(), mod: 3, model: true, support: true });
  }
  for (const line of (main?.supportEffects?.crit || []).filter((item) => item.census)) entries.push({ source: line.source || "Support (census crit)", text: line.text ?? "", value: line.value, mod: line.kind === "ratingFlat" ? 1 : 3, model: true, support: true });
  const totals = { excludeTimeShare: true, flat: result.flatRating, increased: result.increasedRatingPercent, additionalFactor: num(result.lineCrit?.additionalFactor ?? 1) * recipeAdditional };
  return { entries, totals };
}

/** A skill hit's listing (src/skill-hit-model.js result): its speed sources and its attack crit (the weapon crit, the support crit, the tagged lines). */
export function hitListing(hit = {}, { list = [], tags = new Set(), castRateEntries = null } = {}) {
  const rate = hit.rate || {};
  const speedType = rate.speedType;
  const sources = rate.castSpeedSources || [];
  const tag = (item) => listedEntry(item, list, item.additional ? 4 : 3);
  // A Multistrike speed line (attr 6351, "… when performing Multistrikes"): the hit lists it with its own suffix; it is the line itself, read
  // under the condition the hit model settled (this skill can Multistrike).
  const MULTISTRIKE_SUFFIX = / \([^()]* can Multistrike; whole sequence, provisional\)$/;
  const multistrike = (item) => MULTISTRIKE_SUFFIX.test(String(item.text));
  let speed = null, multistrikeSpeed = null;
  if (speedType === "attack-speed") {
    speed = sources.filter((item) => !multistrike(item)).map(tag);
    multistrikeSpeed = sources.filter(multistrike).map((item) => ({ ...tag({ ...item, text: String(item.text).replace(MULTISTRIKE_SUFFIX, "") }), conditional: true }));
  // A fixed hit (its use time not scaled) still reads the cast rate's factor (src/skill-hit-model.js speedFactor, castBonus): as a cast hit.
  } else if (speedType !== "attack-speed" && castRateEntries) speed = [...castRateEntries, ...sources.slice(1).map(tag)];
  let crit = null;
  const attackCrit = hit.crit?.attackCrit || null;
  if (attackCrit) {
    crit = (attackCrit.sources || []).map((item) => listedEntry(item, list, item.layer === "flat" ? 1 : item.layer === "additional" ? 4 : 3));
    for (const item of hit.crit?.supportRating?.sources || []) crit.push({ source: item.source, text: item.text, value: item.value, mod: item.kind === "ratingFlat" ? 1 : item.kind === "ratingAdditional" ? 4 : 3, model: true, support: SUPPORT_SOURCE.test(String(item.source)), heldBuff: AURA_SOURCE.test(String(item.source)) ? String(item.source).replace(/^Aura: /, "").replace(/ \/ .*$/, "") : null });
    // The tag-scoped crit lines (src/scorching-beam-critical.js taggedCrit), one line at a time.
    for (const line of list) {
      if (!line || timeShareOf(line)) continue;
      const one = taggedCritLines([line], { tags: [...tags] });
      if (one.ratingPercent) crit.push({ source: line.source, text: line.text, value: one.ratingPercent, mod: 3, model: isModelLine(line) });
      if (one.ratingFlat) crit.push({ source: line.source, text: line.text, value: one.ratingFlat, mod: 1, model: isModelLine(line) });
    }
  }
  return { speed, multistrikeSpeed, crit, weaponBase: attackCrit ? num(attackCrit.weaponRating) : 0 };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The site observers the planner calls (each a no-op unless TLI_POOL_SPEED=oracle; nothing they compute reaches the planner).

// The last cast-rate listing of each setup (castRate:hit), read by that setup's hit observation (its own speed is the ledger's × its
// supports'): kept here, never on the planner's objects.
const castRateListings = new Map();

/** A cast-rate ledger call (`args`, its `result`): the listing against the record view. `keep`: a setup key to keep the listing under. */
export function observeCastRate(site, args, result, { list = [], heroMemories = null, memory = true, setup = null, isMain = false, playerBuffs = null, stats = null, movementSpeedPercent = null, lineState = false, beforeBlessings = false, note = null, keep = null } = {}) {
  if (speedPoolMode() !== "oracle" || !result) return;
  const { entries, totals } = castRateListing(args, result, { list, heroMemories, memory });
  if (keep) castRateListings.set(keep, entries.filter((item) => !item.support));
  observeSpeed("castSpeed", site, entries, { list, query: setupQuery(setup ?? args.main, { isMain }), playerBuffs, stats, movementSpeedPercent, totals, lineState, beforeBlessings, note });
}

// The build-level weapon reads' query: an Attack hit with no other tag (the weapon model reads the build-wide and Attack-scoped Attack Speed
// and crit lines; a line scoped to another tag is the hit's, src/recipe-hit-aggregates.js scopedAttackSpeedAdjuster).
const WEAPON_QUERY = Object.freeze({ mine: [tagKey("Attack"), POOL_TAG.hit] });
/** A weapon model call's Attack Speed and crit against the record view (the build-level reading: an Attack hit's query, no setup). */
export function observeWeapon(site, result, { list = [], playerBuffs = null, stats = null, movementSpeedPercent = null, lineState = false, beforeBlessings = false, note = null } = {}) {
  if (speedPoolMode() !== "oracle" || !result) return;
  const listing = weaponListing(result, { list });
  const common = { list, query: WEAPON_QUERY, playerBuffs, stats, movementSpeedPercent, lineState, beforeBlessings, note: note ?? "build level: an Attack hit's query with no setup (the weapon model reads build-wide and Attack-scoped lines)" };
  if (result.attackSpeed) observeSpeed("attackSpeed", site, listing.speed, { ...common, totals: listing.speedTotals });
  if (result.crit) observeSpeed("critRating", site, listing.crit, { ...common, totals: listing.critTotals, base: num(result.crit.weaponRating) });
  if (result.crit?.hands) observeSpeedFeature("critRating", "dualWieldHands");
  if (result.crit?.states) observeSpeedFeature("critRating", "critTimeStates");
}

/** A spell crit model call (`main` its setup, `result` scorchingBeamCritical's) against the record view. */
export function observeSpellCrit(site, main, result, { list = [], heroMemories = null, isMain = false, playerBuffs = null, stats = null, movementSpeedPercent = null, note = null } = {}) {
  if (speedPoolMode() !== "oracle" || !result) return;
  const { entries, totals } = spellCritListing(main, result, { list, heroMemories });
  observeSpeed("critRating", site, entries, { list, query: setupQuery(main, { isMain, spell: true }), playerBuffs, stats, movementSpeedPercent, totals, base: num(result.baseRating), note });
  if (result.critStates) observeSpeedFeature("critRating", "critTimeStates");
}

/** A skill hit's own speed (and Multistrike speed) and, on an attack, its crit, against the record view with its setup's query. */
export function observeHit(hit, { setup = null, list = [], isMain = false, playerBuffs = null, stats = null, movementSpeedPercent = null, heroMemories = null } = {}) {
  if (speedPoolMode() !== "oracle" || !hit || !setup) return;
  const key = setup.setupKey ?? hit.setupKey ?? hit.name;
  const site = `skillHit:${key}`;
  const tags = skillTagsWithSupportChanges(hit.profile?.tags || setup.tags || [], setup);
  const listing = hitListing(hit, { list, tags, castRateEntries: castRateListings.get(key) ?? null });
  const query = setupQuery(setup, { tags: hit.profile?.tags || setup.tags || [], isMain });
  const common = { list, query, playerBuffs, stats, movementSpeedPercent };
  const speedType = hit.rate?.speedType;
  if (listing.speed) observeSpeed(speedType === "attack-speed" ? "attackSpeed" : "castSpeed", site, listing.speed, { ...common, note: speedType === "attack-speed" ? "the hit's Attack Speed: the weapon model's lines, the scoped lines, the supports', the Auras' Melee speed, its own" : "the hit's Cast Speed: the cast-rate ledger's listing (castRate:hit) and the supports' lines" });
  // The Multistrike speed lines: their records write Attack Speed (6001) under the performing-Multistrike state (tag 4000810: Bladerunner
  // (5,3)'s "+3% additional Attack Speed when performing Multistrikes"); the hit model reads them as Multistrike speed (6351).
  if (listing.multistrikeSpeed?.length) observeSpeed("attackSpeed", `skillHit:multistrike:${key}`, listing.multistrikeSpeed, { ...common, query: { ...query, mine: [...query.mine, MULTISTRIKE_STATE] }, attrs: [...SPEED_ATTR.attackSpeed, ...SPEED_ATTR.multistrikeSpeed], requireTag: MULTISTRIKE_STATE, note: "Multistrike speed: the records' Attack Speed under the performing-Multistrike state 4000810 (and attr 6351)" });
  if ((hit.rate?.attackSpeed?.sources || []).some((item) => /this skill carries the tag/.test(String(item.text)))) observeSpeedFeature("attackSpeed", "scopedAttackSpeed");
  if (listing.crit) observeSpeed("critRating", site, listing.crit, { ...common, base: listing.weaponBase, note: "the attack crit: the weapon model's lines, the supports' and Auras' crit, the tag-scoped lines" });
  else if (hit.crit && !hit.profile?.weaponScaling) observeSpellCrit(site, setup, hit.crit, { list, heroMemories, isMain, playerBuffs, stats, movementSpeedPercent });
  if (hit.crit?.hands) observeSpeedFeature("critRating", "dualWieldHands");
}

/** Vendetta's own speed lines (its setup's supports, the Auras' speed, the scoped lines) beside the weapon model's, with its own query. */
export function observeVendetta(setup, spec, { weaponAttack = null, lines = [], list = [], playerBuffs = null, stats = null, movementSpeedPercent = null } = {}) {
  if (speedPoolMode() !== "oracle" || !setup) return;
  const weapon = weaponListing(weaponAttack || {}, { list }).speed;
  const own = lines.map((item) => ({ source: item.source, text: item.text, value: item.value, mod: item.additional ? 4 : 3, model: true, support: SUPPORT_SOURCE.test(String(item.source)), heldBuff: AURA_SOURCE.test(String(item.source)) ? String(item.source).replace(/^Aura: /, "").replace(/ \/ .*$/, "") : null }));
  observeSpeed("attackSpeed", `vendetta:${setup.setupKey ?? spec?.name ?? "?"}`, [...weapon, ...own], { list, query: setupQuery(setup, { tags: spec?.tags || setup.tags || [] }), playerBuffs, stats, movementSpeedPercent, note: "Vendetta's use time: the weapon model's Attack Speed and its own setup's lines (src/vendetta-model.js ownSupportSpeedFactor)" });
}

/**
 * Vendetta's own crit (src/vendetta-model.js vendettaCritChances, through its `onCrit`): the Main Skill hit's attack crit base (the weapon
 * model's lines), its own setup's support crit lines, the Auras' Melee crit, the tag-scoped lines its tags take, against its rating.
 */
export function observeVendettaCrit({ setup = null, spec = null, mainHit = null, crit = null, ownCrit = [] } = {}, { list = [], playerBuffs = null, stats = null, movementSpeedPercent = null } = {}) {
  if (speedPoolMode() !== "oracle" || !setup || !crit || crit.standIn) return;
  const attackCrit = mainHit?.crit?.attackCrit || null;
  const base = mainHit?.crit?.supportRating?.base || attackCrit || {};
  const tags = new Set(spec?.tags || []);
  const entries = (attackCrit?.sources || []).map((item) => listedEntry(item, list, item.layer === "flat" ? 1 : item.layer === "additional" ? 4 : 3));
  for (const line of ownCrit) entries.push({ source: line.source, text: line.text, value: line.value, mod: line.kind === "ratingFlat" ? 1 : line.kind === "ratingAdditional" ? 4 : 3, model: true, support: SUPPORT_SOURCE.test(String(line.source)) });
  for (const item of (crit.sources || []).filter((line) => AURA_SOURCE.test(String(line.source)))) entries.push({ source: item.source, text: item.text, value: item.value, mod: 3, model: true, heldBuff: String(item.source).replace(/^Aura: /, "").replace(/ \/ .*$/, "") });
  for (const line of list) {
    if (!line || timeShareOf(line)) continue;
    const one = taggedCritLines([line], { tags: [...tags] });
    if (one.ratingPercent) entries.push({ source: line.source, text: line.text, value: one.ratingPercent, mod: 3, model: isModelLine(line) });
    if (one.ratingFlat) entries.push({ source: line.source, text: line.text, value: one.ratingFlat, mod: 1, model: isModelLine(line) });
  }
  observeSpeed("critRating", `vendetta:${setup.setupKey ?? spec?.name ?? "?"}`, entries, { list, query: setupQuery(setup, { tags: spec?.tags || setup.tags || [] }), playerBuffs, stats, movementSpeedPercent, base: num(base.weaponRating), totals: { rating: crit.rating }, note: "Vendetta's own crit (src/vendetta-model.js vendettaCritChances): the Main Skill's attack crit base, its own supports', the Auras' Melee crit, its tags' lines" });
}

/**
 * Insatiable Greed's pool (src/planner.js attackSpeedToChargePool: node 114 from attr 6001 mod 3 with the reader's query): the weapon model's
 * increased Attack Speed lines and the tag-scoped lines the skill's tags take, against the pool's increased Attack Speed.
 */
export function observeChargePool(site, { weaponAttackSpeed = null, scopedLines = [], pool = null, setup = null, tags = null, isMain = false, list = [], playerBuffs = null, stats = null, movementSpeedPercent = null } = {}) {
  if (speedPoolMode() !== "oracle" || !setup || !pool) return;
  const entries = [...(weaponAttackSpeed?.sources || []).filter((item) => !item.additional).map((item) => listedEntry(item, list, 3)),
    ...scopedLines.filter((item) => !item.additional).map((item) => listedEntry(item, list, 3))];
  observeSpeed("attackSpeed", site, entries, { list, query: setupQuery(setup, { tags: tags || setup.tags || [], isMain }), mods: [3], playerBuffs, stats, movementSpeedPercent, totals: { increased: pool.increasedPercent }, note: "Insatiable Greed's pool: node 114 reads attr 6001 mod 3 with the reader's query (the setup's own supports left out, inferred)" });
}

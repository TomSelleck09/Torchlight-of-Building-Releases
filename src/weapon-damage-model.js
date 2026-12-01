import { normalizePercentageText } from "./percentage-text.js";
import { critChanceOverTime, timeShareOf } from "./crit-time-states.js";
import { anyHitRecipeMode, hitRecipeReader, pickHitReading, recipeHitFacts, weaponLineFromFacts, weaponLocalFromFacts, resolvedIntoKeys } from "./recipe-hit-layers.js";
import { pathModesKey, resolvedIntoSetKey } from "./line-intake.js";
import { effectiveGearModifierTexts } from "./engine.js";
import { rareBaseForItem, rareBaseByName } from "./rare-base-lookup.js";
import { legendaryBasesSs14 } from "./data/gear/legendary-bases-ss14.generated.js";
import { legendaryGearSs13 } from "./data/gear/legendary-gear-ss13.generated.js";
import { defaultBaseForItem } from "./data/gear/corrosion-implicits-ss13.js";

// Weapon-damage model for "Deals X% Weapon Attack Damage" skills (the attack batch of
// research/skill-inventory-2026-10-11.md; first slice in src/attack-hit-profiles.js).
//
// What is sourced and what is provisional:
//   - Weapon base lines come from the reference data equipment tables (src/data/gear/rare-base-items-ss13.generated.js, e.g.
//     Unforgotten Long Blade "154 - 154 Physical Damage", "500 Critical Strike Rating", "1.5 Attack Speed"; spell
//     weapons carry "Adds X - X <Type> Damage to Spells" instead of weapon damage). A legendary or crafted weapon
//     keeps the same base lines as implicit modifiers.
//   - Weapon-local affixes (research/coverage-census-2026-10-11.md, game attribute ids): "+X% Gear Physical Damage"
//     (attr 5002, the weapon's Physical damage), "Adds A - B <Type> Damage to the gear" (attr 5002/5107/5108/5109),
//     "+X% Gear Elemental Damage" (5107+5108+5109), "+X% gear Attack Speed" (attr 6001) and "+X% Attack Critical
//     Strike Rating for this gear" (attr 4802). They are read only from the weapon item that carries them.
//   - The skill's Weapon Attack Damage % per level is the +0x08 double of its config_skill_damage rows (equal to reference data's
//     "Deals X% Weapon Attack Damage" line for every level of the four channels; research/skill-data-format-2026-10-11.md).
//     reference data publishes the same number as the skill's "effectiveness of added damage", so added flat damage to Attacks
//     is scaled by the same percentage (reading of the two published stats; not yet checked in game).
//   - Dual wielding: the captured in-game status row (src/data/stats/selena-scorching-beam-combat-validation.js:
//     "Dual Wielding" +30% Attack Block Chance, +10% additional Attack Speed) and the game affix texts ("+X% additional
//     Base Damage for Off-Hand Weapons", "Adds X% of the damage of the Off-Hand Weapon to the final damage of the
//     Main-Hand Weapon", "+X% additional Attack Speed while Dual Wielding") show the off-hand weapon has damage of its
//     own. `dualWieldMode` "alternate" (default): swings alternate hands, each with its own hand's damage, crit
//     and speed (user-confirmed 2026-10-14; `hands`), at the alternating attack interval; "main-hand" uses the main hand only.
//   - Attack speed: a weapon's "1.5 Attack Speed" is read as 1.5 attacks per second at a skill's 1 s base attack time
//     (the stat sheet's existing reading), scaled by increased Attack Speed and additional Attack Speed lines. Hypothesis
//     to confirm with the proposed in-game test (a plain weapon + Whirlwind).
//   - Attack crit: weapon Critical Strike Rating (500 = 5%, 100 rating per chance point, the spell crit model's rule) ×
//     (1 + % Attack Critical Strike Rating + "for this gear") + flat Attack (and Spell) Critical Strike Rating.
//   - Unarmed: no weapon damage is published for empty hands, so unarmed attacks compute no Weapon Attack Damage
//     (warning) until a source fixes the unarmed base.

const NUM = "([+-]?\\d+(?:\\.\\d+)?)";
const number = (text) => Number(String(text).replace("−", "-"));
const clean = (text) => normalizePercentageText(String(text || "")).replace(/\s+/g, " ").trim();

export const ONE_HANDED_WEAPON_TYPES = Object.freeze(["Claw", "Dagger", "One-Handed Sword", "One-Handed Hammer", "One-Handed Axe", "Wand", "Rod", "Scepter", "Cane", "Pistol"]);
export const TWO_HANDED_WEAPON_TYPES = Object.freeze(["Two-Handed Sword", "Two-Handed Hammer", "Two-Handed Axe", "Tin Staff", "Cudgel", "Bow", "Crossbow", "Musket", "Fire Cannon"]);
export const SHIELD_TYPES = Object.freeze(["STR Shield", "DEX Shield", "INT Shield"]);
// reference data "Limited to …" weapon restriction wordings → base types (Crossbow is neither a gun nor a cannon on reference data's
// wording; it is left out of "guns and cannons" and flagged in the profile notes).
export const WEAPON_FAMILIES = Object.freeze({
  swords: ["One-Handed Sword", "Two-Handed Sword"], axes: ["One-Handed Axe", "Two-Handed Axe"], hammers: ["One-Handed Hammer", "Two-Handed Hammer"],
  "two-handed axes": ["Two-Handed Axe"], "two-handed hammers": ["Two-Handed Hammer"], cudgels: ["Cudgel"], "tin staffs": ["Tin Staff"],
  guns: ["Pistol", "Musket"], cannons: ["Fire Cannon"], bows: ["Bow"], crossbows: ["Crossbow"], claws: ["Claw"], daggers: ["Dagger"],
  // Second attack slice (2026-10-12): one-handed families, caster one-handers, "firearms" and "ranged weapons".
  "one-handed swords": ["One-Handed Sword"], "one-handed axes": ["One-Handed Axe"], "one-handed hammers": ["One-Handed Hammer"],
  canes: ["Cane"], wands: ["Wand"], rods: ["Rod"], scepters: ["Scepter"], firearms: ["Pistol", "Musket"],
  "ranged weapons": ["Bow", "Crossbow", "Pistol", "Musket", "Fire Cannon"]
});
export const DUAL_WIELD_STATUS = Object.freeze({ attackBlockChancePercent: 30, additionalAttackSpeedPercent: 10, source: "captured in-game status row \"Dual Wielding\" (src/data/stats/selena-scorching-beam-combat-validation.js)" });
const DAMAGE_TYPES = ["Physical", "Fire", "Cold", "Lightning", "Erosion"];
const ELEMENTAL = ["Fire", "Cold", "Lightning"];

/** Weapon restriction text ("Limited to swords, axes, hammers, cudgels, and tin staffs") → allowed base types, or null. */
export function weaponRestrictionTypes(text) {
  return weaponRestriction(text)?.types ?? null;
}

/**
 * Weapon restriction text → { text, types, dualWield }. "Limited to dual-wielding one-handed swords, …" (reference data's
 * "duel wielding" spelling included) also needs two one-handed weapons; "unarmed" names no base type (no published
 * unarmed damage) and is dropped from the list.
 */
export function weaponRestriction(text) {
  if (!text) return null;
  const lower = String(text).replace(/^Limited to\s+/i, "").replace(/\.\s*$/, "").toLowerCase();
  const dualWield = /\bdu[ae]l[\s-]*wielding\b/.test(lower);
  const words = lower.replace(/\bdu[ae]l[\s-]*wielding\s+/g, "").split(/\s*,\s*(?:and\s+)?|\s+and\s+/).map((word) => word.trim()).filter(Boolean);
  const types = new Set();
  for (const word of words) for (const type of WEAPON_FAMILIES[word] || []) types.add(type);
  return { text, types: types.size ? [...types] : null, dualWield };
}

/** The base type of an equipped item (rare base id / name, `base`, or the legendary catalog's icon). */
export function weaponTypeOf(item) {
  if (!item) return null;
  const rareBase = rareBaseForItem(item, [item.base, item.name]);
  if (rareBase) return rareBase.type;
  if (item.base && [...ONE_HANDED_WEAPON_TYPES, ...TWO_HANDED_WEAPON_TYPES, ...SHIELD_TYPES].includes(item.base)) return item.base;
  const catalogItem = legendaryGearSs13.find((entry) => entry.name === item.name || entry.id === item.baseId);
  const remoteIcon = item.remoteIcon || catalogItem?.remoteIcon;
  const resolved = defaultBaseForItem({ ...item, remoteIcon: remoteIcon || "" });
  return resolved || null;
}

export const weaponHands = (type) => ONE_HANDED_WEAPON_TYPES.includes(type) ? "one" : TWO_HANDED_WEAPON_TYPES.includes(type) ? "two" : SHIELD_TYPES.includes(type) ? "shield" : null;
/** True for an item on a two-handed weapon base (Two-Handed Sword / Hammer / Axe, Tin Staff, Cudgel, Bow, Crossbow, Musket, Fire Cannon). */
export const isTwoHandedItem = (item) => Boolean(item) && weaponHands(weaponTypeOf(item)) === "two";
/**
 * A two-handed weapon in Weapon 1 blocks Weapon 2 (in game the slot is unusable; user request 2026-11-22). Given the equipped items
 * (slot ids mainHand / secondaryHand) and the disabled slots, returns { mainHand, stored } when the enabled Weapon 1 item is two-handed
 * (`stored`: the Weapon 2 item still saved and enabled, which then counts for nothing), else null.
 */
export function twoHandedOffHandBlock(items = [], disabledSlots = []) {
  const disabled = disabledSlots instanceof Set ? disabledSlots : new Set(disabledSlots || []);
  const mainHand = disabled.has("mainHand") ? null : (items || []).find((item) => item?.slot === "mainHand") || null;
  if (!isTwoHandedItem(mainHand)) return null;
  const stored = disabled.has("secondaryHand") ? null : (items || []).find((item) => item?.slot === "secondaryHand") || null;
  return { mainHand, stored };
}

const BASE_DAMAGE = new RegExp(`^${NUM}\\s*[-–]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion) Damage$`, "i");
const BASE_CRIT = /^(\d+(?:\.\d+)?) Critical Strike Rating$/i;
const BASE_SPEED = /^(\d+(?:\.\d+)?) Attack Speed$/i;
const LOCAL_PHYSICAL = new RegExp(`^${NUM}% Gear Physical Damage$`, "i");
const LOCAL_ELEMENTAL = new RegExp(`^${NUM}% Gear Elemental Damage$`, "i");
// "Elemental" (Claw / Dagger craft prefix, gear affix batch D 2026-10-22): game affix 899716224 adds the same range to the gear's Fire,
// Cold and Lightning damage (three node-363 writes in parallel, attrs 5107 / 5108 / 5109 on Attacks), so each type gets it.
const LOCAL_ADDED = new RegExp(`^Adds ${NUM}\\s*[-–]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion|Elemental) Damage to the gear$`, "i");
const LOCAL_SPEED = new RegExp(`^${NUM}% gear Attack Speed$`, "i");
const LOCAL_CRIT = new RegExp(`^${NUM}% Attack Critical Strike Rating for this gear$`, "i");
// Flat local rating (Incorrect Arbitration, corroded: "+10000 Critical Strike Rating for this gear"; legendary audit batch 1): added to
// the weapon's base rating before its local increased rating.
const LOCAL_CRIT_FLAT = new RegExp(`^\\+${NUM} (?:Attack )?Critical Strike Rating for this gear$`, "i");

/** "base" / "local" for a weapon base or weapon-local line that readWeapon reads, else null (coverage badges). */
export function weaponLocalLineKind(text) {
  const line = clean(text);
  if ([BASE_DAMAGE, BASE_CRIT, BASE_SPEED].some((pattern) => pattern.test(line))) return "base";
  if ([LOCAL_PHYSICAL, LOCAL_ELEMENTAL, LOCAL_ADDED, LOCAL_SPEED, LOCAL_CRIT, LOCAL_CRIT_FLAT].some((pattern) => pattern.test(line))) return "local";
  return null;
}

// A legendary weapon's base lines (base damage, Critical Strike Rating, Attack Speed) when the item carries none: the legendary
// crafter saves only the legendary lines, while a game-log import keeps the base attributes as implicitModifiers. The base is the
// game's own record (src/data/gear/legendary-bases-ss14.generated.js: config_item_gold base id → item_base name), and its lines
// are that base's (src/data/gear/rare-base-items-ss13.generated.js; Scorching Words: Rusted Wooden Hammer "8 - 8 Physical Damage",
// "500 Critical Strike Rating", "1.5 Attack Speed"). Legendary audit 2026-10-22: before, a crafted legendary weapon had no
// weapon damage, so its Attack skills dealt only added damage.
export function legendaryWeaponBaseLines(item) {
  if (!item || (item.rarity && !["legendary", "captured"].includes(item.rarity))) return [];
  const entry = legendaryBasesSs14[String(item.name || "").replace(/ - Priceless$/i, "")];
  if (!entry) return [];
  const carried = effectiveGearModifierTexts(item).map(clean);
  if (carried.some((line) => [BASE_DAMAGE, BASE_CRIT, BASE_SPEED].some((pattern) => pattern.test(line)))) return [];
  const base = rareBaseByName(entry.base, entry.type);
  return (base?.modifiers || []).filter((line) => [BASE_DAMAGE, BASE_CRIT, BASE_SPEED].some((pattern) => pattern.test(clean(line))));
}

// A held weapon's own Attack Speed and crit rating lists (readWeapon below; unification step 3, slice 3.3): entries { kind, source, text,
// value } in the item's line order. Speed: kind "base" (its "N Attack Speed", the last one read) or "local" ("+X% gear Attack Speed", Σ);
// crit: "base" (its "N Critical Strike Rating", the last one read), "local" ("+X% Attack Critical Strike Rating for this gear", Σ) or
// "localFlat" ("+N Critical Strike Rating for this gear", Σ, added to the base before the local increase). The reducers walk the list in
// its order from 0, as the accumulators they replace did.
function ownSpeedFrom(list) {
  let baseAttackSpeed = null, attackSpeedPercent = 0;
  for (const entry of list) { if (entry.kind === "base") baseAttackSpeed = entry.value; else attackSpeedPercent += entry.value; }
  return { baseAttackSpeed, attackSpeedPercent, attackSpeed: baseAttackSpeed != null ? baseAttackSpeed * (1 + attackSpeedPercent / 100) : null };
}
function ownCritFrom(list) {
  let baseCritRating = null, critRatingPercent = 0, critFlat = 0;
  for (const entry of list) { if (entry.kind === "base") baseCritRating = entry.value; else if (entry.kind === "localFlat") critFlat += entry.value; else critRatingPercent += entry.value; }
  return { baseCritRating, critRatingPercent, critRating: baseCritRating != null ? (baseCritRating + critFlat) * (1 + critRatingPercent / 100) : null };
}

/**
 * One equipped weapon: base lines, its own local affixes, and the resulting per-hit damage / speed / crit.
 * @param {object} item the equipped item
 * @param {object} [o]
 * @param {null|{site:string,list:function}} o.speedPool a switched call site's handle (src/speed-pool.js speedListHandle; unification step
 *   3, slice 3.3): the weapon's own Attack Speed and crit rating lists go through the pass's pool under the sub-site `part` and the reducers
 *   above read them back (null: the reducers run on the lists themselves, today's path)
 * @param {string|null} o.part the sub-site ("item:main" / "item:off")
 * @param {null|object[]} o.ledger an opt-in listing sink (the reach census's weapon ledger, scripts/reach-census-weapon.mjs): each own line
 *   read is pushed as { stat, bucket, stage, source, text, type?, value?, min?, max? }; read-only, never in the planner result
 */
export function readWeapon(item, { speedPool = null, part = null, ledger = null } = {}) {
  if (!item) return null;
  const type = weaponTypeOf(item);
  const hands = weaponHands(type);
  if (!hands || hands === "shield") return { slot: item.slot, name: item.name, type, hands, weapon: false, damage: {}, attackSpeed: null, critRating: null, sources: [], notes: hands === "shield" ? [`${item.name}: a shield, no weapon damage.`] : [`${item.name}: base type ${type || "unknown"} is not a weapon type.`] };
  const base = {}, added = {}, sources = [];
  let physicalPercent = 0, elementalPercent = 0;
  // The weapon's own speed and crit lists (the value-carrying entries stay internal: `sources` is echoed in the planner result).
  const speedLines = [], critLines = [];
  const own = (list, kind, text, value) => list.push({ kind, source: item.name, text, value });
  // The opt-in listing: where each own line landed (stage "item": the item's own value, by its bucket).
  const list = (text, stat, bucket, extra) => { if (ledger) ledger.push({ stat, bucket, stage: "item", source: item.name, text, ...extra }); };
  const recipeOn = anyHitRecipeMode();
  for (const raw of [...effectiveGearModifierTexts(item), ...legendaryWeaponBaseLines(item)]) {
    const text = clean(raw);
    // Recipe step 3: the item's own base / local line from its game recipe (nodes 364 / 363; src/recipe-hit-layers.js weaponLocalFromFacts)
    // where the recipe places it; the text patterns below otherwise.
    const local = recipeOn ? pickHitReading(null, weaponLocalFromFacts(recipeHitFacts({ origin: "gear", source: item.name, text }))) : undefined;
    if (local) {
      if (local.kind === "baseDamage") { base[local.type] = { min: local.min, max: local.max }; sources.push({ kind: "base", text, type: local.type, recipe: local.recipe }); list(text, "damage", "base", { type: local.type, min: local.min, max: local.max }); continue; }
      if (local.kind === "baseCrit") { own(critLines, "base", text, local.value); sources.push({ kind: "base", text, recipe: local.recipe }); list(text, "critRating", "base", { value: local.value }); continue; }
      if (local.kind === "baseSpeed") { own(speedLines, "base", text, local.value); sources.push({ kind: "base", text, recipe: local.recipe }); list(text, "attackSpeed", "base", { value: local.value }); continue; }
      if (local.kind === "localPhysical") { physicalPercent += local.value; sources.push({ kind: "local", text, recipe: local.recipe }); list(text, "damage", "increased", { type: "Physical", value: local.value }); continue; }
      if (local.kind === "localElemental") { elementalPercent += local.value; sources.push({ kind: "local", text, recipe: local.recipe }); for (const each of ELEMENTAL) list(text, "damage", "increased", { type: each, value: local.value }); continue; }
      if (local.kind === "localAdded") { for (const type of local.types || []) { added[type] = { min: (added[type]?.min || 0) + local.min, max: (added[type]?.max || 0) + local.max }; sources.push({ kind: "local", text, type, recipe: local.recipe }); list(text, "damage", "added", { type, min: local.min, max: local.max }); } continue; }
      if (local.kind === "localSpeed") { own(speedLines, "local", text, local.value); sources.push({ kind: "local", text, recipe: local.recipe }); list(text, "attackSpeed", "increased", { value: local.value }); continue; }
      if (local.kind === "localCrit") { own(critLines, "local", text, local.value); sources.push({ kind: "local", text, recipe: local.recipe }); list(text, "critRating", "increased", { value: local.value }); continue; }
      if (local.kind === "localCritFlat") { own(critLines, "localFlat", text, local.value); sources.push({ kind: "local", text, recipe: local.recipe }); list(text, "critRating", "flat", { value: local.value }); continue; }
    }
    let match;
    if ((match = text.match(BASE_DAMAGE))) { const type = match[3][0].toUpperCase() + match[3].slice(1).toLowerCase(); base[type] = { min: number(match[1]), max: number(match[2]) }; sources.push({ kind: "base", text, type }); list(text, "damage", "base", { type, min: number(match[1]), max: number(match[2]) }); }
    else if ((match = text.match(BASE_CRIT))) { own(critLines, "base", text, number(match[1])); sources.push({ kind: "base", text }); list(text, "critRating", "base", { value: number(match[1]) }); }
    else if ((match = text.match(BASE_SPEED))) { own(speedLines, "base", text, number(match[1])); sources.push({ kind: "base", text }); list(text, "attackSpeed", "base", { value: number(match[1]) }); }
    else if ((match = text.match(LOCAL_PHYSICAL))) { physicalPercent += number(match[1]); sources.push({ kind: "local", text }); list(text, "damage", "increased", { type: "Physical", value: number(match[1]) }); }
    else if ((match = text.match(LOCAL_ELEMENTAL))) { elementalPercent += number(match[1]); sources.push({ kind: "local", text }); for (const each of ELEMENTAL) list(text, "damage", "increased", { type: each, value: number(match[1]) }); }
    else if ((match = text.match(LOCAL_ADDED))) { const named = match[3][0].toUpperCase() + match[3].slice(1).toLowerCase(); for (const type of named === "Elemental" ? ["Fire", "Cold", "Lightning"] : [named]) { added[type] = { min: (added[type]?.min || 0) + number(match[1]), max: (added[type]?.max || 0) + number(match[2]) }; sources.push({ kind: "local", text, type }); list(text, "damage", "added", { type, min: number(match[1]), max: number(match[2]) }); } }
    else if ((match = text.match(LOCAL_SPEED))) { own(speedLines, "local", text, number(match[1])); sources.push({ kind: "local", text }); list(text, "attackSpeed", "increased", { value: number(match[1]) }); }
    else if ((match = text.match(LOCAL_CRIT))) { own(critLines, "local", text, number(match[1])); sources.push({ kind: "local", text }); list(text, "critRating", "increased", { value: number(match[1]) }); }
    else if ((match = text.match(LOCAL_CRIT_FLAT))) { own(critLines, "localFlat", text, number(match[1])); sources.push({ kind: "local", text }); list(text, "critRating", "flat", { value: number(match[1]) }); }
  }
  // Slice 3.3 (unification step 3): with a switched call site's handle each list goes through the pass's pool under the sub-site `part`
  // (registered, read back, the read-back checked entry by entry) and its reducer runs on the read-back; without one on the list itself.
  const viaPool = (stat, list, reduce) => (speedPool ? speedPool.list(stat, list, reduce, part) : reduce(list));
  const speed = viaPool("attackSpeed", speedLines, ownSpeedFrom);
  const crit = viaPool("critRating", critLines, ownCritFrom);
  // Local layers: "Gear Physical Damage" multiplies the weapon's Physical damage (base + Physical added to the gear);
  // "Gear Elemental Damage" multiplies the elemental damage added to the gear (reading of attr 5002 / 5107–5109).
  const damage = {};
  for (const type of DAMAGE_TYPES) {
    const min = (base[type]?.min || 0) + (added[type]?.min || 0), max = (base[type]?.max || 0) + (added[type]?.max || 0);
    if (!(max > 0)) continue;
    const factor = 1 + (type === "Physical" ? physicalPercent : ELEMENTAL.includes(type) ? elementalPercent : 0) / 100;
    damage[type] = { min: min * factor, max: max * factor };
  }
  return {
    slot: item.slot, name: item.name, type, hands, weapon: true,
    base, added, local: { physicalPercent, elementalPercent, attackSpeedPercent: speed.attackSpeedPercent, critRatingPercent: crit.critRatingPercent },
    damage, hasWeaponDamage: Object.keys(damage).length > 0,
    attackSpeed: speed.attackSpeed, baseAttackSpeed: speed.baseAttackSpeed,
    critRating: crit.critRating, baseCritRating: crit.baseCritRating,
    sources, notes: []
  };
}

// Build-wide attack lines (any origin). Scoped "+X% Attack / Melee / Physical Damage" lines are not read here: the
// hit engine applies them through the skill's tags and damage types (src/skill-hit-lines.js).
const ATTACK_SPEED = new RegExp(`^${NUM}% (additional )?(?:Attack and Cast Speed|Attack Speed)$`, "i");
const ATTACK_SPEED_DUAL = new RegExp(`^${NUM}% (additional )?Attack Speed while Dual Wielding$`, "i");
const MAIN_HAND_SPEED = new RegExp(`^${NUM}% Main-Hand Weapon Attack Speed$`, "i");
// The plain "+N Critical Strike Rating" (the general rating; the revived Frostbitten Critical Strike Rating family's body) too.
// A negative flat rating ("-120 Critical Strike Rating", recipe 6839037) lowers it the same way (batch 1 2026-10-27).
const CRIT_FLAT = new RegExp(`^([+-]\\d+(?:\\.\\d+)?) (?:(?:Attack|Attack and Spell) )?Critical Strike Rating$`, "i");
const CRIT_PERCENT = new RegExp(`^${NUM}% (?:Attack |Attack and Spell )?Critical Strike Rating$`, "i");
// "+X% additional Critical Strike Rating" (Cohesion's next-Main-Skill buff × its share, core audit batch B3; game node 624 on
// attr 4802): its own multiplier on the rating after the increased layer.
const CRIT_ADDITIONAL = new RegExp(`^${NUM}% additional (?:Attack |Attack and Spell )?Critical Strike Rating$`, "i");
const CRIT_MAIN_HAND = new RegExp(`^${NUM}% Critical Strike Rating for the Main-Hand Weapon$`, "i");
const CRIT_TWO_HANDED = new RegExp(`^${NUM}% Attack Critical Strike Rating when holding a Two-Handed Weapon$`, "i");
const ADDED_ATTACKS = new RegExp(`^Adds ${NUM}\\s*[-–]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion) Damage to (?:Attacks|Attacks and Spells|your Attacks and Spells|your and your Minions['’] Attacks and Spells)$`, "i");
// Legendary audit batch 1 (2026-10-22): Boor's Iron Crown writes "… to Main-Hand Weapon" without "the" (one game wording).
const ADDED_MAIN_HAND = new RegExp(`^Adds ${NUM}\\s*[-–]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion) Damage to (?:the )?Main-Hand Weapon$`, "i");
const TWO_HANDED_BASE = new RegExp(`^${NUM}% additional Base Damage for Two-Handed Weapons$`, "i");
// Kismet: Double Blade (census #14, 2026-10-27; game affix 970458112, node 321 item-scoped writes gated on Dual Wielding 4000530):
// +X% Critical Strike Rating on the slot-2 (main-hand) weapon and added Physical Damage on the slot-3 (off-hand) weapon, both local
// to that weapon (the "Adds … to the Main-Hand Weapon" placement: row 2 is node 321 attr 5002 mod 2 on the slot-3 item, so the added part
// sits under that weapon's own local increased %, weaponDamage below); nothing without Dual Wielding.
const DOUBLE_BLADE = new RegExp(`^${NUM}% Main-Hand Weapon Critical Strike Rating and adds ${NUM}\\s*[-–]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion) Damage to the Off-Hand Weapon while Dual Wielding$`, "i");
const OFF_HAND_BASE = new RegExp(`^${NUM}% additional Base Damage for Off-Hand Weapons$`, "i");
const MAIN_HAND_DAMAGE = new RegExp(`^${NUM}% additional damage for Main-Hand Weapons$`, "i");
const HELD_DAMAGE = new RegExp(`^${NUM}% (additional )?Attack Damage when holding a (One|Two)-Handed Weapon$`, "i");
// Falling Leaves (Ronin core) "-20% additional damage for Weapons". Read as every Weapon Attack Damage hit (both hands);
// provisional until checked in game (talent batch Q13).
const WEAPONS_DAMAGE = new RegExp(`^${NUM}% additional damage for Weapons$`, "i");
const DUAL_DAMAGE = new RegExp(`^${NUM}% (additional )?Attack Damage while Dual Wielding$`, "i");
// Joined Force writes field 2006261 ("final damage"), Conspire 2006263 ("Base Damage"; Demons' Touch, hover 10164, record 503311264), and both set label 3000120 (chunk 12).
// Joined Force's share joins the main hand's damage after its own lines (the user-supplied reading of 2026-10-14 and the 9 T G3 rule);
// Conspire's joins the main weapon's base damage, under its local % and every main-hand line (field 2006263 "附加_%副手武器伤害到主手武器的
// 基础伤害"; the 5 T Berserking town panel's hand rows and Attack DPS, audit G1 2026-11-29).
const OFF_HAND_SHARE = new RegExp(`^Adds ${NUM}% of the damage of the Off-Hand Weapon to the (final damage|Base Damage) of the Main-Hand Weapon(?: instead)?$`, "i");
// Joined Force (Bladerunner 24-point core, reference data text): "Off-Hand Weapons do not participate in Attacks while Dual Wielding".
const WEAPON_CRIT_FIXED = /^The Critical Strike Rating is fixed at (\d+(?:\.\d+)?) for the Weapon$/i;
const WEAPON_SPEED_FIXED = /^Weapon Attack Speed is fixed at (\d+(?:\.\d+)?)$/i;
const OFF_HAND_NO_ATTACK =/^Off-Hand Weapons do not participate in Attacks while Dual Wielding$/i;
// Twinblade Onslaught (Erika – Vendetta's Sting; hero trait audit B2, 2026-10-19): "No additional Attack Speed bonus is granted
// while Dual Wielding. Instead, +X% additional Attack Damage". Read as the Dual Wielding status's +10% additional Attack Speed
// being dropped (record 493575840: node 625 mode 2 puts the status, buff 352, on its empty variant 352_2, so its +30% Attack Block Chance
// goes too, src/block-model.js; the sibling line 2743005 writes no block); "+X% Attack Speed while Dual Wielding" lines from
// other sources still apply (provisional, open question erika-twinblade-dual-wield-speed). The +X% additional Attack Damage is
// resolved by src/line-conditions.js (key dualWielding). Not a classifyWeaponAttackLine kind, so the line resolver keeps it.
export const NO_DUAL_WIELD_SPEED = /^No additional Attack Speed bonus is granted while Dual Wielding ?\. Instead, [+-]?\d+(?:\.\d+)?% additional Attack Damage$/i;

/**
 * Classify one build-wide line for the weapon-attack model.
 * @returns {null|{kind:string,value:number,additional?:boolean,type?:string,min?:number,max?:number,hands?:string}}
 */
export function classifyWeaponAttackLine(text) {
  const line = clean(text);
  if (!line) return null;
  let match;
  if ((match = line.match(ATTACK_SPEED))) return { kind: "attackSpeed", value: number(match[1]), additional: Boolean(match[2]) };
  if ((match = line.match(ATTACK_SPEED_DUAL))) return { kind: "attackSpeedDual", value: number(match[1]), additional: Boolean(match[2]) };
  if ((match = line.match(MAIN_HAND_SPEED))) return { kind: "mainHandSpeed", value: number(match[1]) };
  if ((match = line.match(CRIT_FLAT))) return { kind: "critFlat", value: number(match[1]) };
  if ((match = line.match(CRIT_MAIN_HAND))) return { kind: "critMainHand", value: number(match[1]) };
  if ((match = line.match(CRIT_TWO_HANDED))) return { kind: "critTwoHanded", value: number(match[1]) };
  if ((match = line.match(CRIT_ADDITIONAL))) return { kind: "critAdditional", value: number(match[1]) };
  if ((match = line.match(CRIT_PERCENT))) return /Spell Critical/i.test(line) && !/Attack and Spell/i.test(line) ? null : { kind: "critPercent", value: number(match[1]) };
  if ((match = line.match(ADDED_ATTACKS))) return { kind: "addedAttacks", type: match[3][0].toUpperCase() + match[3].slice(1).toLowerCase(), min: number(match[1]), max: number(match[2]), value: (number(match[1]) + number(match[2])) / 2 };
  if ((match = line.match(ADDED_MAIN_HAND))) return { kind: "addedMainHand", type: match[3][0].toUpperCase() + match[3].slice(1).toLowerCase(), min: number(match[1]), max: number(match[2]), value: (number(match[1]) + number(match[2])) / 2 };
  if ((match = line.match(DOUBLE_BLADE))) return { kind: "doubleBlade", value: number(match[1]), type: match[4][0].toUpperCase() + match[4].slice(1).toLowerCase(), min: number(match[2]), max: number(match[3]) };
  if ((match = line.match(TWO_HANDED_BASE))) return { kind: "twoHandedBase", value: number(match[1]) };
  if ((match = line.match(OFF_HAND_BASE))) return { kind: "offHandBase", value: number(match[1]) };
  if ((match = line.match(MAIN_HAND_DAMAGE))) return { kind: "mainHandDamage", value: number(match[1]), additional: true };
  if ((match = line.match(WEAPONS_DAMAGE))) return { kind: "weaponsDamage", value: number(match[1]), additional: true };
  if ((match = line.match(HELD_DAMAGE))) return { kind: "heldDamage", value: number(match[1]), additional: Boolean(match[2]), hands: match[3].toLowerCase() };
  if ((match = line.match(DUAL_DAMAGE))) return { kind: "dualDamage", value: number(match[1]), additional: Boolean(match[2]) };
  if ((match = line.match(OFF_HAND_SHARE))) return { kind: "offHandShare", value: number(match[1]), base: /^base/i.test(match[2]) };
  if (OFF_HAND_NO_ATTACK.test(line)) return { kind: "offHandNoAttack", value: 0 };
  // Legendary audit batch 1 (2026-10-22): a weapon's Critical Strike Rating or Attack Speed fixed by another item (Death's Touch "The
  // Critical Strike Rating is fixed at 500 for the Weapon", Demons' Touch "Weapon Attack Speed is fixed at 1.35"): every held weapon's
  // own value (its base and local lines) is replaced; the build-wide lines still apply on top (provisional).
  if ((match = line.match(WEAPON_CRIT_FIXED))) return { kind: "weaponCritFixed", value: number(match[1]) };
  if ((match = line.match(WEAPON_SPEED_FIXED))) return { kind: "weaponSpeedFixed", value: number(match[1]) };
  return null;
}

const scale = (range, factor) => ({ min: range.min * factor, max: range.max * factor });
const addRange = (into, type, range) => { into[type] = { min: (into[type]?.min || 0) + range.min, max: (into[type]?.max || 0) + range.max }; };

/**
 * The build's weapon-attack state: the weapon(s) a Weapon Attack Damage hit uses, attack speed and attack crit.
 * @param {object} p
 * @param {object} p.equipment planner equipment (candidateItems with slot mainHand / secondaryHand)
 * @param {string[]} p.disabledSlots
 * @param {object[]} p.modifierTexts flattened build lines (planner.modifierTexts)
 * @param {"alternate"|"main-hand"} p.dualWieldMode which weapon(s) strike while dual wielding (provisional)
 * @param {null|{site:string,list:function}} p.speedPool a switched call site's handle (src/speed-pool.js speedListHandle; unification step 3,
 *   slice 3.2): the Attack Speed and crit rating lists go through the pass's pool and the reducers below read them back (null: today's path);
 *   slice 3.3: the per-hand lists too, each under its sub-site (`part`: "fixed", "item:main", "item:off", "mainHand", "joinedForce"), and
 *   the build-wide lists by producer (`runs`, each entry under its line's producer, `layerOf`: the lines the call site added by hand)
 * @param {boolean} p.ledger opt-in, read-only: the result also carries `itemLedger` (each held weapon's own and item-targeted lines with the
 *   bucket and stage they landed in, and its item-level values: damage per type, crit rating, attack speed; the reach census's weapon ledger,
 *   scripts/reach-census-weapon.mjs). The planner never asks for it, so its result is unchanged.
 */
export function calculateWeaponAttack({ equipment, disabledSlots = [], modifierTexts = [], dualWieldMode = "alternate", intake = null, speedPool = null, ledger: wantLedger = false } = {}) {
  // The opt-in listing (read-only; see `ledger` above): per hand, { stat, bucket, stage, source, text, type?, value?, min?, max? }. Stages
  // say where the code puts the line: "item" (the item's own value at its bucket's place), "afterLocal" (added to the item's value after its
  // local increased %), "hand" (a factor on that hand's swings in the hit), "final" (Joined Force's share, after the main item's value,
  // kept apart from the main-hand lines); bucket "set" is a fixed value replacing the item's own.
  const ledger = wantLedger ? { main: [], off: [] } : null;
  const listOn = (hand, line, stat, bucket, stage, extra) => { if (ledger) ledger[hand].push({ stat, bucket, stage, source: line.source, text: line.text, ...extra }); };
  const items = (equipment?.candidateItems || []).filter((item) => !disabledSlots.includes(item.slot));
  // Recipe step 3 (research/recipe-interpreter-step1-2026-10-25.md §15): each line's game recipe gives its reading where it places it
  // (src/recipe-hit-layers.js weaponLineFromFacts: Attack Speed 6001, the attack crit rating 4802, added damage to Attacks); handedness,
  // fixed-value and Main-Hand lines keep the text reader. TLI_HIT_PATH=text restores it for the damage lines (the
  // TLI_SPEED_PATH / TLI_CRIT_PATH toggles for the speed and crit lines were retired in slice 3.10).
  // Slice 3.1 (unification step 3): each line's { textParsed, parsed } is memoised by the pass's intake when one is handed in (the key:
  // the path modes and the list's resolved-into set), else read here; the fixed-value scan and the line loop share it.
  const readRecipe = anyHitRecipeMode() ? hitRecipeReader(modifierTexts) : null;
  const readingOf = (line) => {
    const textParsed = classifyWeaponAttackLine(line.text);
    return { textParsed, parsed: readRecipe ? pickHitReading(textParsed, weaponLineFromFacts(readRecipe(line), textParsed)) : textParsed };
  };
  const memoRead = intake ? intake.lineReader("weapon", `${+Boolean(readRecipe)}#${readRecipe ? resolvedIntoSetKey(resolvedIntoKeys(modifierTexts)) : ""}#${pathModesKey()}`) : null;
  const lineReading = memoRead ? (line) => memoRead(line, readingOf) : readingOf;
  // Slice 3.3 (unification step 3): the per-hand lists (the fixed weapon values, each held weapon's own speed and crit, the Main-Hand
  // lines, Joined Force's source list) go through the pass's pool like the build-wide lists of slice 3.2, each under its own sub-site of
  // the call site (src/speed-pool.js SPEED_HAND_PARTS); without a handle their reducers run on the lists themselves.
  const viaPool = (part, stat, list, reduce) => (speedPool ? speedPool.list(stat, list, reduce, part) : reduce(list));
  // Fixed weapon values from other items (WEAPON_CRIT_FIXED / WEAPON_SPEED_FIXED): the lowest fixed value wins when several apply.
  const fixedLinesOf = (kind) => modifierTexts.flatMap((line) => { const parsed = memoRead ? lineReading(line).textParsed : classifyWeaponAttackLine(line.text); return parsed?.kind === kind ? [{ source: line.source, text: line.text, value: parsed.value }] : []; });
  const lowestFixed = (list) => (list.length ? Math.min(...list.map((item) => item.value)) : null);
  const fixedCrit = viaPool("fixed", "critRating", fixedLinesOf("weaponCritFixed"), lowestFixed), fixedSpeed = viaPool("fixed", "attackSpeed", fixedLinesOf("weaponSpeedFixed"), lowestFixed);
  const fixWeapon = (weapon) => (weapon?.weapon && (fixedCrit != null || fixedSpeed != null) ? { ...weapon, ...(fixedCrit != null ? { critRating: fixedCrit, fixedCritRating: fixedCrit } : {}), ...(fixedSpeed != null ? { attackSpeed: fixedSpeed, fixedAttackSpeed: fixedSpeed } : {}) } : weapon);
  const mainHand = fixWeapon(readWeapon(items.find((item) => item.slot === "mainHand") || null, { speedPool, part: "item:main", ledger: ledger?.main ?? null }));
  const offHand = fixWeapon(readWeapon(items.find((item) => item.slot === "secondaryHand") || null, { speedPool, part: "item:off", ledger: ledger?.off ?? null }));
  if (ledger) for (const [hand, weapon] of [["main", mainHand], ["off", offHand]]) if (weapon?.weapon) {
    if (fixedCrit != null) for (const line of fixedLinesOf("weaponCritFixed")) listOn(hand, line, "critRating", "set", "item", { value: line.value });
    if (fixedSpeed != null) for (const line of fixedLinesOf("weaponSpeedFixed")) listOn(hand, line, "attackSpeed", "set", "item", { value: line.value });
  }
  const notes = [], warnings = [];
  const dualWielding = Boolean(mainHand?.weapon && offHand?.weapon && mainHand.hands === "one" && offHand.hands === "one");
  const twoHanded = mainHand?.hands === "two";

  // Build-wide lines.
  const lines = { attackSpeed: [], crit: [], added: [], additional: [], increased: [] };
  const twoHandedBaseLines = [], offHandBaseLines = [];
  // offHandSharePercent: every off-hand share (Joined Force's and Conspire's); offHandBaseSharePercent: Conspire's part (field 2006263).
  let twoHandedBasePercent = 0, offHandBasePercent = 0, offHandSharePercent = 0, offHandBaseSharePercent = 0;
  // The Main-Hand lines (slice 3.3: lists, in line order, reduced to their Σ below): "+X% Main-Hand Weapon Attack Speed", and "+X% Critical
  // Strike Rating for the Main-Hand Weapon" with Kismet: Double Blade's main-hand rating.
  const mainHandSpeedLines = [], mainHandCritLines = [];
  const offHandNoAttackSources = [];
  const addedMainHand = {}, addedOffHand = {}, doubleBladeSources = [];
  // Slice 3.3 (the producer layers; src/speed-pool.js speedRunsAt): with a handle, each Attack Speed and crit entry's producer (the handle's
  // layerOf of the line it came from; the Dual Wielding status below is "status"), aligned with lines.attackSpeed / lines.crit. The
  // entries themselves gain no field (they are echoed in attackSpeed.sources / crit.sources).
  const layerOf = speedPool?.layerOf ?? null;
  const speedLayers = layerOf ? [] : null, critLayers = layerOf ? [] : null;
  // The opt-in listing's share and every-weapon lines, placed once the hands' roles are settled (below).
  const ledgerShares = [], ledgerWeapons = [];
  for (const line of modifierTexts) {
    const { parsed } = lineReading(line);
    if (!parsed) continue;
    const speedCount = lines.attackSpeed.length, critCount = lines.crit.length;
    const value = parsed.value * (line.multiplier ?? 1);
    const entry = { source: line.source, text: line.text, origin: line.origin, value, ...(parsed.recipe ? { recipe: parsed.recipe } : {}), ...(timeShareOf(line) ? { timeShare: timeShareOf(line) } : {}) };
    if (ledger) {
      // Where the switch below puts each item-targeted line (read-only listing).
      const range = { min: (parsed.min ?? 0) * (line.multiplier ?? 1), max: (parsed.max ?? 0) * (line.multiplier ?? 1) };
      if (parsed.kind === "mainHandSpeed" && mainHand?.weapon) listOn("main", line, "attackSpeed", "increased", "item", { value });
      if (parsed.kind === "critMainHand" && mainHand?.weapon) listOn("main", line, "critRating", "increased", "item", { value });
      if (parsed.kind === "addedMainHand" && mainHand?.weapon) listOn("main", line, "damage", "added", "item", { type: parsed.type, ...range });
      if (parsed.kind === "doubleBlade" && dualWielding) { listOn("main", line, "critRating", "increased", "item", { value }); listOn("off", line, "damage", "added", "item", { type: parsed.type, ...range }); }
      if (parsed.kind === "twoHandedBase" && twoHanded && mainHand?.weapon) listOn("main", line, "damage", "additional", "item", { type: "*", value });
      if (parsed.kind === "offHandBase" && offHand?.weapon) listOn("off", line, "damage", "additional", "item", { type: "*", value });
      if (parsed.kind === "mainHandDamage" && mainHand?.weapon) listOn("main", line, "damage", "additional", "hand", { type: "*", value });
      if (parsed.kind === "weaponsDamage") ledgerWeapons.push({ line, value });
      if (parsed.kind === "offHandShare") ledgerShares.push({ line, value, base: Boolean(parsed.base) });
    }
    switch (parsed.kind) {
      case "attackSpeed": lines.attackSpeed.push({ ...entry, additional: parsed.additional }); break;
      case "attackSpeedDual": if (dualWielding) lines.attackSpeed.push({ ...entry, additional: parsed.additional, condition: "while Dual Wielding" }); break;
      case "mainHandSpeed": mainHandSpeedLines.push(entry); break;
      case "critFlat": lines.crit.push({ ...entry, layer: "flat" }); break;
      case "critPercent": lines.crit.push({ ...entry, layer: "increased" }); break;
      case "critAdditional": lines.crit.push({ ...entry, layer: "additional" }); break;
      case "critMainHand": mainHandCritLines.push(entry); break;
      case "critTwoHanded": if (twoHanded) lines.crit.push({ ...entry, layer: "increased", condition: "holding a Two-Handed Weapon" }); break;
      case "addedAttacks": lines.added.push({ ...entry, type: parsed.type, min: parsed.min * (line.multiplier ?? 1), max: parsed.max * (line.multiplier ?? 1) }); break;
      case "addedMainHand": addRange(addedMainHand, parsed.type, { min: parsed.min * (line.multiplier ?? 1), max: parsed.max * (line.multiplier ?? 1) }); break;
      case "doubleBlade": if (dualWielding) { mainHandCritLines.push(entry); addRange(addedOffHand, parsed.type, { min: parsed.min * (line.multiplier ?? 1), max: parsed.max * (line.multiplier ?? 1) }); doubleBladeSources.push(entry); } break;
      // Record 101010697: attr 5719 mod 4 on the Attack tag behind node 21's two-handed gate (tag 5000792); the node sits behind filter 103,
      // read as the equipped items (inferred: its other node-101 writes are weapon stats, e.g. 841487, 101010652). The 2 T Whirlwind town
      // panel proves it is the held two-hander's own stat (user decision 2026-11-22, superseding the 2026-11-14 A1 reading of one additional
      // factor on the whole Attack hit): Off-Hand max ÷ min fits the added part alone, the Main-Hand ratio needs the base × 1.4907 = 1.12 ×
      // 1.1³ (each copy its own factor; the sum 1.42 is outside), and the Additional Damage Bonus hover holds none of the copies. So each copy
      // multiplies the two-handed weapon's base damage (weaponDamage below); added flat damage to Attacks is not scaled. `twoHandedBasePercent`
      // keeps the sum shown.
      case "twoHandedBase": twoHandedBasePercent += value; if (twoHanded && mainHand?.weapon) twoHandedBaseLines.push({ ...entry, condition: "holding a Two-Handed Weapon" }); break;
      // Record 103210007: node 321 on the slot-3 item, attr 5719 mod 4: each copy is its own factor on the off-hand weapon's damage (the
      // GetAttr rule; 5 T Berserking audit G2, the town panel's Main ÷ Off rows fit 1.30 × 1.16, not 1.46). `offHandBasePercent` keeps the sum shown.
      case "offHandBase": offHandBasePercent += value; offHandBaseLines.push(entry); break;
      // `hand: "main"`: in alternate dual wielding only the main-hand swings take it (src/skill-hit-model.js per-hand rolls).
      case "mainHandDamage": lines.additional.push({ ...entry, category: "Additional damage", condition: "Main-Hand Weapon attacks", hand: "main" }); break;
      case "weaponsDamage": lines.additional.push({ ...entry, category: "Additional damage", condition: "Weapon attacks (read as all Weapon Attack Damage; provisional, talent batch Q13)", provisional: true }); break;
      case "heldDamage": if ((parsed.hands === "two") === twoHanded && mainHand?.weapon) (parsed.additional ? lines.additional : lines.increased).push({ ...entry, category: parsed.additional ? "Additional damage" : "Increased damage", condition: `holding a ${parsed.hands === "two" ? "Two" : "One"}-Handed Weapon` }); break;
      case "dualDamage": if (dualWielding) (parsed.additional ? lines.additional : lines.increased).push({ ...entry, category: parsed.additional ? "Additional damage" : "Increased damage", condition: "while Dual Wielding" }); break;
      case "offHandShare": offHandSharePercent += value; if (parsed.base) offHandBaseSharePercent += value; break;
      case "offHandNoAttack": offHandNoAttackSources.push(entry); break;
      default: break;
    }
    if (layerOf && (lines.attackSpeed.length > speedCount || lines.crit.length > critCount)) {
      const layer = layerOf(line);
      for (let index = speedCount; index < lines.attackSpeed.length; index += 1) speedLayers.push(layer);
      for (let index = critCount; index < lines.crit.length; index += 1) critLayers.push(layer);
    }
  }
  // The per-hand lists' reductions (slice 3.3): the Main-Hand Σ from 0 in line order, as the accumulators they replace; Joined Force's
  // source list (it makes every attack a main-hand attack: the main hand's speed, crit rating and damage), its entries as read back.
  const sumValues = (list) => list.reduce((sum, item) => sum + item.value, 0);
  const mainHandSpeedPercent = viaPool("mainHand", "attackSpeed", mainHandSpeedLines, sumValues);
  const mainHandCritPercent = viaPool("mainHand", "critRating", mainHandCritLines, sumValues);
  const noAttack = viaPool("joinedForce", "attackSpeed", offHandNoAttackSources, (list) => ({ sources: list, any: list.length > 0 }));

  // Per-weapon damage with handedness layers: Off-Hand base bonus on the off-hand weapon, "Adds … to the Main-Hand Weapon" on the
  // main hand only, and the Two-Handed base bonus on a held two-hander, one factor per copy (record 101010697; 2 T Whirlwind audit F1).
  // "Adds … to the Main-Hand Weapon" (record 4246: node 321 attr 5002 mod 2 on the slot-2 item) and Kismet: Double Blade's off-hand added
  // damage (970458112 row 2, the same write on the slot-3 item) are that item's own added damage, so by the GetAttr rule they sit under its
  // own local "+X% Gear Physical / Elemental Damage", like the weapon's own "Adds … to the gear" lines: (base + Σ added) × (1 + Σ local %)
  // (user decision 2026-11-30; research/reach-census-weapon-2026-11-30.md; they were added after the local % before).
  // Whether "Adds … to the Main-Hand Weapon" is under the two-handed factor is not settled by the panel (no fixture has both): read as part
  // of the weapon's own damage, as the Off-Hand factor reads Double Blade's added part (inferred).
  const twoHandedBaseFactor = twoHandedBaseLines.reduce((product, line) => product * Math.max(0, 1 + line.value / 100), 1);
  const offHandBaseFactor = offHandBaseLines.reduce((product, line) => product * Math.max(0, 1 + line.value / 100), 1);
  // A weapon's own local increased % for a damage type (Gear Physical Damage on Physical, Gear Elemental Damage on Fire / Cold / Lightning).
  const localFactor = (weapon, type) => 1 + (type === "Physical" ? weapon?.local?.physicalPercent || 0 : ELEMENTAL.includes(type) ? weapon?.local?.elementalPercent || 0 : 0) / 100;
  const weaponDamage = (weapon, role) => {
    if (!weapon?.weapon) return {};
    const out = {};
    for (const [type, range] of Object.entries(weapon.damage)) out[type] = { ...range };
    const itemAdded = role === "main" ? addedMainHand : role === "off" ? addedOffHand : {};
    for (const [type, range] of Object.entries(itemAdded)) addRange(out, type, scale(range, localFactor(weapon, type)));
    const factor = (role === "off" ? offHandBaseFactor : 1) * (role === "main" && weapon.hands === "two" ? twoHandedBaseFactor : 1);
    for (const type of Object.keys(out)) out[type] = scale(out[type], factor);
    return out;
  };
  const mainDamage = weaponDamage(mainHand, "main");
  const offDamage = weaponDamage(offHand, "off");
  // Off-hand share (legendary affix): X% of the off-hand weapon's damage joins the main-hand weapon's hits. Joined Force's (field 2006261,
  // "final damage") is kept apart (`joinedShareByType`) so the main-hand weapon's own lines do not reach it (G3 below). Conspire's (field
  // 2006263, "Base Damage") joins the main weapon's base before its own local % (Gear Physical / Elemental Damage) and is not kept apart, so
  // the main-hand lines reach it too (5 T Berserking audit G1, 2026-11-29: the town panel's Main- / Off-Hand rows and Attack DPS reproduce
  // only this way).
  const shareByType = {};
  const joinedSharePercent = offHandSharePercent - offHandBaseSharePercent;
  const mainLocalFactor = (type) => localFactor(mainHand, type);
  if (offHandSharePercent && dualWielding && mainHand?.weapon) for (const [type, range] of Object.entries(offDamage)) {
    if (offHandBaseSharePercent) addRange(mainDamage, type, scale(range, offHandBaseSharePercent / 100 * mainLocalFactor(type)));
    if (joinedSharePercent) { const part = scale(range, joinedSharePercent / 100); shareByType[type] = part; addRange(mainDamage, type, part); }
  }
  if (ledger && offHandSharePercent && dualWielding && mainHand?.weapon) for (const { line, value, base } of ledgerShares) listOn("main", line, "damage", "share", base ? "item" : "final", { type: "*", value });

  // Joined Force (2026-10-14): while dual wielding, the off-hand weapon does not attack, so every attack is a main-hand attack
  // (main-hand damage, speed and crit rating); the build stays dual wielding (the Dual Wielding status and "while Dual Wielding"
  // lines keep applying). The 60% share above joins the main-hand weapon's own damage (with the off-hand weapon's local affixes
  // and Off-Hand base bonus) before the skill's Weapon Attack Damage % and every build-wide layer, so those layers scale it like
  // main-hand damage. User-supplied reading (a Google AI Mode answer the user pasted, 2026-10-14; not an in-game test): the
  // 60% is of the off-hand's local base weapon damage (its own flat ranges after its own local modifiers and the Off-Hand
  // base bonus), added to the main hand's base damage before global multipliers; attack speed and crit come from the main
  // hand's local properties only (the off-hand's are dead stats); the Dual Wielding status still applies.
  // G3 (9 T Double Thrusts audit, 2026-11-13; the Hero Ranking panel's Main- / Off-Hand Attack Damage rows and Attack DPS reproduce to
  // 0.01% only this way): the 60% is of the off-hand's own final damage, so the main-hand weapon's own lines ("+X% additional damage for
  // Main-Hand Weapons", record 103210002: node 321 on the item in slot 2) do not reach it; every other multiplier does, as above.
  // `joinedShareByType` is that part (inside damageByType); src/skill-hit-model.js keeps it out of the main-hand-only factor.
  const joinedForce = dualWielding && noAttack.any && Boolean(mainHand?.weapon);
  // The damage one Weapon Attack Damage hit scales from.
  let damageByType = {}, mode = "main-hand";
  if (joinedForce) {
    damageByType = mainDamage;
    mode = "main-hand-only";
    notes.push(`Dual wielding ${mainHand.type} + ${offHand.type} with "Off-Hand Weapons do not participate in Attacks while Dual Wielding" (${noAttack.sources.map((line) => line.source).join(", ")}): every attack uses the main-hand weapon${joinedSharePercent ? ` plus ${joinedSharePercent}% of the off-hand weapon's damage, added to the main-hand weapon's damage before the skill's Weapon Attack Damage % and the build's multipliers (user-supplied reading, 2026-10-14)` : ""}${offHandBaseSharePercent ? ` plus ${offHandBaseSharePercent}% of the off-hand weapon's damage on the main-hand weapon's Base Damage, under its own local % and the main-hand lines (field 2006263; 5 T Berserking audit G1)` : ""}; still dual wielding.`);
  } else if (mainHand?.weapon && dualWielding && dualWieldMode === "alternate") {
    mode = "alternate";
    const types = new Set([...Object.keys(mainDamage), ...Object.keys(offDamage)]);
    for (const type of types) damageByType[type] = { min: ((mainDamage[type]?.min || 0) + (offDamage[type]?.min || 0)) / 2, max: ((mainDamage[type]?.max || 0) + (offDamage[type]?.max || 0)) / 2 };
    notes.push(`Dual wielding ${mainHand.type} + ${offHand.type}: attacks alternate hands, so half the swings use the main-hand weapon's damage and crit and half the off-hand weapon's (user-confirmed 2026-10-14: each swing uses its own hand's local crit, speed and damage; the two weapons' crit is not averaged); the attack interval alternates ("main-hand" mode uses the main hand only).`);
  } else if (mainHand?.weapon) {
    damageByType = mainDamage;
    if (dualWielding) notes.push(`Dual wielding ${mainHand.type} + ${offHand.type}: main-hand mode, the off-hand weapon only grants the Dual Wielding status (provisional).`);
  } else if (offHand?.weapon) {
    damageByType = offDamage; mode = "off-hand";
    warnings.push("Only the secondary hand holds a weapon; its damage is used for Weapon Attack Damage (provisional).");
  }
  const unarmed = !mainHand?.weapon && !offHand?.weapon;
  if (unarmed) warnings.push("No weapon is equipped: Weapon Attack Damage skills have no published unarmed base, so their hits compute to 0 until one is sourced.");
  else if (!Object.keys(damageByType).length) warnings.push(`${mainHand?.name || offHand?.name}: no "X - Y <Type> Damage" weapon line found, so Weapon Attack Damage is 0 (a spell weapon carries "Adds … to Spells" instead).`);

  // Attack speed: weapon attacks per second (alternating hands: 2 ÷ (1/a + 1/b)) × (1 + Σ increased) × Π additional,
  // the main hand's own "+X% Main-Hand Weapon Attack Speed", and the Dual Wielding status's +10% additional.
  // "+X% Main-Hand Weapon Attack Speed" (record 103210009) and "+X% Critical Strike Rating for the Main-Hand Weapon" (57101; Kismet: Double
  // Blade's main-hand rating, 970458112) are node 321 mod 3 writes on the slot-2 item: increased writes on that weapon's own attribute, so
  // they sum with its local "+X% gear Attack Speed" / "+X% Attack Critical Strike Rating for this gear" (5 T Berserking audit G3,
  // 2026-11-30: the town panel's main-hand crit 117.94% = (500 × (1 + 59% + 25%) + 102) × 11.54). A weapon value fixed by another item keeps
  // the old reading (the main-hand % on the fixed value; inferred, no fixture holds both).
  const withMainHandLocal = (value, fixed, localPercent, mainPercent) => {
    if (value == null) return null;
    if (fixed != null || !mainPercent) return value * (1 + mainPercent / 100);
    const local = 1 + (localPercent || 0) / 100;
    return local > 0 ? value * (local + mainPercent / 100) / local : value * (1 + mainPercent / 100);
  };
  const mainSpeed = withMainHandLocal(mainHand?.attackSpeed ?? null, mainHand?.fixedAttackSpeed, mainHand?.local?.attackSpeedPercent, mainHandSpeedPercent);
  const mainCritRating = withMainHandLocal(mainHand?.critRating ?? null, mainHand?.fixedCritRating, mainHand?.local?.critRatingPercent, mainHandCritPercent);
  const offSpeed = offHand?.attackSpeed ?? null;
  const weaponAttacksPerSecond = mode === "alternate" && mainSpeed && offSpeed ? 2 / (1 / mainSpeed + 1 / offSpeed) : mode === "off-hand" ? offSpeed : mainSpeed;
  const noDualWieldSpeed = modifierTexts.filter((line) => NO_DUAL_WIELD_SPEED.test(clean(line.text)));
  if (dualWielding && !noDualWieldSpeed.length) { lines.attackSpeed.push({ source: "Dual Wielding status", text: `+${DUAL_WIELD_STATUS.additionalAttackSpeedPercent}% additional Attack Speed while Dual Wielding`, origin: "derived", value: DUAL_WIELD_STATUS.additionalAttackSpeedPercent, additional: true }); speedLayers?.push("status"); }
  if (dualWielding && noDualWieldSpeed.length) notes.push(`Dual Wielding status: its +${DUAL_WIELD_STATUS.additionalAttackSpeedPercent}% additional Attack Speed is not granted (${noDualWieldSpeed.map((line) => line.source).join(", ")}: "No additional Attack Speed bonus is granted while Dual Wielding"; provisional reading).`);
  // The reducers of the two lists (Attack Speed: Σ increased, Π additional; crit rating below), each over its list in the list's order.
  // Slice 3.2 (unification step 3): with a switched call site's handle (`speedPool`, src/speed-pool.js speedListHandle) each list goes
  // through the pass's pool (registered under the site, read back, the read-back checked entry by entry against the list) and its reducer
  // runs on the read-back; without one (ledger, a caller outside a pass) on the list itself. The arithmetic is the same either way.
  // Slice 3.3: registered by producer (speedPool.runs: each run of one producer's entries in its layer, the runs joined in order).
  const attackSpeedFrom = (speedLines) => {
    const increasedSpeedPercent = speedLines.filter((line) => !line.additional).reduce((sum, line) => sum + line.value, 0);
    const additionalSpeedFactor = speedLines.filter((line) => line.additional).reduce((factor, line) => factor * (1 + line.value / 100), 1);
    const attacksPerSecondAtOneSecond = (weaponAttacksPerSecond || 0) * Math.max(0, 1 + increasedSpeedPercent / 100) * additionalSpeedFactor;
    return {
      weaponAttacksPerSecond: weaponAttacksPerSecond || 0, mainHandAttackSpeed: mainSpeed, offHandAttackSpeed: offSpeed, mainHandSpeedPercent,
      increasedPercent: increasedSpeedPercent, additionalFactor: additionalSpeedFactor, sources: speedLines,
      // Multiplier on a skill's uses per second at its base attack time (1 s for the attack channels): factor = attacks/s.
      factor: attacksPerSecondAtOneSecond,
      note: "weapon Attack Speed read as attacks per second at a 1 s base attack time (hypothesis; in-game check pending)"
    };
  };
  const attackSpeed = speedPool ? speedPool.runs("attackSpeed", lines.attackSpeed, speedLayers, attackSpeedFrom) : attackSpeedFrom(lines.attackSpeed);
  if (!weaponAttacksPerSecond && !unarmed) warnings.push("The equipped weapon has no \"N Attack Speed\" line, so the attack rate is 0.");

  // Attack crit: weapon rating × (1 + increased) + flat, 100 rating per chance point.
  const weaponRating = mode === "alternate" && mainHand?.critRating != null && offHand?.critRating != null ? (mainCritRating + offHand.critRating) / 2 : mode === "off-hand" ? offHand?.critRating || 0 : mainCritRating || 0;
  // Alternate dual wielding (user-confirmed 2026-10-14): each swing uses its own hand's local damage, crit rating and speed;
  // the game does not average the two weapons' crit. Each hand makes half the swings (the alternating harmonic rate above).
  // `hands` carries the per-hand inputs; `crit.hands` each hand's rating with the build-wide flat and increased lines, and
  // the swing-average chance (each hand capped on its own) replaces the averaged-rating chance.
  const hands = mode === "alternate" ? [
    { hand: "main", name: mainHand.name, type: mainHand.type, share: 0.5, damageByType: mainDamage, critRating: mainCritRating || 0, attackSpeed: mainSpeed },
    { hand: "off", name: offHand.name, type: offHand.type, share: 0.5, damageByType: offDamage, critRating: offHand.critRating || 0, attackSpeed: offSpeed }
  ] : null;
  // The crit rating list's reducer (the permanent and the part-time lines are its two views: `timeShare` filters, in list order).
  const critFrom = (critLines) => {
    const flatRating = critLines.filter((line) => line.layer === "flat").reduce((sum, line) => sum + line.value, 0);
    const increasedRatingPercent = critLines.filter((line) => line.layer === "increased").reduce((sum, line) => sum + line.value, 0);
    const additionalRatingFactor = critLines.filter((line) => line.layer === "additional").reduce((product, line) => product * Math.max(0, 1 + line.value / 100), 1);
    const rating = Math.max(0, (weaponRating + flatRating) * Math.max(0, 1 + increasedRatingPercent / 100) * additionalRatingFactor);
    // Part-time crit lines (`timeShare`; research/lucky-crit-mechanics-2026-10-27.md): on / off states at their full value, each state's
    // chance capped on its own (src/crit-time-states.js); `states` lets the caller apply Lucky per state (src/planner.js attackChance).
    const permanent = critLines.filter((line) => !line.timeShare);
    const critTerms = critLines.filter((line) => line.timeShare).map((line) => ({ share: line.timeShare, source: line.source, text: line.text, ...(line.layer === "flat" ? { flat: line.value / line.timeShare } : line.layer === "increased" ? { increased: line.value / line.timeShare } : { additionalFactor: Math.max(0, 1 + line.value / line.timeShare / 100) }) }));
    const critOverTime = (weaponRatingValue) => critChanceOverTime({ baseRating: weaponRatingValue, flat: permanent.filter((line) => line.layer === "flat").reduce((sum, line) => sum + line.value, 0), increased: permanent.filter((line) => line.layer === "increased").reduce((sum, line) => sum + line.value, 0), additionalFactor: permanent.filter((line) => line.layer === "additional").reduce((product, line) => product * Math.max(0, 1 + line.value / 100), 1), terms: critTerms });
    const overall = critOverTime(weaponRating);
    const crit = { weaponRating, flatRating, increasedRatingPercent, additionalRatingFactor, rating, chancePercent: critTerms.length ? overall.plainChancePercent : Math.min(100, rating / 100), ...(critTerms.length ? { states: overall.states } : {}), sources: critLines, rule: "100 Critical Strike Rating = 1% chance (the spell crit model's observed rule); increased Attack Critical Strike Rating multiplies weapon + flat rating" };
    if (hands) {
      const handRating = (weaponRatingValue) => Math.max(0, (weaponRatingValue + flatRating) * Math.max(0, 1 + increasedRatingPercent / 100) * additionalRatingFactor);
      crit.hands = hands.map((hand) => { const handRatingValue = handRating(hand.critRating); const over = critTerms.length ? critOverTime(hand.critRating) : null; return { hand: hand.hand, share: hand.share, weaponRating: hand.critRating, flatRating, increasedRatingPercent, rating: handRatingValue, chancePercent: over ? over.plainChancePercent : Math.min(100, handRatingValue / 100), ...(over ? { states: over.states } : {}) }; });
      crit.chancePercent = crit.hands.reduce((total, hand) => total + hand.share * hand.chancePercent, 0);
    }
    return crit;
  };
  const crit = speedPool ? speedPool.runs("critRating", lines.crit, critLayers, critFrom) : critFrom(lines.crit);

  // The opt-in listing's item-level values: each held weapon's damage per type, crit rating and attack speed as the code above computed them
  // (the main item's damage without Joined Force's kept-apart share; the main-hand speed and crit lines included).
  let itemLedger = null;
  if (ledger) {
    if (mainHand?.weapon) for (const { line, value } of ledgerWeapons) listOn("main", line, "damage", "additional", "hand", { type: "*", value });
    if (offHand?.weapon && mode === "alternate") for (const { line, value } of ledgerWeapons) listOn("off", line, "damage", "additional", "hand", { type: "*", value });
    const mainItemDamage = {};
    for (const [type, range] of Object.entries(mainDamage)) mainItemDamage[type] = shareByType[type] ? { min: range.min - shareByType[type].min, max: range.max - shareByType[type].max } : { ...range };
    const handOf = (weapon, entries, values) => (weapon?.weapon ? { slot: weapon.slot, name: weapon.name, type: weapon.type, hands: weapon.hands, entries, values } : null);
    itemLedger = {
      main: handOf(mainHand, ledger.main, { damage: mainItemDamage, critRating: mainCritRating, attackSpeed: mainSpeed }),
      off: handOf(offHand, ledger.off, { damage: { ...offDamage }, critRating: offHand?.critRating ?? null, attackSpeed: offSpeed }),
      joinedShareByType: Object.keys(shareByType).length ? shareByType : null, dualWielding, twoHanded, mode
    };
  }

  return {
    ...(itemLedger ? { itemLedger } : {}),
    mainHand, offHand, dualWielding, dualWieldMode: mode, twoHanded, unarmed, doubleBladeSources,
    dualWieldStatus: dualWielding ? DUAL_WIELD_STATUS : null,
    damageByType, damageTypes: Object.keys(damageByType), hands,
    twoHandedBasePercent, offHandBasePercent, offHandSharePercent, ...(offHandBaseSharePercent ? { offHandBaseSharePercent } : {}),
    ...(twoHandedBaseLines.length ? { twoHandedBase: { factor: twoHandedBaseFactor, sources: twoHandedBaseLines } } : {}),
    ...(offHandBaseLines.length ? { offHandBase: { factor: offHandBaseFactor, sources: offHandBaseLines } } : {}),
    joinedForce: joinedForce ? { sources: noAttack.sources, offHandSharePercent, mainHandAttacksPerSecond: mainSpeed, shareByType, ...(offHandBaseSharePercent && !joinedSharePercent ? { reading: "Conspire: off-hand share = % of the off-hand's damage on the main-hand weapon's Base Damage, under its own local % and the main-hand lines; main-hand speed and crit only; Dual Wielding status kept", source: "game field 2006263 (record 503311264) and the 5 T Berserking town panel's hand rows (audit G1, 2026-11-30)" } : { reading: "off-hand share = % of the off-hand's local damage, added to the main hand's damage before the build's multipliers, but not under the main-hand weapon's own lines (the panel, 2026-11-13); main-hand speed and crit only; Dual Wielding status kept", source: "user-supplied (Google AI Mode answer, 2026-10-14; not an in-game test); the main-hand-only exclusion from the Hero Ranking panel rows (9 T Double Thrusts audit G3)" }) } : null,
    joinedShareByType: joinedForce && Object.keys(shareByType).length ? shareByType : null,
    addedToAttacks: lines.added, additional: lines.additional, increased: lines.increased,
    attackSpeed, crit, notes, warnings,
    sources: {
      bases: "Reference data equipment tables (src/data/gear/rare-base-items-ss13.generated.js)",
      local: "game attribute ids per research/coverage-census-2026-10-11.md (Gear Physical Damage attr 5002, gear Attack Speed attr 6001, Attack Critical Strike Rating for this gear attr 4802)",
      dualWield: DUAL_WIELD_STATUS.source
    }
  };
}

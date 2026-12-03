import { wholePercentRoll } from "./whole-percent-roll.js";
import { skillLevelDamageMultiplier } from "./engine.js";
import { minionBaseDamage, MINION_BASE_DAMAGE_FROZEN_LEVEL } from "./minion-base-damage.js";
import { level85DummyDefenses, armourMitigationPercent } from "./target-hit-mitigation.js";
import { MINION_PROFILES } from "./minion-profiles.js";
import { supportEffectsFor } from "./support-effects.js";
import { classifyHitLine, scopeApplies } from "./skill-hit-lines.js";
import { multistrikeSequence } from "./skill-hit-model.js";
import { skillTimingSs13 } from "./data/skills/skill-timing-ss13.generated.js";

import { BOND } from "./minion-cores.js";
import { minionLineReading, minionPathMode, minionRecipeSummary, recipeLineValue, resolvedIntoSet } from "./recipe-minion-layers.js";
import { hitLineFromFacts, hitRecipeReader } from "./recipe-hit-layers.js";
import { KEYWORDS, RECENTLY_SECONDS as RECENT_SECONDS, TROOP_FAMILIES, vigilantBreezeMax, vigilantBreezeAt } from "./moto-iris-traits.js";
import { fixedIntervalSeconds } from "./frame-snapping.js";
import { poissonLayerMean } from "./blessing-layers.js";
import { minionMaxLife, minionLifeAsShieldLines } from "./minion-life.js";
import { isVerdantOriginLine } from "./origin-of-spirit-magus.js";
import { recentlySummonedLines, recentlySummonedState } from "./recently-summoned.js";
// Buff 81842 (Mechanical Parts): config_char_buff cap 99 (the buff-header census).
const MECHANICAL_PARTS_MAX_STACKS = 99;
// Census batch 6 (src/minion-sentry-batch6.js): Minion, Spirit Magus and module support clauses and the Minion skills' own text.
import { minionBatch6Early, minionBatch6Plan, applyBatch6SkillMechanics, dedupeBatch6Clauses } from "./minion-sentry-batch6.js";
import { moduleElementalProtocol, moduleMinionEntries } from "./module-protocols.js";
// Supports on a summon read on its Minion skills (2026-10-28; provisional, open question summon-support-minion-tags).
import { summonSupportReading } from "./summon-support-minion.js";
import { minionFrostbiteHold, minionFrostbiteRating, minionSkillFrostbiteChance, summonFrostbiteShare, MINION_FROSTBITE } from "./minion-frostbite.js";
const TROOP_FAMILY = new Set(TROOP_FAMILIES);


// Minion damage path (2026-10-11; research/base-damage-skills-2026-10-11.md). Minions are independent of the player:
// "Only effects that explicitly increase Minion stats will be applied to Minions" (manual rule 1001011821), so this
// engine reads Minion-named lines only and never the player's Spell / Fire / Area / main-stat layers.
//
// Per hit of a Minion skill at summon-skill level L:
//   hit = (Base Damage(L) × percent(L) + added flat to Minions × effectiveness) × (1 + Σ Minion increased)
//         × Π(1 + Minion additional) × level bonus past Lv.20 (rule 1001000822) × special-skill self buff (while up)
//         × crit factor (rating 500 → 5%, damage 150%: Minion Base Stats on the summon tooltip, user-confirmed 2026-10-11)
//         × dummy armour (50% Physical / 30% other hits) × (1 − (resistance − Minion penetration))
// Base Damage(L) is the shared Minion table (10 at Lv.1 … 300 at Lv.20, frozen; src/minion-base-damage.js), confirmed in
// game for Goblin Priest Lv.1 (10) and God of Swords / Huge Ember Automaton Lv.20 (300).
//
// Use pattern: a deterministic cycle. From the summon cast on, the Minion uses a special skill whenever its cooldown is
// ready and its basic skill otherwise; each use takes its game use time (attack-speed skills ÷ the Minion's attack speed,
// cast-speed skills ÷ its cast speed; the player's speed never applies) and its hit lands at the end of the use. Special
// self buffs run from the use's start. Persistent rows tick once per second for their assumed duration. Every Minion of
// the summon acts identically and simultaneously (one Minion for modules: count unpublished). The town panel reads 0 for
// summon skills (user, 2026-10-11), so no town figure is produced.
//
// Spirit Magi (2026-10-12; manual rules 1001012022–34): the "basic slot" of the cycle is the Base Skill, replaced by the
// Enhanced Skill with the Enhanced-skill chance (Stage 2: +30%; "+X% chance for Spirit Magi to use an Enhanced Skill"
// lines; an expected-value blend of the two casts). The Empower Skill is the cooldown-bound special: it grants the Magus a
// buff (Euphoria) for its duration and, for Blazing Spin / Frost Release, deals its own row. Stage = ⌊Growth ÷ 100⌋ from
// 100 Growth plus "+N initial Growth for Spirit Magi" lines (Stage 1 … 5); Stage 3 enhances the Enhanced Skill (its own
// "When at Stage 3 or higher" lines), Stage 4 adds the Empower Skill's new effect. The Ultimate needs Full Bloom (only The
// Forsaken Iris – Growing Breeze, rule 1001012027) and is not in the cycle.

const number = (value) => Number(String(value).replace("−", "-"));
const NUM = "([+-]?\\d+(?:\\.\\d+)?)";
const TYPE = "(Physical|Fire|Cold|Lightning|Erosion|Elemental)";
const ELEMENTAL = ["Fire", "Cold", "Lightning"];
const round = (value) => Math.round(value * 10000) / 10000;
const sum = (lines) => lines.reduce((total, line) => total + line.value, 0);
const product = (lines) => lines.reduce((factor, line) => factor * (1 + line.value / 100), 1);
// A detached closing full stop (Lady's Tears: "… dealt by Ultimate .", legendary audit batch 2) is dropped.
const clean = (text) => String(text || "").replace(/\s*%/g, "%").replace(/\+\s+/g, "+").replace(/\s+/g, " ").trim().replace(/ \.$/, "");

const PATTERNS = [
  [new RegExp(`^${NUM}% Minion Damage$`, "i"), (m) => ({ kind: "increased", value: number(m[1]) })],
  [new RegExp(`^${NUM}% (?:damage and|Damage and) Minion Damage$`, "i"), (m) => ({ kind: "increased", value: number(m[1]) })],
  [new RegExp(`^${NUM}% additional Minion Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[1]) })],
  // An ally buff's Cooldown Recovery Speed on your Minions (2026-11-22: Overclock Composition's buff, Tartarus: Blink; their records write on the
  // holder's allies): the Minion skills' cooldowns, as the recipe reading of "Spirit Magi +X% Cooldown Recovery Speed".
  [new RegExp(`^${NUM}% (additional )?Cooldown Recovery Speed for Minions$`, "i"), (m) => ({ kind: "cooldownRecovery", value: number(m[1]), additional: Boolean(m[2]) })],
  // Core audit B7 (2026-10-18): typed Minion copies of player lines (Frozen Lotus "+25% additional Minion Cold Damage", game affix
  // 634876544 attr 5109; Brutality "+30% additional Minion Physical Damage", 174535344 attr 5002; both additional, Minion tag).
  [new RegExp(`^${NUM}% additional Minion ${TYPE} Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), type: m[2] })],
  [new RegExp(`^${NUM}% additional damage(?: and ${NUM}% additional Minion Damage)$`, "i"), (m) => ({ kind: "additional", value: number(m[2]) })],
  [new RegExp(`^${NUM}% additional damage; ${NUM}% additional Minion Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[2]) })],
  [new RegExp(`^${NUM}% ${TYPE} Damage for (?:you and your )?Minions$`, "i"), (m) => ({ kind: "increased", value: number(m[1]), type: m[2] })],
  [new RegExp(`^${NUM}% additional ${TYPE} Damage for (?:you and your )?Minions$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), type: m[2] })],
  [new RegExp(`^${NUM}% additional damage for (?:you and your )?Minions$`, "i"), (m) => ({ kind: "additional", value: number(m[1]) })],
  [new RegExp(`^${NUM}% additional (?:Hit )?Damage for Minions$`, "i"), (m) => ({ kind: "additional", value: number(m[1]) })],
  // Skill-tag scoped Minion lines (core audit B7): "+X% additional Area Damage for Minions" (Focused Strike's Minion copy, derived
  // by src/line-conditions.js), "+X% additional Spell Damage for Minions" (Isomorphic Arms' wand clause, game affix 357249664: attr
  // 5719 with tags Minion + Spell). They reach the Minion skills that carry the tag (reference data skill tags in src/minion-profiles.js).
  [new RegExp(`^${NUM}% additional (Spell|Attack|Area|Melee|Projectile|Ranged) Damage for Minions$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), skillTag: m[2][0].toUpperCase() + m[2].slice(1).toLowerCase() })],
  // Support lines on the summon setup (Servant Damage, a summon Magnificent / Noble star or roll, Activation Medium: Minion).
  [new RegExp(`^${NUM}% additional damage for Minions summoned by the supported skill$`, "i"), (m) => ({ kind: "additional", value: number(m[1]) })],
  // Spirit Magus skill lines (minion family "spirit-magus" only; the engine drops them for other Minions).
  [new RegExp(`^${NUM}% additional Spirit Magus Skill Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), spiritMagus: true })],
  // Synthetic Troop Minions only (Machine Lord "+800% additional Synthetic Troop Minion Damage"; legendary audit batch 8).
  [new RegExp(`^${NUM}% additional Synthetic Troop Minion Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), troop: true })],
  [new RegExp(`^${NUM}% Spirit Magus Skill Damage$`, "i"), (m) => ({ kind: "increased", value: number(m[1]), spiritMagus: true })],
  // Gear-pact batch chunk 4: "Spirit Magi" wordings of the same Minion stats (Spirit Magus family only).
  [new RegExp(`^${NUM}% additional Spirit Magi Damage$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), spiritMagus: true })],
  // The body of Haze's "+X% additional damage for Spirit Magi against Blinded enemies" (game affix 171666624: node 111 on the Spirit Magus
  // Minions, tag 6000330, then 5719 mod 4 against Blinded 4000140), resolved by the enemy-state condition.
  [new RegExp(`^${NUM}% additional damage for Spirit Magi$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), spiritMagus: true })],
  [new RegExp(`^${NUM} Spirit Magi Critical Strike Rating$`, "i"), (m) => ({ kind: "critRating", value: number(m[1]), flat: true, spiritMagus: true })],
  [new RegExp(`^${NUM}% additional Attack and Cast Speed for Minions(?: summoned by the supported skill)?$`, "i"), (m) => ({ kind: "speed", value: number(m[1]), additional: true, attack: true, cast: true })],
  [new RegExp(`^${NUM}% Attack and Cast Speed for Minions(?: summoned by the supported skill)?$`, "i"), (m) => ({ kind: "speed", value: number(m[1]), additional: false, attack: true, cast: true })],
  // Battle Trumpet (core audit B7): "-10% additional Minion Attack and Cast Speed" (game affix 96256: attr 6001 / 6002 additional,
  // Minion tag).
  [new RegExp(`^${NUM}% (?:additional )?Minion Attack and Cast Speed$`, "i"), (m, text) => ({ kind: "speed", value: number(m[1]), additional: /additional/i.test(text), attack: true, cast: true })],
  [new RegExp(`^${NUM}% (?:additional )?Minion Attack Speed$`, "i"), (m, text) => ({ kind: "speed", value: number(m[1]), additional: /additional/i.test(text), attack: true, cast: false })],
  [new RegExp(`^${NUM}% (?:additional )?Minion Cast Speed$`, "i"), (m, text) => ({ kind: "speed", value: number(m[1]), additional: /additional/i.test(text), attack: false, cast: true })],
  [new RegExp(`^${NUM}% Attack Speed for Minions(?: summoned by the supported skill)?$`, "i"), (m) => ({ kind: "speed", value: number(m[1]), additional: false, attack: true, cast: false })],
  [new RegExp(`^${NUM} Critical Strike Rating for Minions$`, "i"), (m) => ({ kind: "critRating", value: number(m[1]), flat: true })],
  [new RegExp(`^${NUM}% (additional )?Critical Strike Rating for Minions$`, "i"), (m) => ({ kind: "critRating", value: number(m[1]), additional: Boolean(m[2]) })],
  [new RegExp(`^${NUM}% (additional )?Critical Strike Damage for Minions$`, "i"), (m) => ({ kind: "critDamage", value: number(m[1]), additional: Boolean(m[2]) })],
  // The kismet wordings of the same Minion crit stats (kismet / pact audit 2026-10-21: Micro / Medium Fate: Critical Strike Rating's
  // "+(24–30)% Minion Critical Strike Rating", Critical Strike Damage's "+(12–15)% Minion Critical Strike Damage", Kismet: Screw's
  // "+(100–120) Minion Critical Strike Rating"; game affix_class 13183117 "$+P1$% Minion Critical Strike Rating"). They read Not
  // modeled before.
  [new RegExp(`^${NUM}% (additional )?Minion Critical Strike Rating$`, "i"), (m) => ({ kind: "critRating", value: number(m[1]), additional: Boolean(m[2]) })],
  [new RegExp(`^${NUM}% (additional )?Minion Critical Strike Damage$`, "i"), (m) => ({ kind: "critDamage", value: number(m[1]), additional: Boolean(m[2]) })],
  [new RegExp(`^${NUM} Minion Critical Strike Rating$`, "i"), (m) => ({ kind: "critRating", value: number(m[1]), flat: true })],
  // "+X% additional Max / Min Damage for Minions" (2026-10-14): the Minion hit's upper / lower roll (Minion-named lines only,
  // rule 1001011821; a plain "additional Max Damage" line stays the player's).
  [new RegExp(`^${NUM}% additional (?:${TYPE} )?(Max|Min) (?:${TYPE} )?Damage for (?:you and your )?Minions$`, "i"), (m) => ({ kind: /^max$/i.test(m[3]) ? "maxDamage" : "minDamage", value: number(m[1]), type: (m[2] || m[4]) ? (m[2] || m[4])[0].toUpperCase() + (m[2] || m[4]).slice(1).toLowerCase() : undefined })],
  // "+X% Armor DMG Mitigation Penetration for Minions" (game affix 467574 → char field 2006247 on the Minions): points off the
  // dummy's armour mitigation of Minion hits (src/target-hit-mitigation.js armourMitigationPercent).
  [new RegExp(`^${NUM}% Armor DMG Mitigation Penetration for Minions$`, "i"), (m) => ({ kind: "armourPenetration", value: number(m[1]) })],
  // Minion Multistrike (core audit B7; game affixes 314249 "+X% Minion Multistrike chance" field 2006240 on Minions, 868709
  // "Minions' Multistrikes deal X% increasing damage" attr 6350 flat on Minions (Quick Advancement's copy), 942960896 "The damage of
  // Minion Multistrikes increments by an additional X%" attr 6350 additional). Read on Minion Attack skills like the player's
  // Multistrike (src/skill-hit-model.js multistrikeSequence).
  [new RegExp(`^${NUM}% Minion Multistrike chance$`, "i"), (m) => ({ kind: "multistrikeChance", value: number(m[1]) })],
  [new RegExp(`^Minions' Multistrikes deal ${NUM}% increasing damage$`, "i"), (m) => ({ kind: "multistrikeIncrement", value: number(m[1]) })],
  [new RegExp(`^The damage of Minion Multistrikes increments by an additional ${NUM}%$`, "i"), (m) => ({ kind: "multistrikeIncrementAdditional", value: number(m[1]) })],
  [new RegExp(`^${NUM}% ${TYPE} Penetration for Minions$`, "i"), (m) => ({ kind: "penetration", value: number(m[1]), types: m[2] === "Elemental" ? ELEMENTAL : [m[2]] })],
  // Gear affix audit 2026-10-22 (research/gear-affixes-audit-2026-10-22.md): gear wordings of the same Minion stats.
  // "+X% Minion <Type> Damage" (Rod / Necklace craft suffixes, game affix_class "$+P1$% Minion Elemental Damage"): increased, typed
  // like "+X% <Type> Damage for Minions". "+X% Minion <Type> Penetration" (TOWER Sequences) and "+X% Elemental and Erosion
  // Resistance Penetration for Minions" (base, craft and corrosion affixes): Minion penetration of those types.
  [new RegExp(`^${NUM}% Minion ${TYPE} Damage$`, "i"), (m) => ({ kind: "increased", value: number(m[1]), type: m[2] })],
  [new RegExp(`^${NUM}% Minion ${TYPE} Penetration$`, "i"), (m) => ({ kind: "penetration", value: number(m[1]), types: m[2] === "Elemental" ? ELEMENTAL : [m[2]] })],
  [new RegExp(`^${NUM}% Elemental and Erosion Resistance Penetration for Minions$`, "i"), (m) => ({ kind: "penetration", value: number(m[1]), types: [...ELEMENTAL, "Erosion"] })],
  // "+X% chance for Minions to deal Double Damage" (Boots / Spirit Ring craft suffixes): the player's Double Damage rule (src/double-damage.js:
  // per hit, × 2 at the summed chance, capped at 100%) on the Minions' hits (record 101080110 writes the player's field 2006224 on them).
  [new RegExp(`^${NUM}% chance for Minions to deal Double Damage$`, "i"), (m) => ({ kind: "doubleDamage", value: number(m[1]) })],
  // Pantheon's Elegy rolls (legendary audit batch 8): "+18% chance for Synthetic Troop Minions to deal Double Damage" (troops only) and
  // "When Synthetic Troop minions deal Double Damage, they deal Triple Damage instead" (their Double Damage is ×3; provisional).
  [new RegExp(`^${NUM}% chance for Synthetic Troop Minions to deal Double Damage$`, "i"), (m) => ({ kind: "doubleDamage", value: number(m[1]), troop: true })],
  [/^When Synthetic Troop minions deal Double Damage, they deal Triple Damage instead$/i, () => ({ kind: "tripleDamage", value: 1, troop: true })],
  // "Minions gain Lucky upon a Critical Strike" (Vorax gloves): Lucky Critical Strike on the Minions (raw affix 101070019: node 107 label 3000101 on
  // targets [3], the label of affix 311045 "Lucky Critical Strike"; no trigger, no damage-roll label 3000090; chunk 11, 2026-11-01).
  [/^Minions gain Lucky upon a Critical Strike$/i, () => ({ kind: "lucky", value: 1 })],
  // Warden's Breastpin's roll (legendary audit batch 8): "Your Minions can only deal Elemental / Erosion / Physical Damage": a Minion
  // skill row of another type deals 0 (each row has one type here; the player's Extremity-style rule for the Minions, provisional).
  [/^Your Minions can only deal (Elemental|Erosion|Physical|Fire|Cold|Lightning) Damage$/i, (m) => ({ kind: "onlyType", value: 1, types: /^Elemental$/i.test(m[1]) ? ELEMENTAL : [m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()] })],
  // Spirit Magus skill-role lines (Tin Staff / Rod craft prefixes): "+X% additional Spirit Magus Enhanced Skill Damage and Ailment
  // Damage dealt by Enhanced Skills" reaches the Enhanced Skill's hits, the Ultimate one the Ultimate (out of the cycle unless Full
  // Bloom). Minion ailments are not modeled, so the ailment half reaches nothing.
  [new RegExp(`^${NUM}% additional Spirit Magus (Enhanced Skill|Ultimate) Damage and Ailment Damage dealt by (?:Enhanced Skills|Ultimate) ?\\.?$`, "i"), (m) => ({ kind: "additional", value: number(m[1]), spiritMagus: true, skillRole: /ultimate/i.test(m[2]) ? "ultimate" : "enhanced" })],
  [new RegExp(`^Minion Damage penetrates ${NUM}% Elemental Resistance$`, "i"), (m) => ({ kind: "penetration", value: number(m[1]), types: ELEMENTAL })],
  // "Converts X% of Minion Physical Damage to Fire Damage" (rowConversion below).
  [new RegExp(`^Converts ${NUM}% of Minion (Physical|Lightning|Cold|Fire) Damage to (Lightning|Cold|Fire|Erosion) Damage$`, "i"), (m) => ({ kind: "conversion", value: number(m[1]), from: m[2], to: m[3] })],
  // "Minions deal X% additional damage to Life" (slates; game affix 614520704: field 2010024 routed to the Minions): every copy adds into
  // one field, so one 1 + Σ term on Minion damage, the player's rule (src/damage-to-life.js; user decision 2026-10-25 by the recipe rule,
  // research/recipe-interpreter-step1-2026-10-25.md §16). It read nothing before.
  [new RegExp(`^Minions deal ${NUM}% additional damage (?:applied )?to Life$`, "i"), (m) => ({ kind: "damageToLife", value: number(m[1]) })],
  // Assassin's Dirge on the Minions (Comradeship's copy of the belt, 2026-11-30; only its Minion wording, never your own line): record 13428144
  // is one additional write of Numbed Effect ×(p0 ÷ 5) on the holder (attr 3401 mod 4 on the Numbed tag 5100009), so the Numbed a Minion
  // inflicts (Nature's Party's Thunder Magus) is worth p0% per stack for the keyword's 5%.
  [new RegExp(`^Changes the base effect of Numbed to: ${NUM}% additional damage taken for Minions$`, "i"), (m) => ({ kind: "numbedEffect", value: (number(m[1]) / 5 - 1) * 100, additional: true, recipe: 13428144 })],
  [new RegExp(`^Adds ${NUM}\\s*[–-]\\s*${NUM} (Physical|Fire|Cold|Lightning|Erosion) Damage to (?:your and your Minions['’] Attacks and Spells|Minions)$`, "i"), (m) => ({ kind: "added", min: number(m[1]), max: number(m[2]), type: m[3] })]
];

// A Minion hit row's conversion (chunk 3, 2026-11-01). Passive lines write the conversion attrs on the Minions, so the player's pass applies
// (client 0x141fc3a80, research/core-formulas-chunk0-2026-10-31.md §1): hit damage only, to higher types only, percentages above 100% weighted to
// sum 1, the source keeps the rest. The row's own conversion (a module's, Wicked's) is one more share. A row keeps one type: its largest
// share; another share is its own hit part (`convertedParts`), with both types' lines. Returns the entry, edited only when a line reaches it.
const CONVERSION_ORDER = ["Physical", "Lightning", "Cold", "Fire", "Erosion"];
function rowConversion(entry, lines) {
  const from = entry.baseType;
  const passive = entry.kind === "hit" && !entry.buffOnly ? lines.filter((line) => line.from === from && CONVERSION_ORDER.indexOf(line.to) > CONVERSION_ORDER.indexOf(from)) : [];
  if (!passive.length) return entry;
  const shares = new Map();
  if (entry.conversion && entry.type !== from) shares.set(entry.type, entry.conversion.percent ?? 100);
  for (const line of passive) shares.set(line.to, (shares.get(line.to) || 0) + line.value);
  const total = [...shares.values()].reduce((sum, value) => sum + value, 0);
  const scale = (total > 100 ? 100 / total : 1) / 100;
  const held = [...shares].map(([type, value]) => ({ type, share: value * scale, scopeTypes: [from, type] }));
  const kept = 1 - held.reduce((sum, part) => sum + part.share, 0);
  if (kept > 1e-9) held.push({ type: from, share: kept, scopeTypes: [from] });
  const [primary, ...parts] = held.sort((a, b) => b.share - a.share);
  const source = passive.map((line) => line.source).join(", ");
  return { ...entry, type: primary.type, conversion: primary.type === from ? null : { from, to: primary.type, percent: round(primary.share * 100), source }, primaryShare: primary.share, convertedParts: parts };
}

/**
 * The Minions a profile keeps out, for "… when you have N Minion(s)" lines (gear affix batch A, 2026-10-22): a Synthetic Troop or
 * Module summon its max (base + "Max Synthetic Troop Quantity +N" / "+N to Max Summonable Synthetic Troops", within the cap lines;
 * one per summon + Rally with "troopMaxMinions" off), any other Minion its count at the summon level. Hero extras are left out.
 */
export function minionCountOut(profile, level = 20, modifierTexts = [], { troopMaxMinions = true, halveTroops = false } = {}) {
  const resolved = typeof profile === "string" ? MINION_PROFILES[profile] : profile;
  if (!resolved) return 0;
  const values = (pattern) => modifierTexts.flatMap((line) => { const match = clean(line.text).match(pattern); return match ? [Number(match[1] ?? match[2]) * (line.multiplier ?? 1)] : []; });
  if (!TROOP_FAMILY.has(resolved.family)) return resolved.count?.at(Math.max(1, Math.floor(level || 20))) ?? 1;
  const rally = values(/^Synthetic Troop Minions summoned at a time \+?(\d+)$/i).reduce((total, value) => total + value, 0);
  if (!troopMaxMinions) return 1 + rally;
  const base = resolved.family === "module" ? (resolved.count?.max ?? 1) : (resolved.count?.at(Math.max(1, Math.floor(level || 20))) ?? 1);
  const raise = values(TROOP_RAISE).reduce((total, value) => total + value, 0);
  const caps = [...values(/^The Max Minion Quantity for each Synthetic Troop Skill is (\d+)\b/i), ...values(/^The number of Max Synthetic Troops In Map is fixed at (\d+)$/i)];
  const max = Math.max(1, Math.min(base + raise, ...caps));
  // Mechanical Modification (census batch 6; game affix 101070083): halves the max, rounding up, at least 1.
  return halveTroops ? Math.max(1, Math.ceil(max / 2)) : max;
}
// "Max Synthetic Troop Quantity +N" and the craft wording "+N to Max Summonable Synthetic Troops" (gear affix batch A, 2026-10-22).
const TROOP_RAISE = /^(?:Max Synthetic Troop Quantity \+?(\d+)|\+(\d+) to Max Summonable Synthetic Troops)$/i;

/** Minion-named modifier line → { kind, ... } or null (anything else, including conditional Minion lines). */
export function classifyMinionLine(text) {
  const line = clean(text);
  for (const [pattern, build] of PATTERNS) {
    const match = line.match(pattern);
    if (match) return build(match, line);
  }
  return null;
}

// Spirit Magus Growth / Enhanced-chance lines (catalog wordings; a trait or kismet text may hold several lines).
const GROWTH_ON_MINION_CRIT = /^Gains (\d+(?:\.\d+)?) Growth for [\d.]+ ?s when Minions land a Critical Strike, up to (\d+(?:\.\d+)?) ?\.?$/i;
const GROWTH_INITIAL = /^\+?(\d+(?:\.\d+)?) initial Growth for Spirit Magi$/i;
const GROWTH_PER = /^For every (\d+) Growth a Spirit Magus has, it deals \+(\d+(?:\.\d+)?)% additional damage(?:, up to \+(\d+(?:\.\d+)?)% additional damage)?$/i;
const GROWTH_PER_100 = /^For every 100 Growth a Spirit Magus has, it deals \+(\d+(?:\.\d+)?)% additional damage and ([+-]?\d+(?:\.\d+)?)% additional Attack and Cast Speed$/i;
const ENHANCED_CHANCE = /^\+?(\d+(?:\.\d+)?)% chance for Spirit Magi to use an Enhanced Skill$/i;
const ENHANCED_FIXED = /chance for Spirit Magi to use an Enhanced Skill is fixed at (\d+(?:\.\d+)?)%/i;
const GROWTH_MENTION = /\bGrowth\b|Spirit Mag(?:us|i)|Enhanced Skill|Nourishment|Full Bloom/i;
// Talons of Abyss (core audit B7; game affix 375621824: Growth → attr 60011 / 60021 additional on the Ultimate tag 6000403): the
// Ultimate is cast only in Full Bloom and stays out of the cycle (its cooldown is unpublished), so the line is read, not applied.
const GROWTH_ULTIMATE_SPEED = /^For every (\d+) Growth a Spirit Magus has, it \+?(\d+(?:\.\d+)?)% additional Ultimate Attack and Cast Speed$/i;
/**
 * Circle of Life's Growth over its cycle (chunk 4, 2026-11-01; game record 875331904). Every 1 s: G += P1% of the nearest Magus's Growth.
 * Every 0.09 s: G −= 7% G + 1.3 ("Return Speed equal to Command", resource 12, change mode 3). In steady state over one 1 s cycle the
 * mean is gain ÷ λ − c, with λ = −ln 0.93 ÷ 0.09 and c = 1.3 ÷ 0.07; a small gain returns to 0 inside the cycle. This overrides the
 * 2026-10-19 Google AI Mode answer (flat P1% of the Magus's Growth, no return). The 30 Hz grid is not applied to the 0.09 s gate.
 */
export function circleOfLifeGrowth(magusGrowth, percent) {
  const gain = Math.max(0, magusGrowth * percent / 100);
  if (!(gain > 0)) return 0;
  const lambda = -Math.log(0.93) / 0.09, c = 1.3 / 0.07, decay = Math.exp(-lambda);
  const top = gain / (1 - decay) - c;
  if ((top + c) * decay - c >= 0) return gain / lambda - c;
  const zeroAt = Math.log((gain + c) / c) / lambda;
  return (gain + c) * (1 - Math.exp(-lambda * zeroAt)) / lambda - c * zeroAt;
}

// Circle of Life (Ethereal Prism core; game affix 875331904): every 1 s, while a Spirit Magus is out (node 300: Spirit Magus count
// > 0), the player's Growth (resource 12, buff 460) is set to P1% of the nearest Spirit Magus's Growth; "For every P2 Growth,
// +P3% additional damage for Spirit Magi" reads the player's Growth. Its "Return Speed equal to Command" decay is not applied
// (Command is not modeled); the Physique and Skill Area parts change no dummy damage.
const CIRCLE_GAIN = /^Gains Growth equal to (\d+(?:\.\d+)?)% of the nearest Spirit Magus every 1 ?s(?:, and Growth gains Return Speed equal to Command)?$/i;
const CIRCLE_DAMAGE = /^For every (\d+(?:\.\d+)?) Growth, \+?(\d+(?:\.\d+)?)% additional damage for Spirit Magi(?:, .+)?$/i;
// Source (core audit B7; game affix 931211264: attr 3401 "inflicted status effect" additional with the Empower tag 5100311, on the
// Spirit Magi): their Empower Skill's buff (Euphoria) is stronger; read as a multiplier on every value of that buff (provisional).
const EMPOWER_EFFECT = /^Spirit Magi \+?([+-]?\d+(?:\.\d+)?)% (additional )?Empower Skill Effect$/i;
// reference data keyword Growth (hover a3edcfc8, fetched 2026-10-19): "The max Growth is 1000."
const MAX_GROWTH = 1000;
// The Stage bonuses of the reference data Growth keyword (hover a3edcfc8, fetched 2026-10-19): "At Stage 2, +30% chance for them to use
// Enhanced Skill chance. At Stage 3, their Enhanced Skills become stronger. At Stage 4, their Empower Skills become stronger. At
// Stage 5, they +50% additional damage, +10% additional Skill Area, and gain increased Movement Speed and Tracking Area." Stage 2's
// +30% matches manual rule 1001012031; Stages 3 and 4 are each skill's own "When at Stage N or higher" text (src/minion-profiles.js
// stageBonus); Stage 5's +50% additional damage is applied from the keyword. "For every 8 Growth, +1% Physique and +10% additional
// Skill Area" changes no dummy figure.
export const GROWTH_KEYWORD = Object.freeze({ stage2EnhancedChancePercent: 30, stage5AdditionalPercent: 50, source: "Growth keyword" });

/**
 * Spirit Magus Growth, Stage and Enhanced-skill chance from the build's lines (manual rules 1001012024, 1001012029, 1001012031).
 * `extraGrowth`: Growth a hero state adds (Iris – Vigilant Breeze's moon: +6 per Breeze stack; hero trait audit B6), capped with
 * the rest at the keyword's max Growth of 1000 (reference data keyword Growth, hover a3edcfc8).
 */
export function spiritMagusState(lines = [], { extraGrowth = 0 } = {}) {
  const initial = [], perGrowth = [], per100 = [], chance = [], unread = [], ultimateSpeed = [], circleGain = [], circleDamage = [], empowerEffect = [];
  let fixedChance = null;
  for (const line of lines) {
    const multiplier = line.multiplier ?? 1;
    for (const raw of String(line.text || "").split(/\r?\n/)) {
      // An Ethereal Prism core's clause carries its "[Base]" label (src/modifier-texts.js).
      const text = clean(raw).replace(/^\[[^\]]+\]\s*/, "");
      if (!text) continue;
      const entry = { source: line.source, text, origin: line.origin || "gear" };
      let match;
      if ((match = text.match(GROWTH_ULTIMATE_SPEED))) ultimateSpeed.push({ ...entry, per: number(match[1]), percent: number(match[2]) * multiplier });
      else if ((match = text.match(CIRCLE_GAIN))) circleGain.push({ ...entry, percent: number(match[1]) * multiplier });
      else if ((match = text.match(CIRCLE_DAMAGE))) circleDamage.push({ ...entry, per: number(match[1]), percent: number(match[2]) * multiplier });
      // The numbers of the Empower Skill Effect, initial Growth and Enhanced-skill chance lines come from their game recipes where placed
      // (TLI_MINION_PATH; src/recipe-minion-layers.js recipeLineValue: 931211264 attr 3401 on the Spirit Magi, 302256 field 2012080,
      // 766960 field 2012070), the text's number otherwise.
      else if ((match = text.match(EMPOWER_EFFECT))) { const read = recipeLineValue({ ...line, text }, number(match[1]), { concept: "statusEffect", bucket: match[2] ? "additional" : "increased", target: "minion" }); empowerEffect.push({ ...entry, value: read.value * multiplier, additional: read.bucket === "additional" }); }
      else if ((match = text.match(GROWTH_INITIAL))) initial.push({ ...entry, value: recipeLineValue({ ...line, text }, number(match[1]), { concept: "growthGain", target: "minion" }).value * multiplier });
      // Call of Souls (legendary audit batch 8): "Gains 5 Growth for 25 s when Minions land a Critical Strike, up to 50": the Spirit
      // Magi crit far more often than every 25 s (base Minion crit rating 150), so the cap is held (provisional).
      else if ((match = text.match(GROWTH_ON_MINION_CRIT))) initial.push({ ...entry, value: number(match[2]) * multiplier });
      else if ((match = text.match(GROWTH_PER))) perGrowth.push({ ...entry, per: number(match[1]), percent: number(match[2]) * multiplier, cap: match[3] != null ? number(match[3]) * multiplier : null });
      else if ((match = text.match(GROWTH_PER_100))) per100.push({ ...entry, percent: number(match[1]) * multiplier, speedPercent: number(match[2]) * multiplier });
      else if ((match = text.match(ENHANCED_CHANCE))) chance.push({ ...entry, value: recipeLineValue({ ...line, text }, number(match[1]), { concept: "field:moling_qianghuajineng_shiyongjilv", target: "minion" }).value * multiplier });
      else if ((match = text.match(ENHANCED_FIXED))) { fixedChance = number(match[1]); unread.push({ ...entry, read: true }); }
      else if (GROWTH_MENTION.test(text) && !/^[+-]?\d+(?:\.\d+)?% additional (?:Spirit Magus Skill|Minion) Damage$/i.test(text)) unread.push(entry);
    }
  }
  const growth = Math.min(MAX_GROWTH, 100 + sum(initial) + Math.max(0, Number(extraGrowth) || 0));
  const stage = Math.max(1, Math.min(5, Math.floor(growth / 100)));
  // Circle of Life: the player's Growth over the game record's cycle (circleOfLifeGrowth; every modeled Magus has the same Growth).
  const circleGainPercent = circleGain.length ? Math.max(...circleGain.map((line) => line.percent)) : 0;
  const playerGrowth = circleOfLifeGrowth(growth, circleGainPercent);
  const circle = circleGain.length ? circleDamage.map((line) => ({ source: line.source, text: `${line.text} (player Growth ${round(playerGrowth)}: +${circleGainPercent}% of the Magus's ${growth} every 1 s, less the return; Circle of Life)`, origin: line.origin, value: line.percent * playerGrowth / line.per })).filter((line) => line.value !== 0) : [];
  const stageChance = stage >= 2 ? GROWTH_KEYWORD.stage2EnhancedChancePercent : 0;
  const enhancedChancePercent = fixedChance != null ? fixedChance : Math.max(0, Math.min(100, stageChance + sum(chance)));
  // Per-Growth lines are linear (B1, user-approved 2026-11-12; research/iris2-traits-revived-growth-audit-2026-11-12.md): their records
  // are node 119 with no GetFloorInt (Talons of Abyss 883114, Troublemaker 561479, Sprite of Silent Vale), so Growth ÷ N, caps kept (the
  // planner's node-119 rule; node 119's runtime not traced). Before, whole steps.
  const additional = [
    ...perGrowth.map((line) => ({ source: line.source, text: `${line.text} (${growth} Growth)`, origin: line.origin, value: Math.min(line.cap ?? Infinity, line.percent * growth / line.per) })),
    ...per100.map((line) => ({ source: line.source, text: `${line.text} (${growth} Growth)`, origin: line.origin, value: line.percent * growth / 100 })),
    ...circle,
    // Stage 5 (reference data Growth keyword, hover a3edcfc8, cached in research/refdata-ss14/fetch-cache; 2026-10-19, coordinator decision):
    // "At Stage 5, they +50% additional damage, +10% additional Skill Area, and gain increased Movement Speed and Tracking Area"
    // (sourced; the manual's 1001012034 value is a placeholder). The Skill Area, Movement Speed and Tracking Area parts change no
    // dummy figure.
    ...(stage >= 5 ? [{ source: "Growth keyword", text: `+${GROWTH_KEYWORD.stage5AdditionalPercent}% additional damage (Stage 5, ${growth} Growth: Growth keyword)`, origin: "skill", value: GROWTH_KEYWORD.stage5AdditionalPercent }] : [])
  ].filter((line) => line.value !== 0);
  // Whether the "+N initial Growth" lines change anything (core audit B7, Mighty Guard): a Stage above 1, a per-Growth line, Circle of
  // Life (the player's Growth follows the Magus's).
  const initialGrowthMatters = initial.length > 0 && (stage > 1 || perGrowth.length > 0 || per100.length > 0 || (circleGain.length > 0 && circleDamage.length > 0));
  // The hero state's extra Growth (B6) changes something when it moves the Stage or a per-Growth line reads it.
  const stageWithout = Math.max(1, Math.min(5, Math.floor(Math.min(MAX_GROWTH, 100 + sum(initial)) / 100)));
  const extraGrowthMatters = extraGrowth > 0 && (stage !== stageWithout || perGrowth.length > 0 || per100.length > 0 || (circleGain.length > 0 && circleDamage.length > 0));
  const speed = per100.map((line) => ({ source: line.source, text: `${line.text} (${growth} Growth)`, origin: line.origin, value: line.speedPercent * growth / 100, additional: true, attack: true, cast: true })).filter((line) => line.value !== 0);
  return {
    growth, stage, enhancedChancePercent, fixedChance, stageChancePercent: stageChance,
    sources: { initial, chance, perGrowth, per100, ultimateSpeed, circleGain, circleDamage }, additional, speed, unread: unread.filter((line) => !line.read),
    empowerEffect: { lines: empowerEffect, factor: Math.max(0, 1 + sum(empowerEffect.filter((line) => !line.additional)) / 100) * product(empowerEffect.filter((line) => line.additional)) },
    initialGrowthMatters, extraGrowth: Math.max(0, Number(extraGrowth) || 0), extraGrowthMatters, ultimateSpeed, circle: circleGain.length ? { gainPercent: circleGainPercent, playerGrowth, applied: circle, damageLines: circleDamage } : null,
    growthRule: "Spirit Magi start at Stage 1 (100 Growth) and gain a Stage per 100 Growth up to Stage 5, max 1000 Growth (manual rule 1001012029; Growth keyword); the build's \"+N initial Growth for Spirit Magi\" lines add to the 100; Stage 5: +50% additional damage (Growth keyword)",
    chanceRule: fixedChance != null ? `the Enhanced-skill chance is fixed at ${fixedChance}% (hero trait text)` : `Stage ${stage}: ${stageChance}% base Enhanced-skill chance (manual rule 1001012031 and the Growth keyword: +30% at Stage 2; the Stage 1 base is not published and is read as 0%) + ${sum(chance)}% from lines`
  };
}

// Iris – Growing Breeze Nourishment (2026-10-12; hero trait text, src/data/heroes/base-hero-trait-levels-ss13.generated.js and
// all-hero-traits-ss13.generated.js). The base trait at every level carries: "When a Spirit Magus Skill is set as an Active
// Skill, casting the Active Skill is considered as casting the Trait Skill as well"; "Grants 4 stack(s) of Nourishment to all
// Spirit Magi when using Trait Skills. Cooldown: 5 s"; "When a Spirit Magus casts a skill, +30% chance for it to lose 1 stack
// of Nourishment"; "For every stack of Nourishment a Spirit Magus has, when it uses a skill, +8% chance for it to lose a stack
// of Nourishment"; "Nourishment: When using a skill, +30% additional damage dealt by this skill. Lasts 15 s and stacks up to
// 10 time(s)."; "100% of your Empower Skill Effect bonus is also applied to Spirit Magi's Nourishment"; a movement line. Its
// "+1 additional stack" is an Artificial Moon line (level 5 only; heroTraitStatLines stops at "Artificial Moon:"). Full Bloom
// and "do not lose / do not gain bonuses" are the Lv.60 trait Gentle Zephyr; auto-triggering the Trait Skill is the Lv.75
// trait Grow With Them; Socialite (Lv.45) adds to the per-cast loss chance.
const NOURISH = {
  activeAsTrait: /^When a Spirit Magus Skill is set as an Active Skill, casting the Active Skill is considered as casting the Trait Skill as well$/i,
  grant: /^Grants (\d+(?:\.\d+)?) stack\(s\) of Nourishment to all Spirit Magi when using Trait Skills\. Cooldown: (\d+(?:\.\d+)?) s$/i,
  extraGrant: /^Grant (\d+(?:\.\d+)?) additional stacks? of Nourishment to all Spirit Magi when casting a Trait Skill$/i,
  lose: /^When a Spirit Magus casts a skill, \+?(\d+(?:\.\d+)?)% chance for it to lose 1 stack of Nourishment$/i,
  losePerStack: /^For every stack of Nourishment a Spirit Magus has, when it uses a skill, \+?(\d+(?:\.\d+)?)% chance for it to lose a stack of Nourishment$/i,
  effect: /^Nourishment ?: When using a skill, \+(\d+(?:\.\d+)?)% additional damage dealt by this skill\. Lasts (\d+(?:\.\d+)?) s and stacks up to (\d+) time\(s\)\.?$/i,
  empowerShare: /^(\d+(?:\.\d+)?)% of your Empower Skill Effect bonus is also applied to Spirit Magi's Nourishment$/i,
  autoTrait: /^Always attempts to auto-trigger the Trait Skill, Growing Breeze$/i,
  noLossNoBonus: /^Spirit Magi do not lose Nourishment when casting non-Ultimates but do not gain Nourishment bonuses$/i,
  fullBloom: /^After gaining a total of (\d+) stacks of Nourishment ?, Spirit Magi enter Full Bloom for (\d+(?:\.\d+)?) s$/i,
  movement: /^Within \d+(?:\.\d+)? s of Spirit Magi gaining Nourishment ?, if there are no enemies within \d+ m, \+\d+(?:\.\d+)?% Movement Speed$/i
};

/** Which Nourishment line a text is (a NOURISH key), or null. */
export function nourishmentLineKind(text) {
  const line = clean(text);
  return Object.keys(NOURISH).find((key) => NOURISH[key].test(line)) || null;
}

/** Nourishment mechanics from the build's lines (Iris – Growing Breeze), or null when the build grants none. */
export function nourishmentState(lines = []) {
  const state = { stacksPerTraitCast: 0, extraStacksPerTraitCast: 0, traitCooldownSeconds: null, effectPercent: 0, durationSeconds: null, maxStacks: null, loseChancePercent: 0, losePerStackPercent: 0,
    empowerSharePercent: 0, activeAsTrait: false, autoTrait: false, noLossNoBonus: false, fullBloom: null, sources: [], readTexts: new Set() };
  for (const line of lines) {
    for (const raw of String(line.text || "").split(/\r?\n/)) {
      const text = clean(raw);
      if (!text) continue;
      const read = (key, extra = {}) => { state.sources.push({ source: line.source, text, origin: line.origin || "gear", key, ...extra }); state.readTexts.add(text); };
      let match;
      if (NOURISH.activeAsTrait.test(text)) { state.activeAsTrait = true; read("activeAsTrait"); }
      else if ((match = text.match(NOURISH.grant))) { state.stacksPerTraitCast += number(match[1]); state.traitCooldownSeconds = Math.max(state.traitCooldownSeconds ?? 0, number(match[2])); read("grant"); }
      else if ((match = text.match(NOURISH.extraGrant))) { state.extraStacksPerTraitCast += number(match[1]); read("extraGrant"); }
      else if ((match = text.match(NOURISH.lose))) { state.loseChancePercent += number(match[1]); read("lose"); }
      else if ((match = text.match(NOURISH.losePerStack))) { state.losePerStackPercent += number(match[1]); read("losePerStack"); }
      else if ((match = text.match(NOURISH.effect))) { state.effectPercent = Math.max(state.effectPercent, number(match[1])); state.durationSeconds = number(match[2]); state.maxStacks = Math.max(state.maxStacks ?? 0, number(match[3])); read("effect"); }
      else if ((match = text.match(NOURISH.empowerShare))) { state.empowerSharePercent += number(match[1]); read("empowerShare"); }
      else if (NOURISH.autoTrait.test(text)) { state.autoTrait = true; read("autoTrait"); }
      else if (NOURISH.noLossNoBonus.test(text)) { state.noLossNoBonus = true; read("noLossNoBonus"); }
      else if ((match = text.match(NOURISH.fullBloom))) { state.fullBloom = { totalStacks: number(match[1]), durationSeconds: number(match[2]), source: line.source }; read("fullBloom"); }
      else if (NOURISH.movement.test(text)) read("movement", { noDpsEffect: true });
    }
  }
  if (!(state.stacksPerTraitCast > 0) || !(state.effectPercent > 0)) return null;
  return state;
}

// An Empower Skill buff with every value × `factor` (Spirit Magi Empower Skill Effect; core audit B7). Durations stay.
function scaleBuff(buff, factor, lines = []) {
  const scaled = { ...buff, empowerEffectFactor: factor, source: `${buff.source || "Empower Skill buff"} × ${round(factor)} Empower Skill Effect (${lines.map((line) => line.source).join(", ")})` };
  // A value its record writes with no GetEffectScale stays as written (`additionalFixed`; F3 2026-11-30: Thundercloud Surge's Stage 4 "+25%
  // additional damage", affix 659749 row 2 = p1, while its speed row 350871 takes the scale).
  for (const key of ["additionalPercent", "critRating", "critRatingPercent", "critDamagePercent", "attackSpeedAdditionalPercent"]) if (buff[key] && !(key === "additionalPercent" && buff.additionalFixed)) scaled[key] = buff[key] * factor;
  if (buff.nextUses) scaled.nextUses = buff.nextUses.map((value) => value * factor);
  return scaled;
}

const typeApplies = (lineType, componentTypes) => !lineType || (lineType === "Elemental" ? componentTypes.some((type) => ELEMENTAL.includes(type)) : componentTypes.includes(lineType));

// Combine the self buffs active at a moment for one skill: additional factors multiply (typed buffs only for their types),
// crit rating / crit rating % / crit damage add, attack-speed additional multiplies.
function combineBuffs(active, skillType, skill = null) {
  const combined = { additionalFactor: 1, critRating: 0, critRatingPercent: 0, critDamagePercent: 0, attackSpeedAdditionalFactor: 1, enhancedExtraHits: 0, enhancedAdditionalPercent: 0, labels: [] };
  for (const buff of active) {
    // Census batch 6 (src/minion-sentry-batch6.js): a buff for named skills only (Pummel's Overpower buff) and a tag-scoped damage part
    // (Impaling Thrust's "+40% additional Area Damage"); a Magus's Empower buff can add Enhanced-skill hits (Withering Payback's spike,
    // Heavy Arrow's projectile).
    if (buff.skills && skill && !buff.skills.includes(skill.name)) continue;
    const tagged = !buff.skillTags || Boolean(skill && buff.skillTags.some((tag) => (skill.tags || []).includes(tag)));
    if (buff.additionalPercent && tagged && (!buff.types || buff.types.includes(skillType))) combined.additionalFactor *= 1 + buff.additionalPercent / 100;
    combined.enhancedExtraHits += buff.enhancedExtraHits || 0;
    combined.enhancedAdditionalPercent += buff.enhancedAdditionalPercent || 0;
    // A support's "+X% additional damage while the Empower Skill lasts" joined to the buff (all damage types; condition-unread batch 3).
    if (buff.extraAdditionalFactor) combined.additionalFactor *= buff.extraAdditionalFactor;
    // A buff's scoped parts, each its own additional factor (Withering Payback's "+50% additional Ultimate Damage" at Stage 4+; G5 2026-11-12).
    for (const part of buff.parts || []) if (part.additionalPercent && (!part.skillTags || Boolean(skill && part.skillTags.some((tag) => (skill.tags || []).includes(tag)))) && (!part.types || part.types.includes(skillType))) combined.additionalFactor *= 1 + part.additionalPercent / 100;
    combined.critRating += buff.critRating || 0;
    combined.critRatingPercent += buff.critRatingPercent || 0;
    combined.critDamagePercent += buff.critDamagePercent || 0;
    if (buff.attackSpeedAdditionalPercent) combined.attackSpeedAdditionalFactor *= 1 + buff.attackSpeedAdditionalPercent / 100;
    combined.labels.push(buff.skill || buff.source || "buff");
  }
  return combined;
}

/**
 * Model one Minion source against the dummy.
 * @param {object} p
 * @param {object} p.profile MINION_PROFILES entry
 * @param {number} p.level summon-skill level (effective)
 * @param {object[]} p.modifierTexts flattened build lines (planner.modifierTexts)
 * @param {object[]} p.traitLines hero trait lines (src/character-stats.js heroTraitStatLines)
 * @param {object} p.target { resistancePercent: { Fire, Cold, Lightning, Erosion }, armourPercent, nonPhysicalArmourPercent }
 * @param {number} p.timelineSeconds how far the hit schedule is generated (dummy recount timeline)
 * @param {{ setupKey, name }[]} p.setups the catalog setups that activate this Minion
 * @param {"cooldown"|"summon"|"none"} p.traitSkill Trait Skill casts for Nourishment (Iris – Growing Breeze): "cooldown" =
 *   pressed whenever off cooldown from the summon cast on (best case; also forced by an auto-trigger trait), "summon" = only
 *   the summon cast counts (the trait's "casting the Active Skill is considered as casting the Trait Skill"; open whether the
 *   Magus it creates receives the stacks), "none" = never.
 * @param {object|null} p.heroTraits Moto / Iris trait inputs for this Minion (hero trait audit B6; src/moto-iris-traits.js, built
 *   by src/planner.js minionHeroTraits): { readTexts, layers (static Minion layers: Overload, Nourishing Spring Rain's Growth,
 *   Unstoppable Wave …), overloadCycle, extraCount, nourish (Growing Breeze extras), troopNourish, vigilant, selfDestruct, magiCount }.
 * @param {{ ownerField: number }|null} p.frostbite the summoner's Frostbite Rating field (10 + its Max Frostbite Rating lines), which the
 *   Frost Magus's summon shares (src/minion-frostbite.js); default 10. Read only by a Minion whose skills inflict Frostbite.
 */
// Bond from 0 (user decision 2026-11-30): the windows and the 60 s recount read the cycle whose Bond stacks build from 0 while a Minion is
// out; the sustained figure keeps the max stacks, read from the cycle that holds them from the start (a deterministic 60 s steady sample is
// phase-sensitive to the opening's slower uses, so its steady figures come from the full-stack run).
export function calculateMinion(input = {}) {
  const result = calculateMinionOnce(input);
  if (!result?.cycle?.bond || result.cycle.bond.prebuilt) return result;
  const full = calculateMinionOnce({ ...input, bondFull: true });
  if (!full) return result;
  const fullSkill = new Map((full.skills || []).map((item) => [item.name, item]));
  return {
    ...result,
    skills: (result.skills || []).map((item) => fullSkill.has(item.name) ? { ...item, steadyDps: fullSkill.get(item.name).steadyDps, steadyUsesPerSecond: fullSkill.get(item.name).steadyUsesPerSecond, buffedShare: fullSkill.get(item.name).buffedShare } : item),
    combat: { ...result.combat, dps: full.combat.dps, perMinionDps: full.combat.perMinionDps },
    ...(result.magus?.nourishment && full.magus?.nourishment ? { magus: { ...result.magus, nourishment: { ...result.magus.nourishment, steadyAverageStacks: full.magus.nourishment.steadyAverageStacks, steadyFactor: full.magus.nourishment.steadyFactor } } } : {}),
    modeled: full.modeled
  };
}

function calculateMinionOnce({ profile, level = 20, modifierTexts = [], traitLines = [], target = {}, timelineSeconds = 60, setups = [], windows = [5, 20], extraTaken = [], traitSkill = "cooldown", extraCritOnly = [], handledTexts = null, extraLines = [], bond = null, summonCastSpeed = null, heroTraits = null, prebuilt = true, troopMaxMinions = true, moduleMaxMinions = true, targetLife = true, batch6 = null, extraMinions = null, frostbite = null, lifeLines = [], statPool = null, statReader = null, bondFull = false } = {}) {
  const resolved = typeof profile === "string" ? MINION_PROFILES[profile] : profile;
  if (!resolved) return null;
  const capped = Math.max(1, Math.min(MINION_BASE_DAMAGE_FROZEN_LEVEL, Math.floor(level || 20)));
  const effectiveLevel = Math.max(1, Math.floor(level || 20));
  const baseDamage = minionBaseDamage(effectiveLevel);
  const levelFactor = skillLevelDamageMultiplier(effectiveLevel);
  const notes = [...(resolved.notes || [])];
  const warnings = [];
  const assumptions = [];
  const isSpiritMagus = resolved.family === "spirit-magus";

  // Minion lines from the build and the hero's traits; other Minion-mentioning lines are listed as not read.
  const lines = { conversion: [], tripleDamage: [], onlyType: [], increased: [], additional: [], speed: [], critRating: [], critDamage: [], penetration: [], armourPenetration: [], added: [], unread: [], support: [], maxDamage: [], minDamage: [], multistrikeChance: [], multistrikeIncrement: [], multistrikeIncrementAdditional: [], doubleDamage: [], lucky: [], damageToLife: [], cooldownRecovery: [], inactive: [], critOnly: [], numbedEffect: [], ailmentDuration: [] };
  // Conditional lines the shared resolver reads (src/line-effects.js: an active one reaches this model as a derived plain line, an
  // inactive one keeps its reason on the badge) are not "unread" here, nor are the originals of derived copies (core audit B7).
  const handled = new Set([...[...(handledTexts || [])].map(clean), ...modifierTexts.filter((line) => line.derivedFrom).map((line) => clean(line.derivedFrom)), ...[...(bond?.readTexts || [])].map(clean), ...[...(heroTraits?.readTexts || [])].map(clean)]);
  // Each line's Minion writes from its game recipe where placed (TLI_MINION_PATH, src/recipe-minion-layers.js; research §16), the text
  // reader's one reading otherwise. A line with no reading is listed as not applied by the same rule in both modes.
  const resolvedInto = resolvedIntoSet(modifierTexts);
  for (const line of [...modifierTexts, ...traitLines]) {
    const textParsed = classifyMinionLine(line.text);
    const reading = minionLineReading(line, textParsed, { resolvedInto });
    const entry = { source: line.source, text: clean(line.text), origin: line.origin || "gear" };
    const multiplier = line.multiplier ?? 1;
    if (!reading.parsed.length) { if (/\bMinions?\b/i.test(line.text) && !handled.has(clean(line.text)) && !isVerdantOriginLine(line.text) &&!/Minion Max Life|Minion Movement|Minion Life|Minion Energy Shield|Minion Armou?r|Minion Evasion|Skill Area for Minions|Duration for Minions|avoid damage|Aggressiveness|Max Minion|Minion Quantity|Summonable|Minion Damage per stack of any Blessing/i.test(line.text)) lines.unread.push(entry); continue; }
    for (const parsed of reading.parsed) {
      if (!lines[parsed.kind]) continue;
      if (parsed.spiritMagus && !isSpiritMagus) continue;
      if (parsed.troop && !TROOP_FAMILY.has(resolved.family)) continue;
      if (parsed.kind === "added") lines.added.push({ ...entry, type: parsed.type, min: parsed.min * multiplier, max: parsed.max * multiplier, ...(parsed.recipe ? { recipe: parsed.recipe } : {}) });
      else if (parsed.kind === "penetration") lines.penetration.push({ ...entry, value: parsed.value * multiplier, types: parsed.types, ...(parsed.recipe ? { recipe: parsed.recipe } : {}) });
      else lines[parsed.kind].push({ ...entry, ...parsed, value: parsed.value * multiplier });
    }
  }
  // Supports on the setups that summon this Minion (manual rule 1001011821: Minions take only lines that name Minions). Each
  // line is its own multiplier; when several setups of the same Minion carry the same support, it counts once (its
  // highest value; provisional: which setup summoned the Minion is not tracked).
  const supportLines = new Map();
  // Conditional Minion support lines (condition-unread batch 3; src/support-effects.js CENSUS_SUPPORT_RULES): settled below from this
  // Minion's state (minionCensusLine), one per support (its highest value).
  const censusClauses = new Map();
  // Census batch 6 (src/minion-sentry-batch6.js): settled below from this Minion's state (minionBatch6Plan).
  const batch6Raw = [];
  // The summon's other supports on its Minion skills (2026-10-28; below).
  const summonSupportLines = new Map();
  for (const setup of setups) {
    for (const clause of supportEffectsFor(setup, { engine: "minion" }).clauses.filter((item) => item.family === "minion")) {
      if (clause.batch6) { if (!clause.neutral && !clause.notModeled) batch6Raw.push(clause); continue; }
      if (clause.census) { const key = `${clause.support}|${clause.baseText}`; if (!censusClauses.has(key) || (censusClauses.get(key).value ?? 0) < (clause.value ?? 0)) censusClauses.set(key, clause); continue; }
      const parsed = classifyMinionLine(clause.text);
      if (!parsed || parsed.kind === "added" || parsed.kind === "penetration" || (parsed.spiritMagus && !isSpiritMagus)) { if (!parsed) lines.unread.push({ source: clause.source, text: clean(clause.text), origin: "support" }); continue; }
      if (!parsed.value) continue;
      const key = `${clause.support}|${clause.origin}|${parsed.kind}|${clause.baseText}`;
      const entry = { source: clause.source, text: `${clean(clause.text)}${clause.origin === "star" ? ` (${clause.stars ?? "?"}★ star bonus)` : clause.origin === "leveled" ? ` (Lv.${clause.level})` : clause.origin === "roll" ? ` (T${clause.tier ?? "?"} roll)` : ""}`, origin: "support", ...parsed, value: parsed.value };
      if (!supportLines.has(key) || supportLines.get(key).value < entry.value) supportLines.set(key, entry);
    }
    // A support on the summon reaches its Minion skills (2026-10-28, src/summon-support-minion.js; eligibility user-confirmed, the
    // calculation reading provisional, open question summon-support-minion-tags): Added Fire Damage, Multistrike, Critical Strike Rating
    // Increase, "+X% additional damage for the supported skill", … Each line once per support (its highest value), as above.
    for (const clause of supportEffectsFor(setup, { engine: "minion" }).clauses.filter((item) => item.family !== "minion" && !item.batch6)) {
      const reading = summonSupportReading(clause, { minionProfile: resolved, tags: new Set(setup.tags || []) });
      if (!["In calc", "Provisional"].includes(reading.status)) continue;
      const suffix = clause.origin === "star" ? ` (${clause.stars ?? "?"}★ star bonus)` : clause.origin === "leveled" ? ` (Lv.${clause.level})` : clause.origin === "roll" ? ` (T${clause.tier ?? "?"} roll)` : "";
      reading.lines.forEach((line, index) => {
        const key = `summon|${clause.support}|${clause.origin}|${line.kind}|${clause.baseText}|${index}`;
        const size = line.kind === "added" ? (line.min + line.max) / 2 : Math.abs(line.value);
        const entry = { source: clause.source, text: `${clean(clause.text)}${suffix} (the summon's support on its Minion skills; provisional)`, origin: "support", summonSupport: true, ...line };
        if (!summonSupportLines.has(key) || summonSupportLines.get(key).size < size) summonSupportLines.set(key, { entry, size });
      });
    }
  }
  for (const entry of supportLines.values()) lines[entry.kind].push(entry);
  for (const { entry } of summonSupportLines.values()) if (lines[entry.kind]) lines[entry.kind].push(entry);
  lines.support = [...supportLines.values(), ...[...summonSupportLines.values()].map(({ entry }) => entry)];
  // The summon's Ailment Duration on the ailments its Minions inflict (src/summon-support-minion.js; provisional, open question
  // summon-support-ailment-duration): the type's base duration × (1 + Σ increased) × Π (1 + additional), floored at 0. 1 with no line.
  const ailmentDurationFactor = (ailment) => {
    const own = lines.ailmentDuration.filter((line) => line.ailment === "all" || line.ailment === String(ailment).toLowerCase());
    if (!own.length) return 1;
    const increased = own.filter((line) => !line.additional).reduce((total, line) => total + line.value, 0);
    return Math.max(0, 1 + increased / 100) * own.filter((line) => line.additional).reduce((total, line) => total * Math.max(0, 1 + line.value / 100), 1);
  };
  // Module affixes (Programs / Protocols on the module's summon setup, src/module-protocols.js, 2026-10-28): "… for Minions summoned
  // by this skill" reaches this Minion only; Ailment Protocol's (1 + X%)^types reads the dummy's ailment types.
  for (const entry of moduleMinionEntries(setups, { classify: classifyMinionLine, enemyAilments: batch6?.enemyAilments || [], profile: resolved })) if (lines[entry.kind]) lines[entry.kind].push(entry);
  for (const line of lines.unread) warnings.push(`${line.source}: "${line.text}" names Minions but is not read by the Minion damage model (conditional or unmodeled).`);
  // Planner-resolved Minion layers (core audit B7: Commander's Gambit's Blessings on the Minions, Bond): { kind, value, … } entries.
  for (const line of extraLines) if (lines[line.kind]) lines[line.kind].push({ origin: "derived", ...line });
  // Bond (core audit B7, src/minion-cores.js bondState): its full-stack layers join the Minion lines (own buffs pre-built); with
  // prebuiltSelfBuffs off the cycle scales each use by the stacks held at that moment (bondRamp below).
  const bondActive = Boolean(bond?.canObtain && bond.maxStacks > 0);
  if (bondActive) for (const line of bond.layersAt(bond.maxStacks)) if (lines[line.kind]) lines[line.kind].push({ origin: "derived", ...line });
  // Moto / Iris trait layers resolved for this Minion (hero trait audit B6): Overload, Nourishing Spring Rain's Growth bonus, ….
  for (const line of heroTraits?.layers || []) if (lines[line.kind]) lines[line.kind].push({ origin: "derived", heroTrait: true, ...line });
  // "Minions deal X% additional damage to Life" (field 2010024 on the Minions): every copy adds into one field, one 1 + Σ additional term
  // on every Minion hit (the player's rule, src/damage-to-life.js; user decision 2026-10-25, research §16). The combat condition
  // "Damage reaches target Life" off leaves it out.
  if (lines.damageToLife.length && !targetLife) { lines.inactive.push(...lines.damageToLife.map((line) => ({ ...line, reason: "damage reaching target Life is turned off" }))); lines.damageToLife = []; }
  if (lines.damageToLife.length) {
    const total = sum(lines.damageToLife);
    lines.additional.push({ origin: "derived", damageToLife: true, value: total, source: "Minions: additional damage applied to Life (one term)", text: `+${round(total)}% additional Minion damage applied to Life: ${lines.damageToLife.map((line) => `${line.source} ${round(line.value)}%`).join(" + ")} (one game field, 2010024: every copy adds)`, parts: lines.damageToLife.map((line) => ({ source: line.source, text: line.text, value: line.value })) });
  }

  // Spirit Magus Growth / Stage / Enhanced chance; Growth-based additional and speed lines join the Minion layers.
  const magusTexts = [...modifierTexts, ...traitLines];
  // Iris – Vigilant Breeze (hero trait audit B6, Q-H13 recommended reading, provisional): a Merged Magus holds Breeze at its max
  // (10 + Breeze's Whisper + Warmest Vigilance + Blowing Breeze where their sources fire), each stack +16% additional damage (keyword
  // Breeze), and the moon's Growth per stack joins its Growth (Stage, per-Growth lines, Merging Stream).
  const vigilant = isSpiritMagus && heroTraits?.vigilant?.held && heroTraits.vigilant.merged ? heroTraits.vigilant : null;
  const breeze = vigilant ? vigilantBreezeMax(vigilant, { chanceAt: (extraGrowth) => spiritMagusState(magusTexts, { extraGrowth }).enhancedChancePercent }) : null;
  // Census batch 6: Savage Growth's buff, time-averaged into the Magus's Growth (src/minion-sentry-batch6.js minionBatch6Early).
  const batch6Clauses = dedupeBatch6Clauses(batch6Raw);
  const batch6Basic = resolved.skills.find((item) => item.role === "basic" && item.timing) || null;
  const batch6Early = minionBatch6Early({ profile: resolved, clauses: batch6Clauses, basicUseSeconds: batch6Basic?.timing?.useTime ?? 0.8 });
  const magus = isSpiritMagus ? spiritMagusState(magusTexts, { extraGrowth: (breeze?.extraGrowth || 0) + batch6Early.extraGrowth }) : null;
  if (batch6Early.savage) assumptions.push({ id: `savageGrowth:${resolved.key}`, value: batch6Early.extraGrowth, text: `${resolved.minion}: ${batch6Early.savage.text}.` });
  // Nourishment (Iris – Growing Breeze): Spirit Magi, and Synthetic Troop / Module Minions with the revived Nourishing Spring Rain
  // (hero trait audit B6: "Nourishment can be applied to Synthetic Troop Minions"; their loss chance is the Magi's, lowered by
  // 2% per 1% of the Magi's Enhanced-skill chance; provisional).
  const troopNourish = heroTraits?.troopNourish && TROOP_FAMILY.has(resolved.family) ? heroTraits.troopNourish : null;
  const nourish = isSpiritMagus || troopNourish ? nourishmentState(magusTexts) : null;
  if (magus) {
    lines.additional.push(...magus.additional.map((line) => ({ ...line, kind: "additional" })));
    lines.speed.push(...magus.speed.map((line) => ({ ...line, kind: "speed" })));
    for (const line of magus.unread.filter((item) => !nourish?.readTexts.has(item.text) && !handled.has(clean(item.text)))) warnings.push(`${line.source}: "${line.text}" is a Spirit Magus line the Minion model does not read (Nourishment, Full Bloom, conditional Growth).`);
    assumptions.push({ id: `magusStage:${resolved.key}`, value: magus.stage, text: `${resolved.minion} Stage ${magus.stage} (${magus.growth} Growth: ${magus.growthRule}).` });
    assumptions.push({ id: `magusEnhancedChance:${resolved.key}`, value: magus.enhancedChancePercent, text: `${resolved.minion} Enhanced-skill chance ${round(magus.enhancedChancePercent)}% (${magus.chanceRule}).` });
    if (magus.empowerEffect.factor !== 1) assumptions.push({ id: `magusEmpowerEffect:${resolved.key}`, value: round(magus.empowerEffect.factor), text: `${resolved.minion} Empower Skill Effect ×${round(magus.empowerEffect.factor)} (${magus.empowerEffect.lines.map((line) => line.text).join(", ")}): every value of its Empower Skill's buff is scaled (game affix 931211264; provisional reading).` });
    if (magus.circle) assumptions.push({ id: `circleOfLifeGrowth:${resolved.key}`, value: round(magus.circle.playerGrowth), text: `Circle of Life: your Growth averages ${round(magus.circle.playerGrowth)}: +${magus.circle.gainPercent}% of the ${resolved.minion}'s ${magus.growth} Growth every 1 s, less 7% + 1.3 every 0.09 s (game record 875331904).` });
  }
  const stage = magus?.stage ?? 1;
  // Conditional Minion support lines (condition-unread batch 3): Growth from the Magus state; the Empower Skill buff and Self-Destruct
  // Protocol parts join those effects below; the planner-settled ones (Command, a Frozen dummy, the summoner's hits) as resolved.
  const censusSupport = { empowerBuff: [], selfDestruct: [] };
  for (const clause of censusClauses.values()) {
    const entry = { source: clause.source, origin: "support", kind: "additional" };
    // Growth, the Empower Skill buff and Self-Destruct are this Minion's own state: read whether or not the planner resolved the clause.
    const scale = clause.minionScale || { minionGrowth: "growth", minionEmpowerBuff: "empowerBuff", selfDestructCentre: "selfDestruct" }[clause.condition] || null;
    if (scale === "growth") {
      if (!magus) { lines.inactive.push({ ...entry, text: clean(clause.text), value: 0, reason: `the ${resolved.minion} has no Growth (only Spirit Magi have Growth)` }); continue; }
      const steps = Math.floor(magus.growth / (clause.every || 1) + 1e-9);
      const value = round(clause.value * steps);
      if (value) lines.additional.push({ ...entry, value, text: `${clean(clause.text)} (${magus.growth} Growth: ${steps} × ${clause.value}%; game recipe ${clause.recipe})` });
    } else if (scale === "empowerBuff" || scale === "selfDestruct") censusSupport[scale].push({ source: clause.source, text: clean(clause.text), value: clause.value });
    // A line on one named Minion skill (census batch 4: Grim Phantom's Spur / Glare) reaches that skill's hits only.
    else if (clause.active && clause.appliedValue) lines.additional.push({ ...entry, value: clause.appliedValue, text: `${clean(clause.text)} — ${clause.conditionText}`, ...(clause.minionSkill ? { skillName: clause.minionSkill } : {}) });
    else lines.inactive.push({ ...entry, text: clean(clause.text), value: 0, reason: clause.conditionText || "condition not held" });
  }
  // Census batch 6 (src/minion-sentry-batch6.js): the support clauses' plan for this Minion (its Stage, the planner's batch-6 context).
  const batch6Plan = minionBatch6Plan({ profile: resolved, clauses: batch6Clauses, context: batch6, modifierTexts, stage, magus: isSpiritMagus });
  for (const key of ["additional", "critRating", "speed", "cooldownRecovery"]) lines[key].push(...batch6Plan.lines[key].map((line) => ({ origin: "support", batch6: true, ...line })));
  lines.inactive.push(...batch6Plan.inactive);
  censusSupport.empowerBuff.push(...batch6Plan.empowerBuffAdditional);
  if (magus && (batch6Plan.enhancedChanceDelta || batch6Plan.enhancedChanceFixed != null)) {
    const before = magus.enhancedChancePercent;
    magus.enhancedChancePercent = batch6Plan.enhancedChanceFixed != null ? batch6Plan.enhancedChanceFixed : Math.max(0, Math.min(100, magus.fixedChance != null ? magus.fixedChance : before + batch6Plan.enhancedChanceDelta));
    assumptions.push({ id: `magusEnhancedChanceBatch6:${resolved.key}`, value: magus.enhancedChancePercent, text: `${resolved.minion} Enhanced-skill chance ${round(before)}% → ${round(magus.enhancedChancePercent)}% (${batch6Plan.enhancedChanceFixed != null ? "only Base Skills: Summon Erosion Magus: Wicked" : `+${batch6Plan.enhancedChanceDelta}% from Harvest Time's Stage line`}; src/minion-sentry-batch6.js).` });
  }
  notes.push(...batch6Plan.notes);
  // Vigilant layers (B6): Breeze on the Merged Magus; Happiest Reunion's +X% additional (multiplies) per Spirit Magus in the map.
  const heroTraitState = {};
  if (breeze) {
    const value = KEYWORDS.breeze.perStackPercent * breeze.max;
    lines.additional.push({ origin: "derived", heroTrait: true, kind: "additional", value, source: `Breeze (Vigilant Breeze; ${KEYWORDS.breeze.source})`, text: `+${value}% additional damage (Breeze: ${breeze.max} stacks × ${KEYWORDS.breeze.perStackPercent}%, held at its max: Q-H13)` });
    if (vigilant.reunion) {
      const magi = Math.max(1, vigilant.magiCount || 1);
      const reunion = ((1 + vigilant.reunion.perMagusPercent / 100) ** magi - 1) * 100;
      lines.additional.push({ origin: "derived", heroTrait: true, kind: "additional", value: round(reunion), source: "Happiest Reunion (Vigilant state)", text: `+${round(reunion)}% additional damage (Happiest Reunion: +${vigilant.reunion.perMagusPercent}% (multiplies) × ${magi} Spirit Magi)` });
    }
    heroTraitState.vigilant = { merged: true, breeze, reunionMagi: vigilant.reunion ? Math.max(1, vigilant.magiCount || 1) : 0, growth: magus?.growth ?? null, extraGrowthMatters: Boolean(magus?.extraGrowthMatters) };
    assumptions.push({ id: `vigilant:${resolved.key}`, value: breeze.max, text: `${resolved.minion} is Merged in the Vigilant state (held, best case: switch "Vigilant held"; Q-H13, provisional): Breeze at its max ${breeze.max} (${breeze.base} + Warmest Vigilance ${breeze.warmest} + Breeze's Whisper ${breeze.whisper} + Blowing Breeze ${breeze.blowing}; Reconjuring breaks ignored)${breeze.extraGrowth ? `, +${breeze.extraGrowth} Growth from the moon (Stage ${stage})` : ""}.` });
  } else if (isSpiritMagus && heroTraits?.vigilant) heroTraitState.vigilant = { merged: false, reason: !heroTraits.vigilant.held ? "the Vigilant state is switched off" : "another Spirit Magus is the Merged one (best case)" };
  // Merging Stream (B6): the build's Origins on every Spirit Magus, each × (1 + X% per 2 Growth received).
  if (isSpiritMagus && heroTraits?.merging) {
    const merging = heroTraits.merging;
    const received = merging.perGrowth > 0 ? merging.percent * Math.floor((magus?.growth ?? 100) / merging.perGrowth + 1e-9) : 0;
    const factor = 1 + received / 100;
    const applied = [];
    for (const origin of merging.origins || []) {
      const source = `${origin.source}${received ? `, ×${round(factor)} received (${round(received)}% from ${magus?.growth ?? 100} Growth)` : ""}`;
      if (origin.damage) { lines.additional.push({ origin: "derived", heroTrait: true, kind: "additional", value: round(origin.damage * factor), source, text: `+${round(origin.damage * factor)}% additional damage (Origin of ${origin.magus} on the Spirit Magi: Merging Stream)` }); applied.push(origin.magus); }
      if (origin.speed) lines.speed.push({ origin: "derived", heroTrait: true, kind: "speed", value: round(origin.speed * factor), additional: true, attack: true, cast: true, source, text: `+${round(origin.speed * factor)}% additional Attack and Cast Speed (Origin of ${origin.magus}: Merging Stream)` });
      if (origin.critRating) { lines.critRating.push({ origin: "derived", heroTrait: true, kind: "critRating", value: round(origin.critRating * factor), flat: true, source, text: `+${round(origin.critRating * factor)} Critical Strike Rating (Origin of ${origin.magus}: Merging Stream)` }); applied.push(origin.magus); }
    }
    heroTraitState.merging = { receivedPercent: round(received), growth: magus?.growth ?? 100, applied: [...new Set(applied)], origins: (merging.origins || []).map((origin) => origin.magus) };
  }

  // Rally ("Synthetic Troop Minions summoned at a time +N"): each cast (or automatic summon) brings N more, up to the skill's max
  // quantity (user-supplied 2026-10-19, Google AI Mode answer, not tested in game). With own buffs pre-built the max is out from
  // the start, so Rally only speeds the cold-start ramp, or adds N with "troopMaxMinions" off.
  const rallyLines = TROOP_FAMILY.has(resolved.family) ? modifierTexts.flatMap((line) => { const match = clean(line.text).match(/^Synthetic Troop Minions summoned at a time \+?(\d+)$/i); return match ? [{ source: line.source, value: Number(match[1]) * (line.multiplier ?? 1) }] : []; }) : [];
  const rallyExtra = rallyLines.reduce((total, line) => total + line.value, 0);
  // Socialite (Iris – Growing Breeze, B6): +N Max Summonable Spirit Magi for this Magus skill, within the map cap (planner).
  const heroExtraCount = Math.max(0, Math.floor(Number(heroTraits?.extraCount) || 0));
  // Synthetic Troop Minions (modules: user-supplied 2026-10-21, Google AI Mode answer, not an in-game test; Synthetic Troop summons:
  // user decision 2026-10-21, same rules). Base max: a module 4 (reference data SS14 Module pages agree); a Synthetic Troop summon its text's
  // "This skill summons up to N Minions" at its level (Machine Guard, Spider Tank 4; Grim Phantom 2 / 3 / 4 by level). No Minion
  // has a duration (the skill stops summoning at its max), so the sustained figure holds the max (best case). One per cast (+ Rally);
  // Grim Phantom summons one every 1 s by itself. "Max Synthetic Troop Quantity +N" raises the max; "The Max Minion Quantity for
  // each Synthetic Troop Skill is N" and "The number of Max Synthetic Troops In Map is fixed at N" cap it. The combat condition
  // "troopMaxMinions" (saved "moduleMaxMinions" still read) off reads one Minion per summon (+ Rally); the Huge Ember Lv.20 reference
  // run had one out.
  const lineValues = (pattern, scaled = false) => modifierTexts.flatMap((line) => { const match = clean(line.text).match(pattern); return match ? [{ source: line.source, text: clean(line.text), value: Number(match[1]) * (scaled ? (line.multiplier ?? 1) : 1) }] : []; });
  const troopCount = TROOP_FAMILY.has(resolved.family) ? (() => {
    const perCast = 1 + rallyExtra;
    if (!(troopMaxMinions && moduleMaxMinions)) return { max: perCast, perCast, base: perCast, raise: [], caps: [], off: true };
    const base = resolved.family === "module" ? (resolved.count?.max ?? 1) : (resolved.count?.at(effectiveLevel) ?? 1);
    const raise = modifierTexts.flatMap((line) => { const match = clean(line.text).match(TROOP_RAISE); return match ? [{ source: line.source, text: clean(line.text), value: Number(match[1] ?? match[2]) * (line.multiplier ?? 1) }] : []; });
    const caps = [...lineValues(/^The Max Minion Quantity for each Synthetic Troop Skill is (\d+)\b/i), ...lineValues(/^The number of Max Synthetic Troops In Map is fixed at (\d+)$/i)];
    const capped = Math.max(1, Math.min(base + sum(raise), ...caps.map((line) => line.value)));
    // Mechanical Modification (game affix 101070083, once): "Halve the max number of Synthetic Troop Minions that can be summoned by you,
    // rounding up to at least 1" (census batch 6).
    const halved = batch6Plan.troop.halve ? Math.max(1, Math.ceil(capped / 2)) : capped;
    return { max: halved, perCast, base, raise, caps, off: false, ...(batch6Plan.troop.halve ? { halvedBy: batch6Plan.troop.halve, beforeHalving: capped } : {}) };
  })() : null;
  // "+N to Max Summonable Minions for the supported skill" (Elemental Duo, record 200000390: node 108 field 2006100 on the supported skill;
  // G3 2026-11-12): N more of this Spirit Magus, within the map cap the planner settles across the Magus skills (`extraMinions`).
  const supportExtraCount = troopCount ? 0 : Math.max(0, Math.floor(Number(extraMinions?.count) || 0));
  const count = troopCount ? troopCount.max : (resolved.count?.at(effectiveLevel) ?? 1) + rallyExtra + heroExtraCount + supportExtraCount;
  if (supportExtraCount) assumptions.push({ id: `magusSummonable:${resolved.key}`, value: count, text: `${resolved.summon}: ${count} × ${resolved.minion} out (+${supportExtraCount} from ${(extraMinions.sources || []).join(", ") || "Max Summonable Minions"}: "+N to Max Summonable Minions for the supported skill", record 200000390, within the map cap of one per Magus skill + the "Max Spirit Magi In Map" lines; provisional).` });
  if (heroExtraCount) { heroTraitState.extraCount = heroExtraCount; assumptions.push({ id: `magusCount:${resolved.key}`, value: count, text: `${resolved.summon}: ${count} Spirit Magi (${heroTraits.extraCountSource || "Socialite"}: +${heroExtraCount} Max Summonable Spirit Magi within the map cap; provisional).` }); }
  if (troopCount) assumptions.push({ id: `minionCount:${resolved.key}`, value: count, text: `${resolved.summon}: ${count} ${resolved.minion}${count === 1 ? "" : "s"} out${troopCount.off ? ` (combat condition "troopMaxMinions" off: one per summon${rallyExtra ? ` + ${rallyExtra} (Rally)` : ""})` : ` (base ${troopCount.base}: ${resolved.count?.source}${troopCount.raise.length ? `; + ${sum(troopCount.raise)} from ${troopCount.raise.map((line) => line.source).join(", ")}` : ""}${troopCount.caps.length ? `; capped at ${Math.min(...troopCount.caps.map((line) => line.value))} by ${troopCount.caps.map((line) => line.source).join(", ")}` : ""}${troopCount.halvedBy ? `; halved from ${troopCount.beforeHalving} (rounding up) by ${troopCount.halvedBy}: "Halve the max number of Synthetic Troop Minions that can be summoned by you" (game affix 101070083)` : ""}; ${troopCount.perCast} per ${resolved.autoSummonSeconds ? `automatic summon (every ${resolved.autoSummonSeconds} s)` : "cast"}${rallyExtra ? " with Rally" : ""}; best case: all out before engaging${prebuilt ? "" : ", ramping here (own buffs not pre-built)"}; flip with the combat condition "troopMaxMinions")`}.` });
  else if (resolved.count?.assumed) assumptions.push({ id: `minionCount:${resolved.key}`, value: count, text: `${resolved.summon}: ${resolved.count.source}.` });
  // Contained Mind (legendary audit batch 8): "The Max Minion Quantity for each Synthetic Troop Skill is 1, but +50% additional
  // Synthetic Troop Minion Damage for each Synthetic Troop Minion (multiplies)": the cap above, and (1 + X%)^(troops out) on the
  // troop's own hits (provisional: "for each Synthetic Troop Minion" read as those this skill keeps out).
  const containedMind = troopCount ? modifierTexts.flatMap((line) => { const match = clean(line.text).match(/^The Max Minion Quantity for each Synthetic Troop Skill is \d+, but \+?(\d+(?:\.\d+)?)% additional Synthetic Troop Minion Damage for each Synthetic Troop Minion \(multiplies\)$/i); return match ? [{ source: line.source, text: `${clean(line.text)} (${count} out)`, value: ((1 + Number(match[1]) * (line.multiplier ?? 1) / 100) ** count - 1) * 100, origin: "gear" }] : []; }) : [];
  lines.additional.push(...containedMind);
  const perMinionAdditional = resolved.perMinionAdditionalPercent ? [{ source: `${resolved.summon}: per Minion summoned`, text: `+${resolved.perMinionAdditionalPercent}% additional damage for every ${resolved.minion} summoned (${count} summoned)`, value: resolved.perMinionAdditionalPercent * count, origin: "skill" }] : [];
  const levelLine = effectiveLevel > 20 ? [{ source: `${resolved.summon} level ${effectiveLevel}`, text: `+${round((levelFactor - 1) * 100)}% additional damage (reference data Skill Level: +10%/level 21–30, +8%/level 31+; applies to the skill and its Minions, rule 1001000822)`, value: (levelFactor - 1) * 100, origin: "skill" }] : [];

  // Speeds: the Minion's own attack / cast speed (base 1; player speed never applies).
  const speedFactor = (which) => { const relevant = lines.speed.filter((line) => line[which]); return Math.max(0.0001, 1 + sum(relevant.filter((line) => !line.additional)) / 100) * product(relevant.filter((line) => line.additional)); };
  const attackSpeedFactor = speedFactor("attack"), castSpeedFactor = speedFactor("cast");
  // Minion Multistrike inputs (core audit B7): chance, increment ("Minions' Multistrikes deal X% increasing damage") and the
  // additional increment multiplier.
  const msChance = sum(lines.multistrikeChance), msIncrement = sum(lines.multistrikeIncrement), msIncrementAdditional = sum(lines.multistrikeIncrementAdditional);

  // Crit: Minion Base Stats (rating 500, damage 150) plus Minion crit lines; a special's self buff adds while it runs
  // (flat rating, "+X% Critical Strike Rating" of the Magus's rating, crit damage).
  const baseCritRating = 500, baseCritDamage = 150;
  const critRating = (buff) => (baseCritRating + sum(lines.critRating.filter((line) => line.flat)) + (buff?.critRating || 0)) * Math.max(0, 1 + (sum(lines.critRating.filter((line) => !line.flat && !line.additional)) + (buff?.critRatingPercent || 0)) / 100) * product(lines.critRating.filter((line) => !line.flat && line.additional));
  // "Minions gain Lucky upon a Critical Strike": the crit check is rolled twice, 1 − (1 − c)²; damage rolls are not Lucky (see the PATTERNS entry).
  const luckyCrit = lines.lucky.length > 0;
  const critChance = (buff) => { const base = Math.min(100, Math.max(0, critRating(buff)) / 100) / 100; return luckyCrit && base > 0 ? 1 - (1 - base) ** 2 : base; };
  const critDamage = (buff) => Math.max(100, (baseCritDamage + sum(lines.critDamage.filter((line) => !line.additional)) + (buff?.critDamagePercent || 0)) * product(lines.critDamage.filter((line) => line.additional)) * (buff?.critDamageFactor ?? 1)) / 100;
  // Enemy crit-taken debuffs on the crit share (the Marked dummy, src/mark-effect.js; 2026-10-14): Minion hits take them too.
  // A summon's crit-only support line (Critical Strike Damage Increase, src/summon-support-minion.js) joins them.
  const critOnlyFactor = lines.critOnly.length ? product(extraCritOnly) * product(lines.critOnly) : product(extraCritOnly);
  const critFactor = (buff) => 1 - critChance(buff) + critChance(buff) * critDamage(buff) * critOnlyFactor;

  // Target (src/target-hit-mitigation.js, user-confirmed Lv.85 dummy): 50% armour vs Physical hits, 30% vs other hits,
  // 30% resistances. Minion hits are assumed to take the same mitigation as the player's hits (not sourced for Minions).
  const armourPercent = target.armourPercent ?? level85DummyDefenses.armourPercent;
  const nonPhysicalArmourPercent = target.nonPhysicalArmourPercent ?? level85DummyDefenses.nonPhysicalArmourPercent;
  const resistanceOf = (type) => type === "Physical" ? 0 : (target.resistancePercent?.[type] ?? level85DummyDefenses[`${type.toLowerCase()}ResistancePercent`] ?? 30);

  // Enemy damage taken (residual batch follow-up): a debuff on the dummy (curses, Frail, Infiltrations, Numbed, Paralysis,
  // "taken by Nearby enemies") raises every hit it takes, Minion hits included; the manual's Minion rule (1001011821) limits
  // the Minion's own damage lines, not the target's. Read like src/skill-hit-model.js: the planner's derived lines and typed
  // positive lines, plus the planner's resolved curse lines (Scorch). Tag-scoped lines ("Spell Damage taken": the follower's Speed
  // Phantom, record 3578901, attr 57201 on the Spell tag; Frail) reach a Minion skill whose own tags hold them (G7, 2026-11-12,
  // research/build-10t-iris2-erosion-magus-audit-2026-11-12.md: the Spirit Magi's skills carry Spell; the debuff is on the dummy,
  // whoever hits it). Before, every tag-scoped line was skipped.
  const takenLines = [];
  // The recipe's reading of each line where placed (TLI_MINION_PATH; src/recipe-hit-layers.js: 5720 / 5003 / 5120 … written on the
  // enemy; one written on you is your own defence), the text reader's otherwise (research §16).
  const takenRead = minionPathMode() === "recipe" ? hitRecipeReader(modifierTexts) : null;
  // The Thunder Magus that inflicts Nature's Party's Numbed settles the dummy's Numbed on its own Lightning below (partySettled: its stacks
  // and its caster's Numbed Effect); the keyword's derived "Lightning Damage taken" line (src/combat-states.js, which holds the same Numbed
  // on the dummy since G8 2026-11-30) is not read a second time on it.
  const ownPartyNumbed = resolved.key === "thunder-magus" && Boolean(heroTraits?.party?.thunder);
  for (const line of modifierTexts) {
    if (line.ownDamageOnly) continue;
    if (ownPartyNumbed && line.origin === "derived" && /^Numbed \(keyword 762/.test(String(line.source || ""))) continue;
    const textParsed = classifyHitLine(line.text);
    const recipeParsed = takenRead ? hitLineFromFacts(takenRead(line), textParsed?.kind === "taken" ? textParsed : null) : undefined;
    const parsed = recipeParsed === undefined ? textParsed : recipeParsed;
    if (parsed?.kind !== "taken" || !(line.origin === "derived" || (parsed.value > 0 && parsed.scope.damageTypes))) continue;
    takenLines.push({ source: line.source, text: clean(line.text), value: parsed.value * (line.multiplier ?? 1), layer: parsed.layer, scope: parsed.scope });
  }
  for (const line of extraTaken) takenLines.push({ source: line.source, text: line.text, value: line.value, layer: line.layer || "additional", scope: { damageTypes: line.types ? new Set(line.types) : null, skillTags: null } });
  const takenFactorFor = (types, skillTags = new Set()) => {
    const own = takenLines.filter((line) => scopeApplies(line.scope, { damageTypes: types, skillTags }));
    return { lines: own, factor: Math.max(0, 1 + sum(own.filter((line) => line.layer === "increased")) / 100) * product(own.filter((line) => line.layer !== "increased")) };
  };

  // Charge Calling (Moto – Charge Calling, hero trait audit B6; src/moto-iris-traits.js, provisional): with Charge Calling held
  // (6 s / 6 s, pressed on cooldown) every summon cast creates up to 1 (+ Rally) + 1 Synthetic Troop Minions that charge the enemy and
  // self-destruct on colliding with it (row 90030: 115% of Base Damage, Physical Attack, Melee, Area), at most the troop count alive.
  // G3 (user decision 2026-11-23, agreed after a Google AI Mode answer; 6 T Trog audit): a summon cast at the cap summons nothing ("No more
  // Minions will be summoned by this skill after reaching its Max Minion Quantity"), so a cast fills only the free slots, min(troops per cast,
  // the cap) when every earlier troop has exploded; best case the troops appear at the dummy (Fuel War casts on the closest enemy) and
  // collide at once, so each explodes when its charge lands: the charge (stone 402031, Split 812924) takes 0.4 s ÷ the troop's Attack Speed
  // (÷ Guerilla Tactics' Charge Speed), at most the keyword's 1 s ("Charge at the enemy in the next 1 s"). Explosions/s = min(summon casts/s ×
  // min(troops per cast, cap), cap ÷ the time to detonate) × Charge Calling's uptime, and every summoned troop explodes. Inferred: the
  // collision at the end of the charge (the hit at the end of a use, the Minion cycle's convention), the troop's own birth skill not before
  // it. The alive cap is field 2006100 alone (Max Summonable
  // Minions: the client's per-skill and group caps, 0x142046cb0 / 0x142046830, read it with the skill's tags, halved by label 3016001), which
  // `count` already carries (the map caps, Machine Lord's 515091, Mechanical Modification's halving); Charge Calling's "+1 … summoned at a
  // time" is field 2501032 (567614 row 4, as Rally's 333506), a number per cast, never the cap (G1, 2026-11-23, proven: client + record +
  // the panel's Max Summonable Minions 1.0; research/build-6t-trog-audit-2026-11-23.md). A troop culled at the cap is removed without
  // trigger 1000020, so it never explodes (G2, proven). Summon casts: Fuel War with War's trigger of the Main
  // Summon Skill, or the summon recast at its own pace (use time; a Module's 4 s cooldown). Mechanical Parts (Unstoppable Wave) drop at
  // the chance per explosion and are picked up; each pick-up adds one 4 s layer of buff 81842 on its own timer (subtype 2, no node 626: proven;
  // src/blessing-layers.js poissonLayerMean), read by Guerilla Tactics and Unstoppable Wave through GetMaxMin(0, GetBuffStack(81842), P). The
  // explosion loop replaces the troops' own attacks where it deals more.
  const sdInput = heroTraits?.selfDestruct?.pressed && TROOP_FAMILY.has(resolved.family) ? heroTraits.selfDestruct : null;
  let sdPlan = null;
  if (sdInput) {
    const perCast = 1 + rallyExtra + sdInput.extraPerCast;
    const maxAlive = count;
    const summonScaled = skillTimingSs13[resolved.summon]?.speedType === "cast-speed" || resolved.family === "synthetic-troop";
    const summonSeconds = (resolved.summonCastSeconds ?? 1) / (summonScaled && summonCastSpeed?.factor ? summonCastSpeed.factor : 1);
    const ownCooldown = resolved.family === "module" ? resolved.summonCooldownSeconds || 0 : skillTimingSs13[resolved.summon]?.cooldown || 0;
    const fuel = sdInput.fuelWar && sdInput.mainSummon ? sdInput.fuelWar : null;
    const ignoresCooldown = Boolean(fuel) && (resolved.family !== "module" || fuel.ignoresModuleCooldown);
    // Fuel War with War's trigger is a node 206 gate (record 491897344, cooldown p0): the client rounds its interval × 30 to the nearest
    // whole frame, ties away from zero (D2, proven; src/frame-snapping.js fixedIntervalSeconds, the rule every node-206 Main Skill
    // trigger reads in src/main-skill-retriggers.js): LV3's 0.15 s is 4.5 → 5 frames, 0.1667 s (6 casts/s); 0.1 s is 3 frames exactly.
    const fuelInterval = fuel ? fixedIntervalSeconds(fuel.intervalSeconds) : null;
    const castInterval = fuel ? Math.max(fuelInterval, ignoresCooldown ? 0 : ownCooldown) : Math.max(summonSeconds, ownCooldown);
    const castsPerSecond = 1 / Math.max(0.01, castInterval);
    const ownCastsPerSecond = 1 / Math.max(0.01, Math.max(summonSeconds, ownCooldown));
    const parts = sdInput.parts?.pickup ? sdInput.parts : null;
    const uptime = sdInput.uptime ?? 1;
    // A cast fills the free slots only (G3): min(troops per cast, the cap) when the earlier troops have exploded.
    const fillPerCast = Math.min(perCast, maxAlive);
    // The time to detonate (G3): the charge, 0.4 s at the troop's Attack Speed (Split 812924), ÷ Guerilla Tactics' Charge Speed, at most the
    // keyword's window (the trait's "in the next N s").
    const chargeUseSeconds = KEYWORDS.selfDestruct.chargeSeconds / Math.max(0.0001, attackSpeedFactor);
    // Mechanical Parts drop when a troop starts Self-Destruct, not when it explodes (G11, 2026-11-23: record 41414 on trigger 1000111,
    // gaining buff 81841, which 567614 row 7 adds at Self-Destruct's start; proven). Every summoned troop starts it and explodes; a cast at
    // the cap summons nothing (G3, user decision 2026-11-23), so no troop is culled and the starts are the explosions: parts/s =
    // explosions/s × chance × per drop. (Before G3 every troop of every cast started it, the culled ones included: inferred then.)
    let partsPerSecond = 0, rate = 0, life = sdInput.chargeSeconds, guerillaStacks = 0, startsPerSecond = 0;
    for (let pass = 0; pass < 6; pass++) {
      const chargeSpeed = 1 + (parts?.guerilla ? parts.guerilla.speedPercent * guerillaStacks / 100 : 0);
      life = Math.min(sdInput.chargeSeconds, chargeUseSeconds / chargeSpeed);
      rate = Math.min(castsPerSecond * fillPerCast, maxAlive / life) * uptime;
      startsPerSecond = rate;
      partsPerSecond = parts ? startsPerSecond * parts.chancePercent / 100 * parts.perDrop : 0;
      guerillaStacks = parts?.guerilla ? poissonLayerMean(partsPerSecond, RECENT_SECONDS, Math.min(MECHANICAL_PARTS_MAX_STACKS, parts.guerilla.cap)) : 0;
    }
    const partStacks = parts ? poissonLayerMean(partsPerSecond, RECENT_SECONDS, Math.min(MECHANICAL_PARTS_MAX_STACKS, parts.partCap)) : 0;
    const ownRate = Math.min(ownCastsPerSecond * fillPerCast, maxAlive / life) * uptime;
    // Heroic Sacrifice (record 996398784: node 114 on the troop from attribute 10011 with fromMod 5, the troop's final Max Life, and
    // 16011, its Energy Shield, ÷ P1, no whole steps; G5 2026-11-23, research/build-6t-trog-audit-2026-11-23.md): the troop's Max Life
    // as src/minion-life.js reads it (5 × Base Damage × (1 + Σ "+X% Minion Max Life") × each "additional Minion Max Life" factor, the
    // Aura ally buffs' (Precise: Radical Order) included), × the summon's supports' "+X% additional Life for Minions summoned by the
    // supported skill" (Servant Life, record 101010476 on [this skill, Minion]: user decision 2026-11-23, a support's "this skill" Minion
    // Life write reaches that skill's Minions' Max Life), + Peril of Synthetic Troops' share of your Max Life.
    // Slice 2.9 (src/stat-pool.js minionMaxLifeAt; `statReader` the pass's pool under TLI_POOL_STATS=oracle or pool): the selection of this
    // site's own list (the build's lines and the Aura ally Life lines).
    const troopLifeReduce = (lines) => minionMaxLife({ family: resolved.family, level, supports: setups.flatMap((setup) => setup.supports || []), modifierTexts: lines });
    const troopLifeRead = statReader ? statReader.minionMaxLifeAt("heroicSacrifice", { list: [...modifierTexts, ...lifeLines], reduce: troopLifeReduce }) : troopLifeReduce([...modifierTexts, ...lifeLines]);
    // Oracle (TLI_POOL_STATS=oracle; unification step 2, slice 2.1b, src/stat-pool.js): Heroic Sacrifice's troop Max Life lines, the Aura ally
    // Life buffs included, against the record view's Minion-tagged Life writes. A side channel: nothing here reads it.
    if (statPool && troopLifeRead) statPool.observe("minionMaxLife", "heroicSacrifice", troopLifeRead.value, { list: modifierTexts, attrs: [1001], mods: [3, 4], query: { mine: [5002060] }, requireTag: 5002060, entries: [...troopLifeRead.increased.map((item) => ({ ...item, mod: 3 })), ...troopLifeRead.additional.map((item) => ({ ...item, mod: 4, ...(/^Support: /.test(String(item.source)) ? { model: true } : {}) }))] });
    const troopLifeBase = troopLifeRead?.value ?? 5 * baseDamage;
    const troopLife = troopLifeBase + sdInput.peril.lifePercent / 100 * sdInput.peril.playerLife;
    // The troop's Max Energy Shield (attr 16011, which Heroic Sacrifice reads beside 10011): Peril of Synthetic Troops' share of yours, + every
    // node 114 from the troop's own final Max Life (10011 fromMod 5) into 16011 flat (M1 2026-11-30, research/corealis-sheet-review-2026-11-30.md):
    // "Adds X% of Max Life to Minion Energy Shield" (records 11628 / 996368: node 111 to every Minion of yours, no gate) and Synthetic Troop:
    // Force Field on this summon (798638912: its own Minions, at the summoner's Command >= P1; src/minion-sentry-batch6.js). No Minion Energy
    // Shield increase line exists in the records, so the flat sum is the final value.
    const lifeAsShield = [...minionLifeAsShieldLines(modifierTexts), ...(batch6Plan?.lifeAsShield || [])];
    const lifeAsShieldPercent = lifeAsShield.reduce((total, line) => total + line.value, 0);
    const troopShield = sdInput.peril.shieldPercent / 100 * sdInput.peril.playerShield + lifeAsShieldPercent / 100 * troopLife;
    // Recipe 996398784: node 114 divides with no whole steps.
    const heroicPercent = sdInput.heroic ? round(sdInput.heroic.percent * (troopLife + troopShield) / sdInput.heroic.per) : 0;
    const attackSpeedLines = lines.speed.filter((line) => line.attack);
    const share = sdInput.essentialSharePercent / 100;
    const extraAdditional = [
      ...sdInput.additional.map((line) => ({ source: line.source, text: line.text, value: line.value })),
      // Summon Machine Guard: Dead Silence (game recipe 368114272, attr 5901 on Self-Destruct Protocol): the dummy at the centre (best case).
      ...censusSupport.selfDestruct.map((line) => ({ source: line.source, text: `${line.text} (the dummy at the centre: best case; condition-unread batch 3)`, value: line.value })),
      ...(heroicPercent ? [{ source: "Heroic Sacrifice", text: `+${heroicPercent}% additional Self-Destruct damage (Synthetic Troop Life ${round(troopLife)}${troopShield ? ` + Energy Shield ${round(troopShield)}` : ""} ÷ ${sdInput.heroic.per}; Life ${troopLifeRead?.text || "5 × Base Damage"}${sdInput.peril.lifePercent || sdInput.peril.shieldPercent ? " + Peril of Synthetic Troops" : ""}${lifeAsShieldPercent ? `; Energy Shield ${round(lifeAsShieldPercent)}% of Life: ${lifeAsShield.map((line) => line.source).join(", ")}` : ""})`, value: heroicPercent }] : []),
      ...(parts?.guerilla && guerillaStacks ? [{ source: "Guerilla Tactics", text: `+${round(parts.guerilla.damagePercent * guerillaStacks)}% additional Self-Destruct damage (${round(guerillaStacks)} Mechanical Parts collected recently)`, value: parts.guerilla.damagePercent * guerillaStacks }] : []),
      ...(parts && partStacks && parts.perPartPercent ? [{ source: "Unstoppable Wave", text: `+${round(parts.perPartPercent * partStacks)}% additional Minion Damage (${round(partStacks)} Mechanical Parts picked up recently)`, value: parts.perPartPercent * partStacks }] : []),
      ...(share ? attackSpeedLines.filter((line) => line.additional).map((line) => ({ source: `Essential Speed (${line.source})`, text: `+${round(share * line.value)}% additional Self-Destruct damage (${sdInput.essentialSharePercent}% of "${line.text}")`, value: share * line.value })) : [])
    ];
    const essentialIncreased = share ? attackSpeedLines.filter((line) => !line.additional).reduce((total, line) => total + line.value, 0) * share : 0;
    if (sdInput.heroic && troopLifeRead?.additional.some((item) => /^Support: /.test(item.source))) {
      const unsigned = (text) => String(text).replace(/^\+/, "");
      const read = new Set(troopLifeRead.additional.filter((item) => /^Support: /.test(item.source)).map((item) => unsigned(item.text)));
      for (let index = lines.unread.length - 1; index >= 0; index--) if (lines.unread[index].origin === "support" && read.has(unsigned(lines.unread[index].text))) lines.unread.splice(index, 1);
    }
    sdPlan = { perCast, fillPerCast, maxAlive, startsPerSecond, chargeUseSeconds, troopLifeText: troopLifeRead?.text || null, castsPerSecond, castInterval, ownRate, fuel: Boolean(fuel), ignoresCooldown, life, rate, partsPerSecond, partStacks, guerillaStacks, heroicPercent, troopLife, troopShield, lifeAsShield, essentialIncreased, capped: castsPerSecond * fillPerCast > maxAlive / life + 1e-9,
      raw: { name: "Self-Destruct Protocol", role: "selfDestruct", kind: "hit", type: "Physical", baseType: "Physical", tags: [...KEYWORDS.selfDestruct.tags], noMultistrike: true,
        percentByLevel: Array(20).fill(KEYWORDS.selfDestruct.percent), addedEffectivenessByLevel: Array(20).fill(KEYWORDS.selfDestruct.percent), timing: { useTime: life, speedType: "fixed", cooldown: 0 },
        basis: "provisional", note: `${KEYWORDS.selfDestruct.source}; Charge Calling held (Q-H8 note: Trait Skill pressed on cooldown), ${round(rate)} explosions/s`, extraAdditional,
        extraIncreased: essentialIncreased ? [{ source: "Essential Speed", text: `+${round(essentialIncreased)}% Self-Destruct damage (${sdInput.essentialSharePercent}% of the Minion Attack Speed bonus)`, value: essentialIncreased }] : [] } };
  }
  // Census batch 6 (src/minion-sentry-batch6.js applyBatch6SkillMechanics): the skills' own text and the support clauses that need their
  // rates (per-skill hits, speeds, Empower blocks and durations, conversions, the module lines), as edited copies of the profile entries.
  const batch6CooldownLines = lines.cooldownRecovery.filter((line) => !line.skillRole);
  const batch6Skills = applyBatch6SkillMechanics({ plan: batch6Plan, profile: resolved, entries: resolved.skills, context: batch6, modifierTexts, stage,
    enhancedShare: magus ? Math.max(0, Math.min(1, (magus.enhancedChancePercent ?? 0) / 100)) : 0, critChance: critChance(null), attackSpeedFactor, castSpeedFactor,
    attackSpeedIncreasedPercent: sum(lines.speed.filter((line) => line.attack && !line.additional)),
    cooldownFactor: Math.max(0.01, 1 + sum(batch6CooldownLines.filter((line) => !line.additional)) / 100) * product(batch6CooldownLines.filter((line) => line.additional)) });
  lines.additional.push(...batch6Skills.additional.map((line) => ({ origin: "skill", batch6: true, ...line })));
  lines.inactive.push(...batch6Skills.inactive);
  notes.push(...batch6Skills.notes);
  // Elemental Protocol on this Minion's module (src/module-protocols.js moduleElementalProtocol; G1, 2026-12-01, provisional): each hit of a
  // Physical row gains p0% of its Physical record as one random element, read as a third of p0% to each of Lightning, Cold and Fire.
  const elementalProtocol = moduleElementalProtocol(setups);
  const skills = [...batch6Skills.entries, ...(sdPlan ? [sdPlan.raw] : [])].map((raw) => {
    // A buff-only skill (an Empower Skill without a damage row) takes the Minion's dealt type for its layers.
    const entry = rowConversion(raw.type ? raw : { ...raw, type: resolved.skills.find((item) => item.type)?.type || "Physical" }, lines.conversion);
    const percent = entry.percentByLevel?.[capped - 1] ?? 0;
    const addedEffectiveness = entry.kind === "hit" ? (entry.addedEffectivenessByLevel?.[capped - 1] ?? percent) : 0;
    const types = entry.conversion ? [entry.baseType, entry.type] : [entry.type];
    const skillTags = new Set(entry.tags || []);
    // A skill-tag scope on an added line (Isomorphic Arms' two-handed raise: Attack rows only, src/minion-cores.js) narrows it as it does
    // the increased and additional lines.
    const addedFits = (line) => !line.skillTag || skillTags.has(line.skillTag);
    const added = lines.added.filter((line) => (line.type === entry.baseType || line.type === entry.type) && addedFits(line)).map((line) => ({ ...line, effectiveness: addedEffectiveness, value: (line.min + line.max) / 2 * addedEffectiveness / 100 }));
    const addedAverage = sum(added);
    // A skill-type or skill-role scope (the recipe reading of "+X% Spirit Magus Ultimate Damage …", research §16) narrows increased lines
    // as it does additional ones; the text reader made no scoped increased line.
    const increased = [...lines.increased.filter((line) => typeApplies(line.type, types) && (!line.skillTag || skillTags.has(line.skillTag)) && (!line.skillRole || line.skillRole === entry.role) && (!line.rowKind || line.rowKind === entry.kind)), ...(entry.extraIncreased || [])];
    // Stage-dependent bonuses of a Spirit Magus skill (its own "When at Stage N or higher" lines).
    const stageBonus = entry.stageBonus ? entry.stageBonus(stage) : null;
    const stageAdditional = stageBonus?.additionalPercent ? [{ source: `${entry.name}: Stage ${stage}`, text: stageBonus.text, value: stageBonus.additionalPercent, origin: "skill" }] : [];
    const additional = [...lines.additional.filter((line) => typeApplies(line.type, types) && (!line.skillTag || skillTags.has(line.skillTag)) && (!line.skillRole || line.skillRole === entry.role) && (!line.skillName || line.skillName === entry.name) && (!line.rowKind || line.rowKind === entry.kind)),...levelLine, ...perMinionAdditional, ...(entry.extraAdditional || []).map((line) => ({ ...line, origin: "skill" })), ...stageAdditional];
    if (lines.onlyType.length && !lines.onlyType.some((line) => line.types.includes(entry.type))) additional.push({ source: lines.onlyType[0].source, text: `${lines.onlyType[0].text}: this ${entry.type} row deals 0`, value: -100, origin: "gear" });
    const penetration = lines.penetration.filter((line) => line.types.includes(entry.type));
    const increasedFactor = Math.max(0, 1 + sum(increased) / 100);
    const additionalFactor = product(additional);
    const resistancePercent = resistanceOf(entry.type);
    const penetrationPercent = sum(penetration);
    const resistanceFactor = Math.max(0, 1 - (resistancePercent - penetrationPercent) / 100);
    const armourPenetration = lines.armourPenetration;
    const armour = armourMitigationPercent({ physical: entry.type === "Physical", armourPercent, nonPhysicalArmourPercent, penetrationPercent: sum(armourPenetration) });
    const armourFactor = armour.factor;
    const taken = takenFactorFor(types, skillTags);
    const base = baseDamage * percent / 100;
    const resolvedBuff = typeof entry.selfBuff === "function" ? entry.selfBuff(stage) : entry.selfBuff || null;
    // A part held from a Stage (minStage): only at that Stage or higher (Withering Payback's Ultimate part from Stage 4).
    const rawBuff = resolvedBuff?.parts ? { ...resolvedBuff, parts: resolvedBuff.parts.filter((part) => !part.minStage || (stage ?? 0) >= part.minStage) } : resolvedBuff;
    // "Spirit Magi +X% additional Empower Skill Effect" (Source; core audit B7): the Magus's Empower Skill buff values × the factor.
    const empowerFactor = rawBuff && magus && skillTags.has("Empower") ? magus.empowerEffect.factor : 1;
    const scaledBuff = rawBuff && empowerFactor !== 1 ? scaleBuff(rawBuff, empowerFactor, magus.empowerEffect.lines) : rawBuff;
    // "+X% additional damage while the Empower Skill of Minions summoned by the supported skill lasts" (game recipe 638233600, buff 11160
    // read as this Empower Skill's own; condition-unread batch 3, provisional): one more additional factor in that buff, for its duration.
    const empowerSupport = scaledBuff && (skillTags.has("Empower") || entry.role === "special") ? censusSupport.empowerBuff : [];
    const selfBuff = empowerSupport.length ? { ...scaledBuff, extraAdditionalFactor: (scaledBuff.extraAdditionalFactor ?? 1) * product(empowerSupport), supportTexts: empowerSupport.map((line) => `${line.text} (${line.source})`) } : scaledBuff;
    // `buff` is a combined active-buff object (combineBuffs) or null; `extraAdditionalPercent` a next-use bonus (Frost Release).
    // "+X% additional Max / Min Damage for Minions" (2026-10-14): the roll's upper / lower end (base + added flat) before it is
    // averaged; the Minion base is one value, so both ends start from it. A negative Min total floors at 0.
    const maxOnly = lines.maxDamage.filter((line) => typeApplies(line.type, types));
    const minOnly = lines.minDamage.filter((line) => typeApplies(line.type, types));
    const maxFactor = product(maxOnly), minFactor = Math.max(0, product(minOnly));
    const addedMin = added.reduce((total, line) => total + line.min * line.effectiveness / 100, 0), addedMax = added.reduce((total, line) => total + line.max * line.effectiveness / 100, 0);
    // Lucky (gear affix batch A): the added flat roll is the better of two, min + 2/3 (max − min).
    const rollAverage = maxOnly.length || minOnly.length ? ((base + addedMin) * minFactor + (base + addedMax) * maxFactor) / 2 : base + addedAverage;
    // `extraFlat`: added flat damage of a per-stack effect (Nature's Party's Rock Magus, B6), at the skill's added-damage effectiveness.
    const beforeTargetNoCrit = (buff, extraAdditionalPercent = 0, extraFlat = 0) => (rollAverage + extraFlat * addedEffectiveness / 100) * (entry.primaryShare ?? 1) * increasedFactor * additionalFactor * (buff?.additionalFactor ?? 1) * (1 + extraAdditionalPercent / 100);
    // Minion Double Damage (gear affix audit 2026-10-22): hits only, × (1 + min(100, Σ chance) / 100) as for the player's hits.
    // A skill-tag-scoped chance (the follower's Tidewell for allies' Spell Skills, G9) reaches the skills with that tag only.
    const doubleChance = entry.kind === "hit" && !entry.buffOnly ? wholePercentRoll(sum(lines.doubleDamage.filter((line) => !line.skillTag || skillTags.has(line.skillTag)))) : 0;
    const doubleFactor = 1 + doubleChance / 100 * (lines.tripleDamage.length ? 2 : 1);
    // A summon's support that adds flat damage of a type this hit does not deal (Added Cold Damage on a Fire hit; src/summon-support-minion.js,
    // provisional): its own hit part at the skill's added-damage effectiveness, with that type's Minion lines, resistance, armour and damage
    // taken, and the hit's crit and Double Damage.
    // Added flat damage of a type the row does not deal that this Minion's conversions turn into the row's type (G2, 2026-11-12; research/
    // build-10t-iris2-erosion-magus-audit-2026-11-12.md): flat damage joins its own type before the conversion (client order, research/
    // core-formulas-chunk0-2026-10-31.md §1; the same order on Minion hits inferred), so the Rod's "Adds X - Y Physical Damage to Minions"
    // (record 475753024: attr 5002 mod 2 on your Minions, no tag) reaches the Erosion Magus's Erosion rows through the summon's own
    // "Converts 100% of Physical Damage to Erosion Damage for Spirit Magi": a hit part of the row's type at the row's added-damage
    // effectiveness, reading both types' lines (a converted part reads every type in its chain). Conversions: the profile's own (the
    // summon's text, a module's) and the passive "Converts X% of Minion A Damage to B Damage" lines, weighted to sum 100% at most as for
    // the row (rowConversion). A share converted to a type the row does not deal, and the unconverted rest of a non-support line, stay
    // unread, as before.
    const conversionInto = (from) => {
      const shares = new Map();
      for (const rule of resolved.conversion || []) if (rule.from === from && (!rule.skills || rule.skills.includes(entry.name))) shares.set(rule.to, (shares.get(rule.to) || 0) + (rule.percent ?? 100));
      for (const line of lines.conversion) if (line.from === from && CONVERSION_ORDER.indexOf(line.to) > CONVERSION_ORDER.indexOf(from)) shares.set(line.to, (shares.get(line.to) || 0) + line.value);
      const total = [...shares.values()].reduce((sum, value) => sum + value, 0);
      return { share: (shares.get(entry.type) || 0) * (total > 100 ? 100 / total : 1) / 100, sources: [...(resolved.conversion || []).filter((rule) => rule.from === from && rule.to === entry.type && (!rule.skills || rule.skills.includes(entry.name))).map((rule) => rule.source), ...lines.conversion.filter((line) => line.from === from && line.to === entry.type).map((line) => line.source)] };
    };
    const groupByType = (list) => [...list.reduce((map, line) => map.set(line.type, [...(map.get(line.type) || []), line]), new Map())];
    const otherAdded = entry.kind === "hit" && !entry.buffOnly ? lines.added.filter((line) => line.type !== entry.baseType && line.type !== entry.type && addedFits(line)) : [];
    const addedPart = (type, group, { scopeTypes = [type], share = 1, convertedFrom = null, conversionSources = null } = {}) => {
      const scoped = (line) => typeApplies(line.type, scopeTypes) && (!line.skillTag || skillTags.has(line.skillTag)) && (!line.skillRole || line.skillRole === entry.role) && (!line.skillName || line.skillName === entry.name) && (!line.rowKind || line.rowKind === entry.kind);
      const partIncreased = [...lines.increased.filter(scoped), ...(entry.extraIncreased || [])];
      const partAdditional = [...lines.additional.filter(scoped), ...levelLine, ...perMinionAdditional, ...(entry.extraAdditional || []), ...stageAdditional, ...(lines.onlyType.length && !lines.onlyType.some((line) => line.types.includes(type)) ? [{ value: -100 }] : [])];
      const partMax = product(lines.maxDamage.filter((line) => typeApplies(line.type, scopeTypes))), partMin = Math.max(0, product(lines.minDamage.filter((line) => typeApplies(line.type, scopeTypes))));
      const min = group.reduce((total, line) => total + line.min, 0) * addedEffectiveness / 100 * share, max = group.reduce((total, line) => total + line.max, 0) * addedEffectiveness / 100 * share;
      const average = (min * partMin + max * partMax) / 2;
      const partArmour = armourMitigationPercent({ physical: type === "Physical", armourPercent, nonPhysicalArmourPercent, penetrationPercent: sum(armourPenetration) });
      const partResistance = Math.max(0, 1 - (resistanceOf(type) - sum(lines.penetration.filter((line) => line.types.includes(type)))) / 100);
      return { type, min, max, average, effectiveness: addedEffectiveness, sources: group.map((line) => line.source), ...(convertedFrom ? { convertedFrom, sharePercent: round(share * 100), conversionSources } : {}), increasedFactor: Math.max(0, 1 + sum(partIncreased) / 100), additionalFactor: product(partAdditional), targetFactor: takenFactorFor(scopeTypes, skillTags).factor * partArmour.factor * partResistance };
    };
    const addedParts = [
      ...groupByType(otherAdded.filter((line) => line.summonSupport)).flatMap(([type, group]) => { const share = 1 - conversionInto(type).share; return share > 0 ? [addedPart(type, group, { share })] : []; }),
      ...groupByType(otherAdded).flatMap(([type, group]) => { const converted = conversionInto(type); return converted.share > 0 ? [addedPart(entry.type, group, { scopeTypes: [type, entry.type], share: converted.share, convertedFrom: type, conversionSources: converted.sources })] : []; })
    ];

    // A conversion's other shares (rowConversion): the roll's share, with both types' lines (a converted part takes every type in its chain).
    const convertedParts = (entry.convertedParts || []).map(({ type, share, scopeTypes }) => {
      const scoped = (line) => typeApplies(line.type, scopeTypes) && (!line.skillTag || skillTags.has(line.skillTag)) && (!line.skillRole || line.skillRole === entry.role) && (!line.skillName || line.skillName === entry.name) && (!line.rowKind || line.rowKind === entry.kind);
      const partArmour = armourMitigationPercent({ physical: type === "Physical", armourPercent, nonPhysicalArmourPercent, penetrationPercent: sum(armourPenetration) });
      const partResistance = Math.max(0, 1 - (resistanceOf(type) - sum(lines.penetration.filter((line) => line.types.includes(type)))) / 100);
      return { type, share, average: rollAverage * share, increasedFactor: Math.max(0, 1 + sum([...lines.increased.filter(scoped), ...(entry.extraIncreased || [])]) / 100), additionalFactor: product([...lines.additional.filter(scoped), ...levelLine, ...perMinionAdditional, ...(entry.extraAdditional || []), ...stageAdditional]), targetFactor: takenFactorFor(scopeTypes, skillTags).factor * partArmour.factor * partResistance };
    });
    // Elemental Protocol's gained element (attr 5126; G1, 2026-12-01): the gain pass runs before the conversion pass (client 0x141e14330),
    // so the hit's whole Physical record (the base and the added Physical flat, after the Min / Max lines) gains p0% as one random element per
    // hit: a third to each element in expectation, a part reading Physical's and the element's lines (its masks), with the element's
    // resistance; the row's own Physical conversion leaves it (Lean Phantom keeps it). A Minion conversion of the gained element is not read.
    const gainsElement = Boolean(elementalProtocol) && entry.kind === "hit" && !entry.buffOnly && entry.baseType === "Physical";
    const gainedParts = gainsElement ? (() => {
      const physicalAdded = added.filter((line) => line.type === "Physical");
      const physMin = physicalAdded.reduce((total, line) => total + line.min * line.effectiveness / 100, 0), physMax = physicalAdded.reduce((total, line) => total + line.max * line.effectiveness / 100, 0);
      const physicalRoll = maxOnly.length || minOnly.length ? ((base + physMin) * minFactor + (base + physMax) * maxFactor) / 2 : base + sum(physicalAdded);
      return ["Lightning", "Cold", "Fire"].map((type) => {
        const scopeTypes = ["Physical", type];
        const scoped = (line) => typeApplies(line.type, scopeTypes) && (!line.skillTag || skillTags.has(line.skillTag)) && (!line.skillRole || line.skillRole === entry.role) && (!line.skillName || line.skillName === entry.name) && (!line.rowKind || line.rowKind === entry.kind);
        const partArmour = armourMitigationPercent({ physical: false, armourPercent, nonPhysicalArmourPercent, penetrationPercent: sum(armourPenetration) });
        const partResistance = Math.max(0, 1 - (resistanceOf(type) - sum(lines.penetration.filter((line) => line.types.includes(type)))) / 100);
        const share = elementalProtocol.gainPercent / 100 * elementalProtocol.randomShare;
        return { type, gainedFrom: "Physical", share: round(share), average: physicalRoll * share, source: elementalProtocol.source,
          increasedFactor: Math.max(0, 1 + sum([...lines.increased.filter(scoped), ...(entry.extraIncreased || [])]) / 100), additionalFactor: product([...lines.additional.filter(scoped), ...levelLine, ...perMinionAdditional, ...(entry.extraAdditional || []), ...stageAdditional, ...(lines.onlyType.length && !lines.onlyType.some((line) => line.types.includes(type)) ? [{ value: -100 }] : [])]), targetFactor: takenFactorFor(scopeTypes, skillTags).factor * partArmour.factor * partResistance };
      });
    })() : [];
    const hitParts = [...addedParts, ...convertedParts, ...gainedParts];
    const partsDamage = (buff, extraAdditionalPercent) => hitParts.reduce((total, part) => total + part.average * part.increasedFactor * part.additionalFactor * (buff?.additionalFactor ?? 1) * (1 + extraAdditionalPercent / 100) * part.targetFactor, 0);
    const perHit = hitParts.length
      ? (buff, extraAdditionalPercent = 0, extraFlat = 0) => (beforeTargetNoCrit(buff, extraAdditionalPercent, extraFlat) * taken.factor * armourFactor * resistanceFactor + partsDamage(buff, extraAdditionalPercent)) * critFactor(buff) * doubleFactor
      : (buff, extraAdditionalPercent = 0, extraFlat = 0) => beforeTargetNoCrit(buff, extraAdditionalPercent, extraFlat) * critFactor(buff) * doubleFactor * taken.factor * armourFactor * resistanceFactor;
    // The share of this skill's hit (no buff) that carries Lightning in its type mask (G4 2026-11-30): a part whose chain holds Lightning (the
    // Thunder Magus under Wicked: half its hit), or the whole hit when it is Lightning. Nature's Party's Numbed taken and per-stack line read it.
    const lightningShare = (() => {
      const primary = beforeTargetNoCrit(null) * taken.factor * armourFactor * resistanceFactor;
      const partValue = (part) => part.average * part.increasedFactor * part.additionalFactor * part.targetFactor;
      const total = primary + hitParts.reduce((sum, part) => sum + partValue(part), 0);
      if (!(total > 0)) return types.includes("Lightning") ? 1 : 0;
      const lightningPart = (part) => part.convertedFrom ? [part.convertedFrom, part.type].includes("Lightning") : part.type === "Lightning";
      const converted = convertedParts.filter((part, index) => (entry.convertedParts[index].scopeTypes || [part.type]).includes("Lightning"));
      return ((types.includes("Lightning") ? primary : 0) + [...addedParts.filter(lightningPart), ...converted, ...gainedParts.filter((part) => part.type === "Lightning")].reduce((sum, part) => sum + partValue(part), 0)) / total;
    })();
    const timing = entry.timing;
    // A skill-scoped speed (census batch 6: Spur's Destructive Light Cannon, Malady's Enhanced Skill, God of Swords' crit stacks).
    // Talons of Abyss (G8, 2026-11-12; research/build-10t-iris2-erosion-magus-audit-2026-11-12.md): "For every 40 Growth a Spirit Magus has,
    // it +1% additional Ultimate Attack and Cast Speed" (record 375621824: node 111 onto the Spirit Magi, node 119 from attr 65 (Growth)
    // ÷ 40 × 1 into attrs 60011 / 60021 mod 4 on the Ultimate tag 6000403): one additional factor per line on the Ultimate's Attack or
    // Cast Speed, linear in Growth (node 119 has no GetFloorInt: the planner's node-119 rule; 505 Growth: +12.625%).
    const ultimateSpeed = isSpiritMagus && magus?.ultimateSpeed?.length && (entry.role === "ultimate" || skillTags.has("Ultimate")) && (timing?.speedType === "attack-speed" || timing?.speedType === "cast-speed")
      ? product(magus.ultimateSpeed.map((line) => ({ value: line.percent * magus.growth / line.per }))) : 1;
    const speed = (timing?.speedType === "attack-speed" ? attackSpeedFactor : timing?.speedType === "cast-speed" ? castSpeedFactor : 1) * (entry.batch6SpeedFactor || 1) * ultimateSpeed;
    // Cooldown Recovery Speed on the Minions (the recipe reading of "Spirit Magi +X% Cooldown Recovery Speed" and its Ultimate-scoped copy,
    // research §16; the text readers read none): the skill's cooldown ÷ (1 + Σ increased) × Π(1 + additional).
    const cooldownLines = lines.cooldownRecovery.filter((line) => !line.skillRole || line.skillRole === entry.role);
    const cooldownRecoveryFactor = Math.max(0.01, 1 + sum(cooldownLines.filter((line) => !line.additional)) / 100) * product(cooldownLines.filter((line) => line.additional));
    // Minion Multistrike (core audit B7): an Attack-tagged hit skill with Minion Multistrike chance repeats like the player's
    // (reference data glossary: one extra attack per 100% chance, +20% Attack Speed during Multistrikes; the k-th repeat deals +k × increment,
    // provisional reading of "increasing damage"). One use deals the whole sequence (×damagePerCycle) and lasts its cycle
    // (×cycleIntervals use times). Mobility, Channeled and Sentry skills cannot Multistrike; no Minion skill carries those tags.
    const multistrike = msChance > 0 && entry.kind === "hit" && !entry.buffOnly && !entry.noMultistrike && skillTags.has("Attack") ? multistrikeSequence({ chancePercent: msChance, incrementPercent: msIncrement, incrementAdditionalPercent: msIncrementAdditional, speedPool: { poolPercent: sum(lines.speed.filter((line) => line.attack && !line.additional)), multistrikeIncreasedPercent: 0 } }) : null;
    const useTime = timing ? timing.useTime / speed * (multistrike?.cycleIntervals ?? 1) : null;
    if (!timing) warnings.push(`${resolved.minion}: ${entry.name} has no use time (no Split file linked and no reference data fallback), so it is left out of the cycle.`);
    if (entry.basis === "provisional") assumptions.push({ id: `minionSkill:${entry.name}`, value: "best case", text: `${entry.name}: ${entry.note}.` });
    if (stageBonus?.note) notes.push(`${entry.name}: ${stageBonus.note}`);
    for (const note of entry.batch6Notes || []) notes.push(`${entry.name}: ${note}.`);
    const ownBuff = selfBuff ? combineBuffs([{ ...selfBuff, skill: entry.name }], entry.type, { name: entry.name, tags: [...skillTags] }) : null;
    return {
      name: entry.name, role: entry.role, kind: entry.kind, groupId: entry.groupId, type: entry.type, baseType: entry.baseType, converted: Boolean(entry.conversion), conversion: entry.conversion,
      buffOnly: Boolean(entry.buffOnly), ...(lightningShare > 0 && lightningShare < 1 ? { lightningShare } : {}), doubleDamageChancePercent: doubleChance, doubleDamageFactor: doubleFactor, percent, addedEffectiveness, base, added, addedAverage, ...(addedParts.length ? { addedParts } : {}), ...(gainedParts.length ? { gainedParts, randomElement: { gainPercent: elementalProtocol.gainPercent, share: elementalProtocol.randomShare, source: elementalProtocol.source } } : {}), maxOnly, minOnly, maxFactor, minFactor, rollAverage, increased, additional, penetration, armourPenetration, armourPercent: armour.before, armourPenetrationPercent: armour.penetrationPercent, increasedFactor, additionalFactor, taken: taken.lines, takenFactor: taken.factor, armourFactor, resistancePercent, penetrationPercent, resistanceFactor,
      // A Multistrike sequence per use: the strikes' summed damage (each strike `hitsPerUse` hits).
      hitsPerUse: (stageBonus?.hitsPerUse ?? entry.hitsPerUse ?? 1) * (multistrike?.damagePerCycle ?? 1), multistrike: multistrike ? { ...multistrike, chancePercent: msChance, incrementPercent: msIncrement, incrementAdditionalPercent: msIncrementAdditional, strikesPerUse: 1 + multistrike.expectedExtraAttacks } : null, tags: [...skillTags], hitsBasis: entry.basis, hitsNote: entry.note, persistentSeconds: entry.persistentSeconds || null, ...(entry.strikeTiming ? { strikes: entry.strikeTiming } : {}),
      selfBuff, timing, useTimeSeconds: timing?.useTime ?? null, effectiveUseTimeSeconds: useTime, cooldownSeconds: (timing?.cooldown || 0) / cooldownRecoveryFactor, cooldownRecoveryFactor, speedFactor: speed, ...(ultimateSpeed !== 1 ? { ultimateSpeedFactor: ultimateSpeed } : {}),
      perHitNoBuff: perHit(null), perHitBuffed: ownBuff ? perHit(ownBuff) : null, perHitBeforeTargetNoCrit: beforeTargetNoCrit(null),
      critChancePercent: critChance(null) * 100, critDamagePercent: critDamage(null) * 100, critFactor: critFactor(null),
      perHit, usesInCycle: 0, hitsInCycle: 0, damageInCycle: 0, increasedSum: sum(increased),
      // Census batch 6: an Empower Skill the Magus cannot use by itself (Vengeance, Wicked), double casting (Aflame / Wicked Spirit).
      batch6Blocked: entry.batch6Blocked || null, multiCast: entry.multiCast || null
    };
  });
  // Condition-unread batch 3: a "while the Empower Skill lasts" / Self-Destruct line with no such effect on this Minion reads Inactive.
  if (censusSupport.empowerBuff.length && !skills.some((item) => item.selfBuff?.extraAdditionalFactor)) lines.inactive.push(...censusSupport.empowerBuff.map((line) => ({ ...line, origin: "support", kind: "additional", reason: `the ${resolved.minion} has no modeled Empower Skill buff` })));
  if (censusSupport.selfDestruct.length && !sdPlan) lines.inactive.push(...censusSupport.selfDestruct.map((line) => ({ ...line, origin: "support", kind: "additional", reason: `no modeled Self-Destruct Protocol explosion for the ${resolved.minion} (Charge Calling's loop)` })));

  // Cycle simulation: special skills when ready (longest cooldown first), the basic slot otherwise (Base Skill, replaced by
  // the Enhanced Skill at the Enhanced-skill chance as an expected-value blend); hits at the end of each use. Ultimates
  // (Full Bloom) stay out of the cycle.
  // The summon cast (the first use waits for it). "+X% Summon Skill Cast Speed" (Orders; core audit B7, src/minion-cores.js
  // summonCastSpeed) shortens it for every Summon-tag skill the player casts by hand: Summon Machine Guard, Grim Phantom, Spider Tank
  // and the Spirit Magi (user-supplied 2026-10-19, Google AI Mode answer, not tested in game; the Split's "fixed" flag on the Spirit
  // Magus and Grim Phantom summons does not exempt them). A Module summon is not in that list and its stone is not in the data (not
  // applied).
  const summonSpeedType = skillTimingSs13[resolved.summon]?.speedType || null;
  const summonCastBase = resolved.summonCastSeconds ?? 1;
  const summonCastScaled = summonSpeedType === "cast-speed" || ["synthetic-troop", "spirit-magus"].includes(resolved.family);
  const summonCastFactor = summonCastSpeed?.factor && summonCastSpeed.factor !== 1 && summonCastScaled ? summonCastSpeed.factor : 1;
  const summonCast = summonCastBase / summonCastFactor;
  if (summonCastFactor !== 1) notes.push(`${resolved.summon}: summon cast ${round(summonCastBase)} s ÷ ${round(summonCastFactor)} Summon Skill Cast Speed (${summonCastSpeed.sources.map((line) => line.source).join(", ")}) = ${round(summonCast)} s before the first use.`);
  // Bond ramp (user decision 2026-11-30: Bond starts at 0 in the windows, whatever prebuiltSelfBuffs says, and never expires while a Minion
  // is out): each use takes the stacks held when it lands (damage) or starts (speed, and its Full Bloom share), against the full stacks the
  // layers above carry; the sustained figure reads the full-stack run (bondFull, calculateMinion above). The Bond crit-rating line stays at its
  // full-stack value (provisional; no fixture carries one).
  const bondRamp = bondActive && !bond.prebuilt && !bondFull;
  const speedSums = { attack: sum(lines.speed.filter((line) => line.attack && !line.additional)), cast: sum(lines.speed.filter((line) => line.cast && !line.additional)) };
  const bondAdditional = (stacks) => product(bond.layersAt(stacks).filter((line) => line.kind === "additional"));
  const bondDamageRatio = (skill, at) => {
    if (!bondRamp) return 1;
    const stacks = bond.stacksAt(at, summonCast);
    if (stacks >= bond.maxStacks) return 1;
    const full = 1 + skill.increasedSum / 100, now = 1 + (skill.increasedSum - BOND.damagePerStack * (bond.maxStacks - stacks)) / 100;
    return Math.max(0, now) / Math.max(1e-9, full) * bondAdditional(stacks) / bondAdditional(bond.maxStacks);
  };
  const bondSpeedRatio = (skill, at) => {
    if (!bondRamp || !["attack-speed", "cast-speed"].includes(skill.timing?.speedType)) return 1;
    const stacks = bond.stacksAt(at, summonCast);
    if (stacks >= bond.maxStacks) return 1;
    const inc = skill.timing.speedType === "attack-speed" ? speedSums.attack : speedSums.cast;
    return Math.max(0.0001, 1 + (inc - BOND.speedPerStack * (bond.maxStacks - stacks)) / 100) / Math.max(0.0001, 1 + inc / 100);
  };
  const horizon = Math.max(timelineSeconds, 80);
  // Census batch 6: an Empower Skill the Magus cannot use by itself leaves the cycle (Wicked, Vengeance), unless Harvest Time prepares it:
  // then it is triggered (no use time) every max(the preparation interval, its cooldown).
  for (const item of skills.filter((entry) => entry.batch6Blocked && entry.role !== "ultimate")) {
    const prepare = item.batch6Blocked.prepareSeconds;
    notes.push(`${item.name}: ${prepare ? `triggered every max(${prepare} s, its ${round(item.cooldownSeconds)} s cooldown) by Harvest Time's preparation (no use time)` : "out of the cycle"} — ${item.batch6Blocked.reason} (src/minion-sentry-batch6.js).`);
    if (prepare) { item.batch6Triggered = true; item.cooldownSeconds = Math.max(prepare, item.cooldownSeconds || 0); }
  }
  const specials = skills.filter((item) => item.role === "special" && item.effectiveUseTimeSeconds != null && (!item.batch6Blocked || item.batch6Triggered)).sort((a, b) => b.cooldownSeconds - a.cooldownSeconds);
  const basic = skills.find((item) => item.role === "basic" && item.effectiveUseTimeSeconds != null) || null;
  const enhanced = skills.find((item) => item.role === "enhanced" && item.effectiveUseTimeSeconds != null) || null;
  const enhancedShare = enhanced && basic ? Math.max(0, Math.min(1, (magus?.enhancedChancePercent ?? 0) / 100)) : 0;
  // The Ultimate in the cycle (hero trait audit B6, provisional): unlocked for a Merged Magus in the Vigilant state (keyword
  // Vigilant) and in Full Bloom (Gentle Zephyr; keyword Full Bloom: "an initial cooldown of 8s"). Whirlwind Tango removes the
  // Merged Magus's cooldown: the Ultimate is then cast back to back only where it out-damages the Base / Enhanced slot per second
  // of use (the player controls the Merged Magus: best case). Soft Storm: the Magus cannot use it; every N Enhanced uses trigger it
  // (no use time) at its -X% additional Ultimate Damage.
  const ultimate = isSpiritMagus ? skills.find((item) => item.role === "ultimate" && item.effectiveUseTimeSeconds != null && item.percent > 0 && !item.batch6Blocked) || null : null;
  const fullBloomOn = Boolean(ultimate && nourish?.fullBloom);
  // Full Bloom held without an Ultimate in the cycle (F4 2026-11-30): record 16673 row 3 adds buff 82200 to any Spirit Magus whose gained count
  // reaches the threshold, with no Ultimate gate, so Wicked's Erosion Magus (Ultimate blocked) holds it and takes its speed share too.
  const bloomHeld = fullBloomOn || Boolean(isSpiritMagus && nourish?.fullBloom);
  const softStorm = ultimate && vigilant?.softStorm?.every > 0 ? vigilant.softStorm : null;
  const ultimatePenalty = vigilant?.softStorm?.penaltyPercent ? -vigilant.softStorm.penaltyPercent : 0;
  const slotRate = basic ? ((1 - enhancedShare) * basic.perHitNoBuff * basic.hitsPerUse + (enhanced && enhancedShare > 0 ? enhancedShare * enhanced.perHitNoBuff * enhanced.hitsPerUse : 0)) / Math.max(1e-9, (1 - enhancedShare) * basic.effectiveUseTimeSeconds + (enhanced && enhancedShare > 0 ? enhancedShare * enhanced.effectiveUseTimeSeconds : 0)) : 0;
  const ultimateRate = ultimate ? ultimate.perHitNoBuff * ultimate.hitsPerUse / Math.max(1e-9, ultimate.effectiveUseTimeSeconds) : 0;
  let ultimatePlan = null;
  if (ultimate && vigilant && !vigilant.softStorm?.blocksUse) {
    const noCooldown = Boolean(vigilant.tango?.noCooldown);
    ultimatePlan = noCooldown && ultimateRate <= slotRate ? { mode: "unused", reason: `no cooldown (Whirlwind Tango), but ${ultimate.name} deals less per second of use (${round(ultimateRate)}) than the Base / Enhanced slot (${round(slotRate)}), so it is not cast back to back (best case)` }
      : { mode: "vigilant", cooldownSeconds: noCooldown ? 0 : vigilant.ultimateCooldownSeconds, reason: noCooldown ? `no cooldown (Whirlwind Tango): cast back to back (${round(ultimateRate)} vs ${round(slotRate)} per second of the slot)` : `unlocked in the Vigilant state, ${vigilant.ultimateCooldownSeconds} s cooldown (the Full Bloom keyword's initial cooldown; provisional)` };
  } else if (ultimate && vigilant?.softStorm?.blocksUse) ultimatePlan = { mode: softStorm && enhancedShare > 0 ? "triggered" : "unused", reason: softStorm && enhancedShare > 0 ? `Soft Storm: triggered once per ${softStorm.every} Enhanced uses (no use time), ${ultimatePenalty}% additional Ultimate Damage` : "Soft Storm: the Magi cannot use it, and no Enhanced use triggers it" };
  else if (fullBloomOn) ultimatePlan = { mode: "fullBloom", cooldownSeconds: KEYWORDS.fullBloom.ultimateCooldownSeconds, reason: `cast whenever ready while Full Bloom lasts (${KEYWORDS.fullBloom.ultimateCooldownSeconds} s initial cooldown, keyword Full Bloom${heroTraits?.nourish?.ultimateCdrPercent ? `; Gentle Zephyr +${heroTraits.nourish.ultimateCdrPercent}% additional Ultimate Cooldown Recovery Speed per Nourishment stack held at the cast` : ""})` };
  const ultimateSpecial = ultimatePlan && (ultimatePlan.mode === "vigilant" || ultimatePlan.mode === "fullBloom") ? { ...ultimate, role: "special", cooldownSeconds: ultimatePlan.cooldownSeconds / (ultimate.cooldownRecoveryFactor || 1), isUltimate: true } : null;
  if (ultimateSpecial) { specials.push(ultimateSpecial); specials.sort((a, b) => b.cooldownSeconds - a.cooldownSeconds); }
  const ready = new Map(specials.map((item) => [item.name, 0]));
  const buffs = [];
  const events = [];
  const persistentCoveredUntil = new Map();
  let strikeEvents = false;
  // Read-only for the tick engine (src/tick-minions.js): each use of the cycle with the time it takes, and on each event the use that dealt it
  // (`use`), or `triggered` for a hit that takes no use time. No figure reads these.
  const useLog = [];
  let useIndex = null;
  let nextUses = null; // { values: [...], until } from an Empower "next N uses" buff (Frost Release)
  // The birth skill (chunk 10): AI subtree 488927 casts the NPC's spawn stone before anything else, in that stone's speed type.
  const spawnSeconds = resolved.spawn ? resolved.spawn.useTime / (resolved.spawn.speedType === "attack-speed" ? attackSpeedFactor : resolved.spawn.speedType === "cast-speed" ? castSpeedFactor : 1) : 0;
  let time = summonCast + spawnSeconds;
  let guard = 0;
  const activeAt = (at) => buffs.filter((buff) => buff.from <= at + 1e-9 && at < buff.until - 1e-9);
  const useTimeOf = (skill, at) => {
    const speedBuff = combineBuffs(activeAt(at), skill.type, skill).attackSpeedAdditionalFactor;
    return (skill.timing?.speedType === "attack-speed" ? skill.effectiveUseTimeSeconds / speedBuff : skill.effectiveUseTimeSeconds) / bondSpeedRatio(skill, at);
  };
  // Nourishment on the Magus (src: the trait text above nourishmentState). Exact expected value over the stack count: a
  // probability vector over 0 … max stacks. Trait Skill casts grant their stacks (capped) when the Magus is out; every Magus
  // skill use deals ×(1 + effect × stacks) with the stacks it holds at the use (stacks add: the text gives no "multiply" rule,
  // provisional) and then loses one stack with chance min(1, Σ lose + Σ per-stack × stacks) (one summed chance, provisional).
  // All stacks end 15 s after the last gain (one shared duration refreshed on gain, provisional). Full Bloom (Gentle Zephyr) is
  // entered each time the total granted reaches a multiple of its threshold (B6; and at the start with own buffs built).
  const nourishPlus = nourish ? heroTraits?.nourish || null : null;
  const traitMode = nourish?.autoTrait ? "cooldown" : traitSkill;
  const nourishCap = nourish ? Math.max(1, Math.round(nourish.maxStacks || 10)) : 0;
  // Run With the Wind (B6): Windrider replaces the press: 3 Nourishment (+ the moon's extra stack, provisional) per full channel of
  // 5 × 0.33 s ÷ (1 + Cast Speed), no cooldown (keyword Windrider), channelled whenever the Trait Skill switch is on.
  const windrider = nourish && nourishPlus?.windrider ? nourishPlus.windrider : null;
  // The moon's extra stack (3090381) is routed to the Spirit Magi only, not to Synthetic Troops (2026-10-31).
  const moonStacks = troopNourish ? 0 : nourish?.extraStacksPerTraitCast || 0;
  const nourishGain = !nourish ? 0 : windrider ? windrider.stacks + moonStacks : nourish.stacksPerTraitCast + moonStacks;
  // "100% of your Empower Skill Effect bonus is also applied to Spirit Magi's Nourishment" and Grow With Them's Origin share (B6):
  // the shared bonuses in one Nourishment Effect factor (src/moto-iris-traits.js; plain "+X% Empower Skill Effect" lines only).
  const nourishEffectFactor = nourishPlus?.effectFactor ?? 1;
  const nourishEffectValue = nourish ? nourish.effectPercent * nourishEffectFactor : 0;
  // Gentle Zephyr (label 3020103 "Nourishment only raises the Ultimate's damage"; buff 82201's affix 192297 row 2): the Ultimate keeps the bonus.
  const nourishEffectAt = (ultimateCast) => nourish?.noLossNoBonus && !ultimateCast ? 0 : nourishEffectValue;
  const nourishEffect = nourishEffectAt(false);
  // The press runs on the Trait Skill's own cooldown: Split 306494's header 5 s ÷ max(0.1, attr 6007 on the skill's tags). The client's
  // skill cooldown routine (0x141e2eae0) has no Trait Skill exception, and 548784 and 101080098 press with checkCD on. Windrider has none.
  const traitCdr = batch6?.summoner?.cooldownRecovery;
  const traitCooldownSpeed = traitCdr ? Math.max(0.1, (1 + traitCdr.increasedPercent / 100) * traitCdr.additionalFactor) : 1;
  const traitCooldown = windrider ? windrider.intervalSeconds : (nourish?.traitCooldownSeconds || 5) / traitCooldownSpeed;
  const traitCasts = !nourish || traitMode === "none" ? [] : traitMode === "summon" ? [0] : Array.from({ length: Math.ceil(horizon / traitCooldown) }, (_, index) => index * traitCooldown);
  // Nourishing Spring Rain on a Synthetic Troop (B6): its loss chance lowered by 2% per 1% of the Magi's Enhanced-skill chance.
  const lossReduction = troopNourish ? Math.max(0, troopNourish.reductionPercent || 0) : 0;
  let nourishDist = nourish ? Object.assign(new Array(nourishCap + 1).fill(0), { 0: 1 }) : null;
  let nourishNext = 0, nourishLastGain = -Infinity, nourishGained = 0, fullBloomCount = 0;
  // The lowest unclamped loss chance a loss roll met (with the stacks it met it at), over the whole cycle the figures read
  // (Nourishment starts at 0: user decision 2026-11-30; the windows, the recount, the sustained figure). A loss line moves nothing where every such
  // roll is certain without it (B1 2026-11-30: Socialite's +8% under Gentle Zephyr, whose Ultimate rolls at 8+ stacks). src/line-coverage.js.
  let lossRoll = null;
  const fullBloomEntries = [];
  if (bloomHeld && heroTraits?.prebuilt !== false && traitMode !== "none") fullBloomEntries.push({ at: summonCast, until: summonCast + nourish.fullBloom.durationSeconds, prebuilt: true });
  const inFullBloom = (at) => fullBloomEntries.some((entry) => entry.at <= at + 1e-9 && at < entry.until - 1e-9);
  const nourishExpire = (at) => { if (nourishDist && at - nourishLastGain >= (nourish.durationSeconds ?? 15) - 1e-9 && nourishDist[0] < 1) nourishDist = Object.assign(new Array(nourishCap + 1).fill(0), { 0: 1 }); };
  const nourishGrants = (at) => {
    if (!nourishDist) return;
    // Grants land when the Magus is out (a Trait cast during the summon reaches it at its first use).
    while (nourishNext < traitCasts.length && traitCasts[nourishNext] <= at + 1e-9) {
      const castAt = Math.max(traitCasts[nourishNext++], summonCast);
      nourishExpire(castAt);
      const next = new Array(nourishCap + 1).fill(0);
      nourishDist.forEach((p, n) => { next[Math.min(nourishCap, n + nourishGain)] += p; });
      nourishDist = next; nourishLastGain = castAt; nourishGained += nourishGain;
      if (nourish.fullBloom && Math.floor(nourishGained / nourish.fullBloom.totalStacks + 1e-9) > fullBloomCount) {
        fullBloomCount = Math.floor(nourishGained / nourish.fullBloom.totalStacks + 1e-9);
        if (bloomHeld || !fullBloomEntries.length) fullBloomEntries.push({ at: castAt, until: castAt + nourish.fullBloom.durationSeconds });
      }
    }
  };
  const nourishUse = (at, { ultimateCast = false } = {}) => {
    if (!nourishDist) return { factor: 1, stacks: 0 };
    nourishGrants(at);
    nourishExpire(at);
    const dist = nourishDist.slice();
    const stacks = dist.reduce((total, p, n) => total + p * n, 0);
    // Gentle Zephyr: no loss on non-Ultimates (B6: the Ultimate still rolls its loss).
    if (!nourish.noLossNoBonus || ultimateCast) {
      const next = new Array(nourishCap + 1).fill(0);
      nourishDist.forEach((p, n) => { const raw = nourish.loseChancePercent + nourish.losePerStackPercent * n - lossReduction; if (n > 0 && p > 1e-9 && (lossRoll === null || raw < lossRoll.chancePercent)) lossRoll = { stacks: n, chancePercent: raw }; const lose = n > 0 ? Math.min(1, Math.max(0, raw) / 100) : 0; next[n] += p * (1 - lose); if (n > 0) next[n - 1] += p * lose; });
      nourishDist = next;
    }
    const effectPercent = nourishEffectAt(ultimateCast);
    // `after`: the stacks once this use's loss roll is done (the Frost Magus's Frostbite Rating reads the stacks at its hit, src/minion-frostbite.js).
    return { factor: 1 + effectPercent / 100 * stacks, stacks, dist, effectPercent, after: nourishDist.slice() };
  };
  // Nature's Party (revived, B6): Nourishment's per-Magus base effects per stack (Fire: crit, Rock: added Physical from Armor;
  // Thunder: Numbed and its Lightning bonus, Erosion: Deterioration, both settled after the cycle).
  const party = isSpiritMagus && nourish ? heroTraits?.party || null : null;
  const partyFire = party?.fire && resolved.key === "fire-magus" ? party.fire : null;
  const partyRock = party?.rock && resolved.key === "rock-magus" && party.rock.perStack > 0 ? party.rock : null;
  // Frostbite this Minion inflicts on the dummy (G5, 2026-11-14; src/minion-frostbite.js, provisional): its skills with a Frostbite chance on
  // their Cold hits (game affix 4826069: Permafrost Cast, Ice Earthshaker), each landing an infliction at its cast's share (the Enhanced-skill
  // chance) for each Magus out, its rating the Magus's field 2007015: your Frostbite Rating through the summon's 11905909, + Nature's Party's
  // 5 per Nourishment stack held at the hit (1953125, the stacks after the use's loss roll). The dummy-state reading is the planner's.
  const frostbiteChances = new Map(skills.filter((item) => !item.buffOnly && item.percent > 0 && (item.type === "Cold" || (item.baseType === "Cold" && (item.conversion?.percent ?? 100) < 100))).map((item) => [item.name, minionSkillFrostbiteChance(item.name)]).filter(([, chance]) => chance > 0));
  // Elemental Protocol (G1, 2026-12-01; src/module-protocols.js moduleElementalProtocol, provisional): this module's Minions' Frostbite chance
  // (field 2006490 +p1) on a hit that carries Cold, which the random element (attr 5126) gives a third of the hits: each hit rolls c × 1/3,
  // its rating the Minion's own field 2007015 (10: no share of yours reaches a module); a row converted to Cold carries Cold on every hit.
  // The summary keeps the chance's source.
  const protocolFrostbite = new Map(elementalProtocol ? skills.filter((item) => item.gainedParts?.length && item.percent > 0).map((item) => [item.name, { chance: wholePercentRoll(Math.min(100, elementalProtocol.chances.Frostbite)), share: item.type === "Cold" ? 1 : elementalProtocol.randomShare }]).filter(([, item]) => item.chance > 0) : []);
  for (const [name, item] of protocolFrostbite) if (!frostbiteChances.has(name)) frostbiteChances.set(name, item.chance);
  const frostbiteShare = frostbiteChances.size ? summonFrostbiteShare(resolved.summon) : null;
  const frostbitePerStack = frostbiteChances.size && party?.frost && resolved.key === "frost-magus" ? Number(party.frost.maxFrostbitePerStack) || 0 : 0;
  const frostbiteOwnerField = Number(frostbite?.ownerField ?? MINION_FROSTBITE.baseRating);
  const frostbiteInflictions = [];
  const frostbiteRatings = (dist) => dist ? dist.map((p, n) => [minionFrostbiteRating({ ownerField: frostbiteOwnerField, share: frostbiteShare, extra: frostbitePerStack * n }), p]).filter(([, p]) => p > 0) : [[minionFrostbiteRating({ ownerField: frostbiteOwnerField, share: frostbiteShare }), 1]];
  const nourishedDamage = (skill, combined, extraAdditionalPercent, nourishment) => {
    let total = 0;
    nourishment.dist.forEach((p, n) => {
      if (!(p > 0)) return;
      const buff = partyFire && n > 0 ? { ...(combined || { additionalFactor: 1, critRating: 0, critRatingPercent: 0, critDamagePercent: 0, attackSpeedAdditionalFactor: 1, labels: [] }), critRatingPercent: (combined?.critRatingPercent || 0) - partyFire.critRatingPerStack * n, critDamageFactor: (combined?.critDamageFactor ?? 1) * (1 + partyFire.critDamagePerStack * n / 100) } : combined;
      const flat = partyRock && n > 0 && (skill.type === "Physical" || skill.baseType === "Physical") ? Math.min(partyRock.capTotal, partyRock.perStack * n) : 0;
      total += p * skill.perHit(buff, extraAdditionalPercent, flat) * (1 + nourishment.effectPercent / 100 * n);
    });
    return total;
  };
  // Full Bloom (buff 82200 [566637184, [50]]): node 114 turns the Minion Attack / Cast Speed bonuses into additional Attack / Spell Damage while
  // it lasts, at p0 ÷ 100 per 1%: one write from the increased bonus (mod 3), one from the additional bonus (mod 4), so two factors. The
  // Magus's skills take its speed type (attack-speed: Attack, cast-speed: Spell; provisional).
  // The node 114 rows read the Magus's attributes live with the hit's query (research/node-114-trace-2026-11-03.md), so the speed buffs it holds at
  // the cast are in them (F2 2026-11-30, research/iris-22t-hero-traits-check-2026-11-30.md): Thundercloud Surge's buff 10540 holds affix 350871,
  // an untagged attr 6001 mod 4 write (+35% × its Empower Effect), so its additional Attack Speed joins the mod-4 factor (`heldAttackFactor`, the
  // held self buffs' additional Attack Speed product at the cast; every held buff the cycle's use time reads).
  // Bond's increased speed in it follows the stacks held at the cast while Bond builds (bondRamp; user decision 2026-11-30).
  const fullBloomShare = (skill, heldAttackFactor = 1, at = null) => {
    if (!bloomHeld) return 1;
    const which = skill.timing?.speedType === "attack-speed" ? "attack" : "cast";
    const held = which === "attack" ? heldAttackFactor : 1;
    const additional = (lines.speed.filter((line) => line[which] && line.additional).reduce((product, line) => product * (1 + line.value / 100), held) - 1) * 100;
    const share = KEYWORDS.fullBloom.speedSharePercent / 100;
    const bondMissing = bondRamp && at != null ? BOND.speedPerStack * Math.max(0, bond.maxStacks - bond.stacksAt(at, summonCast)) : 0;
    return (1 + share * (speedSums[which] - bondMissing) / 100) * (1 + share * additional / 100);
  };
  // Overload's clock (Moto – Order Calling; src/moto-iris-traits.js): the windows from t = 0, then its average (the steady window starts at
  // 20 s). Ramps when own buffs are not pre-built (B6): a Merged Magus's Breeze from 5 on merging (t = 0), +1 per second and the Ultimate's gains.
  const overloadCycle = heroTraits?.overloadCycle || null;
  const overloadAverage = overloadCycle ? overloadCycle.uptime + (1 - overloadCycle.uptime) * overloadCycle.offRatio : 1;
  const breezeRamp = breeze && heroTraits?.prebuilt === false ? breeze : null;
  let ultimateCasts = 0;
  const rampRatio = (at) => {
    let ratio = 1;
    if (overloadCycle) ratio *= at >= 20 ? overloadAverage : at % overloadCycle.periodSeconds < overloadCycle.durationSeconds ? 1 : overloadCycle.offRatio;
    if (breezeRamp) ratio *= (1 + KEYWORDS.breeze.perStackPercent * vigilantBreezeAt(vigilant, breezeRamp.max, at, ultimateCasts) / 100) / (1 + KEYWORDS.breeze.perStackPercent * breezeRamp.max / 100);
    return ratio;
  };
  const land = (skill, at, weight, extraAdditionalPercent = 0, nourishment = { factor: 1, stacks: 0 }, landAtOverride = null) => {
    if (skill.buffOnly || !(skill.percent > 0)) return;
    const landAt = landAtOverride ?? at + useTimeOf(skill, at);
    const nourishTag = nourishDist ? { nourishmentStacks: nourishment.stacks, nourishmentFactor: nourishment.factor, nourishedShare: nourishment.dist ? 1 - (nourishment.dist[0] || 0) : 0 } : {};
    const bloom = bloomHeld && inFullBloom(at) ? fullBloomShare(skill, activeAt(at).length ? combineBuffs(activeAt(at), skill.type, skill).attackSpeedAdditionalFactor || 1 : 1, at) : 1;
    const ramp = rampRatio(landAt);
    const useTag = landAtOverride === null ? { use: useIndex } : { triggered: true };
    if (skill.kind === "persistent") {
      // One ground effect at a time (a recast refreshes it): ticks once per second over the assumed duration, only for
      // seconds not already covered by the previous cast. Nourishment ("damage dealt by this skill") lifts every tick.
      const ticks = Math.max(1, Math.round(skill.persistentSeconds || 1));
      // A recast refreshes the area, so a held area ticks once per second whatever the cast rate (chunk 10: at a use under 1 s the old per-use window dropped every tick).
      let atTick = Math.max(landAt, persistentCoveredUntil.get(skill.name) ?? -Infinity);
      for (; atTick < landAt + ticks - 1e-9 && atTick < horizon; atTick += 1) events.push({ time: atTick, skill: skill.name, type: skill.type, damage: skill.perHit(null) * count * weight * nourishment.factor * bondDamageRatio(skill, atTick) * bloom * ramp, weight, buffed: false, ...nourishTag, ...useTag, tick: atTick - landAt });
      persistentCoveredUntil.set(skill.name, atTick);
      return;
    }
    const active = activeAt(landAt).filter((buff) => buff.skill !== skill.name || buff.selfApplies !== false);
    const combined = active.length ? combineBuffs(active, skill.type, skill) : null;
    // Census batch 6: an Enhanced Skill's extra hits / damage while an Empower buff holds them; double / triple cast explosions' crit damage.
    const extraHits = skill.role === "enhanced" ? combined?.enhancedExtraHits || 0 : 0;
    const enhancedFactor = skill.role === "enhanced" && combined?.enhancedAdditionalPercent ? 1 + combined.enhancedAdditionalPercent / 100 : 1;
    const hitsHere = (skill.hitsPerUse + extraHits) * enhancedFactor;
    const perHitHere = (buff, extraPercent) => skill.multiCast ? (1 - skill.multiCast.share) * skill.perHit(buff, extraPercent) + skill.multiCast.share * skill.perHit({ ...(buff || { additionalFactor: 1, critRating: 0, critRatingPercent: 0, critDamagePercent: 0, attackSpeedAdditionalFactor: 1, labels: [] }), critDamageFactor: (buff?.critDamageFactor ?? 1) * skill.multiCast.critFactor }, extraPercent) : skill.perHit(buff, extraPercent);
    const buffed = Boolean(combined && (combined.additionalFactor !== 1 || combined.critRating || combined.critRatingPercent || combined.critDamagePercent)) || extraAdditionalPercent > 0;
    const partyPerHit = Boolean((partyFire || partyRock) && nourishment.dist);
    const castDamage = (partyPerHit ? nourishedDamage(skill, combined, extraAdditionalPercent, nourishment) * hitsHere * count * weight : perHitHere(combined, extraAdditionalPercent) * hitsHere * count * weight * nourishment.factor) * bondDamageRatio(skill, landAt) * bloom * ramp;
    const eventBase = { skill: skill.name, type: skill.type, weight, buffed, buff: buffed ? combined?.labels.join(" + ") || "next-use bonus" : null, ...nourishTag, ...useTag };
    // A skill that strikes while its projectile flies (Lightning Surge, G1): one event per strike, the first one interval after the cast's end,
    // each a strike's share of the cast's damage, read at the cast (its Nourishment, Full Bloom and buffs; the strikes do not re-read them).
    if (skill.strikes) {
      // The steady figure attributes a strike to its cast (castAt), so a cast's strikes count whole on either edge of the steady window.
      for (let k = 1; k <= skill.strikes.count; k++) events.push({ time: landAt + k * skill.strikes.intervalSeconds, castAt: landAt, ...eventBase, damage: castDamage / skill.strikes.count, strike: k, tick: k * skill.strikes.intervalSeconds });
      strikeEvents = true;
    } else events.push({ time: landAt, ...eventBase, damage: castDamage });
    if (frostbiteChances.has(skill.name)) {
      const stacks = nourishment.after ?? nourishment.dist ?? (nourishDist ? nourishDist.slice() : null);
      // Elemental Protocol: each of the cast's hits rolls the chance × the Cold share; each Minion's cast happens at its share.
      const protocol = protocolFrostbite.get(skill.name);
      const probability = protocol ? 1 - (1 - Math.min(1, weight) * (1 - (1 - protocol.chance / 100 * protocol.share) ** Math.max(1, hitsHere))) ** Math.max(1, count) : 1 - (1 - Math.min(1, weight) * frostbiteChances.get(skill.name) / 100) ** Math.max(1, count);
      frostbiteInflictions.push({ time: landAt, probability, ratings: frostbiteRatings(stacks), stacks: stacks ? stacks.reduce((total, p, n) => total + p * n, 0) : 0 });
    }
  };
  // Census batch 6 (src/minion-sentry-batch6.js): Frost Release's stacks multiply on a recast while next-use bonuses remain ("Stacks up to 5
  // time(s)", "Multiple stacks of the skill effect multiply."); at Stage 4 every 5 other casts trigger it; Frequent Quake's triggered
  // Base / Enhanced Skill (or Ultimate) while the Empower buff lasts; Pummel's buff after each Onslaught Punch; Forging's Ultimate stacks.
  const applyOwnBuff = (special, at) => {
    for (const buff of buffs) if (buff.skill === special.name && buff.until > at) buff.until = at;
    buffs.push({ ...special.selfBuff, from: at, until: at + special.selfBuff.durationSeconds, skill: special.name });
    if (special.selfBuff.nextUses) {
      const left = batch6Plan.frostRelease?.stacking && nextUses && at < nextUses.until - 1e-9 ? nextUses.values : [];
      const values = special.selfBuff.nextUses.map((value, index) => index < left.length ? ((1 + value / 100) * (1 + left[index] / 100) - 1) * 100 : value);
      nextUses = { values, until: at + special.selfBuff.durationSeconds, skill: special.name };
    }
  };
  const frostTrigger = batch6Plan.frostRelease?.triggerEvery ? specials.find((item) => item.name === "Frost Release") || skills.find((item) => item.name === "Frost Release") || null : null;
  let otherCasts = 0;
  const empowerName = skills.find((item) => item.role === "special" && (item.tags || []).includes("Empower") && item.selfBuff)?.name || null;
  const quakeUltimate = batch6Plan.quake?.ultimate ? skills.find((item) => item.role === "ultimate" && item.percent > 0) || null : null;
  const quake = batch6Plan.quake && empowerName && specials.some((item) => item.name === empowerName) ? { interval: (batch6Plan.quake.seconds + batch6Plan.quake.extraSeconds) / (batch6Plan.quake.castSpeed ? castSpeedFactor : 1) } : null;
  let nextQuake = quake ? summonCast : Infinity, quakeCasts = 0;
  const quakeUntil = (limit) => {
    while (quake && nextQuake <= limit + 1e-9 && nextQuake < horizon) {
      const at = nextQuake;
      nextQuake += Math.max(0.05, quake.interval);
      if (!buffs.some((buff) => buff.skill === empowerName && buff.from <= at + 1e-9 && at < buff.until - 1e-9)) continue;
      if (quakeUltimate) { land(quakeUltimate, at, 1, 0, { factor: 1, stacks: 0 }, at); quakeUltimate.usesInCycle += 1; }
      else if (basic) {
        if (1 - enhancedShare > 0) { land(basic, at, 1 - enhancedShare, 0, { factor: 1, stacks: 0 }, at); basic.usesInCycle += 1 - enhancedShare; }
        if (enhanced && enhancedShare > 0) { land(enhanced, at, enhancedShare, 0, { factor: 1, stacks: 0 }, at); enhanced.usesInCycle += enhancedShare; }
      }
      quakeCasts += 1;
    }
  };
  const ultimateUses = [];
  const ultimateStackPercent = (at) => {
    const plan = batch6Plan.ultimateStacks;
    if (!plan) return 0;
    const stacks = Math.min(plan.cap, 1 + ultimateUses.filter((use) => use > at - plan.seconds - 1e-9).length);
    ultimateUses.push(at);
    return ((1 + plan.percent / 100) ** stacks - 1) * 100;
  };
  while (time < horizon && guard++ < 100000) {
    nourishGrants(time);
    quakeUntil(time);
    const special = specials.find((item) => ready.get(item.name) <= time + 1e-9 && (!item.isUltimate || ultimatePlan.mode !== "fullBloom" || inFullBloom(time)));
    if (special) {
      const nourishment = nourishUse(time, { ultimateCast: Boolean(special.isUltimate) });
      // Gentle Zephyr: the Ultimate's cooldown recovers faster by +X% additional per Nourishment stack (record 430463584: a live attr 6007 mod 4
      // = p0 × GetBuffStack(82201)), read at the stacks left after the cast's own loss roll (F5, user decision 2026-11-30; inferred: the order of
      // the loss roll against the cooldown start and whether the cooldown reads the live value each frame are not traced; open question
      // iris-zephyr-cooldown-stacks).
      const afterLoss = nourishment.after ? nourishment.after.reduce((total, p, n) => total + p * n, 0) : nourishment.stacks;
      const cdr = special.isUltimate && ultimatePlan.mode === "fullBloom" ? 1 + (heroTraits?.nourish?.ultimateCdrPercent || 0) * afterLoss / 100 : 1;
      ready.set(special.name, time + special.cooldownSeconds / cdr);
      // A recast refreshes the skill's own buff (the Empower cooldown is shorter than its 6 s duration); it does not stack.
      if (special.selfBuff) applyOwnBuff(special, time);
      for (const after of batch6Plan.afterSkillBuffs.filter((item) => item.trigger === special.name)) buffs.push({ additionalPercent: after.additionalPercent, skills: after.skills, durationSeconds: after.durationSeconds, from: time, until: time + after.durationSeconds, skill: `${after.trigger}: ${after.skills.join(", ")} buff`, source: after.source });
      const stacked = special.isUltimate && batch6Plan.ultimateStacks ? ((1 + ultimatePenalty / 100) * (1 + ultimateStackPercent(time) / 100) - 1) * 100 : special.isUltimate ? ultimatePenalty : 0;
      if (!special.batch6Triggered) { useIndex = useLog.length; useLog.push({ start: time, skills: [special.name], seconds: Math.max(1e-3, useTimeOf(special, time)) }); }
      land(special, time, 1, stacked, nourishment, special.batch6Triggered ? time : null);
      if (special.isUltimate) ultimateCasts += 1;
      special.usesInCycle += 1;
      if (special.name === "Frost Release") otherCasts = 0;
      // A triggered special (Harvest Time's preparation) takes no use time.
      if (special.batch6Triggered) continue;
      // A zero-cooldown special (the Merged Magus's Ultimate with Whirlwind Tango) must still advance time.
      time += Math.max(1e-3, useTimeOf(special, time));
      continue;
    }
    if (!basic) {
      // Every skill is on cooldown and there is no filler: idle until the next one is ready.
      const next = Math.min(...specials.map((item) => ready.get(item.name)));
      if (!Number.isFinite(next) || next <= time) break;
      time = next;
      continue;
    }
    // Basic slot: the Base Skill, or the Enhanced Skill with the Enhanced-skill chance (expected-value blend of both casts).
    const bonus = nextUses && time < nextUses.until - 1e-9 && nextUses.values.length ? nextUses.values.shift() : 0;
    const baseWeight = 1 - enhancedShare;
    const slotNourishment = nourishUse(time); // one cast, one loss roll, whichever of the two skills it is
    useIndex = useLog.length;
    useLog.push({ start: time, skills: [...(baseWeight > 0 ? [basic.name] : []), ...(enhancedShare > 0 ? [enhanced.name] : [])], slot: true, seconds: 0 });
    if (baseWeight > 0) { land(basic, time, baseWeight, bonus, slotNourishment); basic.usesInCycle += baseWeight; }
    if (enhancedShare > 0) { land(enhanced, time, enhancedShare, bonus, slotNourishment); enhanced.usesInCycle += enhancedShare; }
    // Soft Storm (revived, B6): every N Enhanced uses trigger the Ultimate, landing with the Enhanced Skill (no use time).
    if (ultimatePlan?.mode === "triggered" && enhancedShare > 0) {
      const weight = enhancedShare / softStorm.every;
      land(ultimate, time, weight, ultimatePenalty, { factor: 1, stacks: 0 }, time + useTimeOf(enhanced, time));
      ultimateCasts += weight;
    }
    const slotSeconds = baseWeight * useTimeOf(basic, time) + (enhancedShare > 0 ? enhancedShare * useTimeOf(enhanced, time) : 0);
    useLog[useIndex].seconds = slotSeconds;
    time += slotSeconds;
    // Frost Release at Stage 4 (its own text): every 5th other cast triggers it (its hit and its buff, no use time).
    if (frostTrigger && ++otherCasts >= batch6Plan.frostRelease.triggerEvery) {
      otherCasts = 0;
      if (frostTrigger.selfBuff) applyOwnBuff(frostTrigger, time);
      land(frostTrigger, time, 1, 0, { factor: 1, stacks: 0 }, time);
      frostTrigger.usesInCycle += 1;
    }
  }
  // A strike skill's events land after later casts: the list is put in time order (stable), as the readers of its last time expect.
  if (strikeEvents) {
    events.sort((a, b) => a.time - b.time);
    // The strike count is provisional (open question thunder-magus-surge-strikes): listed with the recount's assumptions where the skill is cast.
    for (const item of skills.filter((entry) => entry.strikes && events.some((event) => event.skill === entry.name))) assumptions.push({ id: `minionStrikes:${item.name}`, value: item.strikes.count, text: `${item.name}: ${item.strikes.count} strikes per cast (its bolt lives ${item.strikes.lifeSeconds} s and strikes every ${item.strikes.intervalSeconds} s, one hit each on the dummy, the first one interval after the cast; best case: the bolt stays within the chain's 12 m of the dummy; provisional, open question thunder-magus-surge-strikes).` });
  }
  // Nature's Party (B6, provisional): the Thunder Magus Numbs the dummy on its Nourished hits (one stack per hit, at most one per
  // 0.2 s, 2 s each, up to 10: keyword Numbed), each stack +5% Lightning Damage taken on its Lightning hits (the Magus's own hits
  // here), and +2% additional Lightning Damage per Nourishment stack against the Numbed dummy; the Erosion Magus inflicts
  // Deterioration on its Nourished Erosion hits (60% of the Erosion damage dealt as True Damage when each 1 s stack ends; the
  // player's Deterioration lines are not the Minion's).
  let partySettled = null;
  if (party && (resolved.key === "thunder-magus" && party.thunder || resolved.key === "erosion-magus" && party.erosion)) {
    const steady = events.filter((event) => event.time >= 20 && event.time < horizon);
    const nourishedHits = steady.reduce((total, event) => total + (event.weight ?? 1) * (event.nourishedShare || 0), 0) / Math.max(1e-9, horizon - 20);
    if (resolved.key === "thunder-magus" && party.thunder) {
      // The stacks the dummy holds (F7, user decision 2026-11-30): one stack per infliction (one per 0.2 s, 2 s each), up to 10, as the planner
      // reads your own Lightning hits filling the store (client 0x141ef1180: a Numbed dummy takes more stacks from each attacker's Lightning hits,
      // a stack per 10% of Max Life and Energy Shield, and the Magus's Lightning-masked hits are far larger than a player's). G4 had read the
      // follower's store rule (1 stack with no Lightning hit of yours): ×1/1.37 here, kept as an alternative (open question
      // thunder-magus-wicked-lightning-mask).
      // Each stack lasts the keyword's 2 s (field 2006881) × the Magus's Ailment Duration (a summon support's, e.g. Ailment Termination's −30%).
      const numbedDuration = 2 * ailmentDurationFactor("Numbed");
      const inflicted = Math.min(10, Math.min(nourishedHits, 1 / party.thunder.intervalSeconds) * numbedDuration);
      const stacks = inflicted;
      const shareOf = new Map(skills.map((item) => [item.name, item.lightningShare ?? (item.type === "Lightning" ? 1 : 0)]));
      // The Magus is the Numbed's caster: its Numbed Effect lines (Assassin's Dirge through Comradeship) scale the keyword's +5% per stack.
      const numbedPerStack = 0.05 * product(lines.numbedEffect);
      for (const event of events) {
        const share = shareOf.get(event.skill) ?? (event.type === "Lightning" ? 1 : 0);
        if (!(share > 0)) continue;
        const factor = (1 + numbedPerStack * stacks) * (stacks > 0 ? 1 + party.thunder.percentPerStack * (event.nourishmentStacks || 0) / 100 : 1);
        event.damage *= 1 + share * (factor - 1);
      }
      partySettled = { magus: "Thunder", intervalSeconds: party.thunder.intervalSeconds, numbedDurationSeconds: round(numbedDuration), numbedStacks: round(stacks), numbedPerStackPercent: round(numbedPerStack * 100), inflictedStacks: round(inflicted), storeRule: "one stack per infliction, up to 10 (the Magus's Lightning hits fill the store, as yours do; user decision 2026-11-30)", lightningShare: round(shareOf.get(skills.find((item) => item.role === "basic")?.name) ?? 0), nourishedHitsPerSecond: round(nourishedHits) };
    } else {
      // 1953125 row 10: field 2006884 = 100 on the Erosion Magus, no Nourishment gate: every Erosion hit, Nourished or not.
      for (const event of events) if (event.type === "Erosion") event.damage *= 1.6;
      partySettled = { magus: "Erosion", deteriorationShare: 0.6, nourishedHitsPerSecond: round(nourishedHits) };
    }
  }
  // "… for recently summoned Minions" (src/recently-summoned.js; G4 2026-11-23): held on the Self-Destruct troops when their summon is
  // recast on a schedule whose uses the record's trigger hears, the troop alive when the buff lands; otherwise Inactive with the reason.
  const recentLines = recentlySummonedLines(modifierTexts);
  const recentSummon = recentLines.length ? recentlySummonedState(recentLines, sdPlan ? { castInterval: sdPlan.castInterval, triggered: sdPlan.fuel, lifeSeconds: sdPlan.life } : {}) : null;
  if (recentLines.length) {
    const texts = new Set(recentLines.map((line) => line.text));
    for (let index = lines.unread.length - 1; index >= 0; index--) if (texts.has(clean(lines.unread[index].text))) lines.unread.splice(index, 1);
  }
  // Charge Calling (B6): the explosion loop replaces the troops' own attacks where it deals more (best case).
  if (sdPlan) {
    const sd = skills.find((item) => item.role === "selfDestruct");
    const perExplosion = sd.perHit(recentSummon?.held ? { additionalFactor: recentSummon.additionalFactor, critRating: recentSummon.critRating } : null);
    const loopDps = sdPlan.rate * perExplosion;
    const ownSteady = events.filter((event) => event.time >= 20 && event.time < horizon).reduce((total, event) => total + event.damage, 0) / (horizon - 20);
    sdPlan.perExplosion = perExplosion; sdPlan.loopDps = loopDps; sdPlan.ownDps = ownSteady; sdPlan.chosen = loopDps > ownSteady;
    if (sdPlan.chosen) {
      events.length = 0;
      const step = 1 / sdPlan.rate;
      // The first summon (G10, 2026-11-23): Fuel War with War's trigger (record 491897344: node 2320 behind gate 206 with `inCdOnCreating`
      // and `noCdOnPlayerInit` true, the raw catalog row, and an enemy within 20 m) is ready at engagement, as Activation Medium: Wind
      // Rhythm and Ice Lances: Permafrost (the same flag pair; the flags' meaning inferred), so the first triggered summon is at 0 s and
      // needs no player cast (the skills-start-ready rule, user 2026-10-22); its node-2320 cast is read as having no use time (inferred).
      // Without Fuel War the player's summon cast comes first.
      sdPlan.firstSummonSeconds = sdPlan.fuel ? 0 : summonCast;
      for (let at = sdPlan.firstSummonSeconds + sdPlan.life; at < horizon; at += step) events.push({ time: at, skill: sd.name, type: "Physical", damage: perExplosion, weight: 1, buffed: false });
      for (const item of skills) item.usesInCycle = 0;
    }
  }
  events.sort((a, b) => a.time - b.time);
  // Synthetic Troop ramp (own buffs not pre-built): one summon (+ Rally) per max(summon cast, its cooldown) from the first one (a
  // module: 4 s cooldown; Machine Guard / Spider Tank: none (Split cooldown 0); Grim Phantom: one every 1 s by itself), so the
  // 5 s / 20 s windows see fewer Minions; the steady window (from 20 s) is at the max.
  // Census batch 6: Activation Medium: Minion replenishes the Minions to their max when the fight starts (no ramp); Summon Grim Phantom:
  // Flicker divides the automatic summon interval by the summoner's Cooldown Recovery Speed (src/minion-sentry-batch6.js).
  const flickerFactor = batch6Plan.autoSummonCdr && batch6?.summoner?.cooldownRecovery ? Math.max(0.01, 1 + batch6.summoner.cooldownRecovery.increasedPercent / 100) * batch6.summoner.cooldownRecovery.additionalFactor : 1;
  if (troopCount && !prebuilt && !sdPlan?.chosen && count > troopCount.perCast && !batch6Plan.troop.replenish) {
    const interval = resolved.autoSummonSeconds ? resolved.autoSummonSeconds / flickerFactor : Math.max(summonCast, resolved.family === "module" ? resolved.summonCooldownSeconds || 0 : skillTimingSs13[resolved.summon]?.cooldown || 0);
    const outAt = (at) => Math.min(count, troopCount.perCast * (1 + Math.floor(Math.max(0, at - summonCast - spawnSeconds) / interval + 1e-9)));
    for (const event of events) { event.minionsOut = outAt(event.time); event.damage *= event.minionsOut / count; }
    troopCount.rampIntervalSeconds = interval;
    troopCount.fullAt = summonCast + Math.ceil(count / troopCount.perCast - 1) * interval;
  }
  const windowAverage = (seconds) => events.filter((event) => event.time < seconds).reduce((total, event) => total + event.damage, 0) / seconds;
  const steadyFrom = 20, steadyTo = horizon;
  // The dummy's Frostbite from this Minion's landings (src/minion-frostbite.js): held share, rating and Cold Damage taken over the cycle.
  let frostbiteSummary = null;
  if (frostbiteChances.size) {
    const hold = minionFrostbiteHold(sdPlan?.chosen ? [] : frostbiteInflictions, { durationSeconds: MINION_FROSTBITE.durationSeconds * ailmentDurationFactor("Frostbite"), steadyFrom, steadyTo });
    const steadyLandings = frostbiteInflictions.filter((item) => item.time >= steadyFrom && item.time < steadyTo);
    const weightSum = steadyLandings.reduce((total, item) => total + item.probability, 0);
    const averageStacks = weightSum > 0 ? round(steadyLandings.reduce((total, item) => total + item.probability * item.stacks, 0) / weightSum) : 0;
    const skillNames = [...frostbiteChances.keys()];
    frostbiteSummary = {
      skills: skillNames, chancePercent: Math.max(...frostbiteChances.values()), ...(protocolFrostbite.size ? { chanceSource: `${elementalProtocol.source} (game affix ${elementalProtocol.affix}: +${elementalProtocol.chances.Frostbite}% Frostbite chance for this module's Minions; a hit carries Cold a third of the time, attr 5126's random element)` } : {}), ownerField: round(frostbiteOwnerField), share: frostbiteShare, perStack: frostbitePerStack, averageStacks, ...hold,
      ratingRule: `${frostbiteShare ? `your Frostbite Rating ${round(frostbiteOwnerField)} (10 + your Max Frostbite Rating lines) shared by ${resolved.summon} (game affix 11905909)` : `${MINION_FROSTBITE.baseRating} (field 2007015)`}${frostbitePerStack ? ` + ${frostbitePerStack} per Nourishment stack held at the hit (Nature's Party, game row 1953125; ${averageStacks} on average)` : ""}, max ${MINION_FROSTBITE.ratingCap}`,
      reason: hold.inflictionsPerSecond > 0 ? null : `${skillNames.join(" and ")} never land${enhanced && skillNames.includes(enhanced.name) && enhancedShare === 0 ? ` (${enhanced.name} is the Enhanced Skill, at a ${round(magus?.enhancedChancePercent ?? 0)}% Enhanced-skill chance)` : ""}`
    };
  }
  // A strike's steady time is its cast's (G1: castAt), so the strike skill's steady figure is whole casts.
  const steadyAt = (event) => event.castAt ?? event.time;
  const steadyDps = events.filter((event) => steadyAt(event) >= steadyFrom && steadyAt(event) < steadyTo).reduce((total, event) => total + event.damage, 0) / (steadyTo - steadyFrom);
  const perSkill = skills.map((item) => {
    const own = events.filter((event) => event.skill === item.name && steadyAt(event) >= steadyFrom && steadyAt(event) < steadyTo);
    const dps = own.reduce((total, event) => total + event.damage, 0) / (steadyTo - steadyFrom);
    // A strike skill's cast is its first strike's event (G1).
    const casts = item.strikes ? own.filter((event) => event.strike === 1) : own;
    const uses = casts.reduce((total, event) => total + (event.weight ?? 1), 0);
    return { ...item, perHit: undefined, steadyDps: dps, steadyUsesPerSecond: (item.kind === "persistent" ? own.length : uses) / (steadyTo - steadyFrom), buffedShare: uses ? casts.filter((event) => event.buffed).reduce((total, event) => total + (event.weight ?? 1), 0) / uses : 0, inCycle: sdPlan?.chosen ? item.role === "selfDestruct" : item.role === "basic" || item.role === "special" || (item.role === "enhanced" && enhancedShare > 0) || (item.role === "ultimate" && ultimateCasts > 0) };
  });
  // Typed and tag-scoped Minion lines no damage skill of the cycle takes (a Cold line on a Fire Minion, an Area line on a projectile
  // Minion) and Multistrike lines with no Multistrike: listed as inactive with the reason, not as applied (core audit B7).
  const usedSkills = perSkill.filter((item) => item.inCycle && !item.buffOnly && item.percent > 0);
  for (const key of ["increased", "additional"]) {
    lines[key] = lines[key].filter((line) => {
      if (!line.type && !line.skillTag && !line.skillRole && !line.skillName && !line.rowKind) return true;
      if (usedSkills.some((item) => (item[key] || []).includes(line))) return true;
      lines.inactive.push({ ...line, reason: line.rowKind ? `no ${line.rowKind === "hit" ? "hit" : "Persistent"} row of the ${resolved.minion} in its cycle` : line.skillName ? `no ${line.skillName} in the ${resolved.minion}'s cycle` : line.skillRole ? `no ${line.skillRole === "ultimate" ? "Ultimate" : "Enhanced Skill"} of the ${resolved.minion} in its cycle` : line.skillTag ? `no ${line.skillTag} skill of the ${resolved.minion} in its cycle` : `the ${resolved.minion} deals no ${line.type} damage` });
      return false;
    });
  }
  // Cooldown Recovery Speed lines that no skill with a cooldown in the cycle takes (an Ultimate-scoped line without the Ultimate).
  lines.cooldownRecovery = lines.cooldownRecovery.filter((line) => {
    if (perSkill.some((item) => item.inCycle && item.timing?.cooldown > 0 && (!line.skillRole || line.skillRole === item.role))) return true;
    lines.inactive.push({ ...line, reason: line.skillRole ? `no ${line.skillRole === "ultimate" ? "Ultimate" : line.skillRole} skill of the ${resolved.minion} with a cooldown in its cycle` : `no skill of the ${resolved.minion} with a cooldown in its cycle` });
    return false;
  });
  const multistrikes = usedSkills.some((item) => item.multistrike);
  if (!multistrikes) for (const key of ["multistrikeChance", "multistrikeIncrement", "multistrikeIncrementAdditional"]) {
    lines.inactive.push(...lines[key].map((line) => ({ ...line, reason: msChance > 0 ? `the ${resolved.minion} has no Attack skill in its cycle (Multistrike is for Attacks)` : "no Minion Multistrike chance" })));
    lines[key] = [];
  }
  if (multistrikes) notes.push(`${resolved.minion}: Minion Multistrike ${round(msChance)}% → ${round(msChance / 100)} extra attacks per attack at +${round(msIncrement * (1 + msIncrementAdditional / 100))}% increasing damage each on its Attack skills (${usedSkills.filter((item) => item.multistrike).map((item) => `${item.name} ×${round(item.multistrike.damagePerCycle)} damage per use over ${round(item.multistrike.cycleIntervals)} use times`).join(", ")}; reference data glossary, provisional reading as for the player).`);
  const slotLabel = basic ? (enhanced && enhancedShare > 0 ? `${basic.name} (${round((1 - enhancedShare) * 100)}%) or ${enhanced.name} (${round(enhancedShare * 100)}%, ${round(enhanced.effectiveUseTimeSeconds)} s use) every ${round(basic.effectiveUseTimeSeconds)} s` : `${basic.name} every ${round(basic.effectiveUseTimeSeconds)} s`) : "no basic skill";
  const cycle = {
    summonCastSeconds: summonCast, spawnSeconds, summonCastSource: resolved.summonCastSource || null, summonCastBaseSeconds: summonCastBase, summonSpeedType, summonCastFactor,
    bond: bondActive ? { maxStacks: bond.maxStacks, intervalSeconds: bond.intervalSeconds, prebuilt: bond.prebuilt, fullAt: bond.prebuilt ? summonCast : summonCast + bond.maxStacks * bond.intervalSeconds } : null,
    rule: sdPlan?.chosen ? `Charge Calling held: ${round(sdPlan.rate)} Self-Destruct Protocol explosions/s (${sdPlan.fuel ? `Fuel War with War triggers the summon every ${round(sdPlan.castInterval)} s` : `the summon recast every ${round(sdPlan.castInterval)} s`}, ${sdPlan.perCast} troops per cast, at most ${sdPlan.maxAlive} alive, so a cast summons ${sdPlan.fillPerCast} when the earlier ones have exploded and nothing at the cap; each collides with the dummy and explodes ${round(sdPlan.life)} s after its summon (its charge, 0.4 s at the troop's Attack Speed, at most the keyword's 1 s; summoned at the dummy: best case)${sdPlan.capped ? ": the alive cap binds" : ""}); the first explosion ${round(sdPlan.life)} s after ${sdPlan.fuel ? "Fuel War's first trigger at 0 s" : `the ${summonCast} s summon cast`}` : `${specials.length ? `${specials.map((item) => `${item.name} (${round(item.effectiveUseTimeSeconds)} s use, ${item.cooldownSeconds} s cooldown)`).join(", ")} whenever ready, otherwise ` : ""}${slotLabel}; hits land at the end of each use; the first use starts after the ${summonCast} s summon cast`,
    firstHitSeconds: events[0]?.time ?? null, enhancedShare,
    // The tick engine's actors (src/tick-minions.js); null where the events are not uses (Charge Calling's explosion rate).
    uses: sdPlan?.chosen ? null : useLog.filter((use) => use.start < timelineSeconds)
  };
  assumptions.push({ id: `minionCycle:${resolved.key}`, value: "deterministic", text: `${resolved.minion} use pattern: ${cycle.rule} (the game's behaviour tree; in range of the stationary dummy the whole time).` });
  if (resolved.summonCooldownSeconds && specials.some((item) => item.cooldownSeconds && item.cooldownSeconds !== resolved.summonCooldownSeconds)) notes.push(`${resolved.summon}: the module tooltip's Cooldown ${resolved.summonCooldownSeconds} s is read as the summon's own cooldown; the special skill uses its Split cooldown (${specials.map((item) => `${item.name} ${item.cooldownSeconds} s`).join(", ")}).`);
  // Nourishment summary over the steady window: damage-weighted factor and the stacks held at each use.
  let nourishment = null;
  if (nourish) {
    const steadyEvents = events.filter((event) => event.time >= steadyFrom && event.time < steadyTo && event.nourishmentFactor);
    const lifted = steadyEvents.reduce((total, event) => total + event.damage, 0);
    const bare = steadyEvents.reduce((total, event) => total + event.damage / event.nourishmentFactor, 0);
    const uses = steadyEvents.reduce((total, event) => total + (event.weight ?? 1) * event.nourishmentStacks, 0) / Math.max(1e-9, steadyEvents.reduce((total, event) => total + (event.weight ?? 1), 0));
    nourishment = {
      mode: traitMode, autoTrait: nourish.autoTrait, activeAsTrait: nourish.activeAsTrait, traitCastSeconds: traitCasts.filter((at) => at < timelineSeconds),
      stacksPerTraitCast: nourishGain, traitCooldownSeconds: traitCooldown, effectPercent: nourish.effectPercent, effectivePercent: nourishEffect, durationSeconds: nourish.durationSeconds, maxStacks: nourishCap,
      loseChancePercent: nourish.loseChancePercent, losePerStackPercent: nourish.losePerStackPercent, noLossNoBonus: nourish.noLossNoBonus, empowerSharePercent: nourish.empowerSharePercent,
      steadyAverageStacks: uses, steadyFactor: bare ? lifted / bare : 1, lossRoll,
      fullBloom: nourish.fullBloom ? { ...nourish.fullBloom, entries: fullBloomEntries } : null, windrider: windrider ? { ...windrider } : null, effectFactor: nourishEffectFactor, lossReductionPercent: lossReduction, troop: Boolean(troopNourish),
      sources: nourish.sources
    };
    const modeText = traitMode === "cooldown" ? `the Trait Skill is cast whenever off cooldown (every ${round(traitCooldown)} s from the summon cast${nourish.autoTrait ? "; auto-triggered by the trait" : "; best case, flip with the \"Trait Skill on cooldown\" combat condition"})` : traitMode === "summon" ? "only the summon cast counts as a Trait Skill cast (open: whether the Magus it creates receives the stacks)" : "the Trait Skill is never cast (no Nourishment)";
    assumptions.push({ id: `nourishment:${resolved.key}`, value: traitMode, text: `${resolved.minion} Nourishment (Iris – Growing Breeze): ${modeText}; ${nourishGain} stacks per Trait Skill cast (cap ${nourishCap}, ${nourish.durationSeconds} s); ${nourish.noLossNoBonus ? `no loss and no damage bonus on non-Ultimates; the Ultimate keeps +${round(nourishEffectValue)}% per stack and its loss roll (Gentle Zephyr, label 3020103)` : `+${round(nourishEffect)}% additional damage per stack on each Magus skill use (stacks add, provisional); each use then loses a stack with chance ${round(nourish.loseChancePercent)}% + ${round(nourish.losePerStackPercent)}% per stack held (one summed roll, provisional)`}; steady state ${round(uses)} stacks per hit on average, damage ×${round(nourishment.steadyFactor)}.` });
  }
  // Hero trait audit B6: Charge Calling, the Ultimate in the cycle, Windrider.
  if (sdPlan) assumptions.push({ id: `selfDestruct:${resolved.key}`, value: sdPlan.chosen ? "explosions" : "own attacks", text: `${resolved.minion} with Charge Calling held (6 s / 6 s, the Trait Skill pressed on cooldown; provisional): ${round(sdPlan.rate)} Self-Destruct Protocol explosions/s × ${round(sdPlan.perExplosion)} = ${round(sdPlan.loopDps)} DPS vs ${round(sdPlan.ownDps)} DPS from its own attacks: ${sdPlan.chosen ? "the explosion loop is kept (best case)" : "its own attacks are kept (best case: the explosions deal less)"}${sdPlan.partStacks ? `; ${round(sdPlan.partStacks)} Mechanical Parts picked up recently (${round(sdPlan.partsPerSecond)}/s × ${RECENT_SECONDS} s)` : ""}.` });
  if (ultimatePlan) notes.push(`${resolved.summon}: ${ultimate.name} (Ultimate, ${round(ultimate.perHitNoBuff)} per hit): ${ultimatePlan.reason}.`);
  if (windrider) notes.push(`${resolved.summon}: Windrider (Run With the Wind) replaces the Trait Skill press: ${nourishGain} Nourishment per full channel every ${round(windrider.intervalSeconds)} s (5 × 0.33 s ÷ (1 + ${round(windrider.castSpeedPercent)}% Cast Speed); keyword Windrider; provisional).`);
  for (const item of skills.filter((entry) => entry.role === "ultimate" && !ultimatePlan)) notes.push(`${resolved.summon}: ${item.name} is the Ultimate (${round(item.perHitNoBuff)} per hit at this level) and needs Full Bloom, which only The Forsaken Iris – Growing Breeze grants (manual rule 1001012027); ${nourishment?.fullBloom ? (fullBloomEntries.length ? `Full Bloom starts at ${round(fullBloomEntries[0].at)} s (${nourishment.fullBloom.totalStacks} Nourishment stacks gained in total) for ${nourishment.fullBloom.durationSeconds} s, but the Ultimate's cooldown is unpublished, so it` : `this build's Full Bloom line (${nourishment.fullBloom.totalStacks} stacks gained in total) is not reached, so it`) : nourish ? "this build has no Full Bloom line (the Lv.60 trait Gentle Zephyr), so it" : "it"} is not in the cycle.`);
  if (enhanced && enhancedShare === 0) notes.push(`${resolved.summon}: ${enhanced.name} (Enhanced Skill, ${round(enhanced.perHitNoBuff)} per hit) is never used at a ${round(magus?.enhancedChancePercent ?? 0)}% Enhanced-skill chance.`);
  for (const line of lines.unread) notes.push(`${resolved.minion}: "${line.text}" (${line.source}) is not applied.`);
  const traitLinesUsed = traitLines.filter((line) => classifyMinionLine(line.text)).map((line) => ({ source: line.source, text: clean(line.text) }));
  const key = `minion:${resolved.key}`;
  return {
    key, minionKey: resolved.key, name: resolved.minion, summon: resolved.summon, family: resolved.family, level: effectiveLevel, baseLevel: capped,
    setupKeys: setups.map((setup) => setup.setupKey), setupNames: setups.map((setup) => setup.name),
    baseDamage, baseDamageSource: resolved.family === "module" ? "shared Minion table; Lv.1 = 10 and Lv.20 = 300 confirmed in game on module tooltips (2026-10-11)" : "Reference data summon Minion table (damage column)", levelFactor,
    count, countSource: resolved.count?.source || null, ...(supportExtraCount ? { extraMinions: { count: supportExtraCount, sources: extraMinions.sources || [] } } : {}), troopCount: troopCount ? { max: troopCount.max, base: troopCount.base, perCast: troopCount.perCast, off: troopCount.off, raisedBy: troopCount.raise, cappedBy: troopCount.caps, ...(troopCount.halvedBy ? { halvedBy: troopCount.halvedBy, beforeHalving: troopCount.beforeHalving } : {}), rampIntervalSeconds: troopCount.rampIntervalSeconds ?? null, fullAtSeconds: troopCount.fullAt ?? null } : null,
    magus: magus ? { growth: magus.growth, stage: magus.stage, enhancedChancePercent: magus.enhancedChancePercent, fixedChance: magus.fixedChance, growthRule: magus.growthRule, chanceRule: magus.chanceRule, sources: magus.sources, fullBloom: Boolean(fullBloomEntries.length), nourishment,
      initialGrowthMatters: magus.initialGrowthMatters, circle: magus.circle, ultimateSpeed: magus.ultimateSpeed, empowerEffect: { ...magus.empowerEffect, applied: magus.empowerEffect.factor !== 1 && skills.some((item) => item.selfBuff?.empowerEffectFactor) } } : null,
    // Recipe diagnostics (research §16): counts and, under `unread` (skipped by the badge walker), the per-line differences and fallbacks.
    recipe: minionRecipeSummary(modifierTexts, classifyMinionLine),
    lines: { conversion: lines.conversion, increased: lines.increased, additional: lines.additional, speed: lines.speed, critRating: lines.critRating, critDamage: lines.critDamage, penetration: lines.penetration, armourPenetration: lines.armourPenetration, added: lines.added, doubleDamage: lines.doubleDamage, lucky: lines.lucky, damageToLife: lines.damageToLife, cooldownRecovery: lines.cooldownRecovery, unread: lines.unread, inactive: lines.inactive, trait: traitLinesUsed, support: lines.support, ...(multistrikes ? { multistrikeChance: lines.multistrikeChance, multistrikeIncrement: lines.multistrikeIncrement, multistrikeIncrementAdditional: lines.multistrikeIncrementAdditional } : {}), ...(lines.maxDamage.length ? { maxDamage: lines.maxDamage } : {}), ...(lines.minDamage.length ? { minDamage: lines.minDamage } : {}), ...(lines.critOnly.length ? { critOnly: lines.critOnly } : {}) },
    speeds: { attackSpeedFactor, castSpeedFactor },
    ...(recentSummon ? { recentlySummoned: { held: recentSummon.held, additionalFactor: recentSummon.additionalFactor, critRating: recentSummon.critRating, read: recentSummon.read.map((line) => ({ source: line.source, text: line.text, value: line.value })), inactive: recentSummon.inactive.map((line) => ({ source: line.source, text: line.text, reason: line.reason })), neutral: recentSummon.neutral.map((line) => ({ source: line.source, text: line.text, reason: line.reason })) } } : {}),
    crit: { rating: critRating(null), chancePercent: critChance(null) * 100, damagePercent: critDamage(null) * 100, factor: critFactor(null), baseRating: baseCritRating, baseDamagePercent: baseCritDamage, ...(extraCritOnly.length ? { critOnlyFactor, critOnlySources: extraCritOnly } : {}) },
    skills: perSkill, cycle, events: events.filter((event) => event.time < timelineSeconds),
    combat: { dps: steadyDps, perMinionDps: steadyDps / Math.max(1, count), fiveSecondAverageDps: windowAverage(windows[0] ?? 5), twentySecondAverageDps: windowAverage(windows[1] ?? 20) },
    town: { dps: 0, note: "the character panel reads 0 for summon skills (user, 2026-10-11)" },
    notes, warnings, assumptions, modeled: steadyDps > 0,
    // The Frostbite this Minion's hits inflict (src/minion-frostbite.js; only a Minion whose skills inflict it carries the key).
    ...(frostbiteSummary ? { frostbite: frostbiteSummary } : {}),
    // Census batch 6 (src/minion-sentry-batch6.js): the support clauses and own-text mechanics applied to this Minion.
    batch6: batch6Plan.applied.length || batch6Skills.notes.length || quakeCasts || batch6Early.savage || batch6Plan.frostRelease?.triggerEvery ? { applied: batch6Plan.applied, notes: [...batch6Plan.notes, ...batch6Skills.notes], quakeCasts, savageGrowth: batch6Early.savage, frostReleaseTrigger: batch6Plan.frostRelease?.triggerEvery || null, troop: batch6Plan.troop } : null,
    // Hero trait audit B6 (src/moto-iris-traits.js): what the Moto / Iris inputs did on this Minion (the module badges read it).
    heroTraits: heroTraits ? {
      ...heroTraitState, overload: Boolean(heroTraits.overload), ultimate: ultimatePlan ? { ...ultimatePlan, name: ultimate.name, casts: round(ultimateCasts) } : null,
      selfDestruct: sdPlan ? { chosen: sdPlan.chosen, rate: sdPlan.rate, perExplosion: sdPlan.perExplosion, loopDps: sdPlan.loopDps, ownDps: sdPlan.ownDps, perCast: sdPlan.perCast, fillPerCast: sdPlan.fillPerCast, chargeUseSeconds: sdPlan.chargeUseSeconds, maxAlive: sdPlan.maxAlive, castsPerSecond: sdPlan.castsPerSecond, castInterval: sdPlan.castInterval, ownRate: sdPlan.ownRate, fuel: sdPlan.fuel, ignoresCooldown: sdPlan.ignoresCooldown, capped: sdPlan.capped, life: sdPlan.life, partStacks: sdPlan.partStacks, guerillaStacks: sdPlan.guerillaStacks, partsPerSecond: sdPlan.partsPerSecond, startsPerSecond: sdPlan.startsPerSecond, heroicPercent: sdPlan.heroicPercent, troopLife: sdPlan.troopLife, troopLifeText: sdPlan.troopLifeText, troopShield: sdPlan.troopShield, ...(sdPlan.lifeAsShield.length ? { lifeAsShield: sdPlan.lifeAsShield.map((line) => ({ source: line.source, text: line.text, value: line.value })) } : {}), essentialIncreased: sdPlan.essentialIncreased, essentialAdditional: (sdPlan.raw.extraAdditional || []).filter((line) => /^Essential Speed/.test(line.source)).length } : null,
      party: partySettled, partyFire: Boolean(partyFire), partyRock: Boolean(partyRock), fullBloom: fullBloomOn ? { entries: fullBloomEntries.length, shareActive: fullBloomShare(basic || ultimate) !== 1 } : null, windrider: Boolean(windrider),
      nourishEffectFactor, troopNourish: Boolean(troopNourish && nourish), lossReduction, overloadCycle, breezeRamp: Boolean(breezeRamp)
    } : null,
    ...(lines.ailmentDuration.length ? { ailmentDurationFactors: Object.fromEntries(["Ignite", "Trauma", "Wilt", "Numbed", "Frostbite"].map((name) => [name, ailmentDurationFactor(name)])) } : {}),
    sources: { base: "src/minion-base-damage.js (reference data Minion table; in-game module tooltips)", rows: "src/data/skills/minion-skill-damage-ss13.generated.js (config_skill_damage)", timing: "src/data/skills/skill-timing-ss13.generated.js (SkillEditor Split)" }
  };
}

/**
 * Group active Minion-skill damage sources by Minion: one calculation per Minion type however many of its skills are set up.
 * @param {{ name, setupKey, status, profile }[]} damageSources collectSkillDamageSources output
 */
export function groupMinionSources(damageSources = []) {
  const groups = new Map();
  for (const source of damageSources) {
    if (source.status !== "modeled" || source.profile?.engine !== "minion") continue;
    const key = source.profile.minionKey;
    if (!groups.has(key)) groups.set(key, { profile: MINION_PROFILES[key], sources: [] });
    groups.get(key).sources.push(source);
  }
  return [...groups.values()];
}

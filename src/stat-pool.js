// The stat pool (unification step 2, slices 2.1a / 2.1b, 2026-11-26; research/attribute-pool-unification-design-2026-11-24.md §3.2 row 2).
// One StatPool per planner pass (src/planner.js calculatePlannerOnce makes it beside the line intake in every mode; pool is the default since
// slice 2.18, and ledger, which made none, was retired in step 3's slice A.1b): never module-level, never sealed (its record half is a pool of its own, below). Phase a: the
// pool selects; the read sites' own reducers keep the arithmetic.
//   - register(stat, layer, entries, { context, order }) / read(stat, { layers, context }): a producer's entries for one stat and layer, in
//     the producer's order, read back layer by layer in the listed order. Empty in slice 2.1b: each stat slice (2.2 to 2.16) registers its
//     own producers and switches its read sites under pool.
//   - registerLines(stat, reader) / readLines(stat, list) (slices 2.2 on): a stat whose producer is one reading per line (Max Spell Burst, Max Channeled Stacks)
//     registers its reader (every pool registers LINE_PRODUCERS); a switched read site selects from its own list at its own point and keeps
//     its own reducer (statAt below: pool mode reads the selection; oracle, the audit, reads it too and compares the legacy reading beside it;
//     no pool, the legacy reading).
//   - sheet(list, { context, extraLines, planner }): characterStatTotals over `list` with the stat reading taken from the pass's intake
//     (src/line-intake.js readStat; slice 2.1a). `characterStatTotals` is handed in (createStatPool's option): this module must not import
//     src/character-stats.js, which imports this one, nor any read-site module (their import closures reach this one).
//   - recordView(list, { stats, movementSpeedPercent, playerBuffs }): the GetAttr side (an AttributePool): the list's record writes (the
//     intake's record layer, src/attribute-pool-build.js compileRecordLines), the static field writes the stat readers read (Max Channeled
//     Stacks 2006050, skill level 2006400, Max Command 2600620, Block Ratio 2006460: compileRecordLines takes attribute writes only, so these
//     are added here, as the reach census adds 2006050), every node 114 / 126 record evaluated with the reader's query (traced; none held:
//     the oracle reads what the record says, whoever reads the line today), your held buffs' record writes × share (src/unit-buff-writes.js
//     heldBuffWrites, weighed as src/attribute-pool-build.js buildAttributePool weighs them; a hand-list item with no game record of its own
//     is left out) and the stat seeds (the stat-sheet totals a conversion's source reads, layer "stat"). A Dual Kismet's second copy is left
//     out (its set effect applies once, as the stat sheet reads it); a gear-local write (node 363 / 364, "+X% gear Armor" on its own item) is
//     marked `local`. Oracle only: nothing in phase a reads it.
//   - observe(stat, site, legacy, options): the oracle at one read site (the step 2 brief §3). Under oracle, the record view read with the
//     site's query against the site's legacy value and, where the site lists its entries, entry by entry. Every difference is a finding
//     (statPoolFindings(); FINDING_KINDS below), never a mismatch and never a result field. A no-op under pool; it returns
//     nothing the site uses; an oracle error is a finding too.
// Side channels (never the planner result): statPoolShadowReport() (mismatches: slice 2.1a's memo comparison, compareStatReading; from 2.2
// a stat's registered lists), statPoolFindings(), statPoolSwitchCounts(), statPoolObservationCounts() (each wired site's observations:
// ORACLE_SITES), each with its clear*. Browser-safe: src/ imports only, none of
// scripts/ (the reach census, scripts/reach-census-pools.mjs, stays a second, independent assembly).
import { AttributePool, makeQuery } from "./attribute-pool.js";
import { compileRecordLines, heldRecordAttrs, lineKeyOf, resolveLine, SYNTHETIC, UNIT_OF } from "./attribute-pool-build.js";
import { heldBuffWrites } from "./unit-buff-writes.js";
import { statPoolMode, canonical, townStatIntake } from "./line-intake.js";
import { maxSpellBurstLineReading, maxSpellBurstTotal, maxSpellBurstFromReadings, maxSpellBurstReadings } from "./max-spell-burst.js";
import { maxChanneledStacksLine } from "./channeled-stack-lines.js";
import { perAttributeLineReading, perAttributeFromReadings, perAttributeReadings } from "./per-attribute-lines.js";
import { commandLineReading, commandReadings } from "./command-lines.js";
import { minionLifeLineReading, minionLifeReadings } from "./minion-life-lines.js";
import { EFFECT_LINE_READERS } from "./effect-lines.js";

// The game attribute per stat key (src/character-stats.js STATS keys; the reach census's table, scripts/reach-census-pools.mjs
// STAT_KEY_ATTR / POOL_ATTRS, copied: src/ must not import scripts/). A field is "field:<id>", as compileRecordLines writes a derived field.
export const STAT_KEY_ATTR = Object.freeze({
  strength: 1, dexterity: 2, intelligence: 3, movementSpeed: 4, maxLife: 1001, maxMana: 1301, sealedManaCompensation: 1304, maxEnergyShield: 1601,
  armor: 4001, evasion: 4002, attackBlockChance: 4800, spellBlockChance: 4801, fireResistance: 5101, lightningResistance: 5102, coldResistance: 5103,
  erosionResistance: 5401, elementalResistance: 5741, maxFireResistance: 5127, maxLightningResistance: 5128, maxColdResistance: 5129,
  maxErosionResistance: 5409, skillArea: 6201, maxSpellBurst: 6361, command: 3620, commandReturnSpeed: 3621, effect: 3401, minionMaxLife: 1001,
  maxChanneledStacks: "field:2006050", skillLevel: "field:2006400", maxCommand: "field:2600620", blockRatio: "field:2006460"
});
const FIELD_STATS = new Set([2006050, 2006400, 2600620, 2006460]);
const LOCAL_NODES = new Set([363, 364]);
export const FINDING_KINDS = Object.freeze({
  recordOnly: "record admits a write the read site lacks",
  modelOnly: "the read site holds a model write with no record",
  twoForms: "a held buff in two forms",
  value: "value differs",
  error: "oracle error"
});

// The read sites wired to observe (the step 2 brief §3; "*" a per-setup, per-support or per-Minion suffix): stat → site names. Each
// observation is counted (statPoolObservationCounts()), so a wired site no state reaches shows as zero, not as "no finding".
export const ORACLE_SITES = Object.freeze({
  maxSpellBurst: ["lineState", "supportConditions", "amEvents", "skillHit:*", "combatStates", "town:attributePanel"],
  maxChanneledStacks: ["supportConditions", "skillHit:*", "rosaNoGuard", "beamChannel"],
  maxLife: ["lineState.stats", "town:effectiveHp"],
  maxMana: ["lineState.stats", "town:effectiveHp"],
  evasion: ["lineState.stats", "rebuild", "town:effectiveHp"],
  maxEnergyShield: ["hatchOutGate", "lineState.stats", "rebuild", "town:effectiveHp"],
  sealedManaCompensation: ["global", "lineState", "town:statSheet"],
  command: ["lineState", "supportConditions", "minions"],
  commandReturnSpeed: ["lineState", "supportConditions", "minions"],
  minionMaxLife: ["banishmentTangle:*", "heroicSacrifice"],
  armor: ["resistanceArmorPool", "worldWithin", "combatArmor", "rebuild", "town:effectiveHp"],
  attackBlockChance: ["planner.block", "combatBlock"],
  spellBlockChance: ["planner.block", "combatBlock"],
  movementSpeed: ["lineState.pre", "postResolver", "town:statSheet"],
  fireResistance: ["calculateResistances", "combatSources"],
  coldResistance: ["calculateResistances", "combatSources"],
  lightningResistance: ["calculateResistances", "combatSources"],
  erosionResistance: ["calculateResistances", "combatSources"],
  maxFireResistance: ["calculateResistances"],
  maxColdResistance: ["calculateResistances"],
  maxLightningResistance: ["calculateResistances"],
  maxErosionResistance: ["calculateResistances"],
  skillLevel: ["setup:*", "support:*", "itemTrigger:*", "itemMain:*", "rehanBurst"],
  skillArea: ["lineState.stats", "supportConditions", "town:statSheet"],
  effect: ["focusBuffEffect", "curseEffect", "crowdControlEffect", "paralysisEffect", "frostbiteEffect", "frailEffect", "fervorEffect", "intimidatingEffect", "numbedEffect", "infiltrationEffect:*", "skillHitDebuff:*", "aimEffect"],
  strength: ["sheet"], dexterity: ["sheet"], intelligence: ["sheet"]
});
/** A site name's wired form: a per-setup / per-support / per-Minion / per-type suffix is "*". */
export const oracleSiteOf = (site) => String(site).replace(/^(skillHit|setup|support|itemTrigger|itemMain|banishmentTangle|infiltrationEffect|skillHitDebuff):.*$/, "$1:*");

// The switched read sites (slices 2.2 on; §1.4): stat → the sites that take the stat from the pool under TLI_POOL_STATS=pool (and compare
// it under oracle). statPoolSwitchCounts() keys `${stat}|${site}|${how}`: "pool" (pool mode took the pool's selection), "compared" (oracle:
// the pool's selection and value computed beside the legacy ones and compared), "fallback" (the pool's selection was not usable: the legacy
// reading was kept; never expected).
export const SWITCHED_SITES = Object.freeze({
  maxSpellBurst: ["lineState", "buildMaxSpellBurst", "danceOfTheDeep", "supportConditions", "amEvents", "skillHit:*", "combatStates", "town:attributePanel"],
  maxChanneledStacks: ["supportConditions", "skillHit:channel:*", "skillHit:stackLines:*", "rosaNoGuard", "beamChannel"],
  // Slice 2.4: the stat sheet layer (characterStatTotals over the site's list with the pool's intake: the line state's two sheets, the town
  // Effective HP view's), shared by every stat that reads those totals; Max Life and Max Mana (the sheet + the per-attribute lines).
  sheet: ["lineState", "lineState.staticHeld", "town:effectiveHp", "hatchOutGate", "town:statSheet", "resistanceArmorPool"],
  maxLife: ["lineState.stats", "town:effectiveHp"],
  maxMana: ["lineState.stats", "town:effectiveHp"],
  // Slice 2.5: Evasion (the sheet + the combat auraBuff layer; the rebuild adds the held layer; the town view its own Aura and All In layers).
  evasion: ["lineState.stats", "rebuild", "town:effectiveHp"],
  // Slice 2.6: Max Energy Shield (the sheet + the per-attribute lines + the auraBuff and held layers; the Hatch Out gate the sheet and the
  // per-attribute lines only, before the Auras).
  maxEnergyShield: ["hatchOutGate", "lineState.stats", "rebuild", "town:effectiveHp"],
  // Slice 2.7: Sealed Mana Compensation (the four hand parts of the global; the line state's "first Aura's reservation, else 0" reading of
  // them). The town stat sheet's row is its sheet layer (sheet · town:statSheet); the per-Aura local and additional compensation (the Aura's
  // own supports' clauses, src/engine.js calculateAuraReservation) stays on the ledger.
  sealedManaCompensation: ["global", "lineState"],
  // Slice 2.8: Command, its return and Max Command (one reducer, commandState, so one switched stat): Moto–Iris's line state, the support
  // crowd control's Command points, the support conditions, the Minion model.
  command: ["lineState", "lineState.commandPoints", "supportConditions", "minions"],
  // Slice 2.9: Minion Max Life (Banishment: Tangle's nearest troop, per Minion; Heroic Sacrifice's troop).
  minionMaxLife: ["banishmentTangle:*", "heroicSacrifice"],
  // Slice 2.10: Armor's three values kept apart: (a) the sheet with no static held lines (World Within, the per-Armor resistance closure,
  // which runs before combat Armor exists), (b) combat Armor (src/combat-armor.js: the sheet + auraBuff + combatBuff), (c) the rebuild (+
  // held); the town view its own Aegis and Aura layers.
  armor: ["resistanceArmorPool", "worldWithin", "combatArmor", "rebuild", "town:effectiveHp"],
  // Slice 2.11: Block (attrs 4800 / 4801, Block Ratio field 2006460; one reducer, so one switched stat): the block walk's own lists (it is not
  // modifierTexts; src/block-model.js blockAt) reduced for planner.block, the combat block (Aegis of Fire, Rosa, the static held bodies), the town
  // Effective HP view's Aegis of Fire.
  block: ["planner.block", "combatBlock", "town:effectiveHp"],
  // Slice 2.12: Movement Speed (attr 4, its additional factor and m/s): before the line resolver the sheet layer only ("lineState.pre": Wind
  // Stalker, Red Shoes, Carino and Sage read it); after it the held part from its "held", "auraBuff" and "combatBuff" layers ("postResolver",
  // src/planner.js heldMovementAt). The town stat sheet's row is its sheet layer (sheet · town:statSheet).
  movementSpeed: ["lineState.pre", "postResolver"],
  // Slice 2.13: Resistances (5101-5103, 5401, 5741, Max 5127-5129 / 5409; one reducer, resistanceEntries, so one switched stat): the
  // resistance walk's own lists (src/resistance-model.js resistancesAt) reduced for planner.resistances, the combat sources after the line
  // resolver, the town attribute panel's two reads of townResistanceEntries. The town stat sheet's capped / Max fields read it inside the sheet
  // layer's own reducer (characterStatTotals), so they stay on that layer.
  resistance: ["calculateResistances", "combatSources", "town:attributePanel", "town:panelValue"],
  // Slice 2.14: skill levels (field 2006400, per skill): the level walk's candidates (src/skill-level-bonuses.js registerSkillLevelCandidates,
  // once per pass) reduced per skill (skillLevelFromCandidates, the per-line Math.trunc kept) at every level read site: the setups, their
  // supports, the item-triggered skills, the item Main Skill, the granted supports in the build mechanics, Sage's bottle Elixirs, Rehan's Burst.
  skillLevel: ["setup:*", "support:*", "itemTrigger:*", "itemMain:*", "grantedSupport:*", "sageElixir:*", "rehanBurst"],
  // Slice 2.15: Skill Area (6201, increased and additional): the line state's sheet layer ("lineState.stats": the stats Youga, Rehan and the
  // support conditions read; Uncontrolled Anger's areaToBurst among them, finding P4 kept) and the support conditions' build-level fields from
  // the "combatBuff", "held" and "auraBuff" layers ("supportConditions"). Each setup's own supports' Skill Area and its own buff stay in its
  // reader (src/support-conditional-batch4.js skillAreaState, per setup). The town stat sheet's row is its sheet layer.
  skillArea: ["lineState.stats", "supportConditions"],
  // Slices 2.16a on: Effect (attr 3401 / GetEffectScale), the player-caster families one by one (src/effect-lines.js readers; each site keeps its
  // reducer): 2.16a Crowd Control, Paralysis, Frostbite (src/combat-states.js).
  // 2.16b the skill hit debuffs' own Effect (src/skill-hit-debuffs.js, per setup and record).
  // 2.16c Aim's supports' Effect (src/aim-model.js).
  // 2.16d Frail, Fervor, Intimidating, Numbed (src/combat-states.js) and the build's Curse Effect (src/build-mechanics.js).
  effect: ["crowdControlEffect", "paralysisEffect", "frostbiteEffect", "skillHitDebuff:*", "aimEffect", "frailEffect", "fervorEffect", "intimidatingEffect", "numbedEffect", "curseEffect"]
});
/** A switched site's counted form: a per-setup or per-Minion suffix is "*". */
export const switchSiteOf = (site) => String(site).replace(/^(skillHit(?::channel|:stackLines)?|banishmentTangle|setup|support|itemTrigger|itemMain|grantedSupport|sageElixir|skillHitDebuff):.*$/, "$1:*");

// ---------------------------------------------------------------------------------------------------------------------------------
// Side channels.
const shadowReport = [];
const findings = new Map();
const switchCounts = {};
const observations = {};
/** The observations under oracle, by `${stat}|${wired site}` (oracleSiteOf): a copy. */
export const statPoolObservationCounts = () => ({ ...observations });
export function clearStatPoolObservationCounts() { for (const key of Object.keys(observations)) delete observations[key]; }
let findingLabel = null;
let corruptMemo = null, corruptRecord = null; // test hooks: a seeded difference must be reported
/** The mismatches (2.1a: a memoised stat reading against a fresh one; from 2.2 the registered lists): a copy. */
export const statPoolShadowReport = () => shadowReport.slice();
export function clearStatPoolShadowReport() { shadowReport.length = 0; }
/** The findings (record view against a read site), one per (label, stat, site, kind, key) with its `count`: a copy. */
export const statPoolFindings = () => [...findings.values()].map((finding) => ({ ...finding }));
export function clearStatPoolFindings() { findings.clear(); }
/** The label the findings and mismatches are filed under (the shadow script sets the state's name). */
export const setStatPoolLabel = (label) => { findingLabel = label ?? null; };
export const statPoolSwitchCounts = () => ({ ...switchCounts });
export function clearStatPoolSwitchCounts() { for (const key of Object.keys(switchCounts)) delete switchCounts[key]; }
export const noteStatPoolSwitch = (key) => { switchCounts[key] = (switchCounts[key] || 0) + 1; };
/** Test hooks: (fresh, memo, line) → memo for the memo comparison; (stat, site, recordItem) → recordItem for the record view's items. */
export const setStatPoolMemoCorruption = (fn) => { corruptMemo = typeof fn === "function" ? fn : null; };
export const setStatPoolRecordCorruption = (fn) => { corruptRecord = typeof fn === "function" ? fn : null; };
/** Slice 2.1a's memo comparison (src/character-stats.js characterStatTotals under oracle): a fresh stat reading against the memoised one. */
export function compareStatReading(line, fresh, memo) {
  const mine = corruptMemo ? corruptMemo(fresh, memo, line) : memo;
  const a = canonical(fresh), b = canonical(mine);
  if (a !== b) shadowReport.push({ label: findingLabel, source: line?.source ?? null, text: line?.text ?? null, field: "statReading", fresh: a, memo: b });
}
// ---------------------------------------------------------------------------------------------------------------------------------
// Line producers (slices 2.2 / 2.3): a stat whose producer is one reading per line (Max Spell Burst, Max Channeled Stacks) registers its
// reader (createStatPool registers these); a read site selects from its own list at its own program point (the pass list grows and is
// spliced, a hit call has its own list), so nothing accumulates across reads. The reading is memoised by the line object and the line
// fields the reader reads; a line whose fields changed is read again (counted stale).
const LINE_PRODUCERS = Object.freeze({
  maxSpellBurst: { reader: maxSpellBurstLineReading, inputs: ["text"] },
  // field 2006050; its "active" reads the ring line's slot.
  maxChanneledStacks: { reader: maxChanneledStacksLine, inputs: ["text", "slot"] },
  // Slice 2.4: the node 114 per-attribute pool lines (Max Life / Max Mana, Max Energy Shield from 2.6: one reading, its pool key in the
  // entry); the reader skips a derived line, so the memo reads "origin" too (the multiplier and source are read at reduce time).
  perAttributePool: { reader: perAttributeLineReading, inputs: ["text", "origin"] },
  // Slice 2.8: the Command lines (src/command-lines.js: gain, periodic gain, on Minion crit, Max Command, Return Speed, the Command gate, the
  // speed per Command); the reading names the wordings a line's text matches, so a site's selection is the lines commandState reads.
  command: { reader: commandLineReading, inputs: ["text"] },
  // Slice 2.9: the Minion Max Life lines (src/minion-life-lines.js: increased, additional).
  minionMaxLife: { reader: minionLifeLineReading, inputs: ["text"] },
  // Slices 2.16a on: the Effect (attr 3401) families' lines (src/effect-lines.js), read on src/combat-states.js's lines (their normalized
  // `clean` text and multiplier).
  ...Object.fromEntries(Object.entries(EFFECT_LINE_READERS).map(([family, reader]) => [family, { reader, inputs: ["clean", "multiplier"] }]))
});
const lineMemoCounts = { hits: 0, misses: 0, stale: 0 };
/** The line producers' memo counts (hits, misses, stale) across every pool: a copy. */
export const statPoolLineMemoCounts = () => ({ ...lineMemoCounts });
export function clearStatPoolLineMemoCounts() { for (const key of Object.keys(lineMemoCounts)) lineMemoCounts[key] = 0; }
let corruptSelection = null; // test hook: (stat, site, pooled) → pooled, to prove the oracle reports a difference
export const setStatPoolSelectionCorruption = (fn) => { corruptSelection = typeof fn === "function" ? fn : null; };
// A selection's comparable form: each selected line's own fields and its reading, in order.
const selectionForm = (readings) => (readings || []).map(({ line, entry }) => ({ source: line?.source ?? null, text: line?.text ?? null, multiplier: line?.multiplier ?? null, slot: line?.slot ?? null, origin: line?.origin ?? null, entry }));

/**
 * One switched read site (§1.4). `legacy()`: the site's own reading (its value). `pooled()`: { value, readings } from the pool's selection
 * with the site's unchanged reducer. `legacyReadings()`: the site's selection read fresh (oracle only), the list the pool's must equal.
 * No pool (a caller outside a planner pass): legacy() only. Pool: pooled().value, counted "pool" (a throw falls back to legacy(), counted
 * "fallback"). Oracle, the audit (step 3, slice A.1c, 2026-11-27): the pool drives exactly as in pool mode (the same try, guard and fallback;
 * counted "compared" instead of "pool"), and legacy() is computed beside it: the two values (Object.is) and, where the site hands
 * `legacyReadings`, the two selections (in order) are compared, a difference a mismatch (statPoolShadowReport()). The test hook
 * (setStatPoolSelectionCorruption) changes only the compared copy, never the returned value. A site whose legacy selection is the list it
 * just registered (block, resistances, Movement Speed, Skill Area, the Effect walks) hands no `legacyReadings`: reading back what the same
 * code registered proves nothing. `guard(out)` (optional): false when the pool's selection is not today's at a site that holds today's
 * cheaply (§1.4 item 4): the site then keeps legacy(), counted "fallback". `compareValue: false`: the site's value is the selection itself
 * (its legacy() returns null; the selection is compared).
 */
export function statAt(pool, stat, site, { legacy, pooled, legacyReadings = null, guard = null, compareValue = true }) {
  if (!pool) return legacy();
  const audit = statPoolMode() === "oracle";
  const counted = `${stat}|${switchSiteOf(site)}`;
  let out;
  try { out = pooled(); } catch (error) {
    noteStatPoolSwitch(`${counted}|fallback`);
    const today = legacy();
    if (audit) shadowReport.push({ label: findingLabel, stat, site, field: "error", legacy: canonical(today), pool: String(error?.message || error) });
    return today;
  }
  if (guard && !guard(out)) { noteStatPoolSwitch(`${counted}|fallback`); return legacy(); }
  if (!audit) { noteStatPoolSwitch(`${counted}|pool`); return out.value; }
  noteStatPoolSwitch(`${counted}|compared`);
  const today = legacy();
  const mine = corruptSelection ? corruptSelection(stat, site, out) : out;
  const same = typeof today === "number" || typeof mine.value === "number" ? Object.is(today, mine.value) : canonical(today) === canonical(mine.value);
  if (compareValue && !same) shadowReport.push({ label: findingLabel, stat, site, field: "value", legacy: canonical(today), pool: canonical(mine.value) });
  if (legacyReadings) {
    const a = canonical(selectionForm(legacyReadings())), b = canonical(selectionForm(mine.readings));
    if (a !== b) shadowReport.push({ label: findingLabel, stat, site, field: "selection", legacy: a, pool: b });
  }
  return out.value;
}

/** Max Spell Burst at a switched read site (slice 2.2): `list` the site's own list; the reducer maxSpellBurstTotal's arithmetic. */
export function maxSpellBurstAt(pool, site, list = []) {
  if (!pool) return maxSpellBurstTotal(list);
  return statAt(pool, "maxSpellBurst", site, {
    legacy: () => maxSpellBurstTotal(list),
    pooled: () => { const readings = pool.readLines("maxSpellBurst", list); return { value: maxSpellBurstFromReadings(readings), readings }; },
    legacyReadings: () => maxSpellBurstReadings(list)
  });
}

/**
 * The stat sheet at a switched read site (slice 2.4): `legacy()` the site's own characterStatTotals call; pool mode takes pool.sheet(list,
 * { extraLines, planner, context }) instead (the same call with the pool's intake, which is the site's: the pass's line intake, or the
 * town views' intake of the planner). Oracle: both, the whole totals compared (canonical).
 */
export function sheetAt(pool, site, { legacy, list = [], extraLines = [], planner = {}, context = "combat", totalsOf = undefined }) {
  if (!pool) return legacy();
  return statAt(pool, "sheet", site, { legacy, pooled: () => ({ value: pool.sheet(list, { context, extraLines, planner, totalsOf }) }) });
}
/**
 * A per-attribute pool stat at a switched read site (slices 2.4 / 2.6: maxLife, maxMana, maxEnergyShield): the pool's selection of `list`
 * (the "perAttributePool" producer), the stat's own entries, reduced by perAttributePoolLines' arithmetic (perAttributeFromReadings) and
 * then by the site's own `reduce(flat)` (its resourcePool call: the whole pool object is the compared value). `legacyPools()`: the site's
 * legacy perAttributePoolLines(list, totals), memoised by the site.
 */
export function perAttributePoolAt(pool, stat, site, { list = [], totals, legacyPools, reduce }) {
  return statAt(pool, stat, site, {
    legacy: () => reduce(legacyPools()[stat]),
    pooled: () => {
      const readings = pool.readLines("perAttributePool", list).filter(({ entry }) => entry.pool === stat);
      return { value: reduce(perAttributeFromReadings(readings, totals)[stat]), readings };
    },
    legacyReadings: () => perAttributeReadings(list).filter(({ entry }) => entry.pool === stat)
  });
}

// A layer read's entries as a selection ({ line, entry }: each entry's source, text and value compared, in order).
const entryReadings = (extra) => ["flat", "increased", "additional"].flatMap((bucket) => (extra?.[bucket] || []).map((item) => ({ line: { source: item.source ?? null, text: item.text ?? null }, entry: { bucket, value: item.value } })));
/**
 * A stat whose read site adds producer layers to the sheet (slices 2.5 on): each producer registered its entries ({ flat, increased,
 * additional } of { source, text, value }) in the pool at its own point (StatPool.register, by layer, context and key); the site reads
 * `layers` in its order (StatPool.read) and runs its unchanged `reduce(extra)` (its resourcePool call: the whole object is compared).
 * `legacy()`: the site's own value; `legacyExtra()` (optional): the site's own extra lists from an independent reader (the audit only: Max
 * Energy Shield's energyShieldPoolExtra), the selection the pool's must equal. A site whose extra lists are the ones it just registered
 * hands none (step 3, slice A.1c): reading them back proves nothing.
 */
// `perAttribute` ({ list, totals }; slice 2.6): the site's flat list opens with the stat's per-attribute pool lines (the "perAttributePool"
// line producer's selection of `list`, perAttributeFromReadings), as src/effective-hp.js energyShieldPoolExtra orders them.
export function layeredStatAt(pool, stat, site, { legacy, legacyExtra = null, layers = [], context = "combat", reduce, perAttribute = null }) {
  return statAt(pool, stat, site, {
    legacy,
    pooled: () => {
      const read = pool.read(stat, { layers, context });
      const extra = perAttribute
        ? { ...read, flat: [...perAttributeFromReadings(pool.readLines("perAttributePool", perAttribute.list).filter(({ entry }) => entry.pool === stat), perAttribute.totals)[stat], ...read.flat] }
        : read;
      return { value: reduce(extra), readings: entryReadings(extra) };
    },
    legacyReadings: legacyExtra ? () => entryReadings(legacyExtra()) : null
  });
}

/**
 * Command and its return (slice 2.8; attrs 3620, 3621, field 2600620) at a switched read site: the pool's selection of the site's own `list`
 * (the "command" producer: the lines a Command wording matches, in list order) handed to the site's unchanged reducer `reduce(lines)` (its
 * commandState call with its options: the periodic and on-crit gains stay its options, not writes), whose whole result is compared. Every
 * commandState read is a per-line wording test, so the selection gives the same result as the whole list. Counted under "command".
 */
export function commandAt(pool, site, { list = [], reduce }) {
  return selectionAt(pool, "command", site, { list, reduce, fresh: commandReadings });
}
/**
 * Minion Max Life (slice 2.9; unit minion, attr 1001) at a switched read site: the pool's selection of the site's own `list` (the
 * "minionMaxLife" producer) handed to the site's unchanged `reduce(lines)` (its minionMaxLife call: family, level and the summon's supports
 * are its own arguments). The two sites keep their own lists (Banishment: Tangle's runs before the Auras; Heroic Sacrifice's adds the
 * Aura ally Life lines: finding P7 kept).
 */
export function minionMaxLifeAt(pool, site, { list = [], reduce }) {
  return selectionAt(pool, "minionMaxLife", site, { list, reduce, fresh: minionLifeReadings });
}
// A selection read site: the producer's selection of `list` (its lines, in list order) to the site's reducer over lines; the whole result
// compared under oracle, the selection against `fresh(list)`.
function selectionAt(pool, stat, site, { list, reduce, fresh }) {
  return statAt(pool, stat, site, {
    legacy: () => reduce(list),
    pooled: () => { const readings = pool.readLines(stat, list); return { value: reduce(readings.map(({ line }) => line)), readings }; },
    legacyReadings: () => fresh(list)
  });
}

// Slice 2.7: the global Sealed Mana Compensation's four hand parts (attr 1304 mod 3), each a producer layer of one "increased" entry,
// summed in this order as src/planner.js sums them (talents, slates and prisms at 4 dp; gear; hero traits; kismets, pacts and hero
// memories with Hatch Out's gate): ((a + b) + c) + d, the first part not added to 0 (so a -0 stays -0).
export const SEALED_MANA_COMPENSATION_LAYERS = Object.freeze(["talentSlate", "gear", "trait", "page"]);
export const sealedManaCompensationSum = (extra) => (extra?.increased || []).reduce((sum, item, index) => (index ? sum + item.value : item.value), 0);

const noteFinding = (finding) => {
  const key = canonical([findingLabel, finding.stat, finding.site, finding.kind, finding.key ?? null]);
  const held = findings.get(key);
  if (held) { held.count += 1; return; }
  findings.set(key, { label: findingLabel, ...finding, count: 1 });
};

// ---------------------------------------------------------------------------------------------------------------------------------
// The record view's compiled layer of one list, kept by the list object, its length (the pass list grows) and the held buffs' state.
const COMPILED = new WeakMap();
const GROUP = /^line(\d+)#(\d+)#(\d+)$/;
// A Dual Kismet's effect applies once with both copies on the pact page (src/character-stats.js characterStatTotals, the game manual
// 2005030228): the record view keeps the first copy.
function dedupedList(list) {
  const seen = new Set();
  return list.filter((line) => {
    const dual = line?.origin === "kismet" && String(line.source).match(/Dual Kismet: (.+)$/)?.[1];
    if (!dual) return true;
    const key = `${dual}|${line.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function fieldWritesOf(list) {
  const out = [];
  list.forEach((line, lineIndex) => {
    if (!line || line.lineEffect || SYNTHETIC.has(line.origin)) return;
    const resolved = resolveLine(line);
    const effects = resolved?.chosen?.result?.effects || [];
    const scale = Number(line.multiplier ?? 1) || 1;
    effects.forEach((effect, index) => {
      // A static field write, or node 336's "fixed at" on an attribute (No Loose Ends 103360004, Shell 103360006: an override, not scaled).
      const fixed = effect.kind === "fieldSet" && Number.isFinite(effect.attr);
      if ((!fixed && (effect.kind !== "field" || !FIELD_STATS.has(effect.field))) || effect.understood === false || !Number.isFinite(effect.value) || effect.triggerId || (effect.conditions || []).length || effect.tagAlt?.length) return;
      const unit = UNIT_OF[effect.target ?? "self"];
      if (!unit) return;
      out.push({ unit, attr: fixed ? effect.attr : `field:${effect.field}`, mod: fixed ? "override" : 1, value: fixed ? effect.value : effect.value * scale, tags: effect.tagIds ?? null, layer: "record", group: `field${lineIndex}#${effect.row}#${index}`,
        source: { kind: "line", origin: line.origin ?? null, affixId: resolved.chosen.id ?? null, line: line.text, lineSource: line.source, lineKey: lineKeyOf(line.source, line.text) } });
    });
  });
  return out;
}
function compiled(list, playerBuffs) {
  const buffCount = playerBuffs?.list?.length ?? -1;
  const held = COMPILED.get(list);
  if (held && held.length === list.length && held.buffs === playerBuffs && held.buffCount === buffCount) return held;
  const lines = dedupedList(list);
  const heldWrites = heldBuffWrites(playerBuffs);
  // The intake's record layer (LineIntake.recordFor is this call on the intake's own list), on the deduped list.
  const items = compileRecordLines(lines, { heldAttrs: heldRecordAttrs(heldWrites), conversions: "traced" });
  for (const item of items) {
    if (item.kind !== "write") continue;
    const match = String(item.write.group ?? "").match(GROUP);
    const effect = match ? resolveLine(lines[Number(match[1])] || {})?.chosen?.result?.effects?.[Number(match[3])] : null;
    if (effect && LOCAL_NODES.has(effect.node)) item.local = true;
  }
  const entry = { length: list.length, buffs: playerBuffs, buffCount, items, heldWrites, fields: fieldWritesOf(lines) };
  COMPILED.set(list, entry);
  return entry;
}
// The stat-sheet seeds a conversion's source reads (src/attribute-pool-build.js STAT_ATTRS).
const SEED_ATTRS = Object.freeze({ strength: 1, dexterity: 2, intelligence: 3, maxLife: 1001, maxMana: 1301, maxEnergyShield: 1601, evasion: 4002, armor: 4001 });

/** The record view of a list (see the header): an AttributePool whose "record" layer is the GetAttr side, "stat" the seeds. */
export function recordView(list = [], { stats = null, movementSpeedPercent = null, playerBuffs = null } = {}) {
  const { items, heldWrites, fields } = compiled(list, playerBuffs);
  const pool = new AttributePool({ conversions: "traced" });
  for (const item of items) {
    if (item.kind === "write") { pool.add(item.local ? { ...item.write, local: true } : item.write); continue; }
    pool.addConversion({ ...item.record, heldBy: null });
  }
  for (const write of fields) pool.add(write);
  for (const item of heldWrites) {
    // A hand-list item (a combat Armor buff with no game record of its own: Iron Fortification, the follower's Fortify Line) is no record.
    if (item.buff == null) continue;
    const uptime = Number.isFinite(item.uptime) && item.uptime < 1 ? item.uptime : 1;
    const times = (item.perStack && Number.isFinite(item.stacks) ? item.stacks : 1) * (Number.isFinite(item.share) && item.share < 1 ? item.share : uptime);
    for (const write of item.writes) {
      if (write.value === null || write.trigger || write.gates) continue;
      pool.add({ unit: "player", attr: write.attr, mod: write.mod, value: write.value * times, upper: Number.isFinite(write.upper) ? write.upper * times : null, tags: write.tags?.length > 1 ? write.tags : write.tags?.[0] ?? null, layer: "record", source: { kind: "buff", buff: item.buff, name: item.name, stage: item.stage, affix: write.affix } });
    }
  }
  for (const [key, attr] of Object.entries(SEED_ATTRS)) if (Number.isFinite(stats?.[key])) pool.add({ unit: "player", attr, mod: 1, value: stats[key], layer: "stat", source: { kind: "stat", key } });
  if (Number.isFinite(movementSpeedPercent)) pool.add({ unit: "player", attr: 4, mod: 3, value: movementSpeedPercent, layer: "stat", source: { kind: "stat", key: "movementSpeedPercent" } });
  return pool;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The oracle's comparison.
const BUCKET_MOD = { flat: 1, gearFlat: 1, base: 1, increased: 3, gearIncreased: 3, additional: 4, gearAdditional: 4, fixed: "override" };
const squash = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
// A listed entry's own line text: the per-attribute pool lines add " → value (…)" (src/effective-hp.js perAttributePoolLines).
const entryText = (text) => squash(text).replace(/ → .*$/, "");
const close = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : a === b);
const AURA_SOURCE = / \(Aura\)$/;
/** One legacy entry in the oracle's form: { key, source, text, value, mod, kind, buff }. */
function legacyItem(item, { model = false } = {}) {
  const source = item.source ?? null, text = entryText(item.text);
  const buff = item.buff ?? (AURA_SOURCE.test(String(source ?? "")) ? String(source).replace(AURA_SOURCE, "") : null);
  const mod = item.mod ?? BUCKET_MOD[item.bucket] ?? 1;
  const kind = model || buff || item.model || item.contributions || item.heldCondition || SYNTHETIC.has(item.origin) || item.lineEffect ? "model" : "text";
  return { key: lineKeyOf(source, text), source, text, value: Number(item.value), mod, kind, buff };
}
/** The legacy entries of a stat-sheet total (src/character-stats.js characterStatTotals byKey[key].sources) for the given keys. */
export const sheetEntries = (totals, keys) => keys.flatMap((key) => (totals?.byKey?.[key]?.sources || []).map((item) => ({ ...item, sheetKey: key })));
function recordItemOf(write) {
  const source = write.source || {};
  const buff = source.kind === "buff" ? source.name ?? `buff ${source.buff}` : null;
  const key = buff ? `buff:${buff}` : write.conversion ? write.conversion.lineKey ?? null : source.lineKey ?? lineKeyOf(source.lineSource, source.line);
  return { key, value: Number(write.value), mod: write.mod, kind: buff ? "buff" : write.conversion ? "conversion" : "recipe", buff, affix: source.affixId ?? source.affix ?? write.conversion?.source?.affixId ?? null, local: Boolean(write.local), text: squash(source.line ?? write.conversion?.source?.line ?? ""), lineSource: source.lineSource ?? buff ?? null };
}

function compareListing({ stat, site, legacy, record }) {
  const out = [];
  const unused = new Set(record.map((_, index) => index));
  const take = (predicate) => { for (const index of unused) if (predicate(record[index])) { unused.delete(index); return record[index]; } return null; };
  const unpaired = [];
  for (const item of legacy) {
    // By line key and bucket, then line key; then (a walk's own source label: the resistance and level walkers) by text and value, by a
    // text one holds (a multi-line gear modifier), by source and value.
    const pair = take((other) => other.key === item.key && other.mod === item.mod) ?? take((other) => other.key === item.key)
      ?? (item.text ? take((other) => other.text && other.text === item.text && close(other.value, item.value)) : null)
      ?? (item.text ? take((other) => other.text && item.text.includes(other.text) && close(other.value, item.value)) : null)
      ?? (item.source ? take((other) => other.lineSource === item.source && close(other.value, item.value)) : null);
    if (!pair) { unpaired.push(item); continue; }
    if (!close(pair.value, item.value)) out.push({ stat, site, kind: FINDING_KINDS.value, key: item.key, legacy: item.value, record: pair.value, sourceKind: item.kind, detail: { text: item.text, mod: item.mod, recordMod: pair.mod, affix: pair.affix, ...(pair.local ? { local: true } : {}) } });
  }
  for (const item of unpaired) {
    const pair = item.buff ? take((other) => other.kind === "buff" && (other.buff === item.buff || String(other.buff).startsWith(item.buff))) : null;
    if (pair) { out.push({ stat, site, kind: FINDING_KINDS.twoForms, key: item.key, legacy: item.value, record: pair.value, sourceKind: "model", detail: { buff: pair.buff, text: item.text, mod: item.mod, recordMod: pair.mod } }); continue; }
    out.push({ stat, site, kind: FINDING_KINDS.modelOnly, key: item.key, legacy: item.value, record: null, sourceKind: item.kind, detail: { text: item.text, mod: item.mod } });
  }
  for (const index of unused) {
    const item = record[index];
    out.push({ stat, site, kind: FINDING_KINDS.recordOnly, key: item.key, legacy: null, record: item.value, sourceKind: item.kind, detail: { text: item.text, mod: item.mod, affix: item.affix, ...(item.buff ? { buff: item.buff } : {}), ...(item.local ? { local: true } : {}) } });
  }
  return out;
}
function partsOf(items) {
  const parts = { base: 0, increased: 0, additional: [], override: null };
  for (const item of items) {
    if (item.mod === 1 || item.mod === 5) parts.base += item.value;
    else if (item.mod === 3) parts.increased += item.value;
    else if (item.mod === 4) parts.additional.push(item.value);
    else if (item.mod === "override") parts.override = parts.override === null ? item.value : Math.min(parts.override, item.value);
  }
  return parts;
}
const factor = (values) => values.reduce((product, value) => product * (1 + value / 100), 1);
const TOTALS = {
  // A summed stat (a percent stat's sheet value, a level, a count): Σ base + Σ increased, × each additional factor.
  sum: (parts, base) => (base + parts.base + parts.increased) * factor(parts.additional),
  // GetAttr's final: (base + Σ flat) × (1 + Σ increased) × Π additional, a "fixed at" value replacing it.
  final: (parts, base) => (parts.override !== null ? parts.override : (base + parts.base) * (1 + parts.increased / 100) * factor(parts.additional)),
  // Σ increased only (an Effect's or Sealed Mana Compensation's increased bucket: attr 3401 / 1304 mod 3).
  increased: (parts) => parts.increased
};

// ---------------------------------------------------------------------------------------------------------------------------------
/**
 * The pass's stat pool. `intake`: the pass's line intake (src/line-intake.js); `facts`: the fact registry the record side may read (phase
 * a: the intake's); `characterStatTotals`: src/character-stats.js characterStatTotals (for sheet()).
 */
export function createStatPool({ intake = null, facts = null, characterStatTotals = null } = {}) {
  const registered = new Map(); // stat → Map(layer → [{ entries, context, order }])
  const lineReaders = new Map(); // stat → { reader, inputs, memo: WeakMap(line → { inputs, entry }) }
  const statPool = {
    intake, facts: facts ?? intake?.facts ?? null,
    /** A line producer (slices 2.2 / 2.3): `reader(line)` → entry | null; replaces any earlier reader of the stat. */
    registerLines(stat, reader, { inputs = ["text"] } = {}) { lineReaders.set(stat, { reader, inputs, memo: new WeakMap() }); return reader; },
    hasLineReader: (stat) => lineReaders.has(stat),
    /** Max Spell Burst at a switched read site (the module's maxSpellBurstAt on this pool; for read-site modules that must not import this one). */
    maxSpellBurstAt: (site, list) => maxSpellBurstAt(statPool, site, list),
    /** statAt on this pool (slices 2.16a on), for read-site modules that must not import this one (src/combat-states.js, src/build-mechanics.js). */
    statAt: (stat, site, options) => statAt(statPool, stat, site, options),
    /** Minion Max Life at a switched read site (slice 2.9; the module's minionMaxLifeAt on this pool, for src/minion-damage-model.js). */
    minionMaxLifeAt: (site, options) => minionMaxLifeAt(statPool, site, options),
    /** The selection of `list` (the read site's own list at its own point): [{ line, entry }] in list order, the lines with an entry. */
    readLines(stat, list = [], { filter = null } = {}) {
      const producer = lineReaders.get(stat);
      if (!producer) throw new Error(`StatPool.readLines: no line producer for ${stat}`);
      const out = [];
      for (const line of list) {
        if (filter && !filter(line)) continue;
        let entry;
        if (line && typeof line === "object") {
          const held = producer.memo.get(line);
          const inputs = producer.inputs.map((field) => line[field]);
          if (held && held.inputs.every((value, index) => value === inputs[index])) { lineMemoCounts.hits += 1; entry = held.entry; }
          else { if (held) lineMemoCounts.stale += 1; lineMemoCounts.misses += 1; entry = producer.reader(line); producer.memo.set(line, { inputs, entry }); }
        } else entry = producer.reader(line);
        if (entry) out.push({ line, entry });
      }
      return out;
    },
    // `key` (slice 2.5): a producer that runs again at its point (a closure or a repeated town view) registers under its key, which
    // replaces that producer's earlier block in the layer instead of appending a second one.
    register(stat, layer, entries = [], { context = "combat", order = null, key = null } = {}) {
      if (!registered.has(stat)) registered.set(stat, new Map());
      const byLayer = registered.get(stat);
      if (!byLayer.has(layer)) byLayer.set(layer, []);
      const blocks = byLayer.get(layer);
      const block = { entries, context, order, key };
      const at = key === null ? -1 : blocks.findIndex((item) => item.key === key && item.context === context);
      if (at >= 0) blocks[at] = block; else blocks.push(block);
      return entries;
    },
    // `key` (slice 2.16b): only the block a keyed producer registered under that key (a per-setup site's own layer).
    read(stat, { layers = [], context = "combat", key = undefined } = {}) {
      const out = { flat: [], increased: [], additional: [], items: [] };
      const byLayer = registered.get(stat);
      for (const layer of layers) for (const block of byLayer?.get(layer) || []) {
        if (block.context !== context && block.context !== "any") continue;
        if (key !== undefined && block.key !== key) continue;
        if (Array.isArray(block.entries)) { out.items.push(...block.entries); continue; }
        for (const bucket of ["flat", "increased", "additional"]) out[bucket].push(...(block.entries?.[bucket] || []));
        out.items.push(...(block.entries?.items || []));
      }
      return out;
    },
    // `totalsOf` (slice 2.4): characterStatTotals handed in by the read site, for a pool made without it (the town views' pool).
    sheet(list, { context = "combat", extraLines = [], planner = {}, totalsOf = characterStatTotals } = {}) {
      if (typeof totalsOf !== "function") throw new Error("StatPool.sheet: no characterStatTotals was handed in");
      return totalsOf({ ...planner, modifierTexts: list }, { extraLines, intake, context });
    },
    recordView: (list = intake?.lines || [], options = {}) => recordView(list, options),
    /**
     * The oracle at one read site (a no-op unless TLI_POOL_STATS=oracle). `legacy`: the site's value (a number, or null when the site
     * lists entries only). Options: attrs / mods / unit / query / requireTag (the site's GetAttr side; default the stat's attribute, every
     * mod, the player, untagged), list (the site's line list; default the pass list), playerBuffs, stats and movementSpeedPercent (the
     * record view's inputs: null where the site runs before they exist), entries (the site's listed entries: { source, text, value, mod |
     * bucket }), sheet + sheetKeys (a stat-sheet total's sources), defense (the sheet's "+X% Defense" lines count, mod 3), extra
     * ({ flat, increased, additional } lists: the site's planner-made items), total ("sum" | "final" | "increased": compare the site's
     * value with the record total; only when the listing found nothing), base (the site's level base), tolerance (an absolute one for
     * the total, where the site rounds its value), note.
     */
    observe(stat, site, legacy, options = {}) {
      if (statPoolMode() !== "oracle") return;
      const counted = `${stat}|${oracleSiteOf(site)}`;
      observations[counted] = (observations[counted] || 0) + 1;
      try {
        const { attrs = [STAT_KEY_ATTR[stat]], mods = [1, 3, 4, 5, "override"], unit = "player", query = {}, requireTag = null, list = intake?.lines || [], playerBuffs = null, stats = null, movementSpeedPercent = null,
          entries = null, sheet = null, sheetKeys = null, defense = false, extra = null, total = null, base = 0, note = null, tolerance = null } = options;
        const view = recordView(list, { stats, movementSpeedPercent, playerBuffs });
        const read = view.query(unit, attrs, { query: makeQuery(query), mods, layers: ["record"], conversions: "traced", requireTag });
        const record = read.writes.map(recordItemOf).map((item) => (corruptRecord ? corruptRecord(stat, site, item) : item));
        const found = [];
        if (entries !== null || sheet !== null || extra !== null) {
          const legacyItems = [
            ...(entries || []).map((item) => legacyItem(item)),
            ...(sheet ? sheetEntries(sheet, sheetKeys || [stat]).map((item) => legacyItem(item)) : []),
            ...(sheet && defense ? sheetEntries(sheet, ["defense"]).map((item) => legacyItem({ ...item, mod: 3 })) : []),
            ...["flat", "increased", "additional"].flatMap((bucket) => (extra?.[bucket] || []).map((item) => legacyItem({ ...item, mod: BUCKET_MOD[bucket] }, { model: true })))
          ];
          found.push(...compareListing({ stat, site, legacy: legacyItems, record }));
        }
        if (total && Number.isFinite(Number(legacy)) && !found.length) {
          const value = TOTALS[total](partsOf(record), Number(base) || 0);
          if (tolerance !== null ? Math.abs(value - Number(legacy)) > tolerance : !close(value, Number(legacy))) found.push({ stat, site, kind: FINDING_KINDS.value, key: `${site}:total`, legacy: Number(legacy), record: value, sourceKind: "total", detail: { total, records: record.map((item) => ({ key: item.key, mod: item.mod, value: item.value, affix: item.affix })) } });
        }
        for (const finding of found) noteFinding(note ? { ...finding, note } : finding);
      } catch (error) {
        noteFinding({ stat, site, kind: FINDING_KINDS.error, key: `${site}:error`, legacy: null, record: null, sourceKind: null, detail: { message: String(error?.message || error) } });
      }
    }
  };
  // The line-producer stats' producers (slices 2.2 / 2.3), registered in every pool (the pass's, oracle and pool alike, and the town views').
  for (const [stat, { reader, inputs }] of Object.entries(LINE_PRODUCERS)) statPool.registerLines(stat, reader, { inputs });
  return statPool;
}

// The town views' stat pool (the stat sheet, the attribute panel, the Effective HP model: outside the planner pass, context "town"): one per
// town intake (src/line-intake.js townStatIntake, one per planner list); this handle only under oracle, for their read sites' observations.
const TOWN_POOLS = new WeakMap();
export function townStatPool(planner) {
  if (statPoolMode() !== "oracle") return null;
  return townStatReader(planner);
}
/** The town views' pool for a switched read site (slices 2.2 on): null only when the planner has no line list. */
export function townStatReader(planner) {
  const intake = townStatIntake(planner);
  if (!intake) return null;
  let pool = TOWN_POOLS.get(intake);
  if (!pool) TOWN_POOLS.set(intake, (pool = createStatPool({ intake })));
  return pool;
}

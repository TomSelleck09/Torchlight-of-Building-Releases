// Gear crafting tables, SS14: Craft (Add / Replace) at the Arms Dealer, value re-roll, Affix Upgrade, Empower, Corrosion,
// Prototype Crafting and the fixed fuel conversions. Hand-made: our own field names and layout, values only (no game file or script
// text is copied). Research note: research/gear-crafting-costs-2026-12-03.md.
//
// Provenance (each block names its table and row ids):
// - The decrypted client DataCfg crafting tables of the 2026-11-02 paks (private, read-only; user rule 2026-12-03: "the decrypted
//   DataCfg crafting tables may be used, and a hand-made repo data file with our own numbers may carry their values"):
//   config_forge_precise_config (Craft and value re-roll, rows 1-48), config_forge_upgarde_config (Affix Upgrade, rows 10-60),
//   config_cost_forgel (Empower, rows 10000-10050), config_corrosion_type / _consume (Corrosion), config_vendor_goods (shops).
//   A row that omits a field takes the table's default row (the loader's fallback), as the research note reads them.
// - The readable game data (gamedata-2026-10-31): ConfigView config_forge_vague_config (Prototype Crafting), config_reward_group
//   (shop rewards), ConfigLogic config_item_base (item type codes and names, material names), the language table (UI strings).
// - The affix pools are NOT here: they are the planner's craft catalog, src/data/gear/craft-affixes-ss13.generated.js
//   (`craftAffixesSs13[base][side]` -> families with `library` and `tiers[{ tier, level, weight }]`). Its weights and craft levels
//   are config_modifier's craft pool (bytes 56 / 60): `node scripts/audit-gear-game-data.mjs` reads 38 types, 1,397 families,
//   9,731 tiers, 0 differ (re-run 2026-12-03). The family -> Basic / Advanced / Ultimate library label comes from the reference
//   site's craft tables (no readable game table names a row's library); the three labels are the game's own UI names
//   ("Basic Affix" / "Advanced Affix" / "Ultimate Affix", Func_Forge_LibraryLow / Medium / High). The catalog's file name says
//   ss13; its data is SS14 (rebuilt from the SS14 pages 2026-10-22).
//
// Status words as in the research notes: proven (read in the data), sourced (the game's own text), inferred (fits everything read,
// one link not traced), open (not settled).
//
// How to re-extract next season (the inputs are private, so there is no build script):
// 1. With the game closed, decrypt the season's DataCfg tables behind the private gate script, read config_forge_precise_config,
//    config_forge_upgarde_config, config_cost_forgel, config_corrosion_type, config_corrosion_consume and config_vendor_goods into
//    a scratch JSON (values only; apply each table's default row to fields a row omits).
// 2. Read ConfigView config_forge_vague_config with tools/tli-chunk-table.mjs (layout in research note §5.6).
// 3. Copy this file to crafting-<season>.js, update the numbers by hand, keep the provenance comments, and add the season to
//    CRAFTING_BY_SEASON. Diff the two files: every changed number is a balance change to note.
// 4. Re-run `node scripts/audit-gear-game-data.mjs` so the craft catalog (pools, weights, craft levels) matches the new season.

const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) freeze(inner);
  }
  return value;
};

// Material ids are config_item_base ids; names from the English language table (item_base|name). The bound twins
// (config_item_binding_mapping) craft tradable items too ("Items crafted using bound commodities will still be tradable"), so the
// calculator prices the base id. Proven.
const MATERIALS = [
  { id: 100300, name: "Flame Elementium", short: "FE", kind: "fuel", boundId: 101300 },
  { id: 100200, name: "Flame Sand", kind: "fuel", boundId: 101200 },
  { id: 100400, name: "Flame Residue", kind: "fuel" },
  { id: 200003, name: "Fine Ember", kind: "ember", boundId: 201003 },
  { id: 200028, name: "Precious Ember", kind: "ember", boundId: 201028 },
  { id: 200029, name: "Matchless Ember", kind: "ember", boundId: 201029 },
  { id: 200030, name: "Ultimate Ember", kind: "ember", boundId: 201030 },
  { id: 200021, name: "Truth Fossil", kind: "fossil", boundId: 201021, note: "The manual and the shops call it Truth Ember" },
  { id: 300006, name: "Sacred Fossil", kind: "fossil", boundId: 310006 },
  { id: 5080, name: "Energy Core", kind: "energy" },
  { id: 210002, name: "Corrupted Axis", kind: "corrosion" },
  { id: 210003, name: "Glorious Axis", kind: "corrosion" },
  { id: 210000, name: "Aemberon Core", kind: "legendaryCorrosion" },
  { id: 210001, name: "Familiar Nexus", kind: "legendaryCorrosion" },
];

// config_item_base type codes of the craftable non-legendary item types (the Craft rows' type lists), names as the catalog keys.
// The 2H rows (29-48) list exactly TWO_HANDED_TYPE_CODES; the 1H rows (1-28) list the rest (one-handed weapons, armour, shields,
// jewellery, belt, Spirit Ring). Proven.
const TYPE_CODES = {
  1: "Claw", 3: "Cane", 4: "One-Handed Hammer", 6: "One-Handed Sword", 7: "One-Handed Axe", 8: "Dagger",
  9: "Bow", 10: "Two-Handed Sword", 11: "Two-Handed Hammer", 12: "Tin Staff", 13: "Two-Handed Axe", 14: "Cudgel",
  20: "Necklace", 21: "Ring", 23: "Belt", 26: "Pistol", 27: "Musket", 28: "Fire Cannon", 29: "Crossbow",
  32: "Wand", 33: "Rod", 34: "Scepter",
  40: "STR Gloves", 41: "DEX Gloves", 42: "INT Gloves", 50: "STR Boots", 51: "DEX Boots", 52: "INT Boots",
  60: "STR Chest Armor", 61: "DEX Chest Armor", 62: "INT Chest Armor", 70: "STR Helmet", 71: "DEX Helmet", 72: "INT Helmet",
  80: "STR Shield", 81: "DEX Shield", 82: "INT Shield", 90: "Spirit Ring",
};
const TWO_HANDED_TYPE_CODES = [9, 10, 11, 12, 13, 14, 27, 28, 29];

// Craft tier tables (config_forge_precise_config, the per-row tier list; proven values). Each tier has the game's flag:
// - "chance": flag 1 (T1 and T2 only), a value per 10,000.
// - "weight": flag 2 (T3-T7).
// They set the tier of each attempt (CRAFTING_ODDS_MODEL below; settled tier first 2026-12-03, research note §0), best tier first: a
// "chance" entry is a chance per affix family holding the tier (value / 10,000 of what is left, each); a "weight" entry takes value /
// 10,000 of what is left for the whole tier (a 10000 entry all of it: T7 is the backstop, and at item level 86-99 T3).
// T0 / T0+ are never listed, and their config_modifier craft weight is 0: Craft never makes them (proven).
const TIER_TABLES = {
  // Rows 5, 8, 15, 18, 29, 32, 39, 42 (item level 1-75, Basic and Advanced).
  craftLow: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 7875 }, { tier: 5, kind: "weight", value: 7875 },
    { tier: 4, kind: "weight", value: 5250 }, { tier: 3, kind: "weight", value: 3500 },
  ],
  // Rows 6, 9, 16, 19, 30, 33, 40, 43 (item level 76-85). T2 is listed although T2 rows need craft level 82.
  craftMid: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 7875 }, { tier: 5, kind: "weight", value: 7875 },
    { tier: 4, kind: "weight", value: 5250 }, { tier: 3, kind: "weight", value: 3500 }, { tier: 2, kind: "chance", value: 350 },
  ],
  // Rows 7, 10, 17, 20, 31, 34, 41, 44 (item level 86-99, Basic and Advanced): T1 333 = 1/30, T2 1167 = 3.5 x T1. T3 10000 takes all
  // the rest: T4-T7 never roll here (observed 2026-12-03: 15 of 15 Basic crafts T3 or better).
  craftHigh: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 10000 }, { tier: 5, kind: "weight", value: 10000 },
    { tier: 4, kind: "weight", value: 10000 }, { tier: 3, kind: "weight", value: 10000 }, { tier: 2, kind: "chance", value: 1167 },
    { tier: 1, kind: "chance", value: 333 },
  ],
  // Rows 12, 13, 22, 23, 36, 37, 46, 47 (item level 100+, Basic and Advanced). The row's shown-T1 field is 100: the game's Affix Details Probability column computes with it (T1 1.00%, T2 3.33% on a 5-family pool,
  // not the 0.94 / 3.34 the true 94 gives), so it is not a rounding. The calculator follows the column (option useShownT1, default on, user decision 2026-12-03; off rolls with 94).
  craftPriceless: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 7875 }, { tier: 5, kind: "weight", value: 7875 },
    { tier: 4, kind: "weight", value: 5250 }, { tier: 3, kind: "weight", value: 3500 }, { tier: 2, kind: "chance", value: 350 },
    { tier: 1, kind: "chance", value: 94 },
  ],
  // Rows 14, 24, 38, 48 (item level 100+, Ultimate). Shown-T1 field 500, which the calculator uses (the table's T1 479 with useShownT1 off): the Probability
  // column computes with it (Reaping Recovery Speed T1 5.00%, T2 14.00%, T3 24.00%, observed 2026-12-03).
  craftPricelessUltimate: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 10000 }, { tier: 5, kind: "weight", value: 10000 },
    { tier: 4, kind: "weight", value: 10000 }, { tier: 3, kind: "weight", value: 10000 }, { tier: 2, kind: "chance", value: 1750 },
    { tier: 1, kind: "chance", value: 479 },
  ],
  // Rows 11, 21, 35, 45 (Ultimate below item level 100): a placeholder row with a 9,999 / 9,999 cost; not offered in game
  // ("Unable to add Ultimate Affixes to non-Priceless gear", Func_Forge_NoModifierToAdd3). Its T1 500 / T2 1750 read as the design
  // values of the Priceless Ultimate row (5% / 17.5%).
  ultimateNotOffered: [
    { tier: 7, kind: "weight", value: 10000 }, { tier: 6, kind: "weight", value: 10000 }, { tier: 5, kind: "weight", value: 10000 },
    { tier: 4, kind: "weight", value: 10000 }, { tier: 3, kind: "weight", value: 10000 }, { tier: 2, kind: "chance", value: 1750 },
    { tier: 1, kind: "chance", value: 500 },
  ],
};

// Craft bands: one per (pool, item level band). Add (empty slot) and Replace (slot holds a Basic, Advanced or Ultimate affix) use
// separate rows with the same cost and tier table (proven). Cost per attempt; 2H rows are exactly twice the 1H rows (proven, each
// number listed). `rows` are config_forge_precise_config ids.
const CRAFT_BANDS = [
  { library: "Basic Affix", itemLevel: [1, 75], tierTable: "craftLow", cost1H: { 100200: 1, 200003: 1 }, cost2H: { 100200: 2, 200003: 2 }, rows: { add1H: 5, replace1H: 15, add2H: 29, replace2H: 39 } },
  { library: "Basic Affix", itemLevel: [76, 85], tierTable: "craftMid", cost1H: { 100200: 5, 200028: 1 }, cost2H: { 100200: 10, 200028: 2 }, rows: { add1H: 6, replace1H: 16, add2H: 30, replace2H: 40 } },
  { library: "Basic Affix", itemLevel: [86, 99], tierTable: "craftHigh", cost1H: { 100300: 1, 200028: 5 }, cost2H: { 100300: 2, 200028: 10 }, rows: { add1H: 7, replace1H: 17, add2H: 31, replace2H: 41 } },
  { library: "Basic Affix", itemLevel: [100, 120], tierTable: "craftPriceless", shownT1Chance: 100, cost1H: { 100300: 1, 200028: 10 }, cost2H: { 100300: 2, 200028: 20 }, rows: { add1H: 12, replace1H: 22, add2H: 36, replace2H: 46 } },
  { library: "Advanced Affix", itemLevel: [1, 75], tierTable: "craftLow", cost1H: { 100200: 3, 200003: 3 }, cost2H: { 100200: 6, 200003: 6 }, rows: { add1H: 8, replace1H: 18, add2H: 32, replace2H: 42 } },
  { library: "Advanced Affix", itemLevel: [76, 85], tierTable: "craftMid", cost1H: { 100200: 15, 200029: 1 }, cost2H: { 100200: 30, 200029: 2 }, rows: { add1H: 9, replace1H: 19, add2H: 33, replace2H: 43 } },
  { library: "Advanced Affix", itemLevel: [86, 99], tierTable: "craftHigh", cost1H: { 100300: 3, 200029: 5 }, cost2H: { 100300: 6, 200029: 10 }, rows: { add1H: 10, replace1H: 20, add2H: 34, replace2H: 44 } },
  { library: "Advanced Affix", itemLevel: [100, 120], tierTable: "craftPriceless", shownT1Chance: 100, cost1H: { 100300: 3, 200029: 10 }, cost2H: { 100300: 6, 200029: 20 }, rows: { add1H: 13, replace1H: 23, add2H: 37, replace2H: 47 } },
  { library: "Ultimate Affix", itemLevel: [1, 99], tierTable: "ultimateNotOffered", offered: false, cost1H: { 100300: 9999, 200030: 9999 }, cost2H: { 100300: 9999, 200030: 9999 }, rows: { add1H: 11, replace1H: 21, add2H: 35, replace2H: 45 } },
  { library: "Ultimate Affix", itemLevel: [100, 120], tierTable: "craftPricelessUltimate", shownT1Chance: 500, cost1H: { 100300: 30, 200030: 1 }, cost2H: { 100300: 60, 200030: 2 }, rows: { add1H: 14, replace1H: 24, add2H: 38, replace2H: 48 } },
];

// Value re-roll ("Re-rolls the values of all affixes on the gear (affix types and tiers will not be changed)"), rows 1-4 (1H) and
// 25-28 (2H); needs at least 1 affix. Proven. The value distribution inside a tier's range is not in the client (open, Q7).
const VALUE_REROLL = [
  { itemLevel: [1, 59], cost1H: { 100200: 20 }, cost2H: { 100200: 40 }, rows: { "1H": 1, "2H": 25 } },
  { itemLevel: [60, 79], cost1H: { 100200: 20 }, cost2H: { 100200: 40 }, rows: { "1H": 2, "2H": 26 } },
  { itemLevel: [80, 85], cost1H: { 100200: 20 }, cost2H: { 100200: 40 }, rows: { "1H": 3, "2H": 27 } },
  { itemLevel: [86, 120], cost1H: { 200021: 1 }, cost2H: { 200021: 2 }, rows: { "1H": 4, "2H": 28 } },
];

// Affix Upgrade (Sacred Fossil), config_forge_upgarde_config rows 10-60: tier 1 -> tier 0, item level 100-120, success 30 (read
// as 30%, inferred), no Plasticity cost, the table's removal rule 0. Hyperlink 1601401 (sourced): a failed upgrade keeps the tier.
// Open (Q8): the help page and Func_Forge_affixUpgardeRandomlyRemoveAffix say an upgrade "will remove another random affix from
// non-targeted processing" and Func_Forge_affixUpgardePreicseAffix "Affixes added by Targeted Processing cannot be upgraded";
// whether Craft (this table family is "forge_precise", the UI's Targeted Processing) counts as Targeted Processing is not settled.
const AFFIX_UPGRADE = [
  { library: "Basic Affix", fromTier: 1, toTier: 0, itemLevel: [100, 120], successPercent: 30, removalRule: 0, cost1H: { 100300: 30, 200028: 300, 300006: 1 }, cost2H: { 100300: 60, 200028: 600, 300006: 2 }, rows: { "1H": 10, "2H": 40 } },
  { library: "Advanced Affix", fromTier: 1, toTier: 0, itemLevel: [100, 120], successPercent: 30, removalRule: 0, cost1H: { 100300: 90, 200029: 300, 300006: 3 }, cost2H: { 100300: 180, 200029: 600, 300006: 6 }, rows: { "1H": 20, "2H": 50 } },
  { library: "Ultimate Affix", fromTier: 1, toTier: 0, itemLevel: [100, 120], successPercent: 30, removalRule: 0, cost1H: { 100300: 180, 200030: 6, 300006: 6 }, cost2H: { 100300: 360, 200030: 12, 300006: 12 }, rows: { "1H": 30, "2H": 60 } },
];

// Empower (Energy Core re-roll of the gear's Energy), config_cost_forgel rows 10000-10050 (the 86-99 and 100+ rows take their
// values from the table's default row). Proven costs. The shared roll weights read as percentile bands of the item's Energy range
// (inferred, research note §5.4): P(100%) = 5 / 245.
const EMPOWER = {
  bands: [
    { itemLevel: [1, 59], cost: { 5080: 1 }, row: 10000 },
    { itemLevel: [60, 71], cost: { 5080: 2 }, row: 10010 },
    { itemLevel: [72, 81], cost: { 5080: 3 }, row: 10020 },
    { itemLevel: [82, 85], cost: { 5080: 5 }, row: 10030 },
    { itemLevel: [86, 99], cost: { 5080: 10 }, row: 10040 },
    { itemLevel: [100, 1000], cost: { 5080: 20 }, row: 10050 },
  ],
  rollWeights: [
    { percent: [1, 50], weight: 150 }, { percent: [51, 60], weight: 30 }, { percent: [61, 70], weight: 20 },
    { percent: [71, 80], weight: 20 }, { percent: [81, 90], weight: 10 }, { percent: [91, 99], weight: 10 },
    { percent: [100, 100], weight: 5 },
  ],
};

// Corrosion of non-legendary gear (config_corrosion_type rows 0 and 1, config_corrosion_consume blocks 1 and 2). One random
// outcome, once per item; corroded gear can no longer be crafted (hyperlink 30001, sourced). Weights proven; the effects' tier step
// and which affixes they pick are open (Q10). Not part of the base crafting cost.
const CORROSION = {
  darkness: {
    material: 210002,
    costByItemLevel: [
      { itemLevel: [1, 59], count: 1 }, { itemLevel: [60, 74], count: 2 }, { itemLevel: [75, 81], count: 4 },
      { itemLevel: [82, 99], count: 7 }, { itemLevel: [100, 300], count: 10 },
    ],
    outcomes: [
      { effect: 8, name: "Mutation", weight: 5 }, { effect: 2, name: "Chaos", weight: 5 }, { effect: 3, name: "Desecration", weight: 0 },
      { effect: 4, name: "Arrogance", weight: 30 }, { effect: 5, name: "Void", weight: 60 },
    ],
    row: 0,
  },
  darkest: {
    material: 210003,
    costByItemLevel: [{ itemLevel: [1, 300], count: 1 }],
    outcomes: [
      { effect: 8, name: "Mutation", weight: 5 }, { effect: 2, name: "Chaos", weight: 5 }, { effect: 3, name: "Desecration", weight: 15 },
      { effect: 4, name: "Arrogance", weight: 15 }, { effect: 5, name: "Void", weight: 60 },
    ],
    row: 1,
  },
  effects: {
    2: "Re-rolls the values of all pre-fixes / suffixes; binds",
    3: "Upgrades 2 pre-fixes / suffixes by 1 tier",
    4: "Upgrades 1 pre-fix / suffix by 1 tier",
    5: "No change; binds",
    8: "Base affixes -> 1 Aember Base affix",
  },
};

// Corrosion of LEGENDARY gear (rarity 100): config_corrosion_type rows 5 and 6, config_corrosion_consume (proven; the outcome sets match
// the user's in-game screenshots of 2026-12-03). One random outcome per item, once: a corroded item cannot be corroded again, so a
// failed attempt uses up the item. Arrogance turns one legendary affix line into its Corroded form, Desecration two distinct lines,
// Mutation replaces the base affixes with one Aember base affix drawn by the type's corrosion base weights
// (src/data/gear/corrosion-base-weights-ss14.generated.js, config_modifier's craft-pool weight), Chaos re-rolls the values, Void does
// nothing. Which lines Arrogance / Desecration pick: evenly at random among the lines that have a Corroded form (user-confirmed
// 2026-12-03: "it will evenly and randomly pick the affixes to be corroded"). Only the Familiar Nexus can Desecrate (two lines).
// Calculator: src/legendary-corrosion-cost.js; research note §5.7.
const LEGENDARY_CORROSION_ROWS = {
  aemberonCore: {
    material: 210000,
    row: 5,
    costByItemLevel: [
      { itemLevel: [1, 59], count: 1 }, { itemLevel: [60, 74], count: 2 }, { itemLevel: [75, 81], count: 4 },
      { itemLevel: [82, 99], count: 7 }, { itemLevel: [100, 300], count: 10 },
    ],
    outcomes: [
      { effect: 1, name: "Mutation", weight: 10 }, { effect: 2, name: "Chaos", weight: 30 }, { effect: 3, name: "Desecration", weight: 0 },
      { effect: 4, name: "Arrogance", weight: 30 }, { effect: 5, name: "Void", weight: 30 },
    ],
  },
  familiarNexus: {
    material: 210001,
    row: 6,
    costByItemLevel: [{ itemLevel: [1, 300], count: 1 }],
    outcomes: [
      { effect: 1, name: "Mutation", weight: 10 }, { effect: 2, name: "Chaos", weight: 30 }, { effect: 3, name: "Desecration", weight: 15 },
      { effect: 4, name: "Arrogance", weight: 15 }, { effect: 5, name: "Void", weight: 30 },
    ],
  },
  effects: {
    1: "Base affixes -> 1 Aember Base affix (by the type's corrosion base weights)",
    2: "Re-rolls the values",
    3: "Corrodes 2 distinct legendary affix lines",
    4: "Corrodes 1 legendary affix line",
    5: "No change",
  },
  linePick: "user-confirmed 2026-12-03: evenly at random among the lines with a Corroded form",
};

// Prototype Crafting (ConfigView config_forge_vague_config, readable; keys 1-10, 18-27, 38-43): lock 0 / 1 / 2 affixes and re-roll
// the rest into 3 / 4 / 5 affixes (Func_Forge_VagueForgeTips, sourced). Flame Sand per attempt; the 4 on the two-lock rows read
// as Plasticity per attempt (inferred). Whether the action still exists in SS14 is open (Q5): the manual's Craft chapter no longer
// names it, and its pool and tier odds are not in the tables (Q11). Not used by the calculator.
const PROTOTYPE_CRAFTING = {
  status: "open",
  bands: [
    { itemLevel: [1, 59], maxLocks: 0, sand1H: 2, sand2H: 5 },
    { itemLevel: [60, 75], maxLocks: 2, sand1H: 5, sand2H: 10 },
    { itemLevel: [76, 84], maxLocks: 2, sand1H: 10, sand2H: 20 },
    { itemLevel: [85, 99], maxLocks: 2, sand1H: 20, sand2H: 40 },
    { itemLevel: [100, 120], maxLocks: 2, sand1H: 40, sand2H: 80 },
  ],
  affixesByLocks: { 0: 3, 1: 4, 2: 5 },
  plasticityPerTwoLockAttempt: 4,
  plasticityAtItemLevel100: 200, // hyperlink 40321 "have the chance to have 200 Plasticity", sourced
};

// Fixed conversions (config_vendor 1001 "Fuel Shop", config_vendor_goods 1002 and 1013, rewards 3001005 / 3001006). Proven. One
// way only: nothing converts FE back.
const FUEL_SHOP = [
  { goods: 1002, pay: { 100400: 100 }, get: { 100200: 1 }, buyLimit: null },
  { goods: 1013, pay: { 100200: 300 }, get: { 101300: 1 }, buyLimit: 1000 }, // Flame Elementium - Bound; limit refresh rule open
];

// The Divinity Stone shop (config_vendor_goods 4001-4009, group 20001, currency 5210, random rotation, price drawn from the range
// low-high). Proven ranges; useful only as the game's own relative valuation for default price hints (inferred), not market prices.
const DIVINITY_SHOP = [
  { goods: 4001, item: 200030, count: 1, price: [415, 1245] },
  { goods: 4002, item: 200021, count: 10, price: [25, 75] },
  { goods: 4005, item: 100300, count: 1, price: [20, 60] },
  { goods: 4006, item: 100300, count: 5, price: [90, 270] },
  { goods: 4007, item: 100300, count: 10, price: [185, 555] },
  { goods: 4008, item: 5080, count: 10, price: [32, 95] },
  { goods: 4009, item: 5080, count: 20, price: [65, 195] },
];

// Item rules (sourced: manual 2002020121-24, hyperlinks 30001 / 30003 / 40324, the Func_Forge_* UI strings).
const LIMITS = {
  prefixes: 3,
  suffixes: 3,
  // At most 2 Advanced and 2 Ultimate affixes per item, any slots (up to 4 together): user-confirmed 2026-12-03, the manual's
  // 2002020123, and the observed Scepter (Intelligence, Ailment Damage Enhancement and Reaping Recovery Speed on one item). A craft
  // in one of these pools needs fewer than the cap of its library in the other slots; a kept blocker counts.
  perLibrary: { "Advanced Affix": 2, "Ultimate Affix": 2 },
  ultimateNeedsItemLevel: 100, // Priceless; Ultimate families also carry craft level 100 on every tier (proven)
  familyOnceOnItem: true, // "(The same type of affix already exists)" (Func_Forge_AffixNodeWrong): a family on the item cannot roll again in another slot (user-confirmed in game 2026-12-03)
  corrodedCannotCraft: true,
  // "As the gear carries the following Ultimate Affixes, the crafting cost will increase by %d times" (Func_Forge_Unluck_Affix_Forge):
  // no table found holds the factor. The S1-era dev blog on Exquisite Affixes (taptap post 5382819): "Equipment with these Exquisite
  // Affixes will have all Crafting consumption doubled" (outside source, older system). Observed in game 2026-12-03 (the user's
  // screenshot, OBSERVED_2026_12_03 below): an Ultimate Replace on an item level 100 Scepter holding Ailment Damage Enhancement in
  // another slot (and Reaping Recovery Speed in the slot replaced) cost 30 FE + 1 Ultimate Ember, exactly the base row: no surcharge
  // there. Whether the warning's "following Ultimate Affixes" names only some affixes, or Basic / Advanced crafts, stays open (Q4);
  // the calculator's `ultimateSurcharge` option defaults to the observed 1 and stays adjustable.
  ultimateSurcharge: { observedFactor: 1, outsideSourceFactor: 2, status: "observed x1 for Ailment Damage Enhancement on the item; other affixes open (Q4)" },
};

// Observed in game 2026-12-03 (the user's screenshots, Dark Gaze Scepter, item level 100, one-handed). The two materials are named
// by matching these costs to the rows (inferred: the screenshots show icons, not names).
const OBSERVED_2026_12_03 = [
  {
    screen: "Craft, Ultimate Affix tab, Replace (the selected suffix slot holds T2 +74% Reaping Recovery Speed)",
    item: "Prefixes T1 +78 Intelligence, T1 +427 Max Energy Shield, T1 Reaps 0.18 s of Damage Over Time; suffixes T1 +41% Ailment Damage Enhancement, T2 +74% Reaping Recovery Speed (replaced), T1 Adds 335-785 Base Trauma Damage",
    cost: { 100300: 30, 200030: 1 },
    matches: "Craft row 24 (Ultimate, item level 100+, 1H Replace): 30 FE + 1 Ultimate Ember, the base cost: no surcharge with an Ultimate affix in another slot (Q4)",
    successRatePercent: 100,
    possibleAffixes: "T1 highest: Reaping Recovery Speed (51-125)%, Focus Damage Enhancement (20-45)%, Combo Damage Enhancement (25-50)% (8 Combo Points), Terra Damage Enhancement (14-35)%; Ailment Damage Enhancement greyed '(The same type of affix already exists)': the Scepter's 5 Ultimate suffix families, the one on the item excluded (Q3 confirmed)",
  },
  {
    screen: "Upgrade, Ailment Damage Enhancement T1 -> T0 (+(55-65)%)",
    cost: { 100300: 180, 200030: 6, 300006: 6 },
    matches: "Affix Upgrade row 30 (Ultimate, 1H): 180 FE + 6 Ultimate Ember + 6 Sacred Fossil, success 30% (the purple material is the Ultimate Ember, the blue crystal the Sacred Fossil)",
    successRatePercent: 30,
  },
];

// The odds model the calculator uses (src/crafting-cost.js tierFirstDraw, option oddsModel), with its status. SETTLED 2026-12-03 in
// game (research note §0): it reproduces the Craft screen's Affix Details Probability column to the shown digit.
const CRAFTING_ODDS_MODEL = {
  reading: "tierFirst",
  readings: ["tierFirst", "affixFirst"],
  summary: "Per attempt, tier first: walk the Craft band row's tiers best first, with 'left' the probability not yet given out. A T1 / T2 'chance' entry is a chance per affix family: each live family holding the tier gets left x value / 10,000 (T1 3.33% for every family at item level 86-99, whatever the pool's size). A T3-T7 'weight' entry takes left x value / 10,000 for the whole tier, split among its holders by row weight (at 86-99 T3 is 10000: T4-T7 never roll). A tier no live family holds takes nothing, and what is left at the end is not redistributed (Q2, settled by the game's column 2026-12-03; the displayed chance, inferred to be the rolled one). Live families: the slot's pool (side, library, item type), the tiers the item level allows, families on the item in other slots excluded (user-confirmed; the slot being replaced keeps its own family in, as the game's figures show). T1 at 100+: the row's FakeSuceessT1, 100 / 500 per 10,000, as the game's Probability column (user decision 2026-12-03; option useShownT1 off: the table's 94 / 479). Affix first (the family by its tier-sum weight, then its tier) is kept as option oddsModel 'affixFirst' for comparison only.",
  status: "settled: the rule reproduces all 18 Probability figures the user read in game 2026-12-03 (four families, item level 86 and 100, Basic, Advanced and Ultimate) and the user's tally (15 of 15 Basic crafts T3 or better at item level 86-99). Decided (user, 2026-12-03): T1 at 100+ is the shown 100 / 500, as the column computes (the table's 94 / 479 an option); inferred: the roll follows the column; Q2 settled 2026-12-03 by the column and the Craft panel's Success Rate (observed): probability no live family takes is a failed craft; inferred: a failed craft spends its materials and leaves a Blemish in the slot, which occupies it (no family) until a later craft replaces it (sourced: the game's Success rate tooltip: 'There is a chance that some affixes may not be added successfully during Targeted Processing. When this happens, the gear will have a Blemish, which occupies an affix slot.'). User-confirmed: a family on the item cannot roll again in another slot (Q3); at most 2 Advanced and 2 Ultimate affixes per item.",
  evidence: [
    "In game 2026-12-03, Craft screen, Dark Gaze Scepter, item level 86, prefixes 1/3 (T1 Reaps), suffixes 2/3 (T2 +64% Erosion Damage, the selected slot, and T1 +36% Wilt Duration), Basic Affix tab, Replace; Affix Details Probability: Adds Base Wilt Damage T1 3.33%, T2 8.56%, T3 0.61%, T4 0.00% (greyed); Reaping Duration (Advanced) T1 3.33%, T2 9.34%, T3 11.99%, T4-T6 0.00%. The rule gives exactly these with the Basic suffix pool's 8 families (Erosion Damage, the slot replaced, included) and the Advanced suffix pool's 6 (Wilt Duration, on the item, excluded; 2 of them with T3).",
    "In game 2026-12-03, item level 100 Scepter (prefixes Intelligence, Max Energy Shield, Reaps): Reaps' Probability T1 1.00%, T2 3.33%, T3 5.49%, T4 5.35%, T5 4.76%, T6 1.01%. The rule gives exactly these with the Basic prefix pool's 5 families (Max Energy Shield excluded) and T1 at the row's shown 100; with the true 94: 0.94 / 3.34 / 5.50 / 5.37 / 4.78 / 1.02.",
    "In game 2026-12-03, item level 100 Scepter, Ultimate suffix, Reaping Recovery Speed (the slot) with Ailment Damage Enhancement in another slot: T1 5.00%, T2 14.00%, T3 24.00%. The rule gives exactly these with the 4 live families (Reaping Recovery Speed the only T3 holder) and T1 at the row's shown 500 (with the true 479: 4.79 / 14.15 / 24.25). Nothing is left over there, so it does not test Q2.",
    "In game 2026-12-03, the same item with the Ailment Damage Enhancement slot selected (Reaping Recovery Speed, the only T3 holder, out of the pool): Combo Damage Enhancement T1 5.00%, T2 14.00%. What T1 / T2 leave (24%) has no holder and is not redistributed (a re-roll would read 6.58 / 18.42%), and the Craft panel shows 'Success Rate: 76.00%' (cost 30 FE + 1 Ultimate Ember): the 24% is a failed craft, the displayed Success Rate is the summed outcome probability (observed): Q2 settled. So a kept blocker never changes a T1 chance, and the T2 chance only through the T1 holders it removes.",
    "Sourced 2026-12-03 (the user's screenshot): the game's Success rate tooltip: 'There is a chance that some affixes may not be added successfully during Targeted Processing. When this happens, the gear will have a Blemish, which occupies an affix slot.' So a failed craft (the probability no live family takes) replaces the slot's affix with a Blemish (no family; the slot's previous family returns to the pool for other slots); the next craft on that slot replaces it.",
    "In game 2026-12-03, the same level-100 Scepter, Ailment Damage Enhancement slot selected, Advanced Affix tab (3 FE + 10 Matchless Ember): 'Success Rate: 99.02%' over Cast Speed, Terra Charge Recovery Speed, Ignite / Trauma / Wilt / Reaping Duration and Focus Speed. No family holds T7 (Reaping Duration stops at T6, Terra Charge Recovery Speed at T4): the T7 share of what T1-T6 leave, 0.98%, is the failed craft. The rule gives exactly 99.02%.",
    "In game 2026-12-03 (the user): 15 Basic crafts on an item level 86-99 Scepter, all T3 or better; at 100 the lower tiers roll. The Craft screen offers a Target Tier (None / T1 / T2 / T3 at item level 86) and Auto Craft (rolls until the target tier or better).",
    "In game 2026-12-03, the Affix List (filter Scepter) shows each family's Weight as the sum of its tier weights (Max Mana 13750, Intelligence 20000, Cast Speed 300) and its Affix Details a per-family weight split (Combo Damage Enhancement T1 100 33.33% / T2 200 66.67%): a weight viewer, not the roll's odds. The weights are the catalog's config_modifier craft weights (proven); under tier first they split T3-T7 among a tier's holders.",
    "User-confirmed in game 2026-12-03 (Q3): an affix family already on the item cannot roll again in another slot. The Craft screen's Possible Affixes shows it (Ailment Damage Enhancement greyed '(The same type of affix already exists)', OBSERVED_2026_12_03).",
    "A community calculator's 561.56 FE for 6 T1s at item level 86 (4 Basic + 2 Advanced, Precious 0.26 / Matchless 0.35 FE) is this rule's plain method: 3.33% per named family.",
  ],
  open: [
    "Inferred: the roll follows the displayed Probability column and Success Rate (the T1 100 / 500 at 100+ rests on it). The Blemish rule is sourced (see evidence).",
  ],
};

export const CRAFTING_SS14 = freeze({
  season: "SS14",
  extracted: "2026-12-03 from the 2026-11-02 client tables (private) and gamedata-2026-10-31 (readable)",
  materials: MATERIALS,
  typeCodes: TYPE_CODES,
  twoHandedTypeCodes: TWO_HANDED_TYPE_CODES,
  libraries: ["Basic Affix", "Advanced Affix", "Ultimate Affix"],
  tierTables: TIER_TABLES,
  craftBands: CRAFT_BANDS,
  valueReroll: VALUE_REROLL,
  affixUpgrade: AFFIX_UPGRADE,
  empower: EMPOWER,
  corrosion: CORROSION,
  legendaryCorrosion: LEGENDARY_CORROSION_ROWS,
  prototypeCrafting: PROTOTYPE_CRAFTING,
  fuelShop: FUEL_SHOP,
  divinityShop: DIVINITY_SHOP,
  limits: LIMITS,
  oddsModel: CRAFTING_ODDS_MODEL,
  observed: OBSERVED_2026_12_03,
  affixPools: "src/data/gear/craft-affixes-ss13.generated.js (craftAffixesSs13)",
});

export const LEGENDARY_CORROSION = CRAFTING_SS14.legendaryCorrosion;

export const CRAFTING_BY_SEASON = freeze({ SS14: CRAFTING_SS14 });

// Hero memory crafting costs and odds, SS14 (user decision 2026-12-03: the decrypted memory tables may supply the costs and chances,
// as with gear; our own numbers in this hand-made file, no script text). Research: research/hero-memory-crafting-2026-12-03.md.
// Display only: the Hero Memory Craft cost box (src/hero-memory-cost-panel.js) reads it, no planner figure does.
//
// Sources (read 2026-12-03 from the existing extracts, nothing new decrypted):
//   config_hero_item_enhance  rows 58-96 (quality 4, Epic) and 97-145 (quality 5, Ultimate): one row per step, the materials it
//                             consumes, RandomAffixMod 1 on the steps that unlock a Random Affix slot, CharacterLevelMod 1 on the
//                             steps that raise Trait Level. A row that leaves a field out takes the table's most_value default.
//                             Every step works for all three memory types and item levels 1-120.
//   config_hero_item_reroll   rows 4 / 9 / 14 (Epic) and 5 / 10 / 15 (Ultimate): the cost of one Memory Reconstruction and the
//                             tiers it may roll with their weights, by item level band (1-81 the default row: T3 only).
//   config_modifier 4021 pool 33 (readable): the 36 random families per type and their row weights by tier (research §2.4).
//   config_item_base 5140 Memory Scrap, 5144 Memory Thread - Epic (names from the English language table).

export const MEMORY_SCRAP = 5140;
export const MEMORY_THREAD_EPIC = 5144;

export const MEMORY_MATERIALS = Object.freeze([
  Object.freeze({ id: MEMORY_SCRAP, name: "Memory Scrap" }),
  Object.freeze({ id: MEMORY_THREAD_EPIC, name: "Memory Thread - Epic" }),
]);

// Enhancement, one entry per step from level k to k + 1 (index 0 = 1 -> 2): Memory Scraps, or [Memory Scraps, Memory Threads - Epic].
// Stored rarity keys: `legendary` = the game's Epic (quality 4), `ultimate` = Ultimate (quality 5).
export const MEMORY_ENHANCE = Object.freeze({
  legendary: Object.freeze({
    quality: 4,
    startLevel: 1,
    maxLevel: 40,
    randomAffixSlotAt: Object.freeze([20, 40]),
    traitLevelAt: Object.freeze([30]),
    steps: Object.freeze([8, 8, 8, 8, 8, 8, 8, 8, 8, 12, 12, 12, 12, 12, 12, 12, 12, 12, [90, 9], 16, 16, 16, 16, 16, 16, 16, 16, 16, [115, 9], 20, 20, 20, 20, 20, 20, 20, 20, 20, [140, 9]]),
  }),
  ultimate: Object.freeze({
    quality: 5,
    startLevel: 1,
    maxLevel: 50,
    randomAffixSlotAt: Object.freeze([20, 40]),
    traitLevelAt: Object.freeze([30, 50]),
    steps: Object.freeze([16, 16, 16, 16, 16, 16, 16, 16, 16, 24, 24, 24, 24, 24, 24, 24, 24, 24, [180, 18], 32, 32, 32, 32, 32, 32, 32, 32, 32, [230, 23], 40, 40, 40, 40, 40, 40, 40, 40, 40, [280, 29], 60, 60, 60, 60, 60, 60, 60, 60, 60, [330, 34]]),
  }),
});

// Memory Reconstruction: cost of one roll and the tiers it may roll at each item level band (the tier lists also name the Target Tier
// options). The band's tier weights equal the family rows' 1 : 2 : 3 : 4 ratio; the draw itself is one pooled draw over every
// (family, tier) row by its config_modifier weight (MEMORY_RANDOM_WEIGHTS), observed on the game's Affix Details screen.
export const MEMORY_RECONSTRUCT = Object.freeze({
  legendary: Object.freeze({
    cost: Object.freeze({ [MEMORY_SCRAP]: 10, [MEMORY_THREAD_EPIC]: 1 }),
    bands: Object.freeze([
      Object.freeze({ itemLevel: [1, 81], tiers: Object.freeze({ 3: 4000 }) }),
      Object.freeze({ itemLevel: [82, 85], tiers: Object.freeze({ 2: 3000, 3: 4000 }) }),
      Object.freeze({ itemLevel: [86, 120], tiers: Object.freeze({ 1: 2000, 2: 3000, 3: 4000 }) }),
    ]),
  }),
  ultimate: Object.freeze({
    cost: Object.freeze({ [MEMORY_SCRAP]: 20, [MEMORY_THREAD_EPIC]: 2 }),
    bands: Object.freeze([
      Object.freeze({ itemLevel: [1, 81], tiers: Object.freeze({ 3: 4000 }) }),
      Object.freeze({ itemLevel: [82, 85], tiers: Object.freeze({ 2: 3000, 3: 4000 }) }),
      Object.freeze({ itemLevel: [86, 120], tiers: Object.freeze({ 0: 1000, 1: 2000, 2: 3000, 3: 4000 }) }),
    ]),
  }),
});

// Random affix row weights by tier (config_modifier 4021 pool 33): 8 "light" families and 28 "heavy" ones, the same on Origin,
// Discipline and Progress. A Reconstruction draws one (family, tier) row by weight from every row the rarity and item level allow,
// the memory's own affixes not excluded (observed 2026-12-03, user screenshots of an Epic Memory of Origin's Reconstruction "Affix
// Details" Probability column: Affliction Effect and Origin of Spirit Magus effect T1 0.32% / T2 0.49% / T3 0.65%, Attack Block
// Chance 0.70% / 1.05% / 1.40%, i.e. 2000 / 3000 / 4000 and 4333 / 6500 / 8667 of 618,000 = 8 x 9,000 + 28 x 19,500; the memory held
// Damage Over Time and Reaping Recovery Speed as random affixes, still counted). Ultimate adds the T0 rows (686,676): the reroll
// table lists T0 on Ultimate only; its pooling with the others is observed (user screenshots 2026-12-03, an Ultimate Memory of Discipline's Affix Details: Reaping Recovery Speed T0 0.15% / T1 0.29% / T2 0.44% / T3 0.58%, Attack Block Chance T0 0.32% / T1 0.63% / T2 0.95% / T3 1.26%, reconstruct 20 Memory Scrap + 2 Memory Thread). The light families, matched on the planner's family text (src/data/heroes/hero-memory-affixes-ss13.js).
export const MEMORY_RANDOM_WEIGHTS = Object.freeze({
  light: Object.freeze({ 0: 1000, 1: 2000, 2: 3000, 3: 4000 }),
  heavy: Object.freeze({ 0: 2167, 1: 4333, 2: 6500, 3: 8667 }),
});

export const MEMORY_LIGHT_FAMILY_PATTERNS = Object.freeze([
  /Skill Area$/, /Projectile Speed$/, /Affliction Effect$/, /Reaping Recovery Speed$/, /Focus Speed$/,
  /Origin of Spirit Magus effect$/, /Terra Charge Recovery Speed$/, /Combo Starters/,
]);

export const MEMORY_RANDOM_FAMILY_COUNT = 36;

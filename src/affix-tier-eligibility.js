// Which affix tiers the game allows (affix tier audit 2026-10-26; check: node scripts/check-affix-tier-levels.mjs). Pure rules for
// the gear and Hero Memory editors. A stored tier the rules do not allow is never dropped: the editors keep it and flag it
// ("needs item level N"); the calculation reads it as stored.
//
// Gear (game config_modifier, SS14 2026-10-18; reference data craft tables):
// - A craft (rare / magic) tier needs the item level its row's craft pool gives (bytes 56 / 60). The planner's catalog carries it
//   as `level` (reference data's craft table), equal to the game's on 9,730 of 9,731 tiers: T0+ and T0 100, T1 86, T2 82, T3 76, T4 68,
//   T5 58, T6 40, T7 1; Ultimate Affix families 100 on every tier; three "Affliction Effect" T0+ rows 1000 (Claw, Cudgel, Bow:
//   never at item level 100 or below); Wand "Adds # - # Physical Damage to Spells" T7 27.
// - Vorax graft rows have level 1 on every tier. Vorax item level bands (user-stated rule 2026-12-04, "Vorax gear has only three item
//   level bands, like Rare", corrected the same day: "all ultimates available at 89. so make the 90 89. 89 to 86 and the lowest is 85";
//   VORAX_ITEM_LEVEL_BANDS): item level 85 grafts T5–T3, 86 only T2, 89 T2–T0, and Ultimate affixes only at 89, every Ultimate tier
//   (T0+ included). A level of 90–100 reads as the 89 band, 87–88 as the 86 band, below 85 as the 85 band. A non-Ultimate tier outside
//   the item level's band (T0+, T6 and T7 are in none) is not offered, and a saved one is kept and flagged. "Ultimate only from 89"
//   agrees with the game help text (system_help 45, the Grafting manual: Special Organs add Ultimate affixes only "to Lv. 89 or above
//   Vorax Gear"); the T2-only, no-Ultimate 86 band is user-confirmed 2026-12-04. For the crafter this replaces
//   the earlier reading, which gated Ultimate families at item level 89 and every other tier at none. Legendary donors keep their own
//   level (reference data; "Core Organs of some Legendary gear can only be Grafted to high-level Vorax Gear"). Crafter eligibility only: no
//   calculation reads it.
// - Base affixes (15BBBNN), corrosion base affixes (6006BBNN) and TOWER Sequences (1604xxxxx) roll at item level 1: no gate.
// - Tiered legendary lines: tier 1 needs item level 60, tier 2 item level 1 (pool A); the legendary editors have no item level.
//
// Hero Memories: gated by rarity only (user decision 2026-10-26: memories have no item level in the planner).
// - The game's memory rarities are Normal / Magic / Rare / Epic / Ultimate, quality 1–5 (drop-filter rarity list
//   "Normal|Magic|Rare|Epic|Ultimate", recipe items "Normal … Ultimate Hero Memory", Memory Threads Normal / Magic / Rare / Epic,
//   base-stat rows 4031 SS Q LL with Q 1–5). "Legendary Hero Memory" is only a separate drop / ranking category with no base-stat
//   rows, not a rarity. The planner stores quality 3 as "epic" and 4 as "legendary" (older naming; kept so saved memories, the
//   base-stat table and the colour classes stay valid): MEMORY_RARITIES maps them to the game's names Rare and Epic.
// - Rarity does not pick a tier pool: the fixed / random affix rows (config_modifier 402xxxxxx, category 34) are shared by every
//   rarity, and rarity does not fix the memory's drop level (the logs hold Epic memories at Lv. 86 and 89, Ultimate at 86 and 90).
//   Logged tiers: Epic fixed T1–T2, random T1–T3; Ultimate fixed T0–T3, random T0–T2. User-confirmed 2026-10-26: random T0
//   rolls only on Ultimate memories. Tiers by rarity (user decision 2026-12-04, replacing the 2026-10-26 "every rarity offers T1–T3";
//   MEMORY_RARITY_TIER_SETS): Magic T3, Rare T2–T3, Epic T1–T3, Ultimate fixed T1–T3 (T0 with Rising Moon) and random T0–T3, Normal
//   none (no slots). The Epic and Ultimate random sets are config_hero_item_reroll's tier lists at item level 86+
//   (research/hero-memory-crafting-2026-12-03.md); the Magic and Rare caps are the user's rarity summary. A family is offered only
//   when it has a tier in the set (51 fixed families are T1-only in the game rows and the reference page alike: not on Magic or Rare).
// - Fixed T0 rows have weight 0: they come only from Rising Moon ("Increases the tiers of Fixed Affixes"), which only Full Moon
//   Revival grants ("Full Moon Revival includes: Wax and Wane, Rising Moon, Young Moon, and Young Moon: Lunar Phase"; Flawless
//   Lunar Dust: "Consumed when performing Full Moon Revival on an Ultimate Hero Memory"; Half-Moon is Epic, New Moon Rare, without
//   Rising Moon). So a fixed T0 needs Rising Moon on an Ultimate memory. The user's 2026-10-12 log agrees (the Rising Moon memory
//   is quality 5, AwakenType 3).
// - Memory Revival by rarity (game manual 2003030123–25 and the Lunar Dust texts; user-confirmed 2026-10-26): New Moon (Rare):
//   Young Moon; Half-Moon (Epic): Wax and Wane, Young Moon; Full Moon (Ultimate): Wax and Wane, Rising Moon, Young Moon, Lunar
//   Phase. So any revived affix needs Rare or better, Wax and Wane Epic or better, Lunar Phase and Rising Moon Ultimate.
//   Artificial Moon is a Special Random Affix (reference data Memory_Revival), added with Moonlit Thread - Epic ("reconstruct the random
//   affix of an Epic or Ultimate Hero Memory. Can add a special Random Affix to a Revived Hero Memory"): Ultimate only
//   (user-stated 2026-12-04, replacing the 2026-10-26 "Epic or better" decision), like the other Lunar Phase affixes.
// The editors flag a saved choice the rarity does not allow and keep it; the calculation reads saved memories as stored.

export const VORAX_ULTIMATE_MIN_LEVEL = 89;
export const MAX_ITEM_LEVEL = 100;
// `ultimate`: the band grafts every Ultimate affix at any of its tiers.
export const VORAX_ITEM_LEVEL_BANDS = Object.freeze([
  Object.freeze({ level: 85, tiers: Object.freeze(["5", "4", "3"]), ultimate: false, label: "85 (T5–T3)" }),
  Object.freeze({ level: 86, tiers: Object.freeze(["2"]), ultimate: false, label: "86 (T2)" }),
  Object.freeze({ level: 89, tiers: Object.freeze(["2", "1", "0"]), ultimate: true, label: "89 (T2–T0 · Ultimate)" }),
]);

/** The item level an editor reads: the entered number, 100 when empty or not a number (the crafter's default). */
export function editorItemLevel(value) {
  const level = Number(value);
  return Number.isFinite(level) && level > 0 ? level : MAX_ITEM_LEVEL;
}

/** The Vorax item level band an item level reads (VORAX_ITEM_LEVEL_BANDS): 89 and up the 89 band, 86–88 the 86 band, below 86 the 85 band. */
export function voraxItemLevelBand(itemLevel) {
  const level = editorItemLevel(itemLevel);
  return VORAX_ITEM_LEVEL_BANDS.filter((band) => band.level <= level).at(-1) || VORAX_ITEM_LEVEL_BANDS[0];
}
const voraxBandAllows = (band, family, tier) => (family?.library === "Ultimate Affix" ? band.ultimate : band.tiers.includes(String(tier?.tier)));

/**
 * The item level a craft or graft tier needs. `mode` is the crafter's ("rare" or "vorax"). A Vorax craft tier: the first band level that
 * grafts it (89 for every Ultimate tier), null when no band does (a non-Ultimate T0+, T6, T7).
 */
export function craftTierRequiredLevel(family, tier, { mode = "rare" } = {}) {
  const level = Number(tier?.level) || 1;
  if (mode === "vorax" && tier?.tier !== "L") return VORAX_ITEM_LEVEL_BANDS.find((band) => voraxBandAllows(band, family, tier))?.level ?? null;
  return level;
}

/** { allowed, requiredLevel, flag } for one tier at an item level; flag is "needs item level N" when not allowed. */
export function craftTierEligibility(family, tier, itemLevel, options = {}) {
  if (options.mode === "vorax" && tier?.tier !== "L") {
    const band = voraxItemLevelBand(itemLevel), requiredLevel = craftTierRequiredLevel(family, tier, options), allowed = voraxBandAllows(band, family, tier);
    const flag = allowed ? "" : requiredLevel == null ? "not in a Vorax item level band" : `needs item level ${VORAX_ITEM_LEVEL_BANDS.find((entry) => entry.level === requiredLevel).label}`;
    return { allowed, requiredLevel, flag };
  }
  const requiredLevel = craftTierRequiredLevel(family, tier, options);
  const allowed = requiredLevel <= editorItemLevel(itemLevel);
  return { allowed, requiredLevel, flag: allowed ? "" : `needs item level ${requiredLevel}` };
}

/**
 * The tier choices an editor offers: the family's tiers the item level allows, plus a stored tier (`keepTier`, its tier id) the
 * level does not allow, flagged, so changing the item level or reopening an item never drops or changes a saved affix.
 * Returns [{ tier, allowed, requiredLevel, flag }] in the family's order.
 */
export function craftTierChoices(family, itemLevel, { mode = "rare", keepTier = "" } = {}) {
  const keep = keepTier === null || keepTier === undefined ? "" : String(keepTier);
  return (family?.tiers || []).map((tier) => ({ tier, ...craftTierEligibility(family, tier, itemLevel, { mode }) }))
    .filter((choice) => choice.allowed || (keep !== "" && String(choice.tier.tier) === keep));
}

/** The game's memory rarities in quality order: the planner's stored key, the game's name, the quality (game log RareValue). */
export const MEMORY_RARITIES = Object.freeze([
  Object.freeze({ key: "normal", label: "Normal", quality: 1 }),
  Object.freeze({ key: "magic", label: "Magic", quality: 2 }),
  Object.freeze({ key: "epic", label: "Rare", quality: 3 }),
  Object.freeze({ key: "legendary", label: "Epic", quality: 4 }),
  Object.freeze({ key: "ultimate", label: "Ultimate", quality: 5 })
]);

/** A memory rarity the planner stores ("ultimate", "Epic" …) in lower case; "" when unknown. */
const rarityKey = (rarity) => { const key = String(rarity || "").trim().toLowerCase(); return key === "common" ? "normal" : key; };

/** The game's name of a stored memory rarity ("epic" → "Rare", "legendary" → "Epic"); unknown text as given. */
export function memoryRarityLabel(rarity) {
  const key = rarityKey(rarity);
  return MEMORY_RARITIES.find((entry) => entry.key === key)?.label || String(rarity || "");
}

const RARITY_RANK = Object.freeze(Object.fromEntries(MEMORY_RARITIES.map((entry) => [entry.key, entry.quality])));

/** Whether a memory's rarity is at least `minimum` (a stored key). Unknown rarity (older saves) is not gated. */
export function memoryRarityAtLeast(rarity, minimum) {
  const key = rarityKey(rarity);
  return !key || !(key in RARITY_RANK) || RARITY_RANK[key] >= RARITY_RANK[minimum];
}

/** Whether a memory can carry Rising Moon (Full Moon Revival: Ultimate only). */
export const memoryRarityAllowsRisingMoon = (rarity) => memoryRarityAtLeast(rarity, "ultimate");

/** The Memory Revival choices a rarity allows: { revivedAffix (regular, Young Moon), artificialMoon, lunarPhase, waxAndWane, risingMoon }. */
export function memoryRevivalOptions(rarity) {
  return { revivedAffix: memoryRarityAtLeast(rarity, "epic"), artificialMoon: memoryRarityAtLeast(rarity, "ultimate"), lunarPhase: memoryRarityAtLeast(rarity, "ultimate"), waxAndWane: memoryRarityAtLeast(rarity, "legendary"), risingMoon: memoryRarityAtLeast(rarity, "ultimate") };
}

/** The revival choice a revived affix name falls under: "artificialMoon", "lunarPhase" (`lunarPhase` true: a Lunar Phase name) or "revivedAffix". */
export function revivedAffixRevivalOption(name, lunarPhase = false) {
  return /^Artificial Moon(?::|$)/.test(String(name || "")) ? "artificialMoon" : lunarPhase ? "lunarPhase" : "revivedAffix";
}

/** The flag of a revival choice the rarity does not allow ("needs Rare or better" …), or "" when allowed. */
export function memoryRevivalFlag(option, rarity) {
  if (memoryRevivalOptions(rarity)[option]) return "";
  return { revivedAffix: "needs Rare or better", artificialMoon: "needs Ultimate", lunarPhase: "needs Ultimate", waxAndWane: "needs Epic or better", risingMoon: "needs Ultimate" }[option] || "";
}

/**
 * The Fixed / Random Affix slots a rarity has: { fixed, random }. User-confirmed 2026-12-03: Normal 0 / 0, Magic 1 / 1, Rare
 * (stored "epic") 1 / 1, Epic (stored "legendary") and Ultimate 2 / 2. Unknown rarity (older saves) is not gated (2 / 2).
 */
const MEMORY_AFFIX_SLOTS = Object.freeze({ normal: 0, magic: 1, epic: 1, legendary: 2, ultimate: 2 });
export function memoryAffixSlots(rarity) {
  const count = MEMORY_AFFIX_SLOTS[rarityKey(rarity)] ?? 2;
  return { fixed: count, random: count };
}

/** The flag of a stored affix in slot `index` (0-based) past the rarity's slots ("needs Magic or better …"), or "" when the slot exists. */
export function memoryAffixSlotFlag(group, index, rarity) {
  const slots = memoryAffixSlots(rarity), fixed = group === "fixedAffixes" || group === "fixed";
  const count = fixed ? slots.fixed : slots.random;
  if (Number(index) < count) return "";
  const minimum = Number(index) < 1 ? "Magic" : "Epic";
  return `needs ${minimum} or better (a ${memoryRarityLabel(rarity)} memory has ${count} ${fixed ? "Fixed" : "Random"} Affix${count === 1 ? "" : "es"})`;
}

/**
 * A memory editor draft trimmed to the rarity's slots: an affix in a slot past the limit is removed and its tier and roll reset
 * (fixed tier 1, random tier 0, roll null). The arrays keep their length. For a rarity change in the editor only; a saved memory
 * keeps its stored affixes (the editor flags them, the calculation reads them as stored).
 */
export function trimMemoryDraftToRarity(draft) {
  if (!draft) return draft;
  const slots = memoryAffixSlots(draft.rarity);
  for (const [group, tiers, rolls, count, tier] of [["fixedAffixes", "fixedTiers", "fixedRolls", slots.fixed, 1], ["randomAffixes", "randomTiers", "randomRolls", slots.random, 0]]) {
    (draft[group] || []).forEach((_, index) => {
      if (index < count) return;
      draft[group][index] = "";
      if (Array.isArray(draft[tiers])) draft[tiers][index] = tier;
      if (Array.isArray(draft[rolls])) draft[rolls][index] = null;
    });
  }
  return draft;
}

// The tiers each stored rarity rolls (user decision 2026-12-04; see the header). A rarity the table does not name (a draft with no
// rarity yet) offers what it did before: T1–T3, and T0 where memoryRarityAtLeast lets an unknown rarity through.
export const MEMORY_RARITY_TIER_SETS = Object.freeze({
  normal: Object.freeze({ fixed: Object.freeze([]), random: Object.freeze([]) }),
  magic: Object.freeze({ fixed: Object.freeze([3]), random: Object.freeze([3]) }),
  epic: Object.freeze({ fixed: Object.freeze([2, 3]), random: Object.freeze([2, 3]) }),
  legendary: Object.freeze({ fixed: Object.freeze([1, 2, 3]), random: Object.freeze([1, 2, 3]) }),
  ultimate: Object.freeze({ fixed: Object.freeze([1, 2, 3]), random: Object.freeze([0, 1, 2, 3]) }),
});
const DEFAULT_MEMORY_TIERS = Object.freeze({ fixed: Object.freeze([1, 2, 3]), random: Object.freeze([1, 2, 3]) });

/** The tiers a rarity offers: { fixed, random } (MEMORY_RARITY_TIER_SETS; fixed T0 only with Rising Moon on Ultimate). */
export function memoryRarityTiers(rarity, { risingMoon = false } = {}) {
  const set = MEMORY_RARITY_TIER_SETS[rarityKey(rarity)], ultimate = memoryRarityAtLeast(rarity, "ultimate");
  if (!set) return { fixed: [...(risingMoon && ultimate ? [0] : []), ...DEFAULT_MEMORY_TIERS.fixed], random: [...(ultimate ? [0] : []), ...DEFAULT_MEMORY_TIERS.random] };
  return { fixed: [...(risingMoon && ultimate ? [0] : []), ...set.fixed], random: [...set.random] };
}

/**
 * { allowed, flag } for a Hero Memory affix tier, by rarity only. kind: "Fixed Affix" | "Random Affix". A fixed T0 needs Rising
 * Moon on an Ultimate memory and a random T0 an Ultimate memory; any other tier the rarity's set (memoryRarityTiers) holds, flagged
 * "needs <the lowest rarity that rolls it> or better" when it does not.
 */
export function memoryTierEligibility({ kind, tier, rarity = "", risingMoon = false } = {}) {
  if (Number(tier) === 0 && (kind === "Fixed Affix" || kind === "Random Affix")) {
    if (kind === "Fixed Affix" && !risingMoon) return { allowed: false, flag: "needs Rising Moon" };
    if (!memoryRarityAtLeast(rarity, "ultimate")) return { allowed: false, flag: "needs Ultimate" };
    return { allowed: true, flag: "" };
  }
  if (kind !== "Fixed Affix" && kind !== "Random Affix") return { allowed: true, flag: "" };
  const group = kind === "Fixed Affix" ? "fixed" : "random", value = Number(tier);
  if (memoryRarityTiers(rarity, { risingMoon })[group].includes(value)) return { allowed: true, flag: "" };
  const lowest = MEMORY_RARITIES.find(({ key }) => MEMORY_RARITY_TIER_SETS[key]?.[group].includes(value));
  return { allowed: false, flag: lowest ? `needs ${lowest.label} or better` : "not on this rarity" };
}

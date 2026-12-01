import { isInactiveCoreLine } from "./granted-core-lines.js";
import { ACTIVE_SLOT_MAGUS_LEVEL_NOTE } from "./magus-active-slot.js";
import { slateTalentLines } from "./nether-king-authority.js";
import { hitPathMode, recipeHitFacts, skillLevelFromFacts } from "./recipe-hit-layers.js";
import { recipeDataVersion } from "./recipe-interpreter.js";
import { talentNodeClauses } from "./inverse-image-values.js";
import { normalizePercentageText } from "./percentage-text.js";
import { statAt } from "./stat-pool.js";
import { skillGameTagsSs13 } from "./data/skills/support-eligibility-ss13.generated.js";
import { minionSkillOwnersSs13 } from "./data/skills/minion-skill-owners-ss13.generated.js";

// "+N Minion Skill Level" (record 101080039: field 2006400 on the Minions tag 6000340) raises the skills whose stone carries 6000340: the
// skills that summon a Minion (Spirit Magus and Synthetic Troop summons, modules). The catalog's reference data tags carry no Minion tag, so a skill
// takes "Minion" here from its stone's own tags (skillGameTagsSs13: the linked catalog skills; minionSkillOwnersSs13: every summon that owns
// Minion skills, modules included). A Summon-tagged skill without it (Dazzling Bloom 2420, Dark Gate, Radical Order, the Empower summons) and
// every support (support stones carry Summon 6000180 and Non-Minions 6000170, never 6000340) take none (user decision 2026-11-30, superseding
// the 2026-10-22 "every Summon skill" reading).
const MINIONS_TAG_ID = 6000340;
const MINION_STONE_SKILLS = new Set([
  ...Object.entries(skillGameTagsSs13).filter(([, entry]) => (entry.tags || []).includes(MINIONS_TAG_ID)).map(([name]) => name),
  ...minionSkillOwnersSs13.filter((owner) => (owner.gameTagIds || []).includes(MINIONS_TAG_ID)).map((owner) => owner.owner)
]);
const OWNER_STONE_TAGS = new Map(minionSkillOwnersSs13.map((owner) => [owner.owner, owner.gameTagIds || []]));
/** A skill's own stone tag ids, by name (the linked catalog skills and the Minion owners, modules included); [] when neither lists it. */
export const stoneTagIdsFor = (name) => [...new Set([...(skillGameTagsSs13[name]?.tags || []), ...(OWNER_STONE_TAGS.get(name) || [])])];
/** Does this skill's stone carry the Minions tag 6000340? (By its game stone; a support never does.) */
export const stoneCarriesMinionTag = (skill) => skill?.role !== "support" && MINION_STONE_SKILLS.has(skill?.name);
/** The skill with "Minion" in its level tags when its stone carries 6000340 (the level readers' tag set; the same object otherwise). */
export function withStoneLevelTags(skill) {
  if (!skill || (skill.tags || []).includes("Minion") || !stoneCarriesMinionTag(skill)) return skill;
  return { ...skill, tags: [...(skill.tags || []), "Minion"] };
}

const levelPattern = /([+-]\d+)\s+(?:to\s+)?([A-Za-z]+(?:\s+[A-Za-z]+){0,2})\s+(?:Skill Levels?\b|Skills['’]? Levels?\b)/gi;

// A skill takes "Active Skill Level" lines when it is an active-role skill, or a Spirit Magus that Iris placed in an active skill
// slot (`activeSlotMagus`, set by src/planner.js from src/magus-active-slot.js `magusTakesActiveSkillLevels`; user-confirmed
// 2026-10-19). An Aura-slot Magus stays Aura-role and does not.
// The Main Skill is the planner's Main Skill (skill.isMainSkill, set by src/planner.js; 2026-11-15): every active-slot skill of a custom board
// has role "main", so the role alone gave every board skill the "Main Skill Level" lines (game records 101080104, 404339744, 183539 write field
// 2006400 / 20064002 on Main Skill 6020000 only). A skill object without the flag keeps the role reading.
export const isMainSkillForLevels = (skill) => skill.isMainSkill ?? skill.role === "main";
const takesActiveLevels = (skill) => skill.role !== "aura" && skill.role !== "support" || skill.activeSlotMagus === true;

function matchingBonusDetail(text, skill) {
  const tags = new Set((skill.tags || []).map((tag) => tag.toLowerCase()));
  let total = 0, activeSlot = 0;
  for (const match of String(text || "").matchAll(levelPattern)) {
    const suffix = String(text).slice(match.index + match[0].length);
    if (/^\s+(?:for each|for every|when|while|if|per)\b/i.test(suffix)) continue;
    // "… for every +1 to Spell Skill Level" (Nether King Ultimate node) names a level as the scaling unit; it grants none.
    const prefix = String(text).slice(0, match.index);
    if (/(?:for each|for every|per)\s*$/i.test(prefix)) continue;
    const category = match[2].toLowerCase();
    // A compound category names every tag the skill needs ("+1 Spell Projectile Skill Level", "+2 Attack Projectile Skill
    // Level": Spell and Projectile skills); a multi-word tag ("Spirit Magus", "Synthetic Troop") matches whole first.
    // Before 2026-10-18 a compound category matched no skill (On the Sublime's line read Inactive on Homing Frost Bolt).
    const words = category.split(/\s+/);
    // "+N Minion Skill Level": the skill's "Minion" tag comes from its stone (withStoneLevelTags; tag 6000340, user decision 2026-11-30).
    const hasTag = (word) => tags.has(word);
    const tagged = hasTag(category) || (words.length > 1 && words.every(hasTag));
    // "+N <tag> Active Skill Level": the Active part is the role, the other words are tags the skill needs. Each match counts
    // once, so a line is never added twice through two categories.
    const activeTagged = words.length > 1 && words.includes("active") && takesActiveLevels(skill) && words.filter((word) => word !== "active").every((word) => tags.has(word));
    const activeLine = category === "active" && takesActiveLevels(skill) || activeTagged;
    const applies = category === "all" || activeLine || category === "passive" && skill.role === "aura" || category === "main" && isMainSkillForLevels(skill) || tagged;
    if (!applies) continue;
    total += Number(match[1]);
    if (activeLine && !tagged && skill.role === "aura") activeSlot += Number(match[1]);
  }
  return { total, activeSlot };
}
const matchingBonus = (text, skill) => matchingBonusDetail(text, skill).total;

/** Does a skill-level line ("+2 Fire Skill Level", "+1 to All Skills' Levels") raise this skill? (coverage badges) */
export function skillLevelLineApplies(text, skill) {
  return matchingBonus(text, withStoneLevelTags(skill)) !== 0;
}

// "+1 Main Skill Level for each empty Passive Skill Slot" / "+1 Passive Skill Level for each empty Active Skill Slot" (Necklace of
// Inverse; gear uniques round 2): N levels per empty slot of that kind. The empty slots come from the planner's skill board (5 skill
// slots, 4 Aura slots read as the Passive Skill slots: provisional), `sources.emptySkillSlots`.
const EMPTY_SLOT_LEVEL = /^\+(\d+) (Main|Passive|Active) Skill Levels? for each empty (Passive|Active) Skill Slot$/i;
export function emptySlotLevelLine(text) {
  if (!/each\s+empty/i.test(String(text || ""))) return null;
  const match = String(text || "").replace(/\s+/g, " ").trim().match(EMPTY_SLOT_LEVEL);
  return match ? { per: Number(match[1]), target: match[2].toLowerCase(), slot: match[3].toLowerCase() } : null;
}
export const emptySlotLevelApplies = (line, skill) => line.target === "main" ? isMainSkillForLevels(skill) : line.target === "passive" ? skill.role === "aura" : takesActiveLevels(skill);

// Levels a line derives from what the build holds (chunk 12): `facts` come from the planner's first pass (src/planner.js levelFacts:
// the resistances are resolved after the skill levels, and a level moves neither). Levels are whole (the planner's own truncation).
//   The Three Saints (record 1423597): each element tag takes GetFloorInt(its capped resistance ÷ p0) × p1.
//   Fire Lord's Pyric Stride (record 3518581): min(p2, the uncapped Fire Resistance ÷ p0 × p1) on Terra skills.
//   Phantom (record 183539): at Full Mana, the sealed Life ÷ p0 × p1 on the Main Skill.
const SAINTS_LEVEL = /^\+(\d+) to corresponding Elemental Skill Level for every (\d+(?:\.\d+)?)% Effective Elemental Resistance you have$/i;
const TERRA_FIRE_LEVEL = /^\+(\d+) to Terra Skill Level for every \+(\d+(?:\.\d+)?)% Fire Resistance, up to \+(\d+)$/i;
const SEALED_LIFE_LEVEL = /^For every (\d+(?:\.\d+)?)% Life Sealed when at Full Mana, Main Skill's level \+(\d+)$/i;
const cleanLevelLine = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").replace(/ ([,.])/g, "$1").trim();
const derivedLineCache = new Map();
export const isDerivedLevelLine = (text) => {
  const key = String(text ?? "");
  let out = derivedLineCache.get(key);
  if (out === undefined) {
    out = isDerivedLevelLineUncached(key);
    if (derivedLineCache.size > 100000) derivedLineCache.clear();
    derivedLineCache.set(key, out);
  }
  return out;
};
const isDerivedLevelLineUncached = (text) => String(text ?? "").split(/\r?\n/).some((part) => [SAINTS_LEVEL, TERRA_FIRE_LEVEL, SEALED_LIFE_LEVEL].some((pattern) => pattern.test(cleanLevelLine(part))));
export function derivedLevelLine(text, skill, facts) {
  if (!isDerivedLevelLine(text)) return null;
  const line = String(text ?? "").split(/\r?\n/).map(cleanLevelLine).find((part) => isDerivedLevelLine(part));
  if (!line) return null;
  const tags = new Set(skill.tags || []);
  let match = line.match(SAINTS_LEVEL);
  if (match) {
    const levels = ["Fire", "Cold", "Lightning"].filter((element) => tags.has(element)).reduce((total, element) => total + Math.floor(Math.max(0, Number(facts?.resistances?.[element]?.effective) || 0) / Number(match[2])) * Number(match[1]), 0);
    return { levels, note: `effective resistance of the skill's element ÷ ${match[2]}` };
  }
  match = line.match(TERRA_FIRE_LEVEL);
  if (match) {
    if (!tags.has("Terra")) return { levels: 0 };
    return { levels: Math.trunc(Math.min(Number(match[3]), Math.max(0, Number(facts?.resistances?.Fire?.total) || 0) / Number(match[2]) * Number(match[1]))), note: `Fire Resistance ${Number(facts?.resistances?.Fire?.total) || 0}% ÷ ${match[2]}` };
  }
  match = line.match(SEALED_LIFE_LEVEL);
  if (!isMainSkillForLevels(skill) || !facts?.fullMana) return { levels: 0 };
  return { levels: Math.trunc((Number(facts.lifeSealedPercent) || 0) / Number(match[1]) * Number(match[2])), note: `${Number(facts.lifeSealedPercent) || 0}% Life sealed ÷ ${match[1]}, at Full Mana` };
}

// Recipe step 3 (research/recipe-interpreter-step1-2026-10-25.md §15): each line's skill levels from its game recipe (field 2006400 by skill
// tag: a type tag, Active 6000200, Main Skill 6020000, Support 6000100) where the recipe places the line; the text pattern otherwise
// (TLI_HIT_PATH=text restores it).
// Memo (planner performance 2026-11-08): keyed on everything levelDetailUncached reads (the path mode, the installed recipe table,
// the line's origin, source and text, the skill's role, tags and active-slot Magus flag); each call gets a fresh copy.
// The key's parts that do not depend on the line (the path mode, the recipe table, the skill's own fields) are read once per walk
// (`keyParts`, levelKeyParts; planner performance 2026-11-29): the same key, built with one path-mode read instead of one per line.
const levelDetailCache = new Map();
const levelKeyParts = (skill) => ({ head: `${hitPathMode()}\u0001${recipeDataVersion()}`, tail: [skill.role ?? "\u0002", skill.isMainSkill == null ? 2 : skill.isMainSkill ? 1 : 0, skill.activeSlotMagus === true ? 1 : 0, (skill.tags || []).join("\u0002")].join("\u0001") });
function levelDetail(text, skill, origin, source, keyParts = levelKeyParts(skill)) {
  const key = `${keyParts.head}\u0001${origin ?? "\u0002"}\u0001${source ?? "\u0002"}\u0001${String(text ?? "")}\u0001${keyParts.tail}`;
  let hit = levelDetailCache.get(key);
  if (!hit) {
    hit = levelDetailUncached(text, skill, origin, source);
    if (levelDetailCache.size > 100000) levelDetailCache.clear();
    levelDetailCache.set(key, hit);
  }
  return { total: hit.total, activeSlot: hit.activeSlot };
}
function levelDetailUncached(text, skill, origin, source) {
  if (hitPathMode() !== "recipe") return matchingBonusDetail(text, skill);
  let total = 0, activeSlot = 0;
  for (const part of String(text || "").split(/\r?\n/)) {
    if (!part.trim()) continue;
    const recipe = skillLevelFromFacts(recipeHitFacts({ origin, source, text: part }), skill);
    const detail = recipe ?? matchingBonusDetail(part, skill);
    total += detail.total; activeSlot += detail.activeSlot;
  }
  return { total, activeSlot };
}

export function skillLevelBonus(skill, sources) {
  return skillLevelFromCandidates(skill, skillLevelCandidates(sources), sources);
}

/**
 * The level walk (unification step 2, slice 2.14): the build's level line candidates, skill-independent, in the walk's order: gear items'
 * modifiers and corrosion (a duplicate core copy's lines left out), talent node clauses with their rank multipliers, active cores, slates, pact
 * lines ({ text, name, multiplier, origin }), and the gated levels (Hatch Out). Which candidates a skill takes is skillLevelFromCandidates'.
 */
export function skillLevelCandidates(sources) {
  const lines = [];
  const add = (text, name, multiplier = 1, origin = "gear") => { lines.push({ text, name, multiplier, origin }); };
  for (const item of sources.gear || []) {
    // A duplicate core copy's lines (src/granted-core-lines.js resolveCoreCopies; cores never stack, 2026-10-21) are left out.
    for (const modifier of [...(item.modifiers || []), ...(item.corrosionModifiers || [])]) add(item.inactiveCoreLines?.length ? String(modifier).split(/\r?\n/).filter((line) => !isInactiveCoreLine(item, line)).join("\n") : modifier, item.name);
  }
  for (const panel of sources.talents || []) {
    for (const node of panel.allocatedNodes || []) {
      if (node.rank > 0 && !node.replacedBy) for (const { text, multiplier } of talentNodeClauses(node)) add(text, `${panel.name} talent`, multiplier, "talent");
    }
    for (const core of panel.activeCores || []) add(core.description, `${panel.name} core talent`, 1, "core");
  }
  for (const slate of sources.slates || []) {
    for (const affix of slateTalentLines(slate)) add(affix, slate.name, 1, "slate");
  }
  // Pact spirit lines (G6, 2026-11-12; src/planner.js levelSources.pacts): "+N Spirit Magus Skill Level" (record 557054), read like a talent's.
  for (const line of sources.pacts || []) add(line.text, line.source, line.multiplier ?? 1, "pact");
  return { lines, gated: [...(sources.gatedLevels || [])] };
}

/** One skill's levels from the walk's candidates (skillLevelBonus's reduction; the per-line Math.trunc kept). `sources` gives the empty skill
 * slots and the level facts, read at the call. */
export function skillLevelFromCandidates(skill, candidates, sources) {
  skill = withStoneLevelTags(skill);
  const contributions = [];
  const keyParts = levelKeyParts(skill);
  const add = (text, name, multiplier = 1, origin = "gear") => {
    const empty = emptySlotLevelLine(text);
    if (empty) {
      const slots = Math.max(0, Number(sources.emptySkillSlots?.[empty.slot]) || 0);
      const levels = emptySlotLevelApplies(empty, skill) ? Math.trunc(empty.per * slots * multiplier) : 0;
      if (levels) contributions.push({ name, text, levels, provisional: `${slots} empty ${empty.slot} slot${slots === 1 ? "" : "s"} on the skill board (provisional)` });
      return;
    }
    const derived = derivedLevelLine(text, skill, sources.levelFacts);
    if (derived) {
      if (derived.levels) contributions.push({ name, text, levels: derived.levels, provisional: derived.note });
      return;
    }
    const detail = levelDetail(text, skill, origin, name, keyParts);
    const levels = Math.trunc(detail.total * multiplier);
    // Shown in the level breakdown with the rule that lets an active-slot Magus take it.
    if (levels) contributions.push({ name: detail.activeSlot ? `${name} · ${ACTIVE_SLOT_MAGUS_LEVEL_NOTE}` : name, text, levels, ...(detail.activeSlot ? { activeSlotMagus: true } : {}) });
  };
  for (const line of candidates.lines || []) add(line.text, line.name, line.multiplier, line.origin);
  // Levels the planner settles behind a gate (Dual Kismet: Hatch Out's "-5 to Aura Skill Level" with no Energy Shield, game affix 916287744:
  // field 2006400 on the Aura tag; src/planner.js levelSources.gatedLevels): { name, text, levels, tag }. An Aura skill only, not a support
  // whose catalog tags list Aura (Aura Amplification): the record names the skill tag.
  for (const entry of candidates.gated || []) {
    if (skill.role === "support" || !(skill.tags || []).includes(entry.tag) || !entry.levels) continue;
    contributions.push({ name: entry.name, text: entry.text, levels: entry.levels, ...(entry.note ? { provisional: entry.note } : {}) });
  }
  return { total: contributions.reduce((sum, entry) => sum + entry.levels, 0), contributions };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Skill levels from the stat pool (unification step 2, slice 2.14; src/stat-pool.js statAt). The level walk is not modifierTexts (it walks gear,
// talents, cores, slates and pact lines itself, and each contribution's name is echoed into the setups' level breakdowns), so in phase a its
// candidates are registered once per pass as they are (layers "walk" and "gated", model writes; src/planner.js registers them once the pact
// lines and the gated levels are known) and each read site reduces what it reads back with skillLevelFromCandidates. The oracle's selection
// check compares the registered candidates with a fresh walk at the site's own point (a stale registration shows), and its value check the
// whole bonus; the independent checks are the fingerprint, the town dump and the record view (src/planner.js observeSkillLevel).
const candidateReadings = (candidates) => [...(candidates.lines || []).map((item) => ({ line: { source: item.name ?? null, text: item.text ?? null, multiplier: item.multiplier ?? null, origin: item.origin ?? null }, entry: { layer: "walk" } })),
  ...(candidates.gated || []).map((item) => ({ line: { source: item.name ?? null, text: item.text ?? null }, entry: { layer: "gated", levels: item.levels ?? null, tag: item.tag ?? null, note: item.note ?? null } }))];
/** The level walk's candidates registered in the pass pool (keyed: a second registration replaces the first). */
export function registerSkillLevelCandidates(pool, sources) {
  if (!pool) return;
  const candidates = skillLevelCandidates(sources);
  pool.register("skillLevel", "walk", candidates.lines, { key: "levelSources" });
  pool.register("skillLevel", "gated", candidates.gated, { key: "levelSources" });
}
/** A skill's level bonus at a read site (`site`, its own name): skillLevelBonus, with the candidates from the pool under oracle / pool. */
export function skillLevelAt(pool, site, skill, sources) {
  if (!pool) return skillLevelBonus(skill, sources);
  return statAt(pool, "skillLevel", site, {
    legacy: () => skillLevelBonus(skill, sources),
    pooled: () => { const candidates = { lines: pool.read("skillLevel", { layers: ["walk"] }).items, gated: pool.read("skillLevel", { layers: ["gated"] }).items }; return { value: skillLevelFromCandidates(skill, candidates, sources), readings: candidateReadings(candidates) }; },
    legacyReadings: () => candidateReadings(skillLevelCandidates(sources))
  });
}

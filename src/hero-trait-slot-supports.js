// Hero-trait support slots (user decision 2026-12-02; research/guard-holy-domain-2026-12-02.md §5): a trait line "Gains a Skill
// Slot, in which a Support Skill or Activation Medium Support Skill can be installed to support Trait Skill <skill>" (Rosa – High
// Court Chariot's Holy Domain, Moto – Charge Calling's Charge Calling) holds one support, stored in hero.heroTraitSupports[heroId]
// (level hero.heroTraitSupportLevels, config hero.heroTraitSupportConfigs). The installed support is read as a support of that
// Trait Skill: one setup `trait:<skill>` with the cast stone's own game tags, the support at its stored level plus the build's support
// level lines (src/planner.js resolveSetupSupports), and the game's support filter on those tags (proven: the stones' tags and the
// support stones' include / exclude groups, config_skill_stone). The setup is kept out of the board setups: it deals no damage, seals
// no Mana, costs no Energy (the slot line's record 196752832 is empty: the slot is a server feature, read as no Energy) and is not on
// the hit path. Its supports reach only the readers that take a support's own effect on any skill: Guard's Barrier
// (src/barrier-sources.js guardBarrierSources). Inferred: the slot binds the support to the Trait Skill like a socket (so "this skill"
// 5000002 is the Trait Skill's id), the build's support level lines reach it, and Desperation's label 3050604 (record 683920 node
// 2500) makes the Holy Domain cast the channeled stone (402041 / 402043; without Desperation 402040 / 402042).
import { CATALOG_TAG_GAME_IDS, GAME_SKILL_TAG_NAMES } from "./data/skills/support-eligibility-ss13.generated.js";
import { supportFitsTagIds } from "./support-compatibility.js";

// Stone tags read from config_skill_stone (gamedata-2026-10-31): 6001100 Spell, 6000200 Active, 6000030 Channeled, 6000140 Persistent,
// 6000081 Triggerable, 6000180 Summon, 6001230 Empower, 6210030 / 6100300 family tags, 6400000 / 6400004 the trait-skill tags.
export const HERO_TRAIT_SUPPORT_SLOTS = Object.freeze({
  "rosa-high-court-chariot": Object.freeze({
    hero: "High Court Chariot", skill: "Holy Domain",
    stones: Object.freeze({
      cast: Object.freeze({ id: 402040, tags: Object.freeze([6001100, 6000200, 6000081, 6210030, 6400000, 6400004]) }),
      // Under Desperation (label 3050604) the Trait Skill is channeled: 402041 (and its recast 402043, the same tags).
      channeled: Object.freeze({ id: 402041, tags: Object.freeze([6001100, 6000200, 6000030, 6000140, 6210030, 6400000, 6400004]) })
    })
  }),
  "moto-charge-calling": Object.freeze({
    hero: "Charge Calling", skill: "Charge Calling",
    stones: Object.freeze({ cast: Object.freeze({ id: 402020, tags: Object.freeze([6001100, 6000140, 6000200, 6000180, 6000170, 6000081, 6001230, 6100300, 6400000]) }) })
  })
});

const SLOT_LINE = /^Gains a Skill Slot, in which a Support Skill or Activation Medium Support Skill can be installed to support Trait Skill (.+?)\.?$/i;
const squash = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
const tagNames = (ids) => [...new Set(ids.map((id) => GAME_SKILL_TAG_NAMES[id]).filter((name) => name && CATALOG_TAG_GAME_IDS[name]))];

/** The slot line of this Trait Skill among the build's active trait lines (present only while its trait is active). */
export function traitSlotLineActive(modifierTexts = [], skill) {
  return modifierTexts.some((line) => line?.origin === "trait" && squash(line.text).match(SLOT_LINE)?.[1]?.toLowerCase() === String(skill).toLowerCase());
}

/**
 * The installed slot support as a Trait Skill setup, or null when the selected hero has no slot or the slot is empty.
 * @param {object} p
 * @param {object} p.hero state.hero
 * @param {object[]} p.modifierTexts the build's lines (the slot line is a trait line)
 * @param {boolean} p.channeled the Trait Skill casts its channeled stone (Rosa: Desperation)
 * @param {boolean} p.pressed the Trait Skill switch (traitSkillOnCooldown) is on
 * @param {Function} p.resolveSupport (setup, { name, level, config }) → the resolved support entry (src/planner.js resolveSetupSupports)
 * @returns {object|null} { heroId, skill, stone, gameTagIds, tags, supportName, support, fits, active, reason, setup }
 */
export function heroTraitSlotSkill({ hero = {}, modifierTexts = [], channeled = false, pressed = true, resolveSupport = null } = {}) {
  const heroId = hero?.selectedHeroId || "";
  const config = HERO_TRAIT_SUPPORT_SLOTS[heroId];
  const supportName = config ? String(hero?.heroTraitSupports?.[heroId] || "") : "";
  if (!config || !supportName) return null;
  const stone = channeled && config.stones.channeled ? config.stones.channeled : config.stones.cast;
  const gameTagIds = [...stone.tags];
  const tags = tagNames(gameTagIds);
  const setupKey = `trait:${config.skill}`;
  const base = { name: config.skill, setupKey, role: "trait", traitSlot: heroId, granted: true, grantSource: config.hero, tags, gameTagIds, stoneId: stone.id, baseLevel: 20, addedLevels: 0, effectiveLevel: 20, levelBonusSources: [], energyCost: 0, enabledSupportSlots: 1, occupiedSupportSlots: [true, false, false, false, false] };
  const level = Number(hero?.heroTraitSupportLevels?.[heroId]) || 20;
  const support = resolveSupport ? resolveSupport(base, { name: supportName, level, config: hero?.heroTraitSupportConfigs?.[heroId] || null }) : { name: supportName, level, baseLevel: level, addedLevels: 0, effectiveLevel: level, enabled: true, effects: [] };
  const fits = supportFitsTagIds(supportName, new Set(gameTagIds));
  const slotLine = traitSlotLineActive(modifierTexts, config.skill);
  const reason = !slotLine ? `no "${config.skill}" support slot line in the build (its trait is not active)`
    : !pressed ? "the Trait Skill switch is off: the Trait Skill is never pressed"
    : fits === false ? `the game's support filter rejects ${supportName} on ${config.skill}'s cast stone ${stone.id} (${tags.join(", ")})${heroId === "rosa-high-court-chariot" && !channeled ? "; the channeled stone needs Desperation" : ""}`
    : null;
  const active = !reason;
  const setup = { ...base, enabled: active, supports: [{ ...support, enabled: active && support.enabled !== false, traitSlot: heroId }] };
  return { heroId, skill: config.skill, hero: config.hero, stone: stone.id, gameTagIds, tags, supportName, support: setup.supports[0], fits, active, reason, setup };
}

/**
 * The slot line's badge (both heroes): what is installed and what it does on the dummy.
 * @param {object|null} slot heroTraitSlotSkill's result (null: empty slot)
 * @param {object} p
 * @param {string} p.skill the Trait Skill's name
 * @param {string} p.emptyReason the reason for an empty slot
 * @param {object[]} [p.barrierReaders] the line resolver's In calc "while Barrier is active" entries (src/planner.js)
 */
export function traitSlotSupportRead(slot, { skill, emptyReason, barrierReaders = [] } = {}) {
  if (!slot) return { status: "No DPS effect", reason: emptyReason, bodies: [] };
  const name = slot.supportName;
  const level = slot.support?.effectiveLevel ?? slot.support?.level;
  const label = `${name}${Number.isFinite(level) ? ` Lv.${level}` : ""} in ${skill}'s slot`;
  if (!slot.active) return { status: "Inactive", reason: `${label}: ${slot.reason}`, bodies: [] };
  const own = `${skill} deals no damage, so its "for the supported skill" damage has nothing to scale`;
  if (name === "Guard") {
    const barrier = `Guard on the channeled ${skill} keeps a Barrier up (user-confirmed 2026-10-10 rule; the record cycle is open question guard-barrier-gates)`;
    if (barrierReaders.length) return { status: "In calc", reason: `${label}: ${barrier}, read by ${barrierReaders.map((entry) => `"${entry.text}"`).join(", ")}; ${own}`, bodies: [] };
    return { status: "No DPS effect", reason: `${label}: ${barrier} (Effective HP: the Barrier Shield joins the usable pool), and no line on the build reads Barrier for damage; ${own}`, bodies: [] };
  }
  return { status: "Not modeled", reason: `${label}: the support fits the cast stone ${slot.stone} but its effects on ${skill} are not read (only Guard's Barrier is); ${own}`, bodies: [] };
}

/**
 * The slot line's entry in the line resolver's list is read inside the resolver, before the resolver has settled the "while Barrier is
 * active" lines it then reads; once they are settled (`slot.barrierReaders`), the entry takes the final reading (status only: the
 * slot line derives no line).
 */
export function settleTraitSlotEntries(lines = [], slot, read) {
  // Only a Barrier reader changes the reading the resolver made (an empty list gives the same text and status).
  if (!slot?.barrierReaders?.length) return;
  for (const line of lines) {
    if (line?.condition !== "heroModule" || squash(line.text).match(SLOT_LINE)?.[1]?.toLowerCase() !== slot.skill.toLowerCase()) continue;
    const final = read();
    const text = String(line.conditionText || ""), at = text.indexOf(`: ${slot.supportName}`);
    Object.assign(line, { status: final.status, active: final.status === "In calc", conditionText: at >= 0 ? `${text.slice(0, at)}: ${final.reason}` : final.reason });
  }
}

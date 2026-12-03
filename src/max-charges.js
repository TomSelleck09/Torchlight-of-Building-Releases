// Max Charges of one skill (game field 2006020), one count for every reader (user decision 2026-12-03, after a Google AI Mode answer the
// user approved; not an in-game test: research/mass-effect-max-charges-2026-12-03.md, research/google-ai-mode-answers-2026-12-02.md §6).
//
//   base  = the Split header's `cdTimes` (Shadow Dash 2, the Elixirs and Tonics 3; 0 on every other skill, which acts as 1);
//   extra = the setup's supports' "+N Max Charges for the supported skill" (record 200000372 on [this skill]: Mass Effect, Magic Dash,
//           Medicinal Buildup, Lion's Roars)
//         + every "+N Max Charges" line (record 139226: field 2006020, no tag, so every skill)
//         + "+N Max <Tag> Skill Charges" where the skill carries the tag after its supports' tag changes (101080019 Mobility, 808740 Warcry,
//           633351 Restoration)
//         + "+N Max Charges for <Skill>" on that skill (699148544: "+3 Max Charges for Dark Gate").
//
// Mass Effect's "+X% effect for the supported skill for every +1 Charge, up to +3X%" counts the extra charges only, never the base charge
// (src/empower-effects.js empowerEffectFactor, src/aim-model.js, src/skill-hit-debuffs.js). Charges recover one at a time, one per
// effective cooldown, so the long-run rate is one use per cooldown whatever the count (sustained); with own buffs built before engaging a
// skill opens the fight with all its charges stored (the 5 s / 20 s windows and the 60 s recount). A Charging Progress skill (Restoration:
// the Elixirs) fills its charges by Charging Progress, not by its cooldown: its own model (`chargingProgress`).
import { normalizePercentageText } from "./percentage-text.js";
import { skillTimingSs13 } from "./data/skills/skill-timing-ss13.generated.js";

const UNTAGGED = /^\+?(\d+(?:\.\d+)?) Max Charges$/i;
const TAG_SCOPED = /^\+?(\d+(?:\.\d+)?) Max ([A-Za-z]+) Skill Charges$/i;
const NAMED = /^\+?(\d+(?:\.\d+)?) Max Charges for (?!the supported skill)(.+)$/i;
const TAG_RECORDS = Object.freeze({ Mobility: 101080019, Warcry: 808740, Restoration: 633351 });

const clean = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").trim();
const clausesOf = (text) => String(text ?? "").split(/\s*\|\s*|\n/).map(clean).filter(Boolean);

/** A setup's tag names after its supports' stone-filter tag changes (as src/support-compatibility.js skillTagsWithSupportChanges; kept here
 * so the Empower and hit-debuff readers need no import of that module, whose import graph reaches the weapon model). */
export function setupTagsWithSupportChanges(tags = [], setup = null) {
  const out = new Set(tags || []);
  for (const tag of setup?.supportAddedTags || []) out.add(tag);
  for (const tag of setup?.supportRemovedTags || []) out.delete(tag);
  return out;
}

/** The Split header's base charges: `cdTimes`, 0 read as 1. */
export function baseMaxCharges(name) {
  return Math.max(1, Number(skillTimingSs13[name]?.cdTimes) || 1);
}

/**
 * The build's Max Charges lines that reach one skill (untagged, its tags', its name's), each { source, text, value, kind, record }.
 * @param {object} p { name, tags (names, after the supports' tag changes), modifierTexts }
 */
export function maxChargeLines({ name = null, tags = [], modifierTexts = [] } = {}) {
  const tagSet = tags instanceof Set ? tags : new Set(tags || []);
  const out = [];
  for (const line of modifierTexts) {
    if (!line || line.origin === "derived") continue;
    for (const clause of clausesOf(line.text)) {
      const scale = line.multiplier ?? 1;
      let match = clause.match(UNTAGGED);
      if (match) { out.push({ source: line.source, text: line.text, value: Number(match[1]) * scale, kind: "untagged", record: 139226 }); continue; }
      match = clause.match(TAG_SCOPED);
      if (match) { const tag = match[2]; if (tagSet.has(tag)) out.push({ source: line.source, text: line.text, value: Number(match[1]) * scale, kind: "tag", tag, record: TAG_RECORDS[tag] ?? null }); continue; }
      match = clause.match(NAMED);
      if (match && name && match[2].trim().toLowerCase() === String(name).toLowerCase()) out.push({ source: line.source, text: line.text, value: Number(match[1]) * scale, kind: "named", record: /Dark Gate/i.test(match[2]) ? 699148544 : null });
    }
  }
  return out;
}

/**
 * One skill's Max Charges.
 * @param {object} p { name, tags, clauses (the setup's support clauses: family "empower" kind "charges"), modifierTexts,
 *   supportCharges (instead of the clauses: [{ source, value }]), base (instead of the Split header's) }
 * @returns {{ base, extra, total, sources, lines, chargingProgress }}
 */
export function maxChargeCount({ name = null, tags = [], clauses = [], modifierTexts = [], supportCharges = null, base = null } = {}) {
  const tagSet = tags instanceof Set ? tags : new Set(tags || []);
  const own = supportCharges ?? clauses.filter((clause) => clause.family === "empower" && clause.kind === "charges" && Number.isFinite(clause.value)).map((clause) => ({ source: clause.source, text: clause.text, value: clause.value, kind: "support" }));
  const lines = maxChargeLines({ name, tags: tagSet, modifierTexts });
  const sources = [...own.map((item) => ({ ...item, kind: "support" })), ...lines];
  const baseCharges = Math.max(1, Number(base) || baseMaxCharges(name));
  const extra = sources.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  return { base: baseCharges, extra, total: baseCharges + extra, sources, lines, chargingProgress: tagSet.has("Restoration") };
}

/**
 * The casts of a skill cast whenever it is ready, with `charges` stored at engagement and one recharge timer (one charge per cooldown,
 * restarted while a charge is missing), each cast `holdSeconds` after the last at the soonest (its buff's duration: it is recast when the
 * buff ends while a charge is stored). Returns the cast times up to `horizonSeconds`.
 */
export function bankedCastTimes({ charges = 1, cooldownSeconds, holdSeconds, firstSeconds = 0, horizonSeconds = 120 } = {}) {
  const casts = [];
  if (!(cooldownSeconds > 0) || !(holdSeconds > 0)) return casts;
  let stored = Math.max(1, Math.floor(charges)), timerStart = null, t = firstSeconds;
  const settle = (now) => { while (timerStart !== null && timerStart + cooldownSeconds <= now + 1e-9) { stored += 1; timerStart = stored < charges ? timerStart + cooldownSeconds : null; } };
  while (t < horizonSeconds && casts.length < 10000) {
    settle(t);
    if (stored < 1) { t = timerStart + cooldownSeconds; settle(t); }
    casts.push(t);
    stored -= 1;
    if (timerStart === null) timerStart = t;
    t += holdSeconds;
  }
  return casts;
}

/** A buff's on / off steps from its cast times (each cast up `durationSeconds`), as a "steps" schedule's points. */
export function bankedBuffPoints(casts = [], durationSeconds) {
  const points = [[0, 0]];
  for (let i = 0; i < casts.length; i++) {
    const end = casts[i] + durationSeconds;
    points.push([casts[i], 1]);
    if (i + 1 >= casts.length || casts[i + 1] > end + 1e-9) points.push([end, 0]);
  }
  const merged = [];
  for (const point of points) { if (merged.length && Math.abs(merged[merged.length - 1][0] - point[0]) < 1e-9) merged[merged.length - 1] = point; else merged.push(point); }
  return merged;
}

// The skill selector's support crafter (user request 2026-12-04: "Any skill that has different affix tiers should get that craftable
// box to the right. also make these colored tier indicators."): a support with tiered affixes (Activation Mediums, the Magnificent /
// Noble supports and the other progression supports, the Scorching Beam supports' main affix) shows a support card on the left (one row
// per affix line: its tier chip, its line, its typed values) and an options panel on the right (the selected row's choices), as the gear
// and memory crafters do (src/craft-item-card.js, src/craft-affix-panel.js).
//
// Pure rules here (a support name and its special config in, a new config or row facts out; no DOM). The config transitions are the
// selector's own handlers lifted verbatim, and src/app.js runs both its older controls and the crafter through them, so the support's
// stored config is the one the old controls stored. Tests: tests/support-crafter.test.js.

import {
  activationMediumAffixLines, activationMediumGameLine, activationMediumLineConfigs, activationMediumSelectedLines, progressionSupportText,
  progressionSupportTierData, specialSupportTierData,
} from "./data/skills/special-support-tiers-ss13.js";
import { activationMediumGameAffixesSs13 } from "./data/skills/activation-medium-game-affixes-ss13.generated.js";
import { chooseTierForValue } from "./affix-editor-input.js";

const RANGE_PATTERN = /\((-?\d+(?:\.\d+)?)\s*–\s*(-?\d+(?:\.\d+)?)\)/g;
const tidy = (text) => String(text ?? "").replace(/\s+%/g, "%").replace(/\s+\./g, ".").trim();
const clamp = (range, value) => Math.max(Math.min(range.min, range.max), Math.min(Math.max(range.min, range.max), Number(value)));
const clampOr = (range, value) => (Number.isFinite(Number(value)) ? clamp(range, value) : range.max);

/** The crafter kind of a support: "am" (Activation Medium lines), "progression" (one tier for all lines), "special" (a main affix tier and roll), or null. */
export function supportCrafterKind(name) {
  if (specialSupportTierData(name)) return "special";
  if (!progressionSupportTierData(name)) return null;
  return activationMediumAffixLines(name) ? "am" : "progression";
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Config transitions (each returns the next config; the selector's handlers in src/app.js call these).

/** An Activation Medium line set to a tier (null: Off, the line not rolled), at that tier's maximum rolls; a choice-group line keeps the choice. */
export function amSetLineTier(name, config, index, tier) {
  const lines = activationMediumLineConfigs(name, config), line = activationMediumAffixLines(name)?.[index];
  if (!lines || !line) return config;
  const option = tier == null ? null : line.options.find((item) => item.tier === Number(tier));
  lines[index] = option ? { tier: option.tier, rolls: option.ranges.map((range) => range.max) } : { tier: null, rolls: [] };
  return { ...config, lines: activationMediumLineConfigs(name, { ...config, lines }, option ? index : null) };
}

/** A choice group (Cooldown Recovery Speed or Duration) moves its roll from line `from` to line `to`. */
export function amSwapChoice(name, config, from, to) {
  const lines = activationMediumLineConfigs(name, config);
  if (!lines || from === to) return config;
  lines[to] = { ...lines[from] };
  lines[from] = { tier: null, rolls: [] };
  return { ...config, lines: activationMediumLineConfigs(name, { ...config, lines }, to) };
}

/** One rolled value of an Activation Medium line, clamped to its tier's range (no tier change). */
export function amSetLineRoll(name, config, index, rollIndex, value) {
  const lines = activationMediumLineConfigs(name, config), option = activationMediumAffixLines(name)?.[index]?.options.find((item) => item.tier === lines?.[index]?.tier), range = option?.ranges[rollIndex];
  if (!range || !Number.isFinite(Number(value))) return config;
  lines[index] = { ...lines[index], rolls: Object.assign([...lines[index].rolls], { [rollIndex]: clamp(range, value) }) };
  return { ...config, lines };
}

/** A typed value of an Activation Medium line: the tier holding it (the current one first), else clamped into the current tier. */
export function amTypedRoll(name, config, index, rollIndex, value) {
  const line = activationMediumAffixLines(name)?.[index], lines = line && activationMediumLineConfigs(name, config);
  if (!lines) return config;
  const key = chooseTierForValue({ tiers: line.options.map((option) => ({ key: option.tier, ranges: option.ranges, eligible: true })), currentKey: lines[index]?.tier, value: Number(value), rangeIndex: rollIndex });
  if (key == null || key === lines[index]?.tier) return amSetLineRoll(name, config, index, rollIndex, value);
  const option = line.options.find((item) => item.tier === key), old = lines[index]?.rolls || [];
  lines[index] = { tier: key, rolls: option.ranges.map((range, k) => (k === rollIndex ? Number(value) : clampOr(range, old[k]))) };
  return { ...config, lines: activationMediumLineConfigs(name, { ...config, lines }, index) };
}

/** A progression support's tier (every line), at its maximum rolls; an Activation Medium's "Set all affixes". */
export function progressionSetTier(name, config, tier) {
  const tierData = progressionSupportTierData(name)?.find((entry) => entry.tier === Number(tier));
  if (!tierData) return config;
  const next = { ...(config || {}), tier: tierData.tier, rolls: tierData.ranges.map((range) => range.max) };
  const choice = (config?.lines || []).findIndex((line, index) => line?.tier != null && activationMediumAffixLines(name)?.[index]?.choiceGroup);
  delete next.lines;
  const lines = activationMediumLineConfigs(name, next, choice >= 0 ? choice : null);
  return lines ? { ...next, lines } : next;
}

/** One rolled value of a progression support (its index among the tier's ranges), clamped (no tier change). */
export function progressionSetRoll(name, config, index, value) {
  const tier = progressionSupportTierData(name)?.find((item) => item.tier === config?.tier), range = tier?.ranges[index];
  if (!range || !Number.isFinite(Number(value))) return config;
  const rolls = [...(config.rolls || tier.ranges.map((item) => item.max))];
  rolls[index] = clamp(range, value);
  return { ...config, rolls };
}

/** A typed value of a progression support: the tier holding it (the current one first), the other rolls clamped into it. */
export function progressionTypedRoll(name, config, rangeIndex, value) {
  const tiers = progressionSupportTierData(name);
  if (!tiers || !config) return config;
  const key = chooseTierForValue({ tiers: tiers.map((entry) => ({ key: entry.tier, ranges: entry.ranges, eligible: true })), currentKey: config.tier, value: Number(value), rangeIndex });
  if (key == null || key === config.tier) return progressionSetRoll(name, config, rangeIndex, value);
  const tier = tiers.find((entry) => entry.tier === key), old = config.rolls || [];
  const next = { ...config, tier: key, rolls: tier.ranges.map((range, index) => (index === rangeIndex ? Number(value) : clampOr(range, old[index]))) };
  const choice = (config.lines || []).findIndex((line, index) => line?.tier != null && activationMediumAffixLines(name)?.[index]?.choiceGroup);
  delete next.lines;
  const lines = activationMediumLineConfigs(name, next, choice >= 0 ? choice : null);
  return lines ? { ...next, lines } : next;
}

/** A Scorching Beam support's main affix tier, at its maximum roll. */
export function specialSetTier(name, config, tier) {
  const tierData = specialSupportTierData(name)?.find((entry) => entry.tier === Number(tier));
  return tierData ? { ...(config || {}), tier: tierData.tier, roll: tierData.max } : config;
}

/** The main affix roll, clamped to its tier (no tier change). */
export function specialSetRoll(name, config, value) {
  const tier = specialSupportTierData(name)?.find((item) => item.tier === config?.tier);
  if (!tier || !Number.isFinite(Number(value))) return config;
  return { ...config, roll: clamp(tier, value) };
}

/** A typed main affix roll: the tier holding it (the current one first), else clamped into the current tier. */
export function specialTypedRoll(name, config, value) {
  const tiers = specialSupportTierData(name);
  if (!tiers || !config) return config;
  const key = chooseTierForValue({ tiers: tiers.map((entry) => ({ key: entry.tier, ranges: [{ min: entry.min, max: entry.max }], eligible: true })), currentKey: config.tier, value: Number(value) });
  if (key == null || key === config.tier) return specialSetRoll(name, config, value);
  return { ...config, tier: key, roll: Number(value) };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The card's rows and the panel's options.

/** A range written for the panel: "12–19", or the number when the tier fixes it. */
export const rangeLabel = (range) => (range.min === range.max ? String(range.min) : `${range.min}–${range.max}`);

// The order the game shows an Activation Medium's lines in (user request 2026-12-04, display only): each line's affix slot in the game's
// config_modifier rows (771 MMM LL T: LL, src/data/skills/activation-medium-game-affixes-ss13.generated.js, matched to the line by
// activationMediumGameLine), lowest first; the trigger line is slot 0 ("Triggers the supported skill …" before its Cooldown Recovery
// Speed or Duration roll), as the reference pages show. A line with no game row keeps its place; ties keep the table order. The config's
// lines stay indexed as before (activationMediumAffixLines' order), so only the rows' order changes.
const lineOrderCache = new Map();
export function amLineOrder(name) {
  if (lineOrderCache.has(name)) return lineOrderCache.get(name);
  const lines = activationMediumAffixLines(name) || [], slots = lines.map(() => Infinity);
  for (const [id, row] of Object.entries(activationMediumGameAffixesSs13)) {
    if (row[2] !== name) continue;
    const match = activationMediumGameLine(name, row[0]), slot = Number(String(id).slice(6, 8));
    if (match && Number.isFinite(slot)) slots[match.index] = Math.min(slots[match.index], slot);
  }
  const key = (index) => (Number.isFinite(slots[index]) ? slots[index] : index);
  const order = lines.map((_, index) => index).sort((a, b) => key(a) - key(b) || a - b);
  lineOrderCache.set(name, order);
  return order;
}

// The members of an Activation Medium line's choice group (indexes), or null.
function choiceMembers(lines, index) {
  const group = lines[index]?.choiceGroup;
  return group ? lines.map((line, other) => (line.choiceGroup === group ? other : -1)).filter((other) => other >= 0) : null;
}

/**
 * The card rows of a tiered support: [{ key, label, tier, text, values, removable, lineIndex, options }].
 * - text: the line with its rolls filled in (a plain string; app.js decorates it), "" for an empty (Off) row.
 * - values: [{ value, min, max, step, rangeIndex }] one per rolled number (rangeIndex: the progression support's flat index, else the
 *   line's own).
 * - options: the panel's choices for the row, one per affix (user follow-up 2026-12-04, "combine like ones and just have the tier selector
 *   like we already have at the bottom"): [{ id, tier, text, search, checked, lineIndex }]. An affix is a line of the support's tier data
 *   (Activation Medium: activationMediumAffixLines' line, its tiers in `options`; a choice group offers each member line; progression: the
 *   line's place in the " | " split of every tier's text; special: the one main affix). text is the selected tier's wording, or the
 *   default tier's (the one a pick lands on) when the affix is not picked; search holds every tier's wording. The Selected slot's chips
 *   change the tier. The previous per-tier options (each tier its own row) were: Activation Medium: the line's
 *   tiers (a choice group: both lines' tiers); progression: every tier's line; special: every tier.
 * - removable: an optional Activation Medium line outside a choice group (the old controls' Off).
 */
export function supportCrafterRows(name, config) {
  const kind = supportCrafterKind(name);
  if (!kind || !config) return [];
  if (kind === "special") {
    const tiers = specialSupportTierData(name), tier = tiers.find((entry) => entry.tier === config.tier) || tiers[0];
    const roll = Number.isFinite(Number(config.roll)) ? Number(config.roll) : tier.max;
    return [{
      key: "main", label: "Main affix", tier: tier.tier, text: `${roll >= 0 ? "+" : ""}${roll}% ${tier.effect}`, removable: false, lineIndex: 0,
      values: [{ value: roll, min: tier.min, max: tier.max, step: tier.step, rangeIndex: 0 }],
      options: [{ id: "main", tier: tier.tier, text: `+${tier.min === tier.max ? tier.min : `(${tier.min}–${tier.max})`}% ${tier.effect}`, search: tiers.map((entry) => `${entry.min}–${entry.max} ${entry.effect}`).join(" "), checked: true, lineIndex: 0 }],
    }];
  }
  if (kind === "progression") {
    const tiers = progressionSupportTierData(name), tier = tiers.find((entry) => entry.tier === config.tier) || tiers[0];
    const filled = progressionSupportText(name, config).split(" | ");
    let offset = 0;
    return tier.text.split(" | ").map((line, index) => {
      const count = [...line.matchAll(RANGE_PATTERN)].length, start = offset;
      offset += count;
      const values = Array.from({ length: count }, (_, k) => { const range = tier.ranges[start + k]; return { value: clampOr(range, config.rolls?.[start + k]), min: range.min, max: range.max, step: range.step, rangeIndex: start + k }; });
      return {
        key: `line-${index}`, label: `Affix ${index + 1}`, tier: tier.tier, text: tidy(filled[index] ?? line), values, removable: false, lineIndex: index,
        options: [{ id: `line:${index}`, tier: tier.tier, text: tidy(line), search: tiers.map((entry) => tidy(entry.text.split(" | ")[index] ?? entry.text)).join(" "), checked: true, lineIndex: index }],
      };
    });
  }
  const lines = activationMediumAffixLines(name), configs = activationMediumLineConfigs(name, config);
  const selected = new Map((activationMediumSelectedLines(name, config) || []).map((line) => [line.index, line.text]));
  const rows = [];
  amLineOrder(name).forEach((index) => {
    const line = lines[index], members = choiceMembers(lines, index);
    if (members && index !== members[0]) return;
    const active = members ? (members.find((member) => configs[member].tier != null) ?? members[0]) : index;
    const chosen = configs[active], option = lines[active].options.find((item) => item.tier === chosen.tier);
    rows.push({
      key: `am-${index}`, label: `Affix ${rows.length + 1}`, tier: option ? option.tier : null, text: option ? selected.get(active) || "" : "", removable: Boolean(line.optional && !members), lineIndex: active, members,
      emptyText: tidy(lines[active].options.find((item) => item.tier === 1)?.text || lines[active].options.at(-1)?.text || ""),
      values: option ? option.ranges.map((range, k) => ({ value: clampOr(range, chosen.rolls[k]), min: range.min, max: range.max, step: range.step, rangeIndex: k })) : [],
      options: (members || [index]).map((member) => { const own = member === active && option, shown = own || defaultLineOption(lines[member], config); return { id: String(member), tier: shown.tier, text: tidy(shown.text), search: lines[member].options.map((item) => tidy(item.text)).join(" "), checked: Boolean(own), lineIndex: member }; }),
    });
  });
  return rows;
}

// The tier a pick of an unrolled Activation Medium line lands on: the "Set all affixes" tier when the line has it, else T1, else its last.
function defaultLineOption(line, config) {
  return line.options.find((item) => item.tier === config?.tier) || line.options.find((item) => item.tier === 1) || line.options.at(-1);
}

/**
 * The config after picking a panel option of a row (ids from supportCrafterRows): the affix at its default tier. Activation Medium: a
 * choice group's other line takes the roll as the old stat select did (amSwapChoice: same tier and rolls); an unrolled line takes the
 * default tier at its maximum rolls (the old tier button); the picked line again changes nothing. Progression and special: one affix,
 * already picked (the Selected slot's chips change its tier).
 */
export function applySupportOption(name, config, row, id) {
  if (supportCrafterKind(name) !== "am") return config;
  const lineIndex = Number(id), lines = activationMediumAffixLines(name);
  if (!lines?.[lineIndex]) return config;
  if (row?.members && lineIndex !== row.lineIndex) {
    const current = activationMediumLineConfigs(name, config)?.[row.lineIndex];
    if (current?.tier != null) return amSwapChoice(name, config, row.lineIndex, lineIndex);
  }
  const current = activationMediumLineConfigs(name, config)?.[lineIndex];
  return current?.tier != null ? config : amSetLineTier(name, config, lineIndex, defaultLineOption(lines[lineIndex], config).tier);
}

/** The config after a typed card value (row from supportCrafterRows, value index among its values). */
export function applySupportTypedValue(name, config, row, valueIndex, value) {
  const kind = supportCrafterKind(name), spec = row?.values?.[valueIndex];
  if (!spec || !Number.isFinite(Number(value))) return config;
  if (kind === "special") return specialTypedRoll(name, config, value);
  if (kind === "progression") return progressionTypedRoll(name, config, spec.rangeIndex, value);
  return amTypedRoll(name, config, row.lineIndex, spec.rangeIndex, value);
}

/** The row kept selected: the given key when it is still a row, else the first row (null without rows). */
export function keptSupportRow(rows, key) {
  return rows.some((row) => row.key === key) ? key : rows[0]?.key ?? null;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Tier chips in the support line lists (tooltip, the selector's preview card, the inspector's support cards): the display lines keep
// their "T1 · " / "Main affix · T0 · " prefix (the coverage badges match lines by it), and the renderers draw a tier chip for it.

/** A display line's tier prefix: { tier, text } for "T1 · …", "Main affix · T1 · …", "Activation affix · T1 · …"; null otherwise. */
export function supportTierLineParts(line) {
  const match = /^(?:(?:Main|Activation) affix · )?T(\d+) · ([\s\S]*)$/.exec(String(line ?? ""));
  return match ? { tier: Number(match[1]), text: match[2] } : null;
}

/**
 * The tier display lines of a configured support, every affix line prefixed "T<n> · " (Activation Medium: each rolled line at its own
 * tier; progression: each line of the tier; special: the main affix), then the star line; null for a support without tiers.
 */
export function supportTierDisplayLines(name, config, { starLine = null } = {}) {
  const kind = supportCrafterKind(name);
  if (!kind || !config) return null;
  const rows = supportCrafterRows(name, config).filter((row) => row.tier != null && row.text);
  return [...rows.map((row) => `T${row.tier} · ${row.text}`), ...(starLine ? [starLine] : [])];
}

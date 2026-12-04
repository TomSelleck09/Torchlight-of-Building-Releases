// The Rare crafter's affix side panel (orchestrator design 2026-12-03, from the game's craft screen): a Prefix or Suffix row selected on
// the item card opens a panel beside it with the side's affix pool by library (Basic / Advanced / Ultimate tabs), one row per affix
// family (the craftable range at the item level, its highest craftable tier, a check toggle), and clicking a family fills the slots in
// a row. The panel only drives the card's own per-slot selects (app.js), so the item built is the one the selects build.
//
// Pure rules here (slot entries in, decisions out; tests: tests/craft-affix-panel.test.js):
// - Slots: six entries, 0-2 prefixes and 3-5 suffixes, each null (empty) or { familyId, library, typeKey } (affixSlotEntry).
// - Fill target: the selected slot when it is empty, else the side's first empty slot, else the selected slot (the game's "Replace
//   the affix at this location"). After an add the selection moves to the side's first empty slot (stays put when none).
// - Caps (src/data/gear/crafting-ss14.js LIMITS.perLibrary, user-confirmed 2026-12-03): at most 2 Advanced and 2 Ultimate affixes on
//   the item, prefixes and suffixes together; the target slot's own affix does not count (replacing an Advanced with an Advanced at
//   the cap is allowed).
// - "(The same type of affix already exists)" (LIMITS.familyOnceOnItem): a family on the item is that family's own checked row; the
//   catalog also lists one game family as two entries in a few places (reference data split a T0+ row off, e.g. Ultimate "+#% chance to avoid
//   Elemental Ailments" 1406014 / 1406114, Basic "+#% Life Regain and Energy Shield Regain" 1409036 / 1409039), so the type is the
//   line without its library tag: an entry whose type is on the item in another slot is greyed.
// - The row's tier chip and range: the tiers craftable at the item level (eligible by src/affix-tier-eligibility.js, T1 and below, with
//   a craft weight; T0+ / T0 come from Affix Upgrade), the range from the lowest such tier's minimum to the highest's maximum, as
//   the game's list shows "+(37-180) Max Mana" on an item level 86-99 Scepter (T6 37-47 … T1 127-180). A family with only weight-0
//   tiers eligible shows those.

import { craftTierChoices, craftTierRequiredLevel, editorItemLevel, MAX_ITEM_LEVEL, VORAX_ITEM_LEVEL_BANDS, VORAX_ULTIMATE_MIN_LEVEL } from "./affix-tier-eligibility.js";
import { templateSlots } from "./craft-item-card.js";

export const AFFIX_LIBRARIES = Object.freeze(["Basic Affix", "Advanced Affix", "Ultimate Affix"]);
export const AFFIX_LIBRARY_CAPS = Object.freeze({ "Advanced Affix": 2, "Ultimate Affix": 2 });
export const SIDE_SLOTS = Object.freeze({ prefix: Object.freeze([0, 1, 2]), suffix: Object.freeze([3, 4, 5]) });

/** The side of a slot index (0-2 prefix, 3-5 suffix). */
export const slotSide = (index) => (Number(index) < 3 ? "prefix" : "suffix");

/** A family's affix type: its line without the "[Basic Affix]" tag, spacing normalised; a family's own `typeKey` wins (a Vorax Legendary graft line is its own type). */
export function familyTypeKey(family) {
  if (family?.typeKey) return String(family.typeKey);
  return String(family?.label ?? "").replace(/^\[[^\]]*\]\s*/, "").replace(/\s+/g, " ").trim().toLowerCase();
}

/** A slot entry for a family on the item, null for none. */
export function affixSlotEntry(family) {
  return family ? { familyId: family.id, library: family.library || "", typeKey: familyTypeKey(family) } : null;
}

/**
 * The library tabs at an item level: Ultimate only on a Priceless (item level 100) Rare item, and on a Vorax item of item level 89 or
 * more (`mode` "vorax": Special Organs graft Ultimate affixes only to Lv. 89+ Vorax gear, src/affix-tier-eligibility.js).
 */
export function panelLibraries(itemLevel, { mode = "rare" } = {}) {
  const ultimateLevel = mode === "vorax" ? VORAX_ULTIMATE_MIN_LEVEL : MAX_ITEM_LEVEL;
  return editorItemLevel(itemLevel) >= ultimateLevel ? [...AFFIX_LIBRARIES] : AFFIX_LIBRARIES.slice(0, 2);
}

/** The tab a newly selected slot opens on: its affix's library when that tab shows, else Basic. */
export function defaultPanelLibrary(slots, selectedSlot, libraries = AFFIX_LIBRARIES) {
  const library = slots?.[selectedSlot]?.library;
  return library && libraries.includes(library) ? library : AFFIX_LIBRARIES[0];
}

/** Where an added affix goes: the selected slot if empty, else the side's first empty slot, else the selected slot (replace). */
export function affixFillTarget(slots, selectedSlot) {
  const index = Number(selectedSlot);
  if (!slots?.[index]) return index;
  const empty = SIDE_SLOTS[slotSide(index)].find((slot) => !slots[slot]);
  return empty ?? index;
}

/**
 * The slot selected after an add: the side's first empty slot, else the other side's first empty slot (a tick that fills the last empty
 * prefix moves on to the suffixes and back; user request 2026-12-03), else `current` (the slot that was selected: it stays put).
 */
export function nextAffixSlot(slots, current) {
  const side = slotSide(current), other = side === "prefix" ? "suffix" : "prefix";
  const empty = SIDE_SLOTS[side].find((slot) => !slots?.[slot]) ?? SIDE_SLOTS[other].find((slot) => !slots?.[slot]);
  return empty ?? Number(current);
}

/**
 * The library tab when the selection moves (user request 2026-12-03): the tab stays as it was; it changes only when it does not exist
 * for the slot (`libraries`: Ultimate below its item level) or when the user selects a filled slot whose affix is in another library
 * (that affix's tab, since the slot is being edited; `filledSelection` true only for a user's click).
 */
export function keptPanelLibrary(current, slots = [], index = 0, libraries = AFFIX_LIBRARIES, { filledSelection = false } = {}) {
  const own = slots?.[index]?.library;
  if (filledSelection && own && libraries.includes(own)) return own;
  return libraries.includes(current) ? current : libraries[0];
}

/**
 * Why `family` cannot go into slot `target`: null when it can; { reason: "type" } when an affix of its type sits in another slot;
 * { reason: "cap", library, cap } when its library is at the cap in the other slots.
 */
export function familyAddBlock(family, slots, target) {
  const key = familyTypeKey(family), others = (slots || []).filter((entry, index) => entry && index !== Number(target));
  if (others.some((entry) => entry.familyId === family?.id || entry.typeKey === key)) return { reason: "type" };
  const cap = AFFIX_LIBRARY_CAPS[family?.library];
  if (cap != null && others.filter((entry) => entry.library === family.library).length >= cap) return { reason: "cap", library: family.library, cap };
  return null;
}

// A tier id's rank: "0+" best, then 0, 1, … 7.
const tierRank = (tier) => (String(tier) === "0+" ? -0.5 : Number(tier));
const formatNumber = (value) => String(Number(value));
const NUMBER_PATTERN = /\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)|-?\d+(?:\.\d+)?/g;

/**
 * The range a family's tiers span, written in the best tier's template: each number of the line from the lowest minimum to the
 * highest maximum across the tiers ("+(37–180) Max Mana"); a number every tier fixes stays as it is. Templates that do not write the
 * same count of numbers give the best tier's template unchanged.
 */
export function familyRangeText(templates = []) {
  const list = templates.filter((text) => text != null && text !== "");
  if (!list.length) return "";
  const slots = list.map(templateSlots), count = slots[0].length;
  if (slots.some((entry) => entry.length !== count)) return list[0];
  let position = 0;
  return list[0].replace(NUMBER_PATTERN, () => {
    const index = position++, low = Math.min(...slots.map((entry) => Math.min(entry[index].min, entry[index].max))), high = Math.max(...slots.map((entry) => Math.max(entry[index].min, entry[index].max)));
    return low === high ? formatNumber(low) : `(${formatNumber(low)}–${formatNumber(high)})`;
  });
}

/**
 * A family's row facts at an item level: { tier, rangeText, requiredLevel }. tier is the highest craftable tier id (null when the
 * item level allows none: requiredLevel then names the lowest level that does).
 */
export function familyPanelSummary(family, itemLevel, { mode = "rare" } = {}) {
  const allowed = craftTierChoices(family, itemLevel, { mode }).filter((choice) => choice.allowed);
  if (!allowed.length) {
    const levels = (family?.tiers || []).map((tier) => craftTierRequiredLevel(family, tier, { mode })).filter((level) => level != null);
    return { tier: null, rangeText: familyRangeText((family?.tiers || []).map((tier) => tier.template)), requiredLevel: levels.length ? Math.min(...levels) : null, familyId: family?.tiers?.[0]?.familyId ?? family?.id };
  }
  // Crafting tops out at T1 (T0 / T0+ come from Affix Upgrade; user request 2026-12-03, "make the default tier T1"): the craftable tiers
  // are T1 and below with a craft weight, else T1 and below, else any weighted tier, else any allowed one.
  const belowT0 = allowed.filter((choice) => tierRank(choice.tier.tier) >= 1), weighted = (list) => list.filter((choice) => Number(choice.tier.weight) > 0);
  // A Vorax Ultimate affix at 89 grafts at every tier (user-stated rule 2026-12-04): T1 when it has one, else its best tier, T0+ included.
  const everyTier = mode === "vorax" && family?.library === "Ultimate Affix" && !allowed.some((choice) => String(choice.tier.tier) === "1");
  const pool = everyTier ? allowed : [weighted(belowT0), belowT0, weighted(allowed), allowed].find((list) => list.length);
  const craftable = [...pool].sort((a, b) => tierRank(a.tier.tier) - tierRank(b.tier.tier));
  // A merged group (groupPanelFamilies): the row shows the summary tier's own catalog entry, its text and range, not the other entries'.
  const familyId = craftable[0].tier.familyId ?? family.id, own = craftable.filter((choice) => (choice.tier.familyId ?? family.id) === familyId);
  return { tier: String(craftable[0].tier.tier), rangeText: familyRangeText(own.map((choice) => choice.tier.template)), requiredLevel: null, familyId };
}

/**
 * The panel's family groups (user request 2026-12-03, "one affix class appears as three separate rows … do that for others that are like
 * that too"): catalog entries that are tiers of one game affix family (config_modifier byte 4; groupOf: catalog id → game group, from
 * src/data/gear/panel-family-groups-ss14.generated.js) become one row family { id: "group:<g>", typeKey: "group:<g>", members, tiers },
 * its tiers every member's, each tagged with its member's `familyId`, best first. It stands at its first member's place; a family in no
 * group (or alone in its group) stays as it is. The item still holds a member: the panel maps it to its group (panelGroupFamily).
 */
export function groupPanelFamilies(families = [], groupOf = null) {
  if (!groupOf) return families.slice();
  const groups = new Map(), out = [];
  for (const family of families) {
    const group = family && groupOf[family.id];
    if (!group) { out.push(family); continue; }
    let entry = groups.get(group);
    if (!entry) { entry = { group, members: [] }; groups.set(group, entry); out.push(entry); }
    entry.members.push(family);
  }
  return out.map((entry) => (entry?.members ? (entry.members.length > 1 ? mergedGroupFamily(entry.group, entry.members) : entry.members[0]) : entry));
}
function mergedGroupFamily(group, members) {
  const tiers = members.flatMap((member) => (member.tiers || []).map((tier) => ({ ...tier, familyId: member.id }))).sort((a, b) => tierRank(a.tier) - tierRank(b.tier));
  const searchText = members.map((member) => [member.label, ...(member.tiers || []).map((tier) => tier.template)].join(" ")).join(" ");
  return { ...members[0], id: `group:${group}`, group: String(group), typeKey: `group:${group}`, members: members.map((member) => member.id), tiers, searchText };
}

/** The row family a catalog family belongs to in a grouped list (its merged group when it has one, else itself). */
export function panelGroupFamily(family, groupedFamilies = []) {
  if (!family) return family;
  return groupedFamilies.find((entry) => entry?.members?.includes(family.id)) || family;
}

/**
 * The panel's rows for one library of one side (library null: every family, e.g. a Vorax slot's Legendary graft pool): [{ id, family, tier, rangeText, checked, slot, disabled, reason, requiredLevel }].
 * reason: "type" (the same type of affix already exists), "cap" (with `library`), "level" (no tier at the item level); null when the
 * row can be clicked. A family on the item is checked and always clickable (a click removes it).
 */
export function affixPanelRows({ families = [], slots = [], selectedSlot = 0, library = AFFIX_LIBRARIES[0], itemLevel = MAX_ITEM_LEVEL, mode = "rare", fillSelected = false } = {}) {
  const target = fillSelected ? Number(selectedSlot) : affixFillTarget(slots, selectedSlot);
  return families.filter((family) => library == null || (family.library || AFFIX_LIBRARIES[0]) === library).map((family) => {
    const summary = familyPanelSummary(family, itemLevel, { mode }), slot = slots.findIndex((entry) => entry?.familyId === family.id);
    if (slot >= 0) return { id: family.id, family, ...summary, checked: true, slot, disabled: false, reason: null };
    const block = summary.tier == null ? { reason: "level" } : familyAddBlock(family, slots, target);
    return { id: family.id, family, ...summary, checked: false, slot: null, disabled: Boolean(block), reason: block?.reason || null, library: block?.library };
  });
}

/**
 * A Vorax Legendary graft line's affix type: its donor and the donor line it rolls from (the graft data's slotIndex,
 * src/vorax-legendary-pool.js), so the rolls of one rolled slot or placeholder are one type (user rule 2026-12-04: two rolls of one
 * donor line cannot both be on an item).
 */
export const graftLineTypeKey = (family) => `graft:${family?.donor}:${family?.slotIndex ?? family?.id}`;

/**
 * One graft legendary per Vorax item (user rule 2026-12-04): the donors whose lines the graft list shows. donors: the six slots' graft
 * donors (null for a slot without a graft line); fillTarget: the slot a tick fills, the selected graft slot (its own graft is being
 * replaced, so it does not count). [] (every donor) when no other slot holds a graft; a saved item with grafts from two donors gives both.
 */
export function graftListDonors(donors = [], fillTarget = null) {
  return [...new Set(donors.filter((donor, index) => donor && index !== Number(fillTarget)))];
}

/**
 * What a click on a family's row does: { action: "remove", slot, nextSelected } for a family on the item (the slot it leaves becomes
 * the selected one); { action: "add", slot, nextSelected } into the fill target; { action: "blocked", reason, library } when it cannot.
 */
export function affixPanelToggle({ slots = [], selectedSlot = 0, family, fillSelected = false } = {}) {
  const slot = slots.findIndex((entry) => entry?.familyId === family?.id);
  if (slot >= 0) return { action: "remove", slot, nextSelected: slot };
  const target = fillSelected ? Number(selectedSlot) : affixFillTarget(slots, selectedSlot), block = familyAddBlock(family, slots, target);
  if (block) return { action: "blocked", ...block };
  const after = slots.map((entry, index) => (index === target ? affixSlotEntry(family) : entry));
  // A replace (no empty slot on the side) keeps the selection; a tick into an empty slot moves on.
  return { action: "add", slot: target, nextSelected: slots[target] ? Number(selectedSlot) : nextAffixSlot(after, selectedSlot) };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The same panel for the Rare card's option rows (user request 2026-12-03, "Can you make base affixes do the same thing?"): the two
// Base Affix slots offer one select's options each, with no library and no exclusion (the base-affix select applies none, so the
// same option is the only clash, and it shows as that option's checked row). values: the slots' current option values ("" empty).

/** Where a ticked option goes: the selected slot if empty, else the group's first empty slot, else the selected slot (replace). */
export function optionFillTarget(values = [], selected = 0) {
  if (!values[selected]) return Number(selected);
  const empty = values.findIndex((value) => !value);
  return empty >= 0 ? empty : Number(selected);
}

/** The slot selected after a tick: the group's first empty slot, else the one that was selected. */
export function nextOptionSlot(values = [], selected = 0) {
  const empty = values.findIndex((value) => !value);
  return empty >= 0 ? empty : Number(selected);
}

/**
 * A click on an option's row: { action: "remove", slot, nextSelected } when the option is in a slot (the first one holding it),
 * else { action: "add", slot, nextSelected } into the fill target.
 */
export function optionPanelToggle({ values = [], selected = 0, value } = {}) {
  const slot = values.findIndex((entry) => entry && entry === value);
  if (slot >= 0) return { action: "remove", slot, nextSelected: slot };
  const target = optionFillTarget(values, selected), after = values.map((entry, index) => (index === target ? value : entry));
  return { action: "add", slot: target, nextSelected: nextOptionSlot(after, selected) };
}

/** The rows: [{ value, text, note, tier, checked, slot }] (tier null for an option without one). */
export function optionPanelRows({ options = [], values = [] } = {}) {
  return options.map((option) => { const slot = values.findIndex((entry) => entry && entry === option.value); return { value: option.value, text: option.text ?? option.value, note: option.note || "", tier: option.tier ? String(option.tier) : null, checked: slot >= 0, slot: slot >= 0 ? slot : null }; });
}

/**
 * The slot the always-shown panel selects when nothing is selected (user request 2026-12-03, "make it so the affix selector side always
 * shows"): the first empty prefix, else the first empty suffix, else Prefix 1.
 */
export function defaultPanelSlot(slots = []) {
  const empty = [...SIDE_SLOTS.prefix, ...SIDE_SLOTS.suffix].find((slot) => !slots[slot]);
  return empty ?? 0;
}

/**
 * The Rare crafter's Item level choices (user request 2026-12-03, "Make it so item level is a drop down. 82 (T2), 86-99 (T1), 100
 * (Priceless)"): [{ value, label, selected }]. A level of 86-99 is the T1 choice and keeps its own number as the value (a saved level 90
 * stays 90); any other level but 82 and 100 (a saved 83-85 or below 82) is an extra first choice "Lv N (saved)", kept. `savedLabel`
 * writes that label (app.js translates it).
 */
export function itemLevelOptions(level = 100, savedLabel = (value) => `Lv ${value} (saved)`) {
  const number = Math.round(Number(level));
  const current = Number.isFinite(number) && number > 0 ? number : 100;
  const t1 = current >= 86 && current <= 99;
  const options = [
    { value: 82, label: "82 (T2)", selected: current === 82 },
    { value: t1 ? current : 86, label: "86–99 (T1)", selected: t1 },
    { value: 100, label: "100 (Priceless)", selected: current === 100 },
  ];
  return options.some((option) => option.selected) ? options : [{ value: current, label: savedLabel(current), selected: true }, ...options];
}

/**
 * The Vorax crafter's item level dropdown (user-stated rule 2026-12-04, src/affix-tier-eligibility.js VORAX_ITEM_LEVEL_BANDS): 85 (T5–T3),
 * 86 (T2), 89 (T2–T0 · Ultimate). A saved 90–100 is the 89 option and 87–88 the 86 option, each with its stored value; any other saved
 * level (below 85) is an extra "Lv N (saved)" option kept as stored. Empty or not a number: 89.
 */
export function voraxItemLevelOptions(level = 89, savedLabel = (value) => `Lv ${value} (saved)`) {
  const number = Math.round(Number(level));
  const current = Number.isFinite(number) && number > 0 ? number : 89;
  const ranges = { 85: [85, 85], 86: [86, 88], 89: [89, MAX_ITEM_LEVEL] };
  const options = VORAX_ITEM_LEVEL_BANDS.map((band) => { const [low, high] = ranges[band.level], inBand = current >= low && current <= high; return { value: inBand ? current : band.level, label: band.label, selected: inBand }; });
  return options.some((option) => option.selected) ? options : [{ value: current, label: savedLabel(current), selected: true }, ...options];
}

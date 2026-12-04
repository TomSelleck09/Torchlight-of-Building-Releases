// The item card of the Craft gear dialogs (Craft Rare Item, Craft Legendary's configure step, Craft Vorax Item; orchestrator design,
// user-approved first mockup 2026-12-03): the card is the editor, like the game's craft screen. One item card in the game tooltip's
// section order (Implicit, Base Affix, Belt Blend, TOWER Sequence, Prefix, Suffix, Legendary Mod), each editable line a row button
// that opens an inline picker under it (one at a time, Esc closes). The pickers hold the dialog's own form controls (the data-craft-* /
// data-legendary-* selects, inputs and roll sliders), so the item app.js builds from them on Add to Inventory is the one it built
// before the redesign: this module only lays the controls out and draws the rows' summaries.
//
// Pure markup helpers (strings in, strings out; the game-text and control markup come from app.js) and two small DOM helpers that
// take the root element (the open picker, the tier chips), so tests can drive them with a stand-in DOM.

import { escapeHtml } from "./html.js";

// A row key as an id fragment ("affix-0", "corrosion").
const domId = (key) => `craft-card-${String(key).replace(/[^\w-]/g, "-")}`;

/**
 * A card section: the heading (label, count on the right) and its rows. `attributes` is raw attribute text for the section element
 * (the handlers' visibility wrappers, data-belt-blend-field / data-tower-sequence-field, sit there). `headingExtra` is raw HTML right after
 * the heading's text (the memory card's Wax and Wane / Rising Moon chips).
 */
export function cardSectionMarkup({ key, label, count = "", rows = "", attributes = "", note = "", hidden = false, className = "", headingExtra = "" }) {
  return `<section class="item-mod-section craft-card-section${className ? ` ${className}` : ""}" data-card-section="${escapeHtml(key)}"${attributes ? ` ${attributes}` : ""}${hidden ? " hidden" : ""}>`
    + `<h4><span>${escapeHtml(label)}</span>${headingExtra}<small data-card-count="${escapeHtml(key)}">${escapeHtml(count)}</small></h4>`
    + `<p class="craft-card-note" data-card-note="${escapeHtml(key)}"${note ? "" : " hidden"}>${escapeHtml(note)}</p>`
    + `<div class="craft-card-rows">${rows}</div></section>`;
}

/**
 * An editable row: a button showing the line's summary (filled in by the refresh), the row's typed values beside it (round 3, user
 * request 2026-12-03: inline number inputs, filled in by the refresh; never inside the button) and, under them, the picker holding the
 * real controls. The picker's Remove button sits beside the controls (never inside the row button).
 */
export function cardRowMarkup({ key, controls = "", clearLabel = "", className = "" }) {
  const id = domId(key);
  return `<div class="craft-card-row${className ? ` ${className}` : ""}" data-card-row="${escapeHtml(key)}">`
    + `<div class="craft-card-row-head"><button type="button" class="craft-card-row-button" id="${id}-row" data-card-row-toggle="${escapeHtml(key)}" aria-expanded="false" aria-controls="${id}-picker"><span class="craft-card-row-summary" data-card-summary="${escapeHtml(key)}"></span></button>`
    + `<span class="craft-card-values" data-card-values="${escapeHtml(key)}"></span></div>`
    + `<div class="craft-card-picker" id="${id}-picker" data-card-picker="${escapeHtml(key)}" role="group" aria-labelledby="${id}-row" hidden>${controls}`
    + `${clearLabel ? `<div class="craft-card-picker-actions"><button type="button" class="craft-card-clear" data-card-clear="${escapeHtml(key)}">${escapeHtml(clearLabel)}</button></div>` : ""}</div></div>`;
}

/** A fixed (not editable) line: chip, text (HTML), muted. */
export function cardFixedLineMarkup(textHtml, { chip = "", className = "" } = {}) {
  return `<div class="craft-card-fixed${className ? ` ${className}` : ""}">${chip}<span class="craft-card-text">${textHtml}</span></div>`;
}

/** Rolled values as shown on the right of a row: "12", "10 / 20"; empty for none. */
export function rolledValuesText(values = []) {
  return values.filter((value) => value !== "" && value != null && Number.isFinite(Number(value))).map((value) => String(Number(value))).join(" / ");
}

/**
 * A row summary's inner markup. Filled: the tier chip (HTML) and the line (HTML); a warning (text) under the line. Empty: the muted
 * "+ Add …" text. The rolled values are the row's value inputs beside the button (cardValueInputsMarkup).
 */
export function cardSummaryMarkup({ empty = "", chip = "", text = "", warning = "" } = {}) {
  if (empty) return `<span class="craft-card-empty">${escapeHtml(empty)}</span>`;
  return `${chip || `<i class="craft-card-chip-space" aria-hidden="true"></i>`}<span class="craft-card-text">${text}${warning ? `<small class="craft-card-warning">${escapeHtml(warning)}</small>` : ""}</span>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Typed values (round 3, user request 2026-12-03): each rolled number of a filled row is an inline number input beside the row button,
// green text at rest. Tab / Shift+Tab move through them in card order; Enter, Tab or leaving the field commits (app.js hands the value to
// the picker's own number input, whose tier logic picks the tier; chooseTierAndValue); Esc puts back the last committed value.

/**
 * Order of the typed values in the card: base affixes, prefixes, suffixes, the corrosion implicit, then the inline rows (DOM order).
 * `line` (a Legendary Mod line's values on its summary row while its own row is docked in the side panel) sorts with the inline rows.
 */
export const CARD_VALUE_RANKS = Object.freeze({ base: 1, prefix: 2, suffix: 3, corrosion: 4, line: 10 });

/**
 * The value inputs of one row. specs: [{ value, min, max, step }] (one per rolled number). `label` names the line for assistive tech.
 * Inputs carry data-card-value (the row key), data-card-value-index (which rolled number), data-card-value-slot (its place among the
 * line's numbers, fixed ones counted: templateSlots; Tab and the focus after a redraw go by it) and data-card-tab (the rank above). The
 * range is
 * data-min / data-max, not min / max: a typed value outside the current tier is legal (it moves the tier), so the page's validity
 * check (a reportValidity bubble on change) must not see it.
 */
export function cardValueInputsMarkup(key, specs = [], { rank = 9, label = "" } = {}) {
  return specs.map((spec, index) => `${index ? `<span class="craft-card-value-separator" aria-hidden="true">/</span>` : ""}<input type="number" class="craft-card-value-input" inputmode="decimal" data-card-value="${escapeHtml(key)}" data-card-value-index="${index}" data-card-value-slot="${escapeHtml(spec.slot ?? index)}" data-card-tab="${rank}" value="${escapeHtml(spec.value)}" step="any" data-min="${escapeHtml(spec.min)}" data-max="${escapeHtml(spec.max)}" data-committed="${escapeHtml(spec.value)}" aria-label="${escapeHtml(specs.length > 1 ? `${label} (${index + 1})` : label)}">`).join("");
}

/**
 * Brings a row's value inputs to `specs` in place: the same number of inputs keeps the elements (a focused one keeps what is typed in
 * it, so a refresh never takes the caret away); another count draws them again.
 */
export function syncCardValueInputs(container, key, specs = [], options = {}, activeElement = null) {
  if (!container) return;
  const inputs = [...(container.querySelectorAll?.("[data-card-value]") || [])];
  if (inputs.length !== specs.length) { container.innerHTML = cardValueInputsMarkup(key, specs, options); return; }
  inputs.forEach((input, index) => {
    const spec = specs[index];
    input.dataset.min = String(spec.min);
    input.dataset.max = String(spec.max);
    input.dataset.cardValueSlot = String(spec.slot ?? index);
    if (input === activeElement) return;
    input.value = String(spec.value);
    input.dataset.committed = String(spec.value);
  });
}

const tierRank = (key, index) => { const text = String(key ?? ""); if (/^0\+$/.test(text)) return -0.5; const number = Number(text); return Number.isFinite(number) && text !== "" ? number : 1000 + index; };
const inRange = (range, value) => { if (!range || !Number.isFinite(value)) return false; const low = Math.min(Number(range.min), Number(range.max)), high = Math.max(Number(range.min), Number(range.max)); return value >= low && value <= high; };
const clampTo = (range, value) => { const low = Math.min(Number(range.min), Number(range.max)), high = Math.max(Number(range.min), Number(range.max)); return Math.min(high, Math.max(low, value)); };

/**
 * The tier and value a typed roll lands on. tiers: [{ key, ranges: [{min,max}], eligible, rank? }] (rank defaults to the key's tier
 * number, "0+" best); values: the line's current rolls (the typed one replaces values[rangeIndex]). The current tier when it holds the
 * typed value; else the tiers holding every value, then those holding the typed one: an eligible tier first, then the lowest-numbered
 * (the best). None: the value clamps to the nearest tier boundary (eligible tiers first; on a tie the best tier) and takes that tier.
 * Returns { key, value } or null without tiers or a number.
 */
export function chooseTierAndValue({ tiers = [], currentKey = null, value, rangeIndex = 0, values = [] } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || !tiers.length) return null;
  const rows = tiers.map((tier, index) => ({ tier, rank: Number.isFinite(tier.rank) ? tier.rank : tierRank(tier.key, index), eligible: tier.eligible !== false }));
  const all = values.map((entry, index) => (index === rangeIndex ? number : Number(entry)));
  if (all.length <= rangeIndex) all[rangeIndex] = number;
  const holdsTyped = (row) => inRange(row.tier.ranges?.[rangeIndex], number);
  const holdsAll = (row) => holdsTyped(row) && all.every((entry, index) => index === rangeIndex || !row.tier.ranges?.[index] || !Number.isFinite(entry) || inRange(row.tier.ranges[index], entry));
  const current = rows.find((row) => String(row.tier.key) === String(currentKey));
  if (current && holdsTyped(current)) return { key: current.tier.key, value: number };
  const best = (list) => [...list].sort((a, b) => (b.eligible - a.eligible) || (a.rank - b.rank))[0];
  const holding = rows.filter(holdsAll);
  const pick = best(holding.length ? holding : rows.filter(holdsTyped));
  if (pick) return { key: pick.tier.key, value: number };
  const withRange = rows.filter((row) => row.tier.ranges?.[rangeIndex]);
  if (!withRange.length) return null;
  const pool = withRange.some((row) => row.eligible) ? withRange.filter((row) => row.eligible) : withRange;
  const distance = (row) => Math.abs(clampTo(row.tier.ranges[rangeIndex], number) - number);
  const nearest = [...pool].sort((a, b) => (distance(a) - distance(b)) || (a.rank - b.rank))[0];
  return { key: nearest.tier.key, value: clampTo(nearest.tier.ranges[rangeIndex], number) };
}

// A line's numbers in order: a rolled range "(a–b)" or a fixed number. The tiers of one affix write the same line, so a number keeps its
// place across them even where a tier fixes it ("Adds (36–38) - (44–46)" at T1, "Adds 3 - (3–4)" at T7: the second number is the
// maximum damage in both).
const SLOT_PATTERN = /\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)|-?\d+(?:\.\d+)?/g;
export function templateSlots(text) {
  return [...String(text ?? "").matchAll(SLOT_PATTERN)].map((match) => (match[1] != null
    ? { min: Number(match[1]), max: Number(match[2]), fixed: false }
    : { min: Number(match[0]), max: Number(match[0]), fixed: true }));
}
/** The slot of each rolled range of a line (range index → slot index). */
export function rangeSlotIndexes(text) {
  return templateSlots(text).flatMap((slot, index) => (slot.fixed ? [] : [index]));
}

/**
 * chooseTierAndValue with the tiers' numbers lined up by their place in the line (tiers: [{ key, rank?, eligible, template }]): a tier
 * that fixes the typed number holds it when it equals it, and the line's other numbers keep their places. Returns { key, value,
 * rangeIndex, rangeValues }: rangeIndex is the typed number's range in the picked tier (null when that tier fixes it), rangeValues the
 * picked tier's rolls (the typed one in place, the others clamped into their new ranges). Tiers that do not all write the same count of
 * numbers fall back to the range order (rangeValues null).
 */
export function chooseSlottedTier({ tiers = [], currentKey = null, value, rangeIndex = 0, values = [] } = {}) {
  const lined = tiers.map((tier) => ({ ...tier, slots: templateSlots(tier.template) }));
  const current = lined.find((tier) => String(tier.key) === String(currentKey));
  const count = current?.slots.length, slot = current ? rangeSlotIndexes(current.template)[rangeIndex] : undefined;
  if (!count || slot == null || lined.some((tier) => tier.slots.length !== count)) {
    const picked = chooseTierAndValue({ tiers, currentKey, value, rangeIndex, values });
    return picked && { ...picked, rangeIndex, rangeValues: null };
  }
  const ranged = rangeSlotIndexes(current.template);
  const slotValues = current.slots.map((entry, index) => (entry.fixed ? entry.min : Number(values[ranged.indexOf(index)])));
  const picked = chooseTierAndValue({ tiers: lined.map((tier) => ({ ...tier, ranges: tier.slots })), currentKey, value, rangeIndex: slot, values: slotValues });
  if (!picked) return null;
  const target = lined.find((tier) => String(tier.key) === String(picked.key)), targetRanged = rangeSlotIndexes(target.template);
  const rangeValues = targetRanged.map((index) => {
    if (index === slot) return picked.value;
    const old = slotValues[index], range = target.slots[index];
    return Number.isFinite(old) ? clampTo(range, old) : range.max;
  });
  const at = targetRanged.indexOf(slot);
  return { key: picked.key, value: picked.value, rangeIndex: at >= 0 ? at : null, rangeValues };
}

/**
 * Where a typed value sits in the card's Tab order: [0, rank, row, slot] for a row's value (row: its value container's place in the
 * card), [1, 0, row, range] for an inline roll number (row: its .legendary-mod-control's place). Rows and their containers stay put
 * when a value redraws, so the key outlives the element (a tier that fixes a number removes its input).
 */
export function cardTabKey(card, element) {
  if (!card?.querySelectorAll || !element) return null;
  if (element.matches?.("[data-card-value]")) {
    const containers = [...card.querySelectorAll("[data-card-values]")];
    return [0, Number(element.dataset.cardTab) || 9, containers.indexOf(element.closest("[data-card-values]")), Number(element.dataset.cardValueSlot ?? element.dataset.cardValueIndex) || 0];
  }
  const rows = [...card.querySelectorAll(".legendary-mod-control")];
  const slider = element.closest?.(".affix-roll-inputs")?.querySelector?.('input[type="range"]');
  return [1, 0, rows.indexOf(element.closest?.(".legendary-mod-control")), Number(slider?.dataset?.rangeIndex) || 0];
}
const compareKeys = (a, b) => { for (let index = 0; index < Math.max(a.length, b.length); index += 1) { const d = (a[index] ?? -1) - (b[index] ?? -1); if (d) return d; } return 0; };
/** The value after (or before, `backward`) the Tab key `from` in the card as it is now; null past the ends. */
export function cardTabNeighbour(card, from, backward = false) {
  if (!from) return null;
  const keyed = cardTabChain(card).map((element) => ({ element, key: cardTabKey(card, element) })).filter((entry) => entry.key);
  if (backward) return [...keyed].reverse().find((entry) => compareKeys(entry.key, from) < 0)?.element || null;
  return keyed.find((entry) => compareKeys(entry.key, from) > 0)?.element || null;
}

/**
 * The card's typed values in Tab order: by data-card-tab, then DOM order; the inline rows' roll numbers (legendary, Aember) after, with a
 * docked Legendary Mod line's summary values (rank `line`) in their DOM place among them.
 */
export function cardTabChain(card) {
  if (!card?.querySelectorAll) return [];
  const visible = (element) => !element.closest?.("[hidden]") && !element.disabled;
  const values = [...card.querySelectorAll("[data-card-value]")].filter(visible).map((element, index) => ({ element, rank: Number(element.dataset.cardTab) || 9, index })).filter((entry) => entry.rank < CARD_VALUE_RANKS.line);
  values.sort((a, b) => (a.rank - b.rank) || (a.index - b.index));
  const inline = [...card.querySelectorAll(`.legendary-mod-control [data-affix-roll-number], [data-card-value][data-card-tab="${CARD_VALUE_RANKS.line}"]`)].filter(visible);
  return [...values.map((entry) => entry.element), ...inline];
}

/** Tier chips for a family's tier choices: [{ tier, label, title, allowed }]; the chosen tier pressed. */
export function tierChipsMarkup(index, choices, selectedTier) {
  if (!choices?.length) return "";
  return `<div class="craft-tier-chips" role="group">${choices.map((choice) => {
    const tier = String(choice.tier);
    const key = tier.toLowerCase().replace("+", "plus");
    const pressed = tier === String(selectedTier);
    return `<button type="button" class="affix-tier-badge craft-tier-chip tier-t${escapeHtml(key)}${choice.allowed === false ? " craft-tier-chip-kept" : ""}" data-craft-tier-chip="${escapeHtml(index)}" data-tier="${escapeHtml(tier)}"${choice.family ? ` data-family="${escapeHtml(choice.family)}"` : ""} aria-pressed="${pressed}"${choice.title ? ` title="${escapeHtml(choice.title)}"` : ""}>${escapeHtml(choice.label || `T${tier}`)}</button>`;
  }).join("")}</div>`;
}

/** The tier chips of one slot pressed by the tier select's value (after a chip click, a typed roll that moved the tier, an edit load). */
export function syncTierChips(root, index, value) {
  for (const chip of root?.querySelectorAll?.(`[data-craft-tier-chip="${index}"]`) || []) chip.setAttribute("aria-pressed", String(chip.dataset.tier === String(value)));
}

/**
 * Opens the picker `key` (null closes them all): one picker at a time, each row button's aria-expanded following its picker. Returns the
 * open key, or null when `key` names no picker under `root`.
 */
export function setOpenCardPicker(root, key) {
  const pickers = [...(root?.querySelectorAll?.("[data-card-picker]") || [])];
  const open = key != null && pickers.some((picker) => picker.dataset.cardPicker === String(key) && !picker.closest?.("[hidden]:not([data-card-picker])")) ? String(key) : null;
  for (const picker of pickers) picker.hidden = picker.dataset.cardPicker !== open;
  for (const button of root?.querySelectorAll?.("[data-card-row-toggle]") || []) {
    const expanded = button.dataset.cardRowToggle === open;
    button.setAttribute("aria-expanded", String(expanded));
    button.closest?.("[data-card-row]")?.classList?.toggle?.("open", expanded);
  }
  return open;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Number-box Tab (user request 2026-12-03: "when the crafter menu is open, Tab only cycles the number boxes so you can quickly type the
// numbers"): with the focus anywhere in the Craft gear dialog, and in the inventory Edit item dialog, Tab / Shift+Tab move only between
// visible number inputs (sliders, selects, buttons and toggles skipped), wrapping at both ends: in the Craft dialog the strip's Item
// Level and Energy, then an open picker's or the panel's boxes, then the card's in card order (cardTabChain). app.js commits the field
// being left first (its own handlers), then focuses the chain's entry by position.

/** The visible, enabled number inputs under `root` in DOM order (a hidden ancestor, `disabled` or no box leaves one out). */
export function numberTabChain(root) {
  if (!root?.querySelectorAll) return [];
  return [...root.querySelectorAll('input[type="number"]')].filter((element) => !element.disabled && !element.closest?.("[hidden]")
    && (typeof element.getClientRects !== "function" || element.getClientRects().length > 0));
}

/**
 * The card value Tab moves to (user request 2026-12-03: "I just want it to tab through the numbers on the preview on the left"): from a
 * card value the next (or previous) one, wrapping; from a box beside the card (Energy, a side-panel box) with a selected row `anchor`,
 * the first card value after that row (or, going back, the last one before it), wrapping; from anywhere else the first (or the last).
 * `follows(a, b)`: b comes after a in the document; `contains(a, b)`: b is inside a. null for an empty chain.
 */
export function cardTabTarget({ chain = [], active = null, backward = false, anchor = null, follows = () => false, contains = () => false } = {}) {
  if (!chain.length) return null;
  const position = chain.indexOf(active);
  if (position >= 0) return chain[(position + (backward ? -1 : 1) + chain.length) % chain.length];
  if (!anchor) return backward ? chain[chain.length - 1] : chain[0];
  if (!backward) return chain.find((element) => !contains(anchor, element) && follows(anchor, element)) ?? chain[0];
  return [...chain].reverse().find((element) => !contains(anchor, element) && follows(element, anchor)) ?? chain[chain.length - 1];
}

/** `first` then the entries of `rest` not in it (an open picker's boxes, then the rest of the card's in card order). */
export function mergeTabChains(first = [], rest = []) {
  return [...first, ...rest.filter((element) => !first.includes(element))];
}

/**
 * The box Tab moves to. From a box of the chain: the next (or previous) one, wrapping. From elsewhere (a slider, toggle, select or
 * button): the first box after the focus in the document (or, going back, the last one before it), wrapping when there is none.
 * `follows(a, b)` is true when b comes after a in the document. null for an empty chain.
 */
export function numberTabTarget({ chain = [], active = null, backward = false, follows = () => false } = {}) {
  if (!chain.length) return null;
  const position = chain.indexOf(active);
  if (position >= 0) return chain[(position + (backward ? -1 : 1) + chain.length) % chain.length];
  if (!backward) {
    const after = chain.filter((element) => follows(active, element));
    return after.length ? after.reduce((best, element) => (follows(element, best) ? element : best)) : chain[0];
  }
  const before = chain.filter((element) => follows(element, active));
  return before.length ? before.reduce((best, element) => (follows(best, element) ? element : best)) : chain[chain.length - 1];
}

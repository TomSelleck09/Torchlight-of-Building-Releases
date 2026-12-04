// The Hero Memory crafter's card and side panel (user request 2026-12-04, "the hero memory crafter to match the new way we implemented with
// gear"): like the gear item card (src/craft-item-card.js, src/craft-affix-panel.js), the memory is the editor. Its rows are the Fixed
// Affix and Random Affix slots the rarity has (src/affix-tier-eligibility.js memoryAffixSlots; a slot past them that still holds a saved
// affix stays a row) and, when the rarity can revive (or the memory holds a revived affix), the Revived Affix. The panel beside the card
// lists the selected row's choices; a tick fills, replaces or clears rows by the gear rules. app.js writes the picks through the dialog's
// own draft update (updateMemoryDraftField), so the memory saved is the one the old form saved.
//
// Pure rules here (rows in, decisions out; tests: tests/memory-craft-panel.test.js):
// - Rows in card order, the game tooltip's (user request 2026-12-04: the revived line sits right under the base stat): { key, kind,
//   group, index, filled } with kind "base" | "revived" | "fixed" | "random"; keys "base", "revived", "fixed-0", "random-1".
// - Default selection: an empty Base Stat, else an empty Revived row, else the first empty Fixed row, else the first empty Random row,
//   else the first row.
// - Fill target: the selected row when it is empty, else the first empty row of its kind, else the selected row (a replace).
// - After an add the selection moves on in that order: from Base Stat to the next empty Revived, Fixed or Random row; from Revived to
//   Fixed, then Random; from a Fixed or Random row to its kind's next empty row, then the other affix kind. It stays when none is empty
//   (and on a replace). After a remove it is the row just emptied.
// - The same family twice in one kind: a family on the item is that family's checked row (a click removes it); families compare by
//   their line with the numbers blanked (memoryFamilyKey), so a Rising Moon T0 entry and its base affix are one family.

export const MEMORY_ROW_KINDS = Object.freeze({ fixed: "fixedAffixes", random: "randomAffixes" });

/** A memory affix's family: its line with numbers, ranges and signs blanked (the form's memoryAffixKey). */
export const memoryFamilyKey = (effect) => String(effect ?? "").replace(/[-+%()–\d.]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * The card's rows. slots: { fixed, random } (counts); draft: { fixedAffixes, randomAffixes, revivedAffix }; revival: whether the rarity
 * can revive (a saved revived affix keeps its row either way).
 */
export function memoryCardRows({ slots = { fixed: 0, random: 0 }, draft = {}, revival = false } = {}) {
  const rows = [{ key: "base", kind: "base", group: "baseStat", index: 0, filled: Boolean(draft.baseStat) }];
  if (revival || draft.revivedAffix) rows.push({ key: "revived", kind: "revived", group: "revivedAffix", index: 0, filled: Boolean(draft.revivedAffix) });
  for (const [kind, group] of Object.entries(MEMORY_ROW_KINDS)) {
    const values = draft[group] || [];
    const count = Math.max(Number(slots[kind]) || 0, ...values.map((value, index) => (value ? index + 1 : 0)));
    for (let index = 0; index < count; index += 1) rows.push({ key: `${kind}-${index}`, kind, group, index, filled: Boolean(values[index]) });
  }
  return rows;
}

/** The row a fresh panel selects: an empty Base Stat, else an empty Revived row, else the first empty Fixed row, else Random; else the first. */
export function defaultMemoryRow(rows = []) {
  for (const kind of ["base", "revived", "fixed", "random"]) { const row = rows.find((entry) => entry.kind === kind && !entry.filled); if (row) return row.key; }
  return rows[0]?.key ?? null;
}

/** The row key `key` names when it is still a row, else the default row. */
export function keptMemoryRow(rows = [], key = null) {
  return rows.some((row) => row.key === key) ? key : defaultMemoryRow(rows);
}

/** Where a pick goes: the selected row when it is empty, else its kind's first empty row, else the selected row (a replace). */
export function memoryFillTarget(rows = [], selectedKey = null) {
  const selected = rows.find((row) => row.key === selectedKey);
  if (!selected) return null;
  if (!selected.filled) return selected.key;
  return rows.find((row) => row.kind === selected.kind && !row.filled)?.key ?? selected.key;
}

/** The row after an add into `key`: the next empty row in the card's selection order (see above); else `key`. */
export function nextMemoryRow(rows = [], key = null) {
  const current = rows.find((row) => row.key === key);
  if (!current) return defaultMemoryRow(rows);
  const order = { base: ["revived", "fixed", "random"], revived: ["fixed", "random"], fixed: ["fixed", "random"], random: ["random", "fixed"] }[current.kind] || [];
  for (const kind of order) { const row = rows.find((entry) => entry.kind === kind && !entry.filled && entry.key !== key); if (row) return row.key; }
  return key;
}

/**
 * The row of `kind` holding `value`'s family (null for none). values: the kind's slot values (affixes; for "revived" the one revived
 * affix, compared by its name).
 */
export function memoryFamilyRow(rows = [], kind, value, draft = {}) {
  if (kind === "base") return value && draft.baseStat === value ? "base" : null;
  if (kind === "revived") return value && draft.revivedAffix === value ? "revived" : null;
  const group = MEMORY_ROW_KINDS[kind], key = memoryFamilyKey(value);
  return rows.find((row) => row.kind === kind && draft[group]?.[row.index] && memoryFamilyKey(draft[group][row.index]) === key)?.key ?? null;
}

/**
 * What a click on a panel option does: { action: "remove", key, nextSelected } for a family already on the memory (in this kind);
 * { action: "add", key, nextSelected } into the fill target; null without a selected row of that kind.
 */
export function memoryPanelToggle({ rows = [], selectedKey = null, kind, value, draft = {} } = {}) {
  const holder = memoryFamilyRow(rows, kind, value, draft);
  if (holder) return { action: "remove", key: holder, nextSelected: holder };
  const selected = rows.find((row) => row.key === selectedKey);
  if (!selected || selected.kind !== kind) return null;
  const key = memoryFillTarget(rows, selectedKey);
  const replacing = rows.find((row) => row.key === key)?.filled;
  const after = rows.map((row) => (row.key === key ? { ...row, filled: true } : row));
  return { action: "add", key, nextSelected: replacing ? selectedKey : nextMemoryRow(after, key) };
}

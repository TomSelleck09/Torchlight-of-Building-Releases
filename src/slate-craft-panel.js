// The Divinity Slate crafter's card and side panel (user request 2026-12-04, "now update the slate crafting"): like the gear item card
// (src/craft-item-card.js, src/craft-affix-panel.js) and the Hero Memory crafter (src/memory-craft-panel.js), the slate is the editor.
// Its rows are the dialog's own choices: the Fixed / Random Affixes (Craft Slate), the Fixed Affixes, Brand Talent Nodes and the
// Banishment Bonus Effect (Nether King), a legendary template's talent slots or its copy direction. The panel beside the card lists
// the selected row's choices; a tick fills, replaces or clears rows by the gear rules. app.js keeps the dialog's selects as the state
// and writes every pick into them (the same option and events the searchable select made), so the slate saved is the old form's.
//
// Pure rules here (rows in, decisions out; tests: tests/slate-craft-panel.test.js):
// - Rows in card order: { key, kind, filled, value, accepts, removable }. `accepts` is the row's pool (a Set or an array of values: a
//   pick may only land in a row whose pool holds it), `removable` false for a row that always holds a choice (a copy direction).
// - Default selection: the first empty row, else the first row.
// - Fill target: the selected row when it is empty; else the first empty row of its kind that takes the value, then the first empty
//   row of another kind that takes it (card order); else the selected row (a replace).
// - After an add the selection moves to the next empty row: its kind first, then the others in card order; it stays when none is empty
//   (and on a replace). After a remove it is the row just emptied.
// - The same affix twice on one slate is allowed, as the old form's selects allowed it (saved builds hold Fallen Starlight and god
//   slates with one talent in two rows): the selected row's own value is its checked option (a click removes it); an affix another
//   row holds is added like any other pick.

const accepts = (row, value) => {
  if (!row?.accepts) return true;
  return row.accepts instanceof Set ? row.accepts.has(value) : row.accepts.includes(value);
};

/** The row a fresh panel selects: the first empty row, else the first row. */
export function defaultSlateRow(rows = []) {
  return rows.find((row) => !row.filled)?.key ?? rows[0]?.key ?? null;
}

/** The row key `key` names when it is still a row, else the default row. */
export function keptSlateRow(rows = [], key = null) {
  return rows.some((row) => row.key === key) ? key : defaultSlateRow(rows);
}

/** The row holding `value` (null for none). */
export function slateValueRow(rows = [], value) {
  if (value == null || value === "") return null;
  return rows.find((row) => row.filled && row.value === value)?.key ?? null;
}

/** Where a pick of `value` goes (see above); null when no row takes it. */
export function slateFillTarget(rows = [], selectedKey = null, value) {
  const selected = rows.find((row) => row.key === selectedKey);
  if (!selected) return null;
  if (!selected.filled && accepts(selected, value)) return selected.key;
  const empty = rows.filter((row) => !row.filled && accepts(row, value));
  const sameKind = empty.find((row) => row.kind === selected.kind);
  if (sameKind) return sameKind.key;
  if (empty.length) return empty[0].key;
  return accepts(selected, value) ? selected.key : null;
}

/** The row after an add into `key`: the next empty row of its kind (card order, wrapping), then any empty row; else `key`. */
export function nextSlateRow(rows = [], key = null) {
  const at = rows.findIndex((row) => row.key === key);
  if (at < 0) return defaultSlateRow(rows);
  const ordered = [...rows.slice(at + 1), ...rows.slice(0, at)].filter((row) => !row.filled);
  return ordered.find((row) => row.kind === rows[at].kind)?.key ?? ordered[0]?.key ?? key;
}

/**
 * What a click on a panel option does: { action: "remove", key, nextSelected } for the selected row's own value (a removable row);
 * { action: "add", key, nextSelected } into the fill target; null when nothing changes (the checked choice of a row that always
 * holds one, or no row takes the value).
 */
export function slatePanelToggle({ rows = [], selectedKey = null, value } = {}) {
  const selected = rows.find((entry) => entry.key === selectedKey);
  if (selected?.filled && selected.value === value) return selected.removable === false ? null : { action: "remove", key: selected.key, nextSelected: selected.key };
  const key = slateFillTarget(rows, selectedKey, value);
  if (!key) return null;
  const replacing = rows.find((row) => row.key === key)?.filled;
  const after = rows.map((row) => (row.key === key ? { ...row, filled: true, value } : row));
  return { action: "add", key, nextSelected: replacing ? selectedKey : nextSlateRow(after, key) };
}

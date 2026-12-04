// Keyboard shortcuts for the slate board: A/D rotate counter-clockwise/clockwise,
// W flips vertically and S horizontally. While a slate is being dragged the arrow keys do the same
// (Left/Right rotate, Up flips vertically, Down horizontally; user request 2026-12-03); outside a drag
// they keep their normal page behaviour. Returns null when the key is not a shortcut or should go to a
// text field.
const actions = { a: { rotate: -1 }, d: { rotate: 1 }, w: { flip: "y" }, s: { flip: "x" } };
const dragArrows = { arrowleft: { rotate: -1 }, arrowright: { rotate: 1 }, arrowup: { flip: "y" }, arrowdown: { flip: "x" } };

export function slateShortcutAction(event, { dragging = false } = {}) {
  if (!event || event.ctrlKey || event.altKey || event.metaKey) return null;
  const target = event.target;
  if (target?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return null;
  const key = String(event.key || "").toLowerCase();
  return actions[key] || (dragging ? dragArrows[key] : null) || null;
}

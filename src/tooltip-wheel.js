// Mouse wheel over a long hover tooltip (user request 2026-11-30: "make it so I can scroll with my mouse wheel
// when hover tooltips have a scroll bar"). The shared tooltip (#planner-tooltip) is shown while the pointer sits
// on its trigger, not on the tooltip, so the wheel used to scroll the page (which also hides the tooltip). While a
// tooltip is shown and its scroll container overflows, a wheel event anywhere on the page scrolls that container
// instead; at its end in the wheel's direction the event passes through and the page scrolls as before. With no
// scrollable tooltip shown the wheel is untouched. Tooltip pointer-events are not changed: the wheel is read at
// window level (capture, non-passive), so a tooltip that is pointer-events: none keeps that.

const LINE_PX = 16;

/** Wheel delta in px: deltaMode 1 (lines) × line height, 2 (pages) × page height, 0 as is. */
export function wheelDeltaPx(deltaY, deltaMode = 0, { lineHeight = LINE_PX, pageHeight = 800 } = {}) {
  const delta = Number(deltaY) || 0;
  if (deltaMode === 1) return delta * lineHeight;
  if (deltaMode === 2) return delta * pageHeight;
  return delta;
}

/**
 * How far a scroll container moves for a wheel delta (its own px). 0 means "let the event through": no overflow,
 * no delta, or already at the end in the delta's direction.
 */
export function tooltipWheelStep({ scrollTop, scrollHeight, clientHeight, delta }) {
  const max = Math.max(0, (Number(scrollHeight) || 0) - (Number(clientHeight) || 0));
  const top = Math.min(max, Math.max(0, Number(scrollTop) || 0));
  const d = Number(delta) || 0;
  if (max < 1 || d === 0) return 0;
  if (d > 0) return max - top < 1 ? 0 : Math.min(d, max - top);
  return top < 1 ? 0 : Math.max(d, -top);
}

function overflows(element) {
  return element.scrollHeight - element.clientHeight >= 1;
}

function scrollable(element, win) {
  const style = win.getComputedStyle?.(element);
  return /(auto|scroll)/.test(style?.overflowY || "") && overflows(element);
}

/** The tooltip's scroll container: the tooltip itself, else the first descendant that scrolls and overflows. */
export function tooltipScrollContainer(tooltip, win = globalThis.window) {
  if (!tooltip) return null;
  if (scrollable(tooltip, win)) return tooltip;
  for (const element of tooltip.querySelectorAll("*")) if (scrollable(element, win)) return element;
  return null;
}

/**
 * Install the wheel handler. `getTooltip()` returns the tooltip element, `isVisible(tooltip)` whether it is shown,
 * `zoom()` the page's CSS zoom (wheel deltas are window px; scrollTop is the element's own CSS px), `ignore(event)`
 * an optional veto. Returns an uninstall function.
 */
export function installTooltipWheelScroll({ win = globalThis.window, getTooltip, isVisible, zoom = () => 1, ignore = () => false }) {
  if (!win || typeof win.addEventListener !== "function") return () => {};
  const onWheel = (event) => {
    if (event.ctrlKey) return; // pinch / browser zoom
    const tooltip = getTooltip();
    if (!tooltip || !isVisible(tooltip)) return;
    if (event.target instanceof win.Element && tooltip.contains(event.target)) return; // native scroll over it
    if (Math.abs(event.deltaX || 0) > Math.abs(event.deltaY || 0)) return;
    if (ignore(event)) return;
    const container = tooltipScrollContainer(tooltip, win);
    if (!container) return;
    const scale = Number(zoom()) || 1;
    const delta = wheelDeltaPx(event.deltaY, event.deltaMode, { pageHeight: container.clientHeight * scale }) / scale;
    const step = tooltipWheelStep({ scrollTop: container.scrollTop, scrollHeight: container.scrollHeight, clientHeight: container.clientHeight, delta });
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    container.scrollTop += step;
  };
  win.addEventListener("wheel", onWheel, { passive: false, capture: true });
  return () => win.removeEventListener("wheel", onWheel, { capture: true });
}

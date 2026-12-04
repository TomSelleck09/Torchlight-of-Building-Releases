// Corrosion cost box for legendary gear (user request 2026-12-03): a "Corrosion cost" button in the Craft Legendary dialog's header
// (shown while a legendary is configured) and in the inventory item editor's header (shown for a legendary item) opens a movable
// box on top of the dialog, in the Craft cost box's look and shell (src/craft-cost-panel.js movableBox, its price store and CSS).
// Left: a compact head (a small item icon, name, item level), a
// "Base affix" select (None, or one of the item type's corrosion base affixes with its Mutation share; the planner's searchable
// select popover in app.js opens on it), then the legendary affix lines with select toggles. Lines, a base affix or both may be selected; one corrosion gives one outcome, so with both
// the box names that instead of a cost (user request 2026-12-03). Right: the average cost of the cheaper method and its chance per
// try, the other method in one muted line, the price table (the legendary itself first, remembered per item id in this browser;
// then the Aemberon Core / Familiar Nexus prices from the craft box's price store, with their icons), and a collapsed Details.
// Figures from the pure src/legendary-corrosion-cost.js. Display only: no planner calculation, stored state or build code reads it.
//
// The dialog gives the box the catalog id and base on the layout element (data-legendary-item-id / -base / -level, set by app.js),
// the item level from data-inventory-edit-level in the inventory editor, and the Corroded lines by the rows' .corrosion-affix class.

import { legendaryGearSs13 } from "./data/gear/legendary-gear-ss13.generated.js";
import { defaultBaseForItem, corrosionImplicitsForBase } from "./data/gear/corrosion-implicits-ss13.js";
import { LEGENDARY_CORROSION } from "./data/gear/crafting-ss14.js";
import {
  LEGENDARY_CORROSION_METHODS, corrosionMaterialCount, legendaryCorrosionCost, legendaryCorrosionLines, mutationPool, outcomeChance,
} from "./legendary-corrosion-cost.js";
import { createPriceStore, materialNameMarkup, movableBox, shortAffixText } from "./craft-cost-panel.js";
import { craftingMaterialIcon } from "./data/gear/crafting-material-icons.js";
import { normalizePercentageText } from "./percentage-text.js";
import { t, displayGameText, displayGameLine, onLanguageChange } from "./i18n.js";

// User decision 2026-12-03: "just make it base 7 since they are cheap anyways". The box reads 7 Aemberon Cores per try at any item
// level; the game's table (LEGENDARY_CORROSION, ×1/2/4/7/10 by item level, 10 at 100+) stays in the data file as reference.
export const BOX_AEMBERON_CORE_COUNT = 7;

export const LEGENDARY_ITEM_COST_STORAGE_KEY = "tli-builder:legendary-corrosion-item-cost:v1";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const formatNumber = (value, digits = 1) => (Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—");
const percent = (value) => {
  if (!Number.isFinite(value)) return "—";
  const p = 100 * value;
  return `${p >= 10 ? formatNumber(p, 1) : p >= 1 ? formatNumber(p, 2) : formatNumber(p, 3)}%`;
};
const iconMarkup = (id) => { const icon = craftingMaterialIcon(id); return icon ? `<img class="craft-cost-material-icon" src="${escapeHtml(icon)}" alt="" width="20" height="20" decoding="async">` : ""; };
const lineText = (text) => normalizePercentageText(String(text ?? "")).replace(/\s*\n\s*/g, " ");
const ENTRY_BY_ID = new Map(legendaryGearSs13.map((entry) => [entry.id, entry]));

// ---------------------------------------------------------------------------------------------------------------------------------
// The legendary's price, remembered per item id

function defaultStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** The legendary's price in FE per catalog id: { get(id) -> number | null, set(id, value) }. */
export function createItemCostStore(storage = defaultStorage(), key = LEGENDARY_ITEM_COST_STORAGE_KEY) {
  let memory = {};
  try { const raw = storage?.getItem(key); if (raw) memory = Object.fromEntries(Object.entries(JSON.parse(raw) || {}).filter(([, v]) => Number.isFinite(v) && v >= 0)); } catch { memory = {}; }
  return {
    get: (id) => (Number.isFinite(memory[id]) ? memory[id] : null),
    set(id, value) {
      const next = { ...memory };
      if (value !== "" && value != null && Number.isFinite(Number(value)) && Number(value) >= 0) next[id] = Number(value);
      else delete next[id];
      memory = next;
      try { storage?.setItem(key, JSON.stringify(memory)); } catch { /* storage full or blocked: the price still works for this page */ }
      return memory[id] ?? null;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Dialog state

/**
 * Reads the dialog body: { id, base, itemLevel, corroded: [catalog index], baseIndex, aember } or null without a legendary.
 */
export function readLegendaryDialogState(body) {
  const layout = body?.querySelector?.("[data-legendary-item-id]");
  if (!layout) return null;
  const id = layout.dataset.legendaryItemId;
  const entry = ENTRY_BY_ID.get(id);
  if (!entry) return null;
  const levelInput = body.querySelector("[data-inventory-edit-level]");
  const itemLevel = Math.max(1, Math.min(100, Math.round(Number(levelInput?.value ?? layout.dataset.legendaryItemLevel) || 100)));
  const typed = body.querySelector("[data-legendary-base]")?.value || body.querySelector("[data-inventory-edit-base]")?.value || layout.dataset.legendaryItemBase || "";
  const base = corrosionImplicitsForBase(typed).length ? typed : defaultBaseForItem(entry);
  const corroded = [...body.querySelectorAll("[data-toggle-legendary-corrosion],[data-toggle-edit-corrosion]")]
    .filter((button) => button.closest(".legendary-mod-control")?.classList.contains("corrosion-affix"))
    .map((button) => Number(button.dataset.toggleLegendaryCorrosion ?? button.dataset.toggleEditCorrosion));
  const corrosionValue = body.querySelector("[data-legendary-corrosion]")?.value ?? body.querySelector("[data-edit-corrosion]")?.value ?? "";
  const baseIndex = /^\d+$/.test(corrosionValue) ? Number(corrosionValue) : /^pool:(\d+)$/.test(corrosionValue) ? Number(corrosionValue.slice(5)) : null;
  return { id, base, itemLevel, corroded, baseIndex, aember: layout.dataset.legendaryAember === "true" };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Selection (per box session): { lines: [catalog index], baseIndex: pool index | null (None) }

/** The opening selection: the dialog's Corroded lines (eligible ones) and no base affix (None). */
export function initialSelection(state) {
  const eligible = new Set(legendaryCorrosionLines(ENTRY_BY_ID.get(state?.id)).filter((line) => line.eligible).map((line) => line.index));
  return { lines: (state?.corroded || []).filter((index) => eligible.has(index)), baseIndex: null };
}

const baseAvailable = (state) => !state?.aember && mutationPool(state?.base).length > 0;

/**
 * The calculator's target from the state and selection: lines, a base affix, or { kind: "both" } when both are picked (one
 * corrosion gives one outcome: Mutation's base affix or Arrogance / Desecration's corroded lines, never both).
 */
export function selectionTarget(state, selection) {
  const lines = legendaryCorrosionLines(ENTRY_BY_ID.get(state?.id));
  const count = (selection?.lines || []).length;
  const base = baseAvailable(state) && Number.isInteger(selection?.baseIndex) ? selection.baseIndex : null;
  if (base != null && count) return { kind: "both" };
  if (base != null) return { kind: "base", base: state.base, index: base };
  return { kind: "lines", count, eligible: lines.filter((line) => line.eligible).length };
}

/** The cost result of a selection: legendaryCorrosionCost, or { best: null, reason: "both" } when both kinds are picked. */
export function selectionResult(state, selection, prices, itemCost) {
  const target = selectionTarget(state, selection);
  if (target.kind === "both") return { methods: {}, best: null, other: null, unpriced: [], itemCostMissing: false, reason: "both" };
  return legendaryCorrosionCost(target, { itemLevel: state.itemLevel, itemCost, prices, coreCount: BOX_AEMBERON_CORE_COUNT });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Markup

// item_base rows the game text table's item kind does not hold: the UI table carries them (src/i18n-strings.js).
const gameItemName = (name) => { const shown = displayGameText("item", name); return shown !== name ? shown : t(name); };
const methodName = (method) => gameItemName(method === "familiarNexus" ? "Familiar Nexus" : "Aemberon Core");

const itemIconMarkup = (entry) => (entry?.icon ? `<img class="craft-cost-material-icon corrosion-cost-item-icon" src="${escapeHtml(entry.icon)}" alt="" width="20" height="20" decoding="async">` : "");

function baseSelectMarkup(state, selection) {
  const pool = mutationPool(state.base);
  const off = !baseAvailable(state);
  // Locked while lines are selected: one corrosion gives a base affix or corroded lines, never both (user request 2026-12-03).
  const locked = !off && selection.lines.length > 0;
  // Disabled: data-native-select keeps app.js's searchable popover from opening on it (it opens on any other select).
  const title = off ? t(state.aember ? "First Aember's base affixes are set in its own editor" : "This item type has no corrosion base affixes")
    : locked ? t("Clear the selected lines to pick a base affix") : "";
  const chosen = off ? null : selection.baseIndex;
  const options = pool.map((row) => {
    const text = displayGameLine("affix", lineText(row.label));
    const share = row.share == null ? "" : ` · ${percent(row.share)}`;
    return `<option value="${row.index}"${chosen === row.index ? " selected" : ""}>${escapeHtml(text + share)}</option>`;
  }).join("");
  return `<label class="corrosion-cost-base"${title ? ` title="${escapeHtml(title)}"` : ""}><span>${t("Base affix")}</span>`
    + `<select data-corrosion-base-select aria-label="${escapeHtml(t("Base affix"))}"${off || locked ? " disabled data-native-select" : ""}><option value=""${chosen == null ? " selected" : ""}>${t("None")}</option>${options}</select></label>`;
}

function itemMarkup(state, selection) {
  const entry = ENTRY_BY_ID.get(state.id);
  const name = displayGameText("legendary", entry?.name || state.id);
  const head = `<div class="craft-cost-item-head corrosion-cost-item-head" data-corrosion-item-head>${itemIconMarkup(entry)}<strong>${escapeHtml(name)}</strong><small>${t("Item Level")}: ${state.itemLevel}</small></div>`;
  const chosen = new Set(selection.lines);
  // A chosen base affix locks the lines (user request 2026-12-03).
  const locked = selection.baseIndex != null && baseAvailable(state);
  const rows = legendaryCorrosionLines(entry).map((line) => {
    const on = line.eligible && chosen.has(line.index);
    const corroded = on ? `<small class="corrosion-cost-target">→ ${escapeHtml(displayGameLine("affix", lineText(shortAffixText(line.corrodedText) || line.corrodedText)))}</small>` : "";
    const lockAttrs = locked && line.eligible ? ` disabled aria-disabled="true" title="${escapeHtml(t("Set Base affix to None to pick lines"))}"` : "";
    return `<li class="craft-cost-affix${on ? " selected" : ""}${line.eligible && !locked ? "" : " not-craftable"}" data-corrosion-line-row="${line.index}"><span class="craft-cost-affix-text">${escapeHtml(displayGameLine("affix", lineText(line.text)))}${corroded}</span>`
      + `<button type="button" class="craft-cost-select" role="checkbox" aria-checked="${on}" data-corrosion-line="${line.index}"${line.eligible ? lockAttrs : ` disabled title="${escapeHtml(t("No Corroded form"))}"`} aria-label="${escapeHtml(`${t("Select")} ${displayGameLine("affix", lineText(line.text))}`)}"></button></li>`;
  }).join("");
  const list = `<div class="craft-cost-group"><h4>${t("Legendary Mods")}</h4><ul>${rows}</ul></div>`;
  return `<section class="craft-cost-item" data-craft-cost-item>${head}${baseSelectMarkup(state, selection)}${list}</section>`;
}

const MESSAGES = {
  noLines: "This item has no lines with a Corroded form.",
  nothing: "Select the lines you want Corroded.",
  both: "One corrosion gives one result: a base affix or corroded lines, not both. Pick one of them.",
  tooMany: "At most two lines can be corroded (Desecration).",
  impossible: "No corrosion outcome gives this.",
  noPool: "This item type has no corrosion base affixes.",
};

function inputsMarkup(state, prices, itemCost) {
  const entry = ENTRY_BY_ID.get(state.id);
  const name = displayGameText("legendary", entry?.name || state.id);
  const itemRow = `<tr data-corrosion-item-row><th scope="row"><span class="craft-cost-material">${itemIconMarkup(entry)}<span>${escapeHtml(name)}</span></span></th>`
    + `<td><input type="number" min="0" step="any" inputmode="decimal" data-corrosion-item-cost value="${itemCost ?? ""}" placeholder="0" aria-label="${escapeHtml(t("Legendary item cost (FE)"))}"></td></tr>`;
  const priceRow = (method) => {
    const id = LEGENDARY_CORROSION[method].material;
    return `<tr data-corrosion-material="${id}"><th scope="row">${materialNameMarkup(id)}</th><td><input type="number" min="0" step="any" inputmode="decimal" data-craft-price="${id}" value="${prices[String(id)] ?? ""}" placeholder="0" aria-label="${escapeHtml(t("Price in FE"))}: ${escapeHtml(methodName(method))}"></td></tr>`;
  };
  return `<section class="craft-cost-section"><table class="craft-cost-materials corrosion-cost-prices"><thead><tr><th scope="col">${t("Material")}</th><th scope="col">${t("FE each")}</th></tr></thead><tbody>${itemRow}${LEGENDARY_CORROSION_METHODS.map(priceRow).join("")}</tbody></table></section>`;
}

function resultMarkup(state, result) {
  if (!result.best) {
    const note = result.reason === "both" ? " corrosion-cost-note" : "";
    return `<p class="craft-cost-message${note}" data-corrosion-message="${escapeHtml(result.reason)}">${escapeHtml(t(MESSAGES[result.reason] || MESSAGES.impossible))}</p>`;
  }
  const best = result.best;
  const label = best.method === "aemberonCore" ? `${escapeHtml(methodName(best.method))} ×${best.count}` : escapeHtml(methodName(best.method));
  const otherLine = result.other ? `<small class="craft-cost-plain" data-corrosion-other>${t("With {method}", { method: methodName(result.other.method) })}: ${formatNumber(result.other.total)} FE</small>` : "";
  const hints = [];
  if (result.itemCostMissing) hints.push(t("Enter the item's price"));
  if (result.unpriced.length) hints.push(`${t("No price yet, counted as 0 FE")}: ${result.unpriced.map((id) => gameItemName(id === 210000 ? "Aemberon Core" : "Familiar Nexus")).join(", ")}`);
  return `<div class="craft-cost-headline"><span>${t("Average cost")}</span><strong class="craft-cost-fe" data-corrosion-total>${formatNumber(best.total)} <small>FE</small></strong><small class="corrosion-cost-method" data-corrosion-method="${best.method}">${t("Method")}: <span class="craft-cost-material">${iconMarkup(best.material)}<span>${label}</span></span></small>${otherLine}</div>`
    + `<table class="craft-cost-materials corrosion-cost-summary"><tbody>`
    + `<tr><th scope="row">${t("Average items used")}</th><td data-corrosion-items>${formatNumber(best.items)}</td></tr>`
    + `<tr><th scope="row">${t("Average {material} used", { material: methodName(best.method) })}</th><td data-corrosion-materials>${formatNumber(best.materials)}</td></tr>`
    + `<tr><th scope="row">${t("Chance per try")}</th><td data-corrosion-chance>${percent(best.chance)}</td></tr></tbody></table>`
    + hints.map((hint) => `<p class="craft-cost-hint">${escapeHtml(hint)}</p>`).join("");
}

export function detailsMarkup(state, { open = false } = {}) {
  const table = (method) => {
    const row = LEGENDARY_CORROSION[method];
    const counts = method === "aemberonCore"
      ? `×${BOX_AEMBERON_CORE_COUNT}`
      : row.costByItemLevel.map((band) => `${band.itemLevel[1] >= 100 ? `${band.itemLevel[0]}+` : `${band.itemLevel[0]}–${band.itemLevel[1]}`}: ×${band.count}`).join(", ");
    return `<li><strong>${escapeHtml(methodName(method))}</strong> (${escapeHtml(t("per try"))} ${escapeHtml(counts)}): ${row.outcomes.map((o) => `${escapeHtml(t(o.name))} ${o.weight} (${percent(outcomeChance(method, o.name))})`).join(" · ")}</li>`;
  };
  const eligible = legendaryCorrosionLines(ENTRY_BY_ID.get(state.id)).filter((line) => line.eligible).length;
  return `<details class="craft-cost-details" data-craft-cost-details${open ? " open" : ""}><summary><span aria-hidden="true">ⓘ</span> ${t("Details")}</summary>`
    + `<ul>${LEGENDARY_CORROSION_METHODS.map(table).join("")}</ul>`
    + `<p data-corrosion-core-note>${escapeHtml(t("{count} Cores per try (user decision 2026-12-03; the game's table asks 10 at item level 100+)", { count: BOX_AEMBERON_CORE_COUNT }))}</p>`
    + `<p>${escapeHtml(t("Each try corrodes the item once for good, so a failed try uses up the item: average cost = (item price + materials per try) ÷ chance per try."))}</p>`
    + `<p>${escapeHtml(t("Arrogance corrodes 1 line and Desecration 2 different lines, picked evenly at random among the lines with a Corroded form (user-confirmed). With n such lines: one wanted line Arrogance 1/n + Desecration 2/n (at most 1); two wanted lines Desecration only, 1 / (n × (n − 1) / 2)."))}</p>`
    + `<p>${escapeHtml(t("Lines with a Corroded form on this item"))}: ${eligible}. ${escapeHtml(t("A line whose Corroded form reads the same as its normal text does not count."))}</p>`
    + `<p>${escapeHtml(t("Mutation replaces the base affixes with one Aember base affix, drawn by the item type's weights (shown beside each choice): chance = Mutation × weight ÷ total weight. It corrodes no line."))}</p></details>`;
}

/** The box's content: item on the left, cost on the right. */
export function corrosionCostBodyMarkup(state, selection, prices, itemCost, { detailsOpen = false } = {}) {
  if (!state) return `<div class="craft-cost-left" data-craft-cost-left></div><div class="craft-cost-right" data-craft-cost-right><p class="craft-cost-message">${t("Choose a legendary item.")}</p></div>`;
  const result = selectionResult(state, selection, prices, itemCost);
  return `<div class="craft-cost-left" data-craft-cost-left>${itemMarkup(state, selection)}</div>`
    + `<div class="craft-cost-right" data-craft-cost-right><div data-corrosion-result>${resultMarkup(state, result)}</div>${inputsMarkup(state, prices, itemCost)}${detailsMarkup(state, { open: detailsOpen })}<small class="craft-cost-caption">${t("Prices are remembered in this browser")}</small></div>`;
}

export function corrosionCostPanelMarkup(state, selection, prices, itemCost, titleId, options) {
  return `<header data-craft-cost-drag title="${escapeHtml(t("Drag to move"))}"><h3 id="${titleId}">${t("Corrosion cost")}</h3><button type="button" class="craft-cost-close" data-craft-cost-close aria-label="${escapeHtml(t("Close corrosion cost"))}">✕</button></header>`
    + `<div class="craft-cost-content" data-craft-cost-content aria-live="polite">${corrosionCostBodyMarkup(state, selection, prices, itemCost, options)}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The dialog hook

/**
 * Adds the Corrosion cost button and box to a dialog (#equipment-crafter with #equipment-crafter-body, or #inventory-item-dialog
 * with #inventory-item-body). The button shows only while the body holds a legendary. Returns null without the dialog.
 */
export function installLegendaryCorrosionPanel(doc = globalThis.document, { dialogId = "equipment-crafter", bodyId = "equipment-crafter-body", storage } = {}) {
  const dialog = doc?.getElementById?.(dialogId);
  const header = dialog?.querySelector(":scope > header");
  const body = doc?.getElementById?.(bodyId);
  if (!dialog || !header || !body || dialog.querySelector("[data-corrosion-cost-toggle]")) return null;
  const store = createPriceStore(storage === undefined ? defaultStorage() : storage);
  const costs = createItemCostStore(storage === undefined ? defaultStorage() : storage);
  const panelId = `corrosion-cost-panel-${dialogId}`, titleId = `corrosion-cost-title-${dialogId}`;
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "craft-cost-toggle corrosion-cost-toggle";
  button.dataset.corrosionCostToggle = "";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", panelId);
  const close = header.querySelector("[data-close-equipment-craft],[data-close-inventory-item]");
  const craftToggle = header.querySelector("[data-craft-cost-toggle]");
  header.insertBefore(button, craftToggle || close || null);
  const panel = doc.createElement("section");
  panel.id = panelId;
  panel.className = "craft-cost-box corrosion-cost-box";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", titleId);
  panel.tabIndex = -1;
  dialog.appendChild(panel);
  const view = doc.defaultView || globalThis.window;
  const { place } = movableBox(panel, dialog, view);

  let selection = { lines: [], baseIndex: null };
  let itemId = null;
  let timer = null;
  const label = () => { button.textContent = t("Corrosion cost"); };
  label();
  const showButton = () => { button.hidden = !body.querySelector("[data-legendary-item-id]"); if (button.hidden) hide({ focus: false }); };
  onLanguageChange?.(() => { label(); if (!panel.hidden) render(true); });

  function render(full) {
    const state = readLegendaryDialogState(body);
    if (state && state.id !== itemId) { itemId = state.id; selection = initialSelection(state); }
    const prices = store.get();
    const itemCost = state ? costs.get(state.id) : null;
    const content = panel.querySelector?.("[data-craft-cost-content]");
    const detailsOpen = Boolean(panel.querySelector?.("[data-craft-cost-details]")?.open);
    const typing = doc.activeElement?.closest?.("[data-craft-price],[data-corrosion-item-cost]") && panel.contains(doc.activeElement);
    if (!content || full || !typing) {
      if (!content) panel.innerHTML = corrosionCostPanelMarkup(state, selection, prices, itemCost, titleId, { detailsOpen });
      else content.innerHTML = corrosionCostBodyMarkup(state, selection, prices, itemCost, { detailsOpen });
    } else {
      // A price is being typed: rebuild only the result so the input keeps its focus.
      const slot = panel.querySelector("[data-corrosion-result]");
      if (slot) slot.innerHTML = resultMarkup(state, selectionResult(state, selection, prices, itemCost));
    }
    place();
  }
  const schedule = (delay = 0) => {
    if (panel.hidden) return;
    clearTimeout(timer);
    timer = setTimeout(() => render(false), typeof delay === "number" ? delay : 0);
  };
  const open = () => {
    const state = readLegendaryDialogState(body);
    itemId = state?.id ?? null;
    selection = state ? initialSelection(state) : selection;
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.classList.add("active");
    panel.innerHTML = "";
    render(true);
    panel.querySelector("[data-craft-cost-close]")?.focus?.({ preventScroll: true });
  };
  function hide({ focus = true } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.classList.remove("active");
    if (focus) button.focus?.({ preventScroll: true });
  }
  button.addEventListener("click", () => (panel.hidden ? open() : hide()));
  const reselect = (next, focusSelector) => {
    selection = next;
    render(true);
    if (focusSelector) panel.querySelector?.(focusSelector)?.focus?.({ preventScroll: true });
  };
  panel.addEventListener("click", (event) => {
    const target = event.target;
    if (target?.closest?.("[data-craft-cost-close]")) { hide(); return; }
    const line = target?.closest?.("[data-corrosion-line]");
    if (line && !line.disabled && line.getAttribute?.("aria-disabled") !== "true") {
      const index = Number(line.dataset.corrosionLine);
      const lines = selection.lines.includes(index) ? selection.lines.filter((entry) => entry !== index) : [...selection.lines, index];
      reselect({ ...selection, lines }, `[data-corrosion-line="${index}"]`);
    }
  });
  // The base affix select (app.js's searchable popover dispatches input and change on it; a keyboard pick only change).
  const pickBase = (select) => {
    if (select.disabled) return;
    const index = /^\d+$/.test(select.value) ? Number(select.value) : null;
    if (index === selection.baseIndex) return;
    reselect({ ...selection, baseIndex: index }, "[data-corrosion-base-select]");
  };
  panel.addEventListener("change", (event) => { const select = event.target?.closest?.("[data-corrosion-base-select]"); if (select) pickBase(select); });
  panel.addEventListener("input", (event) => {
    const select = event.target?.closest?.("[data-corrosion-base-select]");
    if (select) { pickBase(select); return; }
    const price = event.target?.closest?.("[data-craft-price]");
    if (price) { store.set(price.dataset.craftPrice, price.value); schedule(120); return; }
    const cost = event.target?.closest?.("[data-corrosion-item-cost]");
    if (cost && itemId) { costs.set(itemId, cost.value); schedule(120); }
  });
  dialog.addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.defaultPrevented && !panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("cancel", (event) => { if (!panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("close", () => hide({ focus: false }));
  for (const type of ["input", "change", "click"]) body.addEventListener(type, () => schedule());
  const Observer = view?.MutationObserver || globalThis.MutationObserver;
  if (Observer) {
    new Observer(() => { showButton(); schedule(); }).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    new Observer(() => { if (!dialog.open) hide({ focus: false }); else { showButton(); schedule(); } }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  showButton();
  return { open, hide, render, panel, button, selection: () => selection };
}

// Hero Memory Craft cost box (user request 2026-12-03): a "Craft cost" button in the Hero Memory dialog's header while it shows the
// Craft Memory / Edit Memory form for an Epic or Ultimate draft opens a movable box on top of the dialog, in the gear Craft cost
// box's look and shell (src/craft-cost-panel.js movableBox, its price store and CSS). Left: the memory (icon, name, rarity, the
// enhancement target select), its fixed affixes muted ("from the base memory": fixed affixes are not craftable), its random affixes
// with tier chips and select toggles. Right: the average total, the materials table (the base memory's price first, remembered per
// type and rarity; Memory Scrap and Memory Thread - Epic in the craft box's price store), the steps and a collapsed Details.
// Figures from the pure src/memory-crafting-cost.js. Display only: no planner calculation, stored state or build code reads it.
//
// app.js hands the draft through getDraft() -> { draft, icon } | null (null on the inventory view).

import { MEMORY_ENHANCE, MEMORY_MATERIALS, MEMORY_RECONSTRUCT, MEMORY_SCRAP, MEMORY_THREAD_EPIC } from "./data/heroes/memory-crafting-ss14.js";
import { allowedTiers, enhancementTargets, memoryCostCovers, memoryCraftingCostPlan, poolWeight, rowChance } from "./memory-crafting-cost.js";
import { affixShortDisplay, createPriceStore, movableBox } from "./craft-cost-panel.js";
import { craftingMaterialIcon } from "./data/gear/crafting-material-icons.js";
import { normalizePercentageText } from "./percentage-text.js";
import { heroMemoryTierAffixesSs13 } from "./data/heroes/hero-memory-tiers-ss13.js";
import { t, displayGameText, displayGameLine, onLanguageChange } from "./i18n.js";

export const MEMORY_BASE_COST_STORAGE_KEY = "tli-builder:memory-base-cost:v1";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const formatNumber = (value, digits = 1) => (Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—");
const percent = (value) => (Number.isFinite(value) ? `${(100 * value).toFixed(value >= 0.1 ? 1 : value >= 0.01 ? 2 : 3)}%` : "—");
const lineText = (text) => normalizePercentageText(String(text ?? "")).replace(/\s*\n\s*/g, " ");
const RARITY_NAME = { legendary: "Epic", ultimate: "Ultimate" };
const materialName = (id) => t(MEMORY_MATERIALS.find((entry) => entry.id === id)?.name || `#${id}`);
const tierChip = (tier) => `<i class="affix-tier-badge tier-t${escapeHtml(tier)}">T${escapeHtml(tier)}</i>`;

function defaultStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** The base memory's price in FE, remembered per memory type and rarity: { get(key) -> number | null, set(key, value) }. */
export function createBaseCostStore(storage = defaultStorage(), key = MEMORY_BASE_COST_STORAGE_KEY) {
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

export const baseCostKey = (draft) => `${draft?.type || ""}|${draft?.rarity || ""}`;

/** The button shows only for an Epic (stored `legendary`) or Ultimate draft on the Craft / Edit Memory form. */
export const showsMemoryCostButton = (draft) => Boolean(draft) && memoryCostCovers(draft.rarity);

// ---------------------------------------------------------------------------------------------------------------------------------
// Draft -> rows and the calculator's memory

/** The draft's random rows: { index, family, tier, allowed, text }; an empty slot has no family. */
export function randomRows(draft) {
  const tiers = allowedTiers(draft?.rarity);
  return [0, 1].map((index) => {
    const family = draft?.randomAffixes?.[index] || "";
    const tier = Number(draft?.randomTiers?.[index] ?? 0);
    return { index, family, tier, allowed: Boolean(family) && tiers.includes(tier) };
  });
}

/** The opening selection: every random slot holding an affix at a tier the rarity rolls. */
export const initialSelection = (draft) => randomRows(draft).filter((row) => row.allowed).map((row) => row.index);

export function planFor(draft, selection, targetLevel, prices, baseMemoryCost) {
  const chosen = new Set(selection || []);
  const targets = randomRows(draft).filter((row) => row.allowed && chosen.has(row.index)).map((row) => ({ family: row.family, tier: row.tier, label: row.family }));
  return memoryCraftingCostPlan({ type: draft?.type, rarity: draft?.rarity, targetLevel, targets }, { prices, baseMemoryCost });
}

export const defaultTargetLevel = (draft) => enhancementTargets(draft?.rarity).at(-1) ?? 40;

// ---------------------------------------------------------------------------------------------------------------------------------
// Markup

// The random family's text at a tier: the tier list holds each family T0, T1, T2, T3 in a row, its T0 text the family label.
const TIER_TEXT = (() => {
  const map = new Map();
  let family = null;
  for (const entry of heroMemoryTierAffixesSs13) {
    if (entry.kind !== "Random Affix") continue;
    if (entry.tier === 0) family = `${entry.type}|${entry.effect}`;
    if (family) map.set(`${family}|${entry.tier}`, entry.effect);
  }
  return map;
})();
export const randomTierText = (type, family, tier) => TIER_TEXT.get(`${type}|${family}|${tier}`) || family;

function shortFamily(text) {
  return lineText(String(text || "").split(" · ")[0]).replace(/^[+-]?\(?[\d.–-]+\)?%?\s*/, "");
}
/** The family's short name as shown: English as shortFamily; in Chinese the line's game text without its numbers (affixShortDisplay). */
function familyName(text) {
  const english = shortFamily(text);
  const shown = affixShortDisplay(lineText(String(text || "").split(" · ")[0]));
  return /[㐀-鿿]/.test(shown) ? shown : english;
}

function itemMarkup(draft, icon, selection, targetLevel) {
  const name = displayGameText("memory", draft.type);
  const rarity = t(RARITY_NAME[draft.rarity] || draft.rarity);
  const targets = enhancementTargets(draft.rarity);
  const options = [40, 50].map((level) => `<option value="${level}"${level === targetLevel ? " selected" : ""}${targets.includes(level) ? "" : " disabled"}>Lv ${level}</option>`).join("");
  const head = `<div class="craft-cost-item-head memory-cost-head" data-memory-cost-head>${icon ? `<img class="memory-cost-icon" src="${escapeHtml(icon)}" alt="" width="40" height="40" decoding="async">` : ""}<div><strong>${escapeHtml(name)}</strong><small class="memory-rarity-${escapeHtml(draft.rarity)}">${escapeHtml(rarity)} · ${escapeHtml(t("HERO MEMORY"))}</small></div></div>`;
  const level = `<label class="memory-cost-target"><span>${t("Enhancement target")}</span><select data-memory-cost-level data-native-select aria-label="${escapeHtml(t("Enhancement target"))}">${options}</select></label>`;
  const fixed = (draft.fixedAffixes || []).filter(Boolean).map((text, index) => `<li class="craft-cost-affix not-craftable memory-cost-fixed">${tierChip(draft.fixedTiers?.[index] ?? 1)}<span class="craft-cost-affix-text">${escapeHtml(displayGameLine("affix", lineText(text)))}</span></li>`).join("");
  const fixedGroup = `<div class="craft-cost-group"><h4>${t("Fixed Affixes")}</h4>${fixed ? `<ul>${fixed}</ul>` : ""}<small class="craft-cost-plain">${t("From the base memory (not craftable)")}</small></div>`;
  const chosen = new Set(selection);
  const rows = randomRows(draft).map((row) => {
    if (!row.family) return `<li class="craft-cost-affix not-craftable" data-memory-cost-row="${row.index}"><span class="craft-cost-affix-text">${t("Empty")}</span></li>`;
    const on = row.allowed && chosen.has(row.index);
    const reason = row.allowed ? "" : t("Epic memories roll T1 at best");
    return `<li class="craft-cost-affix${on ? " selected" : ""}${row.allowed ? "" : " not-craftable"}" data-memory-cost-row="${row.index}">${tierChip(row.tier)}<span class="craft-cost-affix-text">${escapeHtml(displayGameLine("affix", lineText(randomTierText(draft.type, row.family, row.tier))))}${row.allowed && allowedTiers(draft.rarity).some((tier) => tier < row.tier) ? ` <small class="craft-cost-plain">${t("or better")}</small>` : ""}</span>`
      + `<button type="button" class="craft-cost-select" role="checkbox" aria-checked="${on}" data-memory-cost-select="${row.index}"${row.allowed ? "" : ` disabled title="${escapeHtml(reason)}"`} aria-label="${escapeHtml(`${t("Select")} ${row.family}`)}"></button></li>`;
  }).join("");
  const randomGroup = `<div class="craft-cost-group"><h4>${t("Random Affixes")}</h4><ul>${rows}</ul></div>`;
  return `<section class="craft-cost-item memory-cost-item" data-craft-cost-item>${head}${level}${fixedGroup}${randomGroup}</section>`;
}

const materialCell = (id) => {
  const icon = craftingMaterialIcon(id);
  const name = escapeHtml(materialName(id));
  return icon ? `<span class="craft-cost-material"><img class="craft-cost-material-icon" src="${escapeHtml(icon)}" alt="" width="20" height="20" decoding="async"><span>${name}</span></span>` : name;
};

function materialsMarkup(draft, plan, prices, baseCost) {
  const row = (id) => {
    const quantity = plan.materials[id];
    const each = prices[String(id)];
    const sub = Number.isFinite(Number(each)) && each !== "" && each != null ? quantity * Number(each) : 0;
    return `<tr data-memory-material="${id}"><th scope="row">${materialCell(id)}</th><td class="craft-cost-qty">${formatNumber(quantity)}</td>`
      + `<td><input type="number" min="0" step="any" inputmode="decimal" data-craft-price="${id}" value="${each ?? ""}" placeholder="0" aria-label="${escapeHtml(t("Price in FE"))}: ${escapeHtml(materialName(id))}"></td><td class="craft-cost-sub">${formatNumber(sub)}</td></tr>`;
  };
  const baseRow = `<tr data-memory-base-row><th scope="row"><span class="craft-cost-material"><span>${t("Base memory cost (FE)")}</span></span></th><td class="craft-cost-qty">1</td>`
    + `<td><input type="number" min="0" step="any" inputmode="decimal" data-memory-base-cost value="${baseCost ?? ""}" placeholder="0" aria-label="${escapeHtml(t("Base memory cost (FE)"))}"></td><td class="craft-cost-sub">${formatNumber(plan.baseMemoryCost)}</td></tr>`;
  return `<table class="craft-cost-materials"><thead><tr><th scope="col">${t("Material")}</th><th scope="col">${t("Avg. needed")}</th><th scope="col">${t("FE each")}</th><th scope="col">FE</th></tr></thead>`
    + `<tbody>${baseRow}${row(MEMORY_SCRAP)}${row(MEMORY_THREAD_EPIC)}</tbody><tfoot><tr><th scope="row" colspan="3">${t("Total")}</th><td class="craft-cost-sub" data-memory-cost-table-total>${formatNumber(plan.totals.fe)}</td></tr></tfoot></table>`;
}

const triesText = (value) => (value >= 100 ? formatNumber(value, 0) : formatNumber(value, 1));

function stepsMarkup(plan) {
  const target = (entry) => `<span class="craft-cost-step-pair">${tierChip(entry.tier)} ${escapeHtml(familyName(entry.family))}</span>`;
  const lines = plan.steps.map((step, index) => {
    let where, what, tries = "";
    if (step.kind === "enhance") {
      where = t("Enhance to Lv {level}", { level: step.to });
      what = `${formatNumber(step.scrap, 0)} ${escapeHtml(materialName(MEMORY_SCRAP))} · ${formatNumber(step.thread, 0)} ${escapeHtml(materialName(MEMORY_THREAD_EPIC))}`;
    } else if (step.kind === "reconstruct") {
      where = t("Reconstruct"); what = target(step.targets[0]); tries = `~${triesText(step.tries)} ${t("tries")}`;
    } else if (step.kind === "either") {
      where = t("Reconstruct"); what = `${step.targets.map(target).join(` <span class="craft-cost-step-or">${t("or")}</span> `)}, ${escapeHtml(t("whichever lands first"))}`; tries = `~${triesText(step.tries)} ${t("tries")}`;
    } else {
      where = t("Reconstruct the other slot"); what = escapeHtml(t("the remaining target")); tries = `~${triesText(step.tries)} ${t("tries")}`;
    }
    return `<li class="craft-cost-step" data-memory-step="${step.kind}"><span class="craft-cost-step-n">${index + 1}</span><span class="craft-cost-step-where">${escapeHtml(where)}</span><span class="craft-cost-step-target">${what}</span>${tries ? `<span class="craft-cost-step-tries">${tries}</span>` : ""}</li>`;
  }).join("");
  return `<ol class="craft-cost-steps">${lines}</ol>`;
}

// The enhance table in one line: Memory Scraps per level by band, and the Memory Thread steps.
function enhanceTableText(table) {
  const parts = [];
  let band = null;
  table.steps.forEach((step, index) => {
    const from = table.startLevel + index;
    if (Array.isArray(step)) { parts.push(`Lv ${from} → ${from + 1}: ${step[0]} + ${step[1]}`); band = null; return; }
    if (band && band.scrap === step) { band.to = from + 1; return; }
    band = { from, to: from + 1, scrap: step };
    parts.push(band);
  });
  const text = parts.map((part) => (typeof part === "string" ? part : `Lv ${part.from}–${part.to}: ${part.scrap} ${t("per level")}`)).join(" · ");
  return `${t("Enhance table")} (${materialName(MEMORY_SCRAP)} + ${materialName(MEMORY_THREAD_EPIC)}): ${text}`;
}

export function detailsMarkup(draft, plan, { open = false } = {}) {
  const rarity = draft.rarity;
  const table = MEMORY_ENHANCE[rarity];
  const cost = MEMORY_RECONSTRUCT[rarity].cost;
  const tiers = allowedTiers(rarity);
  const chances = plan?.targets?.map((entry) => `<li>${tierChip(entry.tier)} ${escapeHtml(familyName(entry.family))}: ${tiers.filter((tier) => tier <= entry.tier).map((tier) => `T${tier} ${percent(rowChance(entry.weightClass, tier, rarity))}`).join(" + ")} = ${percent(entry.chance)} ${t("per try")}</li>`).join("") || "";
  return `<details class="craft-cost-details" data-craft-cost-details${open ? " open" : ""}><summary><span aria-hidden="true">ⓘ</span> ${t("Details")}</summary>`
    + (chances ? `<ul>${chances}</ul>` : "")
    + `<p>${escapeHtml(t("Enhancement from Lv {from} (a dropped memory's starting level is not known; the table starts at Lv {from}) to the target: the game's enhance table, per level. Random Affix slots open at Lv 20 and Lv 40, Trait Level +1 at {trait}.", { from: table.startLevel, trait: table.traitLevelAt.map((level) => `Lv ${level}`).join(" / ") }))}</p>`
    + `<p data-memory-enhance-table>${escapeHtml(enhanceTableText(table))}</p>`
    + `<p>${escapeHtml(t("One Memory Reconstruction: {scrap} Memory Scrap + {thread} Memory Thread - Epic. It draws one affix and tier from every row the rarity rolls at item level 86+ ({tiers}), by the rows' weights (light families 1000 / 2000 / 3000 / 4000, others 2167 / 4333 / 6500 / 8667 for T0 / T1 / T2 / T3; total {total}); the memory's own affixes stay in the pool. Observed on the game's Affix Details screen (Epic).", { scrap: cost[MEMORY_SCRAP], thread: cost[MEMORY_THREAD_EPIC], tiers: tiers.map((tier) => `T${tier}`).join(" / "), total: formatNumber(poolWeight(rarity), 0) }))}</p>`
    + (rarity === "ultimate" ? `<p>${escapeHtml(t("Ultimate adds the T0 rows to the same pool: the reroll table lists T0 on Ultimate only; pooled with the others is observed (user screenshots 2026-12-03: an Ultimate memory's Affix Details shows the same pool with T0 included, total 686,676)."))}</p>` : "")
    + `<p>${escapeHtml(t("Method: keep whichever wanted affix lands first, then reconstruct the other slot for the remaining one. Each slot's first roll when it opens (Lv 20, Lv 40) is counted as a free try (inferred). Item level 86+ assumed (the crafter has no item level)."))}</p></details>`;
}

const MESSAGES = {
  tier: "Epic memories roll T1 at best.",
  same: "The two random slots cannot hold the same affix.",
};

function hintsMarkup(plan) {
  const hints = [];
  if (plan.baseMissing) hints.push(t("Enter the base memory's price"));
  if (plan.unpriced.length) hints.push(`${t("No price yet, counted as 0 FE")}: ${plan.unpriced.map(materialName).join(", ")}`);
  return hints.map((hint) => `<p class="craft-cost-hint">${escapeHtml(hint)}</p>`).join("");
}

/** The box's content: memory on the left, cost on the right. */
export function memoryCostBodyMarkup(view, selection, targetLevel, prices, baseCost, { detailsOpen = false } = {}) {
  const draft = view?.draft;
  if (!showsMemoryCostButton(draft)) return `<div class="craft-cost-left" data-craft-cost-left></div><div class="craft-cost-right" data-craft-cost-right><p class="craft-cost-message">${t("Craft cost covers Epic and Ultimate memories.")}</p></div>`;
  const plan = planFor(draft, selection, targetLevel, prices, baseCost);
  const left = `<div class="craft-cost-left" data-craft-cost-left>${itemMarkup(draft, view.icon, selection, plan.targetLevel ?? targetLevel)}</div>`;
  if (!plan.ok) return `${left}<div class="craft-cost-right" data-craft-cost-right><p class="craft-cost-message">${escapeHtml(t(MESSAGES[plan.message] || "Not craftable with these affixes."))}</p></div>`;
  const right = `<div class="craft-cost-headline"><span>${t("Average cost")}</span><strong class="craft-cost-fe" data-memory-cost-total>${formatNumber(plan.totals.fe)} <small>FE</small></strong>`
    + `<small class="craft-cost-plain">${t("Reconstructs")}: ~${triesText(plan.reconstruct.total)}</small></div>`
    + `<section class="craft-cost-section"><h4>${t("Materials (average)")}</h4>${materialsMarkup(draft, plan, prices, baseCost)}<div data-memory-cost-hints>${hintsMarkup(plan)}</div></section>`
    + `<section class="craft-cost-section" data-memory-cost-steps><h4>${t("Steps")}</h4>${stepsMarkup(plan)}</section>`
    + detailsMarkup(draft, plan, { open: detailsOpen });
  return `${left}<div class="craft-cost-right" data-craft-cost-right><div data-memory-cost-result>${right}</div><small class="craft-cost-caption">${t("Prices are remembered in this browser")}</small></div>`;
}

export function memoryCostPanelMarkup(view, selection, targetLevel, prices, baseCost, options) {
  return `<header data-craft-cost-drag title="${escapeHtml(t("Drag to move"))}"><h3 id="memory-cost-title">${t("Craft cost")}</h3><button type="button" class="craft-cost-close" data-craft-cost-close aria-label="${escapeHtml(t("Close craft cost"))}">✕</button></header>`
    + `<div class="craft-cost-content" data-craft-cost-content aria-live="polite">${memoryCostBodyMarkup(view, selection, targetLevel, prices, baseCost, options)}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The dialog hook

const draftSignature = (draft) => JSON.stringify([draft?.type, draft?.rarity, draft?.randomAffixes, draft?.randomTiers]);

/**
 * Adds the Craft cost button and box to the Hero Memory dialog (#hero-memory-selector). getDraft() -> { draft, icon } | null.
 * Returns null without the dialog.
 */
export function installHeroMemoryCostPanel(doc = globalThis.document, { getDraft, storage } = {}) {
  const dialog = doc?.getElementById?.("hero-memory-selector");
  const header = dialog?.querySelector(":scope > header");
  const body = doc?.getElementById?.("hero-memory-content");
  if (!dialog || !header || !body || typeof getDraft !== "function" || dialog.querySelector("[data-memory-cost-toggle]")) return null;
  const store = createPriceStore(storage === undefined ? defaultStorage() : storage);
  const baseCosts = createBaseCostStore(storage === undefined ? defaultStorage() : storage);
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "craft-cost-toggle memory-cost-toggle";
  button.dataset.memoryCostToggle = "";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "memory-cost-panel");
  header.insertBefore(button, header.querySelector("[data-close-hero-memory]") || null);
  const panel = doc.createElement("section");
  panel.id = "memory-cost-panel";
  panel.className = "craft-cost-box memory-cost-box";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "memory-cost-title");
  panel.tabIndex = -1;
  dialog.appendChild(panel);
  const view = doc.defaultView || globalThis.window;
  const { place } = movableBox(panel, dialog, view);

  let selection = [];
  let targetLevel = 50;
  let signature = null;
  let timer = null;
  const current = () => { try { return getDraft() || null; } catch { return null; } };
  const label = () => { button.textContent = t("Craft cost"); };
  label();
  const showButton = () => { button.hidden = !showsMemoryCostButton(current()?.draft); if (button.hidden) hide({ focus: false }); };
  onLanguageChange?.(() => { label(); if (!panel.hidden) render(true); });

  const sync = (state) => {
    const next = draftSignature(state?.draft);
    if (next !== signature) {
      signature = next;
      selection = initialSelection(state?.draft);
      if (!enhancementTargets(state?.draft?.rarity).includes(targetLevel)) targetLevel = defaultTargetLevel(state?.draft);
    }
  };
  function render(full) {
    const state = current();
    sync(state);
    const prices = store.get();
    const baseCost = state?.draft ? baseCosts.get(baseCostKey(state.draft)) : null;
    const content = panel.querySelector?.("[data-craft-cost-content]");
    const detailsOpen = Boolean(panel.querySelector?.("[data-craft-cost-details]")?.open);
    const typing = doc.activeElement?.closest?.("[data-craft-price],[data-memory-base-cost]") && panel.contains(doc.activeElement);
    if (!content) panel.innerHTML = memoryCostPanelMarkup(state, selection, targetLevel, prices, baseCost, { detailsOpen });
    else if (full || !typing) content.innerHTML = memoryCostBodyMarkup(state, selection, targetLevel, prices, baseCost, { detailsOpen });
    else {
      // A price is being typed: update the figures only, so the input keeps its focus.
      const plan = planFor(state.draft, selection, targetLevel, prices, baseCost);
      if (plan.ok) {
        const total = panel.querySelector("[data-memory-cost-total]");
        if (total) total.innerHTML = `${formatNumber(plan.totals.fe)} <small>FE</small>`;
        const tableTotal = panel.querySelector("[data-memory-cost-table-total]");
        if (tableTotal) tableTotal.textContent = formatNumber(plan.totals.fe);
        for (const row of panel.querySelectorAll("[data-memory-material]")) {
          const id = Number(row.dataset.memoryMaterial), each = prices[String(id)];
          const sub = row.querySelector(".craft-cost-sub");
          if (sub) sub.textContent = formatNumber(Number.isFinite(Number(each)) && each != null ? plan.materials[id] * Number(each) : 0);
        }
        const hints = panel.querySelector("[data-memory-cost-hints]");
        if (hints) hints.innerHTML = hintsMarkup(plan);
        const baseSub = panel.querySelector("[data-memory-base-row] .craft-cost-sub");
        if (baseSub) baseSub.textContent = formatNumber(plan.baseMemoryCost);
      }
    }
    place();
  }
  const schedule = (delay = 0) => {
    if (panel.hidden) return;
    clearTimeout(timer);
    timer = setTimeout(() => render(false), delay);
  };
  const open = () => {
    signature = null;
    targetLevel = defaultTargetLevel(current()?.draft);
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
  panel.addEventListener("click", (event) => {
    const target = event.target;
    if (target?.closest?.("[data-craft-cost-close]")) { hide(); return; }
    const toggle = target?.closest?.("[data-memory-cost-select]");
    if (toggle && !toggle.disabled) {
      const index = Number(toggle.dataset.memoryCostSelect);
      selection = selection.includes(index) ? selection.filter((entry) => entry !== index) : [...selection, index].sort();
      render(true);
      panel.querySelector?.(`[data-memory-cost-select="${index}"]`)?.focus?.({ preventScroll: true });
    }
  });
  panel.addEventListener("change", (event) => {
    const select = event.target?.closest?.("[data-memory-cost-level]");
    if (select) { targetLevel = Number(select.value); render(true); panel.querySelector?.("[data-memory-cost-level]")?.focus?.({ preventScroll: true }); }
  });
  panel.addEventListener("input", (event) => {
    const price = event.target?.closest?.("[data-craft-price]");
    if (price) { store.set(price.dataset.craftPrice, price.value); schedule(120); return; }
    const base = event.target?.closest?.("[data-memory-base-cost]");
    const draft = current()?.draft;
    if (base && draft) { baseCosts.set(baseCostKey(draft), base.value); schedule(120); }
  });
  dialog.addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.defaultPrevented && !panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("cancel", (event) => { if (!panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("close", () => hide({ focus: false }));
  for (const type of ["input", "change", "click"]) body.addEventListener(type, () => setTimeout(() => { showButton(); schedule(); }, 0));
  const Observer = view?.MutationObserver || globalThis.MutationObserver;
  if (Observer) {
    new Observer(() => { showButton(); schedule(); }).observe(body, { childList: true, subtree: true });
    new Observer(() => { if (!dialog.open) hide({ focus: false }); else { showButton(); schedule(); } }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  showButton();
  return { open, hide, render, panel, button, selection: () => selection };
}

// Craft cost box for the Craft gear dialog (user-approved design 2026-12-03; redesigned 2026-12-03 like the game's craft screen). A
// "Craft cost" button in the dialog header opens a separate box ON TOP of the Craft dialog, about 960 px wide (at most 90% of the
// window wide and 85% high), centred over it and movable by its header (drag; kept fully on screen; the position kept for the page
// session). Two columns: on the left the item (its art on the rarity background as the workshop preview draws it, name, "Item Level
// | Slot", the Pre-fix / Suffix rows with select toggles), on the right the cost (headline, materials, steps, details), scrolling on
// its own. Before the redesign, top to bottom: the item as the game's craft screen shows it (name, "Item Level: N | Slot: <type>", the
// "Pre-fix (n/3)" and "Suffix (n/3)" groups, one row per affix with its tier chip and a round select toggle; user request
// 2026-12-03), "Select all" / "Clear", the average cost in Flame Elementium (FE; the plain method one muted line when it differs),
// the materials the plan uses on average with an FE-each price input per non-FE material (FE is the game's currency, always 1: no
// input) and the row's FE, then one short line per step. The detail (per-attempt odds, 90% attempts, per-step FE, the provisional
// notes) sits in one collapsed "Details" disclosure. Prices are kept per viewer in localStorage, over defaults
// (DEFAULT_CRAFT_PRICES: the user's Precious / Matchless Ember prices).
//
// Selection (per box session, not stored; default all): with all selected (or "Select all"), the optimiser plans the selected
// affixes in its best order, pool blocking included. "Clear", then clicks, builds an ordered selection: the numbers on the rows are
// the order the plan works in (src/crafting-cost.js option `order`; a target that lands early is kept), and a muted line names the
// optimal order's cost when it is lower. Deselecting rows from the full selection keeps the rest unordered (best order). Unselected
// affixes are not wanted: the plan may use their slots and keep any affix there as a blocker.
// Figures from the pure calculator src/crafting-cost.js (craftingCostPlan). Display only: no planner calculation, stored state or
// build code reads this.
//
// Layers: pure (dialog state -> calculator item, the markup, the box placement, the price store with an injected storage), a thin
// DOM reader of the dialog's data-craft-* controls (the same ones app.js currentCraftPreview reads), and install() with its own
// listeners. The box is a non-modal child of the modal #equipment-crafter (so it stays out of the inert page and the dialog stays
// usable), drawn position: fixed beside it; #equipment-crafter-body, which renderEquipmentCrafter replaces wholesale, never holds
// it. Research note: research/gear-crafting-costs-2026-12-03.md (§0 the odds, settled tier first, §10 the stored item fields).

import { craftingCostPlan, FLAME_ELEMENTIUM, handsForBase } from "./crafting-cost.js";
import { CRAFTING_SS14 } from "./data/gear/crafting-ss14.js";
import { craftAffixesSs13 } from "./data/gear/craft-affixes-ss13.generated.js";
import { craftingMaterialIcon } from "./data/gear/crafting-material-icons.js";
import { t, displayGameText, displayGameLine, displayGameTemplate, onLanguageChange } from "./i18n.js";
import { toPagePx } from "./page-scale.js";

export const CRAFT_PRICES_STORAGE_KEY = "tli-builder:craft-prices:v1";

const SLOTS = [0, 1, 2, 3, 4, 5];
const SIDE_OF = (index) => (index < 3 ? "prefix" : "suffix");
const MATERIAL_BY_ID = new Map(CRAFTING_SS14.materials.map((material) => [material.id, material]));
const LIBRARY_LABELS = { "Basic Affix": "Basic Affix", "Advanced Affix": "Advanced Affix", "Ultimate Affix": "Ultimate Affix" };

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const materialName = (id) => {
  const name = MATERIAL_BY_ID.get(Number(id))?.name || `#${id}`;
  // The material names are item_base rows the game text table's item kind does not hold: the UI table carries them (src/i18n-strings.js).
  const shown = displayGameText("item", name);
  return shown !== name ? shown : t(name);
};
const formatNumber = (value, digits = 1) => (Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—");
const tierLabel = (tier) => `T${tier}`;

// ---------------------------------------------------------------------------------------------------------------------------------
// Dialog state -> calculator item (research note §10)

/**
 * The calculator's item from the dialog's state. state: { mode: "rare" | "vorax" | "legendary", base, itemLevel, familyIds[6],
 * tierIds[6], legendary[6], baseAffixCount, corroded }. Returns null for the Craft Legendary dialog (nothing to craft there).
 */
export function craftCostItem(state) {
  if (!state || state.mode === "legendary" || !state.base) return null;
  const familyIds = SLOTS.map((index) => String(state.familyIds?.[index] || ""));
  const legendary = SLOTS.map((index) => Boolean(state.legendary?.[index]));
  const tierIds = SLOTS.map((index) => (legendary[index] ? "L" : String(state.tierIds?.[index] || "")));
  const itemLevel = Math.max(1, Math.min(100, Math.round(Number(state.itemLevel) || 100)));
  return {
    rarity: state.mode === "vorax" ? "vorax" : "rare",
    base: state.base,
    name: state.baseName || "",
    slot: state.slot || "",
    itemLevel,
    craftAffixFamilyIds: familyIds,
    craftAffixTierIds: tierIds,
    craftAffixLegendary: legendary,
    baseAffixModifiers: Array.from({ length: Math.max(0, Number(state.baseAffixCount) || 0) }, (_, index) => `base affix ${index + 1}`),
    corrosionModifiers: state.corroded ? ["corrosion"] : [],
    art: state.art || null,
  };
}

/** Reads the dialog body's controls (#equipment-crafter-body) into the state craftCostItem takes. */
export function readCraftDialogState(body) {
  const type = body?.querySelector?.("[data-craft-type]");
  if (!type) return { mode: "legendary" };
  const mode = body.querySelector("[data-toggle-vorax-legendary]") ? "vorax" : "rare";
  const value = (selector) => body.querySelector(selector)?.value || "";
  const corrosion = body.querySelector("[data-craft-corrosion]");
  const baseOption = body.querySelector("[data-craft-base]")?.selectedOptions?.[0];
  return {
    mode,
    base: type.value,
    baseName: String(baseOption?.textContent || "").replace(/^Lv\s*\d+\s*·\s*/, "").trim(),
    slot: type.selectedOptions?.[0]?.dataset?.slot || "",
    itemLevel: Number(value("[data-craft-level]")) || 100,
    familyIds: SLOTS.map((index) => value(`[data-craft-affix-family="${index}"]`)),
    tierIds: SLOTS.map((index) => value(`[data-craft-affix-tier="${index}"]`)),
    legendary: SLOTS.map((index) => body.querySelector(`[data-toggle-vorax-legendary="${index}"]`)?.dataset.legendaryActive === "true"),
    baseAffixCount: [...body.querySelectorAll("[data-craft-base-affix]")].filter((select) => select.value).length,
    corroded: Boolean(corrosion && corrosion.value && corrosion.value !== "-1"),
    // The workshop preview's art and rarity classes (the item card the dialog draws), reused for the box's item picture.
    art: craftPreviewArt(body),
  };
}

/** The workshop preview's item art: { src, classes } (the preview card's rarity classes), or null. */
function craftPreviewArt(body) {
  const card = body?.querySelector?.("#crafted-equipment-preview .equipment-preview");
  const src = card?.querySelector?.("img")?.getAttribute?.("src");
  if (!card || !src) return null;
  const classes = String(card.className || "").split(/\s+/).filter((name) => /^(rarity-[\w-]+|six-affix|priceless-item|item-level-100)$/.test(name));
  return { src, classes };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Prices, remembered per viewer

function defaultStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

// Default prices in FE (the user's market prices, 2026-12-03): Precious Ember 0.026, Matchless Ember 0.22. Other materials start blank
// (unpriced) until the viewer enters a price. A saved price wins over a default; clearing a defaulted price is remembered (stored as
// null), so the default does not come back on the next open.
export const DEFAULT_CRAFT_PRICES = Object.freeze({ 200028: 0.026, 200029: 0.22 });

/**
 * Material prices in FE, { [id]: number }: the defaults overlaid with the viewer's saved prices. Blank prices are left out (never 0:
 * the calculator tells unpriced from free).
 */
export function createPriceStore(storage = defaultStorage(), key = CRAFT_PRICES_STORAGE_KEY, defaults = DEFAULT_CRAFT_PRICES) {
  let memory = {};
  const valid = (price) => price !== "" && price !== null && price !== undefined && Number.isFinite(Number(price)) && Number(price) >= 0;
  // The stored map: a number per priced material, null for a defaulted material the viewer cleared.
  const clean = (prices) => Object.fromEntries(Object.entries(prices || {})
    .filter(([id, price]) => Number(id) !== FLAME_ELEMENTIUM && (valid(price) || (price === null && String(Number(id)) in defaults)))
    .map(([id, price]) => [String(Number(id)), price === null ? null : Number(price)]));
  const effective = () => Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(defaults).map(([id, price]) => [String(Number(id)), price])), ...memory })
    .filter(([, price]) => price !== null));
  try { const raw = storage?.getItem(key); if (raw) memory = clean(JSON.parse(raw)); } catch { memory = { ...memory }; }
  return {
    get: () => effective(),
    set(id, price) {
      const next = { ...memory };
      const name = String(Number(id));
      if (valid(price)) next[name] = Number(price);
      else if (name in defaults) next[name] = null;
      else delete next[name];
      memory = clean(next);
      try { storage?.setItem(key, JSON.stringify(memory)); } catch { /* storage full or blocked: the prices still work for this page */ }
      return effective();
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The plan and its markup

// ---------------------------------------------------------------------------------------------------------------------------------
// Selection (per box session)

/** All affixes selected, no order: the optimiser's best plan. */
export const selectAll = () => ({ ordered: false, excluded: [], order: [] });
/** Nothing selected: clicks then build an ordered selection. */
export const selectNone = () => ({ ordered: true, excluded: [], order: [] });

/** The slot indexes holding an affix on the item. */
export const presentSlots = (item) => SLOTS.filter((index) => item?.craftAffixFamilyIds?.[index]);

/** Toggles one slot: unordered, it joins or leaves the selection; ordered, it is appended to the order or leaves it. */
export function toggleSelection(selection, index) {
  const current = selection || selectAll();
  if (current.ordered) {
    const order = current.order.includes(index) ? current.order.filter((entry) => entry !== index) : [...current.order, index];
    return { ...current, order };
  }
  const excluded = current.excluded.includes(index) ? current.excluded.filter((entry) => entry !== index) : [...current.excluded, index];
  return { ...current, excluded };
}

/** The selected slots of the item, in order (the picked order when ordered, slot order otherwise). */
export function selectedSlots(item, selection) {
  const present = presentSlots(item);
  const current = selection || selectAll();
  return current.ordered ? current.order.filter((index) => present.includes(index)) : present.filter((index) => !current.excluded.includes(index));
}

/** The calculator's item with only the selected affixes (the rest not wanted: blank) and the order option (ordered selections). */
export function applySelection(item, selection) {
  if (!item) return { item, order: null };
  const chosen = new Set(selectedSlots(item, selection));
  const blank = (list, empty = "") => SLOTS.map((index) => (chosen.has(index) ? list?.[index] ?? empty : empty));
  const order = selection?.ordered ? selectedSlots(item, selection) : null;
  return {
    item: { ...item, craftAffixFamilyIds: blank(item.craftAffixFamilyIds), craftAffixTierIds: blank(item.craftAffixTierIds), craftAffixLegendary: blank(item.craftAffixLegendary, false) },
    order: order && order.length ? order : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The plan and its markup

const resultCache = new Map();
/**
 * The plan for an item at the given prices and selection, or a reason string when there is nothing to cost. Results are cached by
 * their inputs (the box renders often; a large joint plan takes up to about a second).
 */
export function craftCostResult(item, prices = {}, selection = null) {
  if (!item) return { message: t("Craft cost covers non-legendary crafted gear. Choose a rare item type and its affixes.") };
  const { item: chosen, order } = applySelection(item, selection);
  const key = JSON.stringify([chosen, prices, order]);
  let plan = resultCache.get(key);
  if (!plan) {
    plan = craftingCostPlan(chosen, { prices, options: order ? { order } : {} });
    resultCache.set(key, plan);
    if (resultCache.size > 12) resultCache.delete(resultCache.keys().next().value);
  }
  if (!plan.inScope) return { message: t("Craft cost covers non-legendary crafted gear only."), plan };
  if (!plan.targets.length) return { message: presentSlots(item).length ? t("Select affixes to see their crafting cost.") : t("Choose prefixes or suffixes to see their crafting cost."), plan, item, selection };
  return { plan, item, selection };
}

/** The method the box shows: the picked order's plan, else the optimal one when it is feasible, else the plain one, else null. */
export function shownMethod(plan) {
  const { optimised, straightforward, ordered } = plan?.methods || {};
  if (ordered?.feasible && ordered.totals) return ordered;
  if (optimised?.feasible && optimised.totals) return optimised;
  if (straightforward?.feasible && straightforward.totals) return straightforward;
  return null;
}

/** Material ids the shown method uses, FE first (FE has a row but no price input). */
export function planMaterials(plan) {
  const resources = shownMethod(plan)?.totals?.resources || {};
  const ids = Object.keys(resources).map(Number).filter((id) => resources[id] > 0 && id !== FLAME_ELEMENTIUM).sort((a, b) => a - b);
  return (resources[FLAME_ELEMENTIUM] > 0 ? [FLAME_ELEMENTIUM] : []).concat(ids);
}

const tries = (value) => `~${formatNumber(value, value >= 10 ? 0 : 1)}`;
/**
 * A short affix text with its value range: the family's tier template cut to its first clause, "Damage Over Time" shortened to
 * "DoT"; never a raw "#" placeholder. Without a template the label with its placeholders taken out.
 */
export function shortAffixText(template) {
  let text = String(template || "").replace(/^\[[^\]]*\]\s*/, "").split("\n")[0];
  text = text.split(/\.\s/)[0].replace(/\.$/, "");
  if (text.length > 44) text = text.replace(/\s+(when|if|while|for every|against|on|after)\s.*$/i, "");
  text = text.replace(/Damage Over Time/g, "DoT");
  text = text.replace(/[+-]?#%?(\s*-\s*#%?)?\s*/g, "").replace(/\s{2,}/g, " ").trim();
  return text;
}
/**
 * The family's short name for the steps, no numbers (user request 2026-12-03): "Base Trauma Damage", "Reaping Recovery Speed",
 * "Ailment Damage Enhancement", "Intelligence", "Max Energy Shield", "Reaps DoT".
 */
export function affixShortName(label) {
  let text = shortAffixText(label);
  text = text.replace(/\([^)]*\)/g, "").replace(/[+-]?\d+(\.\d+)?\s*(-|–)\s*\d+(\.\d+)?%?/g, "").replace(/[+-]?\d+(\.\d+)?%?/g, "");
  text = text.replace(/^Adds\s+/i, "").replace(/^Reaps\s+s\s+of\s+/i, "Reaps ").replace(/%/g, "").replace(/\s{2,}/g, " ").trim();
  return text;
}
const shortAffix = (label) => shortAffixText(label);
/**
 * affixShortName as shown: in Chinese the family label's game text (displayGameTemplate) with its numbers and "#" taken out
 * ("+# Max Life" -> "最大生命"); the English short name when the line has no game row or the language is English.
 */
export function affixShortDisplay(label) {
  const english = affixShortName(label);
  const source = String(label || "").replace(/^\[[^\]]*\]\s*/, "").split("\n")[0];
  const shown = source.includes("#") ? displayGameTemplate("affix", source) : displayGameLine("affix", source);
  if (!shown || shown === source) return english;
  let text = shown.split("。")[0];
  // A leading condition ("若…，+#% 连携伤害加深", "开始移动时，…") keeps the effect after it.
  const clauses = text.split("，");
  if (clauses.length > 1 && (/^(若|当|在|每|开始|对)/.test(clauses[0]) || /时$/.test(clauses[0]))) text = clauses[1];
  text = text.replace(/[+-]?#%?(\s*-\s*#%?)?\s*(点|级|秒|层)?/g, "").replace(/[+-]?\d+(\.\d+)?%?/g, "").replace(/[()（）–~]/g, "").replace(/\s+/g, "").trim();
  return text || english;
}
const affixName = (label) => affixShortDisplay(label);
const POOL_SHORT = { "Basic Affix": "Basic", "Advanced Affix": "Advanced", "Ultimate Affix": "Ultimate" };
const SIDE_NAME = { prefix: "Prefix", suffix: "Suffix" };
// The pool tag: the game's library name without "Affix" (初阶 / 进阶 / 至臻 in Chinese, the Craft screen's own words); English keeps
// the short tag.
const poolName = (pool) => {
  const full = t(pool || "");
  return pool && full !== pool ? full.replace(/词缀$/, "") : t(POOL_SHORT[pool] || pool || "");
};
const LOCATION = (side, slot) => `${t(SIDE_NAME[side] || side)}${slot ? ` ${slot}` : ""}`;

/** "A, B or C"; names sharing their last words read "Focus, Combo or Terra Damage Enhancement". */
function namesList(names, joiner) {
  const list = [...new Set(names)];
  if (list.length < 2) return list.join("");
  const words = list.map((name) => name.split(" "));
  let common = 0;
  while (words.every((w) => w.length > common + 1 && w[w.length - 1 - common] === words[0][words[0].length - 1 - common])) common += 1;
  const heads = common ? words.map((w) => w.slice(0, w.length - common).join(" ")) : list;
  const tail = common ? ` ${words[0].slice(-common).join(" ")}` : "";
  return `${heads.slice(0, -1).join(", ")} ${joiner} ${heads.at(-1)}${tail}`;
}

/**
 * One step as the box shows it: { action, where, pool, targets: [{ tier, name }], anyOf, tries, notes: [text] }. Conditional steps
 * ("if a blocker was kept, roll the next slot") are folded into the step before them (a note), so they are not rows of their own.
 */
function stepViews(plan) {
  const steps = shownMethod(plan)?.steps || [];
  const lookupName = (familyId, label) => affixName(label || familyId || "");
  const views = [];
  for (const step of steps) {
    const targets = (step.targets || []).map((target) => ({ tier: target.energyPercent ? null : target.minTier, name: target.energyPercent ? t("{percent}% Energy", { percent: target.energyPercent }) : lookupName(target.familyId, target.label) }));
    const prior = views.at(-1);
    if (step.afterBlocker && prior) {
      prior.continueOn.push(LOCATION(step.side, step.slot));
      continue;
    }
    const view = { action: step.action, where: LOCATION(step.side, step.slot), pool: poolName(step.pool), targets, tries: step.expectedAttempts, notes: [], continueOn: [] };
    if (step.action === "upgrade") { view.pool = t("Upgrade"); for (const target of targets) target.tier = 1; } // a crafted T1 upgraded to T0
    if (step.action === "empower") { view.pool = t("Empower"); view.where = ""; }
    if (step.action === "clear") view.notes.push(t("Replaces the blocker with a Basic affix"));
    if (step.overwrites === "blocker" && step.action !== "clear") view.notes.push(t("Replaces the blocker"));
    if (step.overwrites === "target") view.notes.push(t("Replaces a landed affix"));
    const blockers = step.blockers || [];
    if (blockers.length) {
      if (step.keepsAnyOther) view.notes.push(t("Keep any other {pool} affix as a blocker", { pool: poolName(step.pool) }));
      else {
        const names = [];
        for (const blocker of blockers) blocker.labels.forEach((label) => names.push(blocker.below ? t("{name} below its tier", { name: affixName(label) }) : affixName(label)));
        view.notes.push(t("Keep {names} as a blocker", { names: namesList(names, t("or")) }));
      }
    }
    if (targets.length > 2) view.anyOf = true;
    views.push(view);
  }
  for (const view of views) if (view.continueOn.length) view.notes.push(t("If you keep one, continue on {slots}", { slots: view.continueOn.join(`, ${t("then")} `) }));
  return views;
}

/** The target text: "[T2] A or [T1] B" (chips as HTML or "T2" as text); more than two: "Any of N affixes". */
function targetsText(view, html) {
  const one = (target) => (html ? `<span class="craft-cost-step-pair">${target.tier != null ? tierChip(String(target.tier)) : ""}<span>${escapeHtml(target.name)}</span></span>` : `${target.tier != null ? `T${target.tier} ` : ""}${target.name}`);
  if (view.action === "clear") return html ? `<span>${escapeHtml(t("Overwrite the blocker"))}</span>` : t("Overwrite the blocker");
  if (view.anyOf) return html ? `<span>${escapeHtml(t("Any of {count} affixes", { count: view.targets.length }))}</span>` : t("Any of {count} affixes", { count: view.targets.length });
  const parts = view.targets.map(one);
  const joined = parts.join(html ? ` <span class="craft-cost-step-or">${t("or")}</span> ` : ` ${t("or")} `);
  return view.action === "upgrade" ? (html ? `${joined} <span class="craft-cost-step-or">→</span> ${tierChip("0")}` : `${joined} → T0`) : joined;
}

/** One step as plain text (tests, aria): "Suffix 2 · Ultimate · T2 Reaping Recovery Speed or T1 Ailment Damage Enhancement · ~1.3 tries". */
export function stepLine(step) {
  const view = stepViews({ methods: { optimised: { feasible: true, totals: {}, steps: [{ ...step, afterBlocker: false }] } } })[0];
  return [view.where, view.pool, targetsText(view, false), `${tries(view.tries)} ${t("tries")}`].filter(Boolean).join(" · ");
}

/** The steps list: one compact row per step (number, location, pool tag, chips + names, tries) and muted sub-lines. */
export function stepsMarkup(plan) {
  const views = stepViews(plan);
  if (!views.length) return "";
  return `<ol class="craft-cost-steps">${views.map((view, index) => {
    const notes = [...view.notes];
    if (view.anyOf) notes.push(`${t("Any of")}: ${view.targets.map((target) => `T${target.tier} ${target.name}`).join(", ")}`);
    return `<li class="craft-cost-step" data-craft-step="${escapeHtml(view.action)}"><span class="craft-cost-step-n">${index + 1}</span>`
      + `<span class="craft-cost-step-where">${escapeHtml(view.where)}</span>`
      + `<span class="craft-cost-pool">${escapeHtml(view.pool)}</span>`
      + `<span class="craft-cost-step-target">${targetsText(view, true)}</span>`
      + `<span class="craft-cost-step-tries">${tries(view.tries)} ${t("tries")}</span>`
      + notes.map((note) => `<small class="craft-cost-step-note">${escapeHtml(note)}</small>`).join("")
      + `</li>`;
  }).join("")}</ol>`;
}

function headlineMarkup(plan) {
  const method = shownMethod(plan);
  const plain = plan.methods.straightforward;
  const optimal = plan.methods.optimised;
  const total = formatNumber(method.totals.fe);
  const plainLine = method !== plain && plain?.feasible && plain.totals && formatNumber(plain.totals.fe) !== total
    ? `<small class="craft-cost-plain">${t("Plain method")}: ${formatNumber(plain.totals.fe)} FE</small>` : "";
  // A picked order that costs more than the optimal one: name the optimal cost and the saving.
  const saving = method === plan.methods.ordered && optimal?.feasible && optimal.totals ? method.totals.fe - optimal.totals.fe : 0;
  const orderLine = saving > Math.max(0.05, 1e-4 * method.totals.fe)
    ? `<small class="craft-cost-plain" data-craft-cost-optimal-order>${t("Optimal order")}: ${formatNumber(optimal.totals.fe)} FE (${t("saves")} ${formatNumber(saving)})</small>` : "";
  return `<div class="craft-cost-headline"><span>${t("Average cost")}</span><strong class="craft-cost-fe" data-craft-cost-total>${total} <small>FE</small></strong>${orderLine}${plainLine}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The item, as the game's craft screen shows it

const familyOf = (item, index) => (craftAffixesSs13?.[item?.base]?.[SIDE_OF(index)] || []).find((entry) => entry.id === item.craftAffixFamilyIds[index]) || null;

/** The item's affix rows: [{ index, side, tier, text, craftable, reason }]. The text is the tier's range template. */
export function itemAffixRows(item, plan = null) {
  return presentSlots(item).map((index) => {
    const family = familyOf(item, index);
    const tier = String(item.craftAffixTierIds?.[index] ?? "");
    const tierTemplate = family?.tiers?.find((entry) => String(entry.tier) === tier)?.template;
    const label = family?.label || item.craftAffixFamilyIds[index];
    const template = tierTemplate || shortAffix(label);
    const blocked = plan?.notCraftable?.find((entry) => entry.index === index);
    const legendary = tier === "L" || item.craftAffixLegendary?.[index];
    return { index, side: SIDE_OF(index), tier, text: template, label: tierTemplate ? null : label, craftable: !blocked && !legendary && Boolean(family) && tier !== "0+", reason: blocked?.reason || (legendary ? "a Vorax legendary line is grafted, not crafted" : !family ? "not in the craft pool" : "") };
  });
}

const tierChip = (tier) => {
  const key = String(tier).toLowerCase().replace("+", "plus");
  return `<i class="affix-tier-badge tier-${escapeHtml(key === "l" ? "l" : `t${key}`)}">${escapeHtml(tier === "L" ? "L" : `T${tier}`)}</i>`;
};
// The slot line: armour and jewellery by their slot, weapons by their hands (as the Craft screen reads "one-handed", research note
// §0), shields as Shield.
const SLOT_NAMES = { helmet: "Helmet", chest: "Chest Armor", gloves: "Gloves", boots: "Boots", belt: "Belt", necklace: "Necklace", leftRing: "Ring", rightRing: "Ring", secondaryHand: "Shield" };
const slotName = (item) => (item.slot === "mainHand" ? (handsForBase(item.base) === "2H" ? "Two-Handed" : "One-Handed") : SLOT_NAMES[item.slot] || "");

/** The item block: name / base, "Item Level: N | Slot: <type>", the two groups with one selectable row per affix. */
export function itemMarkup(item, plan, selection) {
  if (!item) return "";
  const rows = itemAffixRows(item, plan);
  const order = selection?.ordered ? selectedSlots(item, selection) : [];
  const chosen = new Set(selectedSlots(item, selection));
  const name = item.name ? displayGameText("item", item.name) : displayGameText("itemType", item.base);
  const slot = slotName(item) ? t(slotName(item)) : "";
  const group = (side, title) => {
    const list = rows.filter((row) => row.side === side);
    const items = list.map((row) => {
      const on = row.craftable && chosen.has(row.index);
      const badge = on && order.length ? `<span class="craft-cost-order" data-craft-cost-order>${order.indexOf(row.index) + 1}</span>` : "";
      const shownText = row.label ? affixName(row.label) : displayGameLine("affix", row.text);
      const text = escapeHtml(shownText);
      return `<li class="craft-cost-affix${on ? " selected" : ""}${row.craftable ? "" : " not-craftable"}" data-craft-cost-affix="${row.index}">${tierChip(row.tier)}<span class="craft-cost-affix-text">${text}</span>${badge}`
        + `<button type="button" class="craft-cost-select" role="checkbox" aria-checked="${on ? "true" : "false"}" data-craft-cost-select="${row.index}"${row.craftable ? "" : ` disabled title="${escapeHtml(t(row.reason))}"`} aria-label="${escapeHtml(`${t("Select")} ${shownText}`)}"></button></li>`;
    }).join("");
    return `<div class="craft-cost-group"><h4>${t(title)} (${list.length}/3)</h4>${items ? `<ul>${items}</ul>` : ""}</div>`;
  };
  const anySelectable = rows.some((row) => row.craftable);
  const controls = anySelectable
    ? `<div class="craft-cost-select-controls"><button type="button" data-craft-cost-all>${t("Select all")}</button><button type="button" data-craft-cost-clear>${t("Clear")}</button>${selection?.ordered ? `<small>${t("Click affixes in the order to roll them")}</small>` : ""}</div>` : "";
  const art = item.art?.src
    ? `<div class="craft-cost-art equipment-preview ${item.art.classes.map(escapeHtml).join(" ")}" data-craft-cost-art><img src="${escapeHtml(item.art.src)}" alt=""><h3>${escapeHtml(name)}</h3><small>${t("Item Level")}: ${item.itemLevel}${slot ? ` | ${t("Slot")}: ${escapeHtml(slot)}` : ""}</small></div>`
    : `<div class="craft-cost-item-head"><strong>${escapeHtml(name)}</strong><small>${t("Item Level")}: ${item.itemLevel}${slot ? ` | ${t("Slot")}: ${escapeHtml(slot)}` : ""}</small></div>`;
  return `<section class="craft-cost-item" data-craft-cost-item>${art}`
    + group("prefix", "Pre-fix") + group("suffix", "Suffix") + controls + `</section>`;
}

function materialRowCells(id, quantity, price, subtotal) {
  return `<td class="craft-cost-qty" data-craft-qty>${formatNumber(quantity)}</td>`
    + `<td>${id === FLAME_ELEMENTIUM ? "" : `<input type="number" min="0" step="any" inputmode="decimal" data-craft-price="${id}" value="${price ?? ""}" placeholder="0" aria-label="${escapeHtml(t("Price in FE"))}: ${escapeHtml(materialName(id))}">`}</td>`
    + `<td class="craft-cost-sub" data-craft-sub>${formatNumber(subtotal)}</td>`;
}

/** A material's name cell content: its game icon (when the material has one) left of the name, else the name only. */
export function materialNameMarkup(id) {
  const icon = craftingMaterialIcon(id);
  const name = escapeHtml(materialName(id));
  return icon
    ? `<span class="craft-cost-material"><img class="craft-cost-material-icon" src="${escapeHtml(icon)}" alt="" width="20" height="20" decoding="async"><span>${name}</span></span>`
    : name;
}

/** One material row: icon and name, average quantity, FE-each input (not for FE), FE subtotal. */
export function materialRowMarkup(id, quantity, prices, effectivePrices = {}) {
  const each = id === FLAME_ELEMENTIUM ? 1 : Number(effectivePrices[String(id)]) || 0;
  return `<tr data-craft-material="${id}"><th scope="row">${materialNameMarkup(id)}</th>${materialRowCells(id, quantity, prices[String(id)], quantity * each)}</tr>`;
}

/** The materials table (rows for the shown method, total line last). */
export function materialsTableMarkup(plan, prices) {
  const method = shownMethod(plan);
  const resources = method?.totals?.resources || {};
  const rows = planMaterials(plan).map((id) => materialRowMarkup(id, resources[id], prices, plan.effectivePrices)).join("");
  return `<table class="craft-cost-materials"><thead><tr><th scope="col">${t("Material")}</th><th scope="col">${t("Avg. needed")}</th><th scope="col">${t("FE each")}</th><th scope="col">FE</th></tr></thead>`
    + `<tbody data-craft-cost-rows>${rows}</tbody><tfoot><tr><th scope="row" colspan="3">${t("Total")}</th><td class="craft-cost-sub" data-craft-cost-table-total>${formatNumber(method?.totals?.fe)}</td></tr></tfoot></table>`;
}

/** The unpriced line under the table (materials the plan needs that have no price), short. */
export function craftCostHintMarkup(result) {
  const unpriced = [...new Set(shownMethod(result?.plan)?.totals?.unpriced || [])].filter((id) => id !== FLAME_ELEMENTIUM);
  const notes = result?.plan?.notes?.filter((note) => /Fuel Shop|priced as/.test(note)) || [];
  return (unpriced.length ? `<p class="craft-cost-hint">${t("No price yet, counted as 0 FE")}: ${unpriced.map((id) => escapeHtml(materialName(id))).join(", ")}</p>` : "")
    + notes.map((note) => `<p class="craft-cost-hint">${escapeHtml(note)}</p>`).join("");
}

/** The Steps section's content: heading, the short step lines, what is not crafted. */
function stepsSectionInner(plan) {
  const notCraftable = plan.notCraftable || [];
  return `<h4>${t("Steps")}</h4>${stepsMarkup(plan)}${notCraftable.length ? `<p class="craft-cost-hint">${t("Not crafted")}: ${notCraftable.map((entry) => escapeHtml(affixName(entry.label))).join(", ")}</p>` : ""}`;
}

/** The collapsed detail: per step odds, the game's Success Rate when below 100%, 90% attempts and FE, the plain method's total, what is not crafted, the provisional notes. */
export function detailsMarkup(plan, { open = false } = {}) {
  const method = shownMethod(plan);
  const steps = (method?.steps || []).map((step, index) => {
    const parts = [];
    if (step.successChance) parts.push(`${formatNumber(100 * step.successChance, 3)}% ${t("per attempt")}`);
    if (step.keepChance && step.keepChance !== step.successChance) parts.push(`${t("kept")} ${formatNumber(100 * step.keepChance, 1)}%`);
    if (Number.isFinite(step.attempts90) && step.attempts90) parts.push(`90%: ${formatNumber(step.attempts90, 0)} ${t("tries")}`);
    // The game's Success Rate (Craft panel): shown only below 100%; a failed craft leaves a Blemish in the slot.
    if (Number.isFinite(step.successRate) && step.successRate < 0.99995) parts.push(`${t("Success Rate")} ${(100 * step.successRate).toFixed(2)}%`);
    parts.push(`${formatNumber(step.fe)} FE`);
    parts.push(`${t("Item level")} ${step.itemLevel}`);
    const where = step.action === "upgrade" ? `${t("Upgrade")} ${LOCATION(step.side, step.slot)}` : step.action === "empower" ? t("Empower") : LOCATION(step.side, step.slot);
    return `<li>${step.afterBlocker ? `${escapeHtml(t("If you keep one"))}: ` : ""}${escapeHtml(where)}: ${parts.join(" · ")}</li>`;
  }).join("");
  const pools = (method?.pools || []).map((pool) => `<li>${escapeHtml(poolName(pool.pool))} ${t(SIDE_NAME[pool.side] || pool.side)}: ${tries(pool.expectedAttempts)} ${t("tries")} · ${formatNumber(pool.fe)} FE</li>`).join("");
  const plain = plan.methods.straightforward;
  const optimal = plan.methods.optimised;
  const ordered = plan.methods.ordered;
  const methodLine = (name, m) => `<li>${name}: ${m?.feasible && m.totals ? `${formatNumber(m.totals.fe)} FE · ${tries(m.totals.attempts)} ${t("tries")} · ${t("Item level")} ${m.itemLevel}${m.baseItemLevelChanged ? ` (${t("a different base")})` : ""}` : escapeHtml((m?.reasons || []).join("; ") || t("Not craftable with these affixes."))}</li>`;
  const notCraftable = plan.notCraftable || [];
  return `<details class="craft-cost-details" data-craft-cost-details${open ? " open" : ""}><summary><span aria-hidden="true">ⓘ</span> ${t("Details")}</summary>`
    + (steps ? `<ol class="craft-cost-detail-steps">${steps}</ol>` : "")
    + (pools ? `<ul class="craft-cost-detail-pools">${pools}</ul>` : "")
    + `<ul>${ordered ? methodLine(t("Your order"), ordered) : ""}${methodLine(t("Optimal method"), optimal)}${methodLine(t("Plain method"), plain)}</ul>`
    + (notCraftable.length ? `<p>${t("Not crafted")}: ${notCraftable.map((entry) => `${escapeHtml(affixName(entry.label))} (${escapeHtml(t(entry.reason))})`).join("; ")}</p>` : "")
    + (method?.blocking ? `<p>${t("Steps follow the likeliest path. A blocker is a kept affix that leaves the roll's pool; if a target lands early, keep it and go on with the next.")}</p>` : "")
    + `<p>${t("Odds: as the game's Affix Details Probability column (tier first: T1 and T2 a chance per affix, T3-T7 a share of the rest). At item level 100 T1 is 1% (Ultimate 5%), as the game's column computes it (the table also holds 0.94% / 4.79%). When no affix in the pool has the drawn tier, the roll lands nothing (the game's column shows it so), so a kept blocker never changes a T1 or T2 chance of its own. Auto Craft with a Target Tier costs the same as these rolls. Open: whether Affix Upgrade works on a crafted T1.")}</p></details>`;
}

/** The box's content under its header: the item (selectable rows), then the cost of the selection. */
export function craftCostBodyMarkup(result, prices, { detailsOpen = false } = {}) {
  const plan = result.plan;
  const item = result.item && plan?.inScope !== false ? itemMarkup(result.item, plan, result.selection) : "";
  if (result.message || !shownMethod(plan)) {
    const reasons = result.message ? (plan?.reasons || []) : [...(plan?.methods?.ordered?.reasons || []), ...(plan?.methods?.optimised?.reasons || []), ...(plan?.methods?.straightforward?.reasons || [])];
    const message = result.message || t("Not craftable with these affixes.");
    return columns(item, `<p class="craft-cost-message">${escapeHtml(message)}${reasons.length ? ` <small>(${escapeHtml([...new Set(reasons)].join("; "))})</small>` : ""}</p>`);
  }
  return columns(item, headlineMarkup(plan)
    + `<section class="craft-cost-section"><h4>${t("Materials (average)")}</h4>${materialsTableMarkup(plan, prices)}<div data-craft-cost-hint>${craftCostHintMarkup(result)}</div></section>`
    + `<section class="craft-cost-section" data-craft-cost-steps>${stepsSectionInner(plan)}</section>`
    + detailsMarkup(plan, { open: detailsOpen }));
}

/** The two columns: the item on the left, the cost on the right (each scrolls on its own); the caption under the cost. */
function columns(left, right) {
  return `<div class="craft-cost-left" data-craft-cost-left>${left}</div><div class="craft-cost-right" data-craft-cost-right>${right}<small class="craft-cost-caption">${t("Prices are remembered in this browser")}</small></div>`;
}

/** The whole box. */
export function craftCostPanelMarkup(result, prices, options) {
  return `<header data-craft-cost-drag title="${escapeHtml(t("Drag to move"))}"><h3 id="craft-cost-title">${t("Craft cost")}</h3><button type="button" class="craft-cost-close" data-craft-cost-close aria-label="${escapeHtml(t("Close craft cost"))}">✕</button></header>`
    + `<div class="craft-cost-content" data-craft-cost-content aria-live="polite">${craftCostBodyMarkup(result, prices, options)}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Where the box goes

/**
 * The box's place in window pixels, on top of the Craft dialog: `preferred` wide (at most 90% of the window and the window less two
 * gaps), at most 85% of the window high, centred over the dialog and kept on screen. dialogRect { left, right, top, bottom },
 * viewport { width, height }. Returns { mode: "over", left, top, width, maxHeight }.
 */
export function craftCostBoxPlacement(dialogRect, viewport, { gap = 16, preferred = 960 } = {}) {
  const vw = Math.max(0, Number(viewport?.width) || 0), vh = Math.max(0, Number(viewport?.height) || 0);
  const width = Math.max(0, Math.min(preferred, 0.9 * vw, vw - 2 * gap));
  const maxHeight = Math.max(160, Math.min(0.85 * vh, vh - 2 * gap));
  const dl = Number(dialogRect?.left) || 0, dr = Number(dialogRect?.right) || vw, dt = Number(dialogRect?.top) || 0, db = Number(dialogRect?.bottom) || vh;
  const left = (dl + dr) / 2 - width / 2;
  const top = (dt + db) / 2 - maxHeight / 2;
  return { mode: "over", ...clampBoxPosition({ left, top }, { width, height: maxHeight }, { width: vw, height: vh }, gap), width, maxHeight };
}

/** Keeps a box of `size` fully inside the viewport, `gap` from its edges where it fits: { left, top }. */
export function clampBoxPosition(position, size, viewport, gap = 8) {
  const vw = Math.max(0, Number(viewport?.width) || 0), vh = Math.max(0, Number(viewport?.height) || 0);
  const w = Math.max(0, Number(size?.width) || 0), h = Math.max(0, Number(size?.height) || 0);
  const clamp = (value, low, high) => (high < low ? Math.max(0, (low + high) / 2) : Math.min(high, Math.max(low, value)));
  return { left: clamp(Number(position?.left) || 0, gap, vw - gap - w), top: clamp(Number(position?.top) || 0, gap, vh - gap - h) };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The movable box shell (shared with the Corrosion cost box, src/legendary-corrosion-panel.js)

/**
 * Places `panel` on top of `dialog` and lets its header ([data-craft-cost-drag], not its buttons) drag it: window pixels from the
 * dialog's rect written as page pixels (src/page-scale.js); a dragged box keeps its place for the page session, clamped to the
 * window. Re-places on window resize and dialog resize. Returns { place }.
 */
export function movableBox(panel, dialog, view = globalThis.window) {
  // On top of the dialog (window pixels from its rect, written as page pixels: src/page-scale.js). A dragged box keeps its place
  // (for the page session), clamped to the window.
  let dragged = null;
  const viewport = () => ({ width: view?.innerWidth, height: view?.innerHeight });
  const boxSize = (spot) => {
    const rect = typeof panel.getBoundingClientRect === "function" ? panel.getBoundingClientRect() : null;
    return { width: rect?.width || spot.width, height: rect?.height || spot.maxHeight };
  };
  const place = () => {
    if (panel.hidden || typeof dialog.getBoundingClientRect !== "function") return;
    const spot = craftCostBoxPlacement(dialog.getBoundingClientRect(), viewport());
    const at = dragged ? clampBoxPosition(dragged, boxSize(spot), viewport()) : spot;
    panel.dataset.place = dragged ? "moved" : spot.mode;
    Object.assign(panel.style, { left: `${toPagePx(at.left)}px`, top: `${toPagePx(at.top)}px`, width: `${toPagePx(spot.width)}px`, maxHeight: `${toPagePx(spot.maxHeight)}px` });
  };
  // Drag by the header (not its close button): pointer events, the box kept fully on screen.
  let drag = null;
  panel.addEventListener("pointerdown", (event) => {
    const handle = event.target?.closest?.("[data-craft-cost-drag]");
    if (!handle || event.target?.closest?.("button") || (event.button != null && event.button !== 0)) return;
    const rect = panel.getBoundingClientRect?.() || { left: 0, top: 0 };
    drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    handle.setPointerCapture?.(event.pointerId);
    event.preventDefault?.();
  });
  panel.addEventListener("pointermove", (event) => {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.id)) return;
    const spot = craftCostBoxPlacement(dialog.getBoundingClientRect?.() || {}, viewport());
    dragged = clampBoxPosition({ left: event.clientX - drag.dx, top: event.clientY - drag.dy }, boxSize(spot), viewport());
    place();
  });
  const endDrag = () => { drag = null; };
  panel.addEventListener("pointerup", endDrag);
  panel.addEventListener("pointercancel", endDrag);
  view?.addEventListener?.("resize", place);
  const Resize = view?.ResizeObserver || globalThis.ResizeObserver;
  if (Resize) new Resize(place).observe(dialog);
  return { place };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The dialog hook

/** Adds the Craft cost button and its box to #equipment-crafter. Safe to call once; does nothing without the dialog. */
export function installCraftCostPanel(doc = globalThis.document, { storage } = {}) {
  const dialog = doc?.getElementById?.("equipment-crafter");
  const header = dialog?.querySelector(":scope > header");
  const body = doc?.getElementById?.("equipment-crafter-body");
  if (!dialog || !header || !body || dialog.querySelector("[data-craft-cost-toggle]")) return null;
  const store = createPriceStore(storage === undefined ? defaultStorage() : storage);
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "craft-cost-toggle";
  button.dataset.craftCostToggle = "";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "craft-cost-panel");
  const close = header.querySelector("[data-close-equipment-craft]");
  header.insertBefore(button, close || null);
  const panel = doc.createElement("section");
  panel.id = "craft-cost-panel";
  panel.className = "craft-cost-box";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "craft-cost-title");
  panel.tabIndex = -1;
  dialog.appendChild(panel);
  const view = doc.defaultView || globalThis.window;

  let timer = null;
  // The affix selection, per box session (not stored): all on each opening.
  let selection = selectAll();
  const label = () => { button.textContent = t("Craft cost"); };
  label();
  // Craft Rare Item only (user request 2026-12-03): Craft Legendary (it has its Corrosion cost box) and Craft Vorax Item hide the
  // button, as do their first steps (the legendary search, the Vorax limb grid); the dialog body marks its mode (src/app.js
  // renderEquipmentCrafter, data-craft-mode).
  const showButton = () => { button.hidden = !body.querySelector?.('[data-craft-mode="rare"]'); if (button.hidden) hide({ focus: false }); };
  onLanguageChange?.(() => { label(); if (!panel.hidden) render(true); });

  const { place } = movableBox(panel, dialog, view);
  const compute = () => {
    const prices = store.get();
    return { result: craftCostResult(craftCostItem(readCraftDialogState(body)), prices, selection), prices };
  };
  function render(full) {
    const { result, prices } = compute();
    const content = panel.querySelector?.("[data-craft-cost-content]");
    const detailsOpen = Boolean(panel.querySelector?.("[data-craft-cost-details]")?.open);
    const rows = panel.querySelector?.("[data-craft-cost-rows]");
    const typing = rows && doc.activeElement?.closest?.("[data-craft-price]") && rows.contains(doc.activeElement);
    if (full || !content || !typing || !shownMethod(result.plan)) {
      if (!content) panel.innerHTML = craftCostPanelMarkup(result, prices, { detailsOpen });
      else content.innerHTML = craftCostBodyMarkup(result, prices, { detailsOpen });
      place();
      return;
    }
    // A price is being typed: update the table in place so that input keeps its focus; rebuild the rest.
    const plan = result.plan;
    const resources = shownMethod(plan).totals.resources;
    const ids = planMaterials(plan);
    for (const tr of [...rows.querySelectorAll("[data-craft-material]")]) {
      if (!ids.includes(Number(tr.dataset.craftMaterial)) && !tr.contains(doc.activeElement)) tr.remove();
    }
    for (const id of ids) {
      const each = id === FLAME_ELEMENTIUM ? 1 : Number(plan.effectivePrices?.[String(id)]) || 0;
      const tr = rows.querySelector(`[data-craft-material="${id}"]`);
      if (!tr) { rows.insertAdjacentHTML("beforeend", materialRowMarkup(id, resources[id], prices, plan.effectivePrices)); continue; }
      tr.querySelector("[data-craft-qty]").textContent = formatNumber(resources[id]);
      tr.querySelector("[data-craft-sub]").textContent = formatNumber(resources[id] * each);
    }
    const head = panel.querySelector(".craft-cost-headline");
    if (head) head.outerHTML = headlineMarkup(plan);
    panel.querySelector("[data-craft-cost-table-total]").textContent = formatNumber(shownMethod(plan).totals.fe);
    panel.querySelector("[data-craft-cost-hint]").innerHTML = craftCostHintMarkup(result);
    const stepsSection = panel.querySelector("[data-craft-cost-steps]");
    if (stepsSection) stepsSection.innerHTML = stepsSectionInner(plan);
    const details = panel.querySelector("[data-craft-cost-details]");
    if (details) details.outerHTML = detailsMarkup(plan, { open: detailsOpen });
    place();
  }
  // A price keystroke waits a moment (a large plan takes up to about a second); other changes render at once.
  const schedule = (delay = 0) => {
    if (panel.hidden) return;
    clearTimeout(timer);
    timer = setTimeout(() => render(false), typeof delay === "number" ? delay : 0);
  };
  const open = () => {
    selection = selectAll();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.classList.add("active");
    panel.innerHTML = "";
    render(true);
    (panel.querySelector("[data-craft-price]") || panel.querySelector("[data-craft-cost-close]"))?.focus?.({ preventScroll: true });
  };
  function hide({ focus = true } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.classList.remove("active");
    if (focus) button.focus?.({ preventScroll: true });
  }

  button.addEventListener("click", () => (panel.hidden ? open() : hide()));
  // Selection clicks re-render the content; the clicked control keeps the focus (found again by its data attribute).
  const reselect = (next, focusSelector) => {
    selection = next;
    render(true);
    if (focusSelector) panel.querySelector?.(focusSelector)?.focus?.({ preventScroll: true });
  };
  panel.addEventListener("click", (event) => {
    const target = event.target;
    if (target?.closest?.("[data-craft-cost-close]")) { hide(); return; }
    const toggle = target?.closest?.("[data-craft-cost-select]");
    if (toggle && !toggle.disabled) { const index = Number(toggle.dataset.craftCostSelect); reselect(toggleSelection(selection, index), `[data-craft-cost-select="${index}"]`); return; }
    if (target?.closest?.("[data-craft-cost-all]")) { reselect(selectAll(), "[data-craft-cost-all]"); return; }
    if (target?.closest?.("[data-craft-cost-clear]")) reselect(selectNone(), "[data-craft-cost-clear]");
  });
  panel.addEventListener("input", (event) => {
    const input = event.target?.closest?.("[data-craft-price]");
    if (!input) return;
    store.set(input.dataset.craftPrice, input.value);
    schedule(150);
  });
  // Esc closes the box first; the dialog closes on the next Esc. Bubble phase, so a popover that handles Esc itself (and prevents
  // its default) keeps it; the keydown's default is prevented so the modal's cancel does not follow (the cancel handler is the
  // fallback, cancelable only after a user activation).
  dialog.addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.defaultPrevented && !panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("cancel", (event) => { if (!panel.hidden) { event.preventDefault(); hide(); } });
  dialog.addEventListener("close", () => hide({ focus: false }));
  // Live: the item's controls fire input / change / click; renders replace the body (MutationObserver), and opening an item to edit
  // sets values without events (the dialog's open attribute). The dialog's height follows its body, so the box is placed again.
  for (const type of ["input", "change", "click"]) body.addEventListener(type, schedule);
  const Observer = view?.MutationObserver || globalThis.MutationObserver;
  if (Observer) {
    new Observer(() => { showButton(); schedule(); }).observe(body, { childList: true, subtree: true });
    // Closing the Craft dialog closes the box: the open attribute going (the close event does not always reach us).
    new Observer(() => { if (!dialog.open) hide({ focus: false }); else { showButton(); schedule(); } }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  showButton();
  return { open, hide, render, panel, button, selection: () => selection, sync: showButton };
}

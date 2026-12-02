import { escapeHtml } from "./html.js";
import { qolHelpButton } from "./qol-help.js";
import { summarizeRecount, windowTotals, excludeRecountSources, excludedSteadyDps } from "./dummy-recount.js";
import { chineseMagnitude, formatChineseShort, splitUnitWord, usesChineseUnits } from "./number-units.js";
import { t, tParts } from "./i18n.js";

// Recount panel and "How this is calculated" details for the stat sheet's main-skill card: the in-game
// recount fields over a fixed 60 s span of the planner's 60 s dummy timeline (planner.dummyRecount), the same run the stats
// sidebar's 60 s average / Highest 5 s / Last 5 s rows read (user request 2026-12-01; was 10 s).

export const RECOUNT_SPAN_SECONDS = 60;
const DASH = "—";

const integerFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
/** Full integer with thousands separators, like the game meter (3,288,448,334,928). */
export function formatRecountInteger(value) {
  return Number.isFinite(value) ? integerFormat.format(Math.round(value)) : DASH;
}

const magnitudes = [[1e15, "Quadrillion"], [1e12, "Trillion"], [1e9, "Billion"], [1e6, "Million"]];
/** Magnitude word shown to the right of a large value (14,913,986,413,374 → "Trillion"); "" below a million. */
export function formatRecountMagnitude(value) {
  if (!Number.isFinite(value)) return "";
  if (usesChineseUnits()) return chineseMagnitude(value);
  const entry = magnitudes.find(([size]) => Math.abs(value) >= size);
  return entry ? entry[1] : "";
}

const shortUnits = [[1e15, "Quadrillion"], [1e12, "Trillion"], [1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"]];
const shortFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/**
 * Truncated large number: 2 decimals and a unit word (21,839,169,754,254 → "21.84 Trillion"); below 1,000
 * the plain rounded number. A value that rounds up to 1,000 of a unit moves to the next unit (999,999 → "1.00 Million").
 */
export function formatShortNumber(value) {
  if (!Number.isFinite(value)) return DASH;
  if (usesChineseUnits()) return formatChineseShort(value);
  const index = shortUnits.findIndex(([size]) => Math.abs(value) >= size);
  if (index < 0) {
    const rounded = Math.round(value);
    return Math.abs(rounded) >= 1000 ? formatShortNumber(Math.sign(value) * 1000) : integerFormat.format(rounded);
  }
  const [size, word] = shortUnits[index];
  const mantissa = Math.sign(value) * Math.round(Math.abs(value / size) * 100) / 100;
  if (Math.abs(mantissa) >= 1000 && index > 0) return `${shortFormat.format(mantissa / 1000)} ${shortUnits[index - 1][1]}`;
  return `${shortFormat.format(mantissa)} ${word}`;
}

// Click-to-expand numbers: which toggles show the full integer, kept in memory for the session so
// re-renders keep each value's state. No storage.
const expandedNumbers = new Set();
const SHORT_HINT = "Click to show the full number";
const FULL_HINT = "Click to shorten";

/** Short text as HTML; with `unitClass`, a trailing unit word (English or Chinese) sits in its own span so it keeps that class's styling. */
function shortHtml(short, unitClass) {
  const match = unitClass ? splitUnitWord(short) : null;
  return match ? `${escapeHtml(match.number)}${match.gap}<span class="${escapeHtml(unitClass)}">${match.unit}</span>` : escapeHtml(short);
}

/**
 * A large figure that toggles between the truncated form (default) and the full integer on click,
 * Enter or Space. `id` names the toggle so its state survives re-renders; `className` keeps the styling.
 * `short`/`full` override the two texts (ranges); `unitClass` styles the unit word separately (Damage-path hero).
 */
export function toggleNumberMarkup(id, value, { className = "", tag = "strong", unitClass = "", short: shortText, full: fullText } = {}) {
  const short = shortText ?? formatShortNumber(value);
  const full = fullText ?? formatRecountInteger(value);
  if (short === full || (!Number.isFinite(value) && shortText === undefined)) return `<${tag}${className ? ` class="${className}"` : ""}>${escapeHtml(full)}</${tag}>`;
  const expanded = expandedNumbers.has(id);
  const text = expanded ? full : short;
  const hint = t(expanded ? FULL_HINT : SHORT_HINT);
  return `<${tag} class="${className ? `${className} ` : ""}number-toggle" role="button" tabindex="0" data-number-toggle="${escapeHtml(id)}" data-short="${escapeHtml(short)}" data-full="${escapeHtml(full)}"${unitClass ? ` data-unit-class="${escapeHtml(unitClass)}"` : ""} aria-expanded="${expanded}" title="${hint}" aria-label="${escapeHtml(`${text}. ${hint}`)}">${expanded ? escapeHtml(full) : shortHtml(short, unitClass)}</${tag}>`;
}

/** Flip one toggle element in place and remember its state. */
export function flipNumberToggle(element) {
  const id = element?.dataset?.numberToggle;
  if (!id) return;
  const expanded = !expandedNumbers.has(id);
  if (expanded) expandedNumbers.add(id); else expandedNumbers.delete(id);
  const text = expanded ? element.dataset.full : element.dataset.short;
  const hint = t(expanded ? FULL_HINT : SHORT_HINT);
  if (!expanded && element.dataset.unitClass) element.innerHTML = shortHtml(text, element.dataset.unitClass);
  else element.textContent = text;
  element.title = hint;
  element.setAttribute("aria-label", `${text}. ${hint}`);
  element.setAttribute("aria-expanded", String(expanded));
}

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("click", (event) => {
    const target = event.target?.closest?.("[data-number-toggle]");
    if (target) flipNumberToggle(target);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target?.closest?.("[data-number-toggle]");
    if (!target) return;
    event.preventDefault();
    flipNumberToggle(target);
  });
}

// Click-to-exclude sources on the recount card (view-only what-if): the excluded source keys, in memory for
// the session so re-renders keep them; never saved to the build and never read by the planner's figures.
const excludedSources = new Set();
const INCLUDED_HINT = "Click to leave this source out of the view";
const EXCLUDED_HINT = "Click to include it again";
let lastCard = null;

/** The excluded source keys (a copy). */
export function recountExcludedSources() {
  return [...excludedSources];
}

/** Leave a source out of the recount card (`excluded` true) or include it again (default: flip); null includes all. */
export function setRecountSourceExcluded(key, excluded = !excludedSources.has(key)) {
  if (key === undefined || key === null) { excludedSources.clear(); return; }
  if (excluded) excludedSources.add(key); else excludedSources.delete(key);
}

/**
 * Re-render the recount card in place after a toggle: the panel, Total modeled DPS and the "How this is
 * calculated" table in the same banner (open state kept). No planner recalculation.
 */
function refreshRecountCard(fromElement) {
  const panel = fromElement?.closest?.(".dummy-recount-panel");
  if (!panel || !lastCard?.recount) return;
  const { recount, totalModeledDps, totalModeledParts } = lastCard;
  const banner = panel.parentElement;
  panel.outerHTML = recountTilesMarkup(recount, { totalModeledDps, totalModeledParts });
  const total = banner?.querySelector?.('[data-number-toggle="stat:totalModeledDps"]');
  if (total && Number.isFinite(totalModeledDps)) total.outerHTML = toggleNumberMarkup("stat:totalModeledDps", recountTotalModeledDps(recount, totalModeledDps, { parts: totalModeledParts }));
  const details = banner?.querySelector?.(".dummy-recount-foot > .dummy-recount-details");
  if (details) details.outerHTML = recountDetailsMarkup(recount, { detailsOpen: details.open });
}

if (typeof document !== "undefined" && document.addEventListener) {
  const toggleSource = (target) => {
    const key = target.dataset.recountSource;
    const fromLegend = Boolean(target.closest(".dummy-recount-mix-legend"));
    setRecountSourceExcluded(key);
    refreshRecountCard(target);
    // Keep keyboard focus on the legend item just toggled (its bar segment may be gone).
    if (fromLegend || excludedSources.has(key)) [...document.querySelectorAll(".dummy-recount-mix-legend [data-recount-source]")].find((item) => item.dataset.recountSource === key)?.focus();
  };
  document.addEventListener("click", (event) => {
    const reset = event.target?.closest?.("[data-recount-show-all]");
    if (reset) {
      event.preventDefault();
      setRecountSourceExcluded(null);
      refreshRecountCard(reset);
      return;
    }
    const target = event.target?.closest?.("[data-recount-source]");
    if (target) toggleSource(target);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target?.closest?.("[data-recount-source]");
    if (!target) return;
    event.preventDefault();
    toggleSource(target);
  });
}

/** Recount span as the game meter's duration, hh:mm:ss (10 → "00:00:10"). */
export function formatRecountDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return DASH;
  const total = Math.round(seconds);
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}

/**
 * The three recount fields over the fixed 60 s span, labelled as in the in-game panel; null when there is
 * no timeline. `value`/`text` are the planner's model values (no meter cap: user, 2026-10-13).
 */
export function recountTiles(recount, { excluded = excludedSources } = {}) {
  if (!recount?.timeline) return null;
  const summary = summarizeRecount(excludeRecountSources(recount.timeline, excluded), { span: RECOUNT_SPAN_SECONDS });
  const tile = (key, label, note) => ({ key, label, note, value: summary[key], text: formatRecountInteger(summary[key]) });
  return [
    tile("averageDps", "Average DPS in a span of time", `Average over the first ${RECOUNT_SPAN_SECONDS} seconds on the level 85 dummy, starting clean.`),
    tile("highest5sDps", "Highest DPS in 5s", `Best 5-second window in those ${RECOUNT_SPAN_SECONDS} seconds.`),
    tile("last5sDps", "Average DPS in 5s", `The last 5 seconds of those ${RECOUNT_SPAN_SECONDS} seconds, like the in-game recount.`)
  ];
}

/**
 * Panel laid out like the in-game training dummy recount: "Estimated damage (Level 85)" tab, Duration and an
 * (no Uncalibrated marker on this panel: user, 2026-10-10), then Average DPS in a span of time as the hero figure with Highest
 * DPS in 5s and Average DPS in 5s beside it, and a share-by-source strip (2026-10-10 restyle; the field
 * order and wording follow the game). Values are click-to-expand toggles (toggleNumberMarkup). Rows show the planner's model value; the planner
 * applies no meter cap (user, 2026-10-13). "" when there is no timeline.
 */
export function recountTilesMarkup(recount, { excluded = excludedSources, totalModeledDps, totalModeledParts } = {}) {
  const tiles = recountTiles(recount, { excluded });
  if (!tiles) return "";
  // Kept for the in-place re-render after a source toggle (click-to-exclude above).
  const keep = totalModeledDps === undefined && lastCard?.recount === recount;
  lastCard = { recount, totalModeledDps: keep ? lastCard.totalModeledDps : totalModeledDps ?? null, totalModeledParts: keep ? lastCard.totalModeledParts : totalModeledParts };
  // Each value is truncated ("21.84 Trillion") and expands to the full integer on click (2026-10-13).
  const row = (key, label, value, note = "", extraClass = "") => `<div class="dummy-recount-row${extraClass ? ` ${extraClass}` : ""}" data-recount-field="${key}"${note ? ` title="${escapeHtml(t(note))}"` : ""}><span class="dummy-recount-label">${escapeHtml(t(label))}</span>${toggleNumberMarkup(`recount:${key}`, value, { className: "dummy-recount-value" })}</div>`;
  const field = (item, extraClass) => row(item.key, item.label, item.value, item.note, extraClass);
  const [average, highest, last] = tiles;
  // Two tabs (2026-12-01): the tiles and the Damage over time chart; the share-by-source strip below stays visible (it is the chart's legend too).
  const chart = recountChartMarkup(recount, { excluded, sustainedDps: recountTotalModeledDps(recount, lastCard.totalModeledDps, { excluded, parts: lastCard.totalModeledParts }) });
  const tab = chart ? recountTab() : "tiles";
  const tabButton = (key, label) => `<button type="button" class="dummy-recount-tab" role="tab" id="dummy-recount-tab-${key}" aria-controls="dummy-recount-view-${key}" aria-selected="${tab === key}" tabindex="${tab === key ? 0 : -1}" data-recount-tab="${key}">${t(label)}</button>`;
  const tabs = `<div class="dummy-recount-tabs" role="tablist" aria-label="${t("Training dummy recount")}">${tabButton("tiles", "Estimated damage (Level 85)")}<span class="dummy-recount-tab-help" role="none">${qolHelpButton("recount")}</span>${chart ? tabButton("chart", "Damage Chart") : ""}</div>`;
  const view = (key, content) => `<div class="dummy-recount-view" role="tabpanel" id="dummy-recount-view-${key}" aria-labelledby="dummy-recount-tab-${key}" data-recount-view="${key}"${tab === key ? "" : " hidden"}>${content}</div>`;
  const tilesView = view("tiles", `<div class="dummy-recount-body">${field(average, "dummy-recount-hero")}<div class="dummy-recount-pair">${field(highest)}${field(last)}</div></div>`);
  return `<section class="dummy-recount-panel" aria-label="${t("Training dummy recount")}"><header class="dummy-recount-head">${tabs}<span class="dummy-recount-duration" data-recount-field="duration" title="${t("Fixed {seconds}-second dummy window", { seconds: RECOUNT_SPAN_SECONDS })}">${t("Duration")} <strong>${formatRecountDuration(RECOUNT_SPAN_SECONDS)}</strong> ${t("Seconds")}</span></header><div class="dummy-recount-views${chart ? " has-chart" : ""}">${tilesView}${chart ? view("chart", chart) : ""}</div>${recountCompositionMarkup(recount, { excluded })}</section>`;
}

/** Source colours by full-build share rank (largest first): five named slots, then "Other" gray (dark surface, validated 2026-12-01). */
export const RECOUNT_SOURCE_COLORS = Object.freeze(["#d9772b", "#3987e5", "#b58c12", "#9085e9", "#199e70"]);
export const RECOUNT_OTHER_COLOR = "#6b7885";

/**
 * The one colour rule for a recount source, shared by the share-by-source strip and the Damage over time chart: the source's
 * rank in the full build (largest share over the span first; excluded sources keep their rank) picks a named slot, rank 6
 * and later take the "Other" gray. So a source key never gets two colours.
 */
export function recountSourceColor(rank) {
  return Number.isInteger(rank) && rank >= 0 && rank < RECOUNT_SOURCE_COLORS.length ? RECOUNT_SOURCE_COLORS[rank] : RECOUNT_OTHER_COLOR;
}

/** Source keys of a timeline by their full-build share over the recount span, largest first (the strip's and the chart's order). */
export function recountSourceRank(timeline) {
  if (!timeline?.bySource) return [];
  const summary = summarizeRecount(timeline, { span: RECOUNT_SPAN_SECONDS });
  const full = windowTotals(timeline, summary.span, { start: summary.startSeconds });
  return Object.entries(full.bySource).sort(([, a], [, b]) => b.dps - a.dps).map(([key]) => key);
}

/**
 * Compact share-by-source strip for the panel foot: a stacked bar plus a legend with each source's share
 * of the 10 s window (the same shares as the details table; per-source DPS stays in that table).
 * "" when there are no sources.
 */
export function recountCompositionMarkup(recount, { excluded = excludedSources } = {}) {
  const shares = recountSourceShares(recount, { excluded });
  if (!shares.length) return "";
  const percent = (item) => item.excluded ? t("off") : `${(item.share * 100).toFixed(1)}%`;
  // Colours follow the full-build rank, so a source keeps its colour while others are left out.
  const colored = shares.map((item, index) => ({ ...item, color: recountSourceColor(index) }));
  // Legend items and bar segments are toggle buttons; aria-pressed is "true" while the source is in the view.
  const toggle = (item, prefix = "") => `role="button" tabindex="0" data-recount-source="${escapeHtml(item.key)}" aria-pressed="${!item.excluded}" title="${escapeHtml(prefix)}${t(item.excluded ? EXCLUDED_HINT : INCLUDED_HINT)}"`;
  const bar = colored.filter((item) => !item.excluded).map((item) => `<i style="--mix-color:${item.color};width:${(item.share * 100).toFixed(2)}%" ${toggle(item, `${tParts(item.label)}: ${percent(item)}. `)} aria-label="${escapeHtml(`${tParts(item.label)}: ${percent(item)}`)}"></i>`).join("");
  const legend = colored.map((item) => `<li${item.excluded ? ' class="is-excluded"' : ""} style="--mix-color:${item.color}" ${toggle(item)}><span>${escapeHtml(tParts(item.label))}</span><b>${percent(item)}</b></li>`).join("");
  const summary = colored.map((item) => `${tParts(item.label)} ${percent(item)}`).join(", ");
  const shown = colored.filter((item) => !item.excluded).length;
  const note = shown < colored.length ? `<p class="dummy-recount-mix-note">${t("Showing {shown} of {count} sources", { shown, count: colored.length })} · <a href="#" data-recount-show-all>${t("Show all")}</a></p>` : "";
  return `<div class="dummy-recount-mix"><span class="dummy-recount-mix-title">${t("Share by source over {seconds} s", { seconds: RECOUNT_SPAN_SECONDS })}</span><div class="dummy-recount-mix-bar" role="group" aria-label="${escapeHtml(summary)}">${bar}</div><ul class="dummy-recount-mix-legend">${legend}</ul>${note}</div>`;
}

/**
 * Each damage source's DPS and share over the fixed span, largest first. With `excluded` (the recount card's
 * view-only what-if) DPS and shares come from the timeline without those sources; the excluded ones stay in
 * the list (DPS 0, share 0, `excluded: true`) in their full-build order.
 */
export function recountSourceShares(recount, { excluded = [] } = {}) {
  if (!recount?.timeline) return [];
  const timeline = recount.timeline;
  const windowOf = (source) => {
    const summary = summarizeRecount(source, { span: RECOUNT_SPAN_SECONDS });
    return windowTotals(source, summary.span, { start: summary.startSeconds });
  };
  const full = windowOf(timeline);
  const view = excludeRecountSources(timeline, excluded);
  const totals = view === timeline ? full : windowOf(view);
  return recountSourceRank(timeline)
    .map((key) => {
      const label = timeline.labels?.[key] || key;
      const item = totals.bySource[key];
      if (!item) return { key, label, dps: 0, share: 0, excluded: true };
      return { key, label, dps: item.dps, share: totals.totalDamage > 0 ? item.totalDamage / totals.totalDamage : 0 };
    });
}

/**
 * Total modeled DPS less the excluded sources' part (and their Ill Omen part); null stays null. `parts` is the
 * total by recount source key (see excludedSteadyDps); without it the recount's steady state, which is the
 * same per-source sum on the damage-path builds.
 */
export function recountTotalModeledDps(recount, totalDps, { excluded = excludedSources, parts } = {}) {
  if (!Number.isFinite(totalDps)) return totalDps ?? null;
  return totalDps - excludedSteadyDps(recount, excluded, { parts });
}

/** Collapsed "How this is calculated" details: per-source table and assumptions; "" without a timeline. */
export function recountDetailsMarkup(recount, { detailsOpen = false, excluded = excludedSources } = {}) {
  if (!recount?.timeline) return "";
  const shares = recountSourceShares(recount, { excluded });
  const table = shares.length ? `<table class="dummy-recount-sources"><thead><tr><th scope="col">${t("Source")}</th><th scope="col">${t("DPS over {seconds} s", { seconds: RECOUNT_SPAN_SECONDS })}</th><th scope="col">${t("Share")}</th></tr></thead><tbody>${shares.map((item) => `<tr><th scope="row">${escapeHtml(tParts(item.label))}</th><td>${item.excluded ? t("off") : formatRecountInteger(item.dps)}</td><td>${item.excluded ? t("off") : `${escapeHtml((item.share * 100).toFixed(1))}%`}</td></tr>`).join("")}</tbody></table>` : "";
  const assumptions = (recount.assumptions || []).map((item) => item?.text).filter(Boolean);
  const list = assumptions.length ? `<ul class="dummy-recount-assumptions">${assumptions.map((text) => `<li>${escapeHtml(text)}</li>`).join("")}</ul>` : "";
  return `<details class="dummy-recount-details"${detailsOpen ? " open" : ""}><summary>${t("How this is calculated")}</summary>${table}${list}<p class="damage-bucket-footnote">${t("Values are expected values; the in-game meter varies run to run.")}</p></details>`;
}

// ---------------------------------------------------------------------------------------------
// Damage over time chart (2026-12-01): the same 60 s run the three tiles summarize, per whole second, stacked by source, with
// the running "Average DPS in a span of time" and the build's Sustained DPS as lines. Display only: it reads the recount
// timeline (and the excluded-source view of it) and never changes a figure.

const CHART_NAMED_SOURCES = RECOUNT_SOURCE_COLORS.length;
// SVG user units for the marks (x = seconds × 10, y = 0 … 100), stretched to the plot box; labels are HTML on top.
const VIEW = Object.freeze({ width: 600, height: 100 });
const OTHER_KEY = "__other";

/**
 * The chart's series over the recount span (summarizeRecount's start and span, so the same seconds as the tiles), from the
 * timeline without the `excluded` sources: per whole second the damage of each source ÷ that second's length (DPS). Bands are
 * the included sources among the full build's first five by share (their colour from recountSourceColor), largest at the
 * bottom, then "Other" for every remaining included source (when any deals damage). `total` is the per-second DPS,
 * `average[i]` the cumulative damage to the end of second i ÷ the time so far (the in-game "Average DPS in a span of time").
 * null without a timeline.
 */
export function recountChartSeries(timeline, { span = RECOUNT_SPAN_SECONDS, excluded = [] } = {}) {
  if (!timeline?.total || !timeline.bySource) return null;
  const view = excludeRecountSources(timeline, excluded);
  const summary = summarizeRecount(view, { span });
  const step = view.stepSeconds;
  const startBin = Math.round(summary.startSeconds / step);
  const spanBins = Math.round(summary.span / step);
  const binsPerSecond = Math.max(1, Math.round(1 / step));
  const points = Math.ceil(spanBins / binsPerSecond);
  const seconds = Array.from({ length: points }, (_, i) => Math.min(spanBins, (i + 1) * binsPerSecond) * step);
  const perSecond = (series) => {
    const out = new Float64Array(points);
    for (let i = 0; i < points; i++) {
      const from = i * binsPerSecond, to = Math.min(spanBins, from + binsPerSecond);
      let damage = 0;
      for (let b = from; b < to; b++) damage += series[startBin + b] || 0;
      out[i] = damage / ((to - from) * step);
    }
    return out;
  };
  const rank = recountSourceRank(timeline);
  const included = rank.filter((key) => key in view.bySource);
  const named = included.filter((key) => rank.indexOf(key) < CHART_NAMED_SOURCES);
  const rest = included.filter((key) => rank.indexOf(key) >= CHART_NAMED_SOURCES);
  const bands = named.map((key) => ({ key, label: timeline.labels?.[key] || key, color: recountSourceColor(rank.indexOf(key)), values: perSecond(view.bySource[key]) }));
  if (rest.length) {
    const other = new Float64Array(points);
    for (const key of rest) { const values = perSecond(view.bySource[key]); for (let i = 0; i < points; i++) other[i] += values[i]; }
    if (other.some((value) => value !== 0)) bands.push({ key: OTHER_KEY, label: "Other", color: RECOUNT_OTHER_COLOR, values: other, other: true, keys: rest });
  }
  const total = perSecond(view.total);
  const average = new Float64Array(points);
  let damage = 0;
  for (let i = 0; i < points; i++) {
    const from = i * binsPerSecond, to = Math.min(spanBins, from + binsPerSecond);
    damage += total[i] * (to - from) * step;
    average[i] = damage / seconds[i];
  }
  return { span: summary.span, startSeconds: summary.startSeconds, seconds, bands, total, average, totalDamage: summary.totalDamage, averageDps: summary.averageDps };
}

/** A "nice" axis step for about `count` intervals up to `max`. */
function niceStep(max, count = 4) {
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  return (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10) * power;
}

const axisUnits = [[1e15, "Q"], [1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]];
const axisFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
/** Compact axis label: "2.5 T", "750 B"; Chinese units in Chinese ("2.5万亿"). */
export function formatAxisNumber(value) {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return "0";
  if (usesChineseUnits()) return formatChineseShort(value);
  const entry = axisUnits.find(([size]) => Math.abs(value) >= size);
  return entry ? `${axisFormat.format(value / entry[0])} ${entry[1]}` : axisFormat.format(value);
}

const fixed = (value) => (Math.round(value * 100) / 100).toString();
const pct = (value) => `${(Math.round(value * 1e4) / 100).toString()}%`;
let lastChart = null;

/**
 * The "Damage over time" view (line key, the plot and a "Show as table" details) for the recount panel's second tab; ""
 * without a timeline. `sustainedDps` draws the dashed Sustained line when finite. The marks are an SVG stretched to the plot
 * box (non-scaling strokes); axis and end labels, the crosshair and the tooltip are HTML positioned in percent, so text never
 * stretches and the width follows the panel.
 */
export function recountChartMarkup(recount, { excluded = excludedSources, sustainedDps } = {}) {
  const series = recountChartSeries(recount?.timeline, { excluded: [...excluded] });
  if (!series || !series.seconds.length) return "";
  const sustained = Number.isFinite(sustainedDps) ? sustainedDps : null;
  let peak = 0;
  for (let i = 0; i < series.total.length; i++) peak = Math.max(peak, series.total[i], series.average[i]);
  if (sustained !== null) peak = Math.max(peak, sustained);
  if (!(peak > 0)) peak = 1;
  const stepY = niceStep(peak, 4);
  const maxY = Math.ceil(peak / stepY - 1e-9) * stepY;
  lastChart = { ...series, sustained, maxY };
  const fx = (seconds) => seconds / series.span;              // 0 … 1 across the plot
  const fy = (value) => 1 - value / maxY;                      // 0 (top) … 1 (bottom)
  const vx = (seconds) => fixed(fx(seconds) * VIEW.width);
  const vy = (value) => fixed(fy(value) * VIEW.height);
  const grid = [], labels = [];
  for (let value = 0; value <= maxY + stepY * 1e-6; value += stepY) {
    grid.push(`<line x1="0" x2="${VIEW.width}" y1="${vy(value)}" y2="${vy(value)}" vector-effect="non-scaling-stroke" />`);
    labels.push(`<span class="dummy-recount-chart-y" style="top:${pct(fy(value))}">${escapeHtml(formatAxisNumber(value))}</span>`);
  }
  for (let seconds = 0; seconds <= series.span + 1e-9; seconds += 10) labels.push(`<span class="dummy-recount-chart-x" style="left:${pct(fx(seconds))}">${escapeHtml(t("{seconds} s", { seconds }))}</span>`);
  // Stacked bands: each second's value at the second's end, held back to 0 s from the first second.
  const xs = [0, ...series.seconds];
  const at = (values, index) => values[Math.max(0, index - 1)];
  const lower = new Float64Array(xs.length);
  const gradients = [], areas = [], separators = [];
  series.bands.forEach((band, bandIndex) => {
    const upper = xs.map((_, index) => lower[index] + at(band.values, index));
    const topEdge = xs.map((seconds, index) => `${vx(seconds)},${vy(upper[index])}`);
    const bottomEdge = xs.map((seconds, index) => `${vx(seconds)},${vy(lower[index])}`).reverse();
    gradients.push(`<linearGradient id="recount-band-${bandIndex}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${band.color}" stop-opacity=".9" /><stop offset="1" stop-color="${band.color}" stop-opacity=".45" /></linearGradient>`);
    areas.push(`<polygon points="${[...topEdge, ...bottomEdge].join(" ")}" fill="url(#recount-band-${bandIndex})" />`);
    if (bandIndex < series.bands.length - 1) separators.push(`<polyline points="${topEdge.join(" ")}" vector-effect="non-scaling-stroke" />`);
    upper.forEach((value, index) => { lower[index] = value; });
  });
  const last = series.seconds.length - 1;
  const averagePoints = series.seconds.map((seconds, index) => `${vx(seconds)},${vy(series.average[index])}`).join(" ");
  const averageTop = fy(series.average[last]);
  let sustainedMarks = "", sustainedLabel = "";
  if (sustained !== null) {
    let labelTop = fy(sustained);
    // Keep the two end labels apart (about 12 px of the 192 px plot).
    if (Math.abs(labelTop - averageTop) < 0.065) labelTop = averageTop + (labelTop >= averageTop ? 0.065 : -0.065);
    sustainedMarks = `<line class="dummy-recount-chart-sustained" x1="0" x2="${VIEW.width}" y1="${vy(sustained)}" y2="${vy(sustained)}" vector-effect="non-scaling-stroke" />`;
    sustainedLabel = `<span class="dummy-recount-chart-end is-sustained" style="top:${pct(labelTop)}">${escapeHtml(t("Sustained"))}</span>`;
  }
  const averageLabel = `<span class="dummy-recount-chart-end is-average" style="top:${pct(averageTop)}">${escapeHtml(t("Average"))}</span>`;
  const peakIndex = series.total.reduce((best, value, index) => value > series.total[best] ? index : best, 0);
  const aria = t("Damage Chart: average {average} DPS over {seconds} s, highest second {peak} at {time} s", { average: formatShortNumber(series.averageDps), seconds: fixed(series.span), peak: formatShortNumber(series.total[peakIndex]), time: fixed(series.seconds[peakIndex]) });
  const svg = `<svg class="dummy-recount-chart-svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>${gradients.join("")}</defs><g class="dummy-recount-chart-grid">${grid.join("")}</g><g class="dummy-recount-chart-areas">${areas.join("")}</g><g class="dummy-recount-chart-separators">${separators.join("")}</g>${sustainedMarks}<polyline class="dummy-recount-chart-average" points="${averagePoints}" vector-effect="non-scaling-stroke" /></svg>`;
  const key = `<ul class="dummy-recount-chart-key"><li class="is-average">${t("Average")}</li>${sustained !== null ? `<li class="is-sustained">${t("Sustained")}</li>` : ""}</ul>`;
  const rows = [];
  for (let end = 10; end <= series.span + 1e-9; end += 10) {
    const index = series.seconds.findIndex((seconds) => seconds >= end - 1e-9);
    if (index < 0) break;
    let damage = 0, length = 0;
    for (let i = 0; i <= index; i++) if (series.seconds[i] > end - 10 + 1e-9) { const span = series.seconds[i] - (i ? series.seconds[i - 1] : 0); damage += series.total[i] * span; length += span; }
    rows.push(`<tr><th scope="row">${escapeHtml(t("{seconds} s", { seconds: end - 10 }))}–${escapeHtml(t("{seconds} s", { seconds: end }))}</th><td>${escapeHtml(formatShortNumber(length > 0 ? damage / length : 0))}</td><td>${escapeHtml(formatShortNumber(series.average[index]))}</td></tr>`);
  }
  const table = `<details class="dummy-recount-chart-table"><summary>${t("Show as table")}</summary><table class="dummy-recount-sources"><thead><tr><th scope="col">${t("Time")}</th><th scope="col">${t("DPS")}</th><th scope="col">${t("Average so far")}</th></tr></thead><tbody>${rows.join("")}</tbody></table></details>`;
  const plot = `<div class="dummy-recount-chart-plot" data-recount-chart tabindex="0" role="img" aria-label="${escapeHtml(aria)}"><div class="dummy-recount-chart-area">${svg}<i class="dummy-recount-chart-cross" hidden></i>${labels.join("")}${averageLabel}${sustainedLabel}<div class="dummy-recount-chart-tip" hidden></div></div></div>`;
  return `<div class="dummy-recount-chart">${key}${plot}${table}</div>`;
}

/** Index of the second nearest to plot fraction `fraction` (0 = 0 s, 1 = the span's end). */
function chartIndexAt(fraction) {
  if (!lastChart) return -1;
  const seconds = fraction * lastChart.span;
  let best = 0;
  lastChart.seconds.forEach((value, index) => { if (Math.abs(value - seconds) < Math.abs(lastChart.seconds[best] - seconds)) best = index; });
  return best;
}

function showChartPoint(plot, index) {
  const series = lastChart;
  if (!series || index < 0 || index >= series.seconds.length) return;
  plot.dataset.chartIndex = String(index);
  const fraction = series.seconds[index] / series.span;
  const cross = plot.querySelector(".dummy-recount-chart-cross");
  if (cross) { cross.style.left = pct(fraction); cross.hidden = false; }
  const tip = plot.querySelector(".dummy-recount-chart-tip");
  if (!tip) return;
  tip.replaceChildren();
  const head = document.createElement("div");
  head.className = "dummy-recount-chart-tip-head";
  head.textContent = t("{seconds} s", { seconds: fixed(series.seconds[index]) });
  tip.append(head);
  const list = document.createElement("div");
  list.className = "dummy-recount-chart-tip-rows";
  const row = (value, label, { color, kind, divider } = {}) => {
    const item = document.createElement("div");
    item.className = `dummy-recount-chart-tip-row${divider ? " is-divided" : ""}`;
    const strong = document.createElement("b");
    strong.textContent = formatShortNumber(value);
    const name = document.createElement("span");
    if (color || kind) {
      const swatch = document.createElement("i");
      swatch.className = `dummy-recount-chart-swatch${kind ? ` is-${kind}` : ""}`;
      if (color) swatch.style.setProperty("--mix-color", color);
      name.append(swatch);
    }
    name.append(document.createTextNode(label));
    item.append(strong, name);
    list.append(item);
  };
  for (const band of [...series.bands].reverse()) row(band.values[index], band.other ? t("Other") : tParts(band.label), { color: band.color });
  row(series.total[index], t("Total"), { divider: true });
  row(series.average[index], t("Average so far"), { kind: "average" });
  if (series.sustained !== null) row(series.sustained, t("Sustained"), { kind: "sustained" });
  tip.append(list);
  tip.hidden = false;
  tip.style.left = pct(fraction);
  tip.classList.toggle("is-left", fraction > 0.55);
}

function hideChartPoint(plot) {
  if (!plot) return;
  delete plot.dataset.chartIndex;
  const cross = plot.querySelector(".dummy-recount-chart-cross");
  if (cross) cross.hidden = true;
  const tip = plot.querySelector(".dummy-recount-chart-tip");
  if (tip) tip.hidden = true;
}

if (typeof document !== "undefined" && document.addEventListener) {
  let hovered = null;
  document.addEventListener("pointermove", (event) => {
    const plot = event.target?.closest?.("[data-recount-chart]");
    if (hovered && hovered !== plot && document.activeElement !== hovered) hideChartPoint(hovered);
    hovered = plot || null;
    if (!plot) return;
    const rect = plot.querySelector(".dummy-recount-chart-area")?.getBoundingClientRect?.();
    if (!rect || !(rect.width > 0)) return;
    // Rect and pointer are in the same (zoomed) space, so the ratio needs no page-zoom correction.
    showChartPoint(plot, chartIndexAt(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))));
  });
  document.addEventListener("pointerout", (event) => {
    const plot = event.target?.closest?.("[data-recount-chart]");
    if (!plot || plot.contains(event.relatedTarget) || document.activeElement === plot) return;
    hideChartPoint(plot);
    if (hovered === plot) hovered = null;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    const plot = event.target?.closest?.("[data-recount-chart]");
    if (!plot || !lastChart) return;
    event.preventDefault();
    const lastIndex = lastChart.seconds.length - 1;
    const current = plot.dataset.chartIndex === undefined ? -1 : Number(plot.dataset.chartIndex);
    const next = event.key === "Home" ? 0 : event.key === "End" ? lastIndex
      : current < 0 ? (event.key === "ArrowLeft" ? lastIndex : 0)
      : Math.min(lastIndex, Math.max(0, current + (event.key === "ArrowRight" ? 1 : -1)));
    showChartPoint(plot, next);
  });
  document.addEventListener("focusout", (event) => {
    const plot = event.target?.closest?.("[data-recount-chart]");
    if (plot && plot !== hovered) hideChartPoint(plot);
  });
}

// ---------------------------------------------------------------------------------------------
// Recount panel tabs (user request 2026-12-01): "Estimated damage (Level 85)" (the tiles) and "Damage over time" (the chart).
// The chosen tab is a per-viewer convenience in localStorage (never the build); every access is guarded.

export const RECOUNT_TAB_STORAGE_KEY = "tli-builder:recount-tab:v1";
export const RECOUNT_TABS = Object.freeze(["tiles", "chart"]);
let currentTab = null;

/** The remembered recount tab ("tiles" by default, also when storage is missing or throws). */
export function recountTab() {
  if (currentTab) return currentTab;
  let stored = null;
  try { stored = globalThis.localStorage?.getItem(RECOUNT_TAB_STORAGE_KEY) ?? null; } catch { stored = null; }
  currentTab = RECOUNT_TABS.includes(stored) ? stored : "tiles";
  return currentTab;
}

/** Choose the recount tab and remember it (an unknown value is ignored). */
export function setRecountTab(tab) {
  if (!RECOUNT_TABS.includes(tab)) return;
  currentTab = tab;
  try { globalThis.localStorage?.setItem(RECOUNT_TAB_STORAGE_KEY, tab); } catch { /* storage unavailable: kept for this page only */ }
}

/** Show `tab` in a rendered panel without re-rendering it. */
function applyRecountTab(panel, tab) {
  for (const button of panel.querySelectorAll("[data-recount-tab]")) {
    const selected = button.dataset.recountTab === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  for (const view of panel.querySelectorAll("[data-recount-view]")) view.hidden = view.dataset.recountView !== tab;
  if (tab !== "chart") panel.querySelectorAll("[data-recount-chart]").forEach(hideChartPoint);
}

if (typeof document !== "undefined" && document.addEventListener) {
  const choose = (button, focus) => {
    const panel = button.closest(".dummy-recount-panel");
    if (!panel) return;
    setRecountTab(button.dataset.recountTab);
    applyRecountTab(panel, recountTab());
    if (focus) panel.querySelector(`[data-recount-tab="${recountTab()}"]`)?.focus();
  };
  document.addEventListener("click", (event) => {
    const button = event.target?.closest?.("[data-recount-tab]");
    if (button) choose(button, false);
  });
  document.addEventListener("keydown", (event) => {
    const button = event.target?.closest?.("[data-recount-tab]");
    if (!button) return;
    const index = RECOUNT_TABS.indexOf(button.dataset.recountTab);
    const next = event.key === "ArrowRight" ? (index + 1) % RECOUNT_TABS.length
      : event.key === "ArrowLeft" ? (index - 1 + RECOUNT_TABS.length) % RECOUNT_TABS.length
      : event.key === "Home" ? 0 : event.key === "End" ? RECOUNT_TABS.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    const target = button.closest(".dummy-recount-panel")?.querySelector(`[data-recount-tab="${RECOUNT_TABS[next]}"]`);
    if (target) choose(target, true);
  });
}

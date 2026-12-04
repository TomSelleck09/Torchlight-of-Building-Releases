import { statSheetModel } from "./stat-sheet.js";
import { statSheetPanelModel } from "./stat-sheet-panel.js";
import { formatShortNumber, toggleNumberMarkup } from "./dummy-recount-panel.js";
import { summarizeRecount } from "./dummy-recount.js";
import { ALL_SKILLS, skillDamageWindows } from "./sidebar-skill-damage.js";
import { displayGameText, t } from "./i18n.js";
import { damageLimitAriaSummary, damageLimitRows, damageLimitTooltipHtml } from "./damage-limit-tooltip.js";
import { recountWindowLimit } from "./damage-limit.js";
import { killTimePickersMarkup } from "./kill-time-tooltip.js";

export { ALL_SKILLS };

// Left stats sidebar of the tabbed layout (2026-10-29, step 1 of the user-approved layout; design reference
// research/layout-mockup-2026-10-29/). It restates figures the stat sheet already computes (src/stat-sheet.js statSheetModel,
// src/stat-sheet-panel.js statSheetPanelModel) for the selected skill: no number is calculated here.

// The sidebar recount reads the first 60 s of the dummy timeline (user request 2026-10-30; the timeline is simulated for 60 s, so
// this reads no further than it). The in-game 54 s reference comparisons in the tests stay 54 s.
export const SIDEBAR_RECOUNT_SECONDS = 60;

// The planner's four headline figures as rows (`figureRows`, not rendered): sustained, the first 5 s and 20 s windows and the 60 s
// average. The sidebar no longer shows the first 5 s / 20 s rows (user request 2026-12-01), but tools and tests read these figures
// (scripts/fingerprint.mjs, scripts/plumbing-checks.mjs, the fixture pins), so the model keeps them under the old keys.
export const SIDEBAR_FIGURE_KEYS = ["sustained", "five", "twenty", "recount"];
const figureRowsOf = (figures) => SIDEBAR_FIGURE_KEYS.map((key) => ({ key, value: figures[key] }));

// `zero`: the row's reading when the stat sheet has no figure for it (no Main Skill, or a skill-dependent row), so the
// Offence group keeps its five rows (user request 2026-10-30: "fill in 0 where it makes sense"). Crit damage reads the base 150% and
// Max Energy Shield stays listed at 0 (user answers 2026-10-30).
const OFFENCE_ROWS = [
  { label: "Crit chance", from: ["Crit chance", "Minion crit chance"], zero: "0%" },
  { label: "Crit damage", from: ["Crit multiplier", "Minion crit damage"], zero: "150%" },
  { label: "Cast Speed", from: ["Cast Speed"], zero: "+0%" },
  { label: "Attack Speed", from: ["Attack Speed"], zero: "+0%" },
  { label: "Uses per second", from: ["Uses per second"], zero: "0" }
];
const DEFENCE_ROWS = [
  { label: "Max Life", from: ["Max Life"] },
  { label: "Max Energy Shield", from: ["Max Energy Shield"], zero: "0" }
];
const ELEMENTS = ["Fire", "Cold", "Lightning", "Erosion"];

const tabRows = (panel, key) => (panel.tabs.find((tab) => tab.key === key)?.sections || []).flatMap((section) => section.rows);
function pickRows(rows, wanted) {
  return wanted.map((item) => {
    const row = item.from.map((label) => rows.find((entry) => entry.label === label)).find(Boolean);
    if (row) return { label: item.label, value: row.value, detail: row.detail || "", title: row.title || "" };
    return item.zero === undefined ? null : { label: item.label, value: item.zero, detail: "" };
  }).filter(Boolean);
}

// "+228.36% · ×0.78 additional" as one figure (user 2026-10-30: not so busy): (1 + increased) × additional − 1. The hover keeps both parts.
const SPEED_PARTS = /^\+?(-?[\d.]+)% · ×([\d.]+) additional$/;
export function combinedSpeedRow(row) {
  const parts = String(row.value).match(SPEED_PARTS);
  if (!parts) return row;
  const combined = ((1 + Number(parts[1]) / 100) * Number(parts[2]) - 1) * 100;
  return { ...row, value: `${combined < 0 ? "" : "+"}${combined.toFixed(2)}%`, title: [row.value, row.title].filter(Boolean).join("\n") };
}

/**
 * The sidebar's figures for one planner pass: damage windows, offence / defence rows and the Config link counts. `selectedKey` is the
 * picker's choice: ALL_SKILLS (or nothing) shows the build's totals, a skill its own damage (src/sidebar-skill-damage.js); the
 * offence / defence rows follow the stat sheet's skill (the Main Skill with "All skills").
 */
export function statsSidebarModel(planner, selectedKey, resources, format) {
  let allSkills = selectedKey === undefined || selectedKey === null || selectedKey === "" || selectedKey === ALL_SKILLS;
  const model = statSheetModel(planner, allSkills ? undefined : selectedKey, resources);
  // A saved choice no longer on the board reads as "All skills" (the stat sheet falls back to the Main Skill).
  if (!model.options.some((skill) => skill.setupKey === selectedKey || skill.name === selectedKey)) allSkills = true;
  const view = sidebarTotalsModel(planner, model, format);
  const options = model.options.map((skill) => ({ value: skill.setupKey || skill.name, name: skill.name, selected: !allSkills && skill === model.skill, baseLevel: skill.baseLevel, addedLevels: Number(skill.addedLevels) || 0 }));
  if (!options.length) return { ...view, options };
  // Its icon is the Main Skill's (user request 2026-11-22: not the Σ).
  const mainSkillName = (planner?.mainSkill && model.options.find((skill) => skill.setupKey === planner.mainSkill.setupKey || skill.name === planner.mainSkill.name)?.name) || model.options[0]?.name || "";
  const all = { value: ALL_SKILLS, name: "All skills", all: true, iconName: mainSkillName, selected: allSkills || !options.some((option) => option.selected), baseLevel: null, addedLevels: 0 };
  if (all.selected || !model.skill) return { ...view, options: [all, ...options], skillName: model.skill?.name || "", allSkills: true };
  // One skill: its own rows. Wholly its own build (every row with damage is this skill's) keeps the build's figures unsummed.
  const own = skillDamageWindows(planner, model.skill.setupKey, SIDEBAR_RECOUNT_SECONDS);
  // The damage limit counts all your damage: its hover keeps the build's totals ("All skills"), whichever skill is picked.
  const damageLimit = planner.dummyRecount?.damageLimit ? sidebarTotalsModel(planner, statSheetModel(planner, undefined, resources), format).damageLimit : null;
  const beamSetup = model.skill.name === "Scorching Beam";
  // Pathless (an Ignite-only beam build): the recount rows (60 s average, highest and last 5 s) are timeline-derived like the recount was,
  // so they keep the skill's own share; the path windows (sustained, first 5 s / 20 s) read the beam's totals or 0.
  const TIMELINE_KEYS = ["recount", "highest", "last"];
  const figure = (key, attributed) => {
    if (!own.modeled) return 0;
    const total = view.figures[key];
    if (own.whole && view.modeled) return total;
    if (own.pathless && !TIMELINE_KEYS.includes(key)) return beamSetup && view.modeled ? total : 0;
    return attributed;
  };
  const figures = Object.fromEntries(Object.keys(view.figures).map((key) => [key, figure(key, own[key])]));
  const damage = view.damage.map((item) => ({ ...item, value: figures[item.key],
    note: item.note.replace(/^Total modeled DPS: steady state, every source/, `${model.skill.name}'s own DPS: steady state, its hits, own DoT, the ailments it inflicts and the Reaps settling them`).replace(/^Average DPS/, `${model.skill.name}'s average DPS`)
      .replace(/^Best 5-second window/, `${model.skill.name}'s best 5-second window`).replace(/^The last 5 seconds/, `${model.skill.name}'s last 5 seconds`) }));
  return { ...view, options: [all, ...options], damage, figures, figureRows: figureRowsOf(figures), damageLimit, modeled: own.modeled, notModeled: own.modeled ? "" : `Damage not modeled for ${model.skill.name}`, allSkills: false };
}

function sidebarTotalsModel(planner, model, format) {
  const panel = statSheetPanelModel(model, planner, format);
  const timeline = planner.dummyRecount?.timeline;
  const modeledSource = (planner.damageSources || []).some((source) => source.status === "modeled" && source.name === model.skill?.name);
  const modeled = Boolean((model.beam && planner.nativeHitCycle) || (timeline && modeledSource));
  const fiveSeconds = model.paths?.fiveSeconds?.totalDps ?? (Number.isFinite(model.dummyFiveSecondDamage) ? model.dummyFiveSecondDamage / 5 : null);
  let summary = null;
  try { summary = timeline ? summarizeRecount(timeline, { span: SIDEBAR_RECOUNT_SECONDS }) : null; } catch { summary = null; }
  // The four rows always show; without modeled damage each reads 0 (user request 2026-10-30), and a chosen but unmodeled
  // skill is named in the Damage heading's tooltip (`notModeled`).
  const value = (figure) => (modeled ? figure : 0);
  // The rows read like the in-game training dummy recount (user request 2026-12-01): Sustained, then over one 60 s run starting clean
  // the average ("Average DPS in a span of time"), the best 5 s ("Highest DPS in 5s") and the last 5 s ("Average DPS in 5s"). The first
  // 5 s / 20 s windows are no longer rows; they stay in `figures` (and on the planner, the Calculations page's damage paths).
  const figures = {
    sustained: value(model.totalDps), five: value(fiveSeconds), twenty: value(model.dummyDps),
    recount: value(summary ? summary.averageDps : null), highest: value(summary ? summary.highest5sDps : null), last: value(summary ? summary.last5sDps : null)
  };
  const damage = [
    { key: "sustained", label: "Sustained", value: figures.sustained, note: "Total modeled DPS: steady state, every source as dealt to the dummy" },
    { key: "recount", label: `${SIDEBAR_RECOUNT_SECONDS} s average`, value: figures.recount, note: `Average DPS over a ${SIDEBAR_RECOUNT_SECONDS} s run on the level 85 dummy, starting clean, like the in-game recount's average` },
    { key: "highest", label: "Highest 5 s", value: figures.highest, note: `Best 5-second window in that ${SIDEBAR_RECOUNT_SECONDS} s run, like the in-game Highest DPS in 5s` },
    { key: "last", label: "Last 5 s", value: figures.last, note: `The last 5 seconds of that ${SIDEBAR_RECOUNT_SECONDS} s run, like the in-game Average DPS in 5s` }
  ];
  const notModeled = !modeled && model.skill?.name ? `Damage not modeled for ${model.skill.name}` : "";
  // The game's damage limit beside the build's figures (user decision 2026-12-01): the rows stay uncapped; the hover shows what the dummy
  // takes under 3 T per 0.2 s (src/damage-limit-tooltip.js). Always the build's totals, also when one skill is picked: the limit counts all.
  // The highest / last 5 s companions are computed here from the timeline (display only; the planner's damageLimit is unchanged).
  let windowLimit = null;
  try { windowLimit = planner.dummyRecount?.damageLimit ? recountWindowLimit(timeline, SIDEBAR_RECOUNT_SECONDS) : null; } catch { windowLimit = null; }
  const damageLimit = modeled ? damageLimitRows(planner.dummyRecount?.damageLimit && { ...planner.dummyRecount.damageLimit, ...windowLimit }, damage) : null;
  const offence = pickRows(tabRows(panel, "offense").concat(tabRows(panel, "utility")), OFFENCE_ROWS).map(combinedSpeedRow);
  const defence = pickRows(tabRows(panel, "defense"), DEFENCE_ROWS);
  const resistances = ELEMENTS.map((element) => {
    const entry = (model.resistanceEntries || []).find((item) => item.element === element);
    return { element, value: entry ? entry.effective : 0 };
  });
  return {
    skillName: model.skill?.name || "",
    modeled, notModeled, damage, figures, figureRows: figureRowsOf(figures), offence, defence, resistances, damageLimit,
    assumptions: (planner.assumptions || []).length,
    warnings: (planner.warnings || []).length
  };
}

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const levelText = (option) => Number.isFinite(option.baseLevel) ? `Lv.${option.baseLevel}${option.addedLevels ? ` <span class="skill-level-bonus${option.addedLevels < 0 ? " negative" : ""}">${option.addedLevels > 0 ? "+" : ""}${option.addedLevels}</span>` : ""}` : "";

/**
 * Main skill picker (user request 2026-10-29: "fit the style of the planner"): a button showing the skill's round icon, name
 * and level with a gold ▾ that opens a listbox (icon + name + level per option). `icon(name)` returns the skill icon markup.
 * Keyboard and selection are wired in src/app.js (aria-haspopup=listbox, arrow keys, Home / End, Enter, Esc).
 */
export function sidebarSkillPickerMarkup(view, escapeHtml, icon = () => "", killTime = null) {
  const selected = view.options.find((option) => option.selected) || view.options[0];
  // The Timemark kill-time dropdowns (src/kill-time-tooltip.js) sit right of the tab when the app passes its view (display only).
  const frame = (inner) => `<div class="stat-sheet-banner sidebar-damage sidebar-skill-picker"><section class="dummy-recount-panel"><header class="dummy-recount-head${killTime ? " killtime-head" : ""}"><span class="dummy-recount-tab" id="sidebar-skill-label">${t("Main skill")}</span>${killTime ? killTimePickersMarkup(killTime.prefs) : ""}</header><div class="sidebar-skill-body">${inner}</div></section></div>`;
  // No skill on the board (user request 2026-10-30): the box opens the skill board's picker for Active skill slot 1, the Main
  // Skill slot (src/app.js, data-sidebar-skill-add).
  if (!selected) return frame(`<button type="button" id="sidebar-skill" class="sidebar-skill-button sidebar-skill-add" aria-label="${t("Choose a main skill")}" data-sidebar-skill-add><span id="sidebar-skill-button-text" class="sidebar-skill-current"><span class="sidebar-skill-icon sidebar-skill-empty" aria-hidden="true">+</span><span class="sidebar-skill-text"><strong>${t("Choose a main skill")}</strong></span></span></button>`);
  // "All skills" (user request 2026-11-22): the Main Skill's icon, no level (the gold Σ only when no Main Skill is known).
  const body = (option) => `${option.all ? (option.iconName ? icon(option.iconName) : '<span class="sidebar-skill-icon sidebar-skill-all" aria-hidden="true">Σ</span>') : icon(option.name)}<span class="sidebar-skill-text"><strong>${escapeHtml(option.all ? t(option.name) : displayGameText("skill", option.name))}</strong><small>${levelText(option)}</small></span>`;
  const options = view.options.map((option, index) => `<li role="option" id="sidebar-skill-option-${index}" class="sidebar-skill-option${option.selected ? " selected" : ""}" data-sidebar-skill-value="${escapeHtml(option.value)}" aria-selected="${option.selected ? "true" : "false"}">${body(option)}</li>`).join("");
  return frame(`<button type="button" id="sidebar-skill" class="sidebar-skill-button" aria-haspopup="listbox" aria-expanded="false" aria-controls="sidebar-skill-list" aria-labelledby="sidebar-skill-label sidebar-skill-button-text" data-sidebar-skill-toggle><span id="sidebar-skill-button-text" class="sidebar-skill-current">${body(selected)}</span><b class="sidebar-skill-caret" aria-hidden="true">▾</b></button><ul id="sidebar-skill-list" class="sidebar-skill-list" role="listbox" tabindex="-1" aria-labelledby="sidebar-skill-label" hidden>${options}</ul>`);
}

/**
 * The kill-time indicator's inputs for this view: the Sustained figure the sidebar shows and the skill whose one use the basic-monster
 * check reads (the picker's skill, the Main Skill under "All skills").
 */
export function sidebarKillTimeInputs(planner, view) {
  const picked = view.allSkills === false ? view.options.find((option) => option.selected && !option.all)?.value : null;
  // allSkills: Ill Omen's stacks come from the whole build's damage over time, so it is counted under "All skills" only.
  return { sustainedDps: view.figures?.sustained, setupKey: picked || planner?.mainSkill?.setupKey || null, modeled: Boolean(view.modeled), allSkills: view.allSkills !== false };
}

/**
 * The damage rows' hover (#planner-tooltip, src/app.js): the damage limit's table over the build's totals, with each row's own note kept.
 * Empty when the build has no limit figures (no modeled damage or no engine timeline).
 */
export function sidebarDamageLimitHtml(view) {
  if (!view?.damageLimit) return "";
  const notes = (view.damage || []).map((item) => ({ label: item.key === "recount" ? t("{seconds} s average", { seconds: SIDEBAR_RECOUNT_SECONDS }) : t(item.label), note: item.note || "" }));
  return damageLimitTooltipHtml(view.damageLimit, { notes, recountSeconds: SIDEBAR_RECOUNT_SECONDS, wholeBuild: view.allSkills === false });
}

/** Sidebar markup (the existing stat-sheet, recount and stat-section classes). */
// Spare height per visible row, capped so an almost empty sidebar keeps sensible rows (the rest goes between the blocks). Short of
// room (a window under the 950 px design height) the rows tighten, down to the floor; past that the page scrolls.
export const SIDEBAR_MAX_ROW_EXTRA = 9;
export const SIDEBAR_MIN_ROW_EXTRA = -5;
export function sidebarRowExtra(spare, rows) {
  return rows > 0 ? Math.max(SIDEBAR_MIN_ROW_EXTRA, Math.min(SIDEBAR_MAX_ROW_EXTRA, spare / rows)) : 0;
}

/** Hands the sidebar's spare height (its min-height, see src/styles.css, past its content) to its rows evenly (user 2026-10-30). */
export function fitSidebarSpacing(sidebar) {
  if (!sidebar?.clientHeight) return; // Hidden (Calculations, Builds): refit when it shows.
  sidebar.style.removeProperty("--sidebar-row-extra");
  const style = getComputedStyle(sidebar), blocks = [...sidebar.children];
  const natural = blocks.reduce((sum, block) => sum + block.offsetHeight, 0) + (parseFloat(style.rowGap) || 0) * Math.max(0, blocks.length - 1);
  const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  // Content taller than the min-height sets clientHeight itself, so the shortfall is measured from the min-height.
  const contentTall = sidebar.clientHeight <= natural + padding + 3, minHeight = parseFloat(style.minHeight) || 0;
  const spare = (contentTall && minHeight ? minHeight : sidebar.clientHeight) - padding - natural;
  const visible = (selector) => [...sidebar.querySelectorAll(selector)].filter((row) => row.getClientRects().length).length;
  // The resistance cards sit two to a line. 2 px stay unspent: zoomed layout rounds row heights up, and the gaps take what is left.
  const lines = visible(".stat-sheet-row,.dummy-recount-row") + Math.ceil(visible(".sidebar-resistances article") / 2);
  sidebar.style.setProperty("--sidebar-row-extra", `${sidebarRowExtra(spare - 2, lines).toFixed(2)}px`);
}

export function statsSidebarMarkup(view, format, escapeHtml, icon, killTime = null) {
  const row = (item) => `<div class="stat-sheet-row"${item.title ? ` title="${escapeHtml(item.title)}"` : ""}><span class="stat-row-label">${escapeHtml(t(item.label))}</span><strong class="stat-row-value">${escapeHtml(item.value)}${item.detail ? `<small>${escapeHtml(item.detail)}</small>` : ""}</strong></div>`;
  // Offence / Defence headings: the Damage panel heading-tab style, no row count (user request 2026-10-29).
  // The section key (its data attribute and the closed-section memory) stays English; the heading is shown in the language.
  const section = (key, body, title = t(key)) => `<details class="stat-section" open data-sidebar-section="${escapeHtml(key.toLowerCase())}"><summary class="sidebar-section-head"><span class="sidebar-section-tab">${escapeHtml(title)}</span></summary><div class="stat-section-body">${body}</div></details>`;
  // With the damage limit's figures each row opens the one damage-limit tooltip on hover or focus (it keeps the row's note); else the note
  // stays the row's native title.
  const limitSummary = damageLimitAriaSummary(view.damageLimit);
  const rowLabel = (item) => (item.key === "recount" ? t("{seconds} s average", { seconds: SIDEBAR_RECOUNT_SECONDS }) : t(item.label));
  const rowHover = (item) => view.damageLimit
    ? ` data-damage-limit="${escapeHtml(item.key)}" tabindex="0" aria-describedby="planner-tooltip" aria-label="${escapeHtml(`${rowLabel(item)}: ${Number.isFinite(item.value) ? formatShortNumber(item.value) : "—"}. ${limitSummary}`)}"`
    : ` title="${escapeHtml(item.note)}"`;
  const damageRow = (item, hero) => `<div class="dummy-recount-row${hero ? " dummy-recount-hero" : ""}"${rowHover(item)}><span class="dummy-recount-label">${escapeHtml(rowLabel(item))}</span>${Number.isFinite(item.value) ? toggleNumberMarkup(`sidebar:${item.key}`, item.value, { className: "dummy-recount-value" }) : '<strong class="dummy-recount-value">—</strong>'}</div>`;
  const [hero, ...rest] = view.damage;
  const headingNote = view.notModeled ? ` title="${escapeHtml(view.notModeled)}"` : "";
  const damage = `<section class="dummy-recount-panel" aria-label="${t("Estimated damage")}"><header class="dummy-recount-head"><span class="dummy-recount-tab"${headingNote}>${t("Estimated damage (Level 85)")}</span></header><div class="dummy-recount-body">${damageRow(hero, true)}<div class="dummy-recount-pair sidebar-recount-trio">${rest.map((item) => damageRow(item, false)).join("")}</div></div></section>`;
  const resistanceGrid = `<div class="resistance-grid sidebar-resistances">${view.resistances.map((item) => `<article class="${item.element.toLowerCase()}"><span><i class="sidebar-element sidebar-element-${item.element.toLowerCase()}" aria-hidden="true"></i>${escapeHtml(t(item.element))}</span><strong>${escapeHtml(`${format(item.value)}%`)}</strong></article>`).join("")}</div>`;
  const offence = view.offence.length ? section("Offence", view.offence.map(row).join("")) : "";
  const defence = section("Defence", view.defence.map(row).join("") + resistanceGrid);
  return `${sidebarSkillPickerMarkup(view, escapeHtml, icon, killTime)}<div class="stat-sheet-banner sidebar-damage">${damage}</div><div class="sidebar-stat-sections">${offence}${defence}</div>`;
}

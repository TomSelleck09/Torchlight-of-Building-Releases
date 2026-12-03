// Markup of the stats sidebar's Timemark kill-time indicator (user-approved design 2026-12-03): the tier and boss dropdowns in the
// Main skill heading and their own hovers (the tier's checks, the chosen boss); the Sustained number is unchanged. Logic in src/kill-time.js; wiring in src/app.js.
import { escapeHtml } from "./html.js";
import { formatShortNumber } from "./dummy-recount-panel.js";
import { t } from "./i18n.js";
import { CURRENT_SEASON, MONSTER_LIFE, STANDARD_MAP_LIFE_FACTOR } from "./data/game/monster-life-ss14.js";
import { KILL_TIME_BOSSES, KILL_TIME_NONE, KILL_TIME_RULES, KILL_TIME_TIERS, bossKillTime, killTimeChecks, perUseDamage } from "./kill-time.js";

const SEASON = MONSTER_LIFE[CURRENT_SEASON];
export const KILL_TIME_TIER_LABELS = Object.freeze({ [KILL_TIME_NONE]: "None", ...Object.fromEntries(KILL_TIME_TIERS.map((key) => [key, SEASON.tiers[key].label])) });
export const KILL_TIME_BOSS_LABELS = Object.freeze({ [KILL_TIME_NONE]: "None", TM7: SEASON.travelers.TM7.label, TM8: SEASON.travelers.TM8.label, Profound: SEASON.travelers.Profound.label, SS20: SEASON.ss20.label });
// The buttons show short labels (the heading row is narrow); the lists show the full ones.
const SHORT_LABELS = { tier: KILL_TIME_TIER_LABELS, boss: { [KILL_TIME_NONE]: "None", TM7: "TM7 Trav.", TM8: "TM8 Trav.", Profound: "Prof. Trav.", SS20: "SS20" } };
const STATUS_WORD = { pass: "Pass", near: "Near", fail: "Fail" };
const CHECK_LABEL = { basic: "Basic monster", elite: "Elite", boss: "Map Boss" };

/** Seconds as "2.41 s", "38.2 s" or "3.4 min"; never "Infinity". */
export function formatKillSeconds(seconds) {
  if (!Number.isFinite(seconds)) return "—";
  if (seconds >= 120) return `${(seconds / 60).toFixed(1)} min`;
  if (seconds > 0 && seconds < 0.01) return `${seconds.toPrecision(1)} s`;
  return `${seconds >= 10 ? seconds.toFixed(1) : seconds.toFixed(2)} s`;
}

/**
 * The indicator's whole view for one render: the checks against the chosen tier, the chosen boss's kill time, and the inputs.
 * `sustainedDps` is the Sustained figure the sidebar shows (it follows the Main skill picker); `setupKey` the picker's skill, the
 * Main Skill under "All skills". Null `sustainedDps` (nothing modeled) gives no state.
 */
export function sidebarKillTime(planner, { sustainedDps, setupKey, prefs, modeled = true }) {
  const dps = modeled ? Math.max(0, Number(sustainedDps) || 0) : 0;
  const perUse = perUseDamage(planner, setupKey, dps);
  // "None": no checks (no tier hover) / no boss (no boss hover).
  const checks = prefs.tier === KILL_TIME_NONE ? null : killTimeChecks({ sustainedDps: dps, perUse, tier: prefs.tier, mapModifiers: prefs.mapModifiers });
  return { prefs, dps, perUse, checks, boss: prefs.boss === KILL_TIME_NONE ? null : bossKillTime(prefs.boss, dps), state: checks ? checks.state : null };
}

const listbox = (kind, label, labels, current, extra = "") => {
  const options = Object.entries(labels).map(([value, text], index) => `<li role="option" id="killtime-${kind}-option-${index}" class="sidebar-skill-option killtime-option${value === current ? " selected" : ""}" data-killtime-value="${escapeHtml(value)}" aria-selected="${value === current ? "true" : "false"}"><span class="sidebar-skill-text"><strong>${escapeHtml(t(text))}</strong></span></li>`).join("");
  // Each dropdown's own hover (user request 2026-12-03): the tier's checks on the tier box, the boss on the boss box; none at "None".
  const tooltip = current === KILL_TIME_NONE ? "" : ` data-kill-time="${kind}" aria-describedby="planner-tooltip"`;
  return `<div class="killtime-picker killtime-picker-${kind}"><button type="button" id="killtime-${kind}" class="killtime-button" aria-haspopup="listbox" aria-expanded="false" aria-controls="killtime-${kind}-popover" aria-label="${escapeHtml(`${t(label)}: ${t(labels[current])}`)}" data-killtime-toggle="${kind}"${tooltip}><span class="killtime-current">${escapeHtml(t(SHORT_LABELS[kind][current]))}</span><b class="sidebar-skill-caret" aria-hidden="true">▾</b></button><div id="killtime-${kind}-popover" class="killtime-popover" hidden><ul id="killtime-${kind}-list" class="killtime-list" role="listbox" tabindex="-1" aria-label="${escapeHtml(t(label))}" data-killtime-list="${kind}">${options}</ul>${extra}</div></div>`;
};

/** The two dropdowns of the Main skill heading row (tier, with the map-modifier switch in its popover; boss). */
export function killTimePickersMarkup(prefs) {
  if (!prefs) return "";
  const mapSwitch = `<button type="button" class="killtime-map-switch" role="switch" aria-checked="${prefs.mapModifiers ? "true" : "false"}" data-killtime-mapmods><span class="killtime-switch-box" aria-hidden="true">${prefs.mapModifiers ? "✓" : ""}</span><span>${escapeHtml(t("Map modifiers ×{factor} Life", { factor: STANDARD_MAP_LIFE_FACTOR }))}</span></button>`;
  return `<div class="killtime-pickers">${listbox("tier", "Timemark tier", KILL_TIME_TIER_LABELS, prefs.tier, mapSwitch)}${listbox("boss", "Boss", KILL_TIME_BOSS_LABELS, prefs.boss)}</div>`;
}

/** A one-line verdict summary: the tier and each check's pass / near / fail. */
export function killTimeAriaSummary(view) {
  if (!view?.state || !view.checks) return "";
  const parts = view.checks.checks.map((check) => `${t(CHECK_LABEL[check.key])} ${t(STATUS_WORD[check.status])}`);
  return `${t("Kill time")} ${t(view.checks.tierLabel)}: ${parts.join(", ")}`;
}

const num = (value) => escapeHtml(formatShortNumber(value));
const statusCell = (status) => status ? `<b class="killtime-status killtime-status-${status}">${escapeHtml(t(STATUS_WORD[status]))}</b>` : "—";

// The boss dropdown's content (user feedback 2026-12-03): one total per fight. SS20: "3 bosses × Life: time" (the 15 T/s cap named when it
// binds). A Traveler: one health bar in game, so one figure, its phases' Life to deal summed, at its arena level; one whose Life is not
// established shows no number (user decision 2026-12-03; none since the Profound run of §14.6). Then one muted line: in a real fight expect about 3× the dummy
// time (the TM8 run of research/timemark-monster-hp-2026-12-03.md §14 dealt about 35% of the dummy figure).
function bossHtml(boss) {
  const cap = (reading) => (reading.capped ? ` ${t("(15 T/s cap)")}` : "");
  const realFight = `<p class="killtime-note">${escapeHtml(t("Dummy DPS gives the best case; in a real fight expect about 3× longer"))}</p>`;
  if (boss.count) {
    const line = t("{count} bosses × {life}: {time}", { count: boss.count, life: formatShortNumber(boss.lifeEach), time: formatKillSeconds(boss.seconds) }) + cap(boss);
    return `<h4>${escapeHtml(`${boss.name} (Lv ${boss.level})`)}</h4><p>${escapeHtml(line)}</p>${realFight}`;
  }
  if (boss.lifeToDeal == null) return `<p><b>${escapeHtml(`${boss.name}: ${t("not established yet")}`)}</b></p>`;
  const main = `${boss.name} (Lv ${boss.level}): ${formatShortNumber(boss.lifeToDeal)} · ${formatKillSeconds(boss.seconds)}${cap(boss)}`;
  const damageOnly = `<p class="killtime-note">${escapeHtml(t("Damage time only: cutscenes, invincible phase changes and boss animations are not counted."))}</p>`;
  return `<p><b>${escapeHtml(main)}</b></p>${damageOnly}${realFight}`;
}

/** The tier dropdown's hover: the tier's three checks (the damage-limit tooltip's skill-tooltip look). */
export function killTimeTooltipHtml(view) {
  if (!view?.checks) return "";
  const { checks, perUse } = view;
  const head = `<div class="skill-tooltip-head damage-limit-head"><div><strong>${escapeHtml(t("Kill time · {tier} (Lv {level})", { tier: t(checks.tierLabel), level: checks.level }))}</strong></div></div>`;
  const map = checks.mapModifiers ? t("Map modifiers applied: monster Life ×{factor} (two +10% Max Life lines).", { factor: STANDARD_MAP_LIFE_FACTOR }) : t("Before map modifiers: base monster Life.");
  const intro = view.state ? t("Sustained {dps} against monster Life.", { dps: formatShortNumber(view.dps) }) : t("No modeled damage: nothing to compare.");
  const rows = checks.checks.map((check) => {
    const rule = KILL_TIME_RULES[check.key];
    const time = escapeHtml(formatKillSeconds(check.seconds)) + (check.capped ? "*" : "");
    // The basic monster: its time to kill, then the one-use check that decides it ("one use kills" or one use's share of its Life).
    const share = check.key === "basic" ? (check.share >= 1 ? t("one use kills") : t("one use {percent}%", { percent: (check.share * 100).toFixed(0) })) : "";
    const value = check.key === "basic" ? `${time}<span class="killtime-sub"> · ${escapeHtml(share)}</span>` : time;
    const goal = check.key === "basic" ? "" : `<span class="killtime-sub"> ${escapeHtml(t("≤ {seconds} s", { seconds: rule.seconds }))}</span>`;
    return `<tr data-killtime-row="${check.key}"><th scope="row">${escapeHtml(t(CHECK_LABEL[check.key]))}${goal}</th><td>${num(check.life)}</td><td>${value}</td><td>${statusCell(check.status)}</td></tr>`;
  }).join("");
  const table = `<table class="damage-limit-table killtime-table"><thead><tr><th scope="col"></th><th scope="col">${escapeHtml(t("Life"))}</th><th scope="col">${escapeHtml(t("Time"))}</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table>`;
  const useNote = perUse.source === "hit" ? t("One use: the skill's damage per use.") : t("One use read as {seconds} s of Sustained (no per-use figure).", { seconds: 0.1 });
  const footer = t("Near = within 20% of passing. * the 15 T/s per-target limit.");
  return `${head}<div class="skill-tooltip-facts damage-limit-intro killtime-intro"><p>${escapeHtml(intro)}</p><p class="damage-limit-scope">${escapeHtml(map)}</p></div><div class="damage-limit-table-wrap">${table}</div><small class="skill-tooltip-source damage-limit-footer">${escapeHtml(useNote)} ${escapeHtml(footer)}</small>`;
}

/** The boss dropdown's hover only (user feedback 2026-12-03): the chosen boss's time to kill at Sustained; map modifiers never apply. */
export function killTimeBossTooltipHtml(view) {
  if (!view?.boss) return "";
  const head = `<div class="skill-tooltip-head damage-limit-head"><div><strong>${escapeHtml(t("Kill time · {boss}", { boss: t(view.boss.label) }))}</strong></div></div>`;
  const intro = view.state ? t("Sustained {dps}; Life ÷ min(DPS, 15 T/s) per target.", { dps: formatShortNumber(view.dps) }) : t("No modeled damage: nothing to compare.");
  return `${head}<div class="skill-tooltip-facts damage-limit-intro killtime-intro"><p>${escapeHtml(intro)}</p></div><div class="skill-tooltip-effect-list killtime-boss">${bossHtml(view.boss)}</div>`;
}

export { KILL_TIME_BOSSES, KILL_TIME_TIERS };

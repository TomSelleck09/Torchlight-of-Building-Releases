// Markup of the stats sidebar's Timemark kill-time indicator (user-approved design 2026-12-03): the tier and boss dropdowns in the
// Main skill heading and their own hovers (the tier's checks, the chosen boss); the Sustained number is unchanged. Logic in src/kill-time.js; wiring in src/app.js.
import { escapeHtml } from "./html.js";
import { formatShortNumber } from "./dummy-recount-panel.js";
import { t } from "./i18n.js";
import { CURRENT_SEASON, MONSTER_LIFE, STANDARD_MAP_LIFE_FACTOR } from "./data/game/monster-life-ss14.js";
import { KILL_TIME_BOSSES, KILL_TIME_NONE, KILL_TIME_RULES, KILL_TIME_TIERS, bossKillTime, killTimeChecks, killTimeLifeEffects, perUseDamage } from "./kill-time.js";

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
  if (seconds >= 120) return t("{minutes} min", { minutes: (seconds / 60).toFixed(1) });
  if (seconds > 0 && seconds < 0.01) return t("{seconds} s", { seconds: seconds.toPrecision(1) });
  return t("{seconds} s", { seconds: seconds >= 10 ? seconds.toFixed(1) : seconds.toFixed(2) });
}

/**
 * The indicator's whole view for one render: the checks against the chosen tier, the chosen boss's kill time, and the inputs.
 * `sustainedDps` is the Sustained figure the sidebar shows (it follows the Main skill picker); `setupKey` the picker's skill, the
 * Main Skill under "All skills". Null `sustainedDps` (nothing modeled) gives no state.
 */
export function sidebarKillTime(planner, { sustainedDps, setupKey, prefs, modeled = true, allSkills = true }) {
  const dps = modeled ? Math.max(0, Number(sustainedDps) || 0) : 0;
  const perUse = perUseDamage(planner, setupKey, dps);
  // Life effects the build has (Elimination, Ill Omen, damage applied to Life; src/kill-time.js killTimeLifeEffects): the times
  // below include them. Never throws: a failure reads no effects.
  let effects = null;
  try { effects = planner ? killTimeLifeEffects(planner, { allSkills }) : null; } catch { effects = null; }
  // "None": no checks (no tier hover) / no boss (no boss hover).
  const checks = prefs.tier === KILL_TIME_NONE ? null : killTimeChecks({ sustainedDps: dps, perUse, tier: prefs.tier, mapModifiers: prefs.mapModifiers, effects });
  return { prefs, dps, perUse, effects, checks, boss: prefs.boss === KILL_TIME_NONE ? null : bossKillTime(prefs.boss, dps, undefined, effects), state: checks ? checks.state : null };
}

const pct = (value) => String(Math.round(value * 10) / 10);
const sharePct = (share) => pct(share * 100);

// Elimination rows the build holds but whose trigger it does not raise: one line each (deduplicated by X, source and reason).
function inactiveEliminationLines(elimination) {
  const seen = new Set(), out = [];
  for (const row of elimination?.rows || []) {
    if (row.active) continue;
    const key = `${row.percent}|${row.source}|${row.reason}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t("Elimination at {percent}% Life ({source}): not counted ({reason})", { percent: pct(row.percent), source: row.source, reason: t(row.reason || "condition not read") }));
  }
  return out;
}

function illOmenStatusLine(omen) {
  if (!omen || omen.counted) return null;
  if (omen.reason === "reapPurificationApplied") return t("Ill Omen with Reap Purification: already in Sustained");
  if (omen.reason === "reapPurificationOff") return t("Ill Omen: Reap Purification not applied (condition off): not counted");
  if (omen.reason === "allSkillsOnly") return t("Ill Omen: counted under All skills only");
  return t("Ill Omen: no damage over time to build its stacks");
}

const damageToLifeLine = (effects) => (effects?.damageToLife ? t("Damage applied to Life +{percent}%: already in Sustained", { percent: pct(effects.damageToLife.percent) }) : null);

/**
 * The tier hover's Life-effect lines (one muted line per effect the build has; none without). The check times already include them.
 */
export function killTimeTierEffectLines(effects) {
  if (!effects) return [];
  const lines = [];
  const byClass = effects.elimination?.byClass;
  if (byClass) {
    const keys = [["basic", "Basic monster"], ["rare", "Elite"], ["boss", "Map Boss"]].filter(([cls]) => byClass[cls]);
    const same = keys.length === 3 && keys.every(([cls]) => byClass[cls].percent === byClass.basic.percent && byClass[cls].source === byClass.basic.source);
    if (same) lines.push(t("Elimination at {percent}% Life ({source}): −{percent}% Life to deal", { percent: pct(byClass.basic.percent), source: byClass.basic.source }));
    else for (const [cls, label] of keys) lines.push(t("Elimination at {percent}% Life ({source}), {target}: −{percent}% Life to deal", { percent: pct(byClass[cls].percent), source: byClass[cls].source, target: t(label) }));
    if (keys.length) lines.push(byClass.basic ? t("Elimination: one use needs {need}% of a basic monster's Life; the wait for the next qualifying event is not counted.", { need: pct(100 - byClass.basic.percent) }) : t("Elimination: the wait for the next qualifying event is not counted."));
    lines.push(...inactiveEliminationLines(effects.elimination));
  }
  const omen = effects.illOmen;
  if (omen?.counted) lines.push(t("Ill Omen: −20% Max Life after {share}% of Life dealt, looping on Elites and map Bosses; basic monsters eliminated after {normal}% (estimate: settlement delay not counted)", { share: sharePct(omen.eliteFirstShare), normal: sharePct(omen.normalShare) }));
  else if (omen) lines.push(illOmenStatusLine(omen));
  const dtl = damageToLifeLine(effects);
  if (dtl) lines.push(dtl);
  return lines;
}

/** The boss hover's Life-effect lines for the chosen boss (SS20 or a Traveler). The figure above already includes them. */
export function killTimeBossEffectLines(effects, boss) {
  if (!effects || !boss) return [];
  const lines = [];
  const x = effects.elimination?.byClass?.supreme;
  const omen = effects.illOmen;
  if (boss.count) {
    if (x) lines.push(t("Elimination at {percent}% Life ({source}): −{percent}% Life to deal per boss", { percent: pct(x.percent), source: x.source }));
    if (omen?.counted) lines.push(omen.eliteFirstShare < 1 - (x?.percent || 0) / 100 ? t("Ill Omen: −20% Max Life once per boss (estimate: settlement delay not counted)") : t("Ill Omen: 10 stacks need {share}% of Life dealt: no burst before the kill", { share: sharePct(omen.eliteFirstShare) }));
  } else if (boss.lifeToDeal != null) {
    const season = MONSTER_LIFE[CURRENT_SEASON].travelers[boss.boss];
    const lock = season?.phases?.at(-1)?.lifeLock || 0;
    if (x) lines.push(lock > 0
      ? t("Elimination at {percent}% Life ({source}): last phase only; {phase}'s Life lock holds it to {saved}% of its Life", { percent: pct(x.percent), source: x.source, phase: t(season.phases.at(-1).name), saved: pct(Math.min(x.percent, lock * 100)) })
      : t("Elimination at {percent}% Life ({source}): last phase only, −{percent}% of its Life", { percent: pct(x.percent), source: x.source }));
    if (omen?.counted) {
      const saved = (boss.phases || []).map((item) => item.saved.illOmen);
      lines.push(saved.some((value) => value > 0)
        ? t("Ill Omen: once per phase, −{saved}% of each phase's Life (estimate: settlement delay not counted)", { saved: saved.map((value) => sharePct(value)).join(" / ") })
        : t("Ill Omen: no phase window holds 10 stacks ({share}% of Life needed)", { share: sharePct(omen.eliteFirstShare) }));
    }
  }
  lines.push(...inactiveEliminationLines(effects.elimination));
  if (omen && !omen.counted) lines.push(illOmenStatusLine(omen));
  const dtl = damageToLifeLine(effects);
  if (dtl) lines.push(dtl);
  return lines.filter(Boolean);
}

const effectLinesHtml = (lines) => lines.map((line) => `<p class="killtime-note killtime-effect">${escapeHtml(line)}</p>`).join("");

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
function bossHtml(boss, effects = null) {
  const effectLines = effectLinesHtml(killTimeBossEffectLines(effects, boss));
  const cap = (reading) => (reading.capped ? ` ${t("(15 T/s cap)")}` : "");
  const realFight = `<p class="killtime-note">${escapeHtml(t("Dummy DPS gives the best case; in a real fight expect about 3× longer"))}</p>`;
  if (boss.count) {
    const line = t("{count} bosses × {life}: {time}", { count: boss.count, life: formatShortNumber(boss.lifeEach), time: formatKillSeconds(boss.seconds) }) + cap(boss);
    return `<h4>${escapeHtml(`${t(boss.name)} (Lv ${boss.level})`)}</h4><p>${escapeHtml(line)}</p>${effectLines}${realFight}`;
  }
  if (boss.lifeToDeal == null) return `<p><b>${escapeHtml(`${t(boss.name)}: ${t("not established yet")}`)}</b></p>`;
  const main = `${t(boss.name)} (Lv ${boss.level}): ${formatShortNumber(boss.lifeToDeal)} · ${formatKillSeconds(boss.seconds)}${cap(boss)}`;
  const damageOnly = `<p class="killtime-note">${escapeHtml(t("Damage time only: cutscenes, invincible phase changes and boss animations are not counted."))}</p>`;
  return `<p><b>${escapeHtml(main)}</b></p>${effectLines}${damageOnly}${realFight}`;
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
  // Life effects (Elimination, Ill Omen, damage applied to Life): one muted line each, in the boss hover's note style; none without.
  const lines = killTimeTierEffectLines(view.effects);
  const effects = lines.length ? `<div class="skill-tooltip-effect-list killtime-boss killtime-effects">${effectLinesHtml(lines)}</div>` : "";
  return `${head}<div class="skill-tooltip-facts damage-limit-intro killtime-intro"><p>${escapeHtml(intro)}</p><p class="damage-limit-scope">${escapeHtml(map)}</p></div><div class="damage-limit-table-wrap">${table}</div>${effects}<small class="skill-tooltip-source damage-limit-footer">${escapeHtml(useNote)} ${escapeHtml(footer)}</small>`;
}

/** The boss dropdown's hover only (user feedback 2026-12-03): the chosen boss's time to kill at Sustained; map modifiers never apply. */
export function killTimeBossTooltipHtml(view) {
  if (!view?.boss) return "";
  const head = `<div class="skill-tooltip-head damage-limit-head"><div><strong>${escapeHtml(t("Kill time · {boss}", { boss: t(view.boss.label) }))}</strong></div></div>`;
  const intro = view.state ? t("Sustained {dps}; Life ÷ min(DPS, 15 T/s) per target.", { dps: formatShortNumber(view.dps) }) : t("No modeled damage: nothing to compare.");
  return `${head}<div class="skill-tooltip-facts damage-limit-intro killtime-intro"><p>${escapeHtml(intro)}</p></div><div class="skill-tooltip-effect-list killtime-boss">${bossHtml(view.boss, view.effects)}</div>`;
}

export { KILL_TIME_BOSSES, KILL_TIME_TIERS };

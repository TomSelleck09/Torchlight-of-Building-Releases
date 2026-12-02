// The damage rows' hover (user decision 2026-12-01): the game's 3 T per 0.2 s damage limit beside the planner's uncapped figures. The four
// figures stay the build's theoretical damage; this tooltip shows what the dummy takes under the limit (src/damage-limit.js) and keeps each
// row's old note. It renders in the planner's shared tooltip (#planner-tooltip, the skill tooltip classes and their slate look; src/app.js).
import { escapeHtml } from "./html.js";
import { formatShortNumber } from "./dummy-recount-panel.js";
import { cappedSustainedDps } from "./damage-limit.js";
import { DAMAGE_LIMIT_BUDGET, DAMAGE_LIMIT_PER_SECOND } from "./dummy-target.js";
import { t } from "./i18n.js";

// The damage rows' keys → their capped companions (planner.dummyRecount.damageLimit, the highest / last pairs from recountWindowLimit).
const WINDOW_OF = { five: "window5", twenty: "window20", recount: "recount60", highest: "highest5s", last: "last5s" };
// A capped figure this close to its theoretical one reads as "the same" (float noise of the ratio).
const SAME = 1e-9;

/**
 * The tooltip's rows: each damage row's theoretical figure (the value the row shows) and what the dummy takes under the limit, by the
 * row's own window ratio (sustained: theoretical × the loop's ratio, at most 15 T per second).
 * @param {object|null} limit planner.dummyRecount.damageLimit
 * @param {{ key: string, label: string, value: number, note?: string }[]} damage the sidebar's build-total damage rows
 * @returns {{ rows: object[], message: { kind: "over"|"burst"|"within", value: number }|null }|null}
 */
export function damageLimitRows(limit, damage = []) {
  if (!limit) return null;
  const rows = damage.map((item) => {
    const theoretical = Number.isFinite(item.value) ? item.value : null;
    let capped = theoretical;
    if (theoretical !== null) {
      if (item.key === "sustained") capped = cappedSustainedDps(theoretical, limit.sustained?.factor ?? 1);
      else {
        const window = limit[WINDOW_OF[item.key]];
        capped = window && window.uncapped > 0 ? theoretical * Math.min(1, window.capped / window.uncapped) : theoretical;
      }
    }
    const lost = theoretical !== null && theoretical > 0 && capped < theoretical * (1 - SAME);
    return { key: item.key, label: item.label, theoretical, capped, lost };
  });
  const sustained = rows.find((row) => row.key === "sustained");
  const recount = rows.find((row) => row.key === "recount");
  let message;
  if (sustained?.theoretical > DAMAGE_LIMIT_PER_SECOND) message = { kind: "over", value: sustained.theoretical / DAMAGE_LIMIT_PER_SECOND };
  else if (rows.some((row) => row.lost)) {
    // Bursts only: the share lost on the 60 s recount (else the first row that loses).
    const basis = recount?.lost ? recount : rows.find((row) => row.lost);
    message = { kind: "burst", value: 1 - basis.capped / basis.theoretical };
  } else message = { kind: "within", value: Math.max(0, limit.peakWindowShare || 0) };
  return { rows, message };
}

const rowLabel = (row, seconds) => (row.key === "recount" ? t("{seconds} s average", { seconds }) : t(row.label));
const number = (value) => escapeHtml(formatShortNumber(value));

/**
 * The tooltip's markup (the skill tooltip's head / facts / effect-list / source classes; table layout in src/styles.css
 * .damage-limit-table).
 * @param {ReturnType<typeof damageLimitRows>} view
 * @param {{ notes?: { label: string, note: string }[], recountSeconds?: number, wholeBuild?: boolean }} [options] notes: each row's old
 *   per-row note, kept under the table; wholeBuild: a single skill is picked in the sidebar (the table shows the build's totals)
 */
export function damageLimitTooltipHtml(view, { notes = [], recountSeconds = 60, wholeBuild = false } = {}) {
  if (!view) return "";
  const intro = t("The game lets at most {budget} land from you on one target per 0.2 s ({perSecond} per second). Damage past it is lost.", { budget: formatShortNumber(DAMAGE_LIMIT_BUDGET), perSecond: formatShortNumber(DAMAGE_LIMIT_PER_SECOND) });
  const head = `<div class="skill-tooltip-head damage-limit-head"><div><strong>${escapeHtml(t("Damage limit"))}</strong></div></div>`;
  const body = view.rows.map((row) => {
    const takes = row.theoretical === null ? "—" : row.lost ? `<b class="damage-limit-lost">${number(row.capped)}</b>` : `<b class="damage-limit-same">${number(row.capped)}</b>`;
    return `<tr data-damage-limit-row="${escapeHtml(row.key)}"><th scope="row">${escapeHtml(rowLabel(row, recountSeconds))}</th><td>${row.theoretical === null ? "—" : number(row.theoretical)}</td><td>${takes}</td></tr>`;
  }).join("");
  const table = `<table class="damage-limit-table"><thead><tr><th scope="col"></th><th scope="col">${escapeHtml(t("Theoretical"))}</th><th scope="col">${escapeHtml(t("Dummy takes"))}</th></tr></thead><tbody>${body}</tbody></table>`;
  const { kind, value } = view.message;
  const summary = kind === "over"
    ? t("×{factor} over the limit on the dummy. A target that takes {factor}× less damage than the dummy (more Armor or resistance) would just reach it.", { factor: value.toFixed(2) })
    : kind === "burst"
      ? t("Bursts go over the limit: {percent}% of the damage is lost on the dummy.", { percent: (value * 100).toFixed(1) })
      : t("Within the limit on every window ({percent}% of it used).", { percent: (value * 100).toFixed(1) });
  const scope = wholeBuild ? `<p class="damage-limit-scope">${escapeHtml(t("Whole build: the limit counts all your damage."))}</p>` : "";
  const noteItems = notes.filter((item) => item.note);
  const notesHtml = noteItems.length ? `<div class="skill-tooltip-effect-list damage-limit-notes"><h4>${escapeHtml(t("Figures"))}</h4>${noteItems.map((item) => `<p><b>${escapeHtml(item.label)}:</b> ${escapeHtml(item.note)}</p>`).join("")}</div>` : "";
  const footer = t("Figures above are theoretical, with no limit. The limit counts damage after the target's Armor and resistances. In-game recounts and videos show the capped damage.");
  return `${head}<div class="skill-tooltip-facts damage-limit-intro"><p>${escapeHtml(intro)}</p>${scope}</div><div class="damage-limit-table-wrap">${table}</div><div class="skill-tooltip-effect-list damage-limit-summary"><p class="damage-limit-${kind}">${escapeHtml(summary)}</p></div>${notesHtml}<small class="skill-tooltip-source damage-limit-footer">${escapeHtml(footer)}</small>`;
}

/** The rows' short summary for screen readers (aria-label of the damage block). */
export function damageLimitAriaSummary(view) {
  if (!view) return "";
  const { kind, value } = view.message;
  return kind === "over" ? t("Damage limit: ×{factor} over on the dummy", { factor: value.toFixed(2) })
    : kind === "burst" ? t("Damage limit: {percent}% lost to bursts", { percent: (value * 100).toFixed(1) })
      : t("Damage limit: within it");
}

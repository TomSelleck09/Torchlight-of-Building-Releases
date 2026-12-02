// The game's damage limit beside the planner's figures (user decision 2026-12-01; research/dummy-damage-cap-2026-12-01.md). The game cuts
// the damage one attacker root owner deals one target to 3 T per 6 logic frames (config_c 614 / 626; src/dummy-target.js). The planner's
// four figures stay uncapped, the build's theoretical damage; this module computes the capped companions the damage rows' hover shows
// (src/damage-limit-tooltip.js). Display only: no figure reads it.
//
// Reading (open question damage-limit-window): one window state per build (your Minions and follower share your budget, inferred); the
// first window opens on the first frame of the engine's 30 Hz timeline with any damage of yours and the windows chain every 6 frames from
// there whether or not a frame has damage (note §5, "every frame from the first damage": the game's grid when something of yours lands on
// the dummy every frame); each frame's expected damage is clipped against the open window's remaining budget, the excess lost. The timeline
// carries expected values, so the capped figures are upper bounds (min of the mean ≥ the mean of the min).
import { summarizeRecount, windowTotals } from "./dummy-recount.js";
import { DAMAGE_LIMIT_BUDGET, DAMAGE_LIMIT_FRAMES, DAMAGE_LIMIT_PER_SECOND } from "./dummy-target.js";

/** The sidebar's recount span (src/stats-sidebar.js SIDEBAR_RECOUNT_SECONDS), repeated here to keep this module free of the view. */
const RECOUNT_SECONDS = 60;
/** The loop span the sustained ratio is read over (note §5.5): 20 s to the timeline's end (60 s). */
const LOOP_FROM_SECONDS = 20;

/**
 * The per-frame series clipped by the window chain.
 * @param {ArrayLike<number>} total the timeline's per-frame damage
 * @param {{ budget?: number, frames?: number }} [options]
 * @returns {{ capped: Float64Array, firstFrame: number, lost: number, peakWindow: number }} peakWindow: the largest uncapped window sum
 */
export function clipDamageWindows(total, { budget = DAMAGE_LIMIT_BUDGET, frames = DAMAGE_LIMIT_FRAMES } = {}) {
  const length = total?.length || 0;
  const capped = new Float64Array(length);
  let firstFrame = -1;
  for (let frame = 0; frame < length; frame++) if (total[frame] > 0) { firstFrame = frame; break; }
  let lost = 0, peakWindow = 0;
  if (firstFrame < 0) return { capped, firstFrame, lost, peakWindow };
  let remaining = budget, windowSum = 0;
  for (let frame = firstFrame; frame < length; frame++) {
    if ((frame - firstFrame) % frames === 0) { remaining = budget; peakWindow = Math.max(peakWindow, windowSum); windowSum = 0; }
    const amount = total[frame] > 0 ? total[frame] : 0;
    windowSum += amount;
    const dealt = Math.min(amount, Math.max(0, remaining));
    remaining -= dealt;
    capped[frame] = dealt;
    lost += amount - dealt;
  }
  peakWindow = Math.max(peakWindow, windowSum);
  return { capped, firstFrame, lost, peakWindow };
}

const pair = (uncapped, capped) => ({ uncapped, capped, lost: Math.max(0, uncapped - capped) });

/**
 * The damage limit's companion figures for an engine timeline (src/tick-recount.js), or null without one.
 * @param {object} timeline the engine's timeline (stepSeconds, total, firstDamageSeconds, options)
 * @param {{ sustainedDps?: number|null }} [options] the steady figure the sustained ratio is applied to (the damage paths' or the recount's)
 */
export function damageLimitSummary(timeline, { sustainedDps = null } = {}) {
  const total = timeline?.total;
  const step = timeline?.stepSeconds;
  if (!total?.length || !(step > 0)) return null;
  const { capped, firstFrame, lost, peakWindow } = clipDamageWindows(total);
  const clippedTimeline = { ...timeline, total: capped, bySource: {} };
  const bare = { ...timeline, bySource: {} };
  const windowPair = (seconds) => pair(windowTotals(bare, seconds).dps, windowTotals(clippedTimeline, seconds).dps);
  let recount60 = null;
  try { recount60 = pair(summarizeRecount(bare, { span: RECOUNT_SECONDS }).averageDps, summarizeRecount(clippedTimeline, { span: RECOUNT_SECONDS }).averageDps); } catch { recount60 = null; }
  // The sustained ratio: capped ÷ uncapped over the loop's 20 s to its end, the chain running from the start (a shorter run reads all of it).
  const from = total.length * step > LOOP_FROM_SECONDS ? Math.round(LOOP_FROM_SECONDS / step) : 0;
  let loopUncapped = 0, loopCapped = 0;
  for (let frame = from; frame < total.length; frame++) { loopUncapped += total[frame] > 0 ? total[frame] : 0; loopCapped += capped[frame]; }
  const factor = loopUncapped > 0 ? Math.min(1, loopCapped / loopUncapped) : 1;
  const steady = Number.isFinite(sustainedDps) ? sustainedDps : null;
  const sustained = { factor, uncapped: steady, capped: steady === null ? null : cappedSustainedDps(steady, factor) };
  const uncappedTotal = Array.prototype.reduce.call(total, (sum, value) => sum + (value > 0 ? value : 0), 0);
  return {
    budget: DAMAGE_LIMIT_BUDGET, frames: DAMAGE_LIMIT_FRAMES, perSecond: DAMAGE_LIMIT_PER_SECOND,
    windowStartSeconds: firstFrame >= 0 ? firstFrame * step : null,
    sustained, window5: windowPair(5), window20: windowPair(20), recount60,
    // The sustained theoretical figure over the 15 T per second the limit lets land (above 1: over it on average).
    overFactor: steady === null ? null : steady / DAMAGE_LIMIT_PER_SECOND,
    // The share of the timeline's damage lost, and its fullest 0.2 s window ÷ the budget (uncapped).
    lostShare: uncappedTotal > 0 ? lost / uncappedTotal : 0,
    peakWindowShare: peakWindow / DAMAGE_LIMIT_BUDGET,
    anyLoss: lost > 0 || (steady !== null && steady > DAMAGE_LIMIT_PER_SECOND)
  };
}

/**
 * The 60 s recount's best 5 s and last 5 s, uncapped and under the limit, for the sidebar's Highest 5 s / Last 5 s rows. Computed for the
 * view only (not part of planner.dummyRecount.damageLimit), the way `recount60` is: the same window chain, then the recount summary of the
 * clipped series over the same span. Null without a timeline.
 * @param {object} timeline the engine's timeline (stepSeconds, total, firstDamageSeconds, options)
 * @param {number} [span] the recount span in seconds
 */
export function recountWindowLimit(timeline, span = RECOUNT_SECONDS) {
  const total = timeline?.total;
  if (!total?.length || !(timeline.stepSeconds > 0)) return null;
  const { capped } = clipDamageWindows(total);
  const bare = { ...timeline, bySource: {} };
  const uncapped = summarizeRecount(bare, { span });
  const clipped = summarizeRecount({ ...bare, total: capped }, { span });
  return { highest5s: pair(uncapped.highest5sDps, clipped.highest5sDps), last5s: pair(uncapped.last5sDps, clipped.last5sDps) };
}

/** The sustained figure after the limit: theoretical × the loop's capped ratio, at most the limit's 15 T per second (note §5.5). */
export function cappedSustainedDps(theoretical, factor = 1) {
  if (!Number.isFinite(theoretical)) return theoretical;
  return Math.min(theoretical * (Number.isFinite(factor) ? factor : 1), DAMAGE_LIMIT_PER_SECOND);
}

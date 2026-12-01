// The follower's Affliction rate (36 T Gemma audit display 1, 2026-11-30; user approval "Fix ... both display problems").
//
// Catalyst ("+50 Affliction inflicted per second", follower support affix 773000013, record 916010006) is node 108 writing field 2006467
// (Affliction Per Second) +P0 on filter [1], the holder: the follower itself. The game sums the Affliction Per Second of every attacker that
// holds an active DoT record on the dummy into the dummy's one Affliction rating (research/oq-r1-r2-rea-2026-11-04.md R1.3 and R1.9, proven).
// So the follower's rate joins yours while one of its DoT records ticks: read here as the time its damage-over-time areas are up,
// min(1, Σ casts per second × the DoT's seconds) over its skills that deal damage over time (src/follower-model.js followerDamageSources:
// an `area.dot`, or "N per second for its T s"; overlapping DoTs read as one, inferred). On the loop the planner's rate accrues while
// one of your DoT records is held (src/tick-ailments.js, accrual "whileDot"); the follower's share joins it from its own first DoT (`afflictionLate`; inferred:
// the first cast's DoT record exists from its cast) and needs one of your DoT records too there (an approximation where only the follower ticks).
import { followerDamageSources } from "./follower-model.js";

const LINE = /^\+?(\d+(?:\.\d+)?) Affliction inflicted per second$/i;
const round = (value) => Math.round(value * 10000) / 10000;

/** The follower lines that add to its own Affliction rate: [{ entry, value }]. */
export function followerAfflictionLines(follower) {
  return (follower?.lines || []).flatMap((entry) => { const match = String(entry.text || "").trim().match(LINE); return match && entry.affix ? [{ entry, value: Number(match[1]) }] : []; });
}

/**
 * The follower's Affliction per second on the dummy: { perSecond, perSecondHeld, dotShare, lines, reason }.
 * `follower` the resolved follower (lineEffects.follower), `selection` its followerSelection(state).
 */
export function followerAfflictionRate(follower, selection) {
  const lines = followerAfflictionLines(follower);
  if (!lines.length) return { perSecond: 0, perSecondHeld: 0, dotShare: 0, firstSeconds: 0, lines, reason: "" };
  const held = lines.reduce((sum, item) => sum + item.value, 0);
  // A follower DoT: an area that deals damage per second (a Terra), or a skill whose damage is "N per second for its T s" (Black Hole).
  const dotSeconds = (source) => source.area?.dot && source.area.seconds > 0 ? source.area.seconds : Number(String(source.text || "").match(/per second for its (\d+(?:\.\d+)?) ?s\b/)?.[1]) || 0;
  const areas = (followerDamageSources(selection) || []).filter((source) => dotSeconds(source) > 0 && source.usesPerSecond > 0);
  const dotShare = Math.min(1, areas.reduce((sum, source) => sum + source.usesPerSecond * dotSeconds(source), 0));
  const perSecond = held * dotShare;
  // Its first DoT record: the earliest first cast of an area DoT skill on the follower's ring (the windows and the 60 s recount start it there).
  const firstSeconds = areas.length ? Math.min(...areas.map((source) => Number(source.firstUseSeconds) || 0)) : 0;
  const reason = dotShare > 0
    ? `the follower's Affliction Per Second (record 916010006: field 2006467 on the follower) joins the dummy's one rating while its DoT ticks (${areas.map((source) => source.skill).join(", ")}: ${round(dotShare * 100)}% of the time): +${round(perSecond)} per second`
    : "the follower holds no damage-over-time record on the dummy (no area DoT), so its Affliction Per Second adds nothing";
  return { perSecond, perSecondHeld: held, dotShare, firstSeconds, lines, reason };
}

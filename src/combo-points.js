// Combo Points (game manual, config_multi_language_en manual_rule_des):
//   1001013023 "Combo Points Gained From Combo Starters": "The number of Combo Points gained from each Combo Starter is
//              affected by this stat." The base count per Starter is not published.
//   1001013024 "Combo Finisher Amplification": "When casting a Combo Finisher, its Hit Damage is additionally increased by an
//              amount equal to Consumed Combo Points * Combo Finisher Amplification."
//   1001013029 (Combo Starter/Finisher Charges example): "If Combo Starter 1 and 2 generate 10 Combo Points in total, both
//              Finishers will consume 10 points each" — a cycle is Starter 1 + Starter 2 + Finisher, and the Finisher
//              consumes what the two Starters generated.
// Observed (user, 2026-10-12, Crescent Slash Lv16, no-gear Lv94 Iris + Nameless Sword): "one combo point with each attack,
// then at 3 it finishes and resets to 0"; the cycle is 3 attacks and the 3rd attack is the Finisher, which consumes the
// points. Two Starters × 1 point = 2 consumed points per Finisher. The 20 s dummy run (avg 316, last 5 s 315) matches
// 2 consumed points (steady 306, -3%); 3 consumed points (4 Finisher hits, +90%) would give 364 (+15%). See
// User-confirmed follow-up: the counter reads 0, 1, 2 and never shows 3; the 3rd attack (the Finisher) resets it to 0,
// so a Finisher consumes 2 points.
// research/residual-batch-2026-10-12.md run 5 (S-COMBO) and tests/crescent-slash-dummy-reference.test.js.
// Max Combo Points (2026-11-08, research/build-7t-claim-audit-2026-11-08.md gap 1): game field 2012115 (Combo Point upper limit)
// defaults to 99999 in config_char_field and no record writes it (0 of 12,148 affixes, no Split), so the points a Finisher
// consumes are not capped. The skill texts' "up to 4" caps what the points buy, not the points: Crescent Slash "up to 4 additional
// hit(s)", Spectral Slash "up to 4 Clone(s)" (COMBO_POINT_COUNT_CAP, the Finisher's hit / Clone count); Amplification and the
// per-point lines read every consumed point. (Before: a cap of 4 on the points, read from those texts.) Only Crescent Slash is
// observed (1 point per Starter, the Finisher consumes 2: user-confirmed); the other Combo skills reuse it (provisional).
export const COMBO_POINTS_PER_STARTER = 1;
export const COMBO_STARTERS_PER_CYCLE = 2;
export const MAX_COMBO_POINTS_DEFAULT = 99999;
export const COMBO_POINT_COUNT_CAP = 4;

/** The Finisher's extra hits or Clones bought by the consumed points: "up to 4" in the skill texts. */
export function comboCountFromPoints(points) {
  return Math.min(COMBO_POINT_COUNT_CAP, Math.max(0, points));
}

/** Points a Finisher consumes: Starters × points per Starter, capped by the Max Combo Points field (2012115, 99999). */
export function consumedComboPoints({ starters = COMBO_STARTERS_PER_CYCLE, pointsPerStarter = COMBO_POINTS_PER_STARTER, maxPoints = MAX_COMBO_POINTS_DEFAULT } = {}) {
  return Math.min(maxPoints ?? Infinity, starters * pointsPerStarter);
}

export const CONSUMED_COMBO_POINTS = consumedComboPoints();

/** The Finisher's additional Hit Damage from an Amplification percent: Amplification × consumed Combo Points (manual). */
export function finisherAmplificationPercent(amplificationPercent, consumedPoints = CONSUMED_COMBO_POINTS) {
  return amplificationPercent * consumedPoints;
}

// "+N Combo Points gained from Combo Starters" (gear: craft and Vorax affix 709372224) and "… for the supported skill" (supports:
// 395397824) write one stat, game field 2012116 (manual 1001013023: "The number of Combo Points gained from each Combo Starter
// is affected by this stat"), so they add to the 1 point per Starter observed on Crescent Slash (gear affix batch B, 2026-10-22;
// provisional: the per-Starter sum is not observed in game). The Finisher consumes Starters × points (field 2012115 does not cap it).
export const COMBO_POINTS_GAINED_LINE = /^\+(\d+(?:\.\d+)?) Combo Points gained from Combo Starters$/;
export function comboPointState(modifierTexts = [], supportLines = []) {
  const sources = [];
  for (const line of modifierTexts) {
    const match = String(line?.text ?? "").replace(/\s+/g, " ").trim().match(COMBO_POINTS_GAINED_LINE);
    if (match) sources.push({ source: line.source ?? null, text: match[0], value: Number(match[1]) * (line.multiplier ?? 1) });
  }
  for (const line of supportLines) if (line?.value) sources.push({ source: line.source ?? null, text: line.text, value: Number(line.value) });
  const perStarter = COMBO_POINTS_PER_STARTER + sources.reduce((total, line) => total + line.value, 0);
  const consumed = consumedComboPoints({ pointsPerStarter: perStarter });
  return { perStarter, consumed, sources, changed: consumed !== CONSUMED_COMBO_POINTS };
}

// Combo cycle extras (census item #9, 2026-10-27; game recipes, Combo Starter tag 6000411, Combo Finisher tag 6000412):
// - "+X% additional Attack and Cast Speed for Combo Starters" (599932864: attr 6001 / 6002 mod 4 on 6000411) and "… for Combo
//   Finishers" (856471424 on 6000412): an additional speed factor on those steps of the cycle (each line its own factor).
// - "+X% Critical Strike Damage for Combo Finishers" (727988544: attr 4803 flat on 6000412): added to the Finisher hits' crit damage.
// - "+X% additional damage for every 1 Combo Point consumed on Critical Strike from Combo Finishers" (Bodhi Girdle, 157017744: node 114
//   from the consumed-points field 2012104 to additional damage on {6000412, Critical Strike 5001010}): X × consumed points on the
//   Finisher's crits, one additional factor per line.
// - "+X% Double Damage Chance for Combo Finishers for every N Combo Point(s) consumed" (Kismet: Ascetic, 707968384: node 114 to the
//   Double Damage chance on 6000412): X × consumed ÷ N joins the Finisher hits' Double Damage chance.
// - "+N Combo Finisher charge(s)" (Heart of Animitta; Dual Kismet: Peerless; 440107424: field 2012108 "how many Combo Finisher 1 the
//   sequence holds"): the cycle holds 1 + N Finishers; each takes the points held when it is created and every Finisher but the
//   last refunds them (SS14 client 0x141defa80 and the innate affix 413647904; finisherConsumedPoints below; user decision 2026-11-28).
// - "+X% Combo Finisher Amplification" (Heart of Animitta, 601825024: field 2006257): sums with the skill's own Amplification.
// - "Gains N Combo Point(s) on Critical Strike from Combo Finishers. Each skill cast can only trigger this effect once" (313241984):
//   the point is gained after the Finisher consumed the counter, so the next Finisher (the next sequence's first after the last one)
//   holds it, and with the refund a later Finisher of the sequence holds every earlier one's too: expected points N × P(a cast crits) each, capped by the max Combo Points (provisional, open question
//   combo-cycle-extras).
// - "The time before Combo Sequence resets is fixed at 0.3s" (Peerless): the cycle is played without pauses (best case): no DPS effect.
const COMBO_EXTRA_PATTERNS = Object.freeze({
  starterSpeed: /^\+?([+-]?\d+(?:\.\d+)?)% additional Attack and Cast Speed for Combo Starters$/i,
  finisherSpeed: /^\+?([+-]?\d+(?:\.\d+)?)% additional Attack and Cast Speed for Combo Finishers$/i,
  finisherCritDamage: /^\+?([+-]?\d+(?:\.\d+)?)% Critical Strike Damage for Combo Finishers$/i,
  critPerPoint: /^\+?([+-]?\d+(?:\.\d+)?)% additional damage for every (\d+(?:\.\d+)?) Combo Points? consumed on Critical Strike from Combo Finishers$/i,
  doubleDamagePerPoint: /^\+?([+-]?\d+(?:\.\d+)?)% Double Damage Chance for Combo Finishers for every (\d+(?:\.\d+)?) Combo Point\(?s?\)? consumed$/i,
  finisherCharges: /^\+(\d+) Combo Finisher charges?(?:\(s\))?$/i,
  amplification: /^\+?([+-]?\d+(?:\.\d+)?)% Combo Finisher Amplification$/i,
  pointOnFinisherCrit: /^Gains (\d+) Combo Points? ?(?:\(s\))? on Critical Strikes? from Combo Finishers\b/i,
  sequenceReset: /^The time before Combo Sequence resets is fixed at [\d.]+ ?s$/i
});
export const COMBO_EXTRA_LINE = new RegExp(Object.values(COMBO_EXTRA_PATTERNS).map((pattern) => `(?:${pattern.source})`).join("|"), "i");

const comboClean = (text) => String(text ?? "").replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").trim();

/** The Combo cycle extras of a build's modifier lines (see above). Values carry the line's multiplier. */
export function comboExtraState(modifierTexts = []) {
  const state = { starterSpeed: [], finisherSpeed: [], finisherCritDamage: [], critPerPoint: [], doubleDamagePerPoint: [], finisherCharges: [], amplification: [], pointOnFinisherCrit: [], sequenceReset: [] };
  for (const line of modifierTexts) {
    for (const part of String(line?.text ?? "").split(/\r?\n/)) {
      const text = comboClean(part);
      for (const [kind, pattern] of Object.entries(COMBO_EXTRA_PATTERNS)) {
        const match = text.match(pattern);
        if (!match) continue;
        const multiplier = line.multiplier ?? 1;
        const entry = { source: line.source ?? null, text, kind };
        if (kind === "critPerPoint" || kind === "doubleDamagePerPoint") Object.assign(entry, { value: Number(match[1]) * multiplier, perPoints: Number(match[2]) || 1 });
        else if (kind === "pointOnFinisherCrit" || kind === "finisherCharges") entry.value = Number(match[1]);
        else if (kind !== "sequenceReset") entry.value = Number(match[1]) * multiplier;
        state[kind].push(entry);
        break;
      }
    }
  }
  const product = (lines) => lines.reduce((total, line) => total * Math.max(0, 1 + line.value / 100), 1);
  return {
    ...state,
    starterSpeedFactor: product(state.starterSpeed),
    finisherSpeedFactor: product(state.finisherSpeed),
    extraFinishers: state.finisherCharges.reduce((total, line) => total + line.value, 0),
    pointsOnCrit: state.pointOnFinisherCrit.reduce((total, line) => total + line.value, 0),
    any: Object.values(state).some((lines) => lines.length > 0)
  };
}

/** Expected consumed points with "Gains N Combo Point(s) on Critical Strike from Combo Finishers": the base consumption plus N on
 * the share p of Finisher casts that crit (the gained points carry into the next Finisher), each capped by the max Combo Points. */
export function expectedConsumedWithCritPoints(baseConsumed, pointsOnCrit, critCastChance, maxPoints = MAX_COMBO_POINTS_DEFAULT) {
  if (!(pointsOnCrit > 0) || !(critCastChance > 0)) return baseConsumed;
  const p = Math.min(1, critCastChance);
  return (1 - p) * Math.min(maxPoints, baseConsumed) + p * Math.min(maxPoints, baseConsumed + pointsOnCrit);
}

// Each Finisher of a sequence is stamped with the Combo Points held when it is created and takes them; every Finisher but the sequence's
// last gets them back (user decision 2026-11-28, research/combo-points-finisher-charges-2026-11-27.md; supersedes the 2026-11-09 reading
// that a later Finisher consumes only the points gained since the previous one). Two layers:
// - SS14 client (static reading of the private copy; 2026-11-09, re-read 2026-11-27): the cast routine 0x141df2c00 creates one skill
//   instance per Combo step and calls 0x141defa80 on it: a Starter adds field 2012116 to fight resource 22 (Combo Points), every instance
//   is stamped with field 2012104 = resource 22 at that moment, then a Finisher changes resource 22 by -100%; the step chooser 0x142048020
//   repeats the Finisher while its count is below field 2012108 (Combo Finisher charges), each Finisher its own cast.
// - The player's innate affix 413647904 ("Combo skill Finisher returns Combo Points"; config_c 512, the player's innate affix list; its
//   rows only set locals, so the generated recipe table shows them empty): on 1000069 a Starter resets a counter, each Finisher raises it,
//   reads its stamp (GetField(2012104, flag 1) on the instance) and, while the counter is below field 2012108, adds the stamp back to
//   resource 22 at once (node 627). So with one Finisher nothing is refunded; with C Finishers the first C - 1 are.
// Net: every Finisher holds the Starters' points (manual 1001013028 / 1001013029, "both Finishers will consume 10 points each"), plus the
// crit points gained so far, which are refunded with the stamp and so accumulate: "Gains N Combo Point(s) on Critical Strike from Combo
// Finishers" (313241984: trigger 1000033 on a crit hit with the Finisher tag, once per cast, node 627 +N) lands on the Finisher's first
// crit hit, before the next Finisher's stamp (inferred), so Finisher k (0-based) holds the Starters' points + N x (the crits among the
// previous sequence's last Finisher and its own sequence's k earlier Finishers): k + 1 independent chances at the same crit-cast chance.
// Starter crit points (Gale Slash: Dominance) are in the Starters' points. Clones, Amplification and the per-point lines read each
// instance's stamp. Inferred links (open question combo-finisher-refund): config_c 512 applied to the player; the crit gain landing before
// the next stamp. With the Seething Spirit casting the skill, one sequence and one counter are shared (src/combo-shared-sequence.js, open
// question rehan-spirit-shared-combo); these functions stay the reading for a caster alone.
/** Expected points of a Finisher holding the Starters' points + N for each of `gains` independent crit chances, each outcome capped. */
function expectedPointsWithGains(starterPoints, pointsOnCrit, critCastChance, gains, maxPoints) {
  if (!(pointsOnCrit > 0) || !(critCastChance > 0) || gains <= 0) return Math.min(maxPoints, starterPoints);
  const p = Math.min(1, critCastChance);
  let expected = 0, choose = 1;
  for (let j = 0; j <= gains; j += 1) {
    if (j > 0) choose = choose * (gains - j + 1) / j;
    expected += choose * Math.pow(p, j) * Math.pow(1 - p, gains - j) * Math.min(maxPoints, starterPoints + pointsOnCrit * j);
  }
  return expected;
}

/** Expected consumed points per Finisher of the sequence (the refund reading above). The first keeps the single-Finisher reading. */
export function finisherConsumedPoints({ starterPoints, finishers = 1, pointsOnCrit = 0, critCastChance = 0, maxPoints = MAX_COMBO_POINTS_DEFAULT } = {}) {
  const count = Math.max(1, Math.floor(Number(finishers) || 1));
  const first = expectedConsumedWithCritPoints(starterPoints, pointsOnCrit, critCastChance, maxPoints);
  return [first, ...Array.from({ length: count - 1 }, (_, k) => expectedPointsWithGains(starterPoints, pointsOnCrit, critCastChance, k + 2, maxPoints))];
}

/** The Finishers of one sequence as weighted instances: the first at its expected consumed points (as the single-Finisher reading),
 * each later one (index k) split by whether all of its k + 1 crit chances gave their points (the Starters' points + N x (k + 1), weight
 * p^(k + 1)) or not (the rest, at their mean points), so a whole-Clone or whole-hit count and the per-point factors read each outcome's own
 * points. Weights sum to 1 per Finisher. */
export function finisherChargeInstances({ starterPoints, finishers = 1, pointsOnCrit = 0, critCastChance = 0, maxPoints = MAX_COMBO_POINTS_DEFAULT } = {}) {
  const [first, ...later] = finisherConsumedPoints({ starterPoints, finishers, pointsOnCrit, critCastChance, maxPoints });
  const p = Math.max(0, Math.min(1, Number(critCastChance) || 0)), gained = Math.max(0, Number(pointsOnCrit) || 0);
  const base = Math.min(maxPoints, Math.max(0, Number(starterPoints) || 0));
  const instances = [{ index: 0, points: first, weight: 1 }];
  later.forEach((expected, k) => {
    const index = k + 1, gains = k + 2;
    if (!(gained > 0) || !(p > 0)) instances.push({ index, points: base, weight: 1 });
    else if (p >= 1) instances.push({ index, points: Math.min(maxPoints, base + gained * gains), weight: 1 });
    else {
      const weight = Math.pow(p, gains), top = Math.min(maxPoints, base + gained * gains);
      const rest = Math.max(0, (expected - weight * top) / (1 - weight));
      instances.push({ index, points: top, weight, outcome: "crit" }, { index, points: rest, weight: 1 - weight, outcome: "none" });
    }
  });
  return instances;
}

// One Combo sequence shared by you and a ghost that casts your Combo skill (the Seething Spirit; research/spectral-slash-overshoot-2026-11-28.md
// §4.1, user decision 2026-11-28 "go with your finding"; provisional, open question rehan-spirit-shared-combo).
//
// SS14 client (static reading of the private copy): the step picker 0x141dee5a0 and the stamp routine 0x141defa80 test whether the caster has
// the ghost component (0x2b), the skill's owner differs from the caster and the owner has a skill-cast component; then the step map, the
// last-skill id, the time stamp and fight resource 22 (Combo Points) are the owner's. "The skill's owner" is the creator of the skill entity
// (0x141e032f0, component 8), and config_ghost 10100 (the Seething Spirit) takes its skills from its master ("use filtered skills" and "skill
// source is the master" set, as Youga's Spacetime Illusion). So the Spirit takes whichever step of your sequence is next, adds to and empties
// your counter, and its Finisher is stamped with your points. The link that puts your skill entity into the Spirit's skill map was not found
// (inferred). Your innate refund affix 413647904 has no "not mine" tag and the Spirit's 1000069 is forwarded to your affix component
// (0x142417e30, ghost 10100's two forward flags), so the refund counts its casts: one sequence, one refund counter, every Finisher but the
// sequence's last refunded whoever casts it.
// The crit points ("Gains N Combo Point(s) on Critical Strike from Combo Finishers", 313241984 on 1000033; Gale Slash: Dominance's Starter
// crits, 955168320): a hit event is raised on its attacker only (0x141fbaac0, 2026-11-10), and the Spirit is its own attacker, so only your
// own crits add points. A Finisher's crit points land when its action ends (research note §4.4: one video event, inferred), into whatever
// counter exists then: after any step the other caster made meanwhile, and into the next sequence when the sequence's last Finisher was
// stamped before they land.
//
// The walk: both casters always busy, each step taken by whichever caster is free first (you on a tie), each at its own steady speed over
// the cycle's own step times; a deterministic timeline (crits do not change it), so each Finisher's stamp is the Starters' points + N × the
// number of your crit chances that landed in the counter since its last empty: exact in expectation as a binomial on that count. The ghost's
// time shares split the fight into three regimes: both casting (the walk), you alone (no ghost: today's closed form, Finisher k holding the
// Starters' points + N × Binomial(k + 1, p)) and the ghost alone (you Disarmed: every Finisher holds the Starters' points).
// The steady walk locks into a pattern of who casts which step (on the 3 T fixture you never cast the sequence's first Finisher). It is
// smooth near the fixtures' rates but steep in bands elsewhere, where a small change of rate moves who casts the Finishers; averaging over
// the ghost's start offset or casting on 30 Hz frames does not remove them (open question rehan-spirit-shared-combo has the sizes), so no
// spread is added.
import { MAX_COMBO_POINTS_DEFAULT } from "./combo-points.js";

const WARM_CYCLES = 40, MEASURED_CYCLES = 1000, EPS = 1e-15;
const memo = new Map();
const round = (value) => Math.round(value * 1e4) / 1e4;

function binomial(count, chance) {
  const out = new Array(count + 1).fill(0);
  let choose = 1;
  for (let i = 0; i <= count; i += 1) {
    if (i > 0) choose = choose * (count - i + 1) / i;
    out[i] = choose * Math.pow(chance, i) * Math.pow(1 - chance, count - i);
  }
  return out;
}

/**
 * The shared regime's timeline: per caster, its casts of each step per second and, per Finisher of the sequence, how many of your crit
 * chances its stamps held (a histogram, with the deterministic Starter points summed per count).
 * @param {number[]} relSeconds the cycle's step times (relative; the same for both casters)
 * @param {(number|null)[]} finisherOf each step's Finisher index (0-based) or null for a Starter
 * @param {number[]} starterOf each step's Starter index (0-based) or null
 */
function walkShared({ relSeconds, finisherOf, starterOf, rates, starterPoints, yourStarterCrit, crits }) {
  const cycle = relSeconds.reduce((sum, value) => sum + value, 0);
  const starters = starterOf.filter((value) => value !== null).length || 1;
  const finishers = finisherOf.filter((value) => value !== null).length;
  const durations = rates.map((rate) => relSeconds.map((seconds) => seconds / cycle / rate));
  const warm = WARM_CYCLES / rates[0], horizon = warm + MEASURED_CYCLES / rates[0];
  const casters = rates.map(() => ({ free: 0 }));
  const stats = rates.map(() => ({ casts: relSeconds.map(() => 0), finishers: Array.from({ length: finishers }, () => new Map()) }));
  let step = 0, points = 0;
  const tokens = []; // land times of your Finisher crit chances not yet emptied (non-decreasing: one Finisher time for every cast)
  let head = 0;
  for (;;) {
    const index = casters[0].free <= casters[1].free ? 0 : 1, caster = casters[index], t = caster.free;
    if (t >= horizon) break;
    const record = t >= warm, duration = durations[index][step], finisher = finisherOf[step];
    if (record) stats[index].casts[step] += 1;
    if (finisher === null) points += starterPoints / starters + (index === 0 ? yourStarterCrit[starterOf[step]] || 0 : 0);
    else {
      let landed = 0;
      for (let k = head; k < tokens.length && tokens[k] <= t; k += 1) landed += 1;
      if (record) {
        const bucket = stats[index].finishers[finisher], entry = bucket.get(landed) || { count: 0, points: 0 };
        entry.count += 1; entry.points += points;
        bucket.set(landed, entry);
      }
      // The sequence's last Finisher keeps its stamp; the others are refunded (the counter stays as it was).
      if (finisher === finishers - 1) {
        points = 0;
        while (head < tokens.length && tokens[head] <= t) head += 1;
      }
      if (index === 0 && crits) tokens.push(t + duration);
    }
    step = (step + 1) % relSeconds.length;
    caster.free = t + duration;
  }
  const measured = horizon - warm;
  return stats.map((caster) => ({ castsPerSecond: caster.casts.map((count) => count / measured), finishers: caster.finishers.map((bucket) => [...bucket].map(([landed, entry]) => ({ landed, perSecond: entry.count / measured, points: entry.points / entry.count }))) }));
}

/**
 * @param {object} p
 * @param {{seconds:number, finisher:number|null}[]} p.steps the cycle's steps in order (Finisher place 1-based, null on a Starter step)
 * @param {{you:number, ghost:number}} p.activeRates each caster's cycles per second while it casts
 * @param {{you:number, ghost:number}} p.uses each caster's cycles per second over the whole fight (the hit's use basis)
 * @param {{shared:number, youAlone:number, ghostAlone:number}} p.shares the fight's time shares of the three regimes
 * @param {number} p.starterPoints the Starters' points of one sequence (every caster's Starters give them)
 * @param {number[]} p.yourStarterCrit expected extra points per Starter step when you cast it (Gale Slash: Dominance), by Starter order
 * @param {number} p.pointsOnCrit N, gained on your Finisher casts that crit; p.critCastChance their share
 * @returns {{you:object, ghost:object}|null} per caster: stepWeights (casts of each step ÷ its uses), instances [{ index, gains, points,
 *   weight }] (weight = that outcome's casts ÷ its uses), meanPoints per Finisher, castsPerSecond
 */
export function sharedComboSequence({ steps, activeRates, uses, shares, starterPoints, yourStarterCrit = [], pointsOnCrit = 0, critCastChance = 0, maxPoints = MAX_COMBO_POINTS_DEFAULT }) {
  if (!steps?.length || !(activeRates?.you > 0) || !(activeRates?.ghost > 0) || !(uses?.you > 0) || !(uses?.ghost > 0)) return null;
  const relSeconds = steps.map((step) => Number(step.seconds) || 0);
  const finisherOf = steps.map((step) => (step.finisher ? step.finisher - 1 : null));
  let starterCount = 0;
  const starterOf = steps.map((step) => (step.finisher ? null : starterCount++));
  const finishers = finisherOf.filter((value) => value !== null).length;
  if (!finishers || !starterCount || relSeconds.some((seconds) => !(seconds > 0))) return null;
  const p = Math.max(0, Math.min(1, Number(critCastChance) || 0)), N = Math.max(0, Number(pointsOnCrit) || 0);
  const crits = N > 0 && p > 0;
  const key = JSON.stringify([relSeconds, finisherOf, activeRates.you, activeRates.ghost, starterPoints, yourStarterCrit, crits]);
  let walk = memo.get(key);
  if (!walk) {
    walk = walkShared({ relSeconds, finisherOf, starterOf, rates: [activeRates.you, activeRates.ghost], starterPoints, yourStarterCrit, crits });
    if (memo.size > 64) memo.clear();
    memo.set(key, walk);
  }
  const yourAlonePoints = starterPoints + yourStarterCrit.reduce((sum, value) => sum + (Number(value) || 0), 0);
  const capped = (points) => Math.min(maxPoints, points);
  // Both casters' mean points per Finisher (the sequence's, whoever casts it): a caster with no cast of a Finisher reports this one.
  const sequenceMeans = Array.from({ length: finishers }, (_, index) => {
    let total = 0, weighted = 0;
    for (const side of walk) for (const { landed, perSecond, points } of side.finishers[index]) { total += perSecond; weighted += perSecond * capped(points + N * p * landed); }
    return total > 0 ? weighted / total : capped(starterPoints);
  });
  // One caster's step weights and Finisher outcomes over the three regimes.
  const caster = (which) => {
    const shared = walk[which === "you" ? 0 : 1];
    const aloneShare = which === "you" ? shares.youAlone : shares.ghostAlone;
    const rate = activeRates[which], basis = uses[which];
    const castsPerSecond = relSeconds.map((_, step) => shares.shared * shared.castsPerSecond[step] + aloneShare * rate);
    const stepWeights = castsPerSecond.map((casts) => casts / basis);
    const instances = [], meanPoints = [];
    for (let index = 0; index < finishers; index += 1) {
      const outcomes = new Map(); // gains -> { perSecond, pointsSum }
      const add = (gains, perSecond, points) => { if (!(perSecond > EPS)) return; const entry = outcomes.get(gains) || { perSecond: 0, points: 0 }; entry.perSecond += perSecond; entry.points += perSecond * points; outcomes.set(gains, entry); };
      for (const { landed, perSecond, points } of shared.finishers[index]) {
        const chances = crits ? binomial(landed, p) : [1];
        chances.forEach((chance, gains) => add(gains, shares.shared * perSecond * chance, points));
      }
      // Alone: you, as today (Finisher k holds the Starters' points + N × Binomial(k + 1, p)); the ghost, the Starters' points only.
      if (aloneShare > 0) {
        if (which === "you") (crits ? binomial(index + 1, p) : [1]).forEach((chance, gains) => add(gains, aloneShare * rate * chance, yourAlonePoints));
        else add(0, aloneShare * rate, starterPoints);
      }
      let total = 0, weighted = 0;
      for (const [gains, entry] of [...outcomes].sort((a, b) => a[0] - b[0])) {
        const points = capped(entry.points / entry.perSecond + N * gains);
        instances.push({ index, gains, points, weight: entry.perSecond / basis, shared: true });
        total += entry.perSecond; weighted += entry.perSecond * points;
      }
      meanPoints.push(total > 0 ? weighted / total : sequenceMeans[index]);
    }
    return { stepWeights, instances, meanPoints, castsPerSecond };
  };
  return {
    shares: { shared: round(shares.shared), youAlone: round(shares.youAlone), ghostAlone: round(shares.ghostAlone) },
    activeRates: { you: round(activeRates.you), ghost: round(activeRates.ghost) },
    sharedMeanPoints: sequenceMeans,
    you: caster("you"), ghost: caster("ghost")
  };
}

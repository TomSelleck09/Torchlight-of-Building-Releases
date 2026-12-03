// The crafting plan with pool blocking: a Markov decision process over the item's slot contents, solved exactly. Pure; no game data
// is read here (src/crafting-cost.js builds the problem from the crafting tables and the craft catalog and calls solveCraftPlan).
// Research: research/gear-crafting-costs-2026-12-03.md ("Pool blocking").
//
// The game's rules it encodes (settled with the user 2026-12-03): one Craft attempt fills one slot with an affix drawn from one pool
// (side, library) and always replaces what the slot held, so you can keep rolling a slot indefinitely and nothing ruins the item; a
// family already on the item cannot roll in another slot (the slot being rolled does not block its own family); 3 prefix and 3
// suffix slots; at most N Advanced / Ultimate affixes (the cap predicate, data driven: "2 of each" or "2 in total"). Pool blocking:
// a non-target affix kept in another slot of the same side leaves the pool, so the target's share of the pool grows; the kept
// blocker is overwritten later when its slot is needed (by a target roll, or by a Basic roll when it holds an Advanced / Ultimate
// affix and the cap needs the room).
//
// The state: per side, the multiset of slot contents, each one of
//   E: empty or an affix that never matters (a Basic affix on a side with no Basic target),
//   D(i): target i landed at its tier,
//   U(i): target i's family below its tier (tracked only when its pool holds another target on that side: then it blocks for them),
//   B(L, k): a non-target family of pool L (L has a target on that side) with lumping key k (its eligible tier rows); families with
//            the same rows are interchangeable under any odds reading built from the rows (an exact symmetry), at most their number
//            at once. The odds reading itself (affix-first or tier-first) is only in the pools' outcome functions.
// Slots of a side are interchangeable, so the multiset is enough. Sides interact only through the cap (and the Ultimate surcharge
// when it is not 1); src/crafting-cost.js solves them separately when nothing couples them.
//
// The solve: the value of a state is the least expected FE to finish. Choosing a slot to roll makes a "hole" state (the slot's
// content no longer matters: it is replaced and does not block its own family). Rolling a hole in pool L until an outcome in the
// keep set K lands is the optimal stopping problem W = (c + sum_K p_k V_k) / sum_K p_k, K the outcomes with V_k < W, so the
// re-roll loop (the slow, low-probability part) is solved in closed form; the remaining cycles (blockers swapped) are settled by a
// few Gauss-Seidel sweeps from +Infinity in order of progress. The policy is then evaluated for the expected attempts per pool
// (the materials table), and its likeliest path gives the short step lines.

const HOLE = 31;
const KINDS = { E: "E", D: "D", U: "U", B: "B" };

/**
 * problem: {
 *   sides: [{ name, slots }],                       // the sides in this solve (1 or 2)
 *   targets: [{ side, lib, familyId, label, minTier, trackBelow }], // side = index into sides
 *   pools: [{ side, lib, cost, families: [{ id, label, weight, key }], outcomes(excludedIds:Set) -> Map(id -> Map(tier -> p)) }],
 *            // `key`: families with the same key are interchangeable in `outcomes` (the caller's promise; default the weight), so
 *            // they lump into one blocker class. The odds reading lives only in `outcomes`: the solver assumes nothing about it.
 *            // one per (side, library) the plan may roll: every library with a target on that side, and Basic on every side (the
 *            // "clearing" roll: on a side with no Basic target its outcomes all count as E)
 *   cap: { allows(lib, countsInOtherSlots:Map(lib -> n)) -> bool, libs: Set },
 *   surcharge: { factor, lib },                     // the roll's cost x factor while `lib` content sits in another slot
 *   order: null | [targetIndex...],                 // ordered mode: work on the first target of the order not yet landed
 *   maxStates,                                      // guard (default 300,000 full + hole states)
 *   maxSweeps, sweepBudget,                         // guards on the sweeps (300; nodes x sweeps 6e6): a solve that has not
 *                                                   // settled by then reports converged: false (every case tried settles in <= 20)
 * }
 * Returns { feasible, value, start, policy, rollsByPool, states, ... } or { feasible: false, reason }.
 */
export function solveCraftPlan(problem) {
  const { sides, targets, pools, cap, surcharge = { factor: 1, lib: "Ultimate Affix" }, order = null, maxStates = 300000, maxSweeps = 300, sweepBudget = 6e6 } = problem;
  const ordered = Array.isArray(order) && order.length > 0;

  // ---- Classes per side -----------------------------------------------------------------------------------------------------
  const sideClasses = sides.map(() => [{ kind: KINDS.E, lib: null }]);
  const targetClass = targets.map(() => ({ D: -1, U: -1 }));
  targets.forEach((target, index) => {
    const list = sideClasses[target.side];
    targetClass[index].D = list.push({ kind: KINDS.D, lib: target.lib, target: index, familyIds: [target.familyId] }) - 1;
    if (target.trackBelow) targetClass[index].U = list.push({ kind: KINDS.U, lib: target.lib, target: index, familyIds: [target.familyId] }) - 1;
  });
  const targetLibsOnSide = sides.map((_, side) => new Set(targets.filter((target) => target.side === side).map((target) => target.lib)));
  const familyClassOnSide = sides.map(() => new Map()); // familyId -> class index (B classes)
  for (const pool of pools) {
    if (!targetLibsOnSide[pool.side].has(pool.lib)) continue;
    const targetIds = new Set(targets.filter((target) => target.side === pool.side).map((target) => target.familyId));
    const groups = new Map();
    for (const family of pool.families) {
      if (targetIds.has(family.id) || !(family.weight > 0)) continue;
      const key = family.key ?? String(family.weight);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(family);
    }
    for (const [, families] of [...groups].sort((a, b) => b[1][0].weight - a[1][0].weight)) {
      const index = sideClasses[pool.side].push({ kind: KINDS.B, lib: pool.lib, weight: families[0].weight, familyIds: families.map((f) => f.id), labels: families.map((f) => f.label), max: families.length }) - 1;
      for (const family of families) familyClassOnSide[pool.side].set(family.id, index);
    }
  }
  if (sideClasses.some((list) => list.length >= HOLE)) return { feasible: false, reason: "too many affix classes" };
  const targetOfFamily = sides.map((_, side) => {
    const map = new Map();
    targets.forEach((target, index) => { if (target.side === side) map.set(target.familyId, index); });
    return map;
  });
  // Flat tables: the libraries that carry a cap or the surcharge get small codes; per (side, class) the code, -1 for none.
  const libNames = [...new Set([...(cap?.libs || []), surcharge?.lib].filter(Boolean))];
  const libCode = sides.map((_, side) => Int8Array.from(sideClasses[side].map((cls) => (cls.lib ? libNames.indexOf(cls.lib) : -1))));
  const isDone = sides.map((_, side) => Uint8Array.from(sideClasses[side].map((cls) => (cls.kind === KINDS.D ? 1 : 0))));
  const capOf = libNames.map((lib) => (cap?.libs?.has(lib) ? lib : null));
  const surchargeCode = surcharge?.factor > 0 && surcharge.factor !== 1 ? libNames.indexOf(surcharge.lib) : -1;

  // ---- States: per side a sorted run of class ids; the joint key is base 32 -------------------------------------------------
  const offsets = [];
  let width = 0;
  for (const side of sides) { offsets.push(width); width += side.slots; }
  const encode = (state) => { let key = 0; for (let i = 0; i < width; i += 1) key = key * 32 + state[i]; return key; };
  const sortSide = (state, side) => {
    const from = offsets[side], to = from + sides[side].slots;
    for (let i = from + 1; i < to; i += 1) { const v = state[i]; let j = i - 1; while (j >= from && state[j] > v) { state[j + 1] = state[j]; j -= 1; } state[j + 1] = v; }
    return state;
  };
  const sideSlots = (state, side) => Array.from(state.subarray(offsets[side], offsets[side] + sides[side].slots));
  const openSlot = (state, side, value) => {
    const next = state.slice();
    const from = offsets[side];
    for (let i = from; i < from + sides[side].slots; i += 1) if (next[i] === value) { next[i] = HOLE; break; }
    return sortSide(next, side);
  };
  const place = (state, side, cls) => {
    const next = state.slice();
    const from = offsets[side];
    for (let i = from; i < from + sides[side].slots; i += 1) if (next[i] === HOLE) { next[i] = cls; break; }
    return sortSide(next, side);
  };
  const sideOf = (index) => { let side = 0; while (side + 1 < sides.length && index >= offsets[side + 1]) side += 1; return side; };
  const slotSide = Int8Array.from({ length: width }, (_, i) => sideOf(i));
  const libCount = (state, code) => {
    let n = 0;
    for (let i = 0; i < width; i += 1) { const v = state[i]; if (v !== HOLE && libCode[slotSide[i]][v] === code) n += 1; }
    return n;
  };
  const goalOf = (state) => targets.every((target, index) => {
    const from = offsets[target.side];
    for (let i = from; i < from + sides[target.side].slots; i += 1) if (state[i] === targetClass[index].D) return true;
    return false;
  });
  const doneOf = (state) => targets.map((target, index) => {
    const from = offsets[target.side];
    for (let i = from; i < from + sides[target.side].slots; i += 1) if (state[i] === targetClass[index].D) return true;
    return false;
  });
  const currentOf = (state) => {
    if (!ordered) return -1;
    const done = doneOf(state);
    const next = order.find((index) => !done[index]);
    return next === undefined ? -1 : next;
  };

  // ---- One roll's outcome classes ------------------------------------------------------------------------------------------
  const outcomeCache = new Map();
  /** The outcome classes of one roll of pool `poolIndex` into the hole on `side`: { classes, probs, reject }. */
  function rollOutcomes(state, side, poolIndex) {
    const others = sideSlots(state, side).filter((value) => value !== HOLE);
    const cacheKey = `${poolIndex}|${others.join(",")}`;
    const cached = outcomeCache.get(cacheKey);
    if (cached) return cached;
    const pool = pools[poolIndex];
    const excluded = new Set();
    const used = new Map();
    for (const value of others) {
      const cls = sideClasses[side][value];
      if (cls.kind === KINDS.E) continue;
      if (cls.kind === KINDS.B) { const n = used.get(value) || 0; excluded.add(cls.familyIds[n]); used.set(value, n + 1); }
      else excluded.add(cls.familyIds[0]);
    }
    const byClass = new Map();
    let reject = 0;
    const libHasTarget = targetLibsOnSide[side].has(pool.lib);
    for (const [familyId, byTier] of pool.outcomes(excluded)) {
      for (const [tier, p] of byTier) {
        if (!(p > 0)) continue;
        let cls;
        if (!libHasTarget) cls = 0;
        else if (targetOfFamily[side].has(familyId)) {
          const index = targetOfFamily[side].get(familyId);
          cls = tier <= targets[index].minTier ? targetClass[index].D : targetClass[index].U;
        } else cls = familyClassOnSide[side].get(familyId) ?? 0;
        if (cls < 0) { reject += p; continue; }
        byClass.set(cls, (byClass.get(cls) || 0) + p);
      }
    }
    // A failed craft (probability no live family takes: tier first, Q2) leaves a Blemish in the slot (sourced: the game's Success rate
    // tooltip, "the gear will have a Blemish, which occupies an affix slot"): no family, so the empty class, and the slot's previous
    // affix is gone. The policy may keep it (a cleared slot) or roll the slot again.
    let landed = reject;
    for (const p of byClass.values()) landed += p;
    const failure = Math.max(0, 1 - landed);
    if (failure > 1e-12) byClass.set(0, (byClass.get(0) || 0) + failure);
    // successRate: the game's Craft panel Success Rate for this roll (the summed outcome probability, observed 2026-12-03).
    const result = { classes: [...byClass.keys()], probs: [...byClass.values()], reject, successRate: 1 - failure };
    outcomeCache.set(cacheKey, result);
    return result;
  }
  const poolsBySide = sides.map((_, side) => pools.map((pool, index) => ({ pool, index })).filter(({ pool }) => pool.side === side));
  const capAllows = (state, poolIndex) => {
    const code = libNames.indexOf(pools[poolIndex].lib);
    if (code < 0 || !capOf[code]) return true;
    const counts = new Map([[pools[poolIndex].lib, libCount(state, code)]]);
    return cap.allows(pools[poolIndex].lib, counts);
  };
  const rollCost = (state, poolIndex) => {
    const base = pools[poolIndex].cost;
    if (surchargeCode < 0 || libCount(state, surchargeCode) === 0) return { cost: base, factor: 1 };
    return { cost: base * surcharge.factor, factor: surcharge.factor };
  };

  // ---- Reachable states ------------------------------------------------------------------------------------------------------
  // Node arrays: a full node has options (roll: open a slot -> a hole node; clear: a Basic roll that keeps every outcome); a hole
  // node has rolls (pool, cost, outcome node ids and probabilities).
  const ids = new Map();
  const states = [];
  const holeSide = []; // -1 for a full node
  const goal = [];
  const options = []; // per full node: [{ kind, side, from, hole } | { kind: "clear", side, from, pool, cost, attempts, factor, next, probs }]
  const rolls = []; // per hole node: [{ pool, cost, factor, next: Int32Array, probs: Float64Array }]
  const nodeOf = (state, side) => {
    const key = encode(state);
    let id = ids.get(key);
    if (id === undefined) {
      id = states.length;
      ids.set(key, id);
      states.push(state);
      holeSide.push(side);
      goal.push(side < 0 && goalOf(state));
      options.push(null);
      rolls.push(null);
    }
    return id;
  };
  const start = nodeOf(new Int8Array(width), -1);
  for (let id = 0; id < states.length; id += 1) {
    if (states.length > maxStates) return { feasible: false, reason: `the plan has more than ${maxStates} states`, tooLarge: true };
    const state = states[id];
    if (holeSide[id] < 0) {
      if (goal[id]) continue;
      const list = [];
      const current = currentOf(state);
      for (let side = 0; side < sides.length; side += 1) {
        if (!poolsBySide[side].length) continue;
        if (ordered && current >= 0 && targets[current].side !== side) continue;
        for (const value of new Set(sideSlots(state, side))) {
          if (ordered && isDone[side][value]) continue; // ordered mode keeps landed targets
          list.push({ kind: "roll", side, from: value, hole: nodeOf(openSlot(state, side, value), side) });
        }
      }
      if (ordered && current >= 0) {
        // Clearing, only when the cap stops the current target's pool in every open slot of its side: a Basic roll over an
        // Advanced / Ultimate affix that is not a landed target. Every outcome is kept but a target's family below its tier
        // (untracked: it would block its own target), which is rolled again: c / share, the outcomes renormalised; a failed craft leaves a Blemish, which clears the slot too.
        const target = targets[current];
        const currentPool = poolsBySide[target.side].find(({ pool }) => pool.lib === target.lib)?.index;
        const blocked = currentPool !== undefined && list.every((option) => !capAllows(states[option.hole], currentPool));
        if (blocked) {
          for (let side = 0; side < sides.length; side += 1) {
            const basic = poolsBySide[side].find(({ pool }) => pool.lib === "Basic Affix");
            if (!basic) continue;
            for (const value of new Set(sideSlots(state, side))) {
              if (isDone[side][value] || libCode[side][value] < 0 || !capOf[libCode[side][value]]) continue;
              const holeState = openSlot(state, side, value);
              const { classes, probs, successRate } = rollOutcomes(holeState, side, basic.index);
              // The share of rolls that land a kept outcome: a family below its tier is rejected and rolled again; a failed craft
              // (a Blemish, in the empty class) clears the blocker as well as any other outcome.
              const share = probs.reduce((sum, p) => sum + p, 0);
              if (!(share > 0)) continue;
              const { cost, factor } = rollCost(holeState, basic.index);
              list.push({ kind: "clear", side, from: value, pool: basic.index, cost: cost / share, attempts: 1 / share, factor, successRate, next: Int32Array.from(classes, (cls) => nodeOf(place(holeState, side, cls), -1)), probs: Float64Array.from(probs, (p) => p / share) });
            }
          }
        }
      }
      options[id] = list;
    } else {
      const side = holeSide[id];
      const current = currentOf(state);
      const list = [];
      for (const { pool, index } of poolsBySide[side]) {
        if (ordered && current >= 0 && !(targets[current].side === side && targets[current].lib === pool.lib)) continue;
        if (!capAllows(state, index)) continue;
        const { classes, probs, successRate } = rollOutcomes(state, side, index);
        const { cost, factor } = rollCost(state, index);
        list.push({ pool: index, cost, factor, successRate, next: Int32Array.from(classes, (cls) => nodeOf(place(state, side, cls), -1)), probs: Float64Array.from(probs) });
      }
      rolls[id] = list;
    }
  }
  const n = states.length;

  // ---- Values: Gauss-Seidel from +Infinity, nodes in order of progress -------------------------------------------------------
  const progress = (id) => {
    const state = states[id];
    let score = 0;
    for (let i = 0; i < width; i += 1) {
      const v = state[i];
      if (v === HOLE || v === 0) continue;
      score += isDone[slotSide[i]][v] ? 100 : 1;
    }
    return score * 2 + (holeSide[id] >= 0 ? 1 : 0);
  };
  const sweepOrder = Int32Array.from({ length: n }, (_, i) => i).sort((a, b) => progress(b) - progress(a));
  const value = new Float64Array(n).fill(Infinity);
  for (let id = 0; id < n; id += 1) if (goal[id]) value[id] = 0;
  const bestOption = new Int32Array(n).fill(-1);
  const lower = (a, b) => (Number.isFinite(b) ? a < b - 1e-12 * Math.max(1, Math.abs(b)) : a < b);
  const scratch = new Int32Array(64);
  /** The optimal stopping value of one roll (re-roll the hole until an outcome of the keep set lands; the keep set is a prefix of the outcomes by value). */
  const stopping = (roll) => {
    let m = 0;
    for (let k = 0; k < roll.next.length; k += 1) {
      const v = value[roll.next[k]];
      if (!Number.isFinite(v)) continue;
      let j = m - 1;
      while (j >= 0 && value[roll.next[scratch[j]]] > v) { scratch[j + 1] = scratch[j]; j -= 1; }
      scratch[j + 1] = k;
      m += 1;
    }
    let mass = 0, sum = roll.cost, best = Infinity;
    for (let i = 0; i < m; i += 1) {
      const k = scratch[i];
      const v = value[roll.next[k]];
      if (i > 0 && v >= best) break;
      mass += roll.probs[k];
      sum += roll.probs[k] * v;
      const w = sum / mass;
      if (lower(w, best)) best = w;
    }
    return best;
  };
  let sweeps = 0;
  let converged = false;
  const sweepLimit = Math.max(20, Math.min(maxSweeps, Math.ceil(sweepBudget / Math.max(1, n))));
  for (; sweeps < sweepLimit; sweeps += 1) {
    let change = 0;
    for (let s = 0; s < n; s += 1) {
      const id = sweepOrder[s];
      if (goal[id]) continue;
      let best = Infinity, choice = -1;
      if (holeSide[id] < 0) {
        const list = options[id];
        for (let o = 0; o < list.length; o += 1) {
          const option = list[o];
          let v;
          if (option.kind === "roll") v = value[option.hole];
          else { v = option.cost; for (let k = 0; k < option.next.length; k += 1) v += option.probs[k] * value[option.next[k]]; }
          if (lower(v, best)) { best = v; choice = o; }
        }
      } else {
        const list = rolls[id];
        for (let r = 0; r < list.length; r += 1) {
          const v = stopping(list[r]);
          if (lower(v, best)) { best = v; choice = r; }
        }
      }
      if (best < value[id]) {
        const before = value[id];
        change = Math.max(change, Number.isFinite(before) ? (before - best) / Math.max(1, best) : Infinity);
        value[id] = best;
        bestOption[id] = choice;
      }
    }
    if (change < 1e-13) { converged = true; break; }
  }
  if (!Number.isFinite(value[start])) return { feasible: false, reason: "no sequence of crafts reaches every target under the caps" };
  /** The keep set of a hole's chosen roll at the final values: the outcomes worth less than the hole's own value. */
  const keepOf = (id) => {
    const roll = rolls[id][bestOption[id]];
    const keep = [];
    for (let k = 0; k < roll.next.length; k += 1) if (value[roll.next[k]] < value[id] - 1e-12 * Math.max(1, value[id])) keep.push(k);
    return { roll, keep };
  };

  // ---- Expected rolls per pool under the policy, over the states the policy reaches ------------------------------------------
  const reach = new Uint8Array(n);
  const stack = [start];
  reach[start] = 1;
  const edges = (id) => {
    if (goal[id]) return [];
    if (holeSide[id] < 0) {
      const option = options[id][bestOption[id]];
      return option.kind === "roll" ? [option.hole] : [...option.next];
    }
    const { roll, keep } = keepOf(id);
    return keep.map((k) => roll.next[k]);
  };
  while (stack.length) for (const next of edges(stack.pop())) if (!reach[next]) { reach[next] = 1; stack.push(next); }
  const reached = [...sweepOrder].filter((id) => reach[id]);
  const keyCount = pools.length * 2;
  const slot = (poolIndex, factor) => poolIndex * 2 + (factor === 1 ? 0 : 1);
  const expect = new Float64Array(n * keyCount);
  let evalConverged = false;
  const evalLimit = Math.max(50, Math.min(5000, Math.ceil(sweepBudget / Math.max(1, reached.length))));
  for (let sweep = 0; sweep < evalLimit; sweep += 1) {
    let change = 0;
    for (const id of reached) {
      if (goal[id]) continue;
      const base = id * keyCount;
      const next = new Float64Array(keyCount);
      if (holeSide[id] < 0) {
        const option = options[id][bestOption[id]];
        if (option.kind === "roll") next.set(expect.subarray(option.hole * keyCount, option.hole * keyCount + keyCount));
        else {
          next[slot(option.pool, option.factor)] += option.attempts;
          for (let k = 0; k < option.next.length; k += 1) { const child = option.next[k] * keyCount; for (let j = 0; j < keyCount; j += 1) next[j] += option.probs[k] * expect[child + j]; }
        }
      } else {
        const { roll, keep } = keepOf(id);
        let mass = 0;
        for (const k of keep) mass += roll.probs[k];
        next[slot(roll.pool, roll.factor)] += 1 / mass;
        for (const k of keep) { const child = roll.next[k] * keyCount; const w = roll.probs[k] / mass; for (let j = 0; j < keyCount; j += 1) next[j] += w * expect[child + j]; }
      }
      for (let j = 0; j < keyCount; j += 1) { change = Math.max(change, Math.abs(next[j] - expect[base + j]) / Math.max(1, next[j])); expect[base + j] = next[j]; }
    }
    if (change < 1e-12) { evalConverged = true; break; }
  }
  const rollsByPool = [];
  for (let poolIndex = 0; poolIndex < pools.length; poolIndex += 1) for (const surcharged of [0, 1]) {
    const attempts = expect[start * keyCount + poolIndex * 2 + surcharged];
    if (attempts > 0) rollsByPool.push({ pool: poolIndex, factor: surcharged ? surcharge.factor : 1, attempts });
  }
  const evaluated = rollsByPool.reduce((sum, entry) => sum + entry.attempts * pools[entry.pool].cost * entry.factor, 0);
  const consistent = Math.abs(evaluated - value[start]) <= 1e-6 * Math.max(1, value[start]);

  return {
    feasible: true,
    converged: converged && evalConverged && consistent,
    value: value[start],
    evaluated,
    rollsByPool,
    attempts: rollsByPool.reduce((sum, entry) => sum + entry.attempts, 0),
    states: { nodes: n, reached: reached.length, sweeps },
    steps: likeliestPath(),
    policy: { decide, classOf: (side, familyId, tier) => classify(side, familyId, tier) },
  };

  // ---- The likeliest path: one short step per decision -----------------------------------------------------------------------
  function describeClass(side, cls) {
    const entry = sideClasses[side][cls];
    if (entry.kind === KINDS.D || entry.kind === KINDS.U) return { kind: entry.kind === KINDS.D ? "target" : "below", target: entry.target, lib: entry.lib };
    if (entry.kind === KINDS.B) return { kind: "blocker", lib: entry.lib, weight: entry.weight, familyIds: entry.familyIds.slice(), labels: entry.labels.slice() };
    return { kind: "empty" };
  }
  function likeliestPath() {
    const physical = sides.map((side) => Array(side.slots).fill(0));
    const steps = [];
    let id = start;
    const seen = new Set();
    while (!goal[id] && bestOption[id] >= 0 && steps.length < 40) {
      if (seen.has(id)) break;
      seen.add(id);
      const option = options[id][bestOption[id]];
      const side = option.side;
      const slotIndex = Math.max(0, physical[side].indexOf(option.from));
      const replaced = sideClasses[side][option.from];
      const othersOf = (cls) => physical[side].filter((value, index) => index !== slotIndex && value === cls).length;
      const describeKept = (cls, p) => {
        const entry = describeClass(side, cls);
        if (entry.kind === "blocker") { const k = othersOf(cls); entry.familyIds = entry.familyIds.slice(k); entry.labels = entry.labels.slice(k); }
        return { ...entry, p };
      };
      if (option.kind === "clear") {
        let top = 0;
        for (let k = 1; k < option.next.length; k += 1) if (option.probs[k] > option.probs[top]) top = k;
        steps.push({ kind: "clear", side, slot: slotIndex, pool: option.pool, replaced: describeClass(side, option.from), expectedAttempts: option.attempts, cost: option.cost, factor: option.factor, successRate: option.successRate });
        physical[side][slotIndex] = classOfNode(option.next[top], side, physical[side], slotIndex);
        id = option.next[top];
        continue;
      }
      const holeId = option.hole;
      const { roll, keep } = keepOf(holeId);
      const keptSet = new Set(keep);
      let mass = 0;
      for (const k of keep) mass += roll.probs[k];
      const clsOf = (k) => classOfNode(roll.next[k], side, physical[side], slotIndex);
      const keptTargets = [], keptBlockers = [], skipped = [];
      let top = keep[0];
      for (let k = 0; k < roll.next.length; k += 1) {
        const cls = clsOf(k);
        const kind = sideClasses[side][cls].kind;
        if (keptSet.has(k)) {
          if (roll.probs[k] > roll.probs[top]) top = k;
          if (kind === KINDS.D) keptTargets.push({ target: sideClasses[side][cls].target, p: roll.probs[k] });
          else keptBlockers.push(describeKept(cls, roll.probs[k]));
        } else if (kind !== KINDS.E) skipped.push(describeKept(cls, roll.probs[k]));
      }
      const prior = steps.at(-1);
      const topCls = clsOf(top);
      steps.push({
        kind: "roll", side, slot: slotIndex, pool: roll.pool,
        replaced: replaced.kind === KINDS.E ? null : describeClass(side, option.from),
        targets: keptTargets, blockers: keptBlockers, skipped,
        afterBlocker: Boolean(prior && prior.kind === "roll" && prior.pool === roll.pool && prior.side === side && prior.landed === "blocker"),
        landed: sideClasses[side][topCls].kind === KINDS.D ? "target" : "blocker",
        targetChance: keptTargets.reduce((sum, o) => sum + o.p, 0),
        chance: mass, expectedAttempts: 1 / mass, cost: roll.cost, factor: roll.factor, successRate: roll.successRate,
      });
      physical[side][slotIndex] = topCls;
      id = roll.next[top];
    }
    return steps;
  }
  /** The class that landed in `slotIndex` going to node `id` (the side's multiset there minus the other physical slots). */
  function classOfNode(id, side, physicalSide, slotIndex) {
    const there = sideSlots(states[id], side);
    for (let i = 0; i < physicalSide.length; i += 1) {
      if (i === slotIndex) continue;
      const at = there.indexOf(physicalSide[i]);
      if (at >= 0) there.splice(at, 1);
    }
    return there[0] ?? 0;
  }

  // ---- The policy on real slot contents (simulation, tests) -----------------------------------------------------------------
  function classify(side, familyId, tier) {
    if (!familyId) return 0;
    if (targetOfFamily[side].has(familyId)) {
      const index = targetOfFamily[side].get(familyId);
      if (tier <= targets[index].minTier) return targetClass[index].D;
      return targetClass[index].U >= 0 ? targetClass[index].U : null;
    }
    return familyClassOnSide[side].get(familyId) ?? 0;
  }
  /**
   * The policy's next move for real slots: slots[side][i] = { familyId, tier } | null. Returns null when done, or
   * { kind: "roll", side, slot, pool, lib, keep(familyId, tier) -> bool } / { kind: "clear", side, slot, pool, lib }.
   */
  function decide(slots) {
    const classes = slots.map((list, side) => list.map((entry) => (entry ? classify(side, entry.familyId, entry.tier) ?? 0 : 0)));
    const state = new Int8Array(width);
    classes.forEach((list, side) => list.forEach((value, i) => { state[offsets[side] + i] = value; }));
    for (let side = 0; side < sides.length; side += 1) sortSide(state, side);
    const id = ids.get(encode(state));
    if (id === undefined || goal[id]) return null;
    const option = options[id][bestOption[id]];
    const slot = classes[option.side].indexOf(option.from);
    if (option.kind === "clear") return { kind: "clear", side: option.side, slot, pool: option.pool, lib: pools[option.pool].lib };
    const { roll, keep } = keepOf(option.hole);
    const keepSet = new Set(keep.map((k) => classOfNode(roll.next[k], option.side, classes[option.side], slot)));
    return {
      kind: "roll", side: option.side, slot, pool: roll.pool, lib: pools[roll.pool].lib,
      keep: (familyId, tier) => { const cls = classify(option.side, familyId, tier); return cls !== null && keepSet.has(cls); },
    };
  }
}

// The producer of each Cast Speed source the cast-rate ledger reads from the line resolver's `castSpeed` (unification step 3, slice 3.5,
// 2026-11-28; the step 3 brief B.2 row 3.5). src/line-effects.js resolveLineEffects builds `castSpeed` ({ increasedPercent,
// additionalPercents, sources }) from the resolver's derived bodies, the combat states', the follower's, the hero modules' and the Origin
// of Spirit Magus lines; src/planner.js appends the active Auras' added Cast Speed (Pantheon's Elegy), Periodic Burst's time-averaged
// speed, the Empower buffs' Cast Speed and the support buffs' Cast Speed. Each push site marks the source object it pushes with its
// producer here, so the ledger (src/scorching-beam-cast-rate.js castRateTerms) can register each source in its producer's layer of the
// pass pool under TLI_POOL_SPEED=pool / oracle. The marks live in a WeakMap: no field is added to a source object (the sources are echoed
// in the planner result, which the fingerprint hashes), and nothing reads a mark in ledger mode.
//
// This module imports nothing (src/line-effects.js, src/planner.js, the ledger and src/speed-pool.js all import it).

/** The ledger's term layers, in the order the ledger registers them (src/speed-pool.js SPEED_SWITCHED_SITES lists each one's sub-site). */
export const CAST_SPEED_LAYERS = Object.freeze([
  "base", // the stripped Scorching Beam baseline's casts per second (every setup's factor is read against it)
  "line", // the build's own lines: the recipe delta Σ(recipe − text), the talent / slate / gear / pact key totals, the gear additional key, the recipe's additional lines
  "heldBuff", // the Agility Blessing's Cast Speed, Aim's average, Periodic Burst's time-averaged speed
  "resolver", // a conditional or per-stat line's body the line resolver made active
  "combatState", // a combat state's derived line (src/combat-states.js)
  "follower", // the follower's buff on you (src/follower-model.js)
  "heroModule", // a hero module's derived line
  "origin", // an Origin of Spirit Magus line (src/origin-of-spirit-magus.js)
  "auraBuff", // an active Aura's added Cast Speed (src/aura-gained-effects.js auraCastSpeedLines)
  "empowerBuff", // an Empower buff's Cast Speed (src/empower-buffs.js, the early resolution)
  "combatBuff", // a support buff's Cast Speed (src/support-buff-effects.js)
  "support", // the setup's own support speed clauses (Scorching Beam: every enabled support's; another setup: Quick Decision's)
  "model" // Selena's Loud Song (Ceaseless Tide's ×0.8)
]);
/** A source no push site marked (a new push site must mark its sources: the pool sites then count this layer, which no list names). */
export const CAST_SPEED_UNMARKED = "unmarked";

const PRODUCERS = new WeakMap();
/** Mark a Cast Speed source with its producer layer (one of CAST_SPEED_LAYERS); returns the source. */
export function markCastSpeedSource(item, layer) {
  if (item && typeof item === "object") PRODUCERS.set(item, layer);
  return item;
}
/** A source's producer layer, CAST_SPEED_UNMARKED when no push site marked it. */
export const castSpeedSourceLayer = (item) => (item && typeof item === "object" && PRODUCERS.get(item)) || CAST_SPEED_UNMARKED;

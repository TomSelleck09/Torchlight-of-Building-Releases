// The Effect (attr 3401) line readers, one per player-caster family (unification step 2, slices 2.16a on; the step 2 brief §3.15). A buff's
// GetEffectScale is the caster's attr 3401 queried with the buff record's tags (× the holder's 3410: SS14 client 0x141d22dd0), so each family's
// increased Effect is the "+X% <family> Effect" lines' sum. src/combat-states.js keeps the family patterns' one definition here and its
// reducers; the stat pool (src/stat-pool.js LINE_PRODUCERS) registers these readers, and a switched read site selects from its own list (the
// combat states' lines: no derived or resolved line, none the Sage module owns) at its own point. A leaf module: it imports nothing that
// reaches src/stat-pool.js.
//   - "effect:crowdControl": "+X% Crowd Control Effect(s)" (affixes 14388 / 3015637: attr 3401 mod 3 on tag 5100101);
//   - "effect:crowdControlBlur": Daze's "+X% Crowd Control Effects and +Y% additional Ailment Damage while Blur is active" (3155589, its Blur
//     share is the reducer's);
//   - "effect:paralysis": "+X% inflicted Paralysis Effect[ when holding a Two- / One-Handed Weapon]" (the hand is the entry's; the reducer
//     keeps the held hand);
//   - "effect:frostbite": "+X% Frostbite Effect";
//   - slice 2.16d: "effect:frail" ("+X% Frail Effect", record 540757504), "effect:fervor" ("±X% Fervor effect"), "effect:intimidating" ("+X%
//     Intimidating effect", 21655), "effect:numbed" ("±X% Numbed Effect").
export const EFFECT_PATTERNS = Object.freeze({
  // Negative values too (2026-10-17: the follower's Icy Blade "-5% Frostbite Effect … for each Sweep Slash").
  frostbiteEffect: /^([+-]\d+(?:\.\d+)?)% Frostbite Effect$/i,
  // "+X% Crowd Control Effect(s)" (game affixes 14388 / 3015637: attr 3401 mod 3 on tag 5100101, the crowd control buffs' Effect, on the holder;
  // Dual Kismet: Bounded Holy Maiden's -60%, config_modifier 100350819). Buff 230 (Paralysis) and 112 (Frostbite) carry tag 5100101 and
  // scale their damage taken by GetEffectScale (the caster's attr 3401 queried with the buff's tags, increased pool): so it sums with the
  // inflicted Paralysis Effect and the Frostbite Effect (2026-11-15). Weaken / Slow are dummy-side (no DPS); Taunt / Blind / Freeze have no
  // scaled value.
  crowdControlEffect: /^([+-]\d+(?:\.\d+)?)% Crowd Control Effects?$/i,
  // Daze (Warlock core; game affix 3155589): the same 3401 write (and +X% additional Ailment Damage, read by src/blur-effects.js) behind gate
  // node 10 on the Blur state 4000060, so it holds while Blur is held (its held share under Stab In The Back).
  crowdControlEffectBlur: /^([+-]\d+(?:\.\d+)?)% Crowd Control Effects? and \+\d+(?:\.\d+)?% additional Ailment Damage while Blur is active$/i,
  paralysisEffect: /^\+(\d+(?:\.\d+)?)% inflicted Paralysis Effect(?: when holding a (Two|One)-Handed Weapon)?$/i,
  frailEffect: /^\+(\d+(?:\.\d+)?)% Frail Effect$/i,
  fervorEffect: /^([+-]\d+(?:\.\d+)?)% Fervor effect$/i,
  intimidatingEffect: /^\+(\d+(?:\.\d+)?)% Intimidating effect$/i,
  // Signed: the revived Numbed family's T3 prints "-10% Numbed Effect" (revived affix census 2026-10-21).
  numbedEffect: /^([+-]\d+(?:\.\d+)?)% Numbed Effect$/i
});
const num = (text) => Number(String(text).replace("−", "-"));
// A family's reader on a combat-states line ({ clean, multiplier }): its value (the first number × the line's multiplier), null if not its line.
const valueReader = (pattern, extra = null) => (line) => {
  const match = String(line?.clean ?? "").match(pattern);
  return match ? { value: num(match[1]) * (line.multiplier ?? 1), ...(extra ? extra(match) : {}) } : null;
};
export const EFFECT_LINE_READERS = Object.freeze({
  "effect:crowdControl": valueReader(EFFECT_PATTERNS.crowdControlEffect),
  "effect:crowdControlBlur": valueReader(EFFECT_PATTERNS.crowdControlEffectBlur),
  "effect:paralysis": valueReader(EFFECT_PATTERNS.paralysisEffect, (match) => ({ hand: match[2] ?? null })),
  "effect:frostbite": valueReader(EFFECT_PATTERNS.frostbiteEffect),
  "effect:frail": valueReader(EFFECT_PATTERNS.frailEffect),
  "effect:fervor": valueReader(EFFECT_PATTERNS.fervorEffect),
  "effect:intimidating": valueReader(EFFECT_PATTERNS.intimidatingEffect),
  "effect:numbed": valueReader(EFFECT_PATTERNS.numbedEffect)
});
/** A family's selection of `list` read fresh (the oracle's comparison side): [{ line, entry }] in list order. */
export const effectLineReadings = (family, list = []) => list.map((line) => ({ line, entry: EFFECT_LINE_READERS[family](line) })).filter(({ entry }) => entry);

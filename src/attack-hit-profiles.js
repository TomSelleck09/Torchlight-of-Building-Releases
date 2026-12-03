import { buildSkillHitProfile } from "./skill-hit-profiles.js";
import { finisherAmplificationPercent, CONSUMED_COMBO_POINTS, COMBO_POINTS_PER_STARTER } from "./combo-points.js";
import { weaponRestriction } from "./weapon-damage-model.js";
import { skillProgressionSs13 } from "./data/skills/skill-progression-ss13.generated.js";
import { shotgunProfileNote } from "./shotgun-effect.js";
import { PLAYER_BASE_MOVE_METERS_PER_SECOND } from "./dummy-target.js";

// Attack batch, first slice (2026-10-11): the six "Weapon Attack Damage" skills deferred from batches 1 and 3 of
// research/skill-inventory-2026-10-11.md (plus the two Precise Focus variants), modeled through the skill-hit engine
// (src/skill-hit-model.js) with the weapon model (src/weapon-damage-model.js):
//   hit = weapon damage × (row % Weapon Attack Damage) + added flat to Attacks × the same %, then the shared layers.
// Per level the % is the +0x08 double of the skill's config_skill_damage rows (src/data/skills/skill-hit-damage-ss13.generated.js;
// equal to reference data's "Deals X% Weapon Attack Damage" at every level for the four channels). Timing: the Split files
// (src/data/skills/skill-timing-ss13.generated.js; 1 s, speed type 1 = attack speed). Each skill's "+100% additional
// Attack Speed for this skill" is its own reference data line. Cadences the text leaves open are "provisional" (planner warning).

const text = (note) => ({ basis: "text", note });
const provisional = (note) => ({ basis: "provisional", note });
const restriction = (text) => weaponRestriction(text);
const ownSpeed = { additionalPercent: 100, source: "Skill text: +100% additional Attack Speed for this skill" };
const DEMOLISHER = { everySeconds: 3, source: "Reference data: the skill gains Demolisher Charge once every 3 s" };
const SHOTGUN_NOTE = (count, factor, reach = "all") => shotgunProfileNote(count, factor, reach);
// Thunder Focus charges 5 Focus Pts per 2 m moved; standing still on the dummy it never triggers. The user's best-case policy
// (meters moved recently) moves at the player's movement speed (user decision 2026-11-10; src/dummy-target.js playerMoveSpeed): the
// profile holds the 6.5 m/s base, and src/skill-hit-model.js movementFocusProfile rescales its Focus Pts and uses to the build's speed
// (`focus.pointsPerMeter`). It replaces the unsourced 6 m/s placeholder of 2026-10-12.
export const THUNDER_FOCUS_POINTS_PER_METER = 5 / 2;
export const thunderFocusUseNote = (metersPerSecond, speedText) => `Reference data: 5 Focus Pts per 2 m moved, 100 Pts per Thunderstrike when a non-Mobility Attack Skill is used; moving at ${speedText} gives ${Math.round(metersPerSecond * THUNDER_FOCUS_POINTS_PER_METER / 100 * 10000) / 10000} Thunderstrikes/s; standing still it never triggers`;

const ASH_DEMOLISHER = { additionalPercent: 215, text: "+215% additional Hit Damage when the skill consumes Demolisher Charge (Hammer of Ash Lv16 run 2026-10-12: floating hit ~610 = 193.6 × 3.15)" };
// Steep Strike (Slash-Strike skills) and the Whirlwind Lv16 reference run (research/attack-weapon-tests-2026-10-12.md).
const STEEP_NOTE = "Reference data: \"This skill +20% Steep Strike chance\"; a Steep Strike replaces the Sweep Slash on 20% of attacks (observed: the Whirlwind Lv16 run 2026-10-12 sits between the no-Steep and replacing readings; the extra-hit reading overshoots by 22%). Since 2026-10-14 the share follows the summed chance: own + supports + build-wide lines (src/skill-hit-model.js steepStrikeState).";
const WHIRLWIND_RUN_NOTE = "Whirlwind Lv16 dummy run 2026-10-12 (Nameless Sword 130 Physical, 1.5 Attack Speed, +100% own: 3 attacks/s): recount 409 flat over 20 s, floating hit 116 = 130 × 179% × 0.5 Physical armour; the panel's Attack DPS 358 = 116.35 × 3 × 1.025 (no Steep Strikes, with crit). The model gives 428 (Steep Strike replacing 20% of sweeps).";
const BLAZING_PENETRATION = { source: "Blazing Bullet: Projectile Penetration", text: "+7% additional damage for every 1 Projectile Penetration this skill has × the skill's own +2 Penetration = +14% (build-wide Penetration lines are not read)", value: 14 };
const channelRelease = (note) => ({ kind: "channel-release", note });
const channel = (note = "channel: one use per attack interval (weapon attack speed scaled); the channel is held at its max stacks (own buffs pre-built)") => ({ kind: "channel", note });

// Ghost Blade cycle (provisional reading of the reference data text): each attack (blade + explosion) is followed by its guaranteed
// Multistrike repeat ("+100% Multistrike chance"; "Multistrikes deal 15% increasing damage for every 1 Sentry deployed" →
// the repeat at ×1.15 with one Sentry), after which the Sentry "can only attack again 1 s after launching a Multistrike"
// (the interval is Cast Frequency scaled). So per cycle: 1 + 1.15 = 2.15 hits of each component over 1 ÷ attacks per second + 1 s.
const GHOST_BLADE_HITS_PER_CYCLE = 1 + 1.15;
const GHOST_BLADE_CYCLE = ({ weaponAttacksPerSecond }) => weaponAttacksPerSecond > 0 ? 1 / weaponAttacksPerSecond + 1 : Infinity;
const GHOST_BLADE_NOTE = (part) => `Reference data: one ${part} hit per attack plus its guaranteed Multistrike repeat at +15% (one Sentry) = 2.15 hits per cycle; the cycle is one attack interval (1 ÷ weapon attacks per second) plus the 1 s Multistrike lock, both Cast Frequency scaled (provisional reading of the Multistrike text)`;
// Arrow Einherjar stacks: +8% additional per stack (multiplies), one stack per second up to 5, over an 8 s Sentry.
const ARROW_STACK_AVERAGE_PERCENT = ((1 + 1.08 + 1.08 ** 2 + 1.08 ** 3 + 1.08 ** 4 + 3 * 1.08 ** 5) / 8 - 1) * 100;

const DEFINITIONS = [
  { name: "Whirlwind", delivery: "attack-melee", useModel: channel(), attackSpeed: ownSpeed,
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, hammers, cudgels, and tin staffs") },
    components: slashStrike(51, 52, { sweepNote: "Reference data: continuously deals Weapon Attack Damage to enemies around the caster while channeling; one strike per attack interval, a Sweep Slash on the 80% that are not Steep Strikes" }),
    notes: ["Whirlwind: the game description (group 51) reads \"attack skill with extra attack speed, circular area radius 300\". The reference data's text adds a chance, equal to the Steep Strike chance, to deal damage in a large area at max channeled stacks; that area hit is not modeled. The -30% Movement Speed has no DPS effect.", WHIRLWIND_RUN_NOTE] },
  { name: "Charged Pummel", delivery: "attack-melee", useModel: channelRelease("channel to max stacks, then release: the Pummel hits when channeling ends, so one cycle = max stacks × attack interval"), attackSpeed: ownSpeed, demolisher: DEMOLISHER,
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to two-handed axes, two-handed hammers, cudgels, and tin staffs") },
    conversion: [{ from: "Physical", to: "Lightning", percent: 100, source: "Reference data: Converts 100% of the skill's Physical Damage to Lightning Damage" }],
    components: [
      { key: "pummel", label: "Pummel", groupId: 181, perUse: 1, demolisher: { perStackAdditionalPercent: 70, text: "+70% additional Hit Damage for the Pummel per channeled stack when consuming Demolisher Charge" }, ...text("one Pummel per release (reference data: the Pummel hits when channeling ends); its Demolisher bonus is 70% × channeled stacks on the cycles that consume a charge") },
      { key: "field", label: "Electric Field", groupId: 182, perUse: { perTick: 1, intervalSeconds: 0.3, attackSpeedScaled: false, durationAtStacks: (stacks) => 2 + 0.2 * stacks }, demolisher: { gated: true }, ...provisional("Reference data: the Electric Field appears when the Pummel consumes Demolisher Charge, lasts 2 s + 0.2 s per channeled stack and deals damage every 0.3 s (not read as attack-speed scaled); the dummy is assumed to stand in it for its whole duration") }
    ],
    notes: ["Charged Pummel: the Physical weapon damage is dealt as Lightning (both Physical and Lightning modifiers apply: provisional conversion rule). The game description (group 181) reads 50% Physical→Lightning and a 0.5 s field tick over 5 s; the reference data's 100% / 0.3 s / 2 s text is used."] },
  { name: "Savage Charge", delivery: "attack-melee", useModel: channelRelease("channel to max stacks while charging forward, then release: the Savage Strike launches when channeling stops at max stacks, so one cycle = max stacks × attack interval"), attackSpeed: ownSpeed, demolisher: DEMOLISHER,
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to two-handed axes, two-handed hammers, cudgels, and tin staffs") },
    components: [
      { key: "charge", label: "Charge", groupId: 301, perUse: { perStack: 1 }, ...provisional("Reference data: the Charge \"continuously\" damages enemies it passes through while channeling, with no published interval; read as one Charge hit per channel stack (attack interval) on the dummy") },
      { key: "strike", label: "Savage Strike", groupId: 302, perUse: 1, demolisher: { additionalPercent: 90, text: "+90% additional Hit Damage when consuming Demolisher Charge" }, ...text("one Savage Strike per release at max stacks") }
    ],
    notes: ["Savage Charge: the forced forward movement is assumed to keep the dummy in the Charge area (best case). The game description (group 301) reads Physical→Fire; the reference data lists no conversion and the rows are Physical, so no conversion is applied. +12% Skill Area per stack has no DPS effect on one dummy."] },
  { name: "Inexhaustible Barrage", delivery: "attack-ranged", useModel: channelRelease("channel to max stacks, then release: the barrage waves drop when channeling ends, so one cycle = max stacks × attack interval"), attackSpeed: ownSpeed,
    projectileSpeedShare: { percent: 25, capPercent: 200, text: "25% of bonuses to Projectile Speed for this skill (up to 200%) also apply to this skill's additional damage" },
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to guns and cannons") },
    components: [
      { key: "waves", label: "Barrage waves", groupId: 441, perUse: { perTick: 1, countAtStacks: (stacks) => 1 + stacks, falloff: { count: 6, factor: 0.3, reach: "all", projectile: true } }, ...provisional(`Reference data: 1 base wave + 1 per channeled stack at the end of channeling (6 at 5 stacks), each wave 1 Projectile + \"Projectile Quantity of this skill +5\" read as 6 projectiles per wave on the single target; ${SHOTGUN_NOTE(6, 0.3, "all")} (game data: the barrage is fallen projectiles that all aim at the enemy, aimEmemyPercent 100)`) }
    ],
    notes: ["Inexhaustible Barrage: \"25% of bonuses to Projectile Speed for this skill (up to 200%) also apply to this skill's additional damage\": read with the Projectile Speed pool (src/skill-hit-model.js projectileSpeedState), provisional, open question support-projectile-speed-share. The game description (group 441) is a dev note (\"fixed 3 waves for now\"); the reference data's 1 + stacks is used. Crossbows are neither guns nor cannons in the reference data's wording and are left out of the restriction."] },
  // Focus skills (role aura): the Focus buff itself (additional Physical / Lightning Damage, Trauma chance, Base Trauma) is read
  // build-wide from its game record (src/focus-buffs.js); only the triggered weapon hit is modeled here, as a trigger rate (the
  // Corrosion Focus shape).
  ...["Acuteness Focus", "Precise: Acuteness Focus"].map((name, index) => ({ name, delivery: "focus-strike",
    // Focus Pts economy (read by the Focus Pts supports, src/support-effects.js focusPtsConsumed / focusPtsGained; condition-unread batch 3).
    focus: { pointsPerSecond: 25 / 0.2, pointsPerUse: 100 },
    useModel: { kind: "rate", usesPerSecond: 25 / 0.2 / 100, firstUseSeconds: 100 / (25 / 0.2), readyWhenPrebuilt: true, note: "Reference data: 25 Focus Pts per Melee hit, interval 0.2 s (so at most 125 Pts/s), 100 Pts per Acute Strike: 1.25 Acute Strikes/s at best, assuming the build lands Melee hits at least every 0.2 s (best case; a slower Melee hit rate lowers it proportionally)" },
    weaponScaling: { baseTypes: ["Physical"], restriction: null },
    components: [{ key: "strike", label: "Acute Strike", groupId: 601 + index, perUse: 1, ...provisional("one Acute Strike on the dummy per trigger (reference data: on up to 4 enemies within 5 m of the target hit); the Spikes are read as this one hit") }],
    notes: [`${name}: the game row's +0x08 is 525% at Lv.20 (389% at Lv.1) and is used as the Weapon Attack Damage %; the reference data's damage line reads 479% (355%) while its \"effectiveness of added damage\" reads 525% — the 0.912 ratio is unexplained (open). Triggers need the build's Melee hits; standing still with a non-Melee main skill they never fire.`] })),
  ...["Thunder Focus", "Precise: Thunder Focus"].map((name, index) => ({ name, delivery: "focus-strike",
    focus: { pointsPerSecond: PLAYER_BASE_MOVE_METERS_PER_SECOND * THUNDER_FOCUS_POINTS_PER_METER, pointsPerUse: 100, pointsPerMeter: THUNDER_FOCUS_POINTS_PER_METER },
    useModel: { kind: "rate", usesPerSecond: PLAYER_BASE_MOVE_METERS_PER_SECOND * THUNDER_FOCUS_POINTS_PER_METER / 100, firstUseSeconds: 100 / (PLAYER_BASE_MOVE_METERS_PER_SECOND * THUNDER_FOCUS_POINTS_PER_METER), readyWhenPrebuilt: true, note: thunderFocusUseNote(PLAYER_BASE_MOVE_METERS_PER_SECOND, `the ${PLAYER_BASE_MOVE_METERS_PER_SECOND} m/s base speed`) },
    weaponScaling: { baseTypes: ["Physical"], restriction: null },
    conversion: [{ from: "Physical", to: "Lightning", percent: 100, source: "Reference data: Converts 100% of the skill's Physical Damage to Lightning Damage" }],
    components: [{ key: "thunderstrike", label: "Thunderstrike", groupId: 621 + index, perUse: 1, ...provisional("one Thunderstrike on the dummy per trigger (reference data: a fan-shaped area in front for Melee triggers, a square for Ranged)") }],
    notes: [`${name}: the trigger rate follows the player's movement speed (${PLAYER_BASE_MOVE_METERS_PER_SECOND} m/s base × the build's Movement Speed; the base is inferred, open question player-base-move-speed); the Physical weapon damage is dealt as Lightning (provisional conversion rule). The game description (group 621) is an older Shock-triggered design and is not used.`] })),

  // --- Attack batch, second slice (2026-10-12): the remaining Weapon Attack Damage skills (18 melee, 14 ranged) ---
  // Each is one use per attack interval (Split use time, attack-speed scaled; reference data's 1 s where no Split file is linked)
  // unless the text fixes a Combo cycle. Hits per use follow the skill text / game description on a single dummy; counts
  // the text leaves open (Steep Strike chance, Multistrike, Shotgun projectiles, Combo Points) are "provisional".
  // Melee
  { name: "Leap Attack", delivery: "attack-melee", timingFallback: ONE_SECOND("Leap Attack"), attackSpeed: { additionalPercent: -40, source: "Skill text: -40% additional Attack Speed for this skill" },
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to unarmed, swords, axes, hammers, cudgels, and tin staffs") },
    components: [{ key: "slam", label: "Leap Attack", groupId: 31, perUse: 1, extraIncreased: [{ source: "Leap Attack: Demolisher buff", text: "+20% damage to the skill per bonus gained (one enemy hit = 1 bonus), 2 s buff per 4 s Demolisher Charge: +20% × 0.5 uptime (expected-value reading, provisional)", value: 10 }], ...text("game description (group 31): a circular area hit on landing; one hit per leap") }],
    notes: ["Leap Attack: a Mobility attack with no cooldown decoded (no Split file; reference data 1 s cast), assumed usable back to back at its attack rate (best case). \"75% of Movement Speed bonuses also apply to the additional Attack Speed of the skill (up to +60%)\" is read in src/skill-hit-model.js (recipe 811059904). The buff's Skill Area has no DPS effect on one dummy."] },
  // Hammer of Ash Lv16 dummy run 2026-10-12 (research/attack-weapon-tests-2026-10-12.md; Nameless Sword 130 Physical, 1.5
  // Attack Speed): the panel's Main-Hand Attack Speed 1.50/s and Attack DPS 298 = 193.6 × 1.5 × 1.025 show one attack per
  // weapon interval, not the 0.2 s the Split file / reference data publish (which would be 7.5/s); the floating hit ~610 = 130 × 304% ×
  // 0.49 × 3.15 is the Demolisher Pummel; the 20 s recount 611 (run 2: 518 over 25 s with an idle last 5 s ≈ 647 over the 20 s
  // hit) needs about 2.2 hit-equivalents per attack with the Demolisher Pummel's 1.48. Pummel + one Explosion on the same enemy
  // (reference data: "the pummel and explosion can hit the same enemy; Shotgun falloff 70%"): by the client's repeat multiplier (user
  // decision 2026-11-05) the 70% is the share lost, so the Explosion keeps 30%: 529 (−13.4% against run 1's 611, −18.2% against
  // run 2's ≈647); the 2026-10-12 reading (Explosion keeps 70%) gave 648 (+6.1%, +0.1%), the Pummel alone 440. Kept, not the
  // client's structure (open question shotgun-brother-group-none, 2026-11-08): Split 758458 has no Explosion in a plain attack (the
  // Pummel, rule in brother group −1 with no table, 100%, and the Ember Projectiles, row 12, group 2 with bHitBrother 0: at most one
  // per target, 100%); the Explosions (row 11) come only from an attack that consumes a Demolisher Charge, where the Pummel and up to
  // 4 bullet-hit Explosions (1 + 3 repeats) all share brother group 1, table 30: the first 100%, each later one 30%.
  { name: "Hammer of Ash", delivery: "attack-melee", demolisher: DEMOLISHER, useRefdataTiming: true,
    timingFallback: { useTime: 1, speedType: "attack-speed", cooldown: 0, cdTimes: 0, source: "observed: one attack per weapon interval (Hammer of Ash Lv16 run 2026-10-12: panel 1.50/s, 298 DPS = 193.6 × 1.5 × 1.025); the Split 758458 / reference data 0.2 s is not the attack interval" },
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, hammers, cudgels, tin staffs, and unarmed") },
    conversion: convert("Fire"),
    components: [
      { key: "pummel", label: "Pummel", groupId: 11, perUse: 1, demolisher: ASH_DEMOLISHER, ...text("one Pummel per attack (game description: a circular area slam, radius 200); the Lv16 run's floating ~610 hit is the Demolisher Pummel (193.6 × 3.15)") },
      { key: "explosion", label: "Explosion", groupId: 12, perUse: 0.3, basis: "observed", note: "Reference data: the pummel and the explosion can hit the same enemy with a 70% Shotgun falloff, the share lost by the client's repeat multiplier (user decision 2026-11-05): one Explosion per attack at ×0.3 as the second hit on the dummy (group 12 is the projectile-hit row; the reference data's Explosion line has no further game group). The Lv16 run (611 / ≈647 over 20 s) reads Pummel + 0.3 Explosion = 529 (−13.4% / −18.2%; the 2026-10-12 ×0.7 gave 648, +6.1% / +0.1%) against the Pummel alone 440; whether Demolisher also boosts the Explosion is open. Open question shotgun-brother-group-none: by Split 758458 the Explosions (row 11) come only from an attack that consumes a Demolisher Charge, sharing brother group 1 (table 30) with its Pummel (690 with 4 landing and the +215%, 519 without), and a plain attack's Pummel rule is in group −1." }
    ],
    notes: [CONVERSION_NOTE("Hammer of Ash", "Fire"), "Hammer of Ash: the game description (group 11) reads 50% Physical→Fire; the reference data's 100% is used (the run's 194 per Pummel = 130 × 304% × 0.7 × 0.7 confirms Fire mitigation). The 3 Ember Projectiles fly outward from the slam and are not counted on a single dummy (observed)."] },
  { name: "Focused Slash", delivery: "attack-melee", fervorBonus: { every: 1, percent: 0.4 }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    components: slashStrike(61, 62),
    notes: ["Focused Slash: the game description's per-hit Attack Speed stacks (2–5% × 8 for 5 s) are not in the reference data's text and are not applied."] },
  { name: "Frost Impact", delivery: "attack-melee", demolisher: DEMOLISHER, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, hammers, cudgels, tin staffs, and unarmed") },
    conversion: convert("Cold"),
    components: [
      { key: "spikes", label: "Ice Spikes", groupId: 151, perUse: 1, ...text("Split 428171 reaction_normal: one wave of Ice Spikes per attack") },
      { key: "waves", label: "Ice Spikes (Demolisher waves)", groupId: 151, perUse: 3, demolisher: { gated: true }, extraAdditional: [{ source: "Frost Impact: wave bonus", text: "+30% additional Hit Damage (multiplies) for each wave of Ice Spikes: waves 1 to 3 at ×1.3, ×1.69 and ×2.197 average ×1.729 (provisional reading: the first wave carries no bonus)", value: (1.3 + 1.69 + 2.197) / 3 * 100 - 100 }], ...text("game text and Split 428171 reaction_enhance: an attack that consumes a Demolisher Charge generates 3 more waves (repeat 3, field 2600044)") }
    ],
    notes: [CONVERSION_NOTE("Frost Impact", "Cold"), "Frost Impact: the Freeze interplay (a Demolisher Charge on inflicting Freeze, Interval 3 s) needs a Freeze rate and is not modeled. The game description reads 50% Physical→Cold; the reference data's 100% is used."] },
  { name: "Berserking Blade", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and cudgels") },
    components: slashStrike(171, 172),
    notes: ["Berserking Blade: its buff stacks (on defeating an enemy or hitting an Elite; the dummy counts as an Elite) only raise Skill Area: no DPS effect on one dummy unless a Skill Area reader on the setup (Berserking Blade: Rampage, Ignition Point) reads them (src/support-conditional-batch4.js ownSkillAreaBuff)."] },
  { name: "Double Thrusts", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to duel wielding One-Handed Swords, Claws, and Daggers.") },
    components: [{ key: "thrusts", label: "Thrusts", groupId: 241, perUse: 2, ...text("game description (group 241): two successive hits per use") }],
    notes: ["Double Thrusts: a Shadow Strike skill — Shadow Quantity is 0 by default (game manual 1001010820); gear / support Shadow Quantity repeats both thrusts per Shadow (src/skill-hit-model.js shadowState). \"+30% additional Trauma Damage on the second thrust if the first inflicts Trauma\" is not applied; its +20% Trauma chance reaches the ailment model through the skill text."] },
  { name: "Flame Slash", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    conversion: convert("Fire"),
    components: slashStrike(421, 422, { perSteep: 2, steepNote: "Reference data: \"This skill +20% Steep Strike chance\"; read as a 20% chance per Sweep Slash of a Steep Strike. Game text (stone 1420): it generates 3 flames, and multiple flames can hit the same enemy; Split 492443's rule reads 50 (a 50% coefficient), so 1 + 0.5 × 2 = 2 hits per Steep Strike (+2 torrents per 115% Area bonus are not read). Build-wide Area lines are not read yet; Steep Strike chance is summed since 2026-10-14 (src/skill-hit-model.js steepStrikeState)." }),
    notes: [CONVERSION_NOTE("Flame Slash", "Fire")] },
  { name: "Icy Blade", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    conversion: convert("Cold"),
    components: [
      ...slashStrike(411, 412),
      { key: "explosion", label: "Explosion", groupId: 413, perUse: 0.2, steep: { role: "steep", perSteep: 1 }, ...provisional("Reference data: the Explosion is part of the Steep Strike and can hit the same enemy as it. Client (2026-11-08; SS14 0x1423e3d40, research/oq-shadows-seal-client-2026-11-05.md §1): the repeat multiplier counts only earlier hits of siblings in the Explosion's own brother group; the Steep Strike's rule (Split 177593) is in brother group −1 and is never counted, and the Explosion's rule (group 1, table 30) has no sibling with one Explosion per Steep Strike, so the Explosion deals 100% (0.2 per use; ×0.3 before, the text's 70% falloff read as the pair's)") }
    ],
    notes: [CONVERSION_NOTE("Icy Blade", "Cold"), "Icy Blade: the extra Steep Strike attempts on Frozen enemies / on inflicting Freeze need Freeze (100 or more Frostbite Rating), which the dummy does not carry here, so they are not applied."] },
  { name: "Frost Spike", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, Claws and Daggers.") },
    conversion: convert("Cold"),
    frostbiteRatingAdditional: { atLeast: 30, percent: 10, text: "+10% additional damage when this skill hits an enemy with at least 30 Frostbite Rating", source: "Frost Spike (game record 559611328: trigger 1000031 on this skill, attr 5719 mod 4 = p1 while the target's rating l0 >= p0, gate node 300)" },
    // "+8% additional Damage for every +1 Projectile Quantity of this skill" (record 300821: node 114 from field 20061082 into attr 57191 mod 4):
    // user decision 2026-11-23 (after a user-approved Google AI Mode answer; the record's source row for the +1 is missing): every added
    // Projectile Quantity that reaches the skill counts (supports, build-wide lines) and its own +1 at 60 Frostbite Rating on those hits, not the
    // 2 base projectiles; linear, one additional factor, negative Projectile Quantity reduces it. The projectiles fired stay 2 (skill text).
    additionalPerProjectileQuantityPercent: 8,
    projectileQuantityOnFrostbite: { atLeast: 60, value: 1, text: "+1 Projectile Quantity when this skill hits an enemy with at least 60 Frostbite Rating" },
    components: [{ key: "thrust", label: "Thrust", groupId: 401, perUse: 1, ...text("one Thrust per use; the Icy Blade projectiles (group 402) launch backwards from the hit enemy's position and cannot hit the same unit (game description), so they miss a single dummy") }],
    notes: [CONVERSION_NOTE("Frost Spike", "Cold"), "Frost Spike: a Shadow Strike skill — Shadow Quantity is 0 by default (game manual 1001010820); gear / support Shadow Quantity repeats the Thrust per Shadow (src/skill-hit-model.js shadowState). \"+10% additional damage when this skill hits an enemy with at least 30 Frostbite Rating\" is read against the dummy's Frostbite Rating (record 559611328); \"+8% additional Damage for every +1 Projectile Quantity of this skill\" counts every added Projectile Quantity that reaches the skill and its own +1 at 60 Frostbite Rating on those hits, not the 2 base projectiles (user decision 2026-11-23); the projectiles fired stay 2 (the skill's quantity ignores bonuses)."] },
  { name: "Wilt Spike", delivery: "attack-melee", ownShadowQuantity: { value: 1, text: "Shadow Quantity +1 when buff reaches max stacks; the 5 stacks are held (1 per hit, 4 s; own buffs pre-built)" }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, Claws and Daggers.") },
    conversion: convert("Erosion"),
    components: [{ key: "thrust", label: "Thrust", groupId: 391, perUse: 1, extraAdditional: [{ source: "Wilt Spike: buff stacks", text: "+3% additional Erosion Damage (multiplies) per buff stack, 5 stacks held (1 per hit, 4 s; own buffs pre-built): 1.03^5 = +15.93%", value: (Math.pow(1.03, 5) - 1) * 100 }], ...text("one Thrust per use") }],
    notes: [CONVERSION_NOTE("Wilt Spike", "Erosion"), "Wilt Spike: a Shadow Strike skill — \"Shadow Quantity +1 when buff reaches max stacks\" is held with the 5 stacks (own buffs pre-built), plus gear / support Shadow Quantity (src/skill-hit-model.js shadowState; provisional). \"+20% chance to Wilt\" and \"Adds 5 - 5 Base Wilt Damage to this skill\" reach the ailment model through the skill text (src/ailment-applications.js)."] },
  { name: "Groundshaker", delivery: "attack-melee", demolisher: DEMOLISHER,
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, hammers, cudgels, tin staffs, and unarmed") },
    components: [
      // `fissureTag`: the share of the component's hits that carry the fissure tag 6101354 (zhenhandadi_dilie), which Cripple's records
      // 119083224 / 252388064 read. SS14 Split 177867 (Wrathful Vault's 189074 alike): the fire event's "<if> skill energy rank compare"
      // group branches to reaction_enhance with a Demolisher Charge, else reaction_normal. reaction_normal's group tags are the skill's 8
      // (Hit, Attack, Melee, Area, Demolisher, Active, Physical, Strength), damage index 0 (row 501); reaction_enhance's group adds 6101354
      // and is the spreading fissure (shape-over-time component 445915, a spread time read from energy_rate, hit rule bHitOnce), damage
      // index 0 (row 501) too; its event group fires reaction_delay_attack, the row-502 explosion (damage index 1), whose group carries the
      // 8 tags only. So the Fission carries the tag on the uses that consume a charge, the explosion never (2026-11-14).
      { key: "fission", label: "Fission", groupId: 501, perUse: 1, fissureTag: "demolisher", ...text("one Fission area hit per use (game description: a circular area of radius 230 in front)") },
      { key: "fissure", label: "Fissure Secondary Damage", groupId: 502, perUse: 1, demolisher: { gated: true }, ...provisional("the Fissure (game description: \"Steep Strike area damage\") is read as the Demolisher Charge consumption effect — its spread follows Demolisher Charge Restoration Speed — so it lands once per use that consumes a charge (one charge every 3 s at best)") }
    ],
    notes: ["Groundshaker: the +10% additional Skill Area on consuming Demolisher Charge has no DPS effect on one dummy."] },
  { name: "Moon Strike", delivery: "attack-melee", lineScopeTags: ["Spell"],
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to dual-wielding one-handed swords, one-handed axes, daggers, canes, wands, rods, and scepters") },
    components: slashStrike(760, 761),
    notes: ["Moon Strike: \"Spell Damage bonus and additional bonus also apply to the skill's Attack Damage\" — Spell-scoped lines reach its hits. \"+1% additional damage for every 100 Max Mana, up to +70%\" is not applied (Max Mana is not read here)."] },
  // Steep Strike chance (2026-10-14; reference data skill text): "This skill cannot obtain Steep Strike attempts with Steep Strike Chance";
  // "The skill's Multistrikes gain 2% additional damage increment for every +1% Steep Strike chance". So the chance never adds
  // Steep Strikes here (its Steep Strikes come only from "a Steep Strike for every 2 Multistrikes during Sweep Slash", the
  // steep component below); it raises the Multistrike damage increment instead (src/skill-hit-model.js steepStrikeState).
  // Steep Strike attempts (2026-10-14; user-supplied mechanism, provisional): one stored attempt per 2 Multistrikes (repeat
  // attacks); a use with a stored attempt spends it and is a Steep Strike, replacing its Sweep Slash (reference data "When having Steep
  // Strike attempts, launches a Steep Strike"). Steep Strikes per use = min(1, repeat attacks per use ÷ 2) from the planner's
  // Multistrike sequence, or 1 inside Big Stride's window (src/skill-hit-model.js steepAttemptShare; per-attack check and the held
// window confirmed by a user-supplied answer 2026-10-15). Blade Cluster: × (1 + 2) Steep Strike hits per launched Steep Strike only
// with Shotgun Effect, else one (SS14 client 2026-11-04; steepStrikeState clusterHits). The perUse values below
  // are the defaults the model replaces (the steep markers): before 2026-10-14 the Steep Strike was a flat 0.1 extra hit per use.
  { name: "Thunder Slash", delivery: "attack-melee", ownMultistrikeChancePercent: 20, multistrikeSpeedPerCount: { percent: 6, record: 979949, text: "+6% Attack Speed for this skill for every attack made during Multistrike" }, steepStrike: { ownChancePercent: 0, fromChance: false, multistrikeIncrementPerChancePercent: 2, multistrikeAttempts: { perRepeats: 2, source: "user-supplied mechanism (2026-10-14): 1 Steep Strike attempt per 2 Multistrikes; reference data: \"gains one Steep Strike attempt for every two Sweep Slashes\" during Multistrike" }, source: "Thunder Slash: \"This skill cannot obtain Steep Strike attempts with Steep Strike Chance\"; \"The skill's Multistrikes gain 2% additional damage increment for every +1% Steep Strike chance\"" }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    conversion: convert("Lightning"),
    components: [
      { key: "sweep", label: "Sweep Slash", groupId: 820, perUse: 1, steep: { role: "sweep" }, ...provisional("one Sweep Slash per use; the skill's own +20% Multistrike Chance (the same write as Corrosive Throw's, field 2006240 on this skill) joins the Multistrike sequence's chance (audit G4 of the 6 T Corrosive Throw build, 2026-11-20); a Steep Strike replaces a use's Sweep Slash, so the count is 1 − Steep Strikes per use") },
      { key: "steep", label: "Steep Strike", groupId: 821, perUse: 0.1, steep: { role: "steep", perSteep: 1 }, ...provisional("Steep Strikes per use = min(1, repeat attacks per use ÷ 2) from stored attempts (user-supplied mechanism 2026-10-14), 1 inside Big Stride's window while Moved recently holds; Steep Strike chance cannot grant it. Before 2026-10-14: a flat 0.1 per use") }
    ],
    notes: [CONVERSION_NOTE("Thunder Slash", "Lightning"), "Thunder Slash: \"+6% Attack Speed for this skill for every attack made during Multistrike\" (record 979949, attr 6351): each strike + 6 × (its count − 1) increased Attack Speed (user decision 2026-12-02; src/skill-hit-model.js multistrikeSequence). Steep Strike chance never grants it Steep Strikes; it raises the Multistrike damage increment instead (2% per +1%; src/skill-hit-model.js steepStrikeState)."] },
  { name: "Thunder Spike", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, Claws and Daggers.") },
    conversion: convert("Lightning"),
    components: [{ key: "spike", label: "Thunder Spike", groupId: 730, perUse: 1, ...text("one Thunder Spike per use") }],
    notes: [CONVERSION_NOTE("Thunder Spike", "Lightning"), "Thunder Spike: a Shadow Strike skill — Shadow Quantity is 0 by default (game manual 1001010820); gear / support Shadow Quantity repeats the spike per Shadow (src/skill-hit-model.js shadowState). The Numbed stack its True Body applies every 1 s is in the skill text, which the enemy-ailment model does not read (it reads supports), so Numbed is not counted from it."] },
  { name: "Crescent Slash", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    cycle: { useTimeSeconds: 1 + 1 / 0.6 + 1 / 0.6, steps: [{ seconds: 1, keys: ["starter1"] }, { seconds: 1 / 0.6, keys: ["starter2"] }, { seconds: 1 / 0.6, keys: ["finisher"] }], note: "Combo cycle (observed 2026-10-12: 3 attacks, the 3rd is the Finisher): Starter 1 (1 s) + Starter 2 at -40% additional Attack Speed (1 / 0.6 = 1.667 s) + Finisher at -40% (1.667 s) = 4.333 s base, scaled by attack speed" },
    components: [
      { key: "starter1", label: "Combo Starter 1", groupId: 950, perUse: 1, ...text("one Starter 1 hit per cycle") },
      { key: "starter2", label: "Combo Starter 2", groupId: 951, perUse: 6, ...text("Reference data: Starter 2 deals 6 hits of damage in total") },
      { key: "finisher", label: "Combo Finisher", groupId: 952, perUse: 1 + CONSUMED_COMBO_POINTS, comboPerPoint: "hits", extraAdditional: [FINISHER_AMPLIFICATION("Crescent Slash", { observed: true })], basis: "observed", note: `Reference data: the Finisher deals 1 hit + 1 additional hit per Combo Point consumed (up to 4). Observed 2026-10-12 (user): 1 Combo Point per attack, a 3-attack cycle whose 3rd attack is the Finisher, so it consumes the ${CONSUMED_COMBO_POINTS} points of the two Starters: ${1 + CONSUMED_COMBO_POINTS} Finisher hits (20 s dummy run avg 316 vs 306 modeled; tests/crescent-slash-dummy-reference.test.js)` }
    ],
    notes: ["Crescent Slash: \"-25% additional damage when this skill is triggered\" does not apply to a self-cast skill; Moon Halo stacks and the Skill Area lines have no DPS effect on one dummy."] },
  { name: "Gale Slash", delivery: "attack-melee", additionalPerAttackSpeedPercent: 0.2,
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, One-Handed Axes, and One-Handed Hammers") },
    cycle: { useTimeSeconds: 1 / 1.2 + 1 + 1 / 0.5, steps: [{ seconds: 1 / 1.2, keys: ["starter1"] }, { seconds: 1, keys: ["starter2"] }, { seconds: 1 / 0.5, keys: ["finisher"] }], note: "Combo cycle: Starter 1 at +20% additional Attack Speed (1 / 1.2 = 0.833 s) + Starter 2 (1 s) + Finisher at -50% (2 s) = 3.833 s base, scaled by attack speed" },
    components: [
      { key: "starter1", label: "Combo Starter 1", groupId: 970, perUse: 1, ...text("one Starter 1 hit per cycle (the charge forward is assumed to reach the dummy)") },
      { key: "starter2", label: "Combo Starter 2", groupId: 971, perUse: 1, ...text("one Starter 2 hit per cycle") },
      { key: "finisher", label: "Combo Finisher", groupId: 972, perUse: 1, extraAdditional: [FINISHER_AMPLIFICATION("Gale Slash")], ...text("one Finisher hit per cycle") }
    ],
    notes: ["Gale Slash: the three groups (970–972) carry the same values, so the Starter / Finisher mapping does not change the figure. \"1.5% additional Critical Strike Rating for this skill per buff stack\" (Wind Wake) is not applied; the skill cannot be triggered or supported by Activation Mediums."] },
  { name: "Spectral Slash", delivery: "attack-melee", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to swords, axes, and hammers") },
    cycle: { useTimeSeconds: 1 + 1 + 1 / 0.6, steps: [{ seconds: 1, keys: ["starter1"] }, { seconds: 1, keys: ["starter2"] }, { seconds: 1 / 0.6, keys: ["finisher"] }], note: "Combo cycle: Starter 1 (1 s) + Starter 2 (1 s) + Finisher at -40% additional Attack Speed (1 / 0.6 = 1.667 s) = 3.667 s base, scaled by attack speed" },
    components: [
      { key: "starter1", label: "Combo Starter 1", groupId: 980, perUse: 1, ...text("one Starter 1 hit per cycle (reference data: it can only hit 1 enemy)") },
      { key: "starter2", label: "Combo Starter 2", groupId: 981, perUse: 1, ...text("one Starter 2 hit per cycle") },
      { key: "finisher", label: "Combo Finisher (Clones)", groupId: 982, perUse: { perTick: 1, falloff: { count: 3, factor: 0.3, reach: "all", lead: 1 } }, comboPerPoint: "clones", extraAdditional: [FINISHER_AMPLIFICATION("Spectral Slash")], ...provisional(`Reference data: the Finisher generates 1 additional Clone per Combo Point consumed (up to 4) with "The falloff coefficient of the Clones' Shotgun Effect is 70%" (the share lost: the Clone hit rule's table 30, Split 626480, is the share kept); 1 base Clone + 2 Combo Points from the two Starters = 3 Clones (the base Clone count is read, not published; 1 Combo Point per Starter is observed on Crescent Slash 2026-10-12 and reused here, provisional); ${SHOTGUN_NOTE(3, 0.3, "all")} (Clones, not a projectile fan). The Finisher is the caster's slash plus its Clones (Split 626480, research/spectral-slash-clones-2026-11-09.md): the slash (first hit rule: brother group −1, no table, damage 982, before the Clone entity) hits once at 100% outside the Clones' group, then 1 + min(points, 4) + min(Legion, 5) Clones in group 1 (table 30); the base Clone is the skill variable's base value (one link inferred, backed by the Crescent Slash run)`) }
    ],
    // Spectral Slash: Mark (config_char_buff 11340, "Mark: Additionally increases the damage taken from this skill"; 2026-11-09): Starter 1's
    // Split 482940 adds it on hit (5 s, one stack; its second add is the on-defeat spread), Starter 2's Split 567510 spreads it to other
    // enemies, and each Finisher (Split 626480) adds the counter buff 11341 to the Marked victims after its last Clone, whose affix 4150517
    // removes the Mark once the counter reaches field 2012108 (Combo Finisher charges): "Removes Mark from enemies after this skill ends".
    // Its affix 817163584 is attribute 5720 mod 4 (additional damage taken, its own factor) = 30 × GetEffectScale on the attacker tag
    // 5000002 (this skill: the skill that applied it). The record carries tag 5100310 only (no Mark tag 5100207, no Marked state
    // 4010010), and no writer of Effect (attr 3401) on 5100310 exists, so it is +30% flat, Mark Effect does not scale it, and the
    // generic Mark's readers never see it. On one dummy: Starter 1's own hit lands before its Mark, Starter 2 and every Finisher's slash
    // and Clones take it (src/skill-hit-model.js ownMark), and the skill's own ailments take it while the Mark is on the dummy.
    ownMark: { buff: 11340, name: "Spectral Slash: Mark", percent: 30, appliedBy: "starter1", markedKeys: ["starter2", "finisher"], record: 817163584 },
    notes: ["Spectral Slash: group 983 is Spectral Slash: Detonation's Explosion when a Clone defeats an enemy (field 2600591 chance; research/spectral-slash-clones-2026-11-09.md): not on the dummy; Mark spreading needs other enemies; \"-12% additional damage when this skill is triggered\" does not apply to a self-cast skill."] },
  // Ranged
  { name: "Ice Shot", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Bows, Crossbows, Firearms and Cannons") },
    conversion: convert("Cold"),
    components: [{ key: "lance", label: "Icy Lances", groupId: 21, perUse: 1, ...text("one projectile per shot; the Explosion (group 22) does not hit the unit the projectile hit (game description), so it misses a single dummy") }],
    notes: [CONVERSION_NOTE("Ice Shot", "Cold"), "Ice Shot: \"Inflicts Frostbite when this skill deals Hit Cold Damage\" is skill text the enemy-ailment model does not read (it reads supports); Frostbite only slows. The game description reads 50% Physical→Cold; the reference data's 100% is used."] },
  { name: "Bombard", delivery: "attack-ranged", parabolicSplit: { components: ["explosions"], additionalPercent: -50, text: "The skill's Projectiles' effect after splitting -50% additional damage (skill text)" }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to cannons") },
    conversion: convert("Fire"),
    components: [
      { key: "explosions", label: "Explosions", groupId: 82, perUse: 4, ...provisional("one explosion per shell (game description: each shell explodes on landing, radius 300); 4 per use on the dummy (reference data: fires 4 projectiles in a row; game description: they repeat on the same target when there are not enough). Split 795922's shell has hitCountLimit 0, the storm-carrier value that hits nothing, and the stone text gives one damage per shell, so the shell's row 81 is not a second hit (inferred, §6 test 104)") }
    ],
    notes: [CONVERSION_NOTE("Bombard", "Fire"), "Bombard: \"the Projectiles' effect after splitting -50% additional damage\" applies to the split explosions (Parabolic Projectile Splits; user-supplied 2026-10-19, provisional)."] },
  { name: "Marked Rain of Arrows", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Ranged weapons") },
    conversion: convert("Fire"),
    components: [
      { key: "marked", label: "Marked Arrow", groupId: 111, perUse: 1, ...text("Reference data: 1 Marked Arrow (not affected by Projectile Quantity); game group 111 is flat 35% at every level (value link flagged low)") },
      { key: "explosive", label: "Explosive Arrows", groupId: 112, perUse: { perTick: 1, falloff: { count: 5, factor: 0.3, reach: "all", projectile: true } }, ...provisional(`Reference data: 1 + 4 Explosive Arrows that can hit the same enemy; ${SHOTGUN_NOTE(5, 0.3, "all")} (game data: the arrows fall on an area and all aim at the enemy, aimEmemyPercent 100)`) }
    ],
    notes: [CONVERSION_NOTE("Marked Rain of Arrows", "Fire"), "Marked Rain of Arrows: the Mark's bonus (game description: +60% damage against Marked enemies) is not in the reference data's text and is not applied."] },
  { name: "Rocket Jump", delivery: "attack-ranged", timingFallback: ONE_SECOND("Rocket Jump"), weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to cannons") },
    conversion: convert("Fire"),
    components: [{ key: "blast", label: "Rocket Jump", groupId: 121, perUse: 1, ...text("game description (group 121): a circular area hit at the cannon's blast, radius 200; one per use") }],
    notes: [CONVERSION_NOTE("Rocket Jump", "Fire"), "Rocket Jump: a Mobility attack with no cooldown decoded (no Split file; reference data 1 s cast), assumed usable back to back at its attack rate (best case); the Movement Speed → Attack Speed line is not read. Its +20% Ignite chance reaches the ailment model through the skill text. The game description reads 50% Physical→Fire; the reference data's 100% is used."] },
  { name: "Split Shot", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Bows, Crossbows, Firearms and Cannons") },
    components: [{ key: "hit", label: "Split Shot", groupId: 221, perUse: 1, ...text("Reference data: 1 + 2 projectiles that cannot hit the same enemy, so one hits the dummy (the 77% Shotgun falloff never applies to it)") }],
    notes: ["Split Shot: group 222 (the same values, undescribed) is read as the after-defeat projectiles and is not modeled on the dummy."] },
  { name: "Lightning Shot", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Bows, Crossbows, Firearms and Cannons") },
    conversion: convert("Lightning"),
    components: [
      { key: "arrow", label: "Lightning Arrow", groupId: 381, perUse: 1, ...text("one projectile per shot") },
      { key: "lightning", label: "Lightning", groupId: 382, perUse: 3, ...provisional("game description (group 381): on hit, 3 lightning bolts strike enemies within 500 of the hit unit, and the developer note says the chain cannot exclude the hit unit — all 3 are taken to hit the dummy (best case)") }
    ],
    notes: [CONVERSION_NOTE("Lightning Shot", "Lightning")] },
  { name: "Corrosive Shot", delivery: "attack-ranged", parabolicSplit: { components: ["explosion"], additionalPercent: -50, text: "The skill's Projectiles' effect after splitting -50% additional damage (skill text)" }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to guns and cannons") },
    conversion: convert("Erosion"),
    terraCharge: { value: 26, dotOnly: true, text: "+26% additional damage dealt to enemies on the Terra for every Terra Charge consumed (max 1 stack, 1 per 0.5 s: observed on the in-game Frost Terra Lv16 tooltip 2026-10-12, so every shot at up to 2 shots/s consumes one); applied to the Corrosion Terra's DoT only" },
    components: [
      { key: "explosion", label: "Explosion", groupId: 371, perUse: 1, ...text("one explosion per shot (the parabolic projectile lands on the dummy)") },
      { key: "terra-dot", label: "Corrosion Terra", groupId: 372, kind: "dot", durationSeconds: 2, appliedPerUse: true, ...text("Reference data: the Corrosion Terra lasts 3 s and deals 57 Persistent Erosion Damage every second for 2 s; applied once per shot (the Flame Jet reading of this wording), so the status is refreshed at the attack rate") }
    ],
    notes: [CONVERSION_NOTE("Corrosive Shot", "Erosion"), "Corrosive Shot: \"+30% chance to Wilt\" reaches the ailment model through the skill text; \"+30% additional Wilt Damage for this skill\" is not applied to a non-main skill's Wilt yet. The game description reads a 5 s Terra; the reference data's 3 s / 2 s is used."] },
  { name: "Burning Shot", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Ranged weapons") },
    conversion: convert("Fire"),
    components: [{ key: "shot", label: "Burning Shot", groupId: 361, perUse: 1, ...text("one projectile per shot") }],
    notes: [CONVERSION_NOTE("Burning Shot", "Fire"), "Burning Shot: \"+25% Ignite chance\" reaches the ailment model through the skill text; \"+30% additional Ignite Damage for this skill\" is not applied to a non-main skill's Ignite yet. The True Damage explosion on hitting an Ignited enemy (100% of its Ignite DPS, 5 s cooldown per enemy) is not modeled."] },
  { name: "Electrifying Shot", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to guns and cannons") },
    conversion: convert("Lightning"),
    components: [{ key: "shot", label: "Electrifying Shot", groupId: 351, perUse: 1, ...text("one projectile per shot (it always penetrates; one dummy)") }],
    notes: [CONVERSION_NOTE("Electrifying Shot", "Lightning")] },
  // Its stone's record 103010108 (params [1, 3]): a Multistrike buff, count − 1 stacks per strike, up to 3 + field 2600251 (6 T Corrosive Throw G3,
  // 2026-11-20; src/skill-hit-model.js multistrikeSequence castBuff). Its Projectile Quantity per stack adds no hit on one dummy (no Shotgun Effect).
  { name: "Corrosive Throw", delivery: "attack-ranged", ownMultistrikeChancePercent: 20, multistrikeBuff: { record: 103010108, buff: 10690, cap: 3 }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, Claws, Daggers and Unarmed.") },
    conversion: convert("Erosion"),
    components: [{ key: "throw", label: "Corrosive Throw", groupId: 341, perUse: 1, ...provisional("Reference data: 1 + 2 projectiles that cannot hit the same enemy, so one hits the dummy; the skill's own +20% Multistrike Chance (record 668630: field 2006240 on this skill) joins the Multistrike sequence's chance (the 6 T panel's Multistrike Chance row counts it; audit G4, 2026-11-20); the Multistrike projectile stacks only add projectiles, which cannot hit the same enemy") }],
    notes: [CONVERSION_NOTE("Corrosive Throw", "Erosion")] },
  { name: "Rain of Arrows", delivery: "attack-ranged", timingFallback: ONE_SECOND("Rain of Arrows"), projectileSpeedShare: { percent: 25, capPercent: 200, text: "25% of bonuses to Projectile Speed for this skill (up to 200%) also apply to this skill's additional damage" }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to bows and crossbows") },
    components: [{ key: "arrows", label: "Arrows", groupId: 311, perUse: { perTick: 1, falloff: { count: 15, factor: 0.3, reach: "half", projectile: true } }, ...provisional(`Reference data: 1 + 14 projectiles that can hit the same enemy; ${SHOTGUN_NOTE(15, 0.3, "half")} (the Rain of Arrows: Tracking support makes the arrows "guaranteed to aim at enemies", so without it only part of them do; the fallen-projectile default aim share is 50%; the skill's own Split is not decoded)`) }],
    notes: ["Rain of Arrows: \"25% of bonuses to Projectile Speed for this skill (up to 200%) also apply to this skill's additional damage\": read with the Gale conversions' Projectile Speed pool (src/skill-hit-model.js projectileSpeedState), the bonus counted up to 200%; provisional, open question support-projectile-speed-share."] },
  { name: "Focused Shot", delivery: "attack-ranged", fervorBonus: { every: 10, percent: 4, distant: true }, weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Ranged weapons") },
    components: [{ key: "shot", label: "Focused Shot", groupId: 511, perUse: 1, ...text("one projectile per shot") }],
    notes: ["Focused Shot: the game description's Focus stacks (+5% Critical Strike Damage × 8) are not in the reference data's text and are not applied."] },
  { name: "Blink Arrow", delivery: "attack-ranged", timingFallback: ONE_SECOND("Blink Arrow"), weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to bows and crossbows") },
    components: [{ key: "arrow", label: "Blink Arrow", groupId: 710, perUse: 1, ...text("one projectile per use (it always penetrates; the game description's 2 bounces need other enemies)") }],
    notes: ["Blink Arrow: Split 524662, 1 s attack-speed use with a 1 s cooldown; the Movement Speed → Attack Speed line is read in src/skill-hit-model.js (recipe 811059904); its buff is Movement Speed only."] },
  { name: "Blazing Bullet", delivery: "attack-ranged", weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Bows, Crossbows, Firearms and Cannons") },
    conversion: convert("Fire"),
    components: [
      { key: "bomb", label: "Blazing Bomb", groupId: 810, perUse: 1, extraAdditional: [BLAZING_PENETRATION], ...text("one projectile per shot") },
      { key: "explosion", label: "Blazing Explosion", groupId: 811, perUse: 1, extraAdditional: [BLAZING_PENETRATION], ...text("Reference data: projectiles and their explosion can hit the same enemy; one explosion per shot") }
    ],
    notes: [CONVERSION_NOTE("Blazing Bullet", "Fire")] },

  // --- Last unmodeled skills (2026-10-12): the two dash attacks ---
  // Spiral Strike (Split 456215, one of the 11 files whose header the decoder rejects; read by hand: doSpeed 1 s, extraSpeed
  // 0.25 s, onceFixedTime 0.667 s, the usually-1.0 double 0.8; component strings "fire_bumpattack_damage", "AttackSpeed",
  // "scaleTime"). reference data / skill_des: "Deals 87% Weapon Attack Damage multiple times. The caster's Attack Speed makes the skill
  // deal damage more times." Count (2026-11-05, read from the Split's own data; replaces the reading "a 0.667 s dash hitting every
  // 0.25 ÷ attack-speed factor s", 2.67 × factor hits per use, which counted Attack Speed twice beside the attack-speed-scaled use
  // time): the bump attack's damage-timing component (struct 254911) sets damageCntOnHit by a blueprint expression (calculator
  // 395925) and damageInterval 0.05 s. Decoded: AttackSpeed = <the skill's attack speed, operand option 1> + 2; First = 12 ÷
  // AttackSpeed; Result = 6 − First. Opcodes from the 384 expressions of the SS14 Splits: 0 +, 1 −, 2 ×, 3 ÷, 4 min (Homing Frost
  // Bolt 505568: speed_multi = casts per second ÷ 1.53 = 1 ÷ its 0.65 s, speed_inc = multi − 1; skill-area radius √((area + 100) ×
  // 100) − 100). The hit rule (104998: hitTimeLimit 1 s) lets the dash bump the dummy once per use, so one use deals
  // floor(6 − 12 ÷ (factor + 2)) hits: 2 at 1 attack/s, 3 at 2, 5 at 10, never 6. With the 1 s base use time the operand is the
  // speed factor (an attack-speed measure in either reading of option 1: anime scale or attacks per second). The whole-number
  // cast of the result and the source of option 1 are inferred (open question spiral-strike-damage-count).
  { name: "Spiral Strike", delivery: "attack-melee", timingFallback: { useTime: 1, speedType: "attack-speed", cooldown: 0, cdTimes: 0, source: "Split 456215 doSpeed 1 s, attack-speed scaled (header read by hand; the decoder rejects this file's header)" },
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to One-Handed Swords, Claws and Daggers.") },
    conversion: convert("Erosion"),
    components: [{ key: "dash", label: "Spiral Strike hits", groupId: 740, perUse: { speedCount: { offset: 2, numerator: 12, max: 6, source: "Split 456215 damageCntOnHit expression: 6 − 12 ÷ (Attack Speed + 2), whole hits, 0.05 s apart" } }, ...provisional("Split 456215: one bump per use (hit rule 104998, hitTimeLimit 1 s) dealing floor(6 − 12 ÷ (attack-speed factor + 2)) hits 0.05 s apart (the damage-timing expression; the whole-number cast inferred)") }],
    notes: [CONVERSION_NOTE("Spiral Strike", "Erosion"), "Spiral Strike: a Mobility attack with no cooldown (Split 456215 cd 0), assumed usable back to back at its attack rate with the dummy on the dash path (best case). \"+20% chance to Wilt\" reaches the ailment model through the skill text; the Movement Speed → Attack Speed line is not read (no Movement Speed total)."] },
  // Swift Shadow Raid: game row 720 (154% → 271%, a 20-level value match; the row's description is a stale bouncing-projectile
  // note) and no skill stone / Split file. reference data publishes a 0.25 s cast; the Hammer of Ash Lv16 run 2026-10-12 showed a
  // published 0.2 s attack cast running at one attack per weapon interval, so the same observed rule is used here (provisional).
  { name: "Swift Shadow Raid", delivery: "attack-ranged", useRefdataTiming: true, timingFallback: { useTime: 1, speedType: "attack-speed", cooldown: 0, cdTimes: 0, source: "one attack per weapon interval (the Hammer of Ash Lv16 run 2026-10-12 rule for a sub-second published attack cast; the reference data publishes 0.25 s and no Split file is linked)" },
    weaponScaling: { baseTypes: ["Physical"], restriction: restriction("Limited to Bows, Crossbows, Guns and Canes") },
    components: [{ key: "dash", label: "Swift Shadow Raid", groupId: 720, perUse: 1, ...text("Reference data: dashes forward dealing 271% Weapon Attack Damage to enemies on the path; one hit per dash on the dummy") }],
    notes: ["Swift Shadow Raid: a Mobility attack with no cooldown published, assumed usable back to back at its attack rate with the dummy on the dash path (best case); the reference data's 0.25 s cast is not used as the attack interval (Hammer of Ash reading; an in-game dash count would settle it). The Movement Speed → Attack Speed line is not read. Its hits are Physical (no conversion in the reference data); it is not Melee-tagged, so Melee lines do not reach it."] },

  // --- Sentry batch (2026-10-12): the two Attack Sentries (Einherjar) ---
  // Manual rule 1001011723: Sentries inherit the player's stats, so the weapon model and the player's layers apply; rule
  // 1001011724: their cadence is Cast Frequency. reference data: "Base Sentry Cast Frequency is 100% of average Weapon Attack
  // Speed", read as one attack per 1 ÷ weapon attacks per second (the build's Attack Speed bonuses do not scale it; Cast
  // Frequency lines do). One Sentry at a time (max base Sentry quantity 1) lasting 8 s, recast on expiry (best case).
  { name: "Ghost Blade Einherjar", delivery: "attack-sentry", useModel: SENTRY(), sentry: { weaponAttackSpeed: true, note: "Attack Sentry: base Cast Frequency = 100% of the weapon's average Attack Speed, scaled by Cast Frequency lines (manual rule 1001011724), not by the build's Attack Speed" },
    weaponScaling: { baseTypes: ["Physical"], restriction: null },
    conversion: [{ from: "Physical", to: "Erosion", percent: 100, source: "Reference data: Converts 100% of the Physical Damage dealt by the Sentries placed by this skill to Erosion Damage" }],
    components: [
      // Since the 2026-10-14 game patch reference data lists the blade at 93% (its level line 12: 69% → 93%, the game's row 860) and the
      // Explosion at 185% (line 15: 137% → 185%; was the blade's 107% → 144%).
      { key: "blade", label: "Ghost Blade", groupId: 860, perUse: { perTick: GHOST_BLADE_HITS_PER_CYCLE, intervalSeconds: GHOST_BLADE_CYCLE, castFrequencyScaled: true }, ...provisional(GHOST_BLADE_NOTE("blade")) },
      { key: "explosion", label: "Explosion", groupId: 861, perUse: { perTick: GHOST_BLADE_HITS_PER_CYCLE, intervalSeconds: GHOST_BLADE_CYCLE, castFrequencyScaled: true }, ...provisional(GHOST_BLADE_NOTE("explosion")) }
    ],
    notes: ["Ghost Blade Einherjar: Split 623651 fires row 860 (the blade, 69% → 93%) and row 861 (the Explosion, 137% → 185%). The Physical weapon damage is dealt as Erosion (provisional conversion rule). Build-wide Multistrike lines are not read; the skill's own +100% Multistrike chance is taken as one repeat per attack."] },
  { name: "Arrow Einherjar", delivery: "attack-sentry", useModel: SENTRY(), sentry: { weaponAttackSpeed: true, note: "Attack Sentry: base Cast Frequency = 100% of the weapon's average Attack Speed, scaled by Cast Frequency lines (manual rule 1001011724), not by the build's Attack Speed" },
    weaponScaling: { baseTypes: ["Physical"], restriction: null },
    components: [{ key: "arrows", label: "Arrow Einherjar", groupId: 870, perUse: { perTick: 1, intervalSeconds: ({ weaponAttacksPerSecond }) => weaponAttacksPerSecond > 0 ? 0.9 / weaponAttacksPerSecond : Infinity, castFrequencyScaled: true, falloff: { count: 3, factor: 0.3, reach: "fan", projectile: true } },
      extraAdditional: [{ source: "Arrow Einherjar: Sentry buff stacks", text: `+8% additional Sentry Damage (multiplies) per stack, 1 stack every 1 s up to 5, averaged over the 8 s Sentry: (1 + 1.08 + 1.08² + 1.08³ + 1.08⁴ + 3 × 1.08⁵) ÷ 8 = ×${Math.round((1 + ARROW_STACK_AVERAGE_PERCENT / 100) * 10000) / 10000} (provisional: the stacks start at 0 on placement and the hits are spread evenly over the Sentry's life)`, value: ARROW_STACK_AVERAGE_PERCENT }],
      ...provisional(`Reference data: 3 projectiles per attack that can hit the same enemy; ${SHOTGUN_NOTE(3, 0.3, "fan")} (Split 661940: bHitBrother 1 in brother group 1, table 30); attack interval = 1 ÷ weapon attacks per second × 0.9 ("-10% interval for every 1 Sentry placed by this skill", one Sentry), scaled by Cast Frequency`) }],
    notes: ["Arrow Einherjar: the game row 861 (137% → 185% Weapon Attack Damage) matches the reference data at Lv.20. Its hits are Physical (no conversion in the reference data)."] }
];

/** Sentry use model (src/skill-hit-profiles.js shape): one Sentry at a time lasting 8 s, recast when it expires. */
function SENTRY(durationSeconds = 8) { return { kind: "terra", label: "sentry", durationSeconds, note: `Reference data: the Sentry lasts ${durationSeconds} s and the skill's max base Sentry quantity is 1; recast when it expires (best case: continuous uptime)` }; }


function ONE_SECOND(name) { return { useTime: 1, speedType: "attack-speed", cooldown: 0, cdTimes: 0, source: `Reference data cast speed 1 s, attack-speed scaled (no Split skill file is linked for ${name})` }; }
function convert(to) { return [{ from: "Physical", to, percent: 100, source: `Reference data: Converts 100% of the skill's Physical Damage to ${to} Damage` }]; }
function CONVERSION_NOTE(name, to) { return `${name}: the Physical weapon damage, added Physical included, is dealt as ${to} (both Physical and ${to} modifiers apply: provisional conversion rule; added flat damage joins its type before the conversion pass, game code 0x141fc3a80).`; }
// "+30% Combo Finisher Amplification for this skill" (reference data): the Finisher's Hit Damage is additionally increased by consumed
// Combo Points × Amplification (game manual 1001013024; src/combo-points.js). Before 2026-10-12 it was read as +30% flat.
// Crescent Slash's 1 point per Starter / 2 consumed is observed (2026-10-12); the other Combo skills reuse it (provisional).
function FINISHER_AMPLIFICATION(name, { observed = false } = {}) { const value = finisherAmplificationPercent(30); return { source: `${name}: Combo Finisher Amplification`, text: `+30% Combo Finisher Amplification for this skill × ${CONSUMED_COMBO_POINTS} consumed Combo Points = +${value}% additional Finisher Hit Damage (reference data value; manual rule; ${COMBO_POINTS_PER_STARTER} Combo Point per Starter ${observed ? "observed on Crescent Slash 2026-10-12" : "observed on Crescent Slash 2026-10-12, reused here (provisional)"})`, value, amplification: 30 }; }
// Slash-Strike skills: each attack is a Sweep Slash, or a Steep Strike on the skill's own 20% Steep Strike chance (the
// Steep Strike replaces the Sweep Slash). Whirlwind Lv16 dummy run 2026-10-12 (research/attack-weapon-tests-2026-10-12.md):
// 409 avg vs 358 with no Steep Strikes, 428 with 20% replacing, 501 with 20% extra hits — the replacing reading is the
// closest (+4.6%). 2026-10-14: the perUse values below are the own-chance defaults; src/skill-hit-model.js steepStrikeState
// replaces them with the share from the summed chance (own + supports + build-wide lines), marked by `steep`.
function slashStrike(sweepGroup, steepGroup, { sweepNote = "a Sweep Slash on the 80% of attacks that are not Steep Strikes", steepNote = STEEP_NOTE, perSteep = 1 } = {}) {
  return [
    { key: "sweep", label: "Sweep Slash", groupId: sweepGroup, perUse: 0.8, steep: { role: "sweep" }, ...text(sweepNote) },
    { key: "steep", label: "Steep Strike", groupId: steepGroup, perUse: 0.2 * perSteep, steep: { role: "steep", perSteep }, basis: "observed", note: steepNote }
  ];
}
// Every Slash-Strike profile built from slashStrike carries the reference data "This skill +20% Steep Strike chance" (Whirlwind, Focused
// Slash, Berserking Blade, Flame Slash, Icy Blade, Moon Strike: checked against the catalog text 2026-10-14).
const withSteepStrike = (definition) => definition.steepStrike || !definition.components.some((component) => component.steep) ? definition
  : { ...definition, steepStrike: { ownChancePercent: 20, fromChance: true, source: `Reference data ${definition.name}: "This skill +20% Steep Strike chance"` } };

export const ATTACK_HIT_PROFILES = Object.freeze(Object.fromEntries(DEFINITIONS.map((definition) => [definition.name, buildSkillHitProfile(withSteepStrike(definition))])));

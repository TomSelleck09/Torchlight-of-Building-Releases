import { normalizePercentageText } from "./percentage-text.js";
import { COMMAND_GAIN, COMMAND_RETURN_SPEED, COMMAND_SPEED, COMMAND_PERIODIC, COMMAND_ON_MINION_CRIT, MAX_COMMAND, COMMAND_GATED } from "./command-lines.js";
import { blessingBaseEffects } from "./blessing-model.js";
import { skillTimingSs13 } from "./data/skills/skill-timing-ss13.generated.js";
import { recipeLineValue, recipeMinionFactsAsBearer, minionSignature } from "./recipe-minion-layers.js";
import { classifyCritOnlyLine } from "./crit-only-lines.js";

// Line values (recipe interpreter step 4, research/recipe-interpreter-step1-2026-10-25.md §16): each reader below knows a line by its
// wording; with TLI_MINION_PATH on the recipe (the default) its number and bucket come from the line's game recipe where it places one
// write of the expected concept (src/recipe-minion-layers.js recipeLineValue), the text's otherwise.
const valueOf = (line, text, textValue, expect) => recipeLineValue({ ...line, text }, textValue, expect);

// Minion core mechanics the planner resolves around the Minion engine (core audit batch B7, research/core-talents-audit-2026-10-18.md
// §5; src/minion-damage-model.js reads the results as Minion layers). Pure functions of the build's lines and the settled models.

const norm = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").trim().replace(/^\[[^\]]+\]\s*/, "");
const round = (value) => Math.round(value * 10000) / 10000;
const sourceOf = (lines, pattern) => lines.find((line) => pattern.test(norm(line.text))) || null;

// ---- Commander's Gambit (Ethereal Prism core) -----------------------------------------------------------------------------
// Game affixes: 7599109 "-100% additional Tenacity / Agility / Focus Blessing Effect" (attr 3410, received status effect, on you; read
// by src/blessing-model.js), 9552293 "When gaining any Blessing, Minions within 10m also gain it" (each gain of buff 340 / 380 / 320
// adds a stack to the Minions within 10 m), 15961181 "Minions' Max Blessing Stacks are three times your own". Reading (user-confirmed
// 2026-10-19: the −100% Blessing Effect is on you, not the Minions; Minions hold 3× your max stacks at full effect): every Blessing you hold (a gain source holds it, src/blessing-model.js) is
// held by the Minions at three times your max stacks (own buffs pre-built; the Minions stand within 10 m), each stack with the
// Blessing's base effect (Focus +5% additional damage, Agility +2% additional damage and +4% Attack and Cast Speed; Tenacity's damage
// reduction is defence). Your own Blessing Effect lines and Divine Grace are yours, not the Minions'.
const GAMBIT_SHARE = /^When gaining any Blessing, Minions within (\d+) ?m also gain it$/i;
const GAMBIT_TRIPLE = /^Minions' Max Blessing Stacks are three times your own$/i;

/** Commander's Gambit on the Minions: { share, triple, blessings: [{ name, stacks }], lines (Minion layers) } or null. */
export function commanderGambitState(modifierTexts = [], blessings = null) {
  const share = sourceOf(modifierTexts, GAMBIT_SHARE);
  const triple = sourceOf(modifierTexts, GAMBIT_TRIPLE);
  if (!share && !triple) return null;
  const held = share ? (blessings?.entries || []).filter((entry) => entry.stacks > 0) : [];
  const lines = [], applied = [];
  for (const entry of held) {
    const stacks = entry.maxStacks * (triple ? 3 : 1);
    const base = blessingBaseEffects[entry.name] || {};
    const label = `Commander's Gambit: ${entry.name} Blessing on the Minions (${stacks} stacks = ${triple ? `3 × your ${entry.maxStacks}` : `your ${entry.maxStacks}`} max; user-confirmed 2026-10-19)`;
    if (base.additionalDamagePerStack) lines.push({ kind: "additional", value: base.additionalDamagePerStack * stacks, source: label, text: `+${round(base.additionalDamagePerStack * stacks)}% additional Minion Damage (${entry.name} Blessing: +${base.additionalDamagePerStack}% × ${stacks} stacks)` });
    if (base.attackAndCastSpeedPerStack) lines.push({ kind: "speed", value: base.attackAndCastSpeedPerStack * stacks, additional: false, attack: true, cast: true, source: label, text: `+${round(base.attackAndCastSpeedPerStack * stacks)}% Minion Attack and Cast Speed (${entry.name} Blessing: +${base.attackAndCastSpeedPerStack}% × ${stacks} stacks)` });
    applied.push({ name: entry.name, stacks, playerMax: entry.maxStacks, damage: Boolean(base.additionalDamagePerStack || base.attackAndCastSpeedPerStack) });
  }
  return { share: share ? { source: share.source, text: norm(share.text), meters: Number(norm(share.text).match(GAMBIT_SHARE)[1]) } : null, triple: triple ? { source: triple.source, text: norm(triple.text) } : null, blessings: applied, lines };
}

// ---- Empower (Alchemist core) ------------------------------------------------------------------------------------------------
// Game affix 249336224: field 2006100 (Max Spirit Magi in map) set to 1 on the Spirit Magus tag. With several modeled Spirit Magi only
// one stays: the one with the highest steady DPS (best case; listed in the assumptions).
const MAX_ONE_MAGUS = /^The number of Max Spirit Magi In Map is 1$/i;

/** Applies the one-Magus limit to the Minion results (in place): { source, kept, dropped } or null when no line limits it. */
export function applySpiritMagiLimit(minions = [], modifierTexts = []) {
  const line = sourceOf(modifierTexts, MAX_ONE_MAGUS);
  if (!line) return null;
  const magi = minions.filter((minion) => minion.modeled && minion.family === "spirit-magus");
  const kept = magi.slice().sort((a, b) => (b.combat?.dps || 0) - (a.combat?.dps || 0))[0] || null;
  const dropped = magi.filter((minion) => minion !== kept);
  for (const minion of dropped) {
    minion.modeled = false;
    minion.inactiveReason = `${line.source}: the number of Max Spirit Magi in the map is 1; ${kept.name} is kept (the highest steady DPS: best case)`;
    minion.notes = [...(minion.notes || []), minion.inactiveReason];
  }
  if (kept && dropped.length) kept.assumptions.push({ id: "spiritMagiLimit", value: kept.name, text: `${line.source}: one Spirit Magus in the map (game affix 249336224); ${kept.name} is kept over ${dropped.map((minion) => minion.name).join(", ")} (the highest steady DPS: best case).` });
  return { source: line.source, text: norm(line.text), magi: magi.length, kept: kept?.name || null, dropped: dropped.map((minion) => minion.name) };
}

// ---- Dark Advance (Ethereal Prism core) -------------------------------------------------------------------------------------
// Game affix 44099244: casting a skill with the Dark Gate tag (5200081) starts a 4 s buff with "+30% additional Minion Damage" (attr
// 57191 on the Minions tag). Dark Gate (SkillEditor Split 869203: 1 s fixed use, 5 s cooldown) cast whenever it is ready (best case)
// keeps it up for min(1, 4 s ÷ its cooldown); "+X% additional Cooldown Recovery Speed to Dark Gate" (83040864, the same core: +50%)
// shortens the cooldown, 5 s ÷ 1.5 = 3.33 s < 4 s.
export const DARK_GATE_BUFF_SECONDS = 4;
const DARK_GATE_CDR = /^\+?(\d+(?:\.\d+)?)% additional Cooldown Recovery Speed to Dark Gate$/i;

/** Dark Gate on the board: { active, cooldownSeconds, uptime, sources } (src/line-conditions.js darkGateRecently). */
export function darkGateState({ setups = [], activeNames = new Set(), modifierTexts = [] } = {}) {
  const setup = setups.find((item) => item.name === "Dark Gate" && item.enabled !== false && activeNames.has(item.name)) || null;
  const baseCooldown = skillTimingSs13["Dark Gate"]?.cooldown || 5;
  // 83040864: attr 6007 (Cooldown Recovery Speed) mod 4 on the Dark Gate skill tag 6101269.
  const sources = modifierTexts.map((line) => ({ line, match: norm(line.text).match(DARK_GATE_CDR) })).filter((item) => item.match).map(({ line, match }) => ({ source: line.source, text: norm(line.text), value: valueOf(line, norm(line.text), Number(match[1]), { concept: "cooldownRecoverySpeed", bucket: "additional" }).value * (line.multiplier ?? 1) }));
  const factor = sources.reduce((product, item) => product * (1 + item.value / 100), 1);
  const cooldownSeconds = baseCooldown / factor;
  return { active: Boolean(setup), baseCooldownSeconds: baseCooldown, cooldownSeconds, uptime: Math.min(1, DARK_GATE_BUFF_SECONDS / cooldownSeconds), sources };
}

// ---- Bond (God of Machines core Boss "Can obtain Bond"; Machinist core Burning Aggression) ------------------------------------
// Keyword (game hyperlink 771; reference data hover text, research/refdata-belt.html): "+40% Minion Damage, +10% Minion Attack, Cast, and
// Movement Speed, and -50% additional damage taken by Minions for each stack of Bond. Initial max stacks: 3. When a Minion is present,
// if Bond can be gained, gains 1 stack(s) of Bond every 6s. This interval can be shortened by Bond Gaining Speed. Minions lose all Bond
// stacks when they are defeated." Game data agrees: buff 500 carries affixes 101010089 [40] (Minion Damage, increased), 13816237 [10]
// (Minion Movement / Attack / Cast Speed, increased), 3192901 [-50] (damage taken); "Can obtain Bond" (8090973) adds a stack every
// 6 ÷ (Bond Gaining Speed field 2006286 ÷ 100) s, the first after one interval (cooldown on creation), while a Synthetic Troop or
// Spirit Magus is out. The dummy never defeats the Minions. User decision 2026-11-30: the stacks start at 0 when the first Minion is
// present and build one per interval in the 5 s / 20 s windows and the 60 s recount, whatever prebuiltSelfBuffs says (Bond needs a Minion
// out, so it is not built before engaging), and user-stated: they never expire while a Minion is alive (this overrides buff 500's 10 s
// default duration; open question bond-no-expiry); the sustained figure keeps the max stacks (src/minion-damage-model.js calculateMinion).
export const BOND = Object.freeze({ damagePerStack: 40, speedPerStack: 10, baseMaxStacks: 3, intervalSeconds: 6 });
const BOND_LINES = {
  canObtain: /^Can obtain Bond$/i,
  maxStacks: /^\+?(\d+) (?:to )?Max Bond [Ss]tacks$/i,
  gainSpeed: /^\+?([+-]?\d+(?:\.\d+)?)% Bond Gaining Speed$/i,
  whileHaving: /^\+?([+-]?\d+(?:\.\d+)?)% additional Minion Damage while having Bond$/i,
  increasedWhileHaving: /^\+?([+-]?\d+(?:\.\d+)?)% Minion Damage while having Bond$/i,
  atMax: /^\+?([+-]?\d+(?:\.\d+)?)% additional Minion Damage at Max Bond stacks$/i,
  perStack: /^\+?([+-]?\d+(?:\.\d+)?)% additional Minion Damage for each stack of Bond$/i,
  critPerStacks: /^\+?([+-]?\d+(?:\.\d+)?)% Minion Critical Strike Rating for every (\d+) stacks? of Bond$/i
};

// The recipe writes of the Bond lines with a number (15302181 attr 3442 on Bond, 4077077 field 2006286, 7607341 / 13756037 / 3061533 attr
// 5719 on the Minion tag gated on Bond); the per-stack lines (3663301, 7033109) scale with the runtime stack count, so their text number
// stays.
const BOND_RECIPE = Object.freeze({ maxStacks: { concept: "maxBuffStacks", bucket: "flat" }, gainSpeed: { concept: "field:niudai_huodejiangejiacheng" }, whileHaving: { concept: "damage", bucket: "additional" }, increasedWhileHaving: { concept: "damage", bucket: "increased" }, atMax: { concept: "damage", bucket: "additional" } });

/** Bond from the build's lines: { canObtain, maxStacks, intervalSeconds, prebuilt, sources, readTexts, layersAt(stacks), stacksAt(t, summonCast) }. */
export function bondState(modifierTexts = [], { prebuilt: prebuiltCondition = true } = {}) {
  const sources = Object.fromEntries(Object.keys(BOND_LINES).map((key) => [key, []]));
  const readTexts = new Set();
  for (const line of modifierTexts) {
    for (const part of String(line.text ?? "").split(/\r?\n/)) {
      const text = norm(part);
      for (const [key, pattern] of Object.entries(BOND_LINES)) {
        const match = text.match(pattern);
        if (!match) continue;
        const multiplier = line.multiplier ?? 1;
        const read = match[1] != null && BOND_RECIPE[key] ? valueOf(line, text, Number(match[1]), BOND_RECIPE[key]).value : match[1] != null ? Number(match[1]) : null;
        sources[key].push({ source: line.source, text, origin: line.origin, value: read != null ? read * multiplier : null, every: match[2] != null ? Number(match[2]) : null });
        readTexts.add(text);
        break;
      }
    }
  }
  const sum = (key) => sources[key].reduce((total, item) => total + (item.value || 0), 0);
  const canObtain = sources.canObtain.length > 0;
  // Bond is never pre-built (user decision 2026-11-30); a build without it keeps echoing the condition.
  const prebuilt = canObtain ? false : prebuiltCondition;
  const maxStacks = Math.max(0, BOND.baseMaxStacks + Math.trunc(sum("maxStacks")));
  const intervalSeconds = BOND.intervalSeconds / Math.max(0.01, 1 + sum("gainSpeed") / 100);
  const label = (stacks) => `Bond ${stacks} of ${maxStacks} stack${maxStacks === 1 ? "" : "s"}`;
  // Minion layers (src/minion-damage-model.js extraLines) at a stack count.
  const layersAt = (stacks) => {
    if (!canObtain || stacks <= 0) return [];
    const out = [
      { kind: "increased", value: BOND.damagePerStack * stacks, source: label(stacks), text: `+${BOND.damagePerStack * stacks}% Minion Damage (Bond: +${BOND.damagePerStack}% × ${stacks} stacks)`, bond: true },
      { kind: "speed", value: BOND.speedPerStack * stacks, additional: false, attack: true, cast: true, source: label(stacks), text: `+${BOND.speedPerStack * stacks}% Minion Attack and Cast Speed (Bond: +${BOND.speedPerStack}% × ${stacks} stacks)`, bond: true }
    ];
    for (const item of sources.whileHaving) out.push({ kind: "additional", value: item.value, source: item.source, text: item.text, bond: true });
    for (const item of sources.increasedWhileHaving) out.push({ kind: "increased", value: item.value, source: item.source, text: item.text, bond: true });
    if (stacks >= maxStacks) for (const item of sources.atMax) out.push({ kind: "additional", value: item.value, source: item.source, text: item.text, bond: true });
    for (const item of sources.perStack) out.push({ kind: "additional", value: item.value * stacks, source: item.source, text: `${item.text} (× ${stacks} stacks)`, bond: true });
    for (const item of sources.critPerStacks) out.push({ kind: "critRating", value: item.value * Math.floor(stacks / Math.max(1, item.every || 1)), additional: false, flat: false, source: item.source, text: `${item.text} (${stacks} stacks)`, bond: true });
    return out.filter((item) => item.value !== 0);
  };
  // Stacks held at time t (s from the start of the window; the Minion arrives after the summon cast).
  const stacksAt = (time, summonCast = 0) => !canObtain ? 0 : prebuilt ? maxStacks : Math.max(0, Math.min(maxStacks, Math.floor((time - summonCast) / intervalSeconds + 1e-9)));
  return { canObtain, maxStacks, intervalSeconds, prebuilt, sources, readTexts, layersAt, stacksAt, any: readTexts.size > 0 };
}

// ---- Orders (God of Machines core): "+50% additional Summon Skill Cast Speed" ----------------------------------------------
// Game affix 292490: attr 6002 (Cast Speed) additional on the Summon tag (6000180). It shortens the summon cast (the Minion's first use
// comes sooner: the 5 s / 20 s windows) for every Summon-tag skill the player casts by hand: Summon Machine Guard / Spider Tank (0.8 s),
// Grim Phantom and the Spirit Magi (1 s) (user-supplied 2026-10-19, Google AI Mode answer, not tested in game). Module summons are not
// in that list (their stones are not in the data; not applied). Re-summoning is not modeled (the Minions stay; the dummy never defeats
// them).
const SUMMON_CAST_SPEED = /^\+?([+-]?\d+(?:\.\d+)?)% (additional )?Summon Skill Cast Speed$/i;

/** "+X% [additional] Summon Skill Cast Speed" lines: { factor, sources }. */
export function summonCastSpeed(modifierTexts = []) {
  const sources = [];
  for (const line of modifierTexts) {
    const match = norm(line.text).match(SUMMON_CAST_SPEED);
    // 292490: attr 6002 (Cast Speed) mod 4 on the Summon tag; the recipe's bucket decides additional or increased.
    if (match) { const read = valueOf(line, norm(line.text), Number(match[1]), { concept: "castSpeed", bucket: match[2] ? "additional" : "increased" }); sources.push({ source: line.source, text: norm(line.text), value: read.value * (line.multiplier ?? 1), additional: read.bucket === "additional" }); }
  }
  const increased = sources.filter((item) => !item.additional).reduce((total, item) => total + item.value, 0);
  const factor = Math.max(0.01, 1 + increased / 100) * sources.filter((item) => item.additional).reduce((product, item) => product * (1 + item.value / 100), 1);
  return { factor, sources };
}

// ---- Command (Mighty Guard) --------------------------------------------------------------------------------------------------
// Keyword Command (reference data; game record): +3% additional damage per point for Synthetic Troop Minions, range −100…100. Chunk 4 (2026-11-01):
// Command is a balance, not a fill. Attr 3620 "Command Increase per Second" adds, attr 3621 "Command Return per Second" (default 13, mod 3
// by "Command Return Speed", records 645344 / Iron Nest's copy) takes back, and manual 1001011927 / hyperlinks 749 / 750 raise the return
// with the Command held: config_hyperlink 750's values are 13, 10, 7 ("13 points will be returned per second. For every 10 Command
// increased, +7 additional points returned"), so +0.7 per second per point (the magnitudes are the game's; the linear form is kept, whole
// 10-Command steps not proven: no recipe writes the return, the client's Command update not traced). User decision 2026-11-23 (agreed after
// a Google AI Mode answer; 6 T Trog audit): "Command Return Speed" scales the whole drain, the base and the per-point part, so the drain is
// (13 + 0.7 × C) × (1 + Σ Return Speed) and the held Command C = (gain ÷ (1 + Σ Return Speed) − 13) ÷ 0.7, capped at Max Command, 0 when the
// gain is below the return; a Return Speed of −100% or less returns nothing (the gain fills to the cap). Mighty Guard's +4 alone holds 0.
// This overrides the 2026-10-19 Google AI Mode answer ("builds 4 per second to its cap of 100"). Switch `fullCommand` on: the Command the
// gain holds (best case: no other drain). Off: no Command. Module summons included. Command-gated lines (Spider Tank's projectiles, Grim
// Phantom's damage per 20 Command) stay unread.
// The Command wordings live in src/command-lines.js (the stat pool's Command producer reads the same; unification step 2, slice 2.8).
export { COMMAND_SPEED, MAX_COMMAND, COMMAND_GATED };
export const COMMAND_RETURN_PER_SECOND = 13;
export const COMMAND_RETURN_PER_POINT = 0.7;
export const COMMAND_CAP = 100;
export const COMMAND_DAMAGE_PER_POINT = 3;
export const COMMAND_FAMILIES = Object.freeze(["synthetic-troop", "module"]);

/** Command from "+N Command per second" lines: { sources, perSecond, full, points, lines (Minion layers) } or null. */
export function commandState(modifierTexts = [], { full = true, minionsCrit = false } = {}) {
  // 985290: attr 3620 (Command per second) flat; 5517125: field 2600620 (Max Command); 8426189: attr 5719 mod 4 on the Minions gated on
  // the Command resource (fight resource 9) ≥ P1. Numbers from the recipe where placed (research §16).
  const sources = modifierTexts.flatMap((line) => { const match = norm(line.text).match(COMMAND_GAIN); return match ? [{ source: line.source, text: norm(line.text), value: valueOf(line, norm(line.text), Number(match[1]), { concept: "commandPerSecond", bucket: "flat" }).value * (line.multiplier ?? 1) }] : []; });
  // Cry of Divinity (legendary audit batch 8): "Gains 8 Command every second for 3 s when Minions land a Critical Strike": a Command
  // source while a modeled Minion crits (it crits far more often than every 3 s; provisional).
  // Record 28100 in its own wording, "Gains N point(s) of Command every T s when there is an Elite within M m" (node 627 adds resource 9,
  // gate 206 cooldown p1, gate 189 an Elite in range; the talent catalog prints it "+N Command per second"): N ÷ T per second while the
  // dummy, an Elite, stands in range (best case, you stand by it; wiring fix W6b, 2026-11-03).
  sources.push(...modifierTexts.flatMap((line) => { const match = norm(line.text).match(COMMAND_PERIODIC); return match && Number(match[2]) > 0 ? [{ source: line.source, text: norm(line.text), value: round(Number(match[1]) / Number(match[2]) * (line.multiplier ?? 1)) }] : []; }));
  if (minionsCrit) sources.push(...modifierTexts.flatMap((line) => { const match = norm(line.text).match(COMMAND_ON_MINION_CRIT); return match ? [{ source: line.source, text: norm(line.text), value: Number(match[1]) * (line.multiplier ?? 1) }] : []; }));
  if (!sources.length) return null;
  const perSecond = sources.reduce((total, item) => total + item.value, 0);
  // Iron Nest (legendary audit batch 8): "-20 Max Command" lowers the cap (base 100; provisional). "Command Return Speed" scales the
  // whole return (attr 3621 mod 3), the per-point part too (user decision 2026-11-23).
  const capDelta = modifierTexts.reduce((total, line) => { const match = norm(line.text).match(MAX_COMMAND); return total + (match ? valueOf(line, norm(line.text), Number(match[1]), { concept: "field:tongyuzhi_shangxian" }).value * (line.multiplier ?? 1) : 0); }, 0);
  const returnSpeed = modifierTexts.reduce((total, line) => { const match = norm(line.text).match(COMMAND_RETURN_SPEED); return total + (match ? Number(match[1]) * (line.multiplier ?? 1) : 0); }, 0);
  const returnScale = Math.max(0, 1 + returnSpeed / 100);
  const returnPerSecond = COMMAND_RETURN_PER_SECOND * returnScale, returnPerPoint = COMMAND_RETURN_PER_POINT * returnScale;
  const cap = Math.max(0, COMMAND_CAP + capDelta);
  const balance = returnPerPoint > 0 ? (perSecond - returnPerSecond) / returnPerPoint : perSecond > 0 ? Infinity : 0;
  const points = full && perSecond > 0 ? round(Math.min(cap, Math.max(0, balance))) : 0;
  const value = round(points * COMMAND_DAMAGE_PER_POINT);
  const text = `+${value}% additional Minion Damage (Command ${points} × +${COMMAND_DAMAGE_PER_POINT}% per point for Synthetic Troop Minions; ${perSecond} Command per second against a return of ${round(returnPerSecond)} + ${round(returnPerPoint)} per point (13 + 0.7 per point × Return Speed ${round(returnScale)}): game attrs 3620, 3621, hyperlink 750, manual 1001011927; the Return Speed on the per-point part a user decision, 2026-11-23)`;
  // "+X% additional damage for Synthetic Troop Minions when having at least N Command" (Tin Staff craft prefix; gear affix batch A,
  // 2026-10-22): one more additional layer on the Command Minions while the Command held reaches N.
  const gated = modifierTexts.flatMap((line) => { const match = norm(line.text).match(COMMAND_GATED); return match ? [{ source: line.source, text: norm(line.text), value: valueOf(line, norm(line.text), Number(match[1]), { concept: "damage", bucket: "additional", target: "minion" }).value * (line.multiplier ?? 1), min: Number(match[2]) }] : []; });
  const gatedLines = gated.filter((item) => points >= item.min).map((item) => ({ kind: "additional", value: item.value, source: item.source, text: `${item.text} (Command ${points} ≥ ${item.min})` }));
  // Machinist 6,1 (game record 78981904: 6001 and 6002 mod 3, routed to the Minions; chunk 3, 2026-11-01): the value per N Command held, no whole steps.
  const speedLines = points > 0 ? modifierTexts.flatMap((line) => { const match = norm(line.text).match(COMMAND_SPEED); return match ? [{ kind: "speed", value: round(Number(match[1]) * (line.multiplier ?? 1) * points / Number(match[2])), additional: false, attack: true, cast: true, source: line.source, text: `${norm(line.text)} (Command ${points})` }] : []; }) : [];
  return { sources, perSecond, returnPerSecond: round(returnPerSecond), returnPerPoint: round(returnPerPoint), returnScale: round(returnScale), full, points, capped: full && balance >= cap, value, gated: gated.map((item) => ({ ...item, active: points >= item.min })), lines: [...(value ? [{ kind: "additional", value, source: `Command (${sources.map((item) => item.source).join(", ")})`, text }] : []), ...gatedLines, ...speedLines] };
}
// Iron Nest's "+35% additional damage for Minions when having at least 80 Command" (legendary audit batch 8) is the same gate
// (COMMAND_GATED, src/command-lines.js).

// ---- Isomorphic Arms (God of Machines core) ----------------------------------------------------------------------------------
// Game affix 103580002 "Minions gain the Main-Hand Weapon's bonuses." (node 358 copies the main-hand item, equip slot 2, to the
// Minions). Reading (user-supplied 2026-10-19, Google AI Mode answer, not tested in game): the Minions get the main-hand weapon's
// base damage and all its affixes, but not its base attack speed or base crit rating. Read as:
// - the weapon's own damage per type (its base damage lines and local affixes, src/weapon-damage-model.js readWeapon) added as flat
//   damage to the Minions' hits (each Minion skill's added-damage effectiveness applies, as for "Adds X - Y … to Minions");
// - its other affixes as Minion lines: each line is read as its Minion wording ("+X% Fire Damage" → "… for Minions", "+X% additional
//   damage" → "… for Minions", "+X% Damage" → "+X% Minion Damage") where the Minion model has one; the rest are listed unread.
// The base attack speed and base crit rating lines, and the local speed / crit affixes that only change them, are not passed on.
const ISOMORPHIC = /^Minions gain the Main-Hand Weapon's bonuses\.?$/i;
const minionWordings = (text) => {
  const plain = text.replace(/\.$/, "");
  const out = [`${plain} for Minions`];
  const general = plain.match(/^([+-]?\d+(?:\.\d+)?%) (additional )?damage$/i);
  if (general) out.unshift(`${general[1]} ${general[2] || ""}Minion Damage`.replace(/\s+/g, " "));
  return out;
};

/**
 * Isomorphic Arms on the Minions: { source, weapon, lines (Minion layers), unread } or null without the line; `classify` is
 * src/minion-damage-model.js classifyMinionLine, `localKind` src/weapon-damage-model.js weaponLocalLineKind, `itemTexts` the main-hand
 * item's modifier texts (effectiveGearModifierTexts).
 */
export function isomorphicArmsState(modifierTexts = [], { weaponAttack = null, itemTexts = [], classify = null, localKind = null } = {}) {
  const line = sourceOf(modifierTexts, ISOMORPHIC);
  if (!line) return null;
  const main = weaponAttack?.mainHand?.weapon ? weaponAttack.mainHand : null;
  if (!main) return { source: line.source, weapon: null, lines: [], unread: [], reason: "no main-hand weapon is equipped" };
  const label = `Isomorphic Arms: the main-hand ${main.name} (user-supplied 2026-10-19, provisional)`;
  const lines = [];
  // The two-handed base (user decision 2026-11-23, agreed after a Google AI Mode answer; 6 T Trog audit §4.1): "+X% additional Base Damage
  // for Two-Handed Weapons" (record 101010697 and its copies: Death's Touch, the Haze base affix, Fallen Starlight, Space Rift) raises the
  // held two-hander's base damage (src/weapon-damage-model.js weaponDamage, one factor per copy: the 2 T Whirlwind panel, F1), and the
  // Minions' copy of the weapon carries that raised base on their Attack hits only (the record writes on the Attack tag), not on Spell
  // Minion hits: the raise is its own added line scoped to Attack-tagged Minion rows, the unraised copy reaching every Minion hit. The
  // factor is read on the weapon's whole own damage (base and local affixes), as the player's own attack path reads it (inferred for the
  // local affixes: the 2 T Whirlwind Cudgel had none).
  const twoHanded = weaponAttack?.twoHanded && main.hands === "two" ? weaponAttack.twoHandedBase || null : null;
  const raise = twoHanded && twoHanded.factor > 1 ? twoHanded.factor - 1 : 0;
  const twoHandedSources = twoHanded ? twoHanded.sources.map((item) => item.source).join(", ") : "";
  for (const [type, range] of Object.entries(main.damage || {})) {
    if (!(range.max > 0)) continue;
    lines.push({ kind: "added", type, min: range.min, max: range.max, source: label, text: `Adds ${round(range.min)} - ${round(range.max)} ${type} Damage to Minions (the main-hand weapon's own ${type} damage: base and local affixes)` });
    if (raise) lines.push({ kind: "added", type, min: range.min * raise, max: range.max * raise, skillTag: "Attack", twoHandedBase: true, source: label, text: `Adds ${round(range.min * raise)} - ${round(range.max * raise)} ${type} Damage to Minion Attacks (the two-handed base: the weapon's own ${type} damage × ${round(twoHanded.factor)} − 1, ${twoHandedSources}; Attack hits only, user decision 2026-11-23)` });
  }
  const affixes = itemAffixesOnMinions(itemTexts, { classify, localKind, label, item: "weapon" });
  return { source: line.source, weapon: { name: main.name, type: main.type, damage: main.damage }, ...(raise ? { twoHandedBase: { factor: twoHanded.factor, sources: twoHanded.sources.map((item) => ({ source: item.source, text: item.text, value: item.value })) } } : {}), lines: [...lines, ...affixes.lines], read: affixes.read, unread: affixes.unread, recipe: affixes.recipe, reason: null };
}

// An item's affixes as Minion lines (Isomorphic Arms' main-hand weapon, Comradeship's belt): each line in its Minion wording where the
// Minion model has one (src/minion-damage-model.js classifyMinionLine), the rest listed unread. Lines that `skip` names (the weapon's
// local speed / crit lines, the granting line itself) are not passed on.
// With TLI_MINION_PATH on the recipe, a line the recipe places is read from its own game recipe with the Minion as the bearer (node 358
// copies the item to the Minions: src/recipe-minion-layers.js recipeMinionFactsAsBearer); the Minion wording stays the fallback.
function itemAffixesOnMinions(itemTexts, { classify = null, localKind = null, skip = null, label, item }) {
  const lines = [], unread = [], read = [], recipe = { placed: 0, differences: [] };
  for (const raw of itemTexts) {
    const text = norm(raw);
    if (!text || (localKind && localKind(text)) || (skip && skip.test(text))) continue;
    // Isomorphic Arms' crit-only line (G9, user decision 2026-11-30; 22 T Iris audit): "+X% additional damage on Critical Strike" (game
    // record 447890: node 101, attr 5719 mod 4 on the crit tag 5001010, no skill tag) is additional damage on the crit share of the
    // bearer's hits, so on the Minions' crit share (src/minion-damage-model.js lines.critOnly, the rule of src/crit-only-lines.js). The
    // recipe bearer path leaves crit-tagged writes to the text ("Critical Strikes only"). A skill-scoped or typed form stays unread.
    const critOnly = item === "weapon" ? classifyCritOnlyLine(text) : null;
    if (critOnly && !critOnly.tag && critOnly.value) {
      read.push(text);
      lines.push({ kind: "critOnly", value: critOnly.value, source: label, text: `${text} on the Minions (the ${item}'s line, game recipe 447890: the crit share of their hits)`, recipe: { affixId: 447890 } });
      continue;
    }
    const parsed = classify ? minionWordings(text).map((wording) => ({ wording, parsed: classify(wording) })).find((entry) => entry.parsed) : null;
    const bearer = recipeMinionFactsAsBearer(text);
    if (bearer.status !== "fallback") {
      const textSig = parsed && !(parsed.parsed.kind === "added" && !(parsed.parsed.max > 0)) ? minionSignature(parsed.parsed) : "";
      const recipeSig = bearer.facts.map(minionSignature).sort().join("; ");
      if (textSig !== recipeSig) recipe.differences.push({ text, textReading: textSig || null, recipeReading: recipeSig || null, affixId: bearer.affixId ?? null });
      recipe.placed += 1;
      // A record the bearer reading leaves without a Minion fact but whose Minion wording the model reads as a Numbed Effect (Assassin's Dirge,
      // record 13428144: Numbed Effect on the holder, which the recipe facts do not carry): the text reading.
      if (!bearer.facts.length && parsed?.parsed.kind === "numbedEffect") { read.push(text); lines.push({ ...parsed.parsed, source: label, text: `${parsed.wording} (the ${item}'s "${text}"; record ${parsed.parsed.recipe}: Numbed Effect ×${round(1 + parsed.parsed.value / 100)} on the holder)` }); continue; }
      if (!bearer.facts.length || bearer.facts.some((fact) => fact.kind === "added" && !(fact.max > 0))) { unread.push(text); continue; }
      read.push(text);
      for (const { conditions, conditional, affixId, ...fact } of bearer.facts) lines.push({ ...fact, source: label, text: `${text} on the Minions (the ${item}'s line, game recipe ${affixId})`, recipe: { affixId } });
      continue;
    }
    if (!parsed || parsed.parsed.kind === "added" && !(parsed.parsed.max > 0)) { unread.push(text); continue; }
    read.push(text);
    lines.push({ ...parsed.parsed, source: label, text: `${parsed.wording} (the ${item}'s "${text}")` });
  }
  return { lines, read, unread, recipe };
}

// ---- Comradeship (Aromatic belt blend) ------------------------------------------------------------------------------------------
// reference data Belt / Blending Rituals: "[Comradeship] Minions gain the Belt's bonuses." Read like Isomorphic Arms' main-hand copy (belt blend
// audit 2026-10-21, provisional by analogy; open question belt-comradeship-minions): every affix line of the equipped belt (its base,
// crafted and blend lines, not this line) reaches the Minions in its Minion wording where the Minion model has one; the rest are listed
// unread. A belt carries no weapon damage.
const COMRADESHIP = /^Minions gain the Belt's bonuses\.?$/i;

// Belt lines with nothing for a Minion's damage on the dummy (user decision 2026-11-30, "apply comradeship"; 22 T Iris audit): the copy reaches
// the Minions, but these move no Minion figure. A Dirge's name line is its label; a Precise Aura's added effect is part of the Aura's own buff,
// cast by you, whose ally buff already reaches the Minions (src/aura-damage.js); the troop Triple Damage line names the troops, which your own
// copy already reaches (src/minion-damage-model.js tripleDamage); the rest are your movement, skill cost, attributes and defences, which add
// no damage to a Minion's hit (no record turns a Minion's own attributes into damage).
const BELT_NEUTRAL = [
  [/^[A-Z][\w' -]*'s Dirge$/i, "a Dirge's name: its label line"],
  [/^Precise: [\w' -]+ gains an additional effect:/i, "the Aura's added effect is part of its buff, cast by you; its ally buff already reaches the Minions (src/aura-damage.js)"],
  [/^When Synthetic Troop minions deal Double Damage, they deal Triple Damage instead$/i, "it names the Synthetic Troop Minions, which your own copy of the line already reaches"],
  [/Movement Speed$|Skill Cost$|to All Stats$|^[+-]?\d+(?:\.\d+)? (?:Strength|Dexterity|Intelligence)$|Max Life$|Max Energy Shield$|Max Mana$|Armor$|Evasion$|Resistance$|Block Chance$/i, "a stat with no damage reader on a Minion's hit (movement, cost, attributes, defences)"]
];

/** Comradeship on the Minions: { source, belt, lines (Minion layers), read, unread, neutral, reason } or null without the line. */
export function comradeshipState(modifierTexts = [], { beltName = null, itemTexts = [], classify = null } = {}) {
  const line = sourceOf(modifierTexts, COMRADESHIP);
  if (!line) return null;
  if (!beltName) return { source: line.source, belt: null, lines: [], read: [], unread: [], reason: "no belt is equipped" };
  const affixes = itemAffixesOnMinions(itemTexts, { classify, skip: COMRADESHIP, label: `Comradeship: the belt ${beltName} (by analogy with Isomorphic Arms, provisional)`, item: "belt" });
  const neutral = [], unread = [];
  for (const text of affixes.unread) { const hit = BELT_NEUTRAL.find(([pattern]) => pattern.test(text)); if (hit) neutral.push({ text, reason: hit[1] }); else unread.push(text); }
  return { source: line.source, belt: beltName, ...affixes, unread, neutral, reason: null };
}

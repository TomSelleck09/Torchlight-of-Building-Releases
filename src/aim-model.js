import { normalizePercentageText } from "./percentage-text.js";
import { dummyTarget, explicitRadiusHolds } from "./dummy-target.js";
import { supportProgressionSs13 } from "./data/skills/support-progression-ss13.generated.js";
import { parseProgressionCell, supportColumnValues, settleEliteEffect } from "./support-effects.js";
import { buffDataMode, skillBuffValue } from "./game-skill-data.js";
import { empowerAdditionalLines } from "./storm-command.js";
import { maxChargeLines } from "./max-charges.js";
import { clauseThisSkillWrites } from "./skill-hit-debuffs.js";
import { OWN_BUFF_RECORD_TABLE } from "./data/game/own-buff-records.generated.js";
import { AFFIX_RECIPES } from "./data/game/affix-recipes.generated.js";

// Aim's buff (config_char_buff 10320) carries tags [5100310, 5100311 Empower, 5100319]; its value is p0 × GetEffectScale, which sums the
// caster's attr 3401 with the buff's tags and Aim's own id (the query src/skill-hit-debuffs.js documents). So every "this skill" 3401 write on
// Aim's supports whose tags sit inside those tags is part of its Effect (6 T Corrosive Throw G5, user decision 2026-11-20: the game records
// over the skill text's "not affected by the effects of Empower Skills", which concerns its −16% speed). Mass Effect and Well-Fought Battle
// keep their readings below (by name, Aim's charges and the held stacks); every other such clause is read here by its record.
const AIM_BUFF_TAGS = OWN_BUFF_RECORD_TABLE[10320]?.[2] || [5100310, 5100311, 5100319];
const AIM_EFFECT_BY_NAME = new Set(["Mass Effect", "Well-Fought Battle"]);
/** The Aim setup's other "this skill" Effect clauses (a 3401 write inside buff 10320's tags), each { clause, write, value } with its gate settled. */
// `conditions` ({ nearTarget, distantMeters }): settles a Thrive-style Elite gate the setup's first resolve left open (active null).
export function aimRecordEffectClauses(setup, conditions = null) {
  const enabled = new Set((setup?.supports || []).filter((support) => support.enabled !== false).map((support) => support.name));
  const out = [];
  for (const clause of setup?.supportEffects?.clauses || []) {
    const name = String(clause.source || "").replace(/^Support: /, "");
    if (AIM_EFFECT_BY_NAME.has(name) || !enabled.has(name)) continue;
    const found = clauseThisSkillWrites(clause);
    const write = found?.writes.find((item) => item.attr === 3401 && item.tags.every((tag) => AIM_BUFF_TAGS.includes(tag)));
    if (!write) continue;
    // A gated row (Thrive in Adversity's Elite within 20 m, condition node 189) counts only when its clause settled the gate as held.
    const gated = (AFFIX_RECIPES[found.id]?.r || []).some((row) => (row.g || []).length && (row.e || []).some((effect) => effect.n === 101 && effect.a === 3401));
    const settled = clause.active == null && clause.kind === "conditionalEffect" && conditions ? settleEliteEffect(clause, conditions) : clause;
    if ((gated || settled.active != null) && settled.active !== true) { out.push({ clause, write, value: 0, held: false }); continue; }
    const value = Number(settled.appliedValue ?? clause.value) || 0;
    out.push({ clause, write, value, held: value !== 0 });
  }
  return out;
}

// A linked support's per-level value from its reference data progression column (the first number of the cell at the support's
// level, 1–40); the linear fallback only when the table has no cell. Mass Effect's step above Lv20 is lower since the
// 2026-10-15 data (Lv22 20.75 per Charge, was 21), so the old "10 + 0.5 × level" no longer holds there.
// Game mode (research/recipe-interpreter-step1-2026-10-25.md §17): the support's skill stone (or its buff record) at the level; it
// equals the reference data cell at every level 1-40 for Mass Effect, Well-Fought Battle and Extended Duration.
function leveledSupportValue(name, heading, level, fallback) {
  const column = supportProgressionSs13[name]?.columns?.find((item) => heading.test(item.heading));
  const value = (column ? supportColumnValues(name, column, level)?.[0] : null) ?? parseProgressionCell(column?.values?.[String(level)])?.[0];
  return Number.isFinite(value) ? value : fallback;
}

// Saved builds created before 2026-10-09 carry 85.71 as a fixed Aim uptime default.
// That value means "derive from the build" (auto); any other explicit value is a
// manual override. A user who really wants 85.71% can enter 85.7 or 85.72.
export const AIM_UPTIME_AUTO_SENTINEL = 85.71;
// Aim has no charge line on reference data; the user's panel shows 2 Max Charges with
// Mass Effect (+1) as the build's only charge source, so the base is 1.
export const AIM_BASE_MAX_CHARGES = 1;
const MASS_EFFECT_CHARGE_CAP = 3; // "up to" 3 × the per-charge value (reference data)

const inactive = () => ({ active: false, damagePercent: 0, averageDamagePercent: 0, ailmentDamagePercent: 0, averageAilmentDamagePercent: 0, castSpeedPercent: 0, averageCastSpeedPercent: 0, sources: [], durationSeconds: 0, uptimePercent: 0, uptimeSource: "inactive", uptimeLabel: "Aim inactive", maxCharges: 0, charges: 0 });
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
const sumMatches = (text, pattern) => [...text.matchAll(pattern)].reduce((sum, match) => sum + Number(match[1]), 0);
// An Activation Medium's configured affix line carries its rolled values; the older
// summary lines are only a fallback when no configured line exists.
const supportText = (support) => {
  const effects = (support.effects || []).map(String);
  const configured = effects.find((line) => /^Configured T\d affix:/.test(line));
  return normalizePercentageText(configured && /^Activation Medium:/.test(support.name) ? configured : effects.join(" | "));
};

// `statReader` (unification step 2, slice 2.16c): the pass's stat pool under TLI_POOL_STATS=oracle or pool (aimEffectAt below); `statPool` the same
// pool under oracle only (Aim's Effect observes the record view).
export function calculateAim(setup, { enabled = true, uptimePercent, charges, battleStacks = 3, modifierTexts = [], itemTrigger = null, conditions = null, statReader = null, statPool = null } = {}) {
  if (!setup || setup.enabled === false || !enabled) return inactive();
  const level = Number(setup.effectiveLevel || setup.baseLevel || 20);
  // Aim's buff (config_char_buff 10320, game mode; research §17): "+X% additional damage for Projectile and Beam Skills" (200000303) and
  // "+X% additional Ailment Damage …" (358287), one level map. SS14 {1: 16, 21: 36, 41: 41} (Lv20 35, Lv26 37.25); SS13 held
  // {41: 46}, which gave the 38.5% the in-game tooltip showed at Lv26 before the patch ("Aim: the bonus above Lv20 is reduced").
  // TLI_BUFF_PATH=text: the captured level-26 value 38.5% and the database level-20 value 35% at every other level.
  const game = buffDataMode() === "game" ? skillBuffValue("Aim", 200000303, { level: Math.max(1, level) }) : null;
  const base = Number.isFinite(game) ? game : level === 26 ? 38.5 : setup.databaseLevel20?.rangedAndBeamAdditionalDamagePercent || 35;
  const baseDurationSeconds = setup.databaseLevel20?.durationSeconds || 6;
  const baseCooldownSeconds = setup.databaseLevel20?.cooldownSeconds || 10;
  const supports = (setup.supports || []).filter((support) => support.enabled !== false);

  // Max Charges: base 1 + "+N Max Charges" on linked supports (Mass Effect: +1).
  const chargeSources = [{ source: "Aim base", value: AIM_BASE_MAX_CHARGES }];
  for (const support of supports) {
    const parsed = sumMatches(supportText(support), /\+(\d+) Max Charges/gi);
    const value = parsed || (support.name === "Mass Effect" ? 1 : 0);
    if (value) chargeSources.push({ source: `Support: ${support.name}`, value });
  }
  // The build's untagged "+N Max Charges" lines (record 139226: field 2006020, no tag) raise Aim's Max Charges too (G5 2026-11-30).
  // Mass Effect's per-charge Effect below reads them (open question mass-effect-max-charges-sources; `untagged` marks them for their badges).
  // Since 2026-12-03 the shared count (src/max-charges.js): the untagged lines and any "+N Max Charges for Aim" line.
  for (const line of maxChargeLines({ name: "Aim", tags: setup.tags || [], modifierTexts })) chargeSources.push({ source: line.source, value: line.value, text: line.text, ...(line.kind === "untagged" ? { untagged: true } : {}) });
  const maxCharges = chargeSources.reduce((sum, entry) => sum + entry.value, 0);
  const manualCharges = Number.isFinite(charges);
  const effectiveCharges = Math.max(0, manualCharges ? charges : maxCharges);

  // Duration: base × (1 + increased Duration incl. Skill Effect Duration) × additional Duration.
  const durationSources = [];
  let durationPercent = 0, additionalDurationFactor = 1;
  // Cooldown: base / ((1 + increased Cooldown Recovery Speed) × additional factors).
  const cooldownSources = [];
  let cooldownRecoveryPercent = 0, additionalCooldownRecoveryFactor = 1;
  let trigger = null;
  const sources = [];
  for (const support of supports) {
    const supportLevel = Math.max(1, Math.min(40, Number(support.effectiveLevel || support.level || 20)));
    const text = supportText(support);
    if (support.name === "Mass Effect") {
      const perCharge = leveledSupportValue("Mass Effect", /effect for the supported skill for every/i, supportLevel, 10 + supportLevel * .5);
      // Mass Effect counts the charges gained, never Aim's base charge (user decision 2026-12-03, src/max-charges.js; a manual Max Charges
      // input reads its count less the base too).
      const value = perCharge * Math.min(MASS_EFFECT_CHARGE_CAP, Math.max(0, effectiveCharges - AIM_BASE_MAX_CHARGES));
      sources.push({ source: "Support: Mass Effect", value, category: "Aim effect" });
    }
    if (support.name === "Well-Fought Battle") {
      const perStack = leveledSupportValue("Well-Fought Battle", /Effect every time it is cast/i, supportLevel, 5 + supportLevel * .25);
      const value = perStack * Math.max(0, Math.min(3, battleStacks));
      sources.push({ source: "Support: Well-Fought Battle", value, category: "Aim effect" });
    }
    if (support.name === "Extended Duration") {
      const value = leveledSupportValue("Extended Duration", /Duration for the supported skill/i, supportLevel, 12.5 + supportLevel * .5);
      durationPercent += value;
      durationSources.push({ source: "Support: Extended Duration", value, kind: "increased" });
    }
    if (/^Activation Medium:/.test(support.name)) {
      const duration = Number(text.match(/\+([\d.]+)% additional Duration/i)?.[1]) || 0;
      if (duration) { additionalDurationFactor *= 1 + duration / 100; durationSources.push({ source: `Support: ${support.name}`, value: duration, kind: "additional" }); }
    }
    for (const match of text.matchAll(/([+-][\d.]+)% (additional )?Cooldown Recovery Speed/gi)) {
      const value = Number(match[1]);
      if (match[2]) additionalCooldownRecoveryFactor *= 1 + value / 100;
      else cooldownRecoveryPercent += value;
      cooldownSources.push({ source: `Support: ${support.name}`, value, kind: match[2] ? "additional" : "increased" });
    }
    // Preparation: "If the skill is ready, triggers the skill once. If the skill is on
    // cooldown, triggers the skill once immediately after the cooldown ends."
    // The support's interval at its level (its progression column, as the other supports above: Lv1 9.9 s, Lv20 8 s). Its effects text carries
    // the Lv1 heading "every 9.9 s (Lv1:99/10) (Lv20:8)", which the pattern alone read at every level (bug B3, 2026-11-04; research/selena-
    // trauma-gap-2026-11-04.md §7). An Activation Medium's configured line keeps its rolled interval.
    const printed = Number(text.match(/Prepares (?:the supported skill )?every ([\d.]+) ?s/i)?.[1]);
    const prepares = support.name === "Preparation" && Number.isFinite(printed) ? leveledSupportValue("Preparation", /^Prepares the supported skill every/i, supportLevel, printed) : printed;
    if (Number.isFinite(prepares) && prepares > 0) trigger = { source: support.name, everySeconds: prepares, text: `${support.name.replace(/^Activation Medium: /, "")} every ${prepares} s` };
    // Activation Medium: Elite attempts to trigger while an Elite is within range; the
    // dummy is a Boss, and the player stands close (explicit radius at point blank, src/dummy-target.js).
    const elite = text.match(/Elite within ([\d.]+) ?m\. Interval: ([\d.]+) ?s/i);
    if (elite && explicitRadiusHolds(Number(elite[1]))) trigger = { source: support.name, everySeconds: Number(elite[2]), text: `Elite trigger every ${Number(elite[2])} s` };
  }
  // An item that casts Aim on its own clock ("Triggers Lv. 30 Aim while standing still. Interval: 1 s"; gear affix batch D): its interval,
  // capped by Aim's cooldown like an Activation Medium trigger (src/planner.js).
  // A record whose node-2320 cast has checkCD false (39246804: the boots', Illusory Chimera's) does not wait for Aim's cooldown
  // (`ignoresCooldown`; 6.6 T Chromatic Shot audit F4; open question item-trigger-check-cooldown): its interval alone sets the recast.
  if (!trigger && itemTrigger) trigger = { source: itemTrigger.source, everySeconds: itemTrigger.everySeconds, text: itemTrigger.ignoresCooldown ? `${itemTrigger.text} (checkCD false: no cooldown wait)` : itemTrigger.text, ...(itemTrigger.ignoresCooldown ? { ignoresCooldown: true } : {}) };
  // Build-wide lines: "+N% Skill Effect Duration" and "+N% Cooldown Recovery Speed". The sign is optional: reference data prints some talent
  // nodes without it (Lich (5,1) "1.5% Cooldown Recovery Speed", game talent 54060200 "+1.5%", 101010070 × 1.5 per rank), and the
  // other Cooldown Recovery readers (the recipe ledger, src/youga-ultimate-one.js) already count them (Youga combat audit 2026-10-27).
  for (const line of modifierTexts) {
    const text = normalizePercentageText(String(line.text || "")).trim();
    const multiplier = Number.isFinite(line.multiplier) ? line.multiplier : 1;
    const duration = text.match(/^([+-]?[\d.]+)% Skill Effect Duration$/i);
    if (duration) { const value = Number(duration[1]) * multiplier; durationPercent += value; durationSources.push({ source: line.source, value, kind: "increased" }); }
    // Steady Accumulation "Additional -30% Skill Effect Duration" (record 569597: attr 3402 mod 4 on tag 5100310; chunk 4, 2026-11-01).
    const additionalDuration = text.match(/^Additional ([+-]?[\d.]+)% Skill Effect Duration$/i);
    if (additionalDuration) { const value = Number(additionalDuration[1]) * multiplier; additionalDurationFactor *= 1 + value / 100; durationSources.push({ source: line.source, value, kind: "additional" }); }
    // "+50% Aiming Skill Duration." (game affix 62776572; residual batch): no catalog skill carries an "Aiming" tag, but Aim's
    // icon is UI_SkillIcon_Skill_Aiming (reference data catalog), so Aim is read as the Aiming Skill (provisional) and the line joins
    // its duration like "Skill Effect Duration".
    const aiming = text.match(/^([+-][\d.]+)% Aiming Skill Duration\.?$/i);
    if (aiming) { const value = Number(aiming[1]) * multiplier; durationPercent += value; durationSources.push({ source: line.source, value, kind: "increased", provisional: "Aim read as the Aiming Skill (its icon name)" }); }
    const recovery = text.match(/^([+-]?[\d.]+)% Cooldown Recovery Speed$/i);
    if (recovery) { const value = Number(recovery[1]) * multiplier; cooldownRecoveryPercent += value; cooldownSources.push({ source: line.source, value, kind: "increased" }); }
  }

  // The other "this skill" Effect clauses by their records (G5): mod 3 joins the increased sum, mod 4 is its own factor.
  const recordSources = [];
  for (const item of aimRecordEffectClauses(setup, conditions)) {
    if (!item.held) continue;
    const source = item.clause.source || "Support";
    if (item.write.mod === 4) recordSources.push({ source, value: item.value, category: "Aim effect (additional)", additional: true, record: Number(item.clause.game?.id) || null });
    else recordSources.push({ source, value: item.value, category: "Aim effect", record: Number(item.clause.game?.id) || null });
  }
  // "+X% additional Empower Skill (and Defensive Skill) Effect" (Storm's Command's -99%, game affix 12665181 attr 3401 additional on
  // Empower-tagged effects; core audit B8): Aim is an Empower Skill, so its damage bonus takes it; its -16% Attack and Cast Speed
  // "is not affected by the effects of Empower Skills" (skill text) and stays.
  // Slice 2.16c (aimEffectAt below): the three producers as stat pool layers, reduced as this site always reduced them.
  const effect = aimEffectAt(statReader, sources, recordSources, empowerAdditionalLines(modifierTexts));
  const { effectPercent, ownAdditionalFactor, empowerAdditional } = effect;
  // Oracle (§3.15): Aim's Effect (attr 3401 queried with buff 10320's tags) against the record view: the character's additional Empower Effect
  // lines are lines; the supports' readings (Mass Effect, Well-Fought Battle by name, the others by their records) are not (model entries).
  statPool?.observe("effect", "aimEffect", effectPercent, { list: modifierTexts, query: { mine: AIM_BUFF_TAGS }, mods: [3, 4], entries: [...effect.sources.map((item) => ({ source: item.source, text: item.category, value: item.value, mod: item.additional ? 4 : 3, model: true })), ...empowerAdditional.sources.map((item) => ({ ...item, mod: 4 }))], note: "Aim's Effect: its supports' readings and the additional Empower Effect lines" });
  const damagePercent = base * (1 + effectPercent / 100) * ownAdditionalFactor * empowerAdditional.factor;
  const durationSeconds = baseDurationSeconds * Math.max(0, 1 + durationPercent / 100) * additionalDurationFactor;
  const cooldownSeconds = baseCooldownSeconds / Math.max(1e-9, (1 + cooldownRecoveryPercent / 100) * additionalCooldownRecoveryFactor);
  // A trigger fires at most once per cooldown; one slower than the cooldown sets the cadence.
  // Without a trigger, the best case is a manual recast the moment the cooldown ends.
  // Extra charges do not change the sustained rate: they recharge one per cooldown.
  const recastSeconds = trigger ? (trigger.ignoresCooldown ? trigger.everySeconds : Math.max(cooldownSeconds, trigger.everySeconds)) : cooldownSeconds;
  const derivedUptimePercent = Math.min(100, durationSeconds / recastSeconds * 100);
  const manualUptime = Number.isFinite(uptimePercent) && uptimePercent !== AIM_UPTIME_AUTO_SENTINEL;
  const resolvedUptimePercent = manualUptime ? Math.max(0, Math.min(100, uptimePercent)) : derivedUptimePercent;
  const recastText = trigger ? (trigger.ignoresCooldown ? trigger.text : `${trigger.text}, else at cooldown end`) : "manual recast at cooldown end";
  const comparison = durationSeconds >= recastSeconds ? "≥" : "<";
  const derivedLabel = `Aim uptime ${round(derivedUptimePercent)}% (duration ${round(durationSeconds)} s ${comparison} recast ${round(recastSeconds)} s; ${recastText})`;
  const uptimeLabel = manualUptime ? `Aim uptime ${round(resolvedUptimePercent)}% (manual override; derived ${round(derivedUptimePercent)}%)` : derivedLabel;
  const uptime = resolvedUptimePercent / 100;
  // The game's Aim on/off panel scales hit and Ignite damage once each. The
  // Damage and Ailment Damage lines target different damage types, not two
  // multipliers on the same Ignite packet.
  return {
    active: true, level, baseDamagePercent: base, effectPercent, empowerAdditionalFactor: empowerAdditional.factor, empowerAdditionalSources: empowerAdditional.sources, damagePercent, ailmentDamagePercent: damagePercent,
    averageDamagePercent: damagePercent * uptime, averageAilmentDamagePercent: damagePercent * uptime,
    castSpeedPercent: -16, averageCastSpeedPercent: -16 * uptime,
    durationSeconds, cooldownSeconds, recastSeconds, trigger, durationSources, cooldownSources,
    uptimePercent: resolvedUptimePercent, derivedUptimePercent, uptimeSource: manualUptime ? "manual" : "derived", uptimeLabel,
    sources: effect.sources, maxCharges, chargeSources, charges: effectiveCharges, chargesSource: manualCharges ? "manual" : "derived",
    battleStacks: Math.max(0, Math.min(3, battleStacks))
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aim's Effect from the stat pool (unification step 2, slice 2.16c; src/stat-pool.js statAt through the pool object). Its producers are stat pool
// layers: "aimSupport" (Mass Effect's per-Charge and Well-Fought Battle's per-stack readings, by name), "aimRecord" (the other supports' "this
// skill" 3401 clauses by their records: increased, or their own factor) and "empowerAdditional" (the character's "+X% additional Empower Skill
// Effect" lines); the reduction is the one calculateAim always ran: the increased sum, the records' additional product, the Empower lines'
// product.
function aimEffectFrom(supportSources, recordSources, empowerSources) {
  const sources = [...supportSources, ...recordSources];
  let ownAdditionalFactor = 1;
  for (const item of recordSources) if (item.additional) ownAdditionalFactor *= Math.max(0, 1 + item.value / 100);
  const effectPercent = sources.filter((entry) => !entry.additional).reduce((sum, entry) => sum + entry.value, 0);
  return { sources, effectPercent, ownAdditionalFactor, empowerAdditional: { factor: empowerSources.reduce((product, item) => product * Math.max(0, 1 + item.value / 100), 1), sources: empowerSources } };
}
const aimReadings = (support, record, empower) => [...support.map((item) => ({ line: { source: item.source ?? null, text: item.category ?? null }, entry: { layer: "aimSupport", value: item.value } })),
  ...record.map((item) => ({ line: { source: item.source ?? null, text: item.category ?? null }, entry: { layer: "aimRecord", value: item.value, additional: Boolean(item.additional), record: item.record ?? null } })),
  ...empower.map((item) => ({ line: { source: item.source ?? null, text: item.text ?? null }, entry: { layer: "empowerAdditional", value: item.value } }))];
function aimEffectAt(pool, supportSources, recordSources, empowerAdditional) {
  const legacy = () => { const out = aimEffectFrom(supportSources, recordSources, empowerAdditional.sources); return { ...out, empowerAdditional }; };
  if (!pool?.statAt) return legacy();
  pool.register("effect", "aimSupport", [...supportSources], { key: "aimEffect" });
  pool.register("effect", "aimRecord", [...recordSources], { key: "aimEffect" });
  pool.register("effect", "empowerAdditional", [...empowerAdditional.sources], { key: "aimEffect" });
  return pool.statAt("effect", "aimEffect", {
    legacy,
    pooled: () => {
      const read = (layer) => pool.read("effect", { layers: [layer], key: "aimEffect" }).items;
      const support = read("aimSupport"), record = read("aimRecord"), empower = read("empowerAdditional");
      return { value: aimEffectFrom(support, record, empower), readings: aimReadings(support, record, empower) };
    }
  });
}

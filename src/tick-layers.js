// General time-varying layers for the tick engine (chunk 15 of research/master-validation-checklist-2026-10-31.md, 2026-11-01;
// research/timing-chunk15-2026-11-01.md). Read-only and pure, like src/tick-ledger.js: it rewrites nothing in the planner and re-derives
// no damage value. Sessions 2 and 3 wrote these layers for one build (src/tick-youga-layers.js); this module is the same take-out,
// modifier and steady-amount pattern over every hit on the loop, keyed on the planner's own models (planner.aim, planner.blessings,
// planner.periodicBurst, planner.follower, planner.mark, lineEffects' conditions and timed effects), not on one fixture's sources.
//
// The rule for every layer: a ledger line is taken out of the static product at the value the planner holds, and goes back as a modifier
// at its full value while its buff or window is on. So modifier.steadyAmount gives back the planner's exact hit and use time, and any
// difference in a run comes from time alone. A line the planner holds as a timed effect (src/timed-effects.js: the recount's own series)
// reaches a hit as one `timed` modifier, divided by the effects a live layer carries itself, so nothing is counted twice.
//
// Timers come from the game files where the note says so (recipes in src/data/game/affix-recipes.generated.js, config_char_buff, the
// manual); provisional readings are named in `assumptions` and in the open questions tick-*.
import { partFactorAt, sourceFactorAt, scheduleLevelAt, sustainedLevel } from "./timed-effects.js";
import { enemyBuffSet, playerBuffSet } from "./unit-buff-set.js";
import { plainUseKind } from "./tick-plain-skills.js";
import { blessingDurationSeconds } from "./blessing-layers.js";
import { incisiveLayer } from "./tick-trigger-main.js";
// Your buffs from your unit buff set (W9 step 2, planner.playerBuffs): the Blessings' entries in the Blessing model's shape (name "Focus",
// stacks, maxStacks, gainSources, consumptionCycle …), and Aim's and Periodic Burst's series (the planner's own model objects); the
// planner's fields with TLI_BUFF_SET=off.
const ownBlessingEntries = (planner) => { const own = playerBuffSet(planner); return own?.staged("blessing") ? own.blessings().map((entry) => ({ ...entry, name: entry.label })) : planner.blessings?.entries || []; };
const ownSeries = (planner, name, old) => { const own = playerBuffSet(planner); return own?.staged("timed") ? own.seriesOf(name) : old; };

export const TICKS_PER_SECOND = 30;
export const RECENT_SECONDS = 4; // game hyperlink 103; the client's 120-frame window
// Default durations (config_char_buff column holding the manual's 10 s for Blessings; recipes pass duration -2, "the record's default").
export const SPELL_AGGRESSION_SECONDS = 10, FRAIL_SECONDS = 10;
// A Blessing lasts 10 s (manual 1002010120 / 1002010220 / 1002010320, Tenacity / Agility / Focus). Each gain is a layer on its own timer: it adds
// one layer with its full duration and refreshes nothing, the oldest layer goes at the cap, and the Blessing ends with its newest layer (SS14
// client, the layer add 0x141d02810 and the layer timer pass 0x141d15bc0; user decision 2026-11-04, research/oq-blessing-refresh-2026-11-04.md;
// it replaces the manual's "every gain refreshes all stacks"; open question blessing-layer-timers). Every Blessing buff effect is `layered`.
export const BASE_BLESSING_SECONDS = 10;
// Ailments on the dummy: Frostbite's initial 1.5 s (manual), Numbed's default 2 s with each stack on its own timer (keyword 762),
// Ignite and Trauma 4 s (src/ailment-model.js). Frozen follows Frostbite (manual: "Freeze ends when Frostbite ends").
export const AILMENT_SECONDS = Object.freeze({ Frostbite: 1.5, Frozen: 1.5, Numbed: 2, Ignite: 4, Trauma: 4 });

/** The general layers, in report order; the Youga program adds its own (src/tick-youga-layers.js TICK_LAYERS). */
export const GENERAL_LAYERS = Object.freeze([
  { key: "aim", label: "Aim" },
  { key: "castsRecently", label: "Casts in the last 4 s" },
  { key: "spellAggression", label: "Spell Aggression" },
  { key: "periodicBurst", label: "Periodic Burst" },
  { key: "blessings", label: "Blessing stacks" },
  { key: "followerCasts", label: "Follower casts" },
  { key: "followerActor", label: "Follower as one actor" },
  { key: "tidewell", label: "Tidewell: Spell Double Damage" },
  { key: "paralysis", label: "Coercion's Paralysis" },
  { key: "frail", label: "Frail" },
  { key: "frostbite", label: "Frostbite and Frozen" },
  { key: "numbed", label: "Numbed" },
  { key: "curse", label: "Curse" },
  { key: "ailmentTypes", label: "Ailment types on the dummy" },
  { key: "mark", label: "Mark" },
  { key: "penetrationStacks", label: "Penetration stacks" },
  { key: "trueFlame", label: "True Flame Immolation's Blessing cycle" },
  { key: "othersIgnite", label: "Another unit's Ignite (the not-Ignited chance)" },
  { key: "afflictionFire", label: "True Flame and Magmaskull's Affliction hit lines" },
  { key: "ignitedPenetration", label: "Fire Penetration against Ignited enemies (your Fire skills; on the beam path the other skills)" },
  { key: "ignitedInfiltration", label: "Fire Infiltration from your Fire damage to the Ignited dummy (record 885067264: the beam path's copy on your other Fire skills, or the copy off the beam path)" },
  { key: "incisive", label: "Incisive (Vendetta's casts)" },
  { key: "consumedRecently", label: "Resource consumed recently (from 0)" },
  { key: "timed", label: "Timed effects (the recount's series)" }
]);

// Which session-1 group of averagedLayers a live layer empties of its Cast Speed lines.
const RATE_GROUPS = Object.freeze({ aim: "aim", spellAggression: "spellAggression", periodicBurst: "periodicBurst", blessings: "blessings" });
// The timed effects (src/combat-states.js ids) a live layer carries itself, so the recount's series drops them on that hit.
const TIMED_IDS = Object.freeze({ numbed: ["numbed"], paralysis: ["chanceParalysis"] });

const lineKey = (line) => `${line.source}\u0000${line.text}`;
const inList = (list, line) => (list || []).some((item) => item.source === line.source && item.text === line.text);
const sumValues = (lines) => lines.reduce((sum, line) => sum + line.value, 0);
const FRAME_SECONDS = 1 / TICKS_PER_SECOND;

// Every ledger line of one hit, tagged with its pool, in the order of src/tick-ledger.js layerLines.
function ledgerLines(hit) {
  const ledger = hit.ledger || {};
  return [["increased", ledger.increased], ["additional", ledger.additional], ["additional", ledger.combatAdditional], ["taken", ledger.taken]]
    .flatMap(([layer, lines]) => (lines || []).map((line) => ({ layer, source: line.source, text: line.text, value: line.value })));
}

export const prepareEvery = (planner, skill) => {
  const setup = (planner.activation?.setups || []).find((item) => item.name === skill && item.enabled !== false);
  const support = (setup?.supports || []).find((item) => item.enabled !== false && item.name === "Activation Medium: Preparation");
  const configured = (support?.effects || []).find((text) => /^Configured T\d affix:/.test(text)) || "";
  return Number((String(configured).match(/Prepares the supported skill every ([\d.]+) ?s/) || [])[1]) || null;
};

// Own entries in a 4 s window at the planner's rate, for a build whose stacks were built before engaging (oldest first, ticks ≤ 0).
export const seedWindow = (usesPerSecond) => {
  const count = Math.floor(usesPerSecond * RECENT_SECONDS), spacing = TICKS_PER_SECOND / usesPerSecond;
  return Array.from({ length: count }, (_, index) => ({ frame: -(count - 1 - index) * spacing, value: 1 }));
};

// A Spell hit: the profile's tags, else its speed type (attacks run on Attack Speed).
const isSpell = (hit) => Array.isArray(hit.profile?.tags) ? hit.profile.tags.includes("Spell") : hit.rate?.speedType !== "attack-speed";
const dealsType = (target, type) => target.parts.some((part) => part.type === type);

/**
 * The build-level context: every hit on the loop is a target, each with its own parts, crit, modifiers and events; the speeds, triggers,
 * periodics, collectors, initial buffs and follower actions are shared.
 * @param {object} planner calculatePlanner's result (read only)
 * @param {object} options { live: layer keys, layers: [{ key, label }] (the labels the report uses), numbedStacks, followerOrder }
 */
export function createLayerContext(planner, options) {
  const additionalPercents = planner.lineEffects?.castSpeed?.additionalPercents || [];
  const additional = additionalPercents.reduce((factor, value) => factor * (1 + value / 100), 1);
  const cooldownLines = planner.aim?.cooldownSources || [];
  const ctx = {
    planner, options, live: new Set(options.live || []), labels: new Map((options.layers || GENERAL_LAYERS).map((layer) => [layer.key, layer.label])),
    prebuilt: planner.conditions?.prebuiltSelfBuffs !== false,
    castAdditional: additional,
    targets: [],
    speeds: {
      // Cooldown Recovery Speed, build-wide: (1 + Σ increased) × Π additional, split so a live layer can be taken out of either side.
      cooldown: { increasedPercent: sumValues(cooldownLines.filter((line) => line.kind !== "additional")), additionalFactor: cooldownLines.filter((line) => line.kind === "additional").reduce((factor, line) => factor * (1 + line.value / 100), 1), modifiers: [] }
    },
    actions: [], triggers: [], periodics: [], collectors: [], initialBuffs: [], followerEvents: new Map(), followerCastEvents: new Map(), samplers: [],
    paths: {}, report: new Map(), assumptions: [], once: new Set(),
    // The trigger bus (src/trigger-bus.js, W10): null on the layers. Its listeners replace the layers' event-driven holds they own.
    bus: options.bus ?? null
  };
  ctx.isLive = (key) => ctx.live.has(key);
  ctx.reported = (key) => {
    if (!ctx.report.has(key)) ctx.report.set(key, { key, label: ctx.labels.get(key) ?? key, lines: [], events: "" });
    return ctx.report.get(key);
  };
  ctx.first = (key) => { if (ctx.once.has(key)) return false; ctx.once.add(key); return true; };
  ctx.addSpeed = (speedKey, layerKey, line, modifier) => {
    const target = ctx.speeds[speedKey];
    if (!target) return;
    if (modifier.layer === "increased") target.increasedPercent -= modifier.steadyAmount;
    else target.additionalFactor /= 1 + modifier.steadyAmount / 100;
    target.modifiers.push({ source: line.source, text: line.text, ...modifier });
    ctx.reported(layerKey).lines.push({ layer: "rate", source: line.source, text: line.text, value: modifier.steadyAmount });
  };
  return ctx;
}

/**
 * One hit on the loop. `speedKey` names its live Cast Speed ("cast" on the Youga Core, else cast:<hit key>); attacks run on Attack Speed,
 * which no layer models yet, so they get no speed of their own (held, listed by generalHeldLayers).
 */
export function addTarget(ctx, hit, path, { speedKey = `cast:${hit.key}`, core = false } = {}) {
  const lines = ledgerLines(hit), claimed = new Map();
  const speedFactor = hit.rate.speedFactor;
  const attack = hit.rate.speedType === "attack-speed", castSpeed = !attack && speedFactor > 0;
  // An attack skill's live Attack Speed (chunk 15 session 3): the planner's attackSpeed sources split into the increased pool and the rest
  // (additional lines, the supports' factor, the skill's own line), so Aim, Periodic Burst and Agility Blessing can be taken out of either side.
  const attackSources = attack && speedFactor > 0 && Array.isArray(hit.rate.attackSpeed?.sources) ? hit.rate.attackSpeed.sources : null;
  const attackIncreased = attackSources ? attackSources.filter((line) => !line.additional).reduce((sum, line) => sum + (Number(line.value) || 0), 0) : 0;
  const attackKey = attack ? `attack:${hit.key}` : null;
  const target = {
    hit, path, core, speedKey: castSpeed ? speedKey : attackSources ? attackKey : null, speedKind: attackSources ? "attack" : castSpeed ? "cast" : null, attackSources, timedIds: new Set(),
    parts: path.parts.map((part) => ({ ...part })), crit: null, doubleDamage: null, modifiers: [], onUse: [], onHit: [], after: [], rateGroups: new Set()
  };
  if (castSpeed) ctx.speeds[speedKey] = { increasedPercent: (speedFactor / ctx.castAdditional - 1) * 100, additionalFactor: ctx.castAdditional, modifiers: [] };
  else if (attackSources) ctx.speeds[attackKey] = { increasedPercent: attackIncreased, additionalFactor: speedFactor / (1 + attackIncreased / 100), modifiers: [] };
  const componentOf = (part) => hit.components[Number(String(part.key).split("#")[1])];
  target.componentOf = componentOf;
  // Crit and Double Damage stay in the static product unless a layer needs them out. The crit factor must reproduce the planner's first.
  const crit = hit.crit;
  if (crit && !crit.critStates && Number.isFinite(crit.combatDamagePercent)) {
    const critFactor = 1 + (crit.chancePercent / 100) * (crit.combatDamagePercent / 100 * (crit.critOnlyFactor ?? 1) - 1);
    if (Math.abs(critFactor / crit.factor - 1) < 1e-9) {
      target.crit = { chancePercent: crit.chancePercent, damagePercent: crit.combatDamagePercent, onlyFactor: crit.critOnlyFactor ?? 1 };
      for (const part of target.parts) part.base /= crit.factor;
    }
  }
  // Take a line out of the static product, at the value the planner holds.
  target.takeOut = (line) => {
    const holders = [];
    for (const part of target.parts) {
      const component = componentOf(part);
      if (!component) continue;
      if (line.layer === "increased") { if (inList(component.increased, line)) { part.increasedPercent -= line.value; holders.push(part); } }
      else if (line.layer === "taken") { if (inList(component.taken, line)) { part.base /= 1 + line.value / 100; holders.push(part); } }
      else if (inList(component.additional, line) || inList(component.combatAdditional, line)) { part.additionalFactor /= 1 + line.value / 100; holders.push(part); }
    }
    return holders.length === target.parts.length ? undefined : [...new Set(holders.map((part) => part.type))];
  };
  // Claim the unclaimed lines that match, take them out and name them under the layer.
  target.claim = (key, test) => {
    const found = lines.filter((line) => !claimed.has(line) && test(line));
    for (const line of found) { claimed.set(line, key); ctx.reported(key).lines.push({ ...line }); }
    return found.map((line) => ({ ...line, types: target.takeOut(line), liveKey: key }));
  };
  target.claimPattern = (key, pattern) => target.claim(key, (line) => pattern.test(`${line.source} ${line.text}`));
  target.addModifier = (line, modifier) => target.modifiers.push({ source: line.source, text: line.text, layer: "additional", liveKey: line.liveKey, ...(line.types ? { types: line.types } : {}), ...modifier });
  target.addSpeed = (layerKey, line, modifier) => { if (target.speedKey) { ctx.addSpeed(target.speedKey, layerKey, line, modifier); target.rateGroups.add(RATE_GROUPS[layerKey] ?? layerKey); } };
  target.claimedKeys = () => new Set([...claimed.keys()].map(lineKey));
  ctx.targets.push(target);
  return target;
}

// ---------------------------------------------------------------------------------------------
// One builder per layer. Each takes its lines out of every target, and adds the events that switch them on, once.

export function aimLayer(ctx) {
  const aim = ownSeries(ctx.planner, "Aim", ctx.planner.aim);
  if (!ctx.isLive("aim") || !aim?.active) return;
  let any = false;
  for (const target of ctx.targets) {
    for (const line of target.claimPattern("aim", /^Aim\b/)) {
      // A while-active line is held at Aim's average: its full value is planner.aim.damagePercent.
      const full = /while active/.test(line.text) ? aim.damagePercent : line.value;
      target.addModifier(line, { buff: "aim", layer: line.layer === "increased" ? "increased" : "additional", percent: full, steadyAmount: line.value });
      any = true;
    }
    if (target.speedKey) { target.addSpeed("aim", { source: "Aim", text: `${aim.castSpeedPercent}% Attack and Cast Speed while active` }, { buff: "aim", layer: "increased", percent: aim.castSpeedPercent, steadyAmount: aim.averageCastSpeedPercent }); any = true; }
  }
  if (!any || !ctx.first("aim")) return;
  const speedDivisor = (1 + ctx.speeds.cooldown.increasedPercent / 100) * ctx.speeds.cooldown.additionalFactor;
  // Cooldown Recovery Speed is left in speeds.cooldown, so baseSeconds is Aim's own cooldown; one recharge timer for its Max Charges.
  ctx.triggers.push({
    key: "aim", actor: "player", label: `Aim (${aim.trigger?.text || "on cooldown"})`, intervalSeconds: aim.trigger?.everySeconds ?? FRAME_SECONDS,
    // An item cast with checkCD false (record 39246804; src/aim-model.js `ignoresCooldown`) spends no charge and waits for no cooldown.
    ...(aim.trigger?.ignoresCooldown ? {} : { cooldown: { baseSeconds: aim.cooldownSeconds * speedDivisor, speedFactor: { speed: "cooldown" }, maxCharges: aim.maxCharges } }),
    effects: [{ kind: "buff", buff: "aim", seconds: aim.durationSeconds }]
  });
  ctx.reported("aim").events = aim.trigger?.ignoresCooldown
    ? `${aim.trigger.text}: cast at the first check, then every ${aim.trigger.everySeconds} s (no cooldown wait); ${aim.durationSeconds} s buff`
    : `Preparation (node 253 + node 206): cast at the first check, then every ${aim.trigger?.everySeconds ?? "cooldown"} s when a charge is ready; ${aim.maxCharges} charges, one recharge timer, ${aim.durationSeconds} s buff`;
}

export function swiftBoltLayer(ctx) {
  if (!ctx.isLive("castsRecently")) return;
  for (const target of ctx.targets) {
    const line = target.claimPattern("castsRecently", /each time it was cast recently/)[0];
    if (!line) continue;
    const match = line.text.match(/^\+([\d.]+)% additional damage .*?up to (\d+) time/);
    if (!match) continue;
    const per = Number(match[1]), cap = per * Number(match[2]), collector = target.core ? "swiftBolt" : `castsRecently:${target.hit.key}`;
    target.addModifier(line, { collector, perStack: true, percent: per, capPercent: cap, steadyAmount: line.value });
    ctx.collectors.push({ key: collector, windowSeconds: RECENT_SECONDS, ...(ctx.prebuilt ? { seed: seedWindow(target.hit.rate.usesPerSecond) } : {}) });
    target.onUse.push({ kind: "collect", collector });
    ctx.reported("castsRecently").events = `one entry per use (game recipe 277886048; triggered casts counted, provisional), read for 120 ticks, up to ${match[2]}`;
  }
}

export function spellAggressionLayer(ctx) {
  if (!ctx.isLive("spellAggression")) return;
  const rate = (ctx.planner.lineEffects?.castSpeed?.sources || []).find((line) => /^Spell Aggression/.test(line.source));
  let any = false;
  for (const target of ctx.targets) {
    for (const line of target.claimPattern("spellAggression", /^Spell Aggression/)) { target.addModifier(line, { buff: "spellAggression", percent: line.value, steadyAmount: line.value }); any = true; }
    if (rate && target.speedKey && target.speedKind === "cast") { target.addSpeed("spellAggression", rate, { buff: "spellAggression", layer: "additional", percent: rate.value, steadyAmount: rate.value }); any = true; }
    // Game recipe 174779504: every Spell cast renews buff 3421.
    if (isSpell(target.hit)) target.onUse.push({ kind: "buff", buff: "spellAggression", seconds: SPELL_AGGRESSION_SECONDS });
  }
  if (!any) { for (const target of ctx.targets) target.onUse = target.onUse.filter((effect) => effect.buff !== "spellAggression"); return; }
  if (ctx.prebuilt && ctx.first("spellAggression")) ctx.initialBuffs.push({ buff: "spellAggression", seconds: SPELL_AGGRESSION_SECONDS });
  ctx.reported("spellAggression").events = `every Spell cast renews it (game recipe 174779504, buff 3421, ${SPELL_AGGRESSION_SECONDS} s)${ctx.prebuilt ? "; held at engagement (prebuilt)" : ""}`;
}

export function periodicBurstLayer(ctx) {
  const burst = ownSeries(ctx.planner, "Periodic Burst", ctx.planner.periodicBurst);
  const entry = burst?.entries?.find((item) => item.active), line = burst?.lines?.[0];
  if (!ctx.isLive("periodicBurst") || !entry || !line) return;
  const full = Number((String(line.source).match(/\+([\d.]+)% ×/) || [])[1]) || entry.value / entry.uptime;
  let any = false;
  for (const target of ctx.targets) if (target.speedKey) { target.addSpeed("periodicBurst", { source: line.source, text: line.text }, { buff: "periodicBurst", layer: "increased", percent: full, steadyAmount: entry.value }); any = true; }
  if (!any || !ctx.first("periodicBurst")) return;
  // The Mobility skill is used constantly (user rule 2026-10-14): a stack every max(6 s, its cooldown), from t = 0. Recipe 651295 is a Wait
  // node, not node 206; the planner's period holds (provisional, as the planner's).
  ctx.periodics.push({ key: "periodicBurst", actor: "player", label: entry.skill, intervalSeconds: entry.periodSeconds, effects: [{ kind: "buff", buff: "periodicBurst", seconds: entry.durationSeconds }] });
  ctx.reported("periodicBurst").events = `+${full}% for ${entry.durationSeconds} s every ${entry.periodSeconds} s from t = 0`;
}

export const blessingSeconds = (planner, name) => blessingDurationSeconds(planner.modifierTexts || [], name);

/**
 * A Blessing the build gains only from the dummy (user decisions 2026-11-02): when Reaping ("Gains 1 stack(s) of Focus Blessing when Reaping"), on
 * hit, on Critical Strike or on Non-Critical Strikes (Youga's Agility on crit, Grace Boots' Focus). The dummy starts clean, so `prebuiltSelfBuffs`
 * does not hold it: it starts at 0 at engagement and builds from those events. A gain that needs no target (a timer, a skill use, moving) keeps the
 * pre-built reading for the whole Blessing. Returns the gains ({ reap, hits: [{ when: "hit" | "crit" | "nonCrit", chance, stacks }] }), or null.
 */
export const onTargetBlessing = (entry) => {
  if (!entry || entry.consumptionCycle) return null;
  const gains = (entry.gainSources || []).filter((item) => item.available !== false);
  const kindOf = (text) => /\bwhen Reaping\b/i.test(text) ? "reap" : /\bNon-Critical Strikes?\b/i.test(text) ? "nonCrit" : /\bon Critical Strike\b/i.test(text) ? "crit" : /\bon hit\b/i.test(text) ? "hit" : DAMAGE_GAIN.test(text) ? "damage" : null;
  const read = gains.map((item) => ({ text: String(item.text || ""), kind: kindOf(String(item.text || "")) }));
  if (!read.length || read.some((item) => !item.kind)) return null;
  const hits = read.filter((item) => item.kind !== "reap").map(({ text, kind }) => {
    const states = targetStatesOf(text), interval = Number((text.match(/\bInterval: ?(\d+(?:\.\d+)?) ?s\b/i) || [])[1]);
    return { when: kind, chance: Math.min(1, (Number((text.match(/(\d+(?:\.\d+)?) ?% chance/i) || [])[1]) || 100) / 100), stacks: Number((text.match(/(\d+) stacks?(?:\(s\))? of/i) || [])[1]) || 1,
      ...(states ? { states } : {}), ...(interval > 0 ? { intervalSeconds: interval } : {}) };
  });
  return { reap: read.some((item) => item.kind === "reap"), hits };
};
// A gain on dealing damage to the dummy, or on hitting it (game records 424329 and 2793789: trigger 1000030, your hits and your DoT's damage; 2359509:
// trigger 1000033, your hits): it needs the dummy, so it builds from 0 like the "on hit" gains (user decision 2026-11-02). On the layers it lands
// on the loop's hits (src/blessing-model.js gainCondition reads the same wordings).
const DAMAGE_GAIN = /\b(?:upon|when) (?:dealing|inflicting) damage\b|\bwhen hitting an? enem/i;
// The dummy state a gain needs, from its record's trigger tags on the other unit ("others": 424329 on 4000112 Frostbitten, 2793789 on 4000130
// Ignited, 2359509 on 4000570 the Elemental Ailment group: Ignite, Frostbite, Freeze, Numbed, game keyword 101; 4000580 any Ailment adds Trauma
// and Wilt), read from the same wordings as src/blessing-model.js: the ailment types of which one must be held, or null.
const TARGET_STATE_WORD = /\b(?:to|against) (?:an? )?(Ignited|Frostbitten|Frozen|Numbed|Traumatized|Wilted|Withered|Shocked) enem(?:y|ies)\b/i;
const TARGET_STATE_GROUP = /\ban? enem(?:y|ies) (?:with|affected by) (Elemental )?Ailments?\b/i;
const TARGET_STATE_TYPES = Object.freeze({ ignited: "Ignite", frostbitten: "Frostbite", frozen: "Frozen", numbed: "Numbed", traumatized: "Trauma", wilted: "Wilt", withered: "Wilt", shocked: "Shock" });
const ELEMENTAL_STATE_TYPES = ["Ignite", "Frostbite", "Frozen", "Numbed"];
function targetStatesOf(text) {
  const word = String(text).match(TARGET_STATE_WORD);
  if (word) return [TARGET_STATE_TYPES[word[1].toLowerCase()]];
  const group = String(text).match(TARGET_STATE_GROUP);
  return group ? (group[1] ? ELEMENTAL_STATE_TYPES : [...ELEMENTAL_STATE_TYPES, "Trauma", "Wilt"]) : null;
}
/** The texts of onTargetBlessing's hit gains, in its order (the trigger bus matches a gain it owns by its text). */
const onTargetHitTexts = (entry) => (entry?.gainSources || []).filter((item) => item.available !== false).map((item) => String(item.text || "")).filter((text) => !/\bwhen Reaping\b/i.test(text));
/** The Reap case of onTargetBlessing (the 2026-11-02 Reap-only rule): a gain when Reaping, every other gain on the dummy too. */
export const reapOnlyBlessing = (entry) => Boolean(onTargetBlessing(entry)?.reap);

// An on-target Blessing's hit gains on every hit on the loop: one crit determination per hit group (game recipe 103010039 for Agility on crit, node
// 188 chance), at the gain's chance × the share of determinations that crit (or do not). Returns whether any gain landed on a hit. A gain the trigger
// bus owns (src/trigger-bus.js, its record on trigger 1000033) is the bus's: it fires there, from every hit of its event.
function placeHitGains(ctx, gains, buff, seconds, maxStacks, entry) {
  let placed = false;
  const texts = onTargetHitTexts(entry);
  const owned = (index) => Boolean(ctx.bus?.ownsBlessingGain(entry.name, texts[index]));
  if (gains.hits.some((gain, index) => owned(index)) && ctx.bus.placesBlessing(entry.name)) placed = true;
  // A gain gated on the dummy's state reads it on the loop (holdTargetStates), and its record's gate 206 (Interval) closes it after a gain.
  const gated = new Map(gains.hits.map((gain, index) => [index, gain.states && !owned(index) ? holdTargetStates(ctx, gain.states) : null]));
  for (const target of ctx.targets) {
    const crit = Math.max(0, Math.min(1, (target.hit.crit?.chancePercent ?? 0) / 100));
    gains.hits.forEach((gain, index) => {
      if (owned(index)) return;
      const share = gain.when === "crit" ? crit : gain.when === "nonCrit" ? 1 - crit : 1, state = gated.get(index);
      const probability = gain.chance * share * (state?.share ?? 1);
      if (!(probability > 0)) return;
      const key = gain.states || gain.intervalSeconds ? `${buff}Blessing:${gain.when}:${index}` : `${buff}Blessing:${gain.when}`;
      target.onHit.push({ kind: "chance", key, probability, ...(gain.intervalSeconds ? { gate: { fixedSeconds: gain.intervalSeconds } } : {}), ...(state?.keys?.length ? { requiresAny: state.keys } : {}), effects: [{ kind: "buff", buff, seconds, stacks: gain.stacks, maxStacks, layered: true }] });
      placed = true;
    });
  }
  // The states' own events after the gains: a hit's gain reads the state the earlier hits left (as a hit reads its own Frail only from the next).
  for (const state of gated.values()) for (const type of state?.inflict || []) addStateEvent(ctx, type);
  return placed;
}

// The dummy states a gated gain reads on the loop: each type the planner holds on the dummy, as the buff `ailment:<Type>` the per-type layer uses
// (ailmentTypeLayer), on each of its inflicting hits (the follower's casts when it inflicts it; addAilmentEvent). A type only your Minions keep is
// not on the loop: when only such types hold, the gain reads the planner's share of the largest instead of a gate. Returns { keys, inflict, share }
// (share null with a gate), or { keys: [], share: 0 } when the planner holds none of them (the Blessing model then leaves the gain unavailable).
function holdTargetStates(ctx, types) {
  const state = ctx.planner.lineEffects?.state || {}, buffs = enemyBuffSet(state);
  const held = types.filter((type) => buffs ? buffs.holds(type) : (state.enemyAilments || []).includes(type));
  const minionOnly = (type) => Boolean(ctx.bus?.ownsMinionAilment?.(type)) || (buffs ? buffs.heldOnlyBy(type, "minion", { stage: "model" }) : Object.prototype.hasOwnProperty.call(state.enemyAilmentUptime || {}, type));
  const onLoop = held.filter((type) => !minionOnly(type));
  if (onLoop.length) return { keys: onLoop.map((type) => `ailment:${type}`), inflict: onLoop, share: null };
  const shareOf = (type) => buffs ? buffs.share(type, { stage: "model" }) : Number(state.enemyAilmentUptime?.[type]) || 0;
  return { keys: [], inflict: [], share: held.length ? Math.max(...held.map(shareOf)) : 0 };
}
function addStateEvent(ctx, type) {
  ctx.targetStateEvents ??= new Set();
  if (ctx.targetStateEvents.has(type)) return;
  ctx.targetStateEvents.add(type);
  addAilmentEvent(ctx, type, { kind: "buff", buff: `ailment:${type}`, seconds: AILMENT_SECONDS[type] ?? 4 }, stateDealt(type));
}
const stateDealt = (type) => type === "Frostbite" || type === "Frozen" ? "Cold" : type === "Numbed" ? "Lightning" : null;

// R4 of research/remediation-held-buffs-2026-11-21.md (2026-11-22): a DoT ledger's copy of a line gated on a dummy state ("+X% additional damage
// against Frozen enemies", record 101010183, Frost Terra: Rime; "against Cursed" 648427; "against Ignited", "against Marked") is the attacker's
// additional damage (attr 5719 with the state on the other unit), which the DoT record reads once, at its build (SS14 client 0x141d48bc0 ->
// 0x141f89510 reads 5719 with the record's query and stores it, proven; the victim's states in that query inferred). So on the loop it is an
// attacker modifier fixed at each application that needs the state's buff then (src/tick-ailments.js dotPath). A layer registers a state only
// where it drives that state's buff on the loop (it placed the buff's events); a DoT copy of a state no layer drives keeps the planner's held value.
const DOT_STATE_WORDS = Object.freeze({
  frostbite: /\b(?:against|to) (?:Frozen|Frostbitten) enem(?:y|ies)\b/i,
  curse: /\b(?:against|to) Cursed enem(?:y|ies)\b/i,
  mark: /\b(?:against|to) Marked enem(?:y|ies)\b/i
});
const AILMENT_STATE_WORDS = Object.freeze({ Ignite: "Ignited", Trauma: "Traumatized", Wilt: "Wilted", Numbed: "Numbed", Shock: "Shocked" });
function driveDotState(ctx, liveKey, buff, pattern) {
  ctx.dotStateGates ??= [];
  if (!ctx.dotStateGates.some((gate) => gate.buff === buff)) ctx.dotStateGates.push({ liveKey, buff, pattern });
}
/** The DoT copies' states the layers drive (src/tick-ailments.js reads them): { liveKey, buff, pattern }. Called after every layer has run. */
export function dotStateGates(ctx) {
  // An ailment state a layer placed events for (ailmentTypeLayer, a gated Blessing gain's state).
  for (const type of ctx.targetStateEvents || []) if (AILMENT_STATE_WORDS[type]) driveDotState(ctx, "ailmentTypes", `ailment:${type}`, new RegExp(String.raw`\b(?:against|to) ${AILMENT_STATE_WORDS[type]} enem(?:y|ies)\b`, "i"));
  for (const type of ctx.ailmentTypeEvents || []) if (AILMENT_STATE_WORDS[type]) driveDotState(ctx, "ailmentTypes", `ailment:${type}`, new RegExp(String.raw`\b(?:against|to) ${AILMENT_STATE_WORDS[type]} enem(?:y|ies)\b`, "i"));
  return ctx.dotStateGates || [];
}

// A Blessing's own per-stack line (src/planner.js: "<Blessing> Blessing (blessing model)"). With Divine Grace (the base effect replaced by +4%
// additional damage per stack, src/blessing-model.js) the line is "<Blessing> Blessing (Divine Grace) (blessing model)": it reads the loop's stacks
// only when something on the loop keeps that Blessing up as in game (`kept`: a gain the layers place, its on-target gains building it, or the trigger
// bus renewing its use, Regain or Minion gains, W10 step 3c). Else it stays held at the planner's value: on the layers nothing renews a gain on a
// skill use, so claiming it there would show a lapse that does not happen in game (Erika's Focus and Agility, 10 s in).
const ownBlessingLine = (name, kept) => new RegExp(kept ? String.raw`^${name} Blessing (?:\(Divine Grace\) )?\(blessing model\)` : String.raw`^${name} Blessing \(blessing model\)`);
const busRenews = (ctx, name) => Boolean(ctx.bus?.owned?.useBlessings?.includes(name) || ctx.bus?.owned?.eventBlessings?.includes(name));
// A Blessing gained when using Mobility Skills (Bladerunner's "Gains a stack Agility Blessing when using Mobility Skills"): by the user rule of
// 2026-10-14 the gain is active whenever an enabled Mobility skill is on the board (the Blessing model makes it available only then), as the
// "after using Mobility Skills" lines are (held, nothing to time). So with the Blessing pre-built at engagement it stays held for the fight
// instead of lapsing after its duration with nothing on the layers renewing a use gain; the trigger bus renews it from the loop's uses instead.
const mobilityHeld = (ctx, entry, name) => (entry?.gainSources || []).some((item) => item.available !== false && /\bwhen using (?:a )?Mobility Skills?\b/i.test(String(item.text || ""))) && !busRenews(ctx, name);

export function blessingLayer(ctx) {
  if (!ctx.isLive("blessings")) return;
  const { planner } = ctx;
  const entries = ownBlessingEntries(planner);
  const focus = entries.find((entry) => entry.name === "Focus"), agility = entries.find((entry) => entry.name === "Agility");
  const perStackLines = (planner.lineEffects?.lines || []).filter((line) => line.status === "In calc" && ["blessingPerStack", "blessingActive"].includes(line.condition));
  const bodyOf = (line) => (line.bodies || []).map((body) => body.derivedText).filter(Boolean);
  let any = false;
  if (focus?.stacks > 0) {
    const seconds = blessingSeconds(planner, "Focus");
    const focusPeriodic = Number((String((focus.gainSources || []).find((item) => item.available !== false && /every ([\d.]+) ?s/.test(item.text))?.text).match(/every ([\d.]+) ?s/) || [])[1]) > 0;
    // A gain on each Spell Burst activation (record 816003904, trigger 1000303; src/blessing-model.js): it needs no target, so the Blessing is
    // pre-built at engagement and the loop renews it at the activations' rate (one gain per activation, Overload's included; user-confirmed
    // 2026-11-10), so the stacks do not lapse after the Blessing's duration.
    const burstGain = (focus.gainSources || []).find((item) => item.available !== false && Number(item.ratePerSecond) > 0 && /when consuming Spell Burst/i.test(String(item.text || "")));
    const focusKept = focusPeriodic || Boolean(burstGain) || Boolean(onTargetBlessing(focus)) || busRenews(ctx, "Focus");
    for (const target of ctx.targets) {
      for (const line of target.claimPattern("blessings", ownBlessingLine("Focus", focusKept))) { target.addModifier(line, { buff: "focus", perStack: true, percent: line.value / focus.stacks, steadyAmount: line.value }); any = true; }
      for (const source of perStackLines.filter((line) => /Focus Blessing/.test(line.text))) {
        for (const text of bodyOf(source)) {
          const lines = target.claim("blessings", (line) => line.source === source.source && line.text === text);
          for (const line of lines) { target.addModifier(line, source.condition === "blessingActive" ? { buff: "focus", layer: line.layer === "increased" ? "increased" : "additional", percent: line.value, steadyAmount: line.value } : { buff: "focus", perStack: true, layer: line.layer === "increased" ? "increased" : "additional", percent: line.value / focus.stacks, steadyAmount: line.value }); any = true; }
          // A Critical Strike Damage line sits in the crit sum, not the damage ledger.
          const crit = text.match(/^\+(\d+(?:\.\d+)?)% Critical Strike Damage$/);
          if (crit && !lines.length && target.crit) {
            const value = Number(crit[1]);
            target.crit.damagePercent -= value;
            target.modifiers.push({ source: source.source, text, buff: "focus", perStack: true, layer: "critDamage", liveKey: "blessings", percent: value / focus.stacks, steadyAmount: value });
            ctx.reported("blessings").lines.push({ layer: "crit", source: source.source, text, value });
            any = true;
          }
        }
      }
    }
    const gain = (focus.gainSources || []).find((item) => item.available !== false && /every ([\d.]+) ?s/.test(item.text));
    const every = Number((String(gain?.text).match(/every ([\d.]+) ?s/) || [])[1]);
    if (ctx.first("focusGain")) {
      // Game recipe 5583405 (Night Feather): while buff 12090 is up, 1 stack every P1 s (node 206, buff 380, its record's duration). A gain
      // tied to the Clockwork Core's Tangles waits for the Core; any other periodic gain runs from t = 0.
      const needsCore = ctx.targets.some((target) => target.core) && /Night Feather|Tangle|Clockwork/.test(`${gain?.source} ${gain?.text}`);
      if (burstGain) ctx.periodics.push({ key: "focusSpellBurstGain", actor: "player", label: burstGain.source, intervalSeconds: 1 / burstGain.ratePerSecond, effects: [{ kind: "buff", buff: "focus", seconds, stacks: Number((String(burstGain.text).match(/\b(\d+) stacks?(?:\(s\))?/i) || [])[1]) || 1, maxStacks: focus.maxStacks, layered: true }] });
      if (every > 0) ctx.periodics.push({ key: "focusGain", actor: "player", label: gain.source, intervalSeconds: every, ...(needsCore ? { requiresBuff: "coreActive" } : {}), effects: [{ kind: "buff", buff: "focus", seconds, stacks: 1, maxStacks: focus.maxStacks, layered: true }] });
      // A gain only from the dummy (onTargetBlessing) starts at 0: its hit gains go on the hits here, src/tick-ledger.js puts a Reap gain on the
      // Reaps on the loop, src/tick-ailments.js the stacks on the DoT paths.
      const gains = onTargetBlessing(focus);
      if (gains) { addTargetBlessing(ctx, { buff: "focus", name: "Focus", stacks: focus.stacks, seconds, gains, hitPlaced: placeHitGains(ctx, gains, "focus", seconds, focus.maxStacks, focus) }); any = true; }
      // A Blessing the trigger bus builds from its only gains, on Regains or your Minions' damage (W10 step 3c), starts at 0 as well.
      else if (ctx.prebuilt && !ctx.bus?.busBuildsBlessing?.("Focus")) ctx.initialBuffs.push(mobilityHeld(ctx, focus, "Focus") ? { buff: "focus", stacks: focus.stacks, seconds: Infinity, layered: true } : prebuiltBlessing("focus", focus, seconds, focus.layers?.reading === "periodic" ? every : 0));
    }
  }
  // Agility a Regain spends (node 623, W10 step 4a): the planner holds the cycle's average (src/consumption-procs.js regainAgilitySpend). The loop
  // runs the spend only when the trigger bus raises the Regains and holds the gate-184 row that spends it: then Agility runs from its own gains
  // (its stacks before the spend, which may average 0) and the bus's Regains take them. Otherwise nothing on the loop spends it: held at the planner's.
  const regainSpend = planner.lineEffects?.state?.consumption?.regainSpend;
  const spentOnRegain = Boolean(regainSpend?.active && agility);
  const busSpends = spentOnRegain && Boolean(ctx.bus?.spendsBlessing?.("agility"));
  if (spentOnRegain && !busSpends && ctx.first("agilityRegainSpend")) ctx.reported("blessings").lines.push({ layer: "held", source: "Agility Blessing (blessing model)", text: `held at the planner's ${agility.stacks} (Regains spend it; nothing on the loop spends it without the trigger bus's Regains)`, value: agility.stacks });
  if ((agility?.stacks > 0 && !spentOnRegain) || (busSpends && (agility.heldBeforeConsumption ?? agility.stacks) > 0)) {
    const seconds = blessingSeconds(planner, "Agility");
    const speedPer = agility.stacks > 0 ? agility.attackAndCastSpeedPercent / agility.stacks : 0;
    const gains = onTargetBlessing(agility);
    const gain = (agility.gainSources || []).find((item) => /(\d+(?:\.\d+)?)% chance to gain Agility Blessing on Critical Strike/i.test(item.text));
    const chance = Number((String(gain?.text).match(/(\d+(?:\.\d+)?)% chance/) || [])[1]) / 100;
    const agilityKept = Boolean(gains) || chance > 0 || busRenews(ctx, "Agility");
    for (const target of ctx.targets) {
      // (A Regain spend can leave the planner's average at 0: no per-stack value to read then, and the lines hold 0.)
      if (agility.stacks > 0) for (const line of target.claimPattern("blessings", ownBlessingLine("Agility", agilityKept))) { target.addModifier(line, { buff: "agility", perStack: true, percent: line.value / agility.stacks, steadyAmount: line.value }); any = true; }
      if (speedPer && target.speedKey) { target.addSpeed("blessings", { source: "Agility Blessing (blessing model)", text: `+${speedPer}% Attack and Cast Speed per stack` }, { buff: "agility", perStack: true, layer: "increased", percent: speedPer, steadyAmount: agility.attackAndCastSpeedPercent }); any = true; }
      // Game recipe 103010039: on a crit, node 188 chance, buff 320. One crit determination per hit group. (An on-target Agility places it below.)
      if (!gains && chance > 0 && target.hit.crit?.chancePercent > 0 && !ctx.bus?.ownsBlessingGain("Agility", gain.text)) target.onHit.push({ kind: "chance", key: "agilityBlessing", probability: chance * target.hit.crit.chancePercent / 100, effects: [{ kind: "buff", buff: "agility", seconds, stacks: 1, maxStacks: agility.maxStacks, layered: true }] });
    }
    if (ctx.first("agilityStart")) {
      if (gains) addTargetBlessing(ctx, { buff: "agility", name: "Agility", stacks: agility.stacks, seconds, gains, hitPlaced: placeHitGains(ctx, gains, "agility", seconds, agility.maxStacks, agility) });
      // Pre-built Agility a Regain spends on the loop starts at its stacks before the spend (the Regains take them from there).
      else if (ctx.prebuilt && !ctx.bus?.busBuildsBlessing?.("Agility")) ctx.initialBuffs.push({ buff: "agility", stacks: busSpends ? agility.heldBeforeConsumption ?? agility.stacks : agility.stacks, seconds: !busSpends && mobilityHeld(ctx, agility, "Agility") ? Infinity : seconds, layered: true });
      if (busSpends) any = true;
    }
  }
  const fromZero = (ctx.targetBlessings || []).map((item) => `${item.name} from 0, built on ${[item.gains.reap ? "the Reaps" : "", item.gains.hits.length ? "the hits" : ""].filter(Boolean).join(" and ")} (its only gains)`);
  const mobility = ctx.prebuilt ? [focus?.stacks > 0 && !onTargetBlessing(focus) && mobilityHeld(ctx, focus, "Focus") ? "Focus" : null, agility?.stacks > 0 && !spentOnRegain && !onTargetBlessing(agility) && mobilityHeld(ctx, agility, "Agility") ? "Agility" : null].filter(Boolean) : [];
  const held = mobility.length ? `${mobility.join(" and ")} held for the fight (gained when using Mobility Skills: active while a Mobility skill is on the board, user rule 2026-10-14); ` : "";
  if (any) ctx.reported("blessings").events = `Focus ${focus?.stacks ?? 0}, Agility ${agility?.stacks ?? 0}: ${fromZero.length ? `${fromZero.join("; ")}; ` : ""}${held}${ctx.prebuilt ? "the rest full at engagement (prebuilt), " : "from zero, "}each gain a layer on its own timer (the oldest out at the cap; SS14 client, blessing-layer-timers)`;
}

/**
 * A Blessing held at engagement (prebuiltSelfBuffs), layered: its stacks all ending at its duration, as built just before engaging; a periodic gain
 * (every T s) that cannot hold the max (T × max > duration) starts on the layers its gains leave at engagement instead, the steady pattern
 * (gains at −T, −2T, … still running), so the opening does not hold more than the gain can.
 */
export function prebuiltBlessing(buff, entry, seconds, everySeconds = 0) {
  const max = entry.maxStacks ?? entry.stacks;
  if (!(everySeconds > 0) || !(everySeconds * max > seconds) || !Number.isFinite(seconds)) return { buff, stacks: entry.stacks, seconds, layered: true };
  const layers = [];
  for (let k = 1; k * everySeconds < seconds - 1e-9 && layers.length < max; k += 1) layers.push({ seconds: seconds - k * everySeconds, stacks: 1 });
  return { buff, stacks: layers.length, seconds, layered: true, layers };
}

// An on-target Blessing (onTargetBlessing): src/tick-ledger.js puts its Reap gain on the loop's Reaps, or holds it when nothing can build it.
function addTargetBlessing(ctx, entry) {
  ctx.targetBlessings = [...(ctx.targetBlessings || []), entry];
}

/**
 * The trigger bus's readers (W10 steps 1 and 2a, src/trigger-bus.js): a crowd control counter (Wings of Light's Intimidated added effect, the "for
 * every type of crowd control" counter, Self-Delusion) whose types or Intimidated the bus holds reads the loop on every hit: its derived line comes
 * out at the planner's value and goes back at the count held on this tick. A counter the planner times (its timed effect) is dropped from the
 * recount's series on that hit. A timed part the bus holds (Paralysis's damage taken, when the bus drives both of your triggers) stays in the
 * recount's series and a correction puts the loop's level in its place on each hit the series reaches (the DoT, beam and Minion paths take the same
 * correction in src/tick-ailments.js and src/tick-minions.js). The bus's own events (crowd control, Paralysis, Intimidated, Blessing gains) need
 * nothing here: the engine raises them from each hit's path and each DoT record of yours.
 */
export function triggerBusLayer(ctx) {
  const bus = ctx.bus;
  if (!bus) return;
  ctx.labels.set("triggerBus", `Trigger bus (${[...bus.ids].join(", ")})`);
  const read = new Set();
  for (const counter of bus.counters) {
    for (const target of ctx.targets) {
      const lines = target.claim("triggerBus", (line) => line.source === counter.source && counter.bodies.includes(line.text));
      for (const line of lines) target.addModifier(line, { layer: "additional", steadyAmount: line.value, amount: (world) => bus.counterPercent(counter, world) });
      if (lines.length) { read.add(counter.source); if (counter.timedId) target.timedIds.add(counter.timedId); }
    }
  }
  const timed = ctx.planner.dummyRecount?.inputs?.timedEffects;
  if (bus.timedParts?.length && ctx.isLive("timed") && timed?.parts?.length) {
    for (const target of ctx.targets) {
      const correction = bus.timedCorrection(timed.shares?.[target.hit.key]);
      if (correction) { target.modifiers.push(correction); read.add(`${bus.timedParts.map((part) => part.name).join(", ")} on ${target.hit.name}`); }
    }
  }
  // Blur on the hits (W10 step 3a, src/trigger-bus.js blurCorrection): a hit part whose ledger holds a line read while Blur is active reads the
  // share of the tick the bus holds Blur (the DoT paths take theirs in src/tick-ailments.js).
  if (bus.owned.blur) for (const target of ctx.targets) {
    const corrections = bus.blurCorrection({ kind: "hit", key: target.hit.key, parts: target.parts });
    if (corrections.length) { target.modifiers.push(...corrections); read.add(`Blur on ${target.hit.name}`); }
  }
  // Profane on the hits (W10 step 4b, src/trigger-bus.js profaneCorrection): a hit part whose ledger holds Profane's line reads the share of the tick
  // the bus holds Profane, from your Wilt applications (the DoT paths take theirs in src/tick-ailments.js).
  if (bus.owned.profane) for (const target of ctx.targets) {
    const corrections = bus.profaneCorrection({ kind: "hit", key: target.hit.key, parts: target.parts });
    if (corrections.length) { target.modifiers.push(...corrections); read.add(`Profane on ${target.hit.name}`); }
  }
  // W10 step 3b: each use of a hit skill raises its use event (src/trigger-bus.js useEffect), with the share of one planner use the action is: a
  // Tangle's cast, a cast or an area 1, a channel's hit 1 ÷ its hits per use, a Combo step 1 ÷ the steps (src/tick-plain-skills.js), a static
  // stream's use 1 (src/tick-ledger.js). It lands with the use's other on-use events, before its hits.
  let uses = 0;
  if (bus.useIds?.length) for (const target of ctx.targets) {
    const kind = target.core ? null : plainUseKind(target.hit);
    const units = kind === "channel" ? 1 / (Number(target.hit.rate.hitsPerUse) || 1) : kind === "cycle" ? 1 / (target.hit.profile?.cycle?.steps?.length || 1) : 1;
    const effect = bus.useEffect(target.hit.key, units);
    if (effect) { target.onUse.push(effect); uses += 1; }
  }
  // Willpower's stacks (src/trigger-bus.js section 7) on its skill's hits: the clause's line at ((1 + X%)^stacks − 1), as a share of the planner's
  // ((1 + X%)^cap − 1), so at the cap it is the planner's value exactly.
  for (const holder of bus.willpower || []) for (const target of ctx.targets.filter((item) => item.hit.setupKey === holder.setupKey)) {
    const lines = target.claim("triggerBus", (line) => line.source === holder.source && String(line.text).startsWith(holder.text));
    const atCap = (1 + holder.perStackPercent / 100) ** holder.cap - 1;
    for (const line of lines) target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => line.value * ((1 + holder.perStackPercent / 100) ** world.bus.useStacks(holder.key) - 1) / atCap });
    if (lines.length) read.add(`Willpower on ${target.hit.name}`);
  }
  // The Fervor Rating (section 12, census C1): built from 0 on your hits; each reader linear in the Rating at the Rating held on this tick.
  if (bus.fervor) fervorReaders(ctx, bus.fervor, read);
  // A Fervor the follower grants (F1): each cast of its granting skill grants it with that cast's Steep Strike chance, on the cast's first strike.
  for (const grant of bus.fervor?.granted || []) {
    if (!ctx.followerCastEvents.has(grant.skill)) ctx.followerCastEvents.set(grant.skill, []);
    ctx.followerCastEvents.get(grant.skill).push({ kind: "busGrant", key: bus.fervor.key, chance: grant.share });
  }
  if (bus.fervor?.granted?.length) read.add("the follower's Fervor grant on its Steep Strikes");
  // An Aura's own stacks (section 13: Precise: Cruelty): the Aura's lines its Aura Effect scales, at (1 + 2.5% × the stacks held) over the
  // planner's held factor (40 stacks: ×2). Its buff on your Minions keeps the planner's held value (their paths are not read here).
  for (const spec of bus.auraStacks || []) for (const target of ctx.targets) {
    const lines = target.claim("triggerBus", (line) => line.layer !== "taken" && String(line.source).startsWith(`Aura: ${spec.aura} /`) && spec.scaled.some((value) => Math.abs(value - line.value) < 1e-6));
    const factor = (world) => (1 + spec.perStackPercent * Math.min(spec.maxStacks, world.buffs.get(spec.buffKey)?.stacks || 0) / 100) / spec.heldFactor;
    for (const line of lines) { withExtras(target, line); target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => line.value * factor(world) }); }
    if (lines.length) read.add(`${spec.aura}'s stacks on ${target.hit.name}`);
  }
  // A skill's own Skill Area buff (section 14: Berserking Blade's buff 10060, from 0 on its hits), and the follower's scheduled ally Skill Area
  // in the same rows (skillAreaReaders).
  skillAreaReaders(ctx, bus.ownAreaStacks || [], read, "triggerBus");
  // The "used recently" windows (section 8) on every hit: each derived damage line at the share of the tick its window is held.
  for (const recent of bus.recentWindows || []) for (const target of ctx.targets) {
    const lines = target.claim("triggerBus", (line) => line.source === recent.source && line.layer !== "taken" && recent.bodies.includes(line.text));
    for (const line of lines) target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => world.bus.selfShare(recent.name) * line.value });
    if (lines.length) read.add(`${recent.name} on ${target.hit.name}`);
  }
  // W10 step 3c: the "Regained in the last N s" windows and stacks (src/trigger-bus.js section 10) on every hit's damage lines and on the Cast or
  // Attack Speed lines that carry them (each speed once): the planner's value × the loop's stacks over the planner's (a window: its value while a
  // Regain is held), from 0 at engagement.
  for (const counter of bus.regainCounters || []) {
    const ratio = (world) => { const held = world.bus.regainStacks(counter.key); return Number.isFinite(counter.cap) ? Math.min(counter.cap, held) / counter.plannerStacks : held > 0 ? 1 : 0; };
    const speeds = new Set();
    for (const target of ctx.targets) {
      const lines = target.claim("triggerBus", (line) => line.source === counter.source && line.layer !== "taken" && counter.bodies.includes(line.text));
      for (const line of lines) target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => line.value * ratio(world) });
      const speedSources = target.speedKind === "attack" ? target.attackSources : target.speedKind === "cast" ? ctx.planner.lineEffects?.castSpeed?.sources : null;
      const carried = target.speedKey && !speeds.has(target.speedKey) ? (speedSources || []).filter((item) => item.source === counter.source && counter.bodies.includes(item.text) && Number(item.value)) : [];
      for (const speed of carried) target.addSpeed("triggerBus", { source: speed.source, text: speed.text }, { layer: speed.additional ? "additional" : "increased", steadyAmount: Number(speed.value), amount: (world) => Number(speed.value) * ratio(world) });
      if (carried.length) speeds.add(target.speedKey);
      if (lines.length || carried.length) read.add(`${counter.text} on ${target.hit.name}`);
    }
  }
  const owned = [...bus.owned.crowdControl, ...(bus.owned.paralysis ? ["Paralysis"] : []), ...(bus.owned.intimidated ? ["Intimidated"] : []), ...(bus.owned.minionAilments || []).map((name) => `${name} (your Minions')`)];
  const report = ctx.reported("triggerBus");
  const raised = [bus.ids.has(1000033) || bus.ids.has(1000030) ? "each hit of yours that lands (one event per projectile or strike)" : "", bus.ids.has(1000030) ? "each tick a DoT record of yours deals damage" : "", bus.ids.has(1000032) || bus.ids.has(1000030) ? "each Reap" : "", uses ? `each use of your ${uses} hit skill${uses === 1 ? "" : "s"} (split by the planner's use sources)` : "", bus.inflictIds?.length ? "each ailment or DoT application of yours that lands (1000150 once, 1000160 per layer)" : ""].filter(Boolean);
  const useText = `${bus.owned.useBlessings?.length ? `; ${bus.owned.useBlessings.join(", ")} Blessing renewed by your uses (pre-built at engagement)` : ""}${bus.owned.willpower?.length ? "; Willpower's stacks from your own uses of its skill" : ""}${bus.owned.recentUse?.length ? `; ${bus.owned.recentUse.join(", ")} held from your uses` : ""}`;
  const blurText = bus.owned.blur ? `; Blur from 0, held while a gain of it is younger than its duration (its gains are all on the bus), read by ${bus.blur.dots.size + bus.blur.hits.size ? `${bus.blur.dots.size} DoT path${bus.blur.dots.size === 1 ? "" : "s"} and ${bus.blur.hits.size} hit${bus.blur.hits.size === 1 ? "" : "s"}` : "nothing on the loop"}` : bus.seen?.length ? `; ${bus.seen.join(", ")} seen, not owned${bus.seenReasons?.Blur ? ` (${bus.seenReasons.Blur})` : ""}` : "";
  // Step 4b: Profane from your Wilt applications, the Reaps on applying an ailment.
  const inflictReaps = Object.entries(bus.owned.inflictReaps || {});
  const inflictText = `${bus.owned.profane ? "; Profane from 0, held 10 s from each application of yours that fits its gain, read on its line's hit parts and DoTs" : bus.seenReasons?.Profane ? `; Profane seen, not owned (${bus.seenReasons.Profane})` : ""}${inflictReaps.length ? `; ${inflictReaps.map(([key, ailments]) => `${key} fired by ${ailments.join(", ")} applications`).join("; ")}` : ""}`;
  const stacksText = bus.owned.reapStacks?.length ? `; Reaping Duration stacks from 0 on the Reaps (${bus.owned.reapStacks.join("; ")}), each Reap's seconds at the stacks held on its tick` : "";
  // Step 3c: your Minions' hits and your Regains.
  const minionRegainText = `${bus.ids.has(1000047) ? "; your Minions' hits raise 1000047 (and their own 1000033 / 1000030 on them)" : ""}${bus.regainPools?.length ? `; your Regains (${bus.regainPools.map((pool) => `${pool.key === "life" ? "Life" : "Energy Shield"} every ${pool.intervalSeconds} s`).join(", ")}) on your hits` : ""}${bus.owned.eventBlessings?.length ? `; ${bus.owned.eventBlessings.join(", ")} Blessing renewed by Regains or your Minions' damage` : ""}${bus.owned.regainWindows?.length ? `; "Regained in the last N s" lines (${bus.owned.regainWindows.length}) from 0 on the Regains` : ""}`;
  report.events = `trigger ${[...bus.ids].join(", ")} raised by ${raised.join(", ")}; ${bus.listeners.length} listener${bus.listeners.length === 1 ? "" : "s"}: ${owned.length ? `${owned.join(", ")} held on the dummy while an event that could have put it there is younger than its duration (expected values)` : "no buff on the dummy"}${bus.owned.blessings.length ? `; ${bus.owned.blessings.join(", ")} Blessing gains through the chance accumulator` : ""}${bus.owned.reapBlessings?.length ? `; ${bus.owned.reapBlessings.join(", ")} Blessing gains on your Reaps` : ""}${blurText}${inflictText}${stacksText}${useText}${minionRegainText}${bus.owned.firstFlake ? "; First Flake of Strange Snow's deemed Frostbite Rating counts the types on the loop" : ""}${read.size ? `; read on the loop by ${[...read].join(", ")}` : ""}`;
}

// A hit's crit chance as a function of the Fervor Rating held (census C1): the Fervor crit rating line is an increased term, so each crit state's
// rating loses (base + flat) × its additional factor × the line's percent × (1 − R ÷ held), at most 100% per state, Lucky-converted per state
// (src/crit-time-states.js). Null when the crit is fixed (guaranteed, cannot crit) or the reconstruction does not give back the planner's chance.
// Lucky Critical Strike re-rolls a determination: 1 − (1 − p)^rolls (src/lucky-damage.js luckyCritChance; kept here, the engine modules import no planner module).
const luckyCritChance = (percent, rolls) => (1 - (1 - Math.max(0, Math.min(1, percent / 100))) ** rolls) * 100;
function fervorCritChance(hit, percent) {
  const crit = hit.crit;
  if (!crit || crit.guaranteedCrit || crit.cannotCritShare > 0 || !(percent > 0)) return null;
  const rolls = crit.luckyCritCombat ? 2 : 1;
  const attack = crit.attackCrit;
  let states, step;
  if (attack && Number.isFinite(attack.weaponRating)) {
    // A support's rating on the attack (Precise: Fearless's Melee rating) sits on top of the weapon's states.
    const extra = crit.supportRating?.rating > 0 ? crit.supportRating.rating - attack.rating : 0;
    states = (attack.states?.length ? attack.states : [{ weight: 1, rating: attack.rating }]).map((state) => ({ weight: state.weight, rating: state.rating + extra }));
    step = (attack.weaponRating + (attack.flatRating || 0)) * (attack.additionalRatingFactor ?? 1) * percent / 100;
  } else {
    const base = (Number(crit.baseRating) || 0) + (Number(crit.flatRating) || 0);
    if (!(base > 0) || !(crit.rating > 0)) return null;
    const additional = crit.rating / (base * (1 + (Number(crit.increasedRatingPercent) || 0) / 100));
    states = [{ weight: 1, rating: crit.rating }];
    step = base * additional * percent / 100;
  }
  const chanceAt = (lost) => states.reduce((sum, state) => { const plain = Math.max(0, Math.min(100, (state.rating - lost) / 100)); return sum + state.weight * (rolls > 1 ? luckyCritChance(plain, rolls) : plain); }, 0);
  const held = chanceAt(0);
  if (!(Math.abs(held - crit.chancePercent) < 1e-6)) return null;
  return (share) => chanceAt(step * (1 - share)) - held;
}

// The per-use damage outside the components (src/tick-ledger.js "extras": a Spacetime Illusion's damage factor on the whole use) scales with an
// additional line every component holds: a claimed line comes out of its base too, so the line's modifier reaches the whole use.
function withExtras(target, line) {
  const components = target.parts.filter((part) => target.componentOf(part)), extras = target.parts.filter((part) => !target.componentOf(part));
  if (line.layer !== "additional" || !components.length || !extras.length) return;
  if (!components.every((part) => { const component = target.componentOf(part); return inList(component.additional, line) || inList(component.combatAdditional, line); })) return;
  for (const part of extras) part.base /= 1 + line.value / 100;
  delete line.types;
}

// A skill's own Skill Area buff on the loop (src/trigger-bus.js section 14; 3 T Berserking, user request 2026-11-24): its stacks s start at 0 and
// build from the skill's hits. Its readers on the skill's hit parts, each from its pools (src/support-conditional-batch4.js skillAreaToSteep):
// - a node-114 row on the increased Skill Area (Rampage row 1, 553331072): p × (the increased pool − per × held + per × s), the own buff's
//   increased write (101010414: per = 2.5% a stack);
// - a node-114 row on the combined additional Skill Area (Rampage row 2): p × (Π(1 + a) with each per-stack additional write (Sweep's
//   217291792, 0.54% a stack) at s in place of its held value − 1);
// - Banishment's triggered casts' Skill Area factor in their share line (src/skill-hit-model.js steepRetrigger): its +X% additional Skill Area
//   on row 2 (3 T Berserking audit K3), (1 + p((1 + add(s))(1 + X) − 1)) ÷ (1 + p × add(s)) at that line's other terms.
// Each line moves by its value at s less its value at the held stacks, so the held stacks give back the planner's line exactly.
// The Skill Area readers' rows on the loop: each setup with its own buff's listener (section 14) or the follower's scheduled ally Skill Area
// (src/follower-model.js followerSkillAreaReading: Raging Warcry, Leap Attack, Momentum Sweep; 4.5 T Berserking, 2026-11-29). A setup with no
// own-buff listener (no bus, or no own buff) reads its own stacks held.
function skillAreaReaders(ctx, ownSpecs, read, claimKey) {
  const bySetup = new Map(ownSpecs.map((spec) => [spec.setupKey, spec]));
  for (const spec of bySetup.values()) ownAreaStacksReaders(ctx, spec, read, claimKey);
  for (const [setupKey, effects] of Object.entries(ctx.planner.supportEffects || {})) {
    if (bySetup.has(setupKey) || !(effects?.clauses || []).some((clause) => clause.active && clause.skillArea?.scheduled?.length && clause.component)) continue;
    ownAreaStacksReaders(ctx, { setupKey, buff: null, buffKey: null, stacks: 0, cap: 0, perStackIncreasedPercent: 0, perStackAdditionalPercents: [] }, read, claimKey);
  }
}
// Without the trigger bus (TLI_TRIGGER_BUS=layers…): the follower's scheduled Skill Area alone, the own stacks held.
export function skillAreaScheduleLayer(ctx) {
  if (ctx.bus) return;
  const read = new Set();
  skillAreaReaders(ctx, [], read, "skillArea");
  if (read.size) ctx.reported("skillArea").events = [...read].join("; ");
}

function ownAreaStacksReaders(ctx, own, read, claimKey = "triggerBus") {
  const clauses = (ctx.planner.supportEffects?.[own.setupKey]?.clauses || []).filter((clause) => clause.active && (clause.skillArea?.own || clause.skillArea?.scheduled?.length) && clause.component);
  if (!clauses.length) return;
  const held = own.stacks, cap = own.cap;
  const stacksOf = (world) => own.buffKey ? Math.min(cap, world.buffs.get(own.buffKey)?.stacks || 0) : held;
  const ownAdd = (s) => (own.perStackAdditionalPercents || []).reduce((product, per) => product * (1 + per * s / 100), 1);
  const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  for (const target of ctx.targets.filter((item) => item.hit.setupKey === own.setupKey)) {
    let any = false;
    for (const clause of clauses) {
      const area = clause.skillArea, p = area.sharePercent / 100;
      // The follower's scheduled items (their time average is in increasedPercent): full × (the level now − its sustained level).
      const scheduled = area.scheduled || [];
      const scheduledDelta = (world) => scheduled.reduce((sum, item) => sum + item.full * (scheduleLevelAt(item.schedule, world.frame * FRAME_SECONDS) - sustainedLevel(item.schedule)), 0);
      const incAt = (s, world) => area.increasedPercent + own.perStackIncreasedPercent * (s - held) + (world && scheduled.length ? scheduledDelta(world) : 0);
      const addAt = (s) => ((1 + area.additionalCombinedPercent / 100) / ownAdd(held) * ownAdd(s) - 1) * 100;
      const rowOf = (line) => near(line.value, area.increasedRow ?? NaN) ? (s, world) => p * incAt(s, world) : near(line.value, area.additionalRow ?? NaN) ? (s) => p * addAt(s) : null;
      const supportSource = `Support: ${clause.support}`;
      const component = (part) => String(target.componentOf(part)?.componentKey ?? target.componentOf(part)?.key ?? "").split(/[+>:]/)[0];
      const holders = (line) => target.parts.filter((part) => component(part) === clause.component && (target.componentOf(part)?.additional || []).some((item) => item.source === line.source && item.text === line.text && near(item.value, line.value))).map((part) => part.key);
      // Rampage's rows: each line by its ledger value (the two rows share source and text).
      for (const line of target.claim(claimKey, (item) => item.layer === "additional" && item.source === supportSource && Boolean(rowOf(item)))) {
        const row = rowOf(line), parts = holders(line);
        delete line.types;
        target.addModifier(line, { layer: "additional", ...(parts.length ? { parts } : {}), steadyAmount: line.value, amount: (world) => line.value + row(stacksOf(world), world) - row(held) });
        any = true;
      }
      // Banishment's triggered casts (their share of the uses at ×relative): the relative's Skill Area factor reads inc(s). Each part's relative
      // also carries its triggered-skill lines (the relatives entry's triggeredFactor; 1 without them), matched by the part's own value.
      const retrigger = target.hit.rate?.steepRetrigger;
      if (retrigger?.share > 0 && retrigger.skillAreaPercent) {
        const factors = [...new Set([...(retrigger.relatives || []).filter((item) => item.key === clause.component).map((item) => item.triggeredFactor ?? 1), ...(target.hit.components || []).filter((part) => String(part.key ?? "").split(/[+>:]/)[0] === clause.component && part.steepRetriggerTriggeredFactor).map((part) => part.steepRetriggerTriggeredFactor)])];
        const handled = new Set();
        for (const triggeredFactor of factors.length ? factors : [1]) {
          const relativeAt = (s) => (1 + retrigger.additionalPercent / 100) * (1 + p * ((1 + addAt(s) / 100) * (1 + retrigger.skillAreaPercent / 100) - 1)) / Math.max(1e-9, 1 + p * addAt(s) / 100) / (retrigger.autoUsedFactor || 1) * triggeredFactor;
          const valueAt = (s) => retrigger.share * (relativeAt(s) - 1) * 100;
          const lines = target.claim(claimKey, (item) => item.layer === "additional" && String(item.source).endsWith("Banishment: Steep Strike (triggered casts)") && near(item.value, valueAt(held)));
          for (const line of lines) {
            handled.add(line.text);
            const parts = target.parts.filter((part) => component(part) === clause.component && (target.componentOf(part)?.additional || []).some((item) => item.source === line.source && item.text === line.text)).map((part) => part.key);
            delete line.types;
            target.addModifier(line, { layer: "additional", ...(parts.length ? { parts } : {}), steadyAmount: line.value, amount: (world) => line.value + valueAt(stacksOf(world)) - valueAt(held) });
            any = true;
          }
          // A part whose line is not the hit's ledger line (the ledger lists the primary part's: an added-only part riding the strike has its own
          // increased pool, so with a "+X% damage for Triggered Skills" line its own value): that line, taken out of the parts holding it.
          for (const part of target.parts.filter((item) => component(item) === clause.component)) {
            for (const item of (target.componentOf(part)?.additional || []).filter((entry) => String(entry.source).endsWith("Banishment: Steep Strike (triggered casts)") && !handled.has(entry.text) && near(entry.value, valueAt(held)))) {
              handled.add(item.text);
              const line = { layer: "additional", source: item.source, text: item.text, value: item.value };
              const parts = target.parts.filter((other) => component(other) === clause.component && (target.componentOf(other)?.additional || []).some((entry) => entry.source === line.source && entry.text === line.text)).map((other) => other.key);
              target.takeOut(line);
              target.addModifier(line, { layer: "additional", parts, steadyAmount: line.value, amount: (world) => line.value + valueAt(stacksOf(world)) - valueAt(held) });
              any = true;
            }
          }
        }
      }
    }
    if (any) read.add([own.buffKey ? `buff ${own.buff}'s stacks on ${target.hit.name} (from 0)` : "", clauses.some((clause) => clause.skillArea?.scheduled?.length) ? `the follower's ally Skill Area on ${target.hit.name} (from its first casts on the ring)` : ""].filter(Boolean).join("; "));
  }
}

function fervorReaders(ctx, fervor, read) {
  const share = (world) => world.bus.useStacks(fervor.key) / fervor.rating;
  const damage = fervor.readers.filter((reader) => reader.kind === "damage"), critDamage = fervor.readers.filter((reader) => reader.kind === "critDamage");
  const critRating = fervor.readers.filter((reader) => reader.kind === "critRating").reduce((sum, reader) => sum + reader.value, 0);
  const held = [];
  for (const target of ctx.targets) {
    let any = false;
    for (const line of target.claim("triggerBus", (item) => item.layer !== "taken" && damage.some((reader) => reader.source === item.source && reader.text === item.text))) {
      withExtras(target, line);
      target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => line.value * share(world) });
      any = true;
    }
    if (target.crit) {
      const sources = target.hit.crit?.increasedCriticalDamageSources || [];
      for (const reader of critDamage.filter((item) => sources.some((source) => source.source === item.source && source.value === item.value))) {
        target.crit.damagePercent -= reader.value;
        target.modifiers.push({ source: reader.source, text: reader.text, layer: "critDamage", liveKey: "triggerBus", steadyAmount: reader.value, amount: (world) => reader.value * share(world) });
        any = true;
      }
      const chance = critRating ? fervorCritChance(target.hit, critRating) : null;
      if (chance) { target.modifiers.push({ source: "Fervor (keyword 740)", text: `+${critRating}% Critical Strike Rating at the Fervor Rating held now`, layer: "critChance", liveKey: "triggerBus", steadyAmount: 0, amount: (world) => chance(share(world)) }); any = true; }
      else if (critRating) held.push(`${target.hit.name}'s crit chance`);
    } else if (critRating || critDamage.length) held.push(`${target.hit.name}'s crit`);
    if (any) read.add(`the Fervor Rating on ${target.hit.name}`);
  }
  if (held.length) ctx.assumptions.push(`Fervor Rating: ${[...new Set(held)].join(", ")} kept at the planner's held ${fervor.rating} (a time-shared or fixed crit the loop does not rebuild)`);
}

// "… consumed recently" from 0 (4.5 T Berserking, user-approved 2026-11-29; the 2026-11-02 rule for a gain only from the dummy): every
// "for every N <Life / Mana> consumed recently" collector and "if you have consumed more than X% … recently" gate (node 612 collectors and gate
// 610, 4 s: records 850123584 / 662739904 / 90487384 / 146122624 / 453993 / 411694720 …; src/line-conditions.js resourceConsumed /
// resourceConsumedAbove) reads the amount consumed in the last 4 s, which starts empty. On the loop it is modeled as min(t − t₀, 4 s) × the
// steady consumption per second (not an event schedule), t₀ the first use of a consuming skill (the consumption streams' setups, else the first
// use on the loop). Each reader keeps its own steady rule: a collector's stacks linear (the planner's fractional stacks), capped; a gate on
// while the window total is above its threshold. Its bodies on the hits: damage lines (increased / additional), Attack Speed on an attack's
// live speed (a Cast Speed body is not read here: held at the steady value), added flat damage ("Adds X - Y … per N consumed": (base + added × k) ÷ (base + added) on the parts holding it), Double Damage,
// Critical Strike Rating and Damage. The sustained figure keeps the steady window. Not reached here (held): DoT and ailment paths, the
// Seething Spirit's folded casts' per-use part ("extras") for increased and flat bodies, support clauses (Vigor Restitution).
const CONSUMED_RECENT_SECONDS = 4;
function consumeStartSeconds(ctx) {
  const model = ctx.planner.lineEffects?.state?.resourceConsumption || {};
  const keys = new Set();
  for (const block of [model.attackConsume, model.skillConsume, model.spiritConsume, model.consume]) for (const use of block?.uses || []) if (use?.setupKey) keys.add(String(use.setupKey).replace(/:spirit$/, ""));
  for (const skill of model.skills || []) if (skill?.setupKey && ((Number(skill.lifePerSecond) || 0) > 0 || (Number(skill.manaPerSecond) || 0) > 0)) keys.add(skill.setupKey);
  const firsts = ctx.targets.filter((target) => keys.has(target.hit.setupKey)).map((target) => Number(target.hit.rate?.firstUseSeconds) || 0);
  const all = firsts.length ? firsts : ctx.targets.map((target) => Number(target.hit.rate?.firstUseSeconds) || 0);
  return all.length ? Math.max(0, Math.min(...all)) : 0;
}
export function consumedRecentlyLayer(ctx) {
  if (!ctx.isLive("consumedRecently")) return;
  const entries = (ctx.planner.lineEffects?.lines || []).filter((entry) => entry.active && entry.status === "In calc" && entry.consumed && (entry.condition === "resourceConsumed" || entry.condition === "resourceConsumedAbove"));
  if (!entries.length || !ctx.targets.length) return;
  const start = consumeStartSeconds(ctx);
  const ramp = (world) => Math.max(0, Math.min(1, (world.frame * FRAME_SECONDS - start) / CONSUMED_RECENT_SECONDS));
  // The share of each reader's steady value held now (k).
  const shareOf = (entry) => entry.condition === "resourceConsumedAbove"
    ? (world) => (entry.consumed.share * ramp(world) > entry.consumed.percent ? 1 : 0)
    : (world) => { const { raw, stacks, cap } = entry.consumed; return stacks > 0 ? Math.min(cap ?? Infinity, raw * ramp(world)) / stacks : 0; };
  const read = new Set(), held = new Set();
  const valueOf = (text) => Number((String(text).match(/([+-]?\d+(?:\.\d+)?)%/) || [])[1]) || 0;
  const readers = entries.map((entry) => ({ entry, k: shareOf(entry), bodies: (entry.bodies || []).map((body) => body.derivedText).filter(Boolean) }));
  for (const target of ctx.targets) {
    const components = target.parts.filter((part) => target.componentOf(part)), extras = target.parts.filter((part) => !target.componentOf(part));
    // What this layer does to each component part (an increased line's share, an added flat share), so the per-use part outside the components
    // ("extras": the Seething Spirit's folded casts, a negative remainder) moves with them, at the components' steady other layers.
    const increasedOn = [], flatOn = [];
    for (const { entry, k, bodies } of readers) {
      let any = false;
      // Damage lines.
      for (const line of target.claim("consumedRecently", (item) => item.layer !== "taken" && item.source === entry.source && bodies.includes(item.text))) {
        if (line.layer === "increased") increasedOn.push({ parts: new Set(components.filter((part) => inList(target.componentOf(part).increased, line)).map((part) => part.key)), value: line.value, k });
        else withExtras(target, line);
        target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", steadyAmount: line.value, amount: (world) => line.value * k(world) });
        any = true;
      }
      // Double Damage: the expected factor's line, less this body's chance while the reader is off.
      const doubleBodies = bodies.filter((text) => /chance (?:for [^%]*?)?to deal Double Damage$/i.test(text));
      if (doubleBodies.length && !target.doubleDamage) {
        const lost = doubleBodies.reduce((sum, text) => sum + valueOf(text), 0);
        for (const line of target.claim("consumedRecently", (item) => item.layer === "additional" && /^Double Damage \(/.test(String(item.source)) && String(item.source).includes(entry.source) && /^\d+(?:\.\d+)?% Double Damage chance/.test(String(item.text)))) {
          withExtras(target, line);
          target.addModifier(line, { layer: "additional", steadyAmount: line.value, amount: (world) => Math.max(0, line.value - lost * (1 - k(world))) });
          any = true;
        }
      }
      // Attack / Cast Speed on the target's live speed.
      for (const source of (target.attackSources || []).filter((item) => item.source === entry.source && bodies.includes(item.text) && Number(item.value))) {
        if (!target.speedKey) { held.add(`${entry.source}: ${source.text} (no live speed on ${target.hit.name})`); continue; }
        target.addSpeed("consumedRecently", { source: source.source, text: source.text }, { layer: source.additional ? "additional" : "increased", steadyAmount: Number(source.value), amount: (world) => Number(source.value) * k(world) });
        any = true;
      }
      // Added flat damage on the parts holding it: its share of the part's roll ((base + added) min and max, the added at the component's effectiveness).
      for (const part of components) {
        const component = target.componentOf(part);
        const sources = component.addedSources || [];
        const weight = (item) => ((Number(item.min) || 0) + (Number(item.max) || 0)) * (Number(item.effectiveness ?? component.effectiveness) || 100) / 100;
        const mine = sources.filter((item) => item.source === entry.source && bodies.includes(item.text)).reduce((sum, item) => sum + weight(item), 0);
        const all = sources.reduce((sum, item) => sum + weight(item), 0);
        const addedTotal = (Number(component.added?.min) || 0) + (Number(component.added?.max) || 0);
        const total = (Number(component.base?.min) || 0) + (Number(component.base?.max) || 0) + addedTotal;
        if (!(mine > 0) || !(all > 0) || !(total > 0)) continue;
        const share = Math.min(1, mine / all * addedTotal / total);
        flatOn.push({ part: part.key, share, k });
        target.modifiers.push({ source: entry.source, text: `${bodies.join("; ")} on ${part.key} (${Math.round(share * 10000) / 100}% of its roll), consumed in the last 4 s from 0`, layer: "additional", liveKey: "consumedRecently", parts: [part.key], steadyAmount: 0, amount: (world) => -share * (1 - k(world)) * 100 });
        any = true;
      }
      // Critical Strike Rating and Damage.
      for (const text of bodies) {
        const rating = text.match(/^\+(\d+(?:\.\d+)?)% Critical Strike Rating$/i), damage = text.match(/^\+(\d+(?:\.\d+)?)% Critical Strike Damage$/i);
        if (rating) {
          const chance = target.crit ? fervorCritChance(target.hit, Number(rating[1])) : null;
          if (chance) { target.modifiers.push({ source: entry.source, text, layer: "critChance", liveKey: "consumedRecently", steadyAmount: 0, amount: (world) => chance(k(world)) }); any = true; }
          else if (target.hit.crit) held.add(`${entry.source}: ${text} on ${target.hit.name}`);
        }
        if (damage) {
          const value = Number(damage[1]), sources = target.hit.crit?.increasedCriticalDamageSources || [];
          if (target.crit && sources.some((item) => item.source === entry.source && Math.abs(Number(item.value) - value) < 1e-9)) {
            target.crit.damagePercent -= value;
            target.modifiers.push({ source: entry.source, text, layer: "critDamage", liveKey: "consumedRecently", steadyAmount: value, amount: (world) => value * k(world) });
            any = true;
          } else if (target.hit.crit) held.add(`${entry.source}: ${text} on ${target.hit.name}`);
        }
      }
      if (any) read.add(`${entry.source} on ${target.hit.name}`);
    }
    // The extras part moves with the components it is the remainder of: Σ components' value with this layer's increased and flat shares now
    // ÷ the same at steady (their other layers at the planner's steady values; an approximation where another live layer moves too).
    if (extras.length && (increasedOn.length || flatOn.length)) {
      // A snapshot of the components here: later layers take their own lines out of the parts' static product.
      const snapshot = components.map((part) => ({ key: part.key, base: part.base, increasedPercent: part.increasedPercent ?? 0, additionalFactor: part.additionalFactor ?? 1 }));
      const valueAt = (world) => snapshot.reduce((sum, part) => {
        const inc = increasedOn.reduce((total, item) => total + (item.parts.has(part.key) ? item.value * (world ? item.k(world) : 1) : 0), part.increasedPercent);
        const flat = flatOn.reduce((product, item) => product * (item.part === part.key ? 1 - item.share * (1 - (world ? item.k(world) : 1)) : 1), 1);
        return sum + part.base * (1 + inc / 100) * part.additionalFactor * flat;
      }, 0);
      const steady = valueAt(null);
      if (steady > 0) target.modifiers.push({ source: "Consumed recently", text: `the per-use part outside the components (${extras.map((part) => part.key).join(", ")}) at the components' share`, layer: "additional", liveKey: "consumedRecently", parts: extras.map((part) => part.key), steadyAmount: 0, amount: (world) => (valueAt(world) / steady - 1) * 100 });
    }
  }
  if (read.size) ctx.reported("consumedRecently").events = `${[...read].join("; ")}: the amount consumed in the last 4 s as min(t − ${Math.round(start * 1000) / 1000} s, 4 s) × the steady rate`;
  if (held.size) ctx.assumptions.push(`Consumed recently: ${[...held].join(", ")} kept at the planner's steady value (no live reader)`);
}

export function tidewellLayer(ctx) {
  const follower = ctx.planner.follower;
  const buff = (follower?.buffs || []).find((item) => item.id === "followerTidewell" && item.active);
  if (!ctx.isLive("tidewell") || !buff) return;
  const held = Number((String(buff.text).match(/^\+([\d.]+)%/) || [])[1]);
  const summary = String(buff.summary).match(/^\+([\d.]+)% chance .*inside the ([\d.]+) s Water Area/);
  if (!summary) return;
  for (const target of ctx.targets) {
    if (!isSpell(target.hit)) continue;
    const line = target.claimPattern("tidewell", /^Double Damage/)[0];
    const real = Number((String(line?.text).match(/^([\d.]+)% Double Damage chance/) || [])[1]);
    if (!line || !(real > 0)) continue;
    // The per-use damage outside the components (src/tick-ledger.js "extras": Spell Ripple, 150% of the average hit dealt, Double Damage
    // included) holds no ledger line for takeOut, but the path's Double Damage factor multiplies every part: take the planner's held
    // chance out of its base too (2026-11-02, Gemma Chromatic Shot fixture: Ripple read ×1.49 at the steady amounts).
    for (const part of target.parts) if (!target.componentOf(part)) part.base /= 1 + line.value / 100;
    target.doubleDamage = { chancePercent: real - held };
    target.modifiers.push({ source: buff.source, text: buff.summary, buff: "tidewell", layer: "doubleDamage", liveKey: "tidewell", percent: Number(summary[1]), steadyAmount: held });
    ctx.tidewell = { seconds: Number(summary[2]) };
  }
  if (ctx.tidewell) ctx.reported("tidewell").events = `+${summary[1]}% inside the ${summary[2]} s Water Area, read as a real chance at each hit (the planner floors the average)`;
}

// The follower skill a Paralysis source names (Coercion "when casting"), or null when a player hit inflicts it (then the recount's timed series keeps it).
function followerParalysisSkill(ctx, effect) {
  // A source on the player's own hits (a chance per hit, a fissure) is timed by the recount's series; only a follower cast is an event here.
  if (/chance per (?:fissure )?hit|on every fissure hit|hit rate not measured/i.test(String(effect.reason || ""))) return null;
  const skills = (ctx.planner.follower?.damageSources || []).map((source) => source.skill);
  const label = `${effect.source} ${effect.text}`;
  return skills.find((skill) => label.includes(skill)) ?? null;
}

export function paralysisLayer(ctx) {
  // The one Paralysis debuff's series from the dummy's unit buff set (W8 step 3: the combat pass's support-chance schedule), else the timed effect.
  const buffs = enemyBuffSet(ctx.planner.lineEffects?.state), series = buffs?.seriesOf("Paralysis");
  const effect = buffs ? (series ? { source: series.source, text: series.text, reason: series.reason, parts: [series.part] } : null) : (ctx.planner.lineEffects?.combat?.timedEffects || []).find((item) => item.id === "chanceParalysis" && item.active);
  // The trigger bus holds the whole Paralysis series when it drives both of your triggers (W10 step 2a): the follower's casts are one of its clocks.
  if (!ctx.isLive("paralysis") || !effect || ctx.bus?.owned.paralysis) return;
  const skill = followerParalysisSkill(ctx, effect);
  if (!skill) return;
  const part = effect.parts[0];
  let any = false;
  for (const target of ctx.targets) {
    for (const line of target.claimPattern("paralysis", /Paralysis/)) { target.addModifier(line, { buff: "paralysis", percent: part.percent, steadyAmount: line.value }); any = true; }
    if (any) for (const id of TIMED_IDS.paralysis) target.timedIds.add(id);
  }
  if (!any) return;
  ctx.paralysis = { seconds: part.schedule.durationSeconds, skill };
  ctx.reported("paralysis").events = `each follower cast of ${skill}, at its press (Coercion: "when casting"), ${part.schedule.durationSeconds} s; one debuff`;
}

// An ailment lands on the hit of whoever inflicts it: the follower skill the planner names, else the targets dealing that type, else every target.
// `ownEffect` (optional) replaces `effect` on your own hits (the follower's inflictions keep `effect`).
function addAilmentEvent(ctx, type, effect, dealt = null, ownEffect = effect) {
  // The first source of the enemy-ailment model's entry on the dummy's unit buff set (src/unit-buff-set.js, W8 step 1), else its source map.
  const buffs = enemyBuffSet(ctx.planner.lineEffects?.state);
  const skill = String((buffs ? buffs.primary(type, { stage: "model" })?.source : ctx.planner.lineEffects?.state?.enemyAilmentSources?.[type]) || "").match(/^Follower: (.+?) [IVX]+\b/)?.[1];
  if (skill) {
    if (!ctx.followerEvents.has(skill)) ctx.followerEvents.set(skill, []);
    ctx.followerEvents.get(skill).push(effect);
    return;
  }
  const dealing = dealt ? ctx.targets.filter((target) => dealsType(target, dealt)) : [];
  for (const target of dealing.length ? dealing : ctx.targets) target.onHit.push(ownEffect);
}

// "Inflicts N additional stack(s) of Numbed" (game record 173497728: node 343 on buff 170, layerNum p0, on the holder): each Numbed you inflict
// adds N more layers. The combat pass lists these lines (src/combat-states.js PATTERNS.numbedExtra); their N (decimals kept) summed.
const NUMBED_EXTRA = /^Inflicts (\d+(?:\.\d+)?) additional stack\(s\) of Numbed$/i;
function numbedExtraStacks(planner) {
  const entries = planner?.lineEffects?.combat?.entries || [];
  return entries.reduce((sum, entry) => sum + (Number(String(entry?.text ?? "").replace(/\s+/g, " ").trim().match(NUMBED_EXTRA)?.[1]) || 0), 0);
}

export function frailLayer(ctx) {
  if (!ctx.isLive("frail")) return;
  let any = false;
  for (const target of ctx.targets) for (const line of target.claimPattern("frail", /^Frail\b/)) { target.addModifier(line, { buff: "frail", percent: line.value, steadyAmount: line.value }); any = true; }
  if (!any) return;
  // Game recipe 534745344: on each Spell hit; the first hit does not read it.
  for (const target of ctx.targets) if (isSpell(target.hit)) target.onHit.push({ kind: "buff", buff: "frail", seconds: FRAIL_SECONDS });
  ctx.reported("frail").events = "on each Spell hit (game recipe 534745344); the first hit does not read it";
}

export function frostbiteLayer(ctx) {
  if (!ctx.isLive("frostbite")) return;
  // A Frostbite only your Minions keep (src/minion-frostbite.js) is no event of your hits: its level over time is the combat pass's timed part
  // (id "minionFrostbite"), and the lines that read it keep the planner's share.
  if (enemyBuffSet(ctx.planner.lineEffects?.state)?.heldOnlyBy("Frostbite", "minion", { stage: "model" })) return;
  let any = false;
  // First Flake of Strange Snow on the trigger bus (W10 step 2a): the Frostbite line's Cold Damage taken is linear in the rating, so it reads the
  // deemed rating on this tick ÷ the planner's (exactly 1 while the deemed bonus is the planner's), while Frostbite is held.
  const firstFlake = ctx.bus?.owned.firstFlake ? ctx.bus : null;
  for (const target of ctx.targets) for (const line of target.claim("frostbite", (line) => /^Frostbite\b/.test(line.source) || /against Frozen enemies/.test(line.text))) {
    if (firstFlake && /^Frostbite \(keyword 735/.test(line.source) && /Cold Damage taken$/.test(line.text)) target.addModifier(line, { requires: ["frostbite"], percent: line.value, amount: (world) => line.value * firstFlake.firstFlakeScale(world), steadyAmount: line.value });
    else target.addModifier(line, { buff: "frostbite", percent: line.value, steadyAmount: line.value });
    any = true;
  }
  if (!any) return;
  addAilmentEvent(ctx, "Frostbite", { kind: "buff", buff: "frostbite", seconds: AILMENT_SECONDS.Frostbite }, "Cold");
  // The DoTs' copies of "against Frozen / Frostbitten enemies", fixed at each application (R4; src/tick-ailments.js).
  driveDotState(ctx, "frostbite", "frostbite", DOT_STATE_WORDS.frostbite);
  ctx.reported("frostbite").events = "the first Cold hit inflicts the fixed rating (manual), so Frozen too at 100+; each hit renews it";
}

export function numbedLayer(ctx) {
  if (!ctx.isLive("numbed")) return;
  // Numbed's stack series from the dummy's unit buff set (W8 step 3), else the combat pass's timed effect.
  const buffs = enemyBuffSet(ctx.planner.lineEffects?.state);
  const part = buffs ? buffs.seriesOf("Numbed")?.part ?? undefined : (ctx.planner.lineEffects?.combat?.timedEffects || []).find((item) => item.id === "numbed")?.parts?.[0];
  const maxStacks = part?.schedule?.maxStacks ?? 10;
  const stacks = ctx.options.numbedStacks ?? maxStacks;
  // Numbed only your Minions keep, held by the trigger bus from their Lightning landings (W10 step 3c): its stacks the planner's (src/combat-states.js
  // minionNumbedStacks: stacks × the share) scaled by the bus's share on this tick over the planner's.
  const busShare = ctx.bus?.ownsMinionAilment?.("Numbed") ? ctx.bus.minionAilmentShare("Numbed") : null;
  let any = false;
  for (const target of ctx.targets) {
    const line = target.claimPattern("numbed", /^Numbed\b/)[0];
    if (!line) continue;
    const perStack = part?.percent ?? line.value / maxStacks;
    if (busShare > 0) target.addModifier(line, { percent: line.value, amount: (world) => line.value * world.bus.share("Numbed") / busShare, steadyAmount: line.value });
    else target.addModifier(line, { collector: "numbed", perStack: true, percent: perStack, capPercent: perStack * stacks, steadyAmount: line.value });
    for (const id of TIMED_IDS.numbed) target.timedIds.add(id);
    any = true;
  }
  if (!any) return;
  if (busShare > 0) { ctx.reported("numbed").events = "held by the trigger bus from your Minions' Lightning landings (2 s each), its stacks the planner's × the loop's share over the planner's"; return; }
  // Feline Figure's opening Numbed, kept by your Lightning hits' store (src/erika-traits.js storeKept): its stacks land at t = 0 (each on its own
  // 2 s; Electroplated Motif's 4 s is read as 2 s here), then your hits add theirs.
  const opening = part?.schedule?.opening;
  ctx.collectors.push({ key: "numbed", windowSeconds: AILMENT_SECONDS.Numbed, ...(opening?.stacks > 0 ? { seed: [{ frame: 0, value: opening.stacks }] } : {}) });
  // Your Numbing hits add 1 + the "Inflicts N additional stack(s) of Numbed" lines' N (record 173497728; 15 T Chain Lightning audit G4,
  // 2026-11-18: the sustained figure holds 10 stacks already); the follower's inflictions add 1.
  const extra = numbedExtraStacks(ctx.planner);
  addAilmentEvent(ctx, "Numbed", { kind: "collect", collector: "numbed" }, "Lightning", extra > 0 ? { kind: "collect", collector: "numbed", value: 1 + extra } : undefined);
  ctx.reported("numbed").events = `${extra > 0 ? `1 + ${extra} stacks per Numbing hit of yours ("Inflicts N additional stack(s) of Numbed", record 173497728), one per the follower's` : "one stack per Numbing hit"}, each on its own ${AILMENT_SECONDS.Numbed} s (keyword 762), up to ${stacks}; the per-damage threshold is not counted (open question tick-numbed-stacks)`;
}

// A gear curse cast by your own damage ("Triggers Lv. N X Curse upon dealing damage to enemies / on hit", records on 1000030 / 1000033, node 2320;
// src/build-mechanics.js gearCurses): the curse lands after your first damage event, not at engagement.
const CURSE_ON_DAMAGE = /\b(?:upon dealing damage to enemies|on hit|upon inflicting damage|when you or your Minions deal damage to enemies)\b/i;

export function curseLayer(ctx) {
  if (!ctx.isLive("curse")) return;
  let any = false;
  for (const target of ctx.targets) for (const line of target.claimPattern("curse", /curse \(Lv\./)) { target.addModifier(line, { buff: "curse", percent: line.value, steadyAmount: line.value }); any = true; }
  const buffs = enemyBuffSet(ctx.planner.lineEffects?.state);
  // A DoT ledger's "against Cursed" copy (R4, src/tick-ailments.js dotStateLines) needs the curse on the loop too, so a cursed dummy puts it there
  // even when no hit line claims it (frost-terra-30t: its Terra's Goddess of Deception and Space Rift lines; 2026-11-22).
  const cursed = buffs ? buffs.holds("Curse") : Boolean(ctx.planner.lineEffects?.state?.cursed);
  if (!(any || cursed) || !ctx.first("curse")) return;
  const skill = (buffs ? buffs.seriesOf("Curse")?.skill : ctx.planner.curseLimit?.active?.[0]) || "Curse";
  // Where the curse comes only from gear triggers on your damage (no board curse skill, every active gear curse "upon dealing damage" / "on hit"),
  // it lands after your first damage event on the loop (src/tick-ledger.js places it after each hit and DoT application of yours: the first one
  // of the run wins; a hit's or record's own value is read before it, as the trigger fires on the damage, 1000030 / 1000033 after the hit pass,
  // proven, research/trigger-events-rea-2026-11-04.md; at a DoT's application, not its first tick, one frame early: inferred). Otherwise a
  // Preparation cast, or the board's curse cast at once.
  const boardCurse = (ctx.planner.curseLimit?.active || []).length > 0;
  const gear = ctx.planner.mechanics?.curses?.active || [];
  if (!boardCurse && gear.length && gear.every((curse) => CURSE_ON_DAMAGE.test(String(curse.text || "")))) {
    ctx.curseOnDamage = { buff: "curse" };
    driveDotState(ctx, "curse", "curse", DOT_STATE_WORDS.curse);
    ctx.reported("curse").events = `${gear.map((curse) => curse.name).join(", ")} from ${[...new Set(gear.map((curse) => curse.source))].join(", ")}: cast by your first damage on the dummy (its trigger), held after it`;
    return;
  }
  const interval = prepareEvery(ctx.planner, skill) ?? FRAME_SECONDS;
  // Terrain of Malice holds the curse on enemies in the area, so one cast keeps it (src/skill-coverage.js: curse uptime is continuous).
  ctx.triggers.push({ key: "curse", actor: "player", label: `${skill} (Preparation every ${interval} s)`, intervalSeconds: interval, effects: [{ kind: "buff", buff: "curse", seconds: Infinity }] });
  driveDotState(ctx, "curse", "curse", DOT_STATE_WORDS.curse);
  ctx.reported("curse").events = `Preparation's first check (node 206, inCdOnCreating false) casts it on tick 1; one cast holds it`;
}

// Per-ailment-type lines (W10 step 4a): every line that counts the dummy's ailment types, each body read the planner's way (src/line-conditions.js):
// "for every type of Ailment the enemy has" (condition ailmentTypes: Warlock (6,3), Dirty Tricks, Elder Sage Girdle) counts every type, "for each
// type of Elemental Ailment" (elementalAilmentTypes: Goddess of Knowledge's penetration) the Elemental ones (game keyword 101: Ignite, Frostbite,
// Freeze, Numbed). An increased, additional or penetration body is its per-type value × the types held now (the planner's factor, a sum; "per
// Ailment on enemies, up to" capped at its count), a "(multiplies)" body (1 + X%)^n (the planner's power). n counts each type on the dummy on this
// tick: a type your hits (or the follower's) keep, held from its own inflicting hit for the ailment's duration; a type only your Minions keep
// (src/minion-ailment-types.js), its share of the tick: the trigger bus's hold from their landings when it drives 1000047 (W10 step 3c), else the
// planner's uptime (nothing on the layers runs their ailments). The hit bodies come out of each hit's ledger (a penetration body out of the
// resistance step, as penetrationLayer does); the Minion bodies ("When Minions deal damage, …") reach the Minions' paths as their factor over the
// planner's (minionTypeModifiers, src/tick-minions.js: a Minion path carries the planner's per-use value). A DoT body keeps the planner's reading
// (trauma-build's "+X% additional Ailment Damage (multiplies)": the beam's types would need the loop's ailment runs, not hit events).
const TYPE_CONDITIONS = new Set(["ailmentTypes", "elementalAilmentTypes"]);
const ELEMENTAL_AILMENT_TYPES = new Set(["Ignite", "Frostbite", "Freeze", "Frozen", "Numbed"]);
// The types held on this tick from a count's entries (the engine's count rule, src/tick-engine.js modifierAmount).
const typesHeldAt = (world, entries) => entries.reduce((sum, entry) => sum + (entry.held ? 1 : entry.level ? entry.level(world) : (world.buffs.get(entry.buff)?.stacks || 0) > 0 ? 1 : 0), 0);
// A body's factor at n types: (1 + X%)^n multiplied, else 1 + X% × min(cap, n).
const typeFactorAt = (line, n) => line.multiplies ? (1 + line.perType / 100) ** n : 1 + line.perType * Math.min(line.capCount ?? Infinity, n) / 100;

export function ailmentTypeLayer(ctx) {
  if (!ctx.isLive("ailmentTypes")) return;
  const state = ctx.planner.lineEffects?.state || {};
  const sources = (ctx.planner.lineEffects?.lines || []).filter((line) => TYPE_CONDITIONS.has(line.condition) && line.status === "In calc" && line.active !== false && (line.bodies || []).some((body) => body.derivedText));
  if (!sources.length) return;
  const buffs = enemyBuffSet(state);
  const all = buffs?.types() ?? state.enemyAilments ?? [];
  const elemental = buffs ? buffs.types("ElementalAilment") : all.filter((type) => ELEMENTAL_AILMENT_TYPES.has(type));
  // A type only your Minions keep: held by the trigger bus from their landings (W10 step 3c), else at the planner's uptime.
  const fromBus = (type) => Boolean(ctx.bus?.ownsMinionAilment?.(type));
  // (With TLI_BUFF_SET=off: the planner's own map of the types only your Minions keep, with their uptime.)
  const minionUptime = state.enemyAilmentUptime || {};
  const minionOnly = (type) => buffs ? buffs.heldOnlyBy(type, "minion", { stage: "model" }) : Object.prototype.hasOwnProperty.call(minionUptime, type);
  const minionShare = (type) => buffs ? buffs.share(type, { stage: "model" }) : Number(minionUptime[type]) || 0;
  const entryOf = (type) => fromBus(type) ? { level: (world) => world.bus.share(type) } : minionOnly(type) ? { level: () => minionShare(type) } : { buff: `ailment:${type}` };
  const minions = (ctx.planner.minions || []).filter((minion) => minion?.modeled);
  const minionLists = (minion) => (minion.skills || []).flatMap((skill) => [...(skill.increased || []), ...(skill.additional || [])]);
  const report = ctx.reported("ailmentTypes"), described = [];
  let any = false;
  ctx.ailmentTypeMinion = [];
  for (const source of sources) {
    const types = source.condition === "elementalAilmentTypes" ? elemental : all;
    const count = types.map(entryOf), multiplies = Boolean(source.params?.multiplies);
    const capCount = Number(source.params?.capCount) > 0 ? Number(source.params.capCount) : undefined;
    for (const body of source.bodies || []) {
      const perType = Number(String(body.body ?? "").match(/^([+-]?[\d.]+)/)?.[1]);
      if (!body.derivedText || !Number.isFinite(perType) || !perType) continue;
      const read = { source: source.source, text: body.derivedText, perType, multiplies, capCount, count };
      const how = multiplies ? `(1 + ${perType}%)^n` : `${perType}% × n${capCount ? ` (n up to ${capCount})` : ""}`;
      let reached = false;
      for (const target of ctx.targets) {
        if (/Resistance Penetration$/.test(body.derivedText)) {
          // Through the resistance step: each part's static factor loses the planner's held penetration and the modifier puts back the loop's.
          const value = Number(body.derivedText.match(/^\+([\d.]+)%/)?.[1]);
          const holders = value > 0 ? target.parts.filter((part) => inList(target.componentOf(part)?.penetration, read)) : [];
          if (!holders.length) continue;
          for (const part of holders) {
            const component = target.componentOf(part), net = part.netResistancePercent ?? component.resistancePercent - component.penetrationPercent;
            part.base *= (100 - net - value) / (100 - net);
            part.netResistancePercent = net + value;
          }
          target.modifiers.push({ source: source.source, text: body.derivedText, layer: "penetration", liveKey: "ailmentTypes", count, linear: true, ...(capCount ? { capCount } : {}), percent: perType, parts: holders.map((part) => part.key), steadyAmount: value });
          if (!reached) report.lines.push({ layer: "penetration", source: source.source, text: body.derivedText, value });
          reached = true;
          continue;
        }
        for (const line of target.claim("ailmentTypes", (item) => item.source === source.source && item.text === body.derivedText)) {
          target.addModifier(line, { layer: line.layer === "increased" ? "increased" : "additional", count, percent: perType, ...(multiplies ? {} : { linear: true, ...(capCount ? { capCount } : {}) }), steadyAmount: line.value });
          reached = true;
        }
      }
      // A Minion body: kept for src/tick-minions.js when a modeled Minion's skill holds it.
      const onMinions = minions.some((minion) => minionLists(minion).some((item) => item.source === read.source && item.text === read.text));
      if (onMinions) { ctx.ailmentTypeMinion.push(read); report.lines.push({ layer: "minion", source: source.source, text: body.derivedText, value: Number(body.derivedText.match(/^\+([\d.]+)%/)?.[1]) || 0 }); }
      if (reached || onMinions) { any = true; described.push(`${source.source} ${how}${onMinions && !reached ? " (Minions)" : onMinions ? " (and its Minions)" : ""}`); }
    }
  }
  if (!any || !ctx.first("ailmentTypes")) return;
  const eventTypes = [...new Set([...all, ...elemental])].filter((type) => !fromBus(type) && !minionOnly(type));
  // (A type a gated Blessing gain already holds, placeHitGains, keeps that one event.)
  for (const type of eventTypes) if (!ctx.targetStateEvents?.has(type)) addAilmentEvent(ctx, type, { kind: "buff", buff: `ailment:${type}`, seconds: AILMENT_SECONDS[type] ?? 4 }, stateDealt(type));
  ctx.ailmentTypeEvents = new Set([...(ctx.ailmentTypeEvents || []), ...eventTypes]);
  const minionTypes = [...new Set([...all, ...elemental])].filter((type) => fromBus(type) || minionOnly(type));
  report.events = `${described.join("; ")}, with n the ailment types held now: ${eventTypes.join(", ")}, each on its own inflicting hit${minionTypes.length ? `; ${minionTypes.join(", ")} only your Minions keep, at ${minionTypes.some(fromBus) ? "the trigger bus's share from their landings" : "the planner's uptime"}` : ""}`;
}

/**
 * The per-type Minion bodies on one Minion skill's path (W10 step 4a; src/tick-minions.js): the path's base holds the planner's per-use value, so
 * each body goes on as its factor at the types held now over the planner's: an additional one (1 + X%)^n ÷ its held factor, an increased one
 * (100 + I − held + X × n) ÷ (100 + I) on the skill's increased pool I. steadyAmount 0: at the planner's count the factor is 1.
 */
export function minionTypeModifiers(ctx, minion, skillName) {
  const lines = ctx?.ailmentTypeMinion || [];
  const skill = (minion?.skills || []).find((item) => item.name === skillName);
  if (!lines.length || !skill) return [];
  const out = [];
  for (const line of lines) {
    const additional = (skill.additional || []).find((item) => item.source === line.source && item.text === line.text);
    const increased = (skill.increased || []).find((item) => item.source === line.source && item.text === line.text);
    if (additional) {
      const held = 1 + (Number(additional.value) || 0) / 100;
      if (held > 0) out.push({ source: line.source, text: `${line.text} (Minions), at the ailment types held now`, liveKey: "ailmentTypes", layer: "additional", steadyAmount: 0, amount: (world) => (typeFactorAt(line, typesHeldAt(world, line.count)) / held - 1) * 100 });
    }
    if (increased) {
      const pool = 100 + (Number(skill.increasedSum) || 0), held = Number(increased.value) || 0;
      if (pool > 0) out.push({ source: line.source, text: `${line.text} (Minions), at the ailment types held now`, liveKey: "ailmentTypes", layer: "additional", steadyAmount: 0, amount: (world) => ((pool - held + (typeFactorAt(line, typesHeldAt(world, line.count)) - 1) * 100) / pool - 1) * 100 });
    }
  }
  return out;
}

export function markLayer(ctx) {
  // The Mark's chance per crit from the dummy's unit buff set (W8 step 3), else the planner's crit source.
  const buffs = enemyBuffSet(ctx.planner.lineEffects?.state);
  const { mark } = ctx.planner, line = mark?.critOnlyLine, source = buffs ? buffs.seriesOf("Mark") : mark?.sources?.find((item) => item.on === "crit");
  if (!ctx.isLive("mark") || !line || !source) return;
  let any = false;
  for (const target of ctx.targets) {
    if (!target.crit) continue;
    target.crit.onlyFactor /= 1 + line.value / 100;
    target.modifiers.push({ source: line.source, text: line.text, buff: "mark", layer: "critOnly", liveKey: "mark", percent: line.value, steadyAmount: line.value });
    // No published duration: held once a crit lands it, as the planner's best case.
    target.onHit.push({ kind: "chance", key: "mark", probability: source.chancePercent / 100 * target.hit.crit.chancePercent / 100, effects: [{ kind: "buff", buff: "mark", seconds: Infinity }] });
    any = true;
  }
  if (!any) return;
  ctx.reported("mark").lines.push({ layer: "crit", source: line.source, text: line.text, value: line.value });
  driveDotState(ctx, "mark", "mark", DOT_STATE_WORDS.mark);
  ctx.reported("mark").events = `${source.chancePercent}% per crit determination through the accumulator; held after that (no published duration)`;
}

// "+X% Elemental Resistance Penetration when hitting an enemy with Elemental Damage, stacking up to N times" (Dreamweaver): own stacks gained on
// hits (record 747307 row 2: 1000030 on [Elemental, Hit], once a frame, node 306 mode 3, 4 s each, up to 4), so gained only from the dummy: from 0 at
// engagement, built from the first hit on (census C9, user decision 2026-11-15; before, full at engagement with prebuiltSelfBuffs). They go through the resistance step (layer "penetration"):
// each part's static factor loses the stacks' share and takes it back per stack. The "recently" is read as 4 s; hits renew them every fraction of
// a second, so nothing depends on it.
export function penetrationLayer(ctx) {
  if (!ctx.isLive("penetrationStacks")) return;
  const stacking = (ctx.planner.lineEffects?.lines || []).filter((line) => line.condition === "hitsWithType" && line.status === "In calc");
  const taken = [];
  stacking.forEach((source, index) => {
    const body = (source.bodies || []).find((item) => /^\+[\d.]+% .*Resistance Penetration$/.test(item.derivedText || ""));
    const value = Number(String(body?.derivedText).match(/^\+([\d.]+)%/)?.[1]), stacks = source.params?.stacks;
    if (!(value > 0) || !(stacks > 0)) return;
    const buff = `penetration:${index}`;
    let any = false;
    for (const target of ctx.targets) {
      const holders = target.parts.filter((part) => inList(target.componentOf(part)?.penetration, { source: source.source, text: body?.derivedText }));
      if (!holders.length) continue;
      for (const part of holders) {
        const component = target.componentOf(part), net = part.netResistancePercent ?? component.resistancePercent - component.penetrationPercent;
        part.base *= (100 - net - value) / (100 - net);
        part.netResistancePercent = net + value;
      }
      target.modifiers.push({ source: source.source, text: body.derivedText, buff, perStack: true, layer: "penetration", liveKey: "penetrationStacks", percent: value / stacks, parts: holders.map((part) => part.key), steadyAmount: value });
      target.onHit.push({ kind: "buff", buff, seconds: RECENT_SECONDS, stacks: 1, maxStacks: stacks });
      any = true;
    }
    if (!any) return;
    // The DoTs that hold the line read the same stacks, fixed at each application (R5 of research/remediation-held-buffs-2026-11-21.md,
    // 2026-11-22; src/tick-ailments.js dotPath): the stacks build only on your Elemental hits, so a DoT applied before them reads none.
    (ctx.penetrationStacks ??= []).push({ buff, source: source.source, text: body.derivedText, value, stacks });
    ctx.reported("penetrationStacks").lines.push({ layer: "penetration", source: source.source, text: body.derivedText, value });
    taken.push(`+${value / stacks}% up to ${stacks}`);
  });
  if (taken.length) ctx.reported("penetrationStacks").events = `${taken.join(", ")}, through the resistance step; from 0 at engagement, from the first hit (gained only from the dummy)`;
}

// The recount's timed effects on a hit (src/timed-effects.js: pact and kismet effects on their own clocks, Empower and hero timed parts), as one
// modifier reading the series the recount reads, divided by the effects a live layer on this hit carries itself. steadyAmount 0: the series is a
// factor relative to the sustained level the ledger holds.
export function timedLayer(ctx) {
  if (!ctx.isLive("timed")) return;
  const inputs = ctx.planner.dummyRecount?.inputs, timed = inputs?.timedEffects;
  if (!timed?.parts?.length) return;
  const effects = (ctx.planner.lineEffects?.combat?.timedEffects || []).filter((effect) => effect.active && effect.parts?.length);
  const EPS = 1e-9;
  const factorOf = (part, time) => { let index = 0; while (index + 1 < part.edges.length && part.edges[index + 1] <= time + EPS) index += 1; return part.factors[index]; };
  const seriesFactor = (share) => {
    const reaching = timed.parts.filter((part) => (!part.keys || part.keys.includes(share.key)) && (part.reach === "hit" ? share.hit : part.reach === "dot" ? !share.hit : true));
    if (!reaching.length) return null;
    const types = Object.entries(share.types || {}).filter(([, value]) => value > 0), rest = Math.max(0, 1 - types.reduce((sum, [, value]) => sum + value, 0));
    const product = (type, time) => reaching.filter((part) => !part.type || part.type === type || (part.type === "Elemental" && ["Fire", "Cold", "Lightning"].includes(type))).reduce((factor, part) => factor * factorOf(part, time), 1);
    return (time) => types.reduce((sum, [type, value]) => sum + value * product(type, time), 0) + rest * product(null, time);
  };
  const reachesShare = (part, share) => (!part.keys || part.keys.includes(share.key)) && (part.reach === "hit" ? share.hit : part.reach === "dot" ? !share.hit : true);
  const names = [];
  for (const target of ctx.targets) {
    const share = timed.shares?.[target.hit.key];
    if (!share) continue;
    const series = seriesFactor(share);
    if (!series) continue;
    const own = effects.filter((effect) => target.timedIds.has(effect.id)).flatMap((effect) => effect.parts).filter((part) => Number(part.percent) && reachesShare({ ...part, reach: part.reach || "all" }, share));
    // The series is anonymous (src/timed-effects.js recountTimedEffects drops the ids): when the live layers' parts are all that reach this hit,
    // there is nothing left to time here.
    if (own.length && own.length >= timed.parts.filter((part) => reachesShare(part, share)).length) continue;
    const live = own.length ? (time) => sourceFactorAt(own, share, time, partFactorAt) : () => 1;
    target.modifiers.push({ source: "Timed effects", text: `the recount's timed series on ${target.hit.name}${own.length ? ", without the effects live on this hit" : ""}`, liveKey: "timed", layer: "additional", steadyAmount: 0, amount: (world) => (series(world.frame * FRAME_SECONDS) / live(world.frame * FRAME_SECONDS) - 1) * 100 });
    names.push(target.hit.name);
  }
  if (names.length) ctx.reported("timed").events = `each pact, kismet, Empower and hero timed part at its schedule's level on this tick (src/timed-effects.js), the recount's own series, on ${names.join(", ")}`;
}

// Follower casts: one action per damage source at the planner's cadence, first cast ended at its use time. Strikes spread over the area's
// life when the skill text gives them. In the actor order, after the player's. Without layer followerActor each cast is taken at the rate
// the planner gives it, all from t = 0. With it the follower is one actor (client AI_SelectMercenarySkill, chunk 14): one cast at a time, each skill at
// its Split's use time, ready again after its cooldown from the press, the first ready skill after the last one used going next, slot 1 first. An area
// is not a gate: a recast replaces it (follower-area-recast). An area skill (src/follower-model.js followerDamageSources' `area`: Nether Grasp,
// Frost Terra, Lightning Storm, Tidewell; 2026-11-19) holds one area per cast on the engine (effect areaStream): its strikes every N s from one
// interval in (open question tick-area-ticks; Tidewell's Torrents on Split 204541's 0.8 s timer, at most 7) and its damage per second frame by
// frame over the area's life; a recast replaces the area and the run part of its next tick lands then. A ring pressing it sooner than the
// area ends deals the area's own tick rate: one held area's rate where the strikes fill the area (Nether Grasp 12 × 0.5 s = 6 s), one
// strike per interval where they do not (Tidewell 7 × 0.8 s = 5.6 s of a 6 s area), as the closed form (src/follower-model.js areaDamageUses).
export function followerProgram(ctx) {
  const follower = ctx.planner.follower;
  const oneActor = ctx.isLive("followerActor");
  const needed = ctx.isLive("followerCasts") || ctx.tidewell || ctx.paralysis || ctx.followerEvents.size || ctx.followerCastEvents.size || oneActor;
  if (!needed || !follower?.damageSources?.length || !ctx.first("follower")) return;
  const sources = new Map(follower.damageSources.map((source) => [source.skill, source]));
  const ringSkills = (follower.cadence || []).filter((entry) => entry.castsPerSecond > 0);
  const inRing = ctx.options.followerOrder === undefined || ctx.options.followerOrder === "ring";
  const queued = (entry) => ({ queue: "follower", useSeconds: entry.castSeconds, ...(inRing ? { ring: ringSkills.indexOf(entry), ringSize: ringSkills.length } : {}), ...(entry.cooldownSeconds > entry.castSeconds ? { cooldown: { baseSeconds: entry.cooldownSeconds } } : {}) });
  const order = oneActor ? ringSkills : follower.damageSources.map((source) => ({ skill: source.skill }));
  for (const entry of order) {
    const source = sources.get(entry.skill);
    // A skill with no modeled damage still takes the follower's time.
    if (!source) { ctx.actions.push({ key: `follower:${entry.skill}`, actor: "follower", label: entry.skill, ...queued(entry), effects: [] }); continue; }
    const live = ctx.isLive("followerCasts");
    const onStrike = ctx.followerEvents.get(source.skill) || [];
    const area = source.area;
    if (area) {
      // A held area: its strikes and its damage per second as streams one area at a time (a recast replaces them).
      const effects = [], streamKey = `follower-area:${source.key}`;
      const strikeKey = `${source.key}:strike`, dotKey = `${source.key}:dot`, dotTicks = Math.round(area.seconds * 30);
      if (live) {
        ctx.paths[source.key] = { label: source.name, kind: "hit", parts: [{ key: "hit", type: source.type, base: source.perUse, increasedPercent: 0, additionalFactor: 1 }], modifiers: [], working: { skill: source.skill, text: source.text, perUse: source.perUse, area: area.seconds, strikes: area.strikes?.count ?? 0 } };
        if (area.strikes) ctx.paths[strikeKey] = { ...ctx.paths[source.key], key: strikeKey, source: source.key, parts: [{ key: "hit", type: source.type, base: source.perUse * area.strikes.share / area.strikes.count, increasedPercent: 0, additionalFactor: 1 }] };
        if (area.dot) ctx.paths[dotKey] = { ...ctx.paths[source.key], key: dotKey, source: source.key, parts: [{ key: "hit", type: source.type, base: source.perUse * area.dot.share / dotTicks, increasedPercent: 0, additionalFactor: 1 }] };
      }
      if (area.strikes) effects.push({ kind: "areaStream", stream: `${streamKey}:strike`, everySeconds: area.strikes.everySeconds, count: area.strikes.count, effect: live ? { kind: "hit", path: strikeKey, onHit: onStrike } : { kind: "event", effects: onStrike } });
      // A DoT-only area keeps its one event per cast (no hits to carry them).
      else if (onStrike.length) effects.push({ kind: "event", effects: onStrike });
      if (area.dot && live) effects.push({ kind: "areaStream", stream: `${streamKey}:dot`, everySeconds: 1 / 30, count: dotTicks, effect: { kind: "hit", path: dotKey } });
      if (source.skill === "Tartarus: Tidewell" && ctx.tidewell) effects.push({ kind: "buff", buff: "tidewell", seconds: ctx.tidewell.seconds });
      const coercion = ctx.paralysis && source.skill === ctx.paralysis.skill;
      ctx.actions.push({
        key: source.key, actor: "follower", label: source.name, ...(oneActor ? queued(entry) : { useSeconds: 1 / source.usesPerSecond, firstUseSeconds: source.firstUseSeconds }),
        ...(coercion ? { pressEffects: [{ kind: "buff", buff: "paralysis", seconds: ctx.paralysis.seconds }] } : {}), effects
      });
      continue;
    }
    const strikes = String(source.text).match(/(\d+) (?:strikes|Torrents) \(every ([\d.]+) s/);
    const printed = strikes ? Number(strikes[1]) : 1;
    // Flame Core's shockwaves run between casts at the source's own rate, not one per press.
    const shockwaves = oneActor && /shockwaves/.test(String(source.text)) && source.usesPerSecond > entry.castsPerSecond;
    const every = shockwaves ? 1 / source.usesPerSecond : strikes ? Number(strikes[2]) : 0;
    // A recast replaces the area, so a cast lands the strikes that fit before the next press of the same skill.
    const count = shockwaves ? Math.max(1, Math.round(entry.periodSeconds * source.usesPerSecond)) : strikes && oneActor && entry.periodSeconds > 0 ? Math.min(printed, Math.max(1, Math.round(entry.periodSeconds / every))) : printed;
    if (live) ctx.paths[source.key] = { label: source.name, kind: "hit", parts: [{ key: "hit", type: source.type, base: source.perUse / printed, increasedPercent: 0, additionalFactor: 1 }], modifiers: [], working: { skill: source.skill, text: source.text, perUse: source.perUse, strikes: count } };
    const strike = live ? { kind: "hit", path: source.key, onHit: onStrike } : { kind: "event", effects: onStrike };
    // Once-per-cast events (the follower's Fervor grant, F1) ride the first strike only.
    const onCast = ctx.followerCastEvents.get(source.skill) || [];
    const firstStrike = onCast.length ? (live ? { ...strike, onHit: [...onStrike, ...onCast] } : { kind: "event", effects: [...onStrike, ...onCast] }) : strike;
    const effects = [firstStrike, ...Array.from({ length: count - 1 }, (_, index) => ({ kind: "delay", seconds: every * (index + 1), effects: [strike] }))];
    const coercion = ctx.paralysis && source.skill === ctx.paralysis.skill;
    ctx.actions.push({
      key: source.key, actor: "follower", label: source.name, ...(oneActor ? queued(entry) : { useSeconds: 1 / source.usesPerSecond, firstUseSeconds: source.firstUseSeconds }),
      ...(coercion ? { pressEffects: [{ kind: "buff", buff: "paralysis", seconds: ctx.paralysis.seconds }] } : {}), effects
    });
  }
  if (ctx.isLive("followerCasts")) ctx.reported("followerCasts").events = `${oneActor ? "the printed cast times in one queue" : "the planner's cadence"} and per-cast damage, strikes spread over the skill's area`;
  if (oneActor) ctx.reported("followerActor").events = `one cast at a time, each ready again after its cooldown from the press; ${ctx.options.followerOrder === "slot" ? "the first ready in slot order goes next" : ctx.options.followerOrder === "ready" ? "the skill ready longest goes next" : "the first ready after the last one used goes next (client AI_SelectMercenarySkill)"}; from slot 1: ${order.map((entry) => entry.skill).join(", ")}`;
}

// True Flame Immolation's Blessing cycle as events (chunk 15 session 3; src/true-flame-blessing-cycle.js holds the planner's time average):
// each cast reads the Focus and Tenacity stacks held (the hit's base is 233 per stack, its per-stack lines read them), removes every stack and
// grants ⌊max × 2.5% × CDR%⌋ of each back; the build's other gains run between casts at their rate, or fill to max (the planner's convention).
// With CDR ≥ 40% the refill is full, so the events reproduce the planner's held stacks exactly; below it the stacks saw-tooth between casts.
export function trueFlameLayer(ctx) {
  const target = ctx.targets.find((item) => item.hit.name === "True Flame Immolation" && item.hit.rate?.usesPerSecond > 0);
  const entries = ownBlessingEntries(ctx.planner).filter((entry) => ["Focus", "Tenacity"].includes(entry.name) && entry.consumptionCycle?.source === "True Flame Immolation");
  if (!target || entries.length !== 2) return;
  const stacksOf = (world, key) => world.buffs.get(key)?.stacks || 0;
  const held = entries.reduce((sum, entry) => sum + (entry.consumptionCycle.held ?? entry.stacks), 0);
  if (!(held > 0)) return;
  // The base reads the stacks at the cast: 233 × (Focus + Tenacity) against the planner's held total.
  target.modifiers.push({ source: "True Flame Immolation", text: `233 per Focus and Tenacity stack consumed (${held} held in the planner's cycle)`, liveKey: "trueFlame", layer: "additional", steadyAmount: 0, amount: (world) => ((stacksOf(world, "focus") + stacksOf(world, "tenacity")) / held - 1) * 100 });
  const tenacity = entries.find((entry) => entry.name === "Tenacity"), focus = entries.find((entry) => entry.name === "Focus");
  // Tenacity's per-stack line (Focus's is the Blessing layer's); Overload counts Focus stacks up to its cap.
  for (const line of target.claimPattern("trueFlame", /^Tenacity Blessing \(blessing model\)/)) target.addModifier(line, { buff: "tenacity", perStack: true, percent: line.value / (tenacity.consumptionCycle.held || tenacity.stacks), steadyAmount: line.value });
  for (const line of target.claimPattern("trueFlame", /additional damage for the supported skill × \d+ Focus Blessing stacks/)) {
    const per = Number((line.text.match(/^\+([\d.]+)% additional/) || [])[1]);
    if (per > 0) target.addModifier(line, { buff: "focus", perStack: true, percent: per, capPercent: line.value, steadyAmount: line.value });
  }
  // The cast: the hit reads the stacks, then every stack goes and the refill lands (Split 382981: fire_get_bless → fire_attack → remove → add).
  for (const entry of entries) {
    const buff = entry.name.toLowerCase(), cycle = entry.consumptionCycle, max = cycle.maxStacks ?? entry.maxStacks;
    target.after.push({ kind: "consume", buff, stacks: 1e9 });
    const refill = cycle.fills ? max : cycle.refill ?? 0;
    if (refill > 0) target.after.push({ kind: "buff", buff, seconds: Infinity, stacks: refill, maxStacks: max, layered: true });
    // Other gains between casts at their rate (a timed line, an Elixir cast): one stack per 1 ÷ rate s.
    if (cycle.gainPerSecond > 0 && !cycle.fills && ctx.first(`trueFlameGain:${buff}`)) ctx.periodics.push({ key: `trueFlameGain:${buff}`, actor: "player", label: `${entry.name} Blessing gains between True Flame casts`, intervalSeconds: 1 / cycle.gainPerSecond, effects: [{ kind: "buff", buff, seconds: Infinity, stacks: 1, maxStacks: max, layered: true }] });
    if (ctx.prebuilt && buff === "tenacity" && ctx.first("tenacityStart")) ctx.initialBuffs.push({ buff, stacks: cycle.held ?? entry.stacks, seconds: Infinity, layered: true });
  }
  ctx.reported("trueFlame").events = `each cast reads Focus ${focus.consumptionCycle.held} and Tenacity ${tenacity.consumptionCycle.held} (the planner's held stacks), removes them all and grants ${focus.consumptionCycle.refill} / ${tenacity.consumptionCycle.refill} back (${Math.round(focus.consumptionCycle.cooldownRecoveryPercent * 100) / 100}% Cooldown Recovery Speed)`;
}

// Thea – Wisdom of The Gods: God's Boon consumes every Focus layer (Split 349699) on the loop when another gain source refills them at a
// measured rate (src/thea-traits.js godsBoonCycle eventRefill: Magister's Focus per Spell Burst activation). The planner's sustained figure
// holds the cycle's average; the loop's own Focus gains (blessingLayer's periodics) refill the layers after each God's Boon hit, so the dips
// land where they are (4 T Thea audit G7, 2026-11-23; before, nothing on the loop consumed Focus and it sat at max). The cycle-only case keeps
// its timed steps (src/thea-traits.js "theaFocus") and adds nothing here.
export function theaGodsBoonLayer(ctx) {
  const cycle = ctx.planner.lineEffects?.state?.thea?.wisdom?.cycle;
  if (!cycle?.eventRefill || !ctx.isLive("blessings")) return;
  const target = ctx.targets.find((item) => item.hit.name === "God's Boon" && item.hit.rate?.usesPerSecond > 0);
  if (!target) return;
  target.after.push({ kind: "consume", buff: "focus", stacks: 1e9 });
  ctx.reported("blessings").godsBoon = `God's Boon's hit consumes every Focus layer (every ${cycle.periodSeconds} s); the Focus gains refill them`;
}

// Another unit's Ignite on the dummy (10 T Barrier Burst triage L1, 2026-11-18). "+X% Ignite Chance against enemies that haven't been Ignited"
// (record 2214789: node 108 on field 2006480 gated on the target not in state 4000130, which any Ignite on it carries, whoever inflicted it) is rolled
// only while the dummy holds no Ignite. Your own Ignite is the ailment run's held probability (src/tick-engine.js applyAilment); the follower's is
// a buff its inflicting skill's strikes put on the dummy for an Ignite's 4 s (each strike rolls its Additional Ignite at +100%: held, as the
// planner holds every follower ailment); your Minions' at their steady share (the static blend in the stream's chance). A follower Ignite whose
// skill is not on the loop gates nothing here (your Ignite then re-applies after it lapses; listed). Provisional: open question
// ignite-not-ignited-gate.
export const OTHERS_IGNITE_BUFF = "others:Ignite";
const FOLLOWER_SKILL = /^Follower: (.+?) [IVX]+\b/;
export function othersIgniteLayer(ctx) {
  if (!ctx.isLive("othersIgnite") || !ctx.first("othersIgnite")) return;
  const { planner } = ctx;
  const gated = (planner.ailments?.ignite?.appliers || []).some((applier) => applier.notActiveChancePercent !== undefined && !applier.blocked && applier.applicationsPerSecond > 0);
  // The True Flame core on the loop (afflictionFireLayer) reads whether the dummy is Ignited by anyone, so it needs the follower's Ignite too.
  const ignitedBy = planner.afflictionFireHits?.state?.ignitedBy ?? null;
  if (!gated && !(ctx.isLive("afflictionFire") && ignitedBy && trueFlameApplied(planner))) return;
  const sources = new Set((planner.follower?.damageSources || []).map((source) => source.skill));
  // The follower's Ignite markers (the planner's own reading, src/ailment-applications.js othersIgniteHolds), named by their skill.
  const skills = [...new Set((planner.ailments?.ignite?.notActiveFollowerSources || ignitedBy?.followerSources || []).map((source) => String(source).match(FOLLOWER_SKILL)?.[1]).filter(Boolean))];
  const placed = skills.filter((skill) => sources.has(skill)), missing = skills.filter((skill) => !sources.has(skill));
  for (const skill of placed) {
    if (!ctx.followerEvents.has(skill)) ctx.followerEvents.set(skill, []);
    ctx.followerEvents.get(skill).push({ kind: "buff", buff: OTHERS_IGNITE_BUFF, seconds: AILMENT_SECONDS.Ignite });
  }
  const minionShare = Math.max(0, Math.min(1, Number(planner.ailments?.ignite?.notActiveMinionShare ?? ignitedBy?.minionShare) || 0));
  ctx.othersIgnite = { buff: placed.length ? OTHERS_IGNITE_BUFF : null, followerSkills: placed, followerUnplaced: missing, minionShare, gated };
  ctx.reported("othersIgnite").events = `your not-Ignited chance rolls only while the dummy holds no Ignite: your own (the run's held probability)${placed.length ? `, the follower's (${placed.join(", ")}: each strike puts its Ignite on the dummy for ${AILMENT_SECONDS.Ignite} s)` : ""}${minionShare > 0 ? `, your Minions' (${Math.round(minionShare * 1000) / 10}% of the time, a static share)` : ""}${missing.length ? `; the follower's ${missing.join(", ")} is not on the loop, so its Ignite gates nothing here` : ""} (open question ignite-not-ignited-gate)`;
}

// The True Flame core's and Magmaskull's Affliction hit lines on the loop (10 T Barrier Burst triage L1 (B), user-approved 2026-11-18; src/affliction-
// fire-hits.js). The planner holds them at its steady rating from the first hit; the windows and the recount start on a clean dummy (ailments and
// Affliction build from zero), so here each reads the loop's state. True Flame (record 863429: trigger 1000031 on a hit against a target in state
// 4000130, node 632 from field 53, the target's Affliction points, linear): its held value × the rating now ÷ the planner's × the probability the
// dummy is Ignited by anyone now: your Ignite's held probability, the follower's Ignite (othersIgniteLayer's buff; one whose skill is not on the loop
// counts as held, the planner's reading), your Minions' share, read as independent. Magmaskull's (record 16021013: node 184, the target holds buff
// 400): in full while the dummy has Affliction (rating > 0); its cap is in the value, Magmaskull's first infliction (1000022) in the rating. Only
// where the engine runs the rating (afflictionModel "simulated"); the sustained figure stays the closed form. Provisional: open question
// tick-affliction-fire-hit-live.
export const TRUE_FLAME_HIT_SOURCE = "Core talent: True Flame (Affliction on an Ignited dummy)";
const MAGMASKULL_HIT_SOURCE = /: Affliction's added effect$/;
// Magmaskull's corroded "+X% additional Hit Fire Damage to enemies with Max Affliction" (record 3968477, target state 4000900; 5 T Berserking audit
// G4, 2026-11-30): in full while the loop's rating is at Max Affliction (100), as Pain Amplification's DoT gate (src/tick-ailments.js).
const MAX_AFFLICTION_HIT_SOURCE = /: against Max Affliction$/;
function trueFlameApplied(planner) {
  return Object.values(planner.afflictionFireHits?.bySetup || {}).some((entries) => (entries || []).some((entry) => entry.key === "trueFlame" && entry.applied));
}
export function afflictionFireLayer(ctx) {
  if (!ctx.isLive("afflictionFire") || !ctx.first("afflictionFire")) return;
  const { planner } = ctx, state = planner.afflictionFireHits?.state, inputs = planner.dummyRecount?.inputs;
  if (!(state?.afflictionRating > 0) || inputs?.options?.afflictionModel !== "simulated" || !(inputs.afflictionPerSecond > 0)) return;
  const heldRating = state.afflictionRating, others = ctx.othersIgnite || null;
  const minionShare = Math.max(0, Math.min(1, Number(others?.minionShare ?? state.ignitedBy?.minionShare) || 0));
  // A follower Ignite the loop cannot time (its skill is not on it) is held, as the planner holds it.
  const followerAlways = Boolean(others?.followerUnplaced?.length);
  const ownHeld = (world) => { const run = world.ailmentRuns?.get("ignite"); return Math.max(0, Math.min(1, run?.store?.held ?? run?.chain?.held ?? 0)); };
  const followerHeld = (world) => followerAlways || (others?.buff && (world.buffs.get(others.buff)?.stacks || 0) > 0) ? 1 : 0;
  const ignited = (world) => 1 - (1 - ownHeld(world)) * (1 - followerHeld(world)) * (1 - minionShare);
  const rating = (world) => Math.max(0, Number(world.affliction?.rating) || 0);
  const counts = { trueFlame: 0, magmaskull: 0, maxAffliction: 0 };
  for (const target of ctx.targets) {
    for (const line of target.claim("afflictionFire", (item) => item.source === TRUE_FLAME_HIT_SOURCE)) {
      target.addModifier(line, { percent: line.value, amount: (world) => line.value * rating(world) / heldRating * ignited(world), steadyAmount: line.value });
      counts.trueFlame += 1;
    }
    for (const line of target.claim("afflictionFire", (item) => MAGMASKULL_HIT_SOURCE.test(item.source))) {
      target.addModifier(line, { percent: line.value, amount: (world) => rating(world) > 0 ? line.value : 0, steadyAmount: line.value });
      counts.magmaskull += 1;
    }
    for (const line of target.claim("afflictionFire", (item) => MAX_AFFLICTION_HIT_SOURCE.test(item.source))) {
      target.addModifier(line, { percent: line.value, amount: (world) => rating(world) >= 100 - 1e-9 ? line.value : 0, steadyAmount: line.value });
      counts.maxAffliction += 1;
    }
  }
  if (!counts.trueFlame && !counts.magmaskull && !counts.maxAffliction) return;
  const ignitedBy = ["your Ignite's held probability", others?.buff ? `the follower's Ignite (${others.followerSkills.join(", ")})` : "", followerAlways ? `the follower's ${others.followerUnplaced.join(", ")} held (not on the loop)` : "", minionShare > 0 ? `your Minions' (${Math.round(minionShare * 1000) / 10}%)` : ""].filter(Boolean).join(", ");
  ctx.reported("afflictionFire").events = [counts.trueFlame ? `True Flame: its value × the rating now ÷ ${Math.round(heldRating * 1000) / 1000} × the dummy Ignited by anyone (${ignitedBy})` : "", counts.magmaskull ? "Magmaskull: in full while the dummy has Affliction" : "", counts.maxAffliction ? "the Max Affliction line: in full while the rating is at 100" : ""].filter(Boolean).join("; ") + "; from a clean dummy (open question tick-affliction-fire-hit-live)";
}

// "+X% Fire Penetration against Ignited enemies" (records 101010706 / 391400: attr 5104 mod 1, `mine` empty, the target in state Ignited 4000130) on
// your other Fire skills on the Scorching Beam path (src/build-mechanics.js ignitedFirePenetrationOtherLines, 6fd090e; listed as
// planner.ignitedFirePenetration): the planner holds it at the steady Ignited share from the first hit; the windows and the recount start on a
// clean dummy, so here it reads the dummy's Ignite on the loop (reach census follow-up, 2026-11-25). A hit's resistance step takes out the held
// share and adds back the full value × the probability the dummy is Ignited by anyone now: your Ignite's held probability, the follower's Ignite
// (othersIgniteLayer's buff; one whose skill is not on the loop held, as the planner holds it), your Minions' share (static). A Fire skill DoT's
// ledger copy is the same write read at the DoT record's build (R4's reading: fixed at each application; src/tick-ailments.js). The generic
// Ignite's copy stays held (an Ignite record ticks only on an Ignited target: the beam Ignite's reading, 372ccfd). Sustained unchanged.
// Off the beam path the combat pass's copy (src/combat-states.js, the same records; planner.ignitedFirePenetration from its `ignitedFullValue`)
// is read the same way (reach census third follow-ups, 2026-11-25).
export function ignitedOnLoop(ctx) {
  const { planner } = ctx, others = ctx.othersIgnite || null, set = enemyBuffSet(planner?.mechanics?.enemyAilments);
  const followerShare = set ? set.share("Ignite", { by: ["follower"] }) : 0;
  const minionShare = Math.max(0, Math.min(1, Number(others?.minionShare ?? (set ? set.share("Ignite", { by: ["minion"] }) : 0)) || 0));
  // The follower's Ignite: its buff on the loop when othersIgniteLayer placed it, else held at the planner's share.
  const followerHeld = others?.buff ? (world) => (world.buffs.get(others.buff)?.stacks || 0) > 0 ? 1 : 0 : () => (others?.followerUnplaced?.length ? 1 : followerShare);
  const ownHeld = (world) => { const run = world.ailmentRuns?.get("ignite"); return Math.max(0, Math.min(1, run?.store?.held ?? run?.chain?.held ?? 0)); };
  return (world) => 1 - (1 - ownHeld(world)) * (1 - followerHeld(world)) * (1 - minionShare);
}
export function ignitedPenetrationLayer(ctx) {
  if (!ctx.isLive("ignitedPenetration") || !ctx.first("ignitedPenetration")) return;
  const gate = ctx.planner.ignitedFirePenetration;
  if (!gate?.lines?.length || !(gate.share > 0)) return;
  const ignited = ignitedOnLoop(ctx);
  let count = 0;
  for (const target of ctx.targets) {
    for (const line of gate.lines) {
      const holders = target.parts.filter((part) => inList(target.componentOf(part)?.penetration, line));
      if (!holders.length) continue;
      for (const part of holders) {
        const component = target.componentOf(part), net = part.netResistancePercent ?? component.resistancePercent - component.penetrationPercent;
        part.base *= (100 - net - line.value) / (100 - net);
        part.netResistancePercent = net + line.value;
      }
      target.modifiers.push({ source: line.source, text: line.text, layer: "penetration", liveKey: "ignitedPenetration", amount: (world) => line.full * ignited(world), parts: holders.map((part) => part.key), steadyAmount: line.value });
      ctx.reported("ignitedPenetration").lines.push({ layer: "penetration", source: line.source, text: line.text, value: line.value });
      count += 1;
    }
  }
  // The DoT copies (src/tick-ailments.js dotIgnitedPenetration) read the same gate.
  ctx.ignitedPenetration = { lines: gate.lines, ignited };
  const dots = (ctx.planner.skillDots || []).filter((dot) => gate.lines.some((line) => inList(dot.shared?.ledger?.penetration, line))).length;
  if (!count && !dots) return;
  ctx.reported("ignitedPenetration").events = `${[count ? `${count} hit line(s)` : "", dots ? `${dots} skill DoT(s), fixed at each application` : ""].filter(Boolean).join(", ")}: the full value × the dummy Ignited by anyone now (your Ignite's held probability${ctx.othersIgnite?.buff ? ", the follower's Ignite buff" : ""}), from a clean dummy; the steady figure keeps the ${Math.round(gate.share * 1000) / 10}% share`;
}

// Buff 3441 (Fire Infiltration) on the loop (reach census fourth follow-ups, 2026-11-25). Header: subtype 1, key mode 1 (one instance whoever
// casts it), cap 1, stack mode 1 (a new application replaces the held one: a fresh 10 s), duration 10 s at every level, no duration or effect
// scale attributes, tags [5200074, 5200086] (no 5100310: Skill Effect Duration does not reach it). Record 885067264 applies it on each of your
// Fire damage events (1000030, once a frame per target) while the dummy is Ignited, so it is held until 10 s after the last such event. Read here
// as the probability the dummy has been Ignited at some frame of the last 10 s, with your Fire damage on each frame it was (inferred: your own
// Ignite's ticks are Fire damage events of yours; with only another unit's Ignite your hits may land less often):
//   - your own Ignite: held now, plus the run's mass whose Ignite ended within the window and has not been re-Ignited. Each frame the mass the
//     run's timer expires enters a ring by its lapse frame; each fresh application (the run's `freshHeld`, drawn from the absent mass, this
//     frame's expiries included) thins every entry by the same fraction, as the attempt's chance does not depend on when the Ignite lapsed
//     (exact in expectation for the run's rule after each frame's sample; a read inside a frame approximates that frame's own attempts);
//   - the follower's Ignite: its loop buff (othersIgniteLayer) held within the window, else as ignitedOnLoop reads it;
//   - your Minions' share: static (no time structure), as ignitedOnLoop.
// The window: an Ignite lapsing on frame e was last held on frame e − 1, whose Fire damage put the 10 s (300 frames) buff then, held through
// frame e + 298. The sample runs after each frame's stages (the engine's samplers); a read inside frame g adds what lapsed on g itself.
export const INFILTRATION_HOLD_FRAMES = 10 * 30;
export function infiltrationTimer(ctx) {
  const others = ctx.othersIgnite || null, set = enemyBuffSet(ctx.planner?.mechanics?.enemyAilments);
  const followerShare = set ? set.share("Ignite", { by: ["follower"] }) : 0;
  const minionShare = Math.max(0, Math.min(1, Number(others?.minionShare ?? (set ? set.share("Ignite", { by: ["minion"] }) : 0)) || 0));
  // Ages 1 … 299 frames since the Ignite was last held: the expiries of the last 299 frames.
  const span = INFILTRATION_HOLD_FRAMES - 1;
  const runOf = (world) => { const run = world.ailmentRuns?.get("ignite"); return run?.store ?? run?.chain ?? null; };
  const heldOf = (run) => Math.max(0, Math.min(1, run?.held ?? 0));
  const states = new WeakMap();
  const stateOf = (world) => { let state = states.get(world); if (!state) states.set(world, state = { ring: new Float64Array(span), head: 0, sum: 0, held: 0, frame: 0, followerFrame: -Infinity }); return state; };
  const followerBuff = (world) => others?.buff ? (world.buffs.get(others.buff)?.stacks || 0) > 0 : false;
  const sample = (world) => {
    const state = stateOf(world), run = runOf(world), held = heldOf(run);
    const fresh = run && run.freshFrame === world.frame ? Math.max(0, run.freshHeld || 0) : 0;
    // The run expires its timers before this frame's attempts (the DoT pass), so the fresh mass is drawn from the absent mass with this frame's
    // expiries in it: every entry, the new one too, thins by fresh ÷ (absent before + expired).
    const expired = Math.max(0, state.held + fresh - held), absent = 1 - state.held + expired;
    const thin = absent > 1e-15 ? Math.max(0, 1 - fresh / absent) : 1;
    state.head = (state.head + 1) % span;
    state.ring[state.head] = expired;
    if (thin < 1) for (let index = 0; index < span; index += 1) state.ring[index] *= thin;
    let sum = 0;
    for (let index = 0; index < span; index += 1) sum += state.ring[index];
    state.sum = sum;
    state.held = held;
    state.frame = world.frame;
    if (followerBuff(world)) state.followerFrame = world.frame;
  };
  const own = (world) => {
    const state = states.get(world), now = heldOf(runOf(world));
    if (!state) return now;
    if (state.frame === world.frame) return Math.min(1, now + state.sum);
    // Inside a frame not sampled yet (the hits and DoT ticks read here): the entries one frame older, the oldest out, and the mass that lapsed
    // on this frame (held at the last sample, not now) still hold; a fresh application on it thins them as the sample will (approximate within
    // the frame: its attempts are still running).
    const oldest = state.ring[(state.head + 1) % span], absent = 1 - state.held, thin = absent > 1e-15 ? Math.max(0, Math.min(1, (1 - now) / absent)) : 1;
    return Math.min(1, Math.max(now, state.held) + Math.max(0, state.sum - oldest) * thin);
  };
  const follower = (world) => {
    if (others?.buff) { if (followerBuff(world)) return 1; const state = states.get(world); return state && world.frame - state.followerFrame <= INFILTRATION_HOLD_FRAMES - 1 ? 1 : 0; }
    return others?.followerUnplaced?.length ? 1 : followerShare;
  };
  const held = (world) => 1 - (1 - own(world)) * (1 - follower(world)) * (1 - minionShare);
  return { sample, held };
}

// The Scorching Beam path's Fire Infiltration on your other Fire skills (reach census third follow-ups, 2026-11-25): Warlord (5,2) / its slate copy,
// record 885067264, trigger 1000030 on your Fire damage to a target in state Ignited 4000130, node 301 puts buff 3441 on the dummy (8a35130: a
// derived "+X% additional Fire Damage taken" line for the other skills, listed as planner.ignitedFireInfiltration with Weakness Infiltration's
// share lines that lift it, 326961760's holder 3410). The planner holds it from the first hit; on the loop the dummy starts clean, so its lines
// read the probability the dummy is Ignited now (ignitedOnLoop), on hits and on a Fire skill DoT's ticks (an enemy-side write: read at the tick,
// not fixed at the application; src/tick-ailments.js dotIgnitedInfiltration). Buff 3441 lasts 10 s past the hit that put it, so after an Ignite
// lapses it outlives the Ignite: since the fourth follow-ups (2026-11-25) the lines read buff 3441's own 10 s past the last Fire damage event to
// the Ignited dummy (infiltrationTimer).
// Off the beam path the combat pass's copy from the same record (src/combat-states.js `ignitedInfiltrationFull`, where it alone holds Fire
// Infiltration; planner.ignitedFireInfiltration `offBeam`) is read the same way, at its full value (reach census fourth follow-ups, 2026-11-25).
export function ignitedInfiltrationLayer(ctx) {
  if (!ctx.isLive("ignitedInfiltration") || !ctx.first("ignitedInfiltration")) return;
  const gate = ctx.planner.ignitedFireInfiltration;
  if (!gate?.lines?.length) return;
  const timer = infiltrationTimer(ctx), ignited = timer.held;
  ctx.samplers.push(timer.sample);
  const match = (line) => gate.lines.some((entry) => entry.source === line.source && entry.text === line.text);
  let count = 0;
  const fullOf = (line) => { const entry = gate.lines.find((item) => item.source === line.source && item.text === line.text); return Number.isFinite(entry?.full) ? entry.full : line.value; };
  for (const target of ctx.targets) for (const line of target.claim("ignitedInfiltration", match)) { const full = fullOf(line); target.addModifier(line, { amount: (world) => full * ignited(world), steadyAmount: line.value }); count += 1; }
  ctx.ignitedInfiltration = { lines: gate.lines, ignited };
  const dots = (ctx.planner.skillDots || []).filter((dot) => (dot.ledger?.taken || []).some(match)).length;
  if (!count && !dots) return;
  ctx.reported("ignitedInfiltration").events = `${[count ? `${count} hit line(s)` : "", dots ? `${dots} skill DoT(s), read at each tick` : ""].filter(Boolean).join(", ")}${gate.offBeam ? ": the Ignited dummy's Fire Infiltration off the beam path" : ": the beam path's Fire Infiltration"} (and the share lifting it) × buff 3441 held: the dummy Ignited by anyone within its 10 s, your Fire damage each frame it was, from a clean dummy`;
}

/** The general builders in their order; the Youga program interleaves its own among them (src/tick-youga-layers.js). */
export const GENERAL_ORDER = Object.freeze([aimLayer, swiftBoltLayer, spellAggressionLayer, periodicBurstLayer, blessingLayer, theaGodsBoonLayer, triggerBusLayer, skillAreaScheduleLayer, trueFlameLayer, tidewellLayer, consumedRecentlyLayer, paralysisLayer, frailLayer, frostbiteLayer, numbedLayer, curseLayer, ailmentTypeLayer, markLayer, penetrationLayer, incisiveLayer, othersIgniteLayer, afflictionFireLayer, ignitedPenetrationLayer, ignitedInfiltrationLayer, timedLayer, followerProgram]);

/** What stays held on purpose on any build, with why. */
export function generalHeldLayers(ctx) {
  const lines = ctx.planner.lineEffects?.lines || [];
  const named = (condition) => lines.filter((line) => line.condition === condition && line.status === "In calc").map((line) => ({ source: line.source, text: line.text }));
  const attacks = ctx.targets.filter((target) => !target.speedKey && target.hit.rate?.speedType === "attack-speed");
  return [
    { key: "hasten", label: "Hasten", reason: "\"Has Hasten\" is a permanent status with nothing to time, so its additional Cast Speed stays in the static speed", lines: lines.filter((line) => /^Has Hasten$/.test(line.text)).map((line) => ({ source: line.source, text: line.text })) },
    { key: "mobility", label: "After using Mobility Skills", reason: "user rule 2026-10-14: active whenever an enabled Mobility skill is on the board (best case), so nothing to time", lines: named("mobility") },
    { key: "aimEffect", label: "Aim effect stacks", reason: "Mass Effect and Well-Fought Battle stay at the planner's held stacks (own stacks): Aim is live, its size is not", lines: (ctx.planner.aim?.sources || []).map((line) => ({ source: line.source, text: line.category, value: line.value })) },
    ...(ctx.isLive("penetrationStacks") ? [] : [{ key: "penetration", label: "Penetration stacks", reason: "this run holds them at their full stacks; layer penetrationStacks puts them through the resistance step", lines: named("hitsWithType") }]),
    ...(attacks.length ? [{ key: "attackSpeed", label: "Attack Speed on attack skills", reason: "Aim, Periodic Burst and Agility Blessing also raise Attack Speed, but the weapon Attack Speed model has no live speed yet: these attack skills keep the planner's averaged use time", lines: attacks.map((target) => ({ source: target.hit.name, text: `${target.hit.rate.useModel}` })) }] : [])
  ];
}

/** The finished target: its path with the live parts and modifiers, and the events its uses and hits fire. */
export function finishTarget(target) {
  return {
    path: { ...target.path, parts: target.parts, modifiers: target.modifiers, ...(target.crit ? { crit: target.crit } : {}), ...(target.doubleDamage ? { doubleDamage: target.doubleDamage } : {}) },
    onUse: target.onUse, onHit: target.onHit, after: target.after, speedKey: target.speedKey, rateGroups: target.rateGroups, claimedKeys: target.claimedKeys()
  };
}

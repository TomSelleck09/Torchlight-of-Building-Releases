import { CURRENT_SEASON, MONSTER_LIFE, PER_TARGET_DPS_CAP, STANDARD_MAP_LIFE_FACTOR, supremeBossLife } from "./data/game/monster-life-ss14.js";
import { affixRecipesLoaded, interpretLine } from "./recipe-interpreter.js";
import { damageToLifeTerm } from "./damage-to-life.js";

// Timemark kill-time indicator of the stats sidebar (user-approved design 2026-12-03). Pure: no DOM, no storage access at import,
// nothing written to the planner. It compares the figures the sidebar already shows (Sustained, the Main skill's damage per use)
// with monster Life from the game tables (src/data/game/monster-life-ss14.js). Display only.

export const KILL_TIME_STORAGE_KEY = "tli-builder:killtime:v1";
export const KILL_TIME_TIERS = Object.freeze(["TM7", "TM8", "Profound", "DeepSpace"]);
export const KILL_TIME_BOSSES = Object.freeze(["TM7", "TM8", "Profound", "SS20"]);
// Saved boss keys of earlier versions: the combined "TM8/Profound Traveler" (split 2026-12-03, user decision) reads as the TM8 Traveler.
const LEGACY_BOSS_KEYS = Object.freeze({ TM8Profound: "TM8" });
// "none" switches each part off (user request 2026-12-03): no tier = no checks and no tier hover; no boss = no boss hover.
export const KILL_TIME_NONE = "none";
export const DEFAULT_KILL_TIME_PREFS = Object.freeze({ tier: "Profound", boss: "SS20", mapModifiers: true });

// The three checks: a basic monster dies to one use of the skill (near: one use deals ≥ 80% of its Life); an elite (Rare) within 3 s
// (near ≤ 3.6 s); the map Boss within 5 s (near ≤ 6 s). Near = within 20% of passing.
export const KILL_TIME_RULES = Object.freeze({
  basic: Object.freeze({ kind: "perUse", nearShare: 0.8 }),
  elite: Object.freeze({ kind: "seconds", seconds: 3, nearSeconds: 3.6 }),
  boss: Object.freeze({ kind: "seconds", seconds: 5, nearSeconds: 6 })
});
// No per-use figure for the skill (a beam, a DoT-only skill, Minions): one use is read as 0.1 s of Sustained.
export const FALLBACK_USE_SECONDS = 0.1;

export function normalizeKillTimePrefs(raw) {
  const value = raw && typeof raw === "object" ? { ...raw } : {};
  if (Object.hasOwn(LEGACY_BOSS_KEYS, value.boss)) value.boss = LEGACY_BOSS_KEYS[value.boss];
  return {
    tier: KILL_TIME_TIERS.includes(value.tier) || value.tier === KILL_TIME_NONE ? value.tier : DEFAULT_KILL_TIME_PREFS.tier,
    boss: KILL_TIME_BOSSES.includes(value.boss) || value.boss === KILL_TIME_NONE ? value.boss : DEFAULT_KILL_TIME_PREFS.boss,
    mapModifiers: typeof value.mapModifiers === "boolean" ? value.mapModifiers : DEFAULT_KILL_TIME_PREFS.mapModifiers
  };
}

/** Per-viewer choices (localStorage); any failure reads the defaults. */
export function readKillTimePrefs(storage) {
  try { return normalizeKillTimePrefs(JSON.parse(storage?.getItem(KILL_TIME_STORAGE_KEY) || "null")); } catch { return normalizeKillTimePrefs(null); }
}
export function writeKillTimePrefs(storage, prefs) {
  try { storage?.setItem(KILL_TIME_STORAGE_KEY, JSON.stringify(normalizeKillTimePrefs(prefs))); return true; } catch { return false; }
}

/** Seconds to deal `life` at `dps`, never faster than the game's per-target limit (15 T/s). */
export function killSeconds(life, dps, cap = PER_TARGET_DPS_CAP) {
  if (!(dps > 0) || !(life > 0)) return { seconds: Infinity, capped: false };
  const capped = dps > cap;
  return { seconds: life / (capped ? cap : dps), capped };
}

/**
 * The damage one use of the skill deals: the modeled hit's per-use damage to the dummy (planner.skillHits[].combat.perUse), else
 * Sustained × 0.1 s (`source` "fallback"). `setupKey` is the sidebar's skill (the Main Skill under "All skills").
 */
export function perUseDamage(planner, setupKey, sustainedDps) {
  const hit = setupKey ? (planner?.skillHits || []).find((item) => item.setupKey === setupKey && item.modeled) : null;
  const value = Number(hit?.combat?.perUse);
  if (Number.isFinite(value) && value > 0) return { damage: value, source: "hit", usesPerSecond: Number(hit.rate?.usesPerSecond) || null };
  return { damage: Math.max(0, Number(sustainedDps) || 0) * FALLBACK_USE_SECONDS, source: "fallback", usesPerSecond: null };
}

function statusOf(rule, value, life) {
  if (rule.kind === "perUse") return value >= life ? "pass" : value >= rule.nearShare * life ? "near" : "fail";
  return value <= rule.seconds ? "pass" : value <= rule.nearSeconds ? "near" : "fail";
}

/**
 * The three checks against the chosen tier. `state` is "pass" when all pass, "near" when none fails by more than 20%, else "fail";
 * null without damage.
 */
export function killTimeChecks({ sustainedDps, perUse, tier = DEFAULT_KILL_TIME_PREFS.tier, mapModifiers = true, season = CURRENT_SEASON, effects = null } = {}) {
  const data = MONSTER_LIFE[season]?.tiers[tier] || MONSTER_LIFE[CURRENT_SEASON].tiers[DEFAULT_KILL_TIME_PREFS.tier];
  const mapFactor = mapModifiers ? STANDARD_MAP_LIFE_FACTOR : 1;
  const dps = Number(sustainedDps) || 0;
  const use = perUse || { damage: dps * FALLBACK_USE_SECONDS, source: "fallback" };
  const checks = ["basic", "elite", "boss"].map((key) => {
    const rule = KILL_TIME_RULES[key], life = data[key].life * mapFactor;
    // Life effects (Elimination, Ill Omen; killTimeLifeEffects): the share of Life the build must deal; the Life column keeps the
    // monster's Life. Only the dealt share meets the 15 T/s limit (Elimination and the Ill Omen burst are exempt, proven).
    const dealt = monsterDealtShare(effects, key);
    const lifeToDeal = life * dealt.timeShare;
    // Every check shows a time to kill at Sustained; the basic monster passes on one use, not on the time.
    const { seconds, capped } = killSeconds(lifeToDeal, dps);
    const adjusted = dealt.timeShare < 1 ? { lifeToDeal, dealtShare: dealt.timeShare } : {};
    // The one-use check reads Elimination only (reading (b) of the note's §6.2: the row reads Life after the use's own damage); the
    // Ill Omen burst needs 10 stacks of damage over time, never one use.
    const useLife = life * dealt.useShare;
    if (rule.kind === "perUse") return { key, life, baseLife: data[key].life, ...adjusted, seconds, capped, perUse: use.damage, perUseSource: use.source, share: useLife > 0 ? use.damage / useLife : 0, status: dps > 0 ? statusOf(rule, use.damage, useLife) : null };
    return { key, life, baseLife: data[key].life, ...adjusted, seconds, capped, limit: rule.seconds, status: dps > 0 ? statusOf(rule, seconds, life) : null };
  });
  const state = dps > 0 ? (checks.every((check) => check.status === "pass") ? "pass" : checks.some((check) => check.status === "fail") ? "fail" : "near") : null;
  return { season, tier, tierLabel: data.label, level: data.levelNote || String(data.level), mapModifiers: Boolean(mapModifiers), mapFactor, checks, state };
}

/**
 * Time to kill the chosen boss at `dps` (map modifiers never apply). SS20: three bosses, each Life ÷ min(DPS, 15 T/s). A Traveler: one
 * Life bar, its phases' Life to deal (Σ Life × (start − end) × the arena's Life multiplier) at the arena level; a Traveler whose Life is
 * not established has `lifeToDeal` and `seconds` null.
 */
export function bossKillTime(boss, dps, season = CURRENT_SEASON, effects = null) {
  const data = MONSTER_LIFE[season];
  if (boss === "SS20") {
    const ss20 = data.ss20;
    // Each boss: its own Ill Omen once (label 3000127) and Elimination (supreme class); its fatal-damage save read as its defeat.
    const dealt = supremeDealtShare(effects);
    const each = killSeconds(ss20.bosses[0].life * dealt, dps);
    const life = ss20.bosses.reduce((sum, item) => sum + item.life, 0);
    return { boss, label: ss20.label, name: ss20.name, level: ss20.level, count: ss20.bosses.length, lifeEach: ss20.bosses[0].life, life, ...(dealt < 1 ? { dealtShare: dealt } : {}), secondsEach: each.seconds, seconds: ss20.bosses.length * each.seconds, capped: each.capped };
  }
  const traveler = data.travelers[boss] || data.travelers.TM7;
  const base = { boss, label: traveler.label, name: traveler.name, tier: traveler.tier, level: traveler.level, status: traveler.status };
  if (!traveler.phases) return { ...base, lifeToDeal: null, seconds: null, capped: false };
  const phaseLife = traveler.phases.map((item) => supremeBossLife(item.templateHp, traveler.level, season) * traveler.arenaLifeMultiplier);
  const lifeToDeal = traveler.phases.reduce((sum, item, index) => sum + phaseLife[index] * (item.startFraction - item.endFraction), 0);
  // Life effects per phase NPC (each its own unit): `lifeToDeal` stays the one bar's figure; the time reads the adjusted one.
  const phases = travelerPhaseShares(traveler.phases, effects);
  const adjustedLifeToDeal = phases.reduce((sum, item, index) => sum + phaseLife[index] * item.deal, 0);
  const time = killSeconds(adjustedLifeToDeal, dps);
  const adjusted = Math.abs(adjustedLifeToDeal - lifeToDeal) > 1e-9 * lifeToDeal ? { adjustedLifeToDeal, phases } : {};
  return { ...base, lifeToDeal, ...adjusted, seconds: time.seconds, capped: time.capped };
}

// ----------------------------------------------------------------------------------------------------------------------------
// Life effects (user request 2026-12-03: "include things like elimination, ill omen, damage to life, or any percentage life damage
// effects if the build has that"; research/kill-time-life-effects-2026-12-03.md). Display only: reads the planner result, changes
// no figure. Each effect enters the kill time as the share of a target's Life the build must deal itself.
//
// Elimination (node 1003, proven): a row fires on its own trigger once the target's Life is at or under X% of Max Life and deals
// True Damage of X% Max Life, exempt from the per-target limit. Every row checks its own X: a target's threshold is the largest X of
// the rows whose trigger the build raises and whose filter admits the target (never a sum). It works on every enemy, Bosses included
// (user-confirmed 2026-12-03; node 1003 reads no rarity, and gate 301 is an identity test, not an immunity). Traveler
// phases 1–2 hand off at 70% / 40% before any threshold: the last phase only, and on Termination its 10% Life lock clamps the
// Elimination too (inferred): min(X, 10%). The wait for the next qualifying event is not counted.
//
// Ill Omen (Ominous without Reap Purification; client accumulator and settlement proven, values from the manual): damage over time,
// Reaping and Spacetime Turbulence × (1 + Cumulative Efficiency) fill a stack per 5% (Elite) / 8% (non-Elite) of Max Life, 10 stacks:
// an Elite takes True Damage of 20% Max Life (exempt from the limit) and the stacks start again (Rare, map Boss: a loop; a Supreme
// Boss once, label 3000127); a non-Elite is eliminated. The settlement delay is not traced, so every Ill Omen figure is an upper
// bound (delay 0). With Reap Purification nothing is added: its stacks' True Damage is in Sustained when the planner applies it.
//
// Damage applied to Life is one 1 + Σ term already in Sustained: listed only.

export const ELIMINATION_CLASSES = Object.freeze(["basic", "rare", "boss", "supreme"]);
export const ILL_OMEN_BURST_SHARE = 0.2;
const ELITE_CLASSES = Object.freeze(["rare", "boss", "supreme"]);

/**
 * Life dealt by the build (share of Max Life) to bring a target from `start` to its kill: the kill at a remaining share at or under
 * `threshold` (Elimination's X, 0 without); Ill Omen bursts of `burst` at `first`, then every `period`, at most `maxBursts`.
 * A burst lands only before the kill. Returns { dealt, bursts }.
 */
export function lifeShareToDeal({ start = 1, threshold = 0, first = Infinity, period = Infinity, maxBursts = Infinity, burst = ILL_OMEN_BURST_SHARE } = {}) {
  const t = Math.max(0, Math.min(start, Number(threshold) || 0));
  let last = 0;
  for (let n = 0; n < 1000; n += 1) {
    const dealt = start - t - burst * n;
    const at = n < maxBursts && Number.isFinite(first) ? first + n * period : Infinity;
    if (dealt <= at) return { dealt: Math.max(0, dealt, last), bursts: n };
    last = at;
  }
  return { dealt: last, bursts: 1000 };
}

/**
 * One Traveler phase NPC (its own unit): its window W = start − end, a Life lock ℓ (Termination: 10%), Elimination X on the last
 * phase (min(X, ℓ) under a lock), and one Ill Omen burst when its 10 stacks (`first`, of this NPC's Max Life) fit before the
 * hand-off or the lock: saved min(20%, W − ℓ − first). Returns { window, deal, saved: { elimination, illOmen } }.
 */
export function travelerPhaseDeal({ window, lifeLock = 0, threshold = 0, first = Infinity }) {
  const t = threshold > 0 ? (lifeLock > 0 ? Math.min(threshold, lifeLock) : threshold) : 0;
  const available = window - Math.max(lifeLock, t);
  const burst = Number.isFinite(first) && first < available ? Math.min(ILL_OMEN_BURST_SHARE, window - lifeLock - first) : 0;
  const deal = Math.max(burst > 0 ? first : 0, window - t - burst);
  return { window, deal, saved: { elimination: t, illOmen: burst } };
}

/** Per phase of a Traveler: the share of each phase NPC's Max Life to deal (Elimination on the last phase only). */
export function travelerPhaseShares(phases, effects = null) {
  const x = effects?.elimination?.byClass?.supreme?.percent || 0;
  const omen = activeIllOmen(effects);
  return phases.map((item, index) => {
    const last = index === phases.length - 1;
    return { npc: item.npc, name: item.name, ...travelerPhaseDeal({ window: item.startFraction - item.endFraction, lifeLock: item.lifeLock || 0, threshold: last ? x / 100 : 0, first: omen ? omen.eliteFirstShare : Infinity }) };
  });
}

const activeIllOmen = (effects) => (effects?.illOmen?.counted ? effects.illOmen : null);

/** A Supreme Boss (SS20): Elimination, Ill Omen once. */
export function supremeDealtShare(effects = null) {
  const omen = activeIllOmen(effects);
  return lifeShareToDeal({ threshold: (effects?.elimination?.byClass?.supreme?.percent || 0) / 100, first: omen ? omen.eliteFirstShare : Infinity, period: omen ? omen.eliteFirstShare : Infinity, maxBursts: 1 }).dealt;
}

/**
 * A map monster's share (check key basic / elite / boss): `timeShare` for its time to kill, `useShare` for the one-use check
 * (Elimination only). Rare and map Boss: Ill Omen loops (the map Boss NPC carries no once-affix, proven; map modifier 299053 open).
 * Basic: a non-Elite is eliminated at 10 stacks.
 */
export function monsterDealtShare(effects, key) {
  const cls = key === "basic" ? "basic" : key === "elite" ? "rare" : "boss";
  const x = (effects?.elimination?.byClass?.[cls]?.percent || 0) / 100;
  const omen = activeIllOmen(effects);
  const useShare = 1 - x;
  if (cls === "basic") return { timeShare: omen ? Math.min(useShare, omen.normalShare) : useShare, useShare };
  const first = omen ? omen.eliteFirstShare : Infinity;
  return { timeShare: lifeShareToDeal({ threshold: x, first, period: first }).dealt, useShare };
}

const ELIMINATION_TEXT = /\beliminat/i;
// Pack effects on a kill ("when defeating", node 1000010): not single-target.
const PACK_TEXT = /when defeating|upon defeating|on defeat/i;

// A row's trigger and filter from its recipe (node 1003's conditions), else from the line's wording (records missing from the
// recipe table: 915244928 Elite DoT, 847987 Frozen non-Elite …).
function eliminationRule(text, line) {
  let effect = null;
  if (affixRecipesLoaded()) {
    try {
      const read = line ? interpretLine(text, { line, origin: line.origin }) : interpretLine(text);
      effect = (read?.chosen?.result?.effects || []).find((item) => item.node === 1003) || null;
    } catch { effect = null; }
  }
  if (effect) {
    const trigger = effect.conditions.find((c) => c.kind === "trigger");
    const rule = { from: "record", record: effect.id, event: { 1000033: "hit", 1000030: "damage", 1000032: "reap", 1000010: "defeat" }[trigger?.trigger] || (trigger ? "unread" : "standing"), scope: [...(trigger?.scope || [])], holder: "you", classes: [...ELIMINATION_CLASSES], gates: [] };
    for (const c of effect.conditions) {
      if (c.kind === "trigger" || c.kind === "isHolder") continue;
      if (c.kind === "state" && c.gateTag === 6000320 && effect.target === "minion") rule.holder = "troop";
      else if (c.kind === "targetRarity") rule.classes = ["basic"];
      else if (c.kind === "state" && c.gateTag === 5001990) rule.classes = [...ELITE_CLASSES];
      else if (c.kind === "hasBuff") rule.gates.push({ held: true, note: "area" });
      else if (c.kind === "recentEvent") rule.gates.push({ held: true, note: "recent" });
      else rule.gates.push({ held: false, note: c.text || c.kind });
    }
    return rule;
  }
  const scope = [];
  if (/Critical Strike/i.test(text)) scope.push("Critical Strike");
  if (/^Attacks /i.test(text)) scope.push("Attack");
  if (/Melee/i.test(text)) scope.push("Melee");
  if (/Damage Over Time/i.test(text)) scope.push("DoT");
  if (/this skill/i.test(text)) scope.push("this skill");
  const event = PACK_TEXT.test(text) ? "defeat" : /Reaping/i.test(text) ? "reap" : /on hit|hitting/i.test(text) ? "hit" : /damage/i.test(text) ? "damage" : /within the range of/i.test(text) ? "standing" : "unread";
  const classes = /Non-Elite/i.test(text) ? ["basic"] : /\bElites?\b/i.test(text) ? [...ELITE_CLASSES] : [...ELIMINATION_CLASSES];
  const gates = /Ignited|Frozen|Traumatized|Wilt|channeled|Agility|Whimsy|Twisted Spacetime|Holy Illumination|Heat Up/i.test(text) ? [{ held: false, note: "a target or build state not read" }] : /within the range of|central area/i.test(text) ? [{ held: true, note: "area" }] : [];
  return { from: "text", event, scope, holder: /Synthetic Troop/i.test(text) ? "troop" : "you", classes, gates };
}

// The facts a row's trigger needs, from the planner result.
function eliminationFacts(planner) {
  const hits = (planner?.skillHits || []).filter((hit) => hit.modeled && Number(hit.combat?.dps) > 0);
  const tags = (hit) => hit.profile?.tags || hit.tags || [];
  const sustained = planner?.damagePaths?.sustained;
  const dots = (sustained?.dots || []).some((dot) => Number(dot.dps) > 0) || (planner?.skillDots || []).some?.((dot) => Number(dot?.dps ?? dot?.combat?.dps) > 0);
  const facts = planner?.hitRateFacts || {};
  return {
    hits: hits.length > 0 || Number(facts.hitsPerSecond) > 0,
    attack: hits.some((hit) => tags(hit).includes("Attack")),
    melee: hits.some((hit) => tags(hit).includes("Melee")),
    crit: Number(facts.critHitsPerSecond) > 0 || hits.some((hit) => Number(hit.crit?.chancePercent) > 0),
    dot: Boolean(dots),
    reap: Number(sustained?.reaping?.reapingDps) > 0 || (sustained?.reaping?.sources || []).length > 0,
    troop: (Array.isArray(planner?.minions) ? planner.minions : []).some((minion) => minion.troopCount && Number(minion.combat?.dps) > 0),
    followerSkills: new Set((planner?.follower?.damageSources || []).filter((item) => Number(item.dps) > 0).map((item) => item.skill)),
    setupHits: new Set(hits.map((hit) => hit.setupKey))
  };
}

const SCOPE_FACT = { "Critical Strike": ["crit", "no Critical Strikes"], Attack: ["attack", "no Attack hits"], Melee: ["melee", "no Melee hits"], DoT: ["dot", "no damage over time"] };

// Whether the build raises the row's trigger: { active, reason }.
function eliminationActive(rule, facts, holder) {
  if (rule.event === "defeat") return { active: false, reason: "on a kill (other enemies)" };
  if (rule.event === "unread") return { active: false, reason: "trigger not read" };
  const stateGate = rule.gates.find((gate) => !gate.held);
  if (stateGate) return { active: false, reason: "condition not read" };
  if (holder.kind === "follower") return facts.followerSkills.has(holder.skill) ? { active: true } : { active: false, reason: "the follower's skill deals no damage" };
  if (rule.holder === "troop") return facts.troop ? { active: true } : { active: false, reason: "no Synthetic Troop Minion damage" };
  if (holder.kind === "skill") {
    if (!facts.setupHits.has(holder.setupKey)) return { active: false, reason: "its skill deals no damage" };
  } else if (rule.event === "reap" && !facts.reap) return { active: false, reason: "no Reap" };
  else if (rule.event === "hit" && !facts.hits) return { active: false, reason: "no hits" };
  else if (rule.event === "damage" && !(facts.hits || facts.dot)) return { active: false, reason: "no damage" };
  for (const scope of rule.scope) {
    const fact = SCOPE_FACT[scope];
    if (fact && !facts[fact[0]]) return { active: false, reason: fact[1] };
  }
  return { active: true };
}

const lineNumber = (text) => { const m = String(text).match(/(\d+(?:\.\d+)?)\s*%/); return m ? Number(m[1]) : 0; };

/** Every Elimination line the build holds: modifier lines, the follower's skill lines, the board skills' own texts. */
export function eliminationRows(planner) {
  if (!planner) return [];
  const facts = eliminationFacts(planner);
  const rows = [];
  const add = (text, source, holder, line = null) => {
    if (!ELIMINATION_TEXT.test(text) || PACK_TEXT.test(text)) return;
    const percent = lineNumber(text);
    if (!(percent > 0)) return;
    const rule = eliminationRule(text, line);
    if (rule.event === "defeat") return;
    rows.push({ percent, text, source, classes: rule.classes, from: rule.from, record: rule.record || null, holder: holder.kind, ...eliminationActive(rule, facts, holder) });
  };
  for (const line of planner.modifierTexts || []) add(String(line.text || ""), line.source || "", { kind: "you" }, line);
  for (const line of planner.follower?.lines || []) add(String(line.text || ""), line.skill ? `${line.skill} (follower)` : "Follower", { kind: "follower", skill: line.skill });
  for (const setup of planner.activation?.setups || []) {
    if (!setup?.enabled) continue;
    for (const effect of setup.effects || []) for (const text of String(effect || "").split(/\n/)) add(text.trim(), setup.name, { kind: "skill", setupKey: setup.setupKey });
  }
  return rows;
}

/**
 * The Life effects the build has, for the kill-time hovers and times:
 *   elimination: { rows, byClass: { basic|rare|boss|supreme: { percent, source } | null } } (largest active X per class), or null;
 *   illOmen: { counted, eliteFirstShare, normalShare, stackShare, efficiencyPercent, reapPurification, applied, reason } or null;
 *   damageToLife: { percent } or null (already in Sustained).
 * `allSkills` false (one skill picked in the sidebar): Ill Omen is not counted (its stacks come from the whole build's damage over time).
 */
export function killTimeLifeEffects(planner, { allSkills = true } = {}) {
  const rows = eliminationRows(planner);
  const byClass = Object.fromEntries(ELIMINATION_CLASSES.map((cls) => {
    const best = rows.filter((row) => row.active && row.classes.includes(cls)).sort((a, b) => b.percent - a.percent)[0];
    return [cls, best ? { percent: best.percent, source: best.source } : null];
  }));
  const elimination = rows.length ? { rows, byClass } : null;
  return { elimination, illOmen: illOmenEffect(planner, { allSkills }), damageToLife: damageToLifeEffect(planner) };
}

function illOmenEffect(planner, { allSkills }) {
  const io = planner?.illOmen;
  if (!io?.sources?.length) return null;
  const efficiencyPercent = Number(io.efficiency?.percent) || 0;
  const base = { efficiencyPercent, reapPurification: Boolean(io.reapPurification?.active), applied: Boolean(io.main?.applied), counted: false };
  if (base.reapPurification) return { ...base, reason: base.applied ? "reapPurificationApplied" : "reapPurificationOff" };
  if (!allSkills) return { ...base, reason: "allSkillsOnly" };
  const sustained = planner?.damagePaths?.sustained;
  const total = Number(sustained?.totalDps) || 0;
  const basis = (Number(sustained?.illOmen?.basisDps) || 0) + (Number(sustained?.turbulence?.dps) || 0);
  const stackShare = total > 0 ? Math.min(1, basis / total) : 0;
  const elite = Number(io.stackThresholdPercent?.elite), normal = Number(io.stackThresholdPercent?.normal);
  if (!(stackShare > 0) || !(elite > 0) || !(normal > 0)) return { ...base, reason: "noStackDamage" };
  // stackThresholdPercent is already ÷ (1 + Cumulative Efficiency) (src/ill-omen.js).
  return { ...base, counted: true, stackShare, eliteFirstShare: (10 * elite) / 100 / stackShare, normalShare: (10 * normal) / 100 / stackShare };
}

function damageToLifeEffect(planner) {
  if (!planner) return null;
  try {
    const term = damageToLifeTerm({ talentSlate: planner.talentSlate, otherLines: planner.mechanics?.damageToLife || [], targetLife: planner.conditions?.targetLife !== false });
    return term && Number(term.value) ? { percent: Number(term.value) } : null;
  } catch { return null; }
}

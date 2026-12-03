import { CURRENT_SEASON, MONSTER_LIFE, PER_TARGET_DPS_CAP, STANDARD_MAP_LIFE_FACTOR, supremeBossLife } from "./data/game/monster-life-ss14.js";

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
export function killTimeChecks({ sustainedDps, perUse, tier = DEFAULT_KILL_TIME_PREFS.tier, mapModifiers = true, season = CURRENT_SEASON } = {}) {
  const data = MONSTER_LIFE[season]?.tiers[tier] || MONSTER_LIFE[CURRENT_SEASON].tiers[DEFAULT_KILL_TIME_PREFS.tier];
  const mapFactor = mapModifiers ? STANDARD_MAP_LIFE_FACTOR : 1;
  const dps = Number(sustainedDps) || 0;
  const use = perUse || { damage: dps * FALLBACK_USE_SECONDS, source: "fallback" };
  const checks = ["basic", "elite", "boss"].map((key) => {
    const rule = KILL_TIME_RULES[key], life = data[key].life * mapFactor;
    // Every check shows a time to kill at Sustained; the basic monster passes on one use, not on the time.
    const { seconds, capped } = killSeconds(life, dps);
    if (rule.kind === "perUse") return { key, life, baseLife: data[key].life, seconds, capped, perUse: use.damage, perUseSource: use.source, share: life > 0 ? use.damage / life : 0, status: dps > 0 ? statusOf(rule, use.damage, life) : null };
    return { key, life, baseLife: data[key].life, seconds, capped, limit: rule.seconds, status: dps > 0 ? statusOf(rule, seconds, life) : null };
  });
  const state = dps > 0 ? (checks.every((check) => check.status === "pass") ? "pass" : checks.some((check) => check.status === "fail") ? "fail" : "near") : null;
  return { season, tier, tierLabel: data.label, level: data.levelNote || String(data.level), mapModifiers: Boolean(mapModifiers), mapFactor, checks, state };
}

/**
 * Time to kill the chosen boss at `dps` (map modifiers never apply). SS20: three bosses, each Life ÷ min(DPS, 15 T/s). A Traveler: one
 * Life bar, its phases' Life to deal (Σ Life × (start − end) × the arena's Life multiplier) at the arena level; a Traveler whose Life is
 * not established has `lifeToDeal` and `seconds` null.
 */
export function bossKillTime(boss, dps, season = CURRENT_SEASON) {
  const data = MONSTER_LIFE[season];
  if (boss === "SS20") {
    const ss20 = data.ss20, each = killSeconds(ss20.bosses[0].life, dps);
    const life = ss20.bosses.reduce((sum, item) => sum + item.life, 0);
    return { boss, label: ss20.label, name: ss20.name, level: ss20.level, count: ss20.bosses.length, lifeEach: ss20.bosses[0].life, life, secondsEach: each.seconds, seconds: ss20.bosses.length * each.seconds, capped: each.capped };
  }
  const traveler = data.travelers[boss] || data.travelers.TM7;
  const base = { boss, label: traveler.label, name: traveler.name, tier: traveler.tier, level: traveler.level, status: traveler.status };
  if (!traveler.phases) return { ...base, lifeToDeal: null, seconds: null, capped: false };
  const lifeToDeal = traveler.phases.reduce((sum, item) => sum + supremeBossLife(item.templateHp, traveler.level, season) * (item.startFraction - item.endFraction), 0) * traveler.arenaLifeMultiplier;
  const time = killSeconds(lifeToDeal, dps);
  return { ...base, lifeToDeal, seconds: time.seconds, capped: time.capped };
}

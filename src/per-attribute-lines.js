// The per-attribute pool lines' reading (unification step 2, slice 2.4; src/stat-pool.js line producer "perAttributePool"). A leaf module:
// src/effective-hp.js (the legacy reader, perAttributePoolLines) and src/stat-pool.js (the pool's memoised producer) both import it, and it
// imports nothing that reaches either.
//
// "+2 Max Energy Shield per 5 Intelligence" (Magister): game affix 101140081 is a node 114 conversion (Intelligence → Max
// Energy Shield, p1 per p0, no step and no limit), so it is linear. The same shape for Life / Mana and the other attributes:
// "+1 Max Life per 5 Strength" / "+4 Max Life per 10 Strength" (record 556017: node 114 from Strength, fromMod 5, into Max Life flat,
// attr 1001) and "+1 Mana per 6 Intelligence" (record 101140065: from Intelligence into Max Mana flat, attr 1301; the text has no
// "Max"). Both have no GetFloorInt, so linear (indirect-stat remediation F2, 2026-11-22).
import { normalizePercentageText } from "./percentage-text.js";

export const PER_ATTRIBUTE = /^\+?(\d+(?:\.\d+)?) (?:Max )?(Life|Energy Shield|Mana) per (\d+(?:\.\d+)?) (Strength|Dexterity|Intelligence)$/i;
export const PER_ATTRIBUTE_POOL_KEY = Object.freeze({ life: "maxLife", "energy shield": "maxEnergyShield", mana: "maxMana" });
/** A leading "[Core]" label or "Name: " prefixes dropped before a line is matched (src/effective-hp.js's line readers). */
export const stripName = (text) => text.replace(/^\[[^\]]+\]\s*/, "").replace(/^(?:[A-Z][\w' ]+: )+(?=[+-]?\d|Immune)/, (prefix) => /\bbase effect of\b/i.test(prefix) ? prefix : "");
const round = (value, places = 3) => Math.round(value * 10 ** places) / 10 ** places;

/**
 * One line's per-attribute reading, before its multiplier and the attribute total: { pool, amount, per, attribute, attributeKey } (pool
 * the stat key: maxLife / maxEnergyShield / maxMana), else null. A derived line is never read (perAttributePoolLines' own filter).
 */
export function perAttributeLineReading(line) {
  if (!line || line.origin === "derived") return null;
  const match = stripName(normalizePercentageText(String(line.text || "")).replace(/\s+/g, " ").trim()).match(PER_ATTRIBUTE);
  if (!match) return null;
  return { pool: PER_ATTRIBUTE_POOL_KEY[match[2].toLowerCase()], amount: Number(match[1]), per: Number(match[3]), attribute: match[4], attributeKey: match[4].toLowerCase() };
}
/** A list's readings, fresh, in list order: [{ line, entry }]. */
export const perAttributeReadings = (modifierTexts = []) => modifierTexts.map((line) => ({ line, entry: perAttributeLineReading(line) })).filter((item) => item.entry);
/** perAttributePoolLines' arithmetic over readings: attribute × amount ÷ per × multiplier, its text and value, in list order per pool. */
export function perAttributeFromReadings(readings = [], totals) {
  const out = { maxLife: [], maxEnergyShield: [], maxMana: [] };
  for (const { line, entry } of readings) {
    const attribute = totals.byKey[entry.attributeKey]?.value || 0;
    const multiplier = Number.isFinite(line.multiplier) ? line.multiplier : 1;
    const value = attribute * entry.amount / entry.per * multiplier;
    out[entry.pool].push({ source: line.source, text: `${line.text} → ${round(value, 3)} (${round(attribute, 2)} ${entry.attribute}, linear)`, value });
  }
  return out;
}

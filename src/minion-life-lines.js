// The Minion Max Life line wordings and their reading (unification step 2, slice 2.9; src/stat-pool.js line producer "minionMaxLife"). A
// leaf module: src/minion-life.js (minionMaxLife, the legacy reader and the read sites' reducer) and src/stat-pool.js both import it.
// "+X% Minion Max Life" (recipe 101010088: attr 1001 mod 3 on the Minion tag 5002060) and "+X% additional Minion Max Life (Not affected by
// Aura Effects)" (recipe 247322000: mod 4). The supports' "this skill" writes (101010476) are the read site's supports, not lines.
import { normalizePercentageText } from "./percentage-text.js";

export const MINION_LIFE_INCREASED = /^([+-]\d+(?:\.\d+)?)% Minion Max Life$/i;
export const MINION_LIFE_ADDITIONAL = /^([+-]\d+(?:\.\d+)?)% additional Minion Max Life(?: \(Not affected by Aura Effects\))?$/i;
export const minionLifeClean = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").trim().replace(/^\[[^\]]+\]\s*/, "");

/** One line's Minion Max Life reading: { kind: "increased" | "additional" }, else null. Reads the text only. */
export function minionLifeLineReading(line) {
  const text = minionLifeClean(line?.text);
  return MINION_LIFE_INCREASED.test(text) ? { kind: "increased" } : MINION_LIFE_ADDITIONAL.test(text) ? { kind: "additional" } : null;
}
/** A list's readings, fresh, in list order: [{ line, entry }]. */
export const minionLifeReadings = (modifierTexts = []) => modifierTexts.map((line) => ({ line, entry: minionLifeLineReading(line) })).filter((item) => item.entry);

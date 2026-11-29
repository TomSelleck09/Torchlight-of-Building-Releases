// The Command lines' wordings and their reading (unification step 2, slice 2.8; src/stat-pool.js line producer "command"). A leaf module:
// src/minion-cores.js (commandState, the legacy reader and the read sites' reducer) and src/stat-pool.js (the pool's memoised selection) both
// import it. The wordings are commandState's (src/minion-cores.js documents the records: 985290 attr 3620, 28100's periodic gain, 5517125
// field 2600620 Max Command, the Return Speed write on attr 3621, 8426189's Command gate, Machinist 6,1's speed per Command).
import { normalizePercentageText } from "./percentage-text.js";

export const COMMAND_GAIN = /^\+ ?(\d+(?:\.\d+)?) Command per second$/i;
export const COMMAND_RETURN_SPEED = /^([+-]\d+(?:\.\d+)?)% Command Return Speed per second$/i;
export const COMMAND_SPEED = /^\+?(\d+(?:\.\d+)?)% Minion Attack and Cast Speed for every (\d+) Command owned$/i;
export const COMMAND_PERIODIC = /^Gains (\d+(?:\.\d+)?) point\(s\) of Command every (\d+(?:\.\d+)?) ?s when there is an Elite within \d+(?:\.\d+)? ?m$/i;
export const COMMAND_ON_MINION_CRIT = /^Gains (\d+(?:\.\d+)?) Command every second for [\d.]+ ?s when Minions land a Critical Strike$/i;
export const MAX_COMMAND = /^([+-]\d+(?:\.\d+)?) Max Command\b/i;
// Iron Nest's "+35% additional damage for Minions when having at least 80 Command" (legendary audit batch 8) is the same gate.
export const COMMAND_GATED = /^\+?(\d+(?:\.\d+)?)% additional damage for (?:Synthetic Troop )?Minions when having at least (\d+) Command$/i;
const KINDS = Object.freeze([["gain", COMMAND_GAIN], ["periodic", COMMAND_PERIODIC], ["onMinionCrit", COMMAND_ON_MINION_CRIT], ["maxCommand", MAX_COMMAND], ["returnSpeed", COMMAND_RETURN_SPEED], ["gated", COMMAND_GATED], ["speed", COMMAND_SPEED]]);
// commandState's own normalisation (src/minion-cores.js norm).
const norm = (text) => normalizePercentageText(String(text ?? "")).replace(/\s+/g, " ").trim().replace(/^\[[^\]]+\]\s*/, "");

/** One line's Command reading: { kinds } (the commandState wordings its text matches), else null. Reads the text only. */
export function commandLineReading(line) {
  const text = norm(line?.text);
  const kinds = KINDS.filter(([, pattern]) => pattern.test(text)).map(([kind]) => kind);
  return kinds.length ? { kinds } : null;
}
/** A list's readings, fresh, in list order: [{ line, entry }]. */
export const commandReadings = (modifierTexts = []) => modifierTexts.map((line) => ({ line, entry: commandLineReading(line) })).filter((item) => item.entry);

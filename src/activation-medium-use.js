// Activation Mediums that use the supported skill rather than trigger it (2026-11-29). The stones word the two apart: "Automatically
// (and continuously) cast / use(s) the supported skill" (Motionless, Still Attack, Root Attack) against "Triggers / Always attempts to
// trigger / Prepares the supported skill" (Elite, Boss, Perpetual Motion, Instruction, the rest). A use worded so is your own use (trigger
// 1000074: a user-approved Google AI Mode answer 2026-11-29; Motionless's auto-casts count as your own uses, user observation 2026-11-11);
// a triggered one raises 1000060 (SS14 client, research/use-events-rea-2026-11-04.md). The wording is read from the game's own
// Activation Medium rows (config_modifier, src/data/skills/activation-medium-game-affixes-ss13.generated.js), not from a list of names.
import { activationMediumGameAffixesSs13 } from "./data/skills/activation-medium-game-affixes-ss13.generated.js";

const USE_WORDING = /\bautomatically\b[^.]*\b(?:cast|casts|use|uses)\b[^.]*\bsupported\b/i;
const TRIGGER_WORDING = /\btrigger(?:s)?\b[^.]*\bsupported skill\b|\bprepares the supported skill\b/i;

const USING_MEDIUMS = (() => {
  const byMedium = new Map();
  for (const [text, , medium] of Object.values(activationMediumGameAffixesSs13)) {
    if (!medium) continue;
    const entry = byMedium.get(medium) || { use: false, trigger: false };
    if (USE_WORDING.test(text)) entry.use = true;
    if (TRIGGER_WORDING.test(text)) entry.trigger = true;
    byMedium.set(medium, entry);
  }
  return new Set([...byMedium].filter(([, entry]) => entry.use && !entry.trigger).map(([medium]) => medium));
})();

/** True when the Activation Medium uses the supported skill (its own use, 1000074) instead of triggering it (1000060). */
export function activationMediumUsesSkill(name) {
  return USING_MEDIUMS.has(String(name || ""));
}

/** True when the support is an enabled Activation Medium that triggers the supported skill (not one that uses it). */
export function triggeringActivationMedium(support) {
  return Boolean(support) && support.enabled !== false && /^Activation Medium/i.test(support.name || "") && !activationMediumUsesSkill(support.name);
}

export const ACTIVATION_MEDIUMS_USING_SKILL = Object.freeze([...USING_MEDIUMS].sort());

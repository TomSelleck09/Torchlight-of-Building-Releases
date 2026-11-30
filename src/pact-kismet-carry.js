import { orderedPactspiritNodes, togglePactNodeChain } from "./pactspirit-levels.js";
import { pactspiritTreesSs13 } from "./data/pacts/pactspirit-trees-ss13.js";
import { kismetKindForRing } from "./kismet-crafting.js";
import { fateExtraSlots, fateSlotChoice } from "./fate-slot-unlocks.js";

// Changing the pact spirit in a pact slot (user request 2026-11-29): the kismets installed on the outgoing spirit go with the
// slot to the incoming one. Kismets are stored per spirit (`<spirit>:<nodeIndex>`, Undetermined Fate slots
// `<spirit>:extra:<kind>:<i>`), so they are moved to the new spirit's keys:
//   - each one into the Destiny slot of the same kind (Micro / Medium; Dual Kismets are Medium) at the same place, when the new
//     spirit has one there and it is free;
//   - else into the next free slot of that kind (native nodes in chain order, then Undetermined Fate slots);
//   - one that finds no free slot of its kind stays stored under the outgoing spirit's key (nothing is deleted), and is listed
//     in `kept`.
// An Undetermined Fate (fateUnlocks) is an installed Destiny item too: when the new spirit has an Undetermined Fate Slots node and
// no Fate item of its own, the outgoing spirit's choice is copied to it, so its Fate-slot kismets keep their place.
// Allocations (user-approved follow-up 2026-11-29: a carried kismet counts straight away): the new spirit's chain is allocated
// up to the deepest node a carried kismet landed on (the Undetermined Fate Slots node for one in a Fate slot), prerequisites
// included, as a click on that node does (togglePactNodeChain: a node needs every earlier node of the chain). The outgoing
// spirit's allocations stay as they are. The game limits (Pact Points, 9 Micro / 4 Medium, Fate slots) are not applied here:
// src/pact-limits.js reads the moved page as it reads any saved page, so a node or kismet past a limit stays stored and shows
// over the limit.

const nativeSlots = (spirit) => orderedPactspiritNodes(pactspiritTreesSs13[spirit] || [])
  .map((node, index) => ({ key: `${spirit}:${index}`, kind: kismetKindForRing(node.ring), position: `native:${index}` }))
  .filter((slot) => slot.kind);
const hasFateNode = (spirit) => orderedPactspiritNodes(pactspiritTreesSs13[spirit] || []).some((node) => node.ring === "destiny");
const extraSlots = (spirit, choiceId) => fateExtraSlots(spirit, choiceId)
  .map((slot) => ({ key: slot.key, kind: slot.kind, position: `extra:${slot.kind}:${slot.index - 1}` }));

/**
 * @param pacts the stored pact state
 * @param fromSpirit the spirit leaving the pact slot
 * @param toSpirit the spirit taking its place
 * @returns {{ kismetSlots, fateUnlocks, nativeNodeQuantities, moved: {from: string, to: string}[], kept: string[] }}
 */
export function carryKismetsToSpirit(pacts = {}, fromSpirit, toSpirit) {
  const kismetSlots = { ...(pacts.kismetSlots || {}) };
  const fateUnlocks = { ...(pacts.fateUnlocks || {}) };
  const result = { kismetSlots, fateUnlocks, nativeNodeQuantities: { ...(pacts.nativeNodeQuantities || {}) }, moved: [], kept: [] };
  if (!fromSpirit || !toSpirit || fromSpirit === toSpirit) return result;
  const fromChoice = fateSlotChoice(fateUnlocks[fromSpirit])?.id || null;
  if (fromChoice && !fateSlotChoice(fateUnlocks[toSpirit]) && hasFateNode(toSpirit)) fateUnlocks[toSpirit] = fromChoice;
  // The outgoing spirit's slots that hold a kismet, in chain order (native nodes, then its Fate slots, even ones its current
  // Fate choice no longer shows: a stored kismet is never dropped).
  const fromExtraKeys = Object.keys(kismetSlots).filter((key) => key.startsWith(`${fromSpirit}:extra:`));
  const sources = [
    ...nativeSlots(fromSpirit),
    ...fromExtraKeys.map((key) => {
      const [, , kind, index] = key.slice(fromSpirit.length).split(":");
      return { key, kind, position: `extra:${kind}:${index}`, order: Number(index) };
    }).filter((slot) => slot.kind === "micro" || slot.kind === "medium").sort((a, b) => (a.kind > b.kind ? 1 : a.kind < b.kind ? -1 : a.order - b.order))
  ].filter((slot) => kismetSlots[slot.key]);
  if (!sources.length) return result;
  const targets = [...nativeSlots(toSpirit), ...extraSlots(toSpirit, fateUnlocks[toSpirit])];
  const free = (slot) => !kismetSlots[slot.key];
  // Two passes: every kismet whose own place is free takes it first, then the rest take the next free slot of their kind, so a
  // fallback never takes another kismet's own place.
  const pending = [];
  const claimed = new Set();
  for (const source of sources) {
    const same = targets.find((slot) => slot.position === source.position && slot.kind === source.kind && free(slot) && !claimed.has(slot.key));
    if (same) { claimed.add(same.key); pending.push([source, same]); } else pending.push([source, null]);
  }
  const values = new Map(sources.map((source) => [source.key, kismetSlots[source.key]]));
  for (const source of sources) delete kismetSlots[source.key];
  for (const [source, target] of pending) if (target) { kismetSlots[target.key] = values.get(source.key); result.moved.push({ from: source.key, to: target.key }); }
  for (const [source, target] of pending) {
    if (target) continue;
    const next = targets.find((slot) => slot.kind === source.kind && free(slot));
    if (next) { kismetSlots[next.key] = values.get(source.key); result.moved.push({ from: source.key, to: next.key }); }
    else { kismetSlots[source.key] = values.get(source.key); result.kept.push(source.key); }
  }
  const sequence = orderedPactspiritNodes(pactspiritTreesSs13[toSpirit] || []);
  const fateIndex = sequence.findIndex((node) => node.ring === "destiny");
  const deepest = Math.max(-1, ...result.moved.map(({ to }) => (to.includes(":extra:") ? fateIndex : Number(to.slice(toSpirit.length + 1)))));
  if (deepest >= 0 && result.nativeNodeQuantities[`${toSpirit}:${deepest}`] !== 1) {
    result.nativeNodeQuantities = togglePactNodeChain(result.nativeNodeQuantities, toSpirit, deepest, sequence.length);
  }
  return result;
}

// One place to find a legendary's catalog entry and its game record (2026-12-03). A catalog name can stand for several game items:
// Unholy Prayer is three rings (config_item_gold keys 113134 Agility on base 4633 Dazzling Lightning Ring, 113135 Focus on 4627 Blight
// Ice Ring, 113136 Tenacity on 4621 Heated Flame Ring), each with its own lines, corroded lines and base. The catalog gives each its own
// id (the first keeps "Unholy_Prayer", so saved builds still name it; scripts/refdata-legendary-cards.mjs cardVariants) and a `variant`
// label; legendary-bases-ss14 maps each id to its game key and base (`variants`). Every reader that starts from an item name goes
// through legendaryEntryForItem, which picks the entry whose lines the item holds: items store no catalog id (the crafter's spread
// copies one, but an inventory item's id is its own), so a saved, shared or imported ring resolves by its Blessing at read time and no
// saved state changes.
import { legendaryGearSs13 } from "./data/gear/legendary-gear-ss13.generated.js";
import { legendaryBasesSs14 } from "./data/gear/legendary-bases-ss14.generated.js";
import { legendaryCorrodedModifiersSs13 } from "./data/gear/legendary-corroded-modifiers-ss13.generated.js";
import { legendaryModifierSignature } from "./legendary-modifier-signature.js";

const plainName = (name) => String(name ?? "").replace(/ - Priceless$/i, "").trim().toLowerCase();
const byId = new Map(legendaryGearSs13.map((entry) => [entry.id, entry]));
const byName = new Map();
for (const entry of legendaryGearSs13) { const key = plainName(entry.name); byName.set(key, [...(byName.get(key) || []), entry]); }
// Game key -> catalog entry: a name's single record, or each record of a several-record name by its variant.
const byGameKey = new Map();
for (const [name, record] of Object.entries(legendaryBasesSs14)) {
  if (record.variants) for (const [id, variant] of Object.entries(record.variants)) { if (byId.has(id)) byGameKey.set(variant.key, byId.get(id)); }
  else if (record.keys?.length === 1 && byName.get(plainName(name))?.length === 1) byGameKey.set(record.keys[0], byName.get(plainName(name))[0]);
}

/** Every catalog entry with this name (" - Priceless" and case ignored), in catalog order. */
export const legendaryEntriesNamed = (name) => byName.get(plainName(name)) || [];
/** The catalog entry with this id, or null. */
export const legendaryEntryById = (id) => byId.get(id) || null;
/** The catalog entry of a game legendary key (config_item_gold, the log's UniqueItmId), or null. */
export const legendaryEntryForGameKey = (key) => byGameKey.get(Number(key)) || null;

const signatures = new Map();
function entrySignatures(entry) {
  let set = signatures.get(entry.id);
  if (set) return set;
  set = new Set();
  for (const line of [...(entry.modifiers || []), ...(legendaryCorrodedModifiersSs13[entry.id] || [])]) {
    if (typeof line !== "string") continue;
    set.add(legendaryModifierSignature(line));
    for (const part of line.split("\n")) set.add(legendaryModifierSignature(part));
  }
  signatures.set(entry.id, set);
  return set;
}

/**
 * The catalog entry of an item (a saved, shared, crafted or imported legendary, or a catalog entry itself). One entry with its name:
 * that one. Several: the one whose normal or corroded lines the item holds most; on a tie the one whose id the item carries (a
 * catalog entry passed as itself), else the first. No entry with its name: the entry with its id or its `baseId`.
 */
export function legendaryEntryForItem(item) {
  if (!item) return null;
  const entries = legendaryEntriesNamed(item.name);
  if (!entries.length) return byId.get(item.id) || byId.get(item.baseId) || null;
  if (entries.length === 1) return entries[0];
  const lines = [...new Set([...(Array.isArray(item.legendaryModifiers) ? item.legendaryModifiers : []), ...(item.modifiers || [])].flatMap((line) => [line, ...String(line).split("\n")]))]
    .map(legendaryModifierSignature);
  const scored = entries.map((entry) => ({ entry, score: lines.filter((signature) => entrySignatures(entry).has(signature)).length }));
  const best = Math.max(...scored.map((row) => row.score));
  const tied = scored.filter((row) => row.score === best).map((row) => row.entry);
  return tied.find((entry) => entry.id === item.id) || tied[0];
}

/**
 * The game record of a catalog entry: { name, type, key, keys, baseId, base } from legendary-bases-ss14, the entry's own variant
 * (key, base) where its name has several records. Null without a record.
 */
export function legendaryGameRecord(entry) {
  const record = entry ? legendaryBasesSs14[entry.name] : null;
  if (!record) return null;
  const variant = record.variants?.[entry.id];
  return { name: entry.name, type: record.type, keys: record.keys, key: variant?.key ?? (record.keys?.length === 1 ? record.keys[0] : null), baseId: variant?.baseId ?? record.baseId, base: variant?.base ?? record.base };
}

/** The game record of an item's catalog entry (legendaryEntryForItem, then legendaryGameRecord); the name's record when no entry. */
export function legendaryGameRecordForItem(item) {
  const entry = legendaryEntryForItem(item);
  if (entry) return legendaryGameRecord(entry);
  const name = String(item?.name ?? "").replace(/ - Priceless$/i, "").trim();
  const record = legendaryBasesSs14[name];
  return record ? { name, type: record.type, keys: record.keys, key: record.keys?.length === 1 ? record.keys[0] : null, baseId: record.baseId, base: record.base } : null;
}

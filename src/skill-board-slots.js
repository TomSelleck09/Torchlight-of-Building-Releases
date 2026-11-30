import { setupBoardTab } from "./magus-active-slot.js";

const keyFor = (setup) => setup?.setupKey || setup?.instanceId || setup?.name || "";

// The user's board: each row holds the user's own setup. A setup a hero trait set aside (src/trait-board-grants.js
// `traitReplaced`: disabled for the calculation) keeps its row, and trait-granted setups (`traitGranted`) take none, so
// state writes (assign, move) only ever see the user's skills. An item's Main Skill replacement (src/item-main-skill-replacement.js:
// `itemReplaced` / `itemGranted`) follows the same rule. `{ traitGrants: true }` (the board display) then shows each
// granted skill over the row it replaces.
export function skillBoardRows(setups, savedSlots, tab = "skills", { traitGrants = false } = {}) {
  const count = tab === "auras" ? 4 : 5;
  const rows = userBoardRows(setups, savedSlots, tab, count);
  if (traitGrants && tab !== "auras") for (const setup of setups) {
    // An item-granted Main Skill (src/item-main-skill-replacement.js `itemGranted`) shows over Active slot 1 the same way.
    const row = setup?.traitGranted?.row ?? setup?.itemGranted?.row;
    if (Number.isInteger(row) && row >= 0 && row < count) rows[row] = setup;
  }
  return rows;
}

// The Main Skill (game manual rule 1001000722: the Active skill in slot 1; SS14 client: tag 6020000 is given by slot at equip,
// FUN_141e043e0 / FUN_141e156c0, the slot number at +0x18 inferred, and on casts referencing slot 1, FUN_142405310; no stored flag):
// board Active slot 1 as the board shows it (`{ traitGrants: true }`, so an item-granted Main Skill replacement holds it). An empty
// slot 1, or a setup that keeps its row but is off for the calculation (`enabled: false`: a slot-inactive Spirit Magus), means no Main
// Skill (inferred; open question `main-skill-slot-one`). Every Main / Non-Main reader takes this one pick.
export function boardMainSkill(setups, savedSlots) {
  const row = skillBoardRows((setups || []).filter((setup) => setup && setup.role !== "support"), savedSlots, "skills", { traitGrants: true })[0] || null;
  return row && row.enabled !== false ? row : null;
}

function userBoardRows(setups, savedSlots, tab, count) {
  // A setup set aside by a board rule (`slotInactive`: src/magus-active-slot.js, a second copy of a Spirit Magus)
  // keeps its row too; setupBoardTab puts an Iris active-slot Magus (`boardTab: "skills"`) on the skills tab.
  const enabled = setups.filter((setup) => (setup.enabled || setup.traitReplaced || setup.itemReplaced || setup.slotInactive) && !setup.traitGranted && !setup.itemGranted && setupBoardTab(setup) === (tab === "auras" ? "auras" : "skills"));
  const saved = savedSlots?.[tab];
  if (!Array.isArray(saved) || !saved.length) return Array.from({length:count},(_,index)=>enabled[index] || null);
  const byKey = new Map(enabled.map((setup)=>[keyFor(setup),setup]));
  const rows = Array.from({length:count},(_,index)=>byKey.get(saved[index]) || null);
  const assigned = new Set(rows.filter(Boolean).map(keyFor));
  for (const setup of enabled) {
    if (assigned.has(keyFor(setup))) continue;
    const empty = rows.indexOf(null);
    if (empty < 0) break;
    rows[empty] = setup;
    assigned.add(keyFor(setup));
  }
  return rows;
}

export function assignSkillBoardSlot(savedSlots, tab, rows, row, key) {
  const slots = rows.map(keyFor);
  for (let index=0;index<slots.length;index+=1) if (slots[index]===key) slots[index]="";
  slots[row]=key;
  return {...(savedSlots||{}),[tab]:slots};
}

export function moveSkillBoardSlot(savedSlots, tab, rows, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= rows.length || to >= rows.length || !rows[from]) return savedSlots;
  const slots = rows.map(keyFor);
  [slots[from], slots[to]] = [slots[to], slots[from]];
  return { ...(savedSlots || {}), [tab]: slots };
}

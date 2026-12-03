// The bucket of an "+X% additional Deterioration Duration" line, read from its game record, not from the word "additional" (3.5 T
// Groundshaker audit G2, user-approved 2026-12-02; research/build-3-5t-groundshaker-audit-2026-12-02.md §4).
//
// Four records carry the text, all attr 3402 (duration) on buff 180's tag 5200065 (proven, the recipe table):
//   612445504  mod 3 (increased): every craft / Vorax "[Ultimate Affix]" row, Ruinous Star's 80935370 / 80935371, the rings' tiers,
//              the 400139200 rows, the talents 51070200 / 51090200 ("+5%", row 3401027);
//   11970997   mod 3 (increased): Micro Fate: Deterioration Duration (100350119);
//   595477184  mod 4 (additional): Blight's corroded "-25%" (80935300 / 80935301) and the talent 50070400 ("-15%");
//   491988896  mod 4 (additional): Profane's buff (3492; the combat states derive its line, not read here).
// The line's own record decides where the planner knows it (src/recipe-interpreter.js lineGameIds: a talent, kismet or trait record).
// Gear, slate and memory lines carry no record id; for them the record follows from the value's sign, which separates the records
// exactly: every config_modifier row with this text and a positive value is 612445504 or 11970997, every negative one 595477184
// (census of config_modifier 2026-10-31, 66 rows; and the three talents above). So a gear "+44%" is increased, Blight's "-25%" additional.
// This supersedes, for these records, the 6 T Corrosive Throw D2 reading (2026-11-20: each "additional" line its own factor, inferred).
import { affixRecipe, affixRecipesLoaded, lineGameIds, MOD_BUCKET } from "./recipe-interpreter.js";

export const DETERIORATION_DURATION_RECORDS = Object.freeze({ 612445504: 3, 11970997: 3, 595477184: 4, 491988896: 4 });
const BY_SIGN = Object.freeze({ positive: 612445504, negative: 595477184 });

// The record's own write mod on attr 3402 (the recipe table when it is loaded, else the table above, read from it).
function recordMod(id) {
  if (affixRecipesLoaded()) {
    const write = (affixRecipe(id)?.r || []).flatMap((row) => row.e || []).find((effect) => effect.n === 101 && effect.a === 3402);
    if (write && Number.isFinite(write.m)) return write.m;
  }
  return DETERIORATION_DURATION_RECORDS[id];
}

/** { bucket: "increased" | "additional", record, how } for one "+X% additional Deterioration Duration" line of value `value`. */
export function deteriorationDurationBucket(line, value) {
  let record = null, how = "sign";
  try {
    const ids = (lineGameIds(line)?.ids || []).filter((id) => DETERIORATION_DURATION_RECORDS[id] !== undefined);
    if (ids.length === 1) { record = ids[0]; how = "record"; }
  } catch { /* the line has no game id */ }
  if (record === null) record = value < 0 ? BY_SIGN.negative : BY_SIGN.positive;
  return { bucket: MOD_BUCKET[recordMod(record)] === "additional" ? "additional" : "increased", record, how };
}

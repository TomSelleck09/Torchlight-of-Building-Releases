// Monster Life for the stats sidebar's Timemark kill-time indicator (src/kill-time.js; user-approved design 2026-12-03).
// Research and every reading's status: research/timemark-monster-hp-2026-12-03.md. Display only: no calculation reads this file.
//
// Game files: the SS14 extraction tools/bin/reverse-engineering/gamedata-2026-10-31 (client patch 6269408, 2026-10-30); field names
// from the 2026-10-22 client's Lua bindings (FNpcAmplificationInfo, FRarityMonsterInfo, FNpcAttrInfo).
//
// Life = NpcAttr.Hp × (1 + NpcAmplification.Hp[level]) × (1 + RarityMonster.Hp[rarity]) × (1 + NpcAmplification.HpRarity[level][rarity − 1])
//   - NpcAttr.Hp: ConfigLogic/config_npc_attr row <template>, FNpcAttrInfo.Hp (+0x20)                        (observed)
//   - NpcAmplification.Hp: ConfigLogic/config_npc_amplification row <level>, FNpcAmplificationInfo.Hp (+0x08) (observed)
//   - RarityMonster.Hp: ConfigLogic/config_rarity_monster rows with Rarity = r, FRarityMonsterInfo.Hp (+0x20)  (observed)
//   - HpRarity: config_npc_amplification row <level>, FNpcAmplificationInfo.HpRarity[r − 1] (+0x28)          (observed)
//   - the product form: inferred (no client consumer found); supported by Supreme Showdown floors 1–5, whose game-authored Dps
//     column equals this Life ÷ 78–80 s against their 80 s star threshold (research note §2).
// Rarities: 1 Normal ("basic"), 3 Rare (the game's "elite"), 4 Boss (map Boss), 5 Supreme Boss (Travelers, Supreme Showdown).
// Mitigation at levels 82–100 (config_npc_amplification Shield / Armour / FireRes…ChaosRes): 0 ES, 27,272 Armour, 30% all
// resistances, the level 85 dummy's, so the dummy figures transfer before map affixes (research note §9).
//
// How to re-extract next season (research note §11):
//   1. Export the new client tables with the Ue4Export route into tools/bin/reverse-engineering/gamedata-YYYY-MM-DD/.
//   2. Run the decoders in scripts/monster-life/ (README there) from an empty work folder: they read only that game-data folder,
//      the affix catalog and the language table, and write monster-life-<season>.json with every raw value in `register`.
//   3. Diff the new register against the SS14 one (research note §11 lists the values to watch: config_npc_amplification rows
//      82–100, config_rarity_monster Hp, the templates below, config_level monster levels, config_boss_challenge floor 20).
//   4. Add a new season key below with the new values and point CURRENT_SEASON at it; keep the old season for comparison.
//   5. Season identity: the pinnacle boss is config_boss_challenge floor 20's BossName / LevelId; follow its NPC by name in config_npc.

export const CURRENT_SEASON = "SS14";

// The game's per-target damage limit: one attacker deals at most 3 T per 6 frames (0.2 s) to one target, 15 T per second
// (research/dummy-damage-cap-2026-12-01.md, proven). A kill is never faster than Life ÷ 15 T/s.
export const PER_TARGET_DPS_CAP = 15e12;

// The standard map modifier: two "+10% additional monster Max Life" lines (map modifier 219990, d1 = 10) that every logged T8 map
// carried (research/monster-hp-ss13-vs-ss14-2026-10-25.md §2–§6): ×1.1 × 1.1. Applied to map monsters only, never to Travelers
// or Supreme Showdown bosses.
export const STANDARD_MAP_LIFE_FACTOR = 1.21;

const tierMonster = (level, template, templateHp, ampHp, rarityHp, hpRarity, life) => Object.freeze({ level, template, templateHp, ampHp, rarityHp, hpRarity, life });
// A Traveler phase: one phase NPC holds the single Life bar from startFraction down to endFraction of its own Max Life, then the next
// phase NPC replaces it (research note §13.3). Life to deal = Σ Life × (startFraction − endFraction).
// lifeLock: Termination (121080) gets buff 40018 at spawn (affix 200000148: label 3001400 and field 2007110 = 10); the damage step clamps
// every damage record so Life stays at 10% of Max Life until its scripted cast (research/kill-time-life-effects-2026-12-03.md §2.5,
// proven; that Elimination's True Damage passes that step inferred). Read by the kill-time Life effects only (src/kill-time.js).
const phase = (name, npc, template, templateHp, startFraction, endFraction, lifeLock = 0) => Object.freeze({ name, npc, template, templateHp, startFraction, endFraction, lifeLock });

export const MONSTER_LIFE = Object.freeze({
  SS14: Object.freeze({
    extraction: "tools/bin/reverse-engineering/gamedata-2026-10-31 (client patch 6269408, 2026-10-30)",
    // Rarity Life bonus: config_rarity_monster Hp by Rarity (every level-range row of a rarity carries the same value).
    rarityHp: Object.freeze({ normal: 0, magic: 3, rare: 6.5, boss: 12, supremeBoss: 12 }),
    // config_npc_amplification rows: Hp (+0x08) and HpRarity[4] (+0x28, the Supreme Boss column), for the Supreme Boss readings:
    // 85 and 88 the Traveler arenas (research note §13.1), 93 SS20.
    levels: Object.freeze({
      85: Object.freeze({ ampHp: 918142.769, hpRaritySupreme: 3.522 }),
      88: Object.freeze({ ampHp: 61069996.571, hpRaritySupreme: 4.787 }),
      93: Object.freeze({ ampHp: 1148082363819.76, hpRaritySupreme: 1.022 })
    }),
    // Map monsters by tier, Life before map modifiers. Templates: the Netherrealm (异界) set, config_npc_attr 44052 Dust Moth
    // (Normal, 40), 44056 Scarlet-Spot Scarab (Rare, 60), 44058 Maw-Worm (Boss, 100); the SS14 theme and endgame sets use the same
    // 40 / 60 / 100 (per-map spawn lists not joined: inferred). Tier → level: config_sp_map_v2 → config_sp_area_lvl_v2 → the
    // config_level block's monster level (u32 at name end + 0x54; position inferred, T8 log-confirmed): TM7 46xx 82 (and 83: the
    // same Life for these rows), TM8 50xx 86, Profound 53xx 89, Deep Space 54xx 90.
    tiers: Object.freeze({
      TM7: Object.freeze({ label: "TM 7", level: 82, levelNote: "82–83",
        basic: tierMonster(82, 44052, 40, 55237.57, 0, 0, 2209542.8),
        elite: tierMonster(82, 44056, 60, 55237.57, 6.5, 0.268, 31519128.042),
        boss: tierMonster(82, 44058, 100, 55237.57, 12, 0.756, 126098607.596) }),
      TM8: Object.freeze({ label: "TM 8", level: 86,
        basic: tierMonster(86, 44052, 40, 3743243.2, 0, 0, 149729768),
        elite: tierMonster(86, 44056, 60, 3743243.2, 6.5, 0.12, 1886595076.8000002),
        boss: tierMonster(86, 44058, 100, 3743243.2, 12, 0.551, 7547503280.460001) }),
      Profound: Object.freeze({ label: "Profound", level: 89,
        basic: tierMonster(89, 44052, 40, 309345039.042, 0, 0, 12373801601.68),
        elite: tierMonster(89, 44056, 60, 309345039.042, 6.5, -0.055, 131548978277.86049),
        boss: tierMonster(89, 44058, 100, 309345039.042, 12, 0.309, 526412454639.47144) }),
      DeepSpace: Object.freeze({ label: "Deepspace", level: 90,
        basic: tierMonster(90, 44052, 40, 2680174536.8, 0, 0, 107206981512),
        elite: tierMonster(90, 44056, 60, 2680174536.8, 6.5, 0.032, 1244673055354.32),
        boss: tierMonster(90, 44058, 100, 2680174536.8, 12, 0.428, 4975476011971.921) })
    }),
    // Travelers (Supreme Bosses, rarity 5; manual 4003010721), one boss per Timemark difficulty (research note §13, §14).
    // Arena: the Timemark board's MapType 3 node (config_sp_map_v2 BossId / LevelId) names the "Rift of Dimensions" arena; its
    // config_level BaseLevel is the monster level (observed): node 2000000 → config_level 3051, level 85 (TM7); node 2000002 → 3052,
    // level 88 (TM8); node 2000003 → 3053, level 88 (Profound). config_level 300033–300040 (read 84 before) are design test slices.
    // Arena Life: 3051's InitMapModifier config_map_modifier 296146 = affix 101010256 [284], "+284% additional monster Life" (×3.84,
    // observed); 3052 / 3053 carry none. One Life bar: the AI trees hand the bar to the next phase NPC at 70% and 40% (§13.3).
    // In-game check (§14, the user's TM8 fight, UE_game.log 2026-12-03): LevelId 3052, SetSceneLv 88, phase NPCs 121084 → 121085 →
    // 121080 (rarity 5), kill task 1278001 on the last; the phase times fit the one-bar 4.49 T at about a third of the dummy figure.
    // Consistent, not proven: the log holds no Life value. Status: "established" (game files), "provisional" (files + one consistent
    // run; open: the Supreme HpRarity column above level 84, server-side scaling, §13.6), "notEstablished" (no figure is shown).
    travelers: Object.freeze({
      TM7: Object.freeze({ label: "TM7 Traveler", name: "Realm Lord", tier: "TM7", node: 2000000, arenaLevelId: 3051, level: 85,
        arenaLifeMultiplier: 3.84, status: "established", phases: Object.freeze([
          phase("Singularity", 121073, 10380, 237, 1, 0.7), phase("Punishments", 121074, 10390, 338, 0.7, 0.4), phase("Calamity", 121075, 10400, 237, 0.4, 0)]) }),
      TM8: Object.freeze({ label: "TM8 Traveler", name: "End of Confusion", tier: "TM8", node: 2000002, arenaLevelId: 3052, level: 88,
        arenaLifeMultiplier: 1, status: "provisional", phases: Object.freeze([
          phase("Singularity", 121084, 10402, 865, 1, 0.7), phase("Punishments", 121085, 10403, 1236, 0.7, 0.4), phase("Termination", 121080, 10401, 865, 0.4, 0, 0.1)]) }),
      // Final Reflux: arena 3053 at level 88 with no arena Life line. In-game check (§14.6, the user's Profound fight, UE_game.log
      // 2026-12-03): LevelId 3053, SetSceneLv 88 with Profound (rank 12, level 89) selected, so the level is config_level BaseLevel,
      // not the tier; phase NPCs 121084 → 121085 → 121086 (one corrupted Termination, config_npc_attr 10404, Life 485, "Lose 60%"),
      // no 121087 (3.79 T by the files). By user decision 2026-12-03 Profound uses TM8's phases and its higher 4.49 T
      // (both read the same in game). Open as for TM8 (§13.6).
      Profound: Object.freeze({ label: "Profound Traveler", name: "Final Reflux", tier: "Profound", node: 2000003, arenaLevelId: 3053, level: 88,
        arenaLifeMultiplier: 1, status: "provisional", phases: Object.freeze([
          phase("Singularity", 121084, 10402, 865, 1, 0.7), phase("Punishments", 121085, 10403, 1236, 0.7, 0.4), phase("Termination", 121080, 10401, 865, 0.4, 0, 0.1)]) })
    }),
    // "SS20" = Supreme Showdown floor 20 (config_boss_challenge floor 20: BossName "Supreme: Sons of Rising Tide", LevelId 1000334,
    // StarReq [-1, 80, 160], empty Dps). Level 93 (config_level 1000334, BaseLevel, read by the variable-length reader, research note §13.7). Three bosses,
    // config_npc 2400227 Basatan / 2400228 Kasogesa / 2400229 Dagon, templates 40727–40729 (Life 30 each), rarity 5:
    // 30 × (1 + 1148082363819.76) × 13 × 2.022 = 905.35 T each. Open: affix 1027378154 (node 1016 on trigger 1000011) may add
    // effective Life (a once-per-fight save or phase change).
    ss20: Object.freeze({ label: "SS20", name: "Supreme: Sons of Rising Tide", floor: 20, level: 93, levelId: 1000334,
      bosses: Object.freeze([
        Object.freeze({ name: "Basatan", npc: 2400227, template: 40727, templateHp: 30, life: 905354790461775.1 }),
        Object.freeze({ name: "Kasogesa", npc: 2400228, template: 40728, templateHp: 30, life: 905354790461775.1 }),
        Object.freeze({ name: "Dagon", npc: 2400229, template: 40729, templateHp: 30, life: 905354790461775.1 })
      ]) })
  })
});

/** A Supreme Boss's Life at `level` from the stored factors (template × (1 + Hp[level]) × (1 + 12) × (1 + HpRarity[level][4])). */
export function supremeBossLife(templateHp, level, season = CURRENT_SEASON) {
  const data = MONSTER_LIFE[season], row = data?.levels[level];
  if (!row) return null;
  return templateHp * (1 + row.ampHp) * (1 + data.rarityHp.supremeBoss) * (1 + row.hpRaritySupreme);
}

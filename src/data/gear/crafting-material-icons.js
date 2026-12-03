// Crafting material icons for the Craft cost box (src/craft-cost-panel.js), keyed by config_item_base id (the ids of
// CRAFTING_SS14.materials). Each icon is the item's own icon field in config_item_base (gamedata-2026-10-31), exported read-only
// from the installed client's base paks with the bundled Ue4Export ([Texture], 2026-12-03; no PreMountPak patch carries these
// textures) from UE_game/Content/Art/UI/Textures/Common/Icon/<Item|Ash>/128/<name>.uasset (256 x 256 RGBA), resized to 64 px webp
// with alpha in src/assets/tli/materials/. A material without an entry shows its name only.
//
// id      icon field (config_item_base)          folder
// 100300  UI_Item_chuhuoyuanzhiV3_Icon_128      Item   Flame Elementium
// 100200  UI_Item_chuhuolingshaV3_Icon_128      Item   Flame Sand
// 100400  UI_Item_chuhuocanzhaV3_Icon_128       Item   Flame Residue
// 200003  UI_Ash_09StonelowXUNJIE_Icon_128      Ash    Fine Ember
// 200028  UI_Ash_20StonelowYOUZHI_Icon_128      Ash    Precious Ember
// 200029  UI_Ash_21StonelowZHENGUI_Icon_128     Ash    Matchless Ember
// 200030  UI_Ash_22StonelowZHIZHEN_Icon_128     Ash    Ultimate Ember
// 200021  UI_Item_zhenlihuashi_Icon_128         Item   Truth Fossil
// 300006  UI_Item_ShenShengHuiJin_Icon_128      Item   Sacred Fossil
// 5080    UI_Item_Core_01_Icon_128              Item   Energy Core
// 210002  UI_Item_FuXiuZhouXin_Icon_128         Item   Corrupted Axis
// 210003  UI_Item_HuiHuangZhouXin_Icon_128      Item   Glorious Axis
//
// 210000  UI_Item_yimozhihe_Icon_128            Item   Aemberon Core
// 210001  UI_Item_shimozhihe_Icon_128           Item   Familiar Nexus
//
// Aemberon Core and Familiar Nexus (user request 2026-12-03): the reference site's copies of the same game textures,
// UI/Textures/Common/Icon/Item/128/UI_Item_yimozhihe_Icon_128.webp and ..._shimozhihe_Icon_128.webp
// (256 x 256 RGBA, from the item pages /en/Aemberon_Core and /en/Familiar_Nexus), resized to 64 px webp with alpha.
//
// 5140    UI_Item_ZhuiYiSuiXU_Icon_128          Item   Memory Scrap
// 5144    UI_Item_ZhuiYiYouSi_Cheng_Icon_128    Item   Memory Thread - Epic
// Memory Scrap and Memory Thread - Epic (Hero Memory Craft cost box, 2026-12-03): the reference site's copies of the game textures
// (cdn .../UI/Textures/Common/Icon/Item/128/<icon field>.webp, 256 x 256 RGBA), resized to 64 px webp with alpha.

const DIR = "./src/assets/tli/materials/";

export const CRAFTING_MATERIAL_ICONS = Object.freeze({
  100300: `${DIR}flame-elementium.webp`,
  100200: `${DIR}flame-sand.webp`,
  100400: `${DIR}flame-residue.webp`,
  200003: `${DIR}fine-ember.webp`,
  200028: `${DIR}precious-ember.webp`,
  200029: `${DIR}matchless-ember.webp`,
  200030: `${DIR}ultimate-ember.webp`,
  200021: `${DIR}truth-fossil.webp`,
  300006: `${DIR}sacred-fossil.webp`,
  5080: `${DIR}energy-core.webp`,
  210002: `${DIR}corrupted-axis.webp`,
  210003: `${DIR}glorious-axis.webp`,
  210000: `${DIR}aemberon-core.webp`,
  210001: `${DIR}familiar-nexus.webp`,
  5140: `${DIR}memory-scrap.webp`,
  5144: `${DIR}memory-thread-epic.webp`,
});

/** The icon path of a material id, or null. */
export const craftingMaterialIcon = (id) => CRAFTING_MATERIAL_ICONS[Number(id)] || null;

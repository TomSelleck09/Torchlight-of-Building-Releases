import { HERO_TRAIT_SUPPORT_SLOTS } from "./hero-trait-slot-supports.js";
import { additionalDamagePathSources } from "./damage-path-sources.js";
import { neutralStatuses, refineCoverage, setCoverageContext, dazeStatus, coreLinesCoverage } from "./line-coverage.js";
import { damagePathPanelMarkup } from "./damage-path-panel.js";
import { OPEN_QUESTIONS, openQuestionsFor, openQuestionsText } from "./open-questions.js";
import { bugAreaForView, platformName } from "./feedback-links.js";
import { createFeedbackDialog } from "./feedback-dialog.js";
import { compactBuildCode, expandBuildCode } from "./build-code-compact.js";
import { calculationReportContext } from "./feedback-report-context.js";
import { APP_VERSION } from "./app-version.js";
import { createPlannerCache, damagePathPlanner } from "./planner-cache.js";
import { boostedKismetAffixHtml, microFateEffectScale, parseKismetEffect, starTrailNote } from "./kismet-effects.js";
import { parseBlockModifier } from "./block-model.js";
import { kismetAffixCoverage, pactEffectCoverage } from "./pact-coverage.js";
import { modeledCoreTalents } from "./core-talent-model.js";
import { heroMemoryLineCoverage, revivedAffixCoverage } from "./hero-memory-model.js"; import { catsNightSafariStatus } from "./erika-wind-stalker.js";
import { findSupportValidation } from "./data/stats/support-validation-2026-09-08.js";
import { calculatePlanner, buildCharacterLevel } from "./planner.js";
import { automaticCombatConditionIds, bestCaseCombat } from "./combat-condition-mode.js";
import { classifySkillCoverage, supportClauseCoverage, supportLineCoverage } from "./skill-coverage.js";
import { curseSlotSummary } from "./curse-limit.js";
import { configurationPanelMarkup, clampCombatValue } from "./configuration-panel.js";
import { SKILL_USE_MIN_SECONDS, SKILL_USE_MAX_SECONDS } from "./press-schedule.js";
import { coverageBadge, gearCopyReason, gearJoinedLineParts, gearLineCoverage, gearLineCoverageReason, talentEffectCoverage, talentLineCoverage, slateLineCoverage, slateLineCoverageReason, prismAffixCoverage, prismAffixCoverageReason, heroTraitCoverage, heroTraitCoverageReason } from "./calculation-coverage.js";
import { scorchingBeamBaseHits, strippedBeamHitCoefficient } from "./scorching-beam-base-hit.js";
import { damagePathControlsMarkup, renderStatSheet } from "./stat-sheet.js";
import { selectStatTab } from "./stat-sheet-tabs.js";
import { ALL_SKILLS, fitSidebarSpacing, sidebarDamageLimitHtml, sidebarKillTimeInputs, statsSidebarMarkup, statsSidebarModel } from "./stats-sidebar.js";
import { readKillTimePrefs, writeKillTimePrefs } from "./kill-time.js";
import { killTimeBossTooltipHtml, killTimeTooltipHtml, sidebarKillTime } from "./kill-time-tooltip.js";
import { skillUptimeHtml } from "./skill-uptime.js";
import { minionSkillRatesHtml, summonMinionSkillRates } from "./minion-skill-rates.js";
import { fireHitMitigation, mitigateScorchingBeamCycle } from "./target-hit-mitigation.js";
import { canDropGearInSlot } from "./gear-drag.js";
import { TWO_HANDED_WEAPON_TYPES, isTwoHandedItem, twoHandedOffHandBlock } from "./weapon-damage-model.js";
import { folkloreRingModifier, folkloreRingOptionFromModifiers } from "./legendary-ring-options.js";
import { escapeHtml } from "./html.js"; import { normalizePercentageText } from "./percentage-text.js"; import { traitKeywordTextHtml, traitKeywordDetailsHtml, traitGrantNoteHtml } from "./trait-keyword-markup.js";
import { isRenameKey, resolveBuildRename } from "./build-tab-rename.js";
import { slateShortcutAction } from "./slate-shortcuts.js";
import { qolHelpButton, qolHelpTooltipHtml } from "./qol-help.js";
import { followerPanelMarkup, tooltipHeadIcon, followerPickerMarkup, followerSkillTooltipHtml, followerTooltipHtml, followerTooltipRarity, followerSkillSelectorView, followerSelectorEntries, followerSelectorInitialIndex, pickFollower, setFollowerSkill, followerSkillDraft, applyFollowerSkillDraft, followerDraftWithTier, followerDraftWithAffix, readHeroPanelTab, writeHeroPanelTab, followerOverviewMarkup } from "./follower-panel.js";
import { followerById, followerRarityById } from "./follower-model.js";
import { maxActiveDivinityKey, resolveTalentCandidate } from "./candidate-sources.js";
import { withProphecyReplacements } from "./prophecy-of-revelation.js";
import { calculateSelenaTownBaseline, calculateTalentSlateCandidate, calculatePactCandidate, calculateEquipmentCandidate, compareObservedDamageStates, calculateAuraLedger, calculateAvailableEnergy, allocateSkillEnergy, applyCapturedEnergyCosts, energyCostForSupportSlots, energyCostForSupportPositions, collectNormalizedGearModifiers, aggregateNormalizedModifiers } from "./engine.js";
import { corrosionRemovesBaseAffixes } from "./gear-base-stats.js";
import { legendaryGameBaseLines, missingLegendaryBaseLines } from "./legendary-base-lines.js";
import { leveledSkillDamage } from "./skill-damage-progression.js";
import { skillDisplaySs13, highlightedSkillEffect, highlightedAuraEffect } from "./skill-display-ss13.js";
import { supportDisplaySs13, highlightedSupportEffect } from "./support-display-ss13.js";
import { sampleBuild } from "./data/sample-build.js";
import { selenaScorchingBeamTalentSetupSs13 } from "./data/talents/selena-scorching-beam-ss13.js";
import { professionTreeLayoutsSs13 } from "./data/talents/profession-tree-layouts-ss13.js";
import { allProfessionTalentCatalogueSs13 } from "./data/talents/all-profession-trees-ss13.generated.js";
import { divinitySlateAffixesSs13, divinitySlateTreeFamiliesSs13 } from "./data/divinity-slate-affixes-ss13.js";
import { netherKingFixedAffixesSs13 } from "./data/nether-king-slate-affixes-ss13.js";
import { assignSkillBoardSlot, moveSkillBoardSlot, skillBoardRows } from "./skill-board-slots.js";
import { PLANNER_SEARCH_DEBOUNCE_MS, PLANNER_SEARCH_FOLLOW_MS, PLANNER_SEARCH_LIMIT, PLANNER_SEARCH_MIN_LENGTH, buildCardSearchLines, createSearchIndex, domSearchRows, elementAtPath, elementPath, elementRowLabel, flatSearchResults, areasForPage, highlightChipLabel, highlightSearchText, htmlToSearchLines, normalizeSearchText, plannerSearchShortcut, scrollClearOfPanel, searchCountLabel, searchPlannerIndex, searchResultKey, searchTargetsByKey, withoutPrefixLines } from "./planner-search.js";
import { isSpiritMagusSkill } from "./magus-active-slot.js";
import { boardSkillChoices, minionInherentSkills, removeActiveSlotMagi } from "./minion-skill-owners.js";
import { isModuleSkillName, moduleAffixById, moduleAffixOptions, normalizeModuleProtocols, MODULE_AFFIX_SLOT_COUNT } from "./module-protocols.js";
import { supportSlotsForSetup, supportFitsSlot, transferSupportSlot, userInstalledSupports, itemGrantedSupports } from "./support-slot-transfer.js";
import { gameRuleDecides, supportCanSupportSkill, exclusiveSupportFits } from "./support-compatibility.js";
import { judgmentAffectedSlateIds, scaleJudgmentAffix, isActiveJudgment, judgmentAffixTargetPercent, JUDGMENT_LINK_EFFECT_PERCENT } from "./slate-judgment.js";
import { netherKingUltimateAffixesSs13 } from "./data/nether-king-ultimate-affixes-ss13.js";
import { legendarySlateSlotTypesSs14 } from "./data/slates/legendary-slate-slot-types-ss14.js";
import { BANISHMENT_EFFECTS, AUTHORITY_TEXTS, authorityMarkedSlates } from "./nether-king-authority.js";
import { netherKingLineNote } from "./nether-king-migration.js";
import { pedigreeCoreAffixesSs13 } from "./data/pedigree-core-affixes-ss13.js";
import { PEDIGREE_OF_GODS, pedigreeSlotTypes, normalizePedigreeAffixes } from "./pedigree-slots.js";
import { selenaScorchingBeamGearSs13 } from "./data/gear/selena-scorching-beam-ss13.js";
import { equipmentSlots, craftItemTypes, voraxItemTypes } from "./data/gear/crafting-catalog-ss13.js";
import { rareBaseItemsSs13 } from "./data/gear/rare-base-items-ss13.generated.js";
import { isLegacyRareBase, rareBaseById, rareBaseByName, rareBaseForItem } from "./rare-base-lookup.js";
import { itemBaseName } from "./item-base-name.js";
import { slateBaseName } from "./slate-base-name.js";
import { baseAffixesSs13, baseAffixTiersSs13 } from "./data/gear/base-affixes-ss13.generated.js";
import { voraxBaseAffixSlotPool } from "./vorax-base-affixes.js";
import { voraxLegendaryAffixPool } from "./vorax-legendary-pool.js";
import { craftAffixesSs13 } from "./data/gear/craft-affixes-ss13.generated.js";
import { legendaryGearSs13 } from "./data/gear/legendary-gear-ss13.generated.js";
import { corrodedLinesById, corrodedLinesFor } from "./legendary-corroded-lines.js";
import { corrosionImplicitsForBase, defaultBaseForItem } from "./data/gear/corrosion-implicits-ss13.js";
import { BELT_BLEND_CATEGORIES, beltBlendById, beltBlendOptions } from "./belt-blend-options.js";
import { legendaryEntryForItem } from "./legendary-catalog.js";
import { affixPanelRows, affixPanelToggle, affixSlotEntry, graftLineTypeKey, graftListDonors, defaultPanelLibrary, defaultPanelSlot, familyPanelSummary, groupPanelFamilies, itemLevelOptions, keptPanelLibrary, optionPanelRows, optionPanelToggle, panelGroupFamily, panelLibraries, slotSide, voraxItemLevelOptions } from "./craft-affix-panel.js";
import { panelFamilyGroupsSs14 } from "./data/gear/panel-family-groups-ss14.generated.js";
import { keptMemoryRow, memoryCardRows, memoryFamilyRow, memoryPanelToggle } from "./memory-craft-panel.js";
import { keptSlateRow, slatePanelToggle } from "./slate-craft-panel.js";
import { lunarPhaseHero, lunarPhaseConflict, mismatchedLunarSlots } from "./hero-exclusive-revivals.js";
import { CARD_VALUE_RANKS, cardFixedLineMarkup, cardRowMarkup, cardSectionMarkup, cardSummaryMarkup, cardTabChain, cardTabKey, cardTabNeighbour, cardTabTarget, chooseSlottedTier, chooseTierAndValue, mergeTabChains, numberTabChain, numberTabTarget, rangeSlotIndexes, setOpenCardPicker, syncCardValueInputs, syncTierChips, tierChipsMarkup } from "./craft-item-card.js";
import { towerSequencesSs13 } from "./data/gear/tower-sequences-ss13.generated.js";
import { towerSequenceOptionMarkup } from "./tower-sequence-options.js";
import { voraxCraftingSs13 } from "./data/gear/vorax-crafting-ss13.generated.js";
import { selenaScorchingBeamPactsSs13 } from "./data/pacts/selena-scorching-beam-ss13.js";
import { pactspiritCatalogSs13 } from "./data/pacts/pactspirit-catalog-ss13.js";
import { orderedPactspiritNodes, pactspiritEffectsAtLevel, pactspiritLevel, togglePactNodeChain } from "./pactspirit-levels.js";
import { etherealPrismBases, inverseImageEffectMultiplier, inverseImageReflectedCoordinates, inverseImageReflectionMap, inverseImageReflectedBounds, prismTalentNodes, inverseImageRoll, inverseImageRolls, prismAffixes, prismBaseEffect, prismReplacesCore, prismSupportsLegendaryAffix, prismLegendaryAffixesForBase, prismAffectsNode, prismArea, prismAreaBounds, prismNodeAffixes, prismRareAffixesForBase, prismHazeBaseAffixes, prismDraftBaseAffix, prismCraftedItem, prismLevel, prismAffixTargetTier, PRISM_AFFIX_TIER_TABS } from "./prism-crafting.js";
import { etherealPrismIcons } from "./prism-icons.js";
import { switchHeroLoadout } from "./hero-loadouts.js";
import { equippedKismetSummary } from "./pact-kismet-summary.js";
import { resolvePactLimits, pactNodeAllocationBlock, kismetInstallBlock } from "./pact-limits.js";
import { fateExtraSlots, fateSlotChoice, fateSlotChoices, pactNodeBorderClass, pactNodeIcon } from "./fate-slot-unlocks.js";
import { kismetCatalogSs13 } from "./data/pacts/kismet-catalog-ss13.js";
import { kismetAffixesWithRolls, kismetKindForRing, kismetRollControls, kismetSlotKey, normalizeKismetRolls } from "./kismet-crafting.js";
import { transferKismetSlot } from "./kismet-slot-transfer.js";
import { pactspiritTreesSs13 } from "./data/pacts/pactspirit-trees-ss13.js";
import { activeCapturedPactspirits, selectPactspirit, sortPactspirits } from "./pactspirit-selection.js";
import { carryKismetsToSpirit } from "./pact-kismet-carry.js";
import { selenaScorchingBeamSlatesSs13 } from "./data/slates/selena-scorching-beam-ss13.js";
import { selenaCompleteSkillLoadoutSs13 } from "./data/skills/selena-complete-skill-loadout-ss13.js";
import { activationMediumAffixLines, activationMediumLineConfigs, activationMediumSelectedLines, activationMediumSecondaryTierData, configurableSupportTierData, defaultConfigurableSupportConfig, normalizeProgressionSupportConfig, progressionRangeLabels, progressionSupportHasStars, progressionSupportTierData, progressionSupportText, specialSupportStarBonusFor, specialSupportTierData } from "./data/skills/special-support-tiers-ss13.js";
import { amSetLineRoll, amSetLineTier, amSwapChoice, amTypedRoll, applySupportOption, applySupportTypedValue, keptSupportRow, progressionSetRoll, progressionSetTier, progressionTypedRoll, rangeLabel, specialSetRoll, specialSetTier, specialTypedRoll, supportCrafterKind, supportCrafterRows, supportTierDisplayLines, supportTierLineParts } from "./support-crafter.js";
import { selenaScorchingBeamObservedSnapshots } from "./data/stats/selena-scorching-beam-observed-snapshots.js";
import { tliArt } from "./data/assets/tli-art.js";
import { refdataSkillCatalogSs13, refdataSupportCatalogSs13, refdataEquipmentCatalogSs13 } from "./data/catalogs/refdata-ss13.js";
import { heroCatalogSs13, heroById } from "./data/heroes/hero-catalog-ss13.js";
import { allHeroTraitsSs13 } from "./data/heroes/all-hero-traits-ss13.generated.js";
import { sageElixirsSs13 } from "./data/heroes/sage-scent-ss13.generated.js";
import { sageScentIngredientsSs13 } from "./data/heroes/sage-scent-options-ss13.js";
import { heroMemoryAffixesSs13 } from "./data/heroes/hero-memory-affixes-ss13.js";
import { heroMemoryTierAffixesSs13 } from "./data/heroes/hero-memory-tiers-ss13.js";
import { heroMemoryFixedT0AffixesSs13 } from "./data/heroes/hero-memory-fixed-t0-ss13.js";
import { regularRevivedAffixesSs13, regularRevivedAffixNamesSs13, lunarPhaseRevivedAffixesSs13, normalizeRevivedAffix, revivedAffixForMemoryType, revivedAffixTiers, revivedAffixRollRange, equippedBaseTraitSlot, memoryFitsBaseTraitSlot } from "./data/heroes/memory-revival-ss13.js";
import { lunarPhaseRevivedAffixDetailsSs13 } from "./data/heroes/memory-revival-details-ss13.js";
import { baseTraitDescriptionForLevel, withoutArtificialMoonLines, baseTraitLevelForMemory, slotTraitLevel, nonBaseTraitLevelExtras, artificialMoonGate, clampMemoryEnhancement, closestMemoryTier, memoryBaseStatLabel, memoryScaledBaseStat, rolledMemoryAffixText, memoryMaxEnhancementForRarity, memoryTierNumericValue, traitLevelBonusForEnhancement, memoryTraitLevelContribution, waxAndWaneLabel } from "./hero-memory-rules.js";
import { baseTraitReducedLine, baseTraitReductionLabel, baseTraitSlotFit, baseTraitSlotNoteHtml, baseTraitSlotReduction } from "./base-trait-memory-preview.js";
import { MAX_TALENT_POINTS, TALENT_THRESHOLDS, allocateTalentToMaxWithPrerequisites, allocateTalentWithPrerequisites, canAllocateTalent, pruneInvalidTalentRanks, removeTalentWithDependents, talentEffectText, talentPointTotals } from "./talent-rules.js";
import { godTalentTreesSs13, talentFamiliesSs13, talentOptionsForSlot } from "./talent-selection-rules.js";
import { SLATE_BOARD_ROWS, adjacentSlateIds, autoPlaceSlates, canPlaceSlate, isCopySlate, netherKingPreviewGrowth, repairSlatePlacements, slateArtTransform, slateGrownIndexes, slateOffsets, slateSize, slateTransformRules } from "./slate-board.js";
import { downloadBackup, isSafeMode, setSafeMode } from "./recovery-core.js";
import { buildCodeFromFileText, buildFileName, buildFileText, copyBuildCodeToClipboard, downloadTextFile, shareableBuildCode } from "./build-file.js";
import { restoreLatestRevision } from "./planner-state.js";
import { selectorBaseLevel } from "./skill-level-input.js";
import { clearPlannerState, createBuild, defaultPlannerState, deleteAllBuilds, deleteBuild, duplicateActiveBuild, encodePlannerState, importBuildCode, libraryLoadIssues, loadBuildLibrary, loadPlannerState, plannerLibraryStorageKey, plannerStorageIssue, plannerStorageStatus, reconcileExternalLibraryChange, restoreBuildsFromBackup, savePlannerState, setActiveBuild, openBuildChangedElsewhere, dismissOpenBuildChange, markPlannerStateClean, startNewLibrary, takeRecoveredUnsavedBuilds, updateActiveBuildMetadata } from "./planner-state.js";
import { carinoSpecialAmmoOptions } from "./carino-special-ammo.js";
import { importReportText, importSnapshot, listSnapshots, loadGameIdMap, readGameLogFile } from "./game-log-import.js";
import { gameLogAutoSnapshots, gameLogBuildName, gameLogFileStatusMarkup, gameLogFoundMarkup, gameLogListFailedMarkup, gameLogSnapshotListMarkup, gameLogSummaryMarkup } from "./game-log-import-view.js";
import { heroTraitTree, heroTreeRules, heroTreeSelections, heroTreeCapacity, treeRowLevelKey, TREE_ROW_LEVELS, EXTRA_PICK_LEVEL, treeBoardLayout } from "./hero-trait-tree.js";
import { treeExtraRowMarkup, treeExtraRowTooltipHtml, EXTRA_ROW_NOTE } from "./hero-trait-tree-markup.js";
import { heroTraitLevelBonus } from "./character-stats.js";
import { normalizeSunsEmbraceItem } from "./suns-embrace-normalization.js";
import { legendaryModifierSignature, reconcileLegendaryModifiers } from "./legendary-modifier-signature.js";
import { applyLegendaryEditorEdits, editableLegendarySlots, legendaryEditorModel, legendarySourceForItem, legendaryTierForText, rollValuesFromText } from "./legendary-editor-model.js";
import { legendaryLineTiers, legendaryTierTemplate } from "./legendary-affix-tiers.js";
import { MEMORY_RARITIES, craftTierChoices, memoryAffixSlotFlag, memoryAffixSlots, memoryRarityLabel, memoryRevivalFlag, memoryRevivalOptions, memoryTierEligibility, revivedAffixRevivalOption, trimMemoryDraftToRarity } from "./affix-tier-eligibility.js";
import { allPlaceholderTemplates, keywordRollParts, placeholderOption, placeholderOptionForText, placeholderOptionTemplate, placeholderPool } from "./legendary-placeholder-pools.js";
import { itemCardRarity } from "./graft-legendaries.js";
import { upgradeLegacyCapturedCorrosion } from "./legacy-corrosion-migration.js";
import { corrosionEditorChoice, corrosionEntryRanges, corrosionEntryValues, corrosionPoolForItem } from "./corrosion-implicit-options.js";
import { AEMBER_MAX_LINES, AEMBER_SOURCE, FIRST_AEMBER_ID, aemberPool, aemberTransformTargets, canAddAemberLine, craftTransformedAember, isFirstAember, isTransformedAember, legendaryGameBase } from "./first-aember.js";
import { installPageScale, pageZoom, toPagePx } from "./page-scale.js";
import { currentLanguage, displayGameLine, displayGameTemplate, displayGameText, gameSearchText, searchableText, withEnglishGameText, initLanguage, onGameTextLoaded, onLanguageChange, setLanguage, t, tParts } from "./i18n.js";
import { applyStaticText, captureStaticText, languageSelectorMarkup } from "./i18n-dom.js";
import { installTooltipAnchorWatch } from "./tooltip-anchor-watch.js";
import { installTooltipWheelScroll } from "./tooltip-wheel.js";
import { affixSearchMatches, affixSearchTokens, chooseTierForValue, rangeContains } from "./affix-editor-input.js";
// Game object text for display (src/i18n.js displayGameText): names whole, lines clause by clause. Display only: the English
// stays in every value, data-* attribute, key and handler; only the shown text, titles and aria-labels take these.
const gameName=(kind,text)=>escapeHtml(displayGameText(kind,text));
const gameLineHtml=(kind,text)=>escapeHtml(displayGameLine(kind,text));
// A decorated English line (number spans from highlightedSkillEffect / highlightedSupportEffect / highlightedAuraEffect, which
// decide on the English) shown in the current language: the game's line, with each span carried over by its value (the
// Chinese templates reuse the English numbers). English, or a line the table lacks, keeps the decorator's own HTML.
function translatedHighlight(kind,english,html){
  if(currentLanguage()==="en")return html;
  const englishLines=String(english??"").split("\n"), htmlLines=String(html??"").split("\n");
  if(englishLines.length>1&&englishLines.length===htmlLines.length)return englishLines.map((line,index)=>translatedHighlight(kind,line,htmlLines[index])).join("\n");
  const shown=displayGameLine(kind,english);
  if(shown===english)return html;
  let out=escapeHtml(shown), cursor=0;
  for(const match of String(html).matchAll(/<(span|b) class="([^"]+)">([^<]*)<\/\1>/g)){
    const value=match[3]; if(!value)continue;
    // A whole number only: "5%" must not land inside "25%" (no digit or "." on either side).
    const find=(from)=>{ for(let at=out.indexOf(value,from);at>=0;at=out.indexOf(value,at+1)){ if(!/[\d.]/.test(out[at-1]||"")&&!/\d/.test(out[at+value.length]||""))return at; } return -1; };
    let at=find(cursor); if(at<0)at=find(0); if(at<0)continue;
    const wrapped=`<${match[1]} class="${match[2]}">${value}</${match[1]}>`;
    out=out.slice(0,at)+wrapped+out.slice(at+value.length); cursor=at+wrapped.length;
  }
  return out;
}
// Windows larger than 1920 × 950 draw the design-size layout bigger (CSS zoom on the root; src/page-scale.js).
// Rects and pointer coordinates are window pixels; lengths written to style go through toPagePx.
installPageScale(globalThis.window, globalThis.document);
// Display language (user request 2026-11-24; src/i18n.js): the viewer's stored choice, else the browser languages. index.html's own
// text is captured before anything renders and shown in the language (src/i18n-dom.js); the selector is the header's last item.
initLanguage({ navigator: globalThis.navigator, storage: (() => { try { return globalThis.localStorage; } catch { return null; } })(), document: globalThis.document });
captureStaticText(globalThis.document?.body);
globalThis.document?.querySelector(".site-header .header-actions")?.insertAdjacentHTML("beforeend", languageSelectorMarkup());
applyStaticText();

function upgradeExistingCorrodedItems(state) {
  const capturedById=new Map(selenaScorchingBeamGearSs13.items.map((item)=>[`captured-${item.slot}`,item]));
  const upgrade=(item)=>{
    if(!item)return item;
    if(item.name==="Sun's Embrace")return normalizeSunsEmbraceItem(item);
    const captured=capturedById.get(item.sourceInventoryId)||selenaScorchingBeamGearSs13.items.find((entry)=>entry.name===item.name);
    // Only a legacy copy that still holds the captured corrosion line in its modifiers (src/legacy-corrosion-migration.js).
    upgradeLegacyCapturedCorrosion(item,captured);
    const legendarySource=legendaryEntryForItem(item);
    if(legendarySource&&item.legendaryModifiers?.length){
      const knownLegendarySignatures=legendaryKnownModifierSignatures(legendarySource);
      reconcileLegendaryModifiers(item,knownLegendarySignatures);
    }
    return item;
  };
  (state.equipmentInventory||[]).forEach(upgrade);
  Object.values(state.equipmentOverrides||{}).forEach(upgrade);
  for(const override of Object.values(state.equipmentOverrides||{})){
    const source=(state.equipmentInventory||[]).find((item)=>item.id===override.sourceInventoryId);
    if(source?.rarity&&!override.rarity)override.rarity=source.rarity;
  }
}

for (const entry of refdataSkillCatalogSs13) tliArt.skills[entry.name] ||= entry.icon;
for (const entry of refdataSupportCatalogSs13) tliArt.supports[entry.name] ||= entry.icon;

let build = structuredClone(sampleBuild);
// Safe mode (Recovery screen): the planner opens on the Builds page and never runs build calculations until resumed.
const calculationsPaused = (() => { try { return isSafeMode(sessionStorage); } catch { return false; } })();
let plannerState = loadPlannerState();
upgradeExistingCorrodedItems(plannerState);
let activeTalentPanel = "Goddess of Deception";
let activeTalentSlot = 0;
let activeWorkspaceView = "talents";
let activeStatsPanel = "sheet";
let selectedDamagePath = "hit";
// The stats sidebar's picker and the Calculations tab share this choice; ALL_SKILLS (the default, user request 2026-11-22) shows the
// build's totals in the sidebar and the Main Skill on the stat sheet, a skill its own damage (src/sidebar-skill-damage.js).
let selectedStatSheetSkill = ALL_SKILLS;
const workspaceLocationKey = "tli-builder:workspace-location:v1";
function readWorkspaceLocation(){
  try{return JSON.parse(sessionStorage.getItem(workspaceLocationKey)||"null");}catch{return null;}
}
function saveWorkspaceLocation(){
  try{sessionStorage.setItem(workspaceLocationKey,JSON.stringify({view:activeWorkspaceView==="talents"&&talentSlateMode?"slates":activeWorkspaceView,panel:activeTalentPanel,statsPanel:activeStatsPanel,damagePath:selectedDamagePath,statSheetSkill:selectedStatSheetSkill,scrollY:window.scrollY}));}catch{}
}
let activePrismTreeSlot = 1;
let prismDraft = null;
let prismEditingId = null;
let pendingPrismPlacement = null;
let prismDrag = null;
let suppressPrismClick = false;
let skillDrag = null;
let suppressSkillClick = false;
let supportDrag = null;
let suppressSupportClick = false;
let suppressSupportContextMenu = false;
let kismetDrag = null;
let suppressKismetClick = false;
let suppressKismetContextMenu = false;
let gearDrag = null;
let suppressGearClick = false;
let selenaDanceDrag = null; // trait-tree drag (every tree hero: src/hero-trait-tree.js)
let suppressSelenaDanceClick = false;
// Config tab "Best-case assumptions" section: collapsed by default, kept open across re-renders once the user opens it.
let bestCaseAssumptionsOpen = false;
let configSectionOpen = { scenario: true, choices: true, manual: false, advanced: false };
// The "Skill use" control to focus after the next Config render (src/configuration-panel.js; a switch to Every moves focus to the seconds input).
let skillUseFocus = null;
// Condition ids an exclusive choice can pin (src/planner.js exclusiveConditionGroups).
const exclusiveChoiceConditionIds = ["blur", "blurRecentlyEnded", "moving", "nearTarget", "distantTenMeters", "lowLifeAssumed", "lowManaAssumed"];
let activeCoreThreshold = 12;
let selectedTalentCoordinate = "4,0";
let selectedEquipmentSlot = "helmet";
let equipmentCraftMode = "rare";
let selectedLegendaryIndex = -1;
let selectedLegendaryBase = "";
let selectedLegendaryBeltBlendId = "";
let selectedLegendaryTowerSequenceId = "";
let selectedCorrosionIndex = -1;
let selectedLegendaryCorrodedModifiers = new Set();
let selectedFolkloreRingOption = "left";
// Chosen rolls of "<Random …>" placeholder lines (catalog index -> pool option id; src/legendary-placeholder-pools.js).
let selectedLegendaryPlaceholderChoices = new Map();
// Chosen tiers of tiered legendary lines (catalog index -> tier; src/legendary-affix-tiers.js). Unset = the best tier.
let selectedLegendaryTierChoices = new Map();
let equipmentSearch = "";
let selectedInventoryItemId = null;
let selectedPactspiritSlot = 0;
let activeKismetSlot = null;
let selectedKismetName = "";
let selectedKismetRolls = [];
let inventoryItemEditing = false;
let editingCraftItemId = null;
// The Craft dialogs' item card: the row whose picker is open (one at a time; src/craft-item-card.js), kept across the dialog's re-renders.
let openCardPicker = null;
let selectedVoraxBaseName = "";
let editingCorrodedModifierIndices = new Set();
let editingFolkloreRingOption = "left";
let editingPlaceholderChoices = new Map();
let editingTierChoices = new Map();
let editingLegendaryTexts = new Map();
// The inventory editor's Corrosion Implicit (corrosion base affix): "" none, "pool:<index>" a line of the item base's pool at
// `percent` of its range, "current" the saved lines the pool does not hold; `lines` is what Save writes.
let editingCorrosionImplicit = { value:"", percent:100, lines:[] };
// First Aember crafting in the Craft Legendary dialog (src/first-aember.js): the Aember base affixes being edited
// ({ index: pool index, text }) and the Desecration's glove ("" while the dialog holds First Aember itself).
let editingAemberLines = [];
let craftAemberTargetId = "";
let selectedSlateId = null;
let slateEditMode = false;
let slatePlacementTarget = null;
let slateDrag = null;
let parkedSlates = {};
let suppressSlateClick = false;
let slateToolsPosition = null;
let slateMenuLastWheelAt = 0;
let slatePendingDrop = null;
let talentSlateMode = false;
let activeSlateCrafterTab = "craft";
let selectedSlateGod = "Goddess of Deception";
let selectedNetherSlateType = "Judgment";
let selectedLegendarySlateName = "";
let editingCraftedSlateId = null;
let selectedSkillIndex = 0;
let selectorKind = "skill";
let selectorQuery = "";
let heroSelectorQuery = "";
let activeHeroDetailTab = "traits";
let followerSelectorQuery = "";
let sageScentSelectorKind = "elixir";
let sageScentQuery = "";
let activeCarinoAmmoSlot = 0;
let carinoAmmoQuery = "";
let activeHeroTraitSupportId = "";
let activeHeroMemoryTier = "";
let memoryDraft = null;
let editingMemoryId = null;
let selectorChoiceIndex = -1;
let selectorLevel = 20;
let selectorSpecialConfig = null;
// Module skill affixes being edited in the skill selector (src/module-protocols.js): one config_modifier id or null per slot.
let selectorModuleAffixes = [];
let activeSkillBoardTab = "skills";
// Planner search (Ctrl+F; src/planner-search.js): the query, the index built on open, the last match, the active result,
// the glowing targets by key, and whether the Build view's sections were last rendered for another build (a calculation
// while a focused view was shown).
let plannerSearchQuery = "", plannerSearchIndex = null, plannerSearchResult = null, plannerSearchActive = -1, plannerSearchTimer = 0;
// The search follows its active result while the panel is open: the timer waiting for typing to settle, the last revealed
// result (searchResultKey) and the pending scroll of a reveal.
let plannerSearchFollowTimer = 0, plannerSearchRevealedKey = "", plannerSearchScrollTimer = 0;
let plannerSearchGlowTargets = new Map(), plannerSearchGlowObserver = null, plannerSectionsStale = false;
let selectorTargetRow = 0;
let selectorTargetSupportSlot = null;
let selectorTargetSetupName = null;
const capturedTalentPanels = new Map(selenaScorchingBeamTalentSetupSs13.panels.map((panel) => [panel.name,panel]));
const professionTreeLayoutsAllSs13 = Object.fromEntries(Object.entries(allProfessionTalentCatalogueSs13).map(([name,panel]) => [name,{ nodes:panel.nodes, edges:panel.edges.filter(([x1,y1,x2,y2]) => Math.abs(x1-x2)<=1 && Math.abs(y1-y2)<=1) }]));
const allTalentPanelsSs13 = Object.values(allProfessionTalentCatalogueSs13).map((panel) => ({
  ...panel,
  ...(capturedTalentPanels.get(panel.name) || {}),
  coreTalents:panel.coreTalents,
  allocatedNodes:capturedTalentPanels.get(panel.name)?.allocatedNodes || []
}));
const equippedSlateIds = new Set(plannerState.equippedSlateIds || selenaScorchingBeamSlatesSs13.slates.map((slate) => slate.id));
const slateGodKey=(name)=>({"Goddess of Deception":"deception","Goddess of Hunting":"hunting","Goddess of Knowledge":"knowledge","God of Machines":"machines","God of Might":"might","God of War":"war"}[name]||"deception");
const slateGameCaptureByName={"Fallen Starlight":"./src/assets/tli/slates/game-captures/fallen-starlight.webp","A Corner of Divinity":"./src/assets/tli/slates/game-captures/corner-of-divinity.webp","Pedigree of Gods":"./src/assets/tli/slates/game-captures/pedigree-of-gods.webp","Sparks of Moth Fire":"./src/assets/tli/slates/game-captures/sparks-of-moth-fire.webp","When Sparks Set the Prairie Ablaze":"./src/assets/tli/slates/game-captures/prairie-ablaze.webp","Space Rift":"./src/assets/tli/slates/game-captures/space-rift.svg","Residence of Stars":"./src/assets/tli/slates/game-captures/residence-of-stars.svg","Nether King's Divinity: Judgment":"./src/assets/tli/slates/game-captures/nether-king-judgment.png","Nether King's Divinity: Contamination":"./src/assets/tli/slates/game-captures/nether-kings-contamination.svg","Nether King's Divinity: Offspring":"./src/assets/tli/slates/game-captures/nether-king-offspring.svg"};
const sparksOfMothFireCopyRules=[
  "Copies the last Talent on the adjacent slate above to this slate. Unable to copy the Core Talent.",
  "Copies the last Talent on the adjacent slate on the left to this slate. Unable to copy the Core Talent.",
  "Copies the last Talent on the adjacent slate below this slate. Unable to copy the Core Talents.",
  "Copies the last Talent on the adjacent slate on the right to this slate. Unable to copy the Core Talent."
];
const sparksOfMothFireDirections=["↑ Above","← Left","↓ Below","→ Right"];
const residenceOfStarsCopyRule="Copies the Medium Talents on the adjacent slate to this slate. Unable to copy Legendary Medium Talents.";
const prairieAblazeCopyRule="Copies the last Talent on all adjacent slates. Unable to copy Core Talents.";
const spaceRiftCopyRules=[
  "Copies the Medium Talents, Legendary Medium Talents, and Ultimate Nether King Talents on the adjacent slate on the left to this slate",
  "Copies the Medium Talents, Legendary Medium Talents, and Ultimate Nether King Talents on the adjacent slate on the right to this slate"
];
const allGodSlateTalentTypes=["Micro Talent","Medium Talent","Legendary Medium Talent"];
// The game's slot types (src/data/slates/legendary-slate-slot-types-ss14.js; slates audit 2026-10-22, user-approved).
const legendaryTalentSlotTypes={"Fallen Starlight":legendarySlateSlotTypesSs14["Fallen Starlight"],"A Corner of Divinity":legendarySlateSlotTypesSs14["A Corner of Divinity"],[PEDIGREE_OF_GODS]:pedigreeSlotTypes};
const allDivinitySlateAffixes=Object.entries(divinitySlateAffixesSs13).flatMap(([god,affixes])=>affixes.map((affix)=>({...affix,god})));
const slateAffixFamilyClass=(tree)=>{const god=Object.entries(divinitySlateTreeFamiliesSs13).find(([,trees])=>trees.includes(tree))?.[0];return god?`talent-family-${god.toLowerCase().replaceAll(" ","-")}`:"";};
const slateGodFamilyClass=(god)=>divinitySlateTreeFamiliesSs13[god]?`talent-family-${god.toLowerCase().replaceAll(" ","-")}`:"";
// A slate affix line as HTML: the tree prefix in its god colour (as coloredSlateAffix) and the rest through modifierTextMarkup,
// so a core talent named on its own ("Daze"), a named affix or an inline keyword takes the keyword style and Alt expands it.
const slateAffixMarkup=(affix,lineStatus=null)=>{const colon=affix.indexOf(": "),family=colon<0?"":slateAffixFamilyClass(affix.slice(0,colon));return family?`<b class="slate-affix-tree ${family}">${gameName("talent",affix.slice(0,colon))}</b>: ${modifierTextMarkup(affix.slice(colon+2),lineStatus)}`:modifierTextMarkup(affix,lineStatus);};
const coloredSlateAffix=(affix)=>{const colon=affix.indexOf(": ");if(colon<0)return gameLineHtml("slate",affix);const tree=affix.slice(0,colon),family=slateAffixFamilyClass(tree);return family?`<b class="slate-affix-tree ${family}">${gameName("talent",tree)}</b>${escapeHtml(affix.slice(colon,colon+2))}${gameLineHtml("slate",affix.slice(colon+2))}`:gameLineHtml("slate",affix);};
const netherKingFixedPool=netherKingFixedAffixesSs13.map((affix)=>({...affix,tree:"Nether King",god:"Nether King"}));
const netherKingUltimatePool=netherKingUltimateAffixesSs13.map((affix)=>({...affix,tree:"Nether King",god:"Nether King"}));
// SS14 patch notes: a Nether King's Divinity's base (fixed) affixes are Micro / Medium / Legendary Medium / Ultimate nodes, so the
// Ultimate nodes are offered in the fixed slots as well as the Brand slots (slates audit 2026-10-22, user-approved).
const netherKingBasePool=[...netherKingFixedPool,...netherKingUltimatePool];
const netherKingBrandPool=[...allDivinitySlateAffixes,...netherKingFixedPool,...netherKingUltimatePool];
const godSlateCaptureByKey={hunting:"goddess-of-hunting",knowledge:"goddess-of-knowledge",machines:"god-of-machines",might:"god-of-might",war:"god-of-war"};
const godSlateShapeCapture=(god,shape)=>`./src/assets/tli/slates/game-captures/${god}-${shape}.png`;
const godSlateCapturedShapes={
  deception:[null,[[0,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]]],
  hunting:[null,[[1,0],[1,1],[0,2],[1,2]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[0,1],[1,1],[0,2]]],
  knowledge:[null,[[0,0],[1,0],[0,1],[0,2]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]]],
  machines:[null,[[0,0],[1,0],[0,1],[0,2]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]]],
  might:[null,[[0,0],[1,0],[2,0],[2,1]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]]],
  war:[null,[[0,0],[1,0],[2,0],[2,1]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[1,2]]]
};
const craftedSlateIcon=(slate)=>{
  const template=slate.template||slate.name;
  if(String(slate.shape).endsWith("-0")&&godSlateCaptureByKey[slateGodKey(slate.god)])return `./src/assets/tli/slates/game-captures/${godSlateCaptureByKey[slateGodKey(slate.god)]}.svg`;
  if(legendarySlateShapes[template]&&slateGameCaptureByName[template])return slateGameCaptureByName[template];
  const shapeIndex=Number(String(slate.shape).match(/-(1|2|3)$/)?.[1]);
  if(shapeIndex&&slate.icon?.includes("/slates/gods/"))return godSlateShapeCapture(slateGodKey(slate.god),slateShapeCodes[shapeIndex]);
  return slateGameCaptureByName[template]||slate.icon;
};
const legendarySlateShapes={"Fallen Starlight":[[0,0],[0,1]],"Space Rift":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],"A Corner of Divinity":[[0,0],[1,0],[1,1]],"Residence of Stars":[[2,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,2],[1,3]],"Pedigree of Gods":[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2]],"Sparks of Moth Fire":[[0,0]],"When Sparks Set the Prairie Ablaze":[[0,0]],"Nether King's Divinity: Judgment":[[0,0],[3,0],[3,3]],"Nether King's Divinity: Contamination":[[0,1],[0,2],[0,0]],"Nether King's Divinity: Offspring":[[2,0],[1,1],[0,2]]};
const craftedSlateShape=(shape,name,god)=>{ if(legendarySlateShapes[name])return legendarySlateShapes[name]; const index=Number(String(shape).match(/-(\d+)$/)?.[1]); if(Number.isInteger(index))return godSlateCapturedShapes[slateGodKey(god)]?.[index]||(slateGodKey(god)==="deception"?[[0,0],[1,0],[1,1],[2,1]]:[[1,0],[2,0],[0,1],[1,1]]); return {corner:[[0,0],[0,1],[1,1]],line:[[0,0],[0,1]],tee:[[0,0],[1,0],[1,1]],single:[[0,0]]}[shape]||[[0,0]]; };
const craftedSlateForBoard=(slate)=>({ ...slate, icon:craftedSlateIcon(slate), shape:craftedSlateShape(slate.shape,slate.template||slate.name,slate.god), fixed:(slate.affixes||[]).filter(Boolean), level:100 });
// A Nether King's Divinity shows only its grown cells, the Source plus one per filled Brand (src/slate-board.js slateGrownIndexes, user
// rule 2026-11-11): the other cells get no tile, and the art is masked to the grown cells in the drawing's own unturned frame, so the
// piece's turn and flips apply to the mask as to the art. Each tile keeps its drawn index for the drag code.
const slatePieceTiles=(slate,offsets,grown)=>offsets.map(([column,row],index)=>grown&&!grown.includes(index)?"":`<i data-cell-index="${index}" style="--piece-column:${column};--piece-row:${row}">${slate.cellIcon?`<img class="slate-cell-art" src="${slate.cellIcon}" alt="">`:""}</i>`).join("");
const slatePieceArtMask=(slate,grown)=>{
  const base=slateOffsets(slate,0);
  if(!grown||grown.length===base.length)return "";
  const [width,height]=slateSize(slate,0),at=(value,size)=>size>1?`${value/(size-1)*100}%`:"0%";
  const layers=grown.map((index)=>`linear-gradient(#000,#000) ${at(base[index][0],width)} ${at(base[index][1],height)}/${100/width}% ${100/height}% no-repeat`).join(",");
  return ` style="-webkit-mask:${layers};mask:${layers}"`;
};
// The art's own pose (src/slate-board.js slateArtTransform: Pedigree of Gods' portrait never turns upside down), as CSS variables
// on the piece; the drag code sets the same variables when a dragged slate turns or flips.
const slateArtVars=(slate,rotation,flipX,flipY)=>{ const art=slateArtTransform(slate,rotation,flipX,flipY); return `;--slate-art-rotation:${art.rotation}deg;--slate-art-flip-x:${art.flipX};--slate-art-flip-y:${art.flipY}`; };
const setSlateArtVars=(element,slate,rotation,flipX,flipY)=>{ const art=slateArtTransform(slate,rotation,flipX,flipY); element.style.setProperty("--slate-art-rotation",`${art.rotation}deg`); element.style.setProperty("--slate-art-flip-x",art.flipX); element.style.setProperty("--slate-art-flip-y",art.flipY); };
// The crafter's preview card for a Nether King's Divinity (user request 2026-11-12): only the cells grown from the Brand talent nodes
// filled in the editor (src/slate-board.js netherKingPreviewGrowth: 0-1 the Source, 2 and the first Offspring, 3 all), art masked to them
// as on the board, in the drawing's unturned frame; the shape preview's turn and flips apply to the whole card art.
const netherCraftGrowthMarkup=(name,filled,transform="")=>{
  const growth=netherKingPreviewGrowth(name,filled),icon=slateGameCaptureByName[name]||"";
  if(!growth)return `<img src="${icon}" alt="">`;
  const [width,height]=growth.size,cell=34/Math.max(width,height),slate={name,shape:growth.shape};
  const tiles=growth.grown.map((index)=>{ const [column,row]=slateOffsets(slate,0)[index]; return `<i style="left:${column*cell}px;top:${row*cell}px;width:${cell}px;height:${cell}px"></i>`; }).join("");
  return `<span class="slate-craft-growth" data-nether-growth data-grown-cells="${growth.grown.length}" role="img" aria-label="${gameName("slate",name)}: ${growth.grown.length} of ${growth.shape.length} cells grown" style="width:${width*cell}px;height:${height*cell}px${transform?`;transform:${transform}`:""}"><img src="${icon}" alt=""${slatePieceArtMask(slate,growth.grown)}>${tiles}</span>`;
};
const slatesForBoard = () => [...selenaScorchingBeamSlatesSs13.slates,...(plannerState.slates?.inventory||[]).map(craftedSlateForBoard)];
function parkSlateBesideGrid(slate, rotation=0, flipX=1, flipY=1) {
  const stage=document.querySelector("#slate-board .slate-stage"),board=stage?.querySelector(".divinity-board");
  if(!stage||!board)return false;
  const stageRect=stage.getBoundingClientRect(),boardRect=board.getBoundingClientRect(),cell=boardRect.width/6;
  const [columns,rows]=slateSize(slate,rotation,flipX,flipY),width=columns*cell,height=rows*cell;
  const blocked=[{x:boardRect.left-stageRect.left,y:boardRect.top-stageRect.top,width:boardRect.width,height:boardRect.height}];
  for(const [id,position] of Object.entries(parkedSlates)) {
    if(id===slate.id)continue;
    const other=slatesForBoard().find((item)=>item.id===id);
    if(!other)continue;
    const [otherColumns,otherRows]=slateSize(other,position.rotation||0,position.flipX||1,position.flipY||1);
    blocked.push({x:position.x/100*stageRect.width,y:position.y/100*stageRect.height,width:otherColumns*cell,height:otherRows*cell});
  }
  for(let y=8;y+height<=stageRect.height;y+=12)for(let x=8;x+width<=stageRect.width;x+=12){
    if(blocked.some((rect)=>x<rect.x+rect.width+8&&x+width+8>rect.x&&y<rect.y+rect.height+8&&y+height+8>rect.y))continue;
    parkedSlates={...parkedSlates,[slate.id]:{x:Math.round(x/stageRect.width*10000)/100,y:Math.round(y/stageRect.height*10000)/100,rotation,flipX,flipY}};
    return true;
  }
  if(stageRect.height<10000){
    stage.style.minHeight=`${Math.ceil(toPagePx(stageRect.height+height+24))}px`;
    if(stage.getBoundingClientRect().height>stageRect.height)return parkSlateBesideGrid(slate,rotation,flipX,flipY);
  }
  return false;
}
const validSlatePlacements = (placements) => placements && slatesForBoard().filter((slate)=>equippedSlateIds.has(slate.id)).every((slate)=>placements[slate.id] && canPlaceSlate(slate,placements[slate.id],placements,slatesForBoard()));
// The saved board as loaded: kept when every equipped slate fits. A board whose only problem is overlapping slates (saved while a
// Judgment's cells did not block, before 2026-11-30) keeps every slate that fits, moves an overlapping one to a free cell or takes it off
// the board (src/slate-board.js repairSlatePlacements); any other problem falls back to the captured board, as before.
function loadedSlatePlacements(slates) {
  if(!(slates?.geometryVersion>=4))return structuredClone(selenaScorchingBeamSlatesSs13.capturedPlacements);
  if(validSlatePlacements(slates.placements))return slates.placements;
  const repaired=repairSlatePlacements(slates.placements,slatesForBoard(),equippedSlateIds);
  if(!repaired)return structuredClone(selenaScorchingBeamSlatesSs13.capturedPlacements);
  repaired.removed.forEach((id)=>equippedSlateIds.delete(id));
  return repaired.placements;
}
let slatePlacements = loadedSlatePlacements(plannerState.slates);
parkedSlates = plannerState.slates?.parked || {};
const disabledEquipmentSlots = new Set(plannerState.disabledEquipmentSlots);
const talentRanks = new Map();
for (const panel of selenaScorchingBeamTalentSetupSs13.panels.filter((panel) => plannerState.talents.useCapturedRanks !== false && plannerState.talents.selectedTrees.includes(panel.name))) {
  for (const node of panel.allocatedNodes) {
    const key = `${panel.name}:${node.coordinate}`;
    talentRanks.set(key, plannerState.talentRanks[key] ?? node.rank);
  }
}
for (const [key,rank] of Object.entries(plannerState.talentRanks || {})) if (!talentRanks.has(key)) talentRanks.set(key,rank);
for (const [panel,coordinate] of Object.entries(plannerState.talents.installedPrismNodes || {})) if(plannerState.talents.installedPrisms?.[panel]) talentRanks.set(`${panel}:${coordinate}`,0);
const $ = (selector) => document.querySelector(selector);
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const format = (value) => number.format(value);
const artwork = (src, alt, className = "game-art") => src ? `<span class="art-frame ${className}"><img src="${src}" alt="${escapeHtml(alt)}"><span aria-hidden="true">◆</span></span>` : `<span class="art-frame ${className}" aria-label="${escapeHtml(alt)}"><span aria-hidden="true">◆</span></span>`;

let searchableSelectTarget=null, searchableSelectMatches=[];
const fullTextTitle=(text)=>text?` title="${escapeHtml(text)}"`:"";
const slateAffixSelectPools=new WeakMap();
function slateAffixChoice(affix,fallbackGod,legendary=false){
  const {tree,name,effect,god,talentName,maxDivinityEffect}=affix;
  const details=`${name}: ${legendary&&talentName?`${talentName} — `:""}${effect}`;
  return {value:`${tree}: ${details}`,textContent:`${displayGameText("talent",tree)} · ${displayGameText("talent",name)} — ${legendary&&talentName?`${displayGameText("talent",talentName)}: `:""}${displayGameLine("talent",effect)}`,dataset:{affixTree:tree,affixDetails:details,affixFamily:(god||fallbackGod).toLowerCase().replaceAll(" ","-"),maxDivinityEffect:maxDivinityEffect===1?"1":""}};
}
// The items a select's pool came from (the slate crafter's panel keeps its list while the next row reads the same items).
const slateAffixSelectSources=new WeakMap();
function setSlateAffixPool(select,items,fallbackGod,legendary=false){
  slateAffixSelectPools.set(select,items.map((item)=>slateAffixChoice(item,fallbackGod,legendary))); slateAffixSelectSources.set(select,items);
}
function closeSearchableSelect(){ $("#select-search-popover")?.remove(); searchableSelectTarget=null; searchableSelectMatches=[]; }
function searchableOptions(select,query=""){
  // Search tokens (src/affix-editor-input.js): "%" / "+" ignored, every token must match, numbers whole (user request 2026-11-12).
  const tokens=affixSearchTokens(query), needle=tokens.length>0;
  const pool=slateAffixSelectPools.get(select);
  if(pool){
    const choices=pool.map((option,index)=>({option:{...option,selected:select.value===option.value},index:index+1,label:option.textContent,group:""})).filter(({label})=>!needle||affixSearchMatches(tokens,searchableText(label))).slice(0,99);
    return needle?choices:[{option:select.options[0],index:0,label:select.options[0].textContent.trim(),group:""},...choices];
  }
  return [...select.options].map((option,index)=>({option,index,label:option.textContent.trim(),group:option.parentElement?.tagName==="OPTGROUP"?option.parentElement.label:""})).filter(({option,label,group})=>!option.disabled&&(!needle||affixSearchMatches(tokens,`${searchableText(label)} ${group} ${option.dataset.revivedDescription||""} ${option.dataset.optionDescription||""} ${option.dataset.optionMeta||""}`)));
}
function renderSearchableSelectResults(query=""){
  const results=$("#select-search-results"); if(!results||!searchableSelectTarget)return;
  searchableSelectMatches=searchableOptions(searchableSelectTarget,query);
  results.innerHTML=searchableSelectMatches.length?searchableSelectMatches.map(({option,index,label,group},resultIndex)=>`<button type="button" class="select-search-result ${option.selected?"selected":""} ${option.dataset.maxDivinityEffect==="1"?"max-one-divinity":""}" data-select-search-index="${index}" data-select-search-result="${resultIndex}"${fullTextTitle([label,option.dataset.revivedDescription||option.dataset.optionDescription,option.dataset.optionMeta].filter(Boolean).join(" — "))}>${group?`<small>${escapeHtml(group)}</small>`:""}${option.dataset.affixTree?`<div class="select-affix-row"><span class="select-affix-tag talent-family-${escapeHtml(option.dataset.affixFamily)}">${gameName("talent",option.dataset.affixTree)}</span><span class="select-affix-details">${affixDetailsHtml(option.dataset.affixDetails)}</span>${option.dataset.maxDivinityEffect==="1"?'<strong class="max-divinity-badge" title="Only one copy of this effect is active across equipped slates">MAX ACTIVE: 1</strong>':""}</div>`:option.dataset.revivedDescription?`<strong class="select-revived-name">${escapeHtml(label)}</strong><span class="select-revived-description">${gameLineHtml("memory",option.dataset.revivedDescription)}</span>`:option.dataset.optionDescription||option.dataset.optionMeta?`<strong class="select-option-name">${escapeHtml(label)}</strong>${option.dataset.optionDescription?`<span class="select-option-description">${gameLineHtml("affix",option.dataset.optionDescription)}</span>`:""}${option.dataset.optionMeta?`<small class="select-option-meta">${escapeHtml(option.dataset.optionMeta)}</small>`:""}`:`<span>${escapeHtml(label)}</span>`}</button>`).join(""):`<p>${t("No matching options")}</p>`;
}
// A slate affix option's "Talent name: effect" (English in data-affix-details) for display: the name and the line in the game's text.
function affixDetailsHtml(details){ const text=String(details||""), colon=text.indexOf(": "); return colon<0?gameLineHtml("talent",text):`${gameName("talent",text.slice(0,colon))}${escapeHtml(currentLanguage()==="en"?": ":"：")}${gameLineHtml("talent",text.slice(colon+2))}`; }
function openSearchableSelect(select,initialQuery=""){
  closeSearchableSelect(); searchableSelectTarget=select;
  const revivedAffix=select.matches('[data-memory-field="revivedAffix"]');
  const rect=select.getBoundingClientRect(), dialog=select.closest("dialog"), dialogRect=dialog?.getBoundingClientRect(), footerRect=dialog?.querySelector(":scope > footer")?.getBoundingClientRect(), popover=document.createElement("div"); popover.id="select-search-popover"; popover.className=`select-search-popover${revivedAffix?" revived-affix-picker":""}`;
  const boundaryTop=Math.max(8,(dialogRect?.top||0)+8), boundaryBottom=Math.min(window.innerHeight-8,footerRect?.top||dialogRect?.bottom||window.innerHeight-8), desiredHeight=revivedAffix?430:356, spaceBelow=boundaryBottom-rect.bottom-4, spaceAbove=rect.top-boundaryTop-4, openAbove=spaceBelow<desiredHeight&&spaceAbove>spaceBelow, availableHeight=Math.max(150,Math.min(desiredHeight,openAbove?spaceAbove:spaceBelow));
  popover.style.left=`${toPagePx(Math.max(8,Math.min(rect.left,window.innerWidth-Math.max(288,rect.width)-8)))}px`; popover.style.top=`${toPagePx(openAbove?Math.max(boundaryTop,rect.top-availableHeight-4):rect.bottom+4)}px`; popover.style.width=`${toPagePx(Math.max(280,rect.width))}px`; popover.style.maxHeight=`${toPagePx(availableHeight)}px`;
  popover.innerHTML=revivedAffix
    ? `<div class="revived-picker-heading"><strong>${t("Select Revived Affix")}</strong><button type="button" data-close-select-search aria-label="${t("Close revived affix selector")}">×</button></div><label class="revived-picker-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="${t("Search revived affixes")}" placeholder="${t("Search revived affixes…")}" value="${escapeHtml(initialQuery)}"></label><div id="select-search-results"></div>`
    : `<input type="search" aria-label="${t("Search options")}" placeholder="${t("Type to search…")}" value="${escapeHtml(initialQuery)}"><div id="select-search-results"></div>`;
  const popoverHost=select.closest("dialog")||document.body; popoverHost.append(popover);
  if(typeof popover.showPopover==="function"){ popover.setAttribute("popover","manual"); popover.showPopover(); }
  renderSearchableSelectResults(initialQuery); const input=popover.querySelector("input"), results=popover.querySelector("#select-search-results"); results.style.maxHeight=`${Math.max(70,toPagePx(availableHeight)-(revivedAffix?112:58))}px`; input.focus(); input.setSelectionRange(input.value.length,input.value.length);
}
// A pool choice written into its select: the one option carrying the choice (the slate crafter's panel writes the same, src: slate crafter).
function applySlateAffixChoice(select,choice){
  select.querySelector("[data-selected-affix]")?.remove();
  const option=new Option(choice.textContent,choice.value,true,true);
  option.dataset.selectedAffix="";Object.assign(option.dataset,choice.dataset);
  select.add(option);
}
function chooseSearchableOption(index){
  if(!searchableSelectTarget)return;
  const choice=slateAffixSelectPools.get(searchableSelectTarget)?.[Number(index)-1];
  if(choice)applySlateAffixChoice(searchableSelectTarget,choice);
  else searchableSelectTarget.selectedIndex=Number(index);
  affixPickFromSearch=true; try{ searchableSelectTarget.dispatchEvent(new Event("input",{bubbles:true})); searchableSelectTarget.dispatchEvent(new Event("change",{bubbles:true})); } finally { affixPickFromSearch=false; } closeSearchableSelect();
}

function capturePlannerState() {
  return {
    schemaVersion: 1,
    disabledEquipmentSlots: [...disabledEquipmentSlots],
    disabledSupportNames: [], // always empty since 2026-10-27 (src/planner-state.js normalizePlannerState)
    removedInventoryItemIds: plannerState.removedInventoryItemIds || [],
    equipmentOverrides: plannerState.equipmentOverrides,
    equipmentInventory: plannerState.equipmentInventory,
    hero: plannerState.hero,
    skills: plannerState.skills,
    equippedSlateIds: [...equippedSlateIds],
    slates: { geometryVersion: 5, placements: slatePlacements, parked: parkedSlates, affixOverrides: plannerState.slates?.affixOverrides || {}, inventory: plannerState.slates?.inventory || [] },
    talentRanks: Object.fromEntries(talentRanks),
    talents: plannerState.talents,
    combat: plannerState.combat,
    followers: plannerState.followers,
    pacts: plannerState.pacts
  };
}

let pendingCandidateRender = false;
let renderPassPlanner = null;

function persistPlannerState() {
  plannerState = capturePlannerState();
  upgradeExistingCorrodedItems(plannerState);
  savePlannerState(plannerState);
  // This tab's save replaced another tab's version (last save wins): the notice is out of date.
  if (document.getElementById("other-tab-notice") && !openBuildChangedElsewhere()) hideOtherTabNotice();
  updateStorageStatus();
  renderPassPlanner = null;
  scheduleCandidateRender();
}

function startActiveBuildRename(tab) {
  if (!tab || tab.classList.contains("renaming")) return;
  const library=loadBuildLibrary(),active=library.builds.find((build)=>build.id===library.activeBuildId);
  if (!active) return;
  const input=document.createElement("input");
  input.type="text"; input.className="loadout-tab-rename"; input.value=active.name; input.setAttribute("aria-label","Build name");
  let finished=false;
  const finish=(save)=>{
    if(finished)return; finished=true;
    const name=save?resolveBuildRename(input.value,active.name):null;
    tab.classList.remove("renaming"); input.remove();
    if(name){ updateActiveBuildMetadata({ name }); renderBuilds(); showToast("Build renamed"); }
    else updateStorageStatus();
    tab.focus({preventScroll:true});
  };
  input.addEventListener("keydown",(event)=>{ event.stopPropagation(); if(event.key==="Enter"){event.preventDefault();finish(true);} else if(event.key==="Escape"){event.preventDefault();finish(false);} });
  input.addEventListener("blur",()=>finish(true));
  input.addEventListener("contextmenu",(event)=>event.stopPropagation());
  tab.classList.add("renaming"); tab.querySelector("strong").after(input);
  input.focus(); input.select();
}

// The Active build card in the tab row (user, 2026-10-29: no visible autosave status). Autosave is unchanged; a failed save
// (storage full or unreadable library) still marks the card in red with the reason on hover, and (2026-11-09, user report:
// a reload lost the open build) a notice says what was kept and offers Download backup (the header Backup: this build's code).
function storageIssueText(issue){
  if(!issue)return "";
  if(issue.reason==="unreadable")return "Saved builds unreadable — changes not saved";
  const kept=issue.copyKept?.includes("session")?" A copy of this build is kept in this tab and is restored after a reload.":issue.copyKept?.includes("local")?" A copy of this build is kept in this browser and is restored when the planner opens.":" No copy could be kept: download a backup before you reload.";
  const reason=issue.reason==="quota"?"Browser storage is full: changes are not saved to the build library.":`Changes could not be saved to the build library (${issue.message||"unknown error"}).`;
  return `${reason}${kept} Download a backup of this build to keep it safe.`;
}
let storageNoticeDismissed=false;
function renderStorageFailureNotice(issue){
  const existing=document.getElementById("storage-failure-notice");
  // An unreadable library has its own notice (renderLibraryNotice).
  if(!issue||issue.reason==="unreadable"){existing?.remove();if(!issue)storageNoticeDismissed=false;return;}
  const text=storageIssueText(issue);
  if(existing){existing.querySelector("span").textContent=text;return;}
  if(storageNoticeDismissed||!document.body)return;
  document.body.insertAdjacentHTML("beforeend",'<div id="storage-failure-notice" class="toast toast-action visible" role="alert"><span></span><button type="button" data-storage-backup>Download backup</button><button type="button" class="toast-dismiss" data-dismiss-storage-notice aria-label="Dismiss">×</button></div>');
  const notice=document.getElementById("storage-failure-notice");
  notice.querySelector("span").textContent=text;
  notice.querySelector("[data-storage-backup]").addEventListener("click",()=>document.getElementById("backup-build")?.click());
  notice.querySelector("[data-dismiss-storage-notice]").addEventListener("click",()=>{storageNoticeDismissed=true;notice.remove();});
}
function updateStorageStatus() {
  const library=loadBuildLibrary(),active=library.builds.find((build)=>build.id===library.activeBuildId);
  const unsaved = plannerStorageStatus() === "unsaved";
  const issue = unsaved ? plannerStorageIssue() : null;
  const warning = unsaved ? (libraryLoadIssues().unreadable ? "Saved builds unreadable — changes not saved" : storageIssueText(issue) || "Storage full — changes not saved. Export your build.") : "";
  const tab=document.querySelector(".loadout-tab");
  if(tab){const label=tab.querySelector("span"); if(label)label.textContent=active?"Active build":"No active build";tab.querySelector("strong").textContent=active?.name||"Start a new build";tab.title=[active?`${active.name} · right-click to rename`:"",warning].filter(Boolean).join(" · ");tab.classList.toggle("storage-warning",unsaved);}
  renderStorageFailureNotice(issue);
}

const cachedPlanner = createPlannerCache((state) => { if (calculationsPaused) throw new Error("Safe mode: calculations paused"); return calculatePlanner(state); });
function currentPlanner() { const planner = renderPassPlanner || cachedPlanner(capturePlannerState()); setCoverageContext(planner); return planner; }
// Coalesced recalculation (planner performance 2026-11-08). An edit schedules one render task (persistPlannerState); a view render
// that would have to calculate (no render pass running, no kept result for the current state) is deferred to that task instead of
// calculating inside the handler, so k quick edits cost one calculation on the latest state, and edits queued during a long
// calculation share the next one. The task calculates once (renderCandidateViewsNow) and then runs the deferred renders the pass
// did not already run, from the kept result. Logic that needs the planner now (currentPlanner outside a render) still calculates
// at once, and its result is kept for the task. Page start renders synchronously (coalesceRenders is set after it).
let coalesceRenders = false;
let candidateRenderTimer = null;
let renderPassNames = null;
let flushingDeferredRenders = false;
const deferredRenders = new Map();
function scheduleCandidateRender() {
  pendingCandidateRender = true;
  if (candidateRenderTimer !== null) return;
  candidateRenderTimer = setTimeout(() => {
    candidateRenderTimer = null;
    if (pendingCandidateRender || deferredRenders.size) renderCandidateViewsNow();
  }, 0);
}
const renderWouldCalculate = () => coalesceRenders && !calculationsPaused && !renderPassPlanner && !flushingDeferredRenders && cachedPlanner.peek(capturePlannerState()) === undefined;
function deferredRender(name, renderView) {
  return function (...args) {
    if (renderWouldCalculate()) { deferredRenders.set(name, () => renderView.apply(this, args)); scheduleCandidateRender(); return undefined; }
    renderPassNames?.add(name);
    return renderView.apply(this, args);
  };
}
function flushDeferredRenders() {
  if (!deferredRenders.size) return;
  const pending = [...deferredRenders].filter(([name]) => !renderPassNames?.has(name));
  deferredRenders.clear();
  flushingDeferredRenders = true;
  try { for (const [, run] of pending) { try { run(); } catch (error) { showCalculationFailure(error); } } }
  finally { flushingDeferredRenders = false; }
}
// The Damage path's own pass when the build's Target Fire Resistance is not 30% (src/planner-cache.js damagePathPlanner).
// The view renders that read the planner wait for the scheduled calculation (deferredRender above). The Config card is rendered
// only while the Config view shows (activating it renders it): in manual mode its source probe is a second full calculation.
render = deferredRender("render", render);
renderTalents = deferredRender("renderTalents", renderTalents);
renderSkills = deferredRender("renderSkills", renderSkills);
renderSlates = deferredRender("renderSlates", renderSlates);
renderEquipment = deferredRender("renderEquipment", renderEquipment);
renderPacts = deferredRender("renderPacts", renderPacts);
renderOverview = deferredRender("renderOverview", renderOverview);
renderStatsSidebar = deferredRender("renderStatsSidebar", renderStatsSidebar);
renderHeroTraitTree = deferredRender("renderHeroTraitTree", renderHeroTraitTree);
renderHeroPanel = deferredRender("renderHeroPanel", renderHeroPanel);
renderHeroMemoryInventory = deferredRender("renderHeroMemoryInventory", renderHeroMemoryInventory);
renderSlateInventory = deferredRender("renderSlateInventory", renderSlateInventory);
renderPrismInventory = deferredRender("renderPrismInventory", renderPrismInventory);
renderCharacter = deferredRender("renderCharacter", renderCharacter);
renderConfiguration = ((renderView) => function (...args) { return coalesceRenders && activeWorkspaceView !== "configuration" ? undefined : renderView.apply(this, args); })(deferredRender("renderConfiguration", renderConfiguration));
const damagePathPlannerCache = createPlannerCache((state) => { if (calculationsPaused) throw new Error("Safe mode: calculations paused"); return calculatePlanner(state); });
// Curse limit (user-confirmed 2026-10-19: slots go in skill bar order, then gear, then pacts). Every curse applies (user decision
// 2026-10-21): the skill bar curses and triggered curse lines past the limit keep the red outline with the warning "Over the
// curse limit (N/M slots: …): counted anyway"; a trigger duplicating a curse already applied is not applied (user decision
// 2026-10-19) and keeps "Not applied: <reason>". The helpers return the whole message.
function curseLimitState(){ try { return curseSlotSummary(currentPlanner()); } catch { return null; } }
function curseSkillOverLimit(name){ const state=curseLimitState(); return Boolean(name&&state?.overLimit.some((curse)=>curse.kind==="skill"&&curse.name===name)); }
const curseLineKey=(text)=>String(text??"").replace(/(\d)\s+%/g,"$1%").replace(/\s+/g," ").trim().toLowerCase();
function curseLinesLeftOut(){ const curses=currentPlanner()?.mechanics?.curses; return [...(curses?.notApplied||[]).map((curse)=>({...curse,message:`Not applied: ${curse.reason}`})),...(curses?.overLimitCurses||[]).map((curse)=>({...curse,message:curse.warning}))]; }
// An inventory copy carries its base slot ("ring"); the equipped slot it sits in is the one the curse records.
const curseOnItem=(curse,item)=>item?curse.origin==="gear"&&(curse.slot===item.slot||curse.slot===equippedSlotForInventoryItem(item))&&curse.source===item.name:curse.origin!=="gear";
function curseLineLeftOutReason(text,item=null){ const key=curseLineKey(text); if(!key)return ""; const hit=curseLinesLeftOut().find((curse)=>curseOnItem(curse,item)&&key.includes(curseLineKey(curse.text))); return hit?.message||""; }
function curseItemOffReason(item){ if(!item)return ""; const hit=curseLinesLeftOut().find((curse)=>curseOnItem(curse,item)); return hit?.message||""; }
function curseBadge(status,text){ const reason=curseLineLeftOutReason(text); return coverageBadge(status,reason?`${status}: ${reason}`:""); }
// A slate's own curse lines past the limit (or not applied): the curse records carry the slate's name as their source (origin "slate").
function slateCurseOffReason(slate){ if(!slate)return ""; const hit=curseLinesLeftOut().find((curse)=>curse.origin==="slate"&&curse.source===slate.name); return hit?.message||""; }
// A non-gear line's badge with the curse limit: the OVER LIMIT / CURSE OFF badge and the reason in the badge's title, like gear lines.
function curseLimitedBadge(status,reason,text){ const curse=curseLineLeftOutReason(text); return curse?`${curseOffBadge(curse)}${coverageBadge(status,`${status}: ${curse}`)}`:coverageBadge(status,reason); }
function curseOffBadge(message=""){ const label=escapeHtml(message); return `<em class="curse-off-badge" title="${label}" aria-label="${label}">${/^Over the curse limit/.test(message)?"OVER LIMIT":"CURSE OFF"}</em>`; }
function curseLimitNoteHtml(message){ return message?`<p class="curse-limit-note">${escapeHtml(message)}</p>`:""; }
// Max Active Divinity (user request 2026-12-04, "a red glow … like we did with the curse limit indicator"): the calculation's own decision
// (src/candidate-sources.js resolveSlateCandidate): a placed slate whose "(Max Active Divinity: N)" copy lost to a stronger one elsewhere
// (resolvedSlates[].divinityLimitedBy), or a whole slate past its template's "Max Active Divinity Slate(s)" count (divinityLimited). The
// UI only reads it: the board piece, the Overview copy and the inventory tile take the curse limit's red outline, the tooltip a red note
// per left-out copy and a NOT COUNTED badge on the line.
function slateMaxActiveOff(id){ const slate=currentPlanner()?.resolvedSlates?.find((item)=>item.id===id); if(!slate||!(slate.divinityLimited||slate.divinityLimitedBy?.length))return null; return {whole:slate.divinityLimited||"",lost:slate.divinityLimitedBy||[]}; }
const maxActiveTalentLabel=(affix)=>{ const parts=String(affix).split(": "), text=parts.length>2?parts.slice(2).join(": "):String(affix); return text.length>90?`${text.slice(0,88)}…`:text; };
function slateMaxActiveNotes(id){
  const off=slateMaxActiveOff(id); if(!off)return [];
  if(off.whole)return [`${off.whole}: this slate is past its template's count, so none of its talents are counted`];
  return off.lost.map((entry)=>`Max Active: ${maxActiveTalentLabel(entry.affix)} is already active on ${entry.keptById===id?"this slate":displayGameText("slate",entry.keptByName)} (stronger copy kept): this copy is not counted`);
}
function maxActiveOffBadge(reason){ const label=escapeHtml(reason); return `<em class="curse-off-badge max-active-off-badge" title="${label}" aria-label="${label}">${escapeHtml(t("NOT COUNTED"))}</em>`; }
// Manual Config mode: the same build in automatic mode tells which conditions have a source (src/configuration-panel.js).
const sourceProbeCache = createPlannerCache((state) => { if (calculationsPaused) throw new Error("Safe mode: calculations paused"); return calculatePlanner(state); });
const conditionProbeState = (state) => ({ ...state, combat: { ...state.combat, conditionMode: "auto", conditions: {}, bestCaseOverrides: {} } });
let lastConditionProbe = null;
function conditionSourceProbe() { const probeState = conditionProbeState(capturePlannerState()), probe = sourceProbeCache(probeState); lastConditionProbe = { key: JSON.stringify(probeState), probe }; return probe; }
// The probe of the last Config render when the build has not changed since; null otherwise (the planner search never calculates).
function peekConditionProbe() { return lastConditionProbe && JSON.stringify(conditionProbeState(capturePlannerState())) === lastConditionProbe.key ? lastConditionProbe.probe : null; }
function currentTalentSlateImpact() { return currentPlanner().talentSlate; }
function currentPactImpact() { return currentPlanner().pact; }
function currentEquipmentImpact() { return currentPlanner().equipment; }
const supportStateKey = (setupName, supportName) => `${setupName}:${supportName}`;
// An item-granted Main Skill (src/item-main-skill-replacement.js) stores its supports under the slot's key (`supportsKey`).
const setupStateKey = (setup) => typeof setup === "string" ? setup : setup?.supportsKey || setup?.setupKey || setup?.instanceId || setup?.name;
function currentEditedSetups() { return currentPlanner().activation.setups; }
function currentSkillActivation() { return currentPlanner().activation; }
function skillLevelLabel(skill) {
  const added = Number(skill.addedLevels) || 0;
  return `Lv.${skill.baseLevel}${added ? ` <span class="skill-level-bonus ${added < 0 ? "negative" : ""}">${added > 0 ? "+" : ""}${added}</span>` : ""}`;
}
function skillLevelDamageBonus(skill) {
  return leveledSkillDamage(skill).additionalPercent;
}
function currentAuraLedger() { return currentPlanner().aura; }
function currentIgniteLimit() { return currentPlanner().igniteLimit; }
function currentSourceDamageMultiplier() { return currentPlanner().sourceDamageMultiplier; }
function refreshPactCandidate() { persistPlannerState(); renderCandidateViews(); }

function emptyPlannerState(){
  const empty=structuredClone(defaultPlannerState);
  empty.disabledEquipmentSlots=equipmentSlots.map(([slot])=>slot);
  empty.removedInventoryItemIds=selenaScorchingBeamGearSs13.items.map((item)=>`captured-${item.slot}`);
  empty.equipmentOverrides={}; empty.equipmentInventory=[];
  empty.hero={ selectedHeroId:"", selectedTraits:{}, memories:{}, memoryTraitLevels:{}, memoryInventory:[], equippedMemoryIds:{}, baseTraitMemoryId:"", baseTraitMemoryRoll:null, sageScent:{elixir:"",damage:"",defense:"",functional:""}, carinoSpecialAmmoSupports:["","",""], heroTraitSupports:{}, heroTraitSupportLevels:{}, heroTraitSupportConfigs:{}, treeTraits:{}, heroLoadouts:{} };
  empty.skills={ setupOrder:[], boardSlots:{skills:[],auras:[]}, supportOrder:{}, setupEnabled:Object.fromEntries(selenaCompleteSkillLoadoutSs13.setups.map((setup)=>[setup.name,false])), skillLevels:{}, supportEnabled:{}, supportLevels:{}, specialSupportConfigs:{}, customSupports:{}, customSetups:[] };
  empty.equippedSlateIds=[]; empty.slates={geometryVersion:5,placements:{},affixOverrides:{}};
  empty.talentRanks={}; empty.talents={useCapturedRanks:false,selectedTrees:["","","",""],coreSelections:{},prismInventory:[],installedPrisms:{},installedPrismNodes:{}};
  empty.pacts={ activeSpirits:Object.fromEntries(selenaScorchingBeamPactsSs13.pactspirits.map((spirit)=>[spirit.name,false])), selectedSpirits:["","",""], spiritLevels:{}, nativeNodeQuantities:{}, kismetSlots:{}, fateUnlocks:{}, kismetSlotMode:true, volcanoEnabled:[false,false,false,false], reapingDurationQuantity:0, spellBlockEnabled:[false], attackBlockEnabled:[false,false] };
  empty.combat={...empty.combat,conditions:{...Object.fromEntries(Object.keys(empty.combat.conditions).map((key)=>[key,false])),targetLife:true,prebuiltSelfBuffs:true}};
  return empty;
}

function applyPlannerState(next) {
  upgradeExistingCorrodedItems(next);
  plannerState = next;
  activeTalentSlot=0;
  activeTalentPanel=next.talents?.selectedTrees?.[0] || "Goddess of Deception";
  disabledEquipmentSlots.clear(); next.disabledEquipmentSlots.forEach((value) => disabledEquipmentSlots.add(value));
  // A per-setup disable stays per-setup (2026-10-27: deriving a global list here from the captured Selena loadout's per-setup
  // keys disabled same-name supports on every other setup); the global list is emptied on read (normalizePlannerState). The
  // town comparison reads the per-setup keys itself (`townSupportUnlinked`).
  equippedSlateIds.clear(); (next.equippedSlateIds || selenaScorchingBeamSlatesSs13.slates.map((slate) => slate.id)).forEach((value) => equippedSlateIds.add(value));
  slatePlacements = loadedSlatePlacements(next.slates);
  parkedSlates = next.slates?.parked || {};
  talentRanks.clear();
  for (const panel of selenaScorchingBeamTalentSetupSs13.panels.filter((panel) => next.talents.useCapturedRanks !== false && next.talents.selectedTrees.includes(panel.name))) for (const node of panel.allocatedNodes) talentRanks.set(panel.name + ":" + node.coordinate, node.rank);
  for (const [key, value] of Object.entries(next.talentRanks || {})) talentRanks.set(key, value);
  for (const [panel,coordinate] of Object.entries(next.talents.installedPrismNodes || {})) if(next.talents.installedPrisms?.[panel]) talentRanks.set(`${panel}:${coordinate}`,0);
  markLoadedStateClean();
  // A loaded build's mismatched Lunar Phase memories leave this hero's slots after the clean mark, so the unequip saves as an edit.
  showLunarToastLater(unequipMismatchedLunarMemories());
  persistPlannerState();
}
// After the caller's own toast ("Build selected", …), which would hide it.
function showLunarToastLater(message){ if(message)setTimeout(()=>showToast(message),0); }
// A freshly loaded build (loadPlannerState) differs from its stored copy only by
// load-time repairs (upgradeExistingCorrodedItems, derived talent ranks...).
// That is not an edit: planner-state.js skips saves equal to this state, so a
// tab without user edits never writes (and never triggers other tabs' notice).
function markLoadedStateClean(){
  try{const state=capturePlannerState();upgradeExistingCorrodedItems(state);markPlannerStateClean(state);}catch{}
}

function renderBuilds() {
  const library = loadBuildLibrary();
  updateStorageStatus();
  const active = library.builds.find((entry) => entry.id === library.activeBuildId);
  const buildCount = document.querySelector("#build-count"); if (buildCount) buildCount.textContent = library.builds.length; // not shown since 2026-10-29
  $("[data-duplicate-build]").disabled=!active;
  $("[data-delete-all-builds]").disabled=!library.builds.length;
  $("#build-list").innerHTML=library.builds.length?library.builds.map((entry)=>{
    const hero=heroById(entry.state.hero?.selectedHeroId);
    const selected=entry.id===active?.id;
    return `<article class="build-list-card ${selected?"active":""}" data-build-card="${escapeHtml(entry.id)}"><button class="build-open" type="button" data-activate-build="${escapeHtml(entry.id)}" aria-label="${escapeHtml(t("Select {name}", { name: entry.name }))}">${hero?.image?`<img class="build-hero-art" src="${escapeHtml(hero.image)}" alt="">`:'<span class="build-hero-art fallback">✦</span>'}<span class="build-card-copy"><small>${t(selected?"ACTIVE BUILD":"SAVED BUILD")}</small><strong>${escapeHtml(entry.name)}</strong><em>${escapeHtml(hero?.name||t("No hero selected"))} · ${escapeHtml(t("Updated {date}", { date: new Date(entry.updatedAt).toLocaleDateString(currentLanguage() === "en" ? undefined : currentLanguage()) }))}</em></span></button><div class="build-card-actions"><button class="build-edit" type="button" data-edit-build="${escapeHtml(entry.id)}" aria-label="${escapeHtml(t("Edit"))} ${escapeHtml(entry.name)}">${t("Edit")}</button><button class="build-delete" type="button" data-delete-build="${escapeHtml(entry.id)}" aria-label="${escapeHtml(t("Delete"))} ${escapeHtml(entry.name)}">${t("Delete")}</button></div></article>`;
  }).join(""):`<div class="build-empty-state"><span class="build-empty-icon" aria-hidden="true">✦</span><h3>${t("No saved builds")}</h3><p>${t("Start a new build to plan a hero, talents, gear, and pacts.")}</p><button class="button" type="button" data-new-build>${t("+ New Build")}</button></div>`;
  if(!active){
    $("#build-editor").innerHTML=`<div class="build-details-empty"><span aria-hidden="true">◇</span><h3>${t("Nothing selected")}</h3><p>${t("Your next build will appear here with its notes and recent autosaves.")}</p></div>`;
    return;
  }
  const hero=heroById(active.state.hero?.selectedHeroId);
  $("#build-editor").innerHTML=`<div class="build-active-summary">${hero?.image?`<img src="${escapeHtml(hero.image)}" alt="">`:'<span aria-hidden="true">✦</span>'}<div><small>${t("CURRENTLY OPEN")}</small><strong>${escapeHtml(active.name)}</strong><em>${escapeHtml(hero?.name||t("No hero selected"))}</em></div></div><label>${t("Build name")}<input data-build-name></label><div class="build-editor-actions"><button class="button" type="button" data-save-build-meta>${t("Save details")}</button></div>`;
  $("[data-build-name]").value=active.name;
}

function render() {
  const planner = currentPlanner();
  const baselineSnapshot = selenaScorchingBeamObservedSnapshots[0];
  const noGlovesSnapshot = selenaScorchingBeamObservedSnapshots[1];
  const noMainHandSnapshot = selenaScorchingBeamObservedSnapshots[2];
  const noSecondaryHandSnapshot = selenaScorchingBeamObservedSnapshots[3];
  const noAdditionalIgniteSnapshot = selenaScorchingBeamObservedSnapshots[4];
  const noControlSpellSnapshot = selenaScorchingBeamObservedSnapshots[5];
  const noGuardSnapshot = selenaScorchingBeamObservedSnapshots[6];
  const noRefractedPrismSnapshot = selenaScorchingBeamObservedSnapshots[7];
  const glovesDisabled = disabledEquipmentSlots.has("gloves");
  const mainHandDisabled = disabledEquipmentSlots.has("mainHand");
  const secondaryHandDisabled = disabledEquipmentSlots.has("secondaryHand");
  const townSupportUnlinked = (name) => selenaCompleteSkillLoadoutSs13.setups.some((setup) => setup.supports.some((support) => support.name === name) && plannerState.skills.supportEnabled[supportStateKey(setup.name,name)] === false);
  const additionalIgniteDisabled = townSupportUnlinked("Additional Ignite");
  const controlSpellDisabled = townSupportUnlinked("Control Spell");
  const guardDisabled = townSupportUnlinked("Guard");
  const refractedPrismDisabled = townSupportUnlinked("Refracted Prism");
  const snapshot = additionalIgniteDisabled ? noAdditionalIgniteSnapshot : controlSpellDisabled ? noControlSpellSnapshot : guardDisabled ? noGuardSnapshot : refractedPrismDisabled ? noRefractedPrismSnapshot : glovesDisabled ? noGlovesSnapshot : mainHandDisabled ? noMainHandSnapshot : secondaryHandDisabled ? noSecondaryHandSnapshot : baselineSnapshot;
  const result = calculateSelenaTownBaseline(snapshot, noGlovesSnapshot);
  $("#build-name").textContent = "Selena · Sing with the Tide";
  const comparisonLabel = additionalIgniteDisabled ? "Additional Ignite unlinked" : controlSpellDisabled ? "Control Spell unlinked" : guardDisabled ? "Guard unlinked" : refractedPrismDisabled ? "Refracted Prism unlinked" : glovesDisabled ? "Torturer's Touch disabled" : mainHandDisabled ? "Main-hand Dark Gaze disabled" : secondaryHandDisabled ? "Secondary-hand Dark Gaze disabled" : "";
  $("#build-meta").textContent = `Level ${snapshot.level} · SS13 · ${comparisonLabel ? `Comparison: ${comparisonLabel}` : "Unbuffed town baseline"}`;
  $("#skill-name").textContent = "Scorching Beam";
  const combinedSourceMultiplier = planner.sourceDamageMultiplier;
  $("#full-dps").textContent = format(result.ignite.calculatedDps * combinedSourceMultiplier);
  $("#average-hit").textContent = format(result.spell.calculatedDps);
  $("#life").textContent = format(snapshot.damage.castsPerSecond);
  $("#armor").textContent = format(result.ignite.baseIgniteDamage);
  const sourceChanged = Math.abs(combinedSourceMultiplier - 1) > 0.000001;
  $("#conditions").innerHTML = `<div class="baseline-state"><strong>${t("No combat buffs")}</strong><small>${t("Confirmed standing in town")}</small></div><div class="baseline-state"><strong>${comparisonLabel || sourceChanged ? "Candidate changes active" : "Observed target locked"}</strong><small>${comparisonLabel || (sourceChanged ? `Candidate source multiplier ×${format(combinedSourceMultiplier)}` : "Baseline equipment equipped")}</small></div>`;
  const trace = comparisonLabel ? [
    { label:"Controlled equipment state", formula:comparisonLabel, value:snapshot.damage.spellDps, confidence:"measured" },
    { label:"Observed Ignite DPS", formula:"captured town comparison", value:snapshot.damage.igniteDps, confidence:"measured" },
    { label:"Observed Base Ignite", formula:"captured character stat", value:snapshot.buffsAndMechanics.baseIgniteDamage, confidence:"observed" },
    { label:"Observed Affliction rate", formula:"captured character stat", value:snapshot.buffsAndMechanics.afflictionPerSecond, confidence:"observed" }
  ] : result.trace;
  $("#damage-trace").innerHTML = `<li><strong>${t("Historical capture audit — not the edited candidate")}</strong><small>${t("Candidate estimates are in Character and Configuration.")}</small></li>` + trace.map((step, index) => `<li class="trace-${step.confidence}"><span class="trace-index">${index + 1}</span><div><strong>${step.label}</strong><small>${step.formula}</small><em>${step.confidence}</em></div><output>${format(step.value)}</output></li>`).join("");
  const modifierTotals = aggregateNormalizedModifiers(collectNormalizedGearModifiers(planner.equipment.candidateItems, [...disabledEquipmentSlots]));
  const inputs = [
    ["Equipment ledger", "Aura Effect", "Captured", `${modifierTotals["auraEffectPercent:increased"] || 0}%`],
    ["Equipment ledger", "Affliction per second", "Captured", modifierTotals["afflictionPerSecond:flat"] || 0],
    ["Character stats", "Cast rate", "Observed", `${snapshot.damage.castsPerSecond}/s`],
    ["Character stats", "Damage Bonus", "Observed", `${snapshot.damage.damageBonusPercent}%`],
    ["Character stats", "Additional Damage Bonus", "Observed", `${snapshot.damage.additionalDamageBonusPercent}%`],
    ["Character stats", "Additional Fire Damage", "Observed", `${snapshot.damage.additionalFireDamageBonusPercent}%`],
    ["Character stats", "Affliction per second", "Observed", snapshot.buffsAndMechanics.afflictionPerSecond],
    ["Character stats", "Reaping Duration", "Observed", `${snapshot.buffsAndMechanics.reapingDurationBonusPercent}%`],
    ["Scorching Beam", "Max-stack explosion", "Modeled", `×${result.spell.explosionContributionFactor}`],
    ["Ignite", "Maximum active stacks", "Modeled", result.ignite.igniteLimit],
    ["Ignite", "Affliction-derived factor", "Modeled", `×${result.ignite.afflictionDamageFactor}`],
    ["Additional Ignite", `${result.ignite.igniteLimit} active stacks × ${result.ignite.additionalIgnitePerStackPercent}% (cap ${result.ignite.additionalIgniteCapPercent}%)`, "Modeled", `×${result.ignite.additionalIgniteSupportFactor}`],
    ["Engine", "Remaining display/order residual", "Calibration", `×${result.ignite.remainingDisplayAndOrderResidual}`]
  ];
  $("#modifier-count").textContent = `${inputs.length} inputs`;
  $("#modifier-table").innerHTML = inputs.map(([source,stat,type,value]) => `<tr><td>${source}</td><td>${stat}</td><td>${type}</td><td>${value}</td><td><span class="status ${["Observed","Captured"].includes(type) ? "active" : type === "Calibration" ? "calibration" : "modeled"}">${["Observed","Captured"].includes(type) ? "Exact" : type === "Calibration" ? "Unresolved" : "Derived"}</span></td></tr>`).join("");
}

document.addEventListener("change", (event) => {
  // Follower skill tier and support affixes (src/follower-panel.js followerSkillEditorMarkup, 2026-10-19 user request): the picker's
  // preview card edits the highlighted skill's draft (followerSelectorDraft); Confirm saves it, Cancel drops it.
  if(event.target.matches("#skill-selector [data-follower-draft-tier]")){ followerSelectorDraft=followerDraftWithTier(plannerState,followerSelectorSlot,followerSelectorDraft,event.target.value); renderSkillSelector(); return; }
  if(event.target.matches("#skill-selector [data-follower-draft-affix]")){ followerSelectorDraft=followerDraftWithAffix(plannerState,followerSelectorSlot,followerSelectorDraft,Number(event.target.dataset.followerDraftAffix),event.target.value?Number(event.target.value):null); renderSkillSelector(); return; }
  if(event.target.matches("#skill-selector [data-follower-draft-roll]")){ const [affixSlot,k]=event.target.dataset.followerDraftRoll.split(":").map(Number), current=followerSelectorDraft?.affixes?.[affixSlot]; if(current){ const rolls=[...(current.rolls||[])]; rolls[k]=Number(event.target.value); followerSelectorDraft=followerDraftWithAffix(plannerState,followerSelectorSlot,followerSelectorDraft,affixSlot,current.id,rolls); renderSkillSelector(); } return; }
  if(event.target.matches("[data-affix-roll-number]")){
    const number=event.target, range=number.closest(".affix-roll-inputs")?.querySelector('input[type="range"]');
    if(range){ const typed=Number(number.value), fallback=Number(range.value), value=Math.min(Number(number.max),Math.max(Number(number.min),Number.isFinite(typed)?typed:fallback)); number.value=String(value); range.value=String(value); range.dispatchEvent(new Event("input",{bubbles:true})); }
    return;
  }
  if (event.target.checkValidity && !event.target.checkValidity()) { event.target.reportValidity(); return; }
  
  if (event.target.matches("[data-condition]")) {
    build.conditions[event.target.dataset.condition].enabled = event.target.checked;
    render();
  }
  if (event.target.id === "enemy-level") build.enemy.level = Number(event.target.value);
});

// A build that cannot be calculated must not stop the planner from loading: show
// the error and offer the previous saved version or safe mode (recovery-core.js).
function showCalculationFailure(error) {
  console.error(error);
  document.querySelector(".calculation-failure")?.remove();
  const message = escapeHtml(error?.message || String(error));
  document.querySelector("main")?.insertAdjacentHTML("afterbegin", `<div class="notice safe-mode-banner calculation-failure" role="alert"><span>This build couldn't be calculated: ${message}</span><span class="library-notice-actions"><button class="button" type="button" data-calculation-undo>${t("Undo last change")}</button><button class="button button-secondary" type="button" data-calculation-safe-mode>${t("Open safe mode")}</button></span></div>`);
  const notice = document.querySelector(".calculation-failure");
  notice?.querySelector("[data-calculation-undo]")?.addEventListener("click", () => {
    let restored;
    try {
      const library = loadBuildLibrary(), active = library.builds.find((build) => build.id === library.activeBuildId);
      if (!active?.revisions?.length) { showToast("No earlier version of this build is saved"); return; }
      restored = restoreLatestRevision();
    } catch (failure) { showToast(toastText(failure?.message || "The earlier version could not be restored")); return; }
    applyPlannerState(restored);
    pendingCandidateRender = false;
    renderCandidateViews();
    if (!document.querySelector(".calculation-failure")) showToast("Last change undone");
  });
  notice?.querySelector("[data-calculation-safe-mode]")?.addEventListener("click", () => { setSafeMode(sessionStorage, true); location.reload(); });
}
function clearCalculationFailure() { document.querySelector(".calculation-failure")?.remove(); }
// Only a full successful renderCandidateViews() clears the notice.
function runGuardedRender(renderStep) {
  try { renderStep(); return true; }
  catch (error) { showCalculationFailure(error); return false; }
}

// Left stats sidebar (src/stats-sidebar.js; tabbed layout 2026-10-29): the selected skill's damage windows and key stats on
// every tab, from the same planner pass. Offence / Defence keep the viewer's open state across re-renders (in memory).
const sidebarClosedSections = new Set();
// Overview tab (layout step 2, user-approved 2026-10-30; design research/layout-mockup-2026-10-29/overview.png): read-only
// summary blocks of the build, each with a magnifier button that opens its tab. Every tile carries the attribute or class the
// shared tooltip already reads (data-equipment-slot, data-skill-tooltip, data-pactspirit-name, .core-talent with its tree,
// data-hero-trait-tooltip, .hero-memory-socket.filled, data-follower-tooltip), so hover and keyboard focus show the same
// tooltips as the other tabs; the tiles' own click / drag / right-click actions are stopped at the board (.ov-item).
// No visible slot captions (user 2026-10-30: "take out the L, R, M, S"); each tile names its slot for assistive technology.
const OVERVIEW_SLOT_NAMES = { helmet: "Helmet", chest: "Chest Armor", necklace: "Necklace", gloves: "Gloves", belt: "Belt", boots: "Boots", leftRing: "Ring (left)", rightRing: "Ring (right)", mainHand: "Weapon (main hand)", secondaryHand: "Weapon (off hand)" };
const OVERVIEW_MAGNIFIER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/></svg>';
function overviewBlock(title, tab, label, body, extraClass = "") {
  const shown = t(title), open = t("Open {label}", { label: t(label) });
  return `<section class="panel overview-block${extraClass ? ` ${extraClass}` : ""}" aria-label="${escapeHtml(shown)}"><header class="overview-block-head"><h2>${escapeHtml(shown)}</h2><button type="button" class="overview-open" data-section-tab-link="${tab}" aria-label="${escapeHtml(open)}" title="${escapeHtml(open)}">${OVERVIEW_MAGNIFIER}</button></header>${body}</section>`;
}
function overviewGearMarkup() {
  const items = currentEquipmentImpact().allItems;
  const blocked = twoHandedOffHandBlock(items, disabledEquipmentSlots);
  return `<div id="overview-gear" class="overview-gear-grid">${equipmentSlots.map(([slot, fallback]) => {
    const label = OVERVIEW_SLOT_NAMES[slot] || fallback;
    if (slot === "secondaryHand" && blocked) { const title = blockedOffHandTitle(blocked).replace(" (right-click to unequip it)", ""); return `<div class="overview-gear-cell" data-overview-slot="${slot}"><span class="equipment-item ov-item two-handed-blocked" aria-disabled="true" aria-label="${escapeHtml(`${label}: ${title}`)}" title="${escapeHtml(title)}"><b>${blockedOffHandIcon(blocked)}</b></span></div>`; }
    const item = items.find((entry) => entry.slot === slot), empty = !item || disabledEquipmentSlots.has(slot);
    // A curse on this item past the curse limit: the Gear tab's red outline and OVER LIMIT badge (user request 2026-12-01).
    const curse = empty ? "" : curseItemOffReason(item);
    const tile = empty
      ? `<span class="overview-gear-empty" aria-label="${escapeHtml(label)}: empty"></span>`
      : `<span class="equipment-item ov-item rarity-${itemCardRarity(itemDisplayRarity(item), item)}${sixAffixClass(item)}${pricelessClass(item)}${itemLevel100Class(item)}${curse ? " curse-limit-item" : ""}" tabindex="0" data-equipment-slot="${slot}" aria-label="${escapeHtml(`${t(label)}: ${displayGameText("item",item.name)}${curse ? ` (${curse})` : ""}`)}">${curse ? curseOffBadge(curse) : ""}<b><img src="${gearIcon(item)}" alt=""></b></span>`;
    return `<div class="overview-gear-cell" data-overview-slot="${slot}">${tile}</div>`;
  }).join("")}</div>`;
}
function overviewSkillsMarkup(planner) {
  const rows = skillBoardRows(planner.activation.setups, plannerState.skills.boardSlots, "skills", { traitGrants: true });
  // The gold ring marks the Main Skill the sidebar shows (sidebarSkillName), else the first main-damage skill.
  const main = rows.find((skill) => skill?.name === sidebarSkillName)?.name || rows.find((skill) => skill?.role === "main")?.name;
  // After the actives, a divider and the Aura slots in board order; every slot is always drawn (the row never changes with the build).
  const auras = skillBoardRows(planner.activation.setups, plannerState.skills.boardSlots, "auras", { traitGrants: true });
  // A board curse past the curse limit keeps the Skills row's red outline; the circle is too small for the OVER LIMIT badge, so the
  // warning is in its aria-label and the skill tooltip (user request 2026-12-01).
  const icon = (skill, isMain = false, active = false) => { const over = active && skill && curseSkillOverLimit(skill.name) ? curseLimitState()?.warning || "" : ""; return skill
    ? `<span class="overview-icon overview-skill ov-item${isMain ? " main-skill" : ""}${skill.enabled === false ? " disabled" : ""}${over ? " curse-limit-item" : ""}" tabindex="0" data-skill-tooltip="${escapeHtml(skill.name)}" aria-label="${gameName("skill",skill.name)}${isMain ? ", main skill" : ""}${over ? `, ${escapeHtml(over)}` : ""}">${artwork(tliArt.skills[skill.name], skill.name, "skill-glyph")}</span>`
    : '<span class="overview-icon overview-skill empty" aria-hidden="true"></span>'; };
  return `<div class="overview-icon-row overview-skills">${Array.from({ length: 5 }, (_, row) => rows[row] || null).map((skill) => icon(skill, skill?.name === main, true)).join("")}<i class="overview-skill-divider" aria-hidden="true"></i>${Array.from({ length: 4 }, (_, row) => auras[row] || null).map((skill) => icon(skill)).join("")}</div>`;
}
function overviewPactsMarkup() {
  // Always the 3 pact slots, each at its own position; an empty slot is an empty ring (user 2026-10-30: the blocks stay put as the build fills in).
  const spirits = Array.from({ length: 3 }, (_, index) => pactspiritCatalogSs13.find((entry) => entry.name === plannerState.pacts.selectedSpirits?.[index]) || null);
  return `<div class="overview-pacts">${spirits.map((entry) => entry ? `<span class="overview-pact ov-item" tabindex="0" data-pactspirit-name="${escapeHtml(entry.name)}" aria-label="${escapeHtml(`${displayGameText("pact",entry.name)}, level ${selectedPactspiritLevel(entry.name)}`)}"><span class="overview-pact-portrait"><img src="${entry.icon}" alt=""></span><b>${selectedPactspiritLevel(entry.name)}</b></span>` : '<span class="overview-pact empty" aria-hidden="true"><span class="overview-pact-portrait"></span></span>').join("")}</div>`;
}
function overviewTalentsMarkup() {
  // Always 4 rows, each tree at its own slot; an empty slot is a faint emblem placeholder and two empty core rings.
  const emptyRow = `<div class="overview-tree-row empty" aria-hidden="true"><span class="overview-tree-art empty"></span>${'<i class="overview-core-link"></i><span class="overview-core empty"></span>'.repeat(2)}</div>`;
  const rows = Array.from({ length: 4 }, (_, index) => plannerState.talents.selectedTrees?.[index]).map((name) => {
    const panel = name && allTalentPanelsSs13.find((entry) => entry.name === name);
    if (!panel) return emptyRow;
    const item = allProfessionTalentCatalogueSs13[name];
    const prism = (plannerState.talents.prismInventory || []).find((entry) => entry.id === plannerState.talents.installedPrisms?.[name]);
    const thresholds = [...new Set((panel.coreTalents || []).map((core) => core.unlockPoints))].sort((a, b) => a - b);
    const cores = prismReplacesCore(prism) ? [] : thresholds.map((threshold) => {
      const core = panel.coreTalents.find((entry) => entry.unlockPoints === threshold && entry.name === plannerState.talents.coreSelections?.[`${name}:${threshold}`]);
      return core
        ? `<i class="overview-core-link" aria-hidden="true"></i><span class="overview-core core-talent ov-item" tabindex="0" data-core-panel="${escapeHtml(name)}" data-core-slot="${threshold}" aria-label="${escapeHtml(`${displayGameText("core",core.name)}, ${threshold}-point core talent`)}">${artwork(tliArt.coreTalents[core.name] || core.icon, core.name, "core-art")}</span>`
        : `<i class="overview-core-link" aria-hidden="true"></i><span class="overview-core empty" aria-label="${threshold}-point core talent not chosen"></span>`;
    });
    const prismIconMarkup = prism ? `<i class="overview-core-link" aria-hidden="true"></i><span class="overview-core core-talent prism ov-item" tabindex="0" data-core-panel="${escapeHtml(name)}" aria-label="${escapeHtml(prismDisplayName(prism))}">${artwork(prismIcon(prism), prismName(prism), "core-art")}</span>` : "";
    return `<div class="overview-tree-row"><span class="overview-tree-art ${talentFamilyClass(name)}" aria-label="${gameName("talent",name)}">${artwork(tliArt.talentPanels[name] || item?.emblem, name, "talent-panel-art")}</span>${cores.join("")}${prismIconMarkup}</div>`;
  });
  return `<div class="overview-tree-rows">${rows.join("")}</div>`;
}
// The Hero Trait block's round portrait, above the trait columns (user 2026-10-31); no hero: an empty dashed circle of the same size.
function overviewHeroPortrait(hero) {
  if (!hero) return '<span class="overview-hero-portrait empty" aria-label="No hero selected"></span>';
  const label = hero.trait ? `${displayGameText("hero", hero.name)}: ${displayGameText("trait", hero.trait)}` : displayGameText("hero", hero.name);
  const picture = hero.image ? `<img src="${escapeHtml(hero.image)}" alt="">` : `<span class="hero-avatar-fallback" aria-hidden="true">${escapeHtml(hero.name.slice(0, 2).toUpperCase())}</span>`;
  return `<span class="overview-hero-portrait" role="img" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${picture}</span>`;
}
function overviewHeroMarkup() {
  const hero = heroById(plannerState.hero.selectedHeroId);
  return `<div class="overview-hero-layout">${overviewHeroPortrait(hero)}${overviewTraitColumns(hero)}</div>`;
}
function overviewTraitColumns(hero) {
  // No hero: the same four columns with empty rings. A tier's picks sit side by side (Bing's two per tier, the only hero with
  // more than one), so the trait row and the memory row never move.
  // No base trait slot (user 2026-10-30): no Base memory tile, an invisible placeholder keeps the block's rect (src/styles.css .absent).
  const baseSlotOpen = Boolean(equippedBaseTraitSlot(plannerState.hero));
  const absentMemory = '<span class="overview-memory absent" aria-hidden="true"></span>';
  if (!hero) return `<div class="overview-trait-grid">${["Base", ...TREE_ROW_LEVELS.map((level) => `Lv${level}`)].map((label) => `<div class="overview-trait-col"><span class="overview-trait-level">${escapeHtml(t(label))}</span><span class="overview-trait-icons"><span class="overview-trait empty" aria-hidden="true"></span></span>${label === "Base" && !baseSlotOpen ? absentMemory : `<span class="overview-memory empty" aria-label="${escapeHtml(label)} memory: none"></span>`}</div>`).join("")}</div>`;
  const traits = allHeroTraitsSs13[hero.id]?.traits || [], picks = pickedHeroTraits(hero);
  const columns = [["base", "Base"], ...TREE_ROW_LEVELS.map((level) => [heroMemoryTierKey(hero, level), `Lv${level}`])];
  const memoryInventory = plannerState.hero.memoryInventory || [];
  // Youga - The Ultimate One's fourth row (the "+1 Max Youga Count in the Universe" memory affix; user 2026-11-02): one icon under the
  // columns, absolute in the spare height, so no block moves. Its trait comes from the tree's fourth selection, which has no column.
  const extraPick = heroTraitTree(hero.id) && heroTreeCapacity(plannerState.hero, hero.id) > TREE_ROW_LEVELS.length ? heroTreeSelections(plannerState.hero, hero.id)[TREE_ROW_LEVELS.length] : null;
  const extraTrait = extraPick ? traits.find((entry) => entry.name === extraPick && entry.level > 1) : null;
  const extraRow = extraTrait ? `<span class="overview-trait-extra"><span class="overview-trait ov-item" tabindex="0" data-hero-trait-tooltip="${escapeHtml(extraTrait.name)}" data-hero-trait-level-key="${escapeHtml(treeRowLevelKey(hero.id, TREE_ROW_LEVELS.length))}" aria-label="${gameName("trait",extraTrait.name)}, level ${EXTRA_PICK_LEVEL}">${artwork(extraTrait.icon, extraTrait.name, "hero-choice-art")}<span class="overview-trait-lv" aria-hidden="true">LV.${EXTRA_PICK_LEVEL}</span></span></span>` : "";
  return `${extraRow}<div class="overview-trait-grid">${columns.map(([key, label]) => {
    const traitIcons = picks.filter((pick) => pick.levelKey === key).map((pick) => {
      const trait = traits.find((entry) => entry.name === pick.name);
      return `<span class="overview-trait ov-item" tabindex="0" data-hero-trait-tooltip="${escapeHtml(pick.name)}" data-hero-trait-level-key="${escapeHtml(key)}" aria-label="${gameName("trait",pick.name)}, level ${heroTraitTooltipLevel(key)}">${artwork(trait?.icon, pick.name, "hero-choice-art")}<span class="overview-trait-lv" aria-hidden="true">LV.${heroTraitTooltipLevel(key)}</span></span>`;
    }).join("") || '<span class="overview-trait empty" aria-hidden="true"></span>';
    const memoryId = key === "base" ? (baseSlotOpen ? plannerState.hero.baseTraitMemoryId : null) : plannerState.hero.equippedMemoryIds?.[key];
    const memory = memoryInventory.find((entry) => entry.id === memoryId);
    const legacy = key === "base" ? "" : plannerState.hero.memories?.[key] || "";
    const memoryIcon = memory ? heroMemoryIcon(memory.type) : legacy ? (tliArt.hero.memories?.[legacy] || traits.find((entry) => entry.level === 1)?.icon) : "";
    const memoryTile = key === "base" && !baseSlotOpen ? absentMemory : memory || legacy
      ? `<span class="overview-memory hero-memory-socket filled ov-item${memory ? ` memory-rarity-${escapeHtml(memory.rarity)}` : ""}" tabindex="0" data-memory-tier="${escapeHtml(key)}" aria-label="${escapeHtml(`${label} memory: ${displayGameText("memory",memory?.name || memory?.type || legacy)}`)}">${artwork(memoryIcon, memory?.name || legacy, "hero-memory-art")}${memory ? memorySocketRevivalBadge(memory, "ov-") : ""}</span>`
      : `<span class="overview-memory empty" aria-label="${escapeHtml(label)} memory: none"></span>`;
    return `<div class="overview-trait-col"><span class="overview-trait-level">${escapeHtml(t(label))}</span><span class="overview-trait-icons">${traitIcons}</span>${memoryTile}</div>`;
  }).join("")}</div>`;
}
// A tree's colour family class (the talent tree list's emblem tint; also the Overview's Talent rows).
function talentFamilyClass(name){ const family=godTalentTreesSs13.includes(name)?name:Object.entries(talentFamiliesSs13).find(([,trees])=>trees.includes(name))?.[0]; return family?`talent-family-${family.toLowerCase().replace(/[^a-z]+/g,"-").replace(/(^-|-$)/g,"")}`:""; }
// The Talent block's small Divinity Slate board (user 2026-10-30): a copy of the board the Slates view just rendered (renderSlates runs
// before renderOverview), scaled down in CSS; its pieces keep .slate-piece and data-slate-id, so they show the slate tooltip.
// Read-only: cells are hidden from assistive technology, pieces lose their editing state; a click opens the Slates view (#slates).
function overviewSlateBoard(host) {
  const source = document.querySelector("#slate-board .divinity-board");
  if (!host || !source) return;
  const copy = source.cloneNode(true);
  copy.classList.remove("editing");
  copy.querySelectorAll(".slate-cell").forEach((cell) => { cell.tabIndex = -1; cell.setAttribute("aria-hidden", "true"); });
  copy.querySelectorAll(".slate-piece").forEach((piece) => { piece.classList.remove("selected", "dragging", "pending-drop"); piece.classList.add("ov-item"); piece.removeAttribute("title"); delete piece.dataset.tooltipHint; piece.tabIndex = 0; });
  copy.querySelectorAll(".slate-quick-tools").forEach((tools) => tools.remove());
  host.closest(".overview-slates")?.classList.toggle("empty", !copy.querySelector(".slate-piece"));
  host.append(copy);
}
function renderOverview() {
  const board = $("#overview-board");
  if (!board) return;
  const planner = currentPlanner();
  // Gear fills the column's height on the left; to its right Skills, Pact beside Follower, Talent beside Hero Trait (user revision 2026-10-30).
  board.innerHTML = `${overviewBlock("Gear", "gear", "Gear", overviewGearMarkup(), "overview-gear-block")}<div class="overview-middle">${overviewBlock("Skills", "skills", "Skills", overviewSkillsMarkup(planner))}<div class="overview-pair">${overviewBlock("Pact", "pacts", "Pacts", overviewPactsMarkup())}${overviewBlock("Follower", "hero", "Hero / Follower", followerOverviewMarkup({ state: plannerState, artwork }))}</div><div class="overview-pair">${overviewBlock("Talent", "talents", "Talents / Slates", `<div class="overview-talent-layout">${overviewTalentsMarkup()}<div class="overview-slates" role="link" tabindex="0" aria-label="${t("Divinity Slates (opens the Slates view)")}"><div class="overview-slates-scale"></div></div></div>`)}${overviewBlock("Hero Trait", "hero", "Hero / Follower", overviewHeroMarkup(), "overview-hero-block")}</div></div>`;
  overviewSlateBoard(board.querySelector(".overview-slates-scale"));
  fitOverviewSlates();
}
// The mini slate board fills its side of the Talent block (user 2026-10-30): the 432 px board scaled to the room it has. It only
// runs where the board is out of flow (above 1280 px), so the scale never feeds back into the block's size.
function fitOverviewSlates() {
  const host = $(".overview-slates"), scale = host?.querySelector(".overview-slates-scale");
  if (!scale || !host.clientWidth) return;
  if (getComputedStyle(scale).position !== "absolute") { scale.style.removeProperty("--ov-slate-scale"); return; }
  scale.style.setProperty("--ov-slate-scale", Math.max(.54, Math.min(1, Math.min(host.clientWidth, host.clientHeight) / 432)).toFixed(4));
}
if (typeof ResizeObserver === "function" && $("#overview-board")) new ResizeObserver(fitOverviewSlates).observe($("#overview-board"));
// The Overview is read-only: a tile's own click, drag or right-click (equip slot, skill picker, core choice, memory editor)
// never runs from it; the magnifier buttons (data-section-tab-link) still open their tabs.
$("#overview-board")?.addEventListener("keydown", (event) => { if ((event.key === "Enter" || event.key === " ") && event.target.matches(".overview-slates")) { event.preventDefault(); location.hash = "#slates"; } });
for (const type of ["click", "dblclick", "pointerdown", "mousedown", "contextmenu", "dragstart"]) {
  $("#overview-board")?.addEventListener(type, (event) => { if (type === "click" && event.target.closest(".overview-slates")) { event.stopPropagation(); event.preventDefault(); location.hash = "#slates"; return; } if (event.target.closest(".ov-item,.overview-slates")) { event.stopPropagation(); if (type !== "pointerdown" && type !== "mousedown") event.preventDefault(); } });
}
// The Main skill the sidebar resolved (its picker's choice, or its fallback when the saved choice is not on the board); the
// Overview's Main Skill block rings the same skill.
let sidebarSkillName = "";
// The last rendered sidebar view: the damage rows' damage-limit tooltip reads it (sidebarDamageLimitHtml).
let sidebarDamageView = null;
// The Timemark kill-time indicator (src/kill-time.js): per-viewer tier / boss / map-modifier choices in localStorage (display only, never
// the build), and its last rendered view for the two dropdowns' hovers.
const killTimeStorage = (() => { try { return window.localStorage; } catch { return null; } })();
let killTimePrefs = readKillTimePrefs(killTimeStorage);
let sidebarKillTimeView = null;
function renderStatsSidebar() {
  const sidebar = $("#stats-sidebar");
  if (!sidebar) return;
  if (calculationsPaused) { sidebar.innerHTML = `<p class="sidebar-not-modeled">${t("Safe mode: calculations paused")}</p>`; return; }
  for (const details of sidebar.querySelectorAll("details[data-sidebar-section]")) { if (details.open) sidebarClosedSections.delete(details.dataset.sidebarSection); else sidebarClosedSections.add(details.dataset.sidebarSection); }
  const planner = currentPlanner();
  const sidebarModel = statsSidebarModel(planner, selectedStatSheetSkill, characterResources(planner), format);
  sidebarSkillName = sidebarModel.skillName || "";
  sidebarDamageView = sidebarModel;
  try { sidebarKillTimeView = sidebarModel.options.length ? sidebarKillTime(planner, { ...sidebarKillTimeInputs(planner, sidebarModel), prefs: killTimePrefs }) : null; } catch { sidebarKillTimeView = null; }
  sidebar.innerHTML = statsSidebarMarkup(sidebarModel, format, escapeHtml, (name) => artwork(tliArt.skills[name], "", "skill-glyph sidebar-skill-icon"), sidebarKillTimeView);
  for (const details of sidebar.querySelectorAll("details[data-sidebar-section]")) if (sidebarClosedSections.has(details.dataset.sidebarSection)) details.open = false;
  fitSidebarSpacing(sidebar);
}
// Main skill picker (src/stats-sidebar.js sidebarSkillPickerMarkup): a button with aria-haspopup=listbox; the list takes the focus
// while open (arrow keys / Home / End move, Enter or Space picks, Esc or Tab closes). The choice is the stat sheet's skill choice.
function sidebarSkillList() { return $("#sidebar-skill-list"); }
function setSidebarSkillActive(option) {
  const list = sidebarSkillList();
  if (!list || !option) return;
  for (const item of list.querySelectorAll("[role=option]")) item.classList.toggle("active", item === option);
  list.setAttribute("aria-activedescendant", option.id);
  if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop; else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
}
function openSidebarSkillList(focusLast = false) {
  const list = sidebarSkillList(), button = $("#sidebar-skill");
  if (!list || !button || button.disabled) return;
  list.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const options = [...list.querySelectorAll("[role=option]")];
  setSidebarSkillActive(focusLast ? options.at(-1) : list.querySelector("[aria-selected=true]") || options[0]);
  list.focus();
}
function closeSidebarSkillList({ focus = true } = {}) {
  const list = sidebarSkillList(), button = $("#sidebar-skill");
  if (!list || list.hidden) return;
  list.hidden = true;
  button?.setAttribute("aria-expanded", "false");
  if (focus) button?.focus();
}
// No skill on the board: the sidebar's box opens the picker the Skills tab opens for the empty Active skill slot 1 (the Main
// Skill slot); the Active skills board is shown if the Auras board was (user request 2026-10-30). Enter / Space reach it as a click.
function openSidebarMainSkillSelector() {
  if (activeSkillBoardTab !== "skills") { activeSkillBoardTab = "skills"; document.querySelectorAll("[data-skill-board-tab]").forEach((button) => button.classList.toggle("active", button.dataset.skillBoardTab === "skills")); renderSkills(); }
  openCatalogSelector("skill", 0, null);
}
function pickSidebarSkill(value) {
  if (!value) return;
  selectedStatSheetSkill = value;
  saveWorkspaceLocation();
  runGuardedRender(() => { renderStatsSidebar(); if (activeWorkspaceView === "character") renderCharacter(); if (activeSectionTab === "overview") renderOverview(); });
  $("#sidebar-skill")?.focus();
}
// The sidebar's rows take its spare height: refit when it shows again, the window changes or a section opens or closes.
$("#stats-sidebar").addEventListener("toggle", () => fitSidebarSpacing($("#stats-sidebar")), true);
if (typeof ResizeObserver === "function") new ResizeObserver(() => fitSidebarSpacing($("#stats-sidebar"))).observe($("#stats-sidebar"));
$("#stats-sidebar").addEventListener("click", (event) => {
  const option = event.target.closest("#sidebar-skill-list [role=option]");
  if (option) { pickSidebarSkill(option.dataset.sidebarSkillValue); return; }
  if (event.target.closest("[data-sidebar-skill-add]")) { openSidebarMainSkillSelector(); return; }
  if (event.target.closest("[data-sidebar-skill-toggle]")) { if (sidebarSkillList()?.hidden) openSidebarSkillList(); else closeSidebarSkillList(); }
});
$("#stats-sidebar").addEventListener("keydown", (event) => {
  if (event.target.closest?.("[data-sidebar-skill-toggle]")) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); openSidebarSkillList(event.key === "ArrowUp"); }
    return;
  }
  const list = event.target.closest?.("#sidebar-skill-list");
  if (!list) return;
  const options = [...list.querySelectorAll("[role=option]")];
  const index = options.findIndex((item) => item.classList.contains("active"));
  if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeSidebarSkillList(); return; }
  if (event.key === "Tab") { closeSidebarSkillList({ focus: false }); return; }
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pickSidebarSkill(options[index]?.dataset.sidebarSkillValue); return; }
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  setSidebarSkillActive(options[Math.max(0, Math.min(options.length - 1, next))]);
});
document.addEventListener("click", (event) => { if (!event.target.closest?.(".sidebar-skill-picker")) closeSidebarSkillList({ focus: false }); });
// Kill-time dropdowns (tier, boss) in the Main skill heading: the same listbox pattern as the Main skill picker; the tier popover also
// holds the map-modifier switch. A choice re-renders the sidebar only (display only) and keeps the focus on its button.
function killTimePopover(kind) { return $(`#killtime-${kind}-popover`); }
function setKillTimeActive(list, option) {
  if (!list || !option) return;
  for (const item of list.querySelectorAll("[role=option]")) item.classList.toggle("active", item === option);
  list.setAttribute("aria-activedescendant", option.id);
}
function closeKillTimeLists({ focus = null } = {}) {
  for (const kind of ["tier", "boss"]) {
    const popover = killTimePopover(kind);
    if (popover && !popover.hidden) { popover.hidden = true; $(`#killtime-${kind}`)?.setAttribute("aria-expanded", "false"); if (focus === kind) $(`#killtime-${kind}`)?.focus(); }
  }
}
function openKillTimeList(kind, focusLast = false) {
  closeKillTimeLists();
  closeSidebarSkillList({ focus: false });
  hidePlannerTooltip();
  const popover = killTimePopover(kind), list = $(`#killtime-${kind}-list`);
  if (!popover || !list) return;
  popover.hidden = false;
  $(`#killtime-${kind}`)?.setAttribute("aria-expanded", "true");
  const options = [...list.querySelectorAll("[role=option]")];
  setKillTimeActive(list, focusLast ? options.at(-1) : list.querySelector("[aria-selected=true]") || options[0]);
  list.focus();
}
function setKillTimePrefs(change, focusSelector) {
  killTimePrefs = { ...killTimePrefs, ...change };
  writeKillTimePrefs(killTimeStorage, killTimePrefs);
  runGuardedRender(() => renderStatsSidebar());
  if (focusSelector) $(focusSelector)?.focus();
}
$("#stats-sidebar").addEventListener("click", (event) => {
  const option = event.target.closest("[data-killtime-list] [role=option]");
  if (option) { const kind = option.closest("[data-killtime-list]").dataset.killtimeList; setKillTimePrefs({ [kind]: option.dataset.killtimeValue }, `#killtime-${kind}`); return; }
  if (event.target.closest("[data-killtime-mapmods]")) { setKillTimePrefs({ mapModifiers: !killTimePrefs.mapModifiers }, "#killtime-tier"); return; }
  const toggle = event.target.closest("[data-killtime-toggle]");
  if (toggle) { const kind = toggle.dataset.killtimeToggle; if (killTimePopover(kind)?.hidden) openKillTimeList(kind); else closeKillTimeLists({ focus: kind }); }
});
$("#stats-sidebar").addEventListener("keydown", (event) => {
  const toggle = event.target.closest?.("[data-killtime-toggle]");
  if (toggle) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); openKillTimeList(toggle.dataset.killtimeToggle, event.key === "ArrowUp"); }
    return;
  }
  const popover = event.target.closest?.(".killtime-popover");
  if (!popover) return;
  const kind = popover.id.replace(/^killtime-|-popover$/g, "");
  if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeKillTimeLists({ focus: kind }); return; }
  const list = event.target.closest("[data-killtime-list]");
  if (event.key === "Tab") {
    // In the tier popover Tab moves between the list and the map-modifier switch; elsewhere it closes the popover.
    const mapSwitch = popover.querySelector("[data-killtime-mapmods]");
    if (mapSwitch && list && !event.shiftKey) { event.preventDefault(); mapSwitch.focus(); return; }
    if (mapSwitch && !list && event.shiftKey) { event.preventDefault(); popover.querySelector("[data-killtime-list]")?.focus(); return; }
    closeKillTimeLists();
    return;
  }
  if (!list) return;
  const options = [...list.querySelectorAll("[role=option]")];
  const index = options.findIndex((item) => item.classList.contains("active"));
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); const value = options[index]?.dataset.killtimeValue; if (value) setKillTimePrefs({ [kind]: value }, `#killtime-${kind}`); return; }
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  setKillTimeActive(list, options[Math.max(0, Math.min(options.length - 1, next))]);
});
document.addEventListener("click", (event) => { if (!event.target.closest?.(".killtime-picker")) closeKillTimeLists(); });

function renderCandidateViews() {
  if (renderWouldCalculate()) { scheduleCandidateRender(); return; }
  renderCandidateViewsNow();
}
function renderCandidateViewsNow() {
  renderPassNames = new Set();
  try { renderCandidateViewsOnce(); flushDeferredRenders(); }
  finally { renderPassNames = null; }
}
function renderCandidateViewsOnce() {
  if (calculationsPaused) { pendingCandidateRender = false; renderBuilds(); renderStatsSidebar(); return; }
  pendingCandidateRender = false;
  try {
    renderPassPlanner = cachedPlanner(capturePlannerState());
    render();
    renderStatsSidebar();
    if (focusedViews.has(activeWorkspaceView)) {
      plannerSectionsStale = true;
      if (activeWorkspaceView === "character") renderCharacter();
      if (activeWorkspaceView === "configuration") renderConfiguration();
      if (activeWorkspaceView === "builds") renderBuilds();
    } else {
      plannerSectionsStale = false;
      renderEquipment(); renderSkills(); renderSlates(); renderTalents(); renderPacts(); renderOverview();
    }
    clearCalculationFailure();
  }
  catch (error) { showCalculationFailure(error); }
  finally { renderPassPlanner = null; }
}

const focusedViews = new Set(["builds", "character", "configuration"]);
// Section tabs (tabbed layout step 1, user-approved 2026-10-29; design research/layout-mockup-2026-10-29/): one section
// panel (<section data-section-panel>) is shown at a time. Each tab maps to one of the existing workspace views, which keep
// their render paths: the planner sections (Overview, Skills, Gear, Talents, Hero, Pacts, Follower) are the "unified" views,
// Calculations / Config / Notes the focused ones. The tab is remembered per viewer (localStorage, UI only) and linkable
// (#skills …). The Builds library ("notes", review fix 2026-10-29) has no tab of its own: the header's Builds button opens it
// and shows the active state; its link is #builds, and the older #notes and a saved "notes" tab still land there.
const SECTION_TABS = ["overview", "hero", "skills", "gear", "talents", "pacts", "calculations", "config", "notes"];
const TAB_ROW = SECTION_TABS.filter((tab) => tab !== "notes");
// Hero / Follower and Talents / Slates are one tab each (user request 2026-10-30): #follower and a saved "follower" tab open
// Hero / Follower; #slates opens Talents / Slates on the Slates view.
const SECTION_HASH_ALIASES = { builds: "notes", follower: "hero", slates: "talents" };
const sectionTabHash = (tab) => tab === "notes" ? "builds" : tab;
const SECTION_TAB_VIEW = { overview: "talents", skills: "skills", gear: "equipment", talents: "talents", hero: "talents", pacts: "pacts", calculations: "character", config: "configuration", notes: "builds" };
const VIEW_SECTION_TAB = { talents: "talents", slates: "talents", skills: "skills", equipment: "gear", pacts: "pacts", character: "calculations", configuration: "config", builds: "notes", overview: "overview" };
const SECTION_TAB_KEY = "tli-builder:section-tab:v1";
let activeSectionTab = "talents";
// The Builds page is a page of its own (user request 2026-10-29): no tab row and no stats sidebar while it is open. The last
// build tab is where its ways back go (the Builds button again, "← Back to build", opening / editing / creating / duplicating a
// build, browser Back).
let lastBuildTab = null;
function returnToBuild() { activateSectionTab(lastBuildTab || "overview"); }
function readStoredSectionTab() { try { const stored = localStorage.getItem(SECTION_TAB_KEY), value = SECTION_HASH_ALIASES[stored] || stored; return SECTION_TABS.includes(value) ? value : null; } catch { return null; } }
function sectionTabFromHash() { const raw = decodeURIComponent(String(location.hash || "").replace(/^#/, "")).toLowerCase(); const value = SECTION_HASH_ALIASES[raw] || raw; return SECTION_TABS.includes(value) ? value : null; }
function activateSectionTab(tab, { focus = false, remember = true, scroll = true } = {}) {
  if (!SECTION_TABS.includes(tab)) tab = "talents";
  activateWorkspaceView(SECTION_TAB_VIEW[tab], { scroll, remember, tab });
  if (focus) document.getElementById(`section-tab-${activeSectionTab}`)?.focus();
}
function activateWorkspaceView(viewName, { scroll = true, remember = true, tab } = {}) {
  if(calculationsPaused||!loadBuildLibrary().builds.length){ viewName="builds"; tab="notes"; }
  const previousTab = activeSectionTab, previousAreas = JSON.stringify(areasForPage(activeWorkspaceView));
  activeSectionTab = tab && SECTION_TAB_VIEW[tab] === viewName ? tab : VIEW_SECTION_TAB[viewName] || "talents";
  if (activeSectionTab !== "notes") lastBuildTab = activeSectionTab;
  else if (!lastBuildTab) lastBuildTab = [readStoredSectionTab()].find((value) => value && value !== "notes") || "overview";
  activeWorkspaceView=viewName;
  const focused = focusedViews.has(viewName);
  document.body.classList.toggle("unified-planner", !focused);
  document.body.classList.toggle("builds-workspace", viewName==="builds");
  document.body.classList.toggle("stats-workspace", viewName==="character");
  document.body.classList.toggle("config-workspace", viewName==="configuration");
  document.body.dataset.activeSection = activeSectionTab;
  document.querySelectorAll("[data-section-panel]").forEach((panel) => { panel.hidden = panel.dataset.sectionPanel !== activeSectionTab; });
  // An app view shows with its tab's panel; the legacy overview and the slate parking view (setTalentSlateMode) stay hidden.
  document.querySelectorAll(".app-view").forEach((view) => {
    const panel = view.closest("[data-section-panel]");
    view.hidden = view.id === "slates-view" || !panel || panel.hidden;
  });
  document.querySelectorAll("#section-tabs [data-section-tab]").forEach((button) => {
    const selected = button.dataset.sectionTab === activeSectionTab;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  if (focused) {
    if (viewName === "builds") renderBuilds();
    if (viewName === "character") renderCharacter();
    if (viewName === "configuration") renderConfiguration();
  } else {
    plannerSectionsStale = false;
    renderTalents(); renderSkills(); renderEquipment(); renderPacts(); renderSlates(); renderOverview();
  }
  // After the render: it measures the tab row, which would otherwise lay out the panel's old content first.
  keepActiveSectionTabInView();
  if (scroll && previousTab !== activeSectionTab) window.scrollTo({ top: 0, behavior: "auto" });
  if (remember) { saveWorkspaceLocation(); try { localStorage.setItem(SECTION_TAB_KEY, activeSectionTab); } catch {} }
  document.querySelectorAll('.site-header [data-view="builds"]').forEach((button) => { const on = activeSectionTab === "notes"; button.classList.toggle("active", on); if (on) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current"); });
  // Entering the Builds page from a build tab adds a history entry, so browser Back returns to that tab.
  if (location.hash !== `#${sectionTabHash(activeSectionTab)}`) { try { history[activeSectionTab === "notes" && previousTab !== "notes" && SECTION_TABS.includes(sectionTabFromHash() || "") ? "pushState" : "replaceState"](null, "", `#${sectionTabHash(activeSectionTab)}`); } catch {} }
  if(plannerSearchQuery&&previousAreas!==JSON.stringify(areasForPage(activeWorkspaceView)))refreshPlannerSearchForPage();
}
// Where the tab row is short of room the tabs scroll inside it (never the page): the active tab is kept in view, and a
// vertical mouse wheel over the tabs scrolls them sideways (user request 2026-10-30).
function keepActiveSectionTabInView() {
  const nav = document.getElementById("section-tabs"), button = nav?.querySelector("[data-section-tab].active");
  if (!nav || !button) return;
  if (nav.scrollWidth > nav.clientWidth) {
  const left = button.offsetLeft - nav.offsetLeft, right = left + button.offsetWidth;
  if (left < nav.scrollLeft) nav.scrollLeft = left;
  else if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth;
  }
  markHiddenSectionTabs();
}
// A soft fade marks the side of the tab row that hides tabs.
function markHiddenSectionTabs() {
  const nav = document.getElementById("section-tabs");
  if (!nav) return;
  const overflow = nav.scrollWidth - nav.clientWidth;
  nav.classList.toggle("tabs-hidden-start", overflow > 1 && nav.scrollLeft > 1);
  nav.classList.toggle("tabs-hidden-end", overflow > 1 && nav.scrollLeft < overflow - 1);
}
$("#section-tabs").addEventListener("scroll", markHiddenSectionTabs, { passive: true });
$("#section-tabs").addEventListener("wheel", (event) => {
  const nav = event.currentTarget;
  if (nav.scrollWidth <= nav.clientWidth || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  event.preventDefault();
  nav.scrollLeft += event.deltaY;
}, { passive: false });
window.addEventListener("resize", () => keepActiveSectionTabInView());
$("#section-tabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-section-tab]");
  if (button) activateSectionTab(button.dataset.sectionTab);
});
// Arrow keys move along the tab row (automatic activation); Home / End jump to the ends.
$("#section-tabs").addEventListener("keydown", (event) => {
  const button = event.target.closest("[data-section-tab]");
  if (!button) return;
  const index = TAB_ROW.indexOf(button.dataset.sectionTab);
  const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TAB_ROW.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  activateSectionTab(TAB_ROW[(next + TAB_ROW.length) % TAB_ROW.length], { focus: true });
});
window.addEventListener("hashchange", () => { const slates = hashOpensSlates(), tab = sectionTabFromHash(); if (tab && tab !== activeSectionTab) activateSectionTab(tab); if (slates) openSlatesFromHash(); });
function hashOpensSlates() { return decodeURIComponent(String(location.hash || "").replace(/^#/, "")).toLowerCase() === "slates"; }
function openSlatesFromHash() { if (talentSlateMode) return; setTalentSlateMode(true); renderTalents(); renderSlates(); saveWorkspaceLocation(); }
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-section-tab-link]");
  if (!link) return;
  event.preventDefault();
  activateSectionTab(link.dataset.sectionTabLink);
});

// Header menus (Import ▾): one open at a time; a menu item or a click outside closes it, Esc
// closes it and returns the focus to its button.
function closeHeaderMenus(except = null) {
  for (const button of document.querySelectorAll("[data-header-menu]")) {
    if (button === except) continue;
    button.setAttribute("aria-expanded", "false");
    const menu = document.getElementById(button.dataset.headerMenu);
    if (menu) menu.hidden = true;
  }
}
document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-header-menu]");
  if (toggle) {
    const menu = document.getElementById(toggle.dataset.headerMenu);
    if (!menu) return;
    const open = menu.hidden;
    closeHeaderMenus(toggle);
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) menu.querySelector('[role="menuitem"],button')?.focus();
    return;
  }
  const menu = event.target.closest(".header-menu");
  if (menu) { if (event.target.closest("button:not(.qol-help)")) closeHeaderMenus(); return; }
  closeHeaderMenus();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const open = [...document.querySelectorAll("[data-header-menu]")].find((button) => button.getAttribute("aria-expanded") === "true");
  if (!open || modalDialogOpen()) return;
  closeHeaderMenus();
  open.focus();
});

// Arrow keys move between a header menu's items (Import ▾, the language menu); Home / End go to the first / last.
document.addEventListener("keydown", (event) => {
  const menu = event.target.closest?.(".site-header .header-menu");
  if (!menu || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const items = [...menu.querySelectorAll('[role^="menuitem"]')];
  const index = items.indexOf(event.target);
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key];
  event.preventDefault();
  items[(next + items.length) % items.length]?.focus();
});
// Language selector (user request 2026-11-24): the choice is remembered per viewer; switching re-renders the open view from the
// cached planner (no recalculation: the calculation never reads the language) and keeps the tab and scroll.
document.addEventListener("click", (event) => {
  const option = event.target.closest("[data-language]");
  if (option) setLanguage(option.dataset.language);
});
onLanguageChange(() => {
  const scrollX = window.scrollX, scrollY = window.scrollY;
  const sidebarScroll = $("#stats-sidebar")?.scrollTop ?? 0;
  applyStaticText();
  const selector = document.querySelector(".site-header .language-selector");
  if (selector) selector.outerHTML = languageSelectorMarkup();
  renderCandidateViewsNow();
  if (activeWorkspaceView !== "builds") renderBuilds();
  markHiddenSectionTabs(); keepActiveSectionTabInView();
  const sidebar = $("#stats-sidebar"); if (sidebar) sidebar.scrollTop = sidebarScroll;
  window.scrollTo(scrollX, scrollY);
  document.querySelector('[data-header-menu="language-menu"]')?.focus();
});

// The Chinese game text table loads lazily (src/i18n.js loadGameText): when it arrives, the open view re-renders the same way.
onGameTextLoaded(() => {
  const scrollX = window.scrollX, scrollY = window.scrollY;
  const sidebarScroll = $("#stats-sidebar")?.scrollTop ?? 0;
  renderCandidateViewsNow();
  if (activeWorkspaceView !== "builds") renderBuilds();
  markHiddenSectionTabs(); keepActiveSectionTabInView();
  const sidebar = $("#stats-sidebar"); if (sidebar) sidebar.scrollTop = sidebarScroll;
  window.scrollTo(scrollX, scrollY);
});

$("#reset-build").addEventListener("click", () => $("#reset-build-confirm").showModal());
$("[data-cancel-reset-build]").addEventListener("click", () => $("#reset-build-confirm").close());
$("[data-confirm-reset-build]").addEventListener("click", () => {
  $("#reset-build-confirm").close();
  const empty=emptyPlannerState();
  applyPlannerState(empty); selectedSkillIndex = 0; persistPlannerState(); renderCandidateViews(); showToast("Build reset to empty");
});
// Export copies the short "TLB4:" code (src/build-code-compact.js compactBuildCode; TLB3 / TLB2 when packing cannot round-trip),
// or the original code when compaction fails. The stored build stays in its own format.
$("#export-build").addEventListener("click", copyBuildCode);
async function copyBuildCode() {
  persistPlannerState();
  const code = encodePlannerState(plannerState);
  try {
    await copyBuildCodeToClipboard(code, { compact: compactBuildCode, clipboard: navigator.clipboard });
    showToast("Build code copied to clipboard");
  } catch { showToast("Clipboard access was unavailable"); }
}
// Import accepts the original code and the compact "TLB4:", "TLB3:" and "TLB2:" codes (src/build-code-compact.js), which expand to the former.
async function importBuildText(text) {
  const code = await expandBuildCode(text);
  persistPlannerState();
  const imported=importBuildCode(code);
  applyPlannerState(loadPlannerState());
  renderCandidateViews();
  $("#import-build-dialog").close();
  activateWorkspaceView("builds",{scroll:false});
  showToast(t("{name} imported and active", { name: toastText(imported.name) }));
}
// Backup (user request 2026-10-29; src/build-file.js): the current build's code, the one Export copies, saved as
// "<build name>.tlb.txt". Import ▾ › Import from file reads such a file back (also any text file holding a build code).
$("#backup-build").addEventListener("click", async () => {
  persistPlannerState();
  const shared = await shareableBuildCode(encodePlannerState(plannerState), compactBuildCode);
  const library = loadBuildLibrary(), active = library.builds.find((build) => build.id === library.activeBuildId);
  try { showToast(`Build saved · ${toastText(downloadTextFile(buildFileName(active?.name || "build"), buildFileText(shared)))}`); }
  catch { showToast("The build file could not be saved"); }
});
$("#import-build-file").addEventListener("click", () => { $("#import-build-file-input").value = ""; $("#import-build-file-input").click(); });
$("#import-build-file-input").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try { await importBuildText(buildCodeFromFileText(await file.text())); }
  catch { showToast("That file does not hold a build code"); }
});
$("#import-build").addEventListener("click", () => $("#import-build-dialog").showModal());
$("[data-cancel-import-build]").addEventListener("click", () => $("#import-build-dialog").close());
$("[data-import-build-code]").addEventListener("click", () => {
  importBuildText($("#import-build-code").value).catch(() => showToast("That build code could not be read"));
});
// Import from game. On open the planner asks its local reader for UE_game.log (scripts/serve.js
// /api/game-log/snapshots, or the desktop bridge); both return only sanitised build dumps (src/game-log-local.js).
// Without it, or when the user asks, the picked log is read in the page. Everything is dropped with the dialog, and an
// import always adds a new library entry.
let gameLogSources=new Map(), gameLogRows=[], gameLogImport=null, gameLogReadToken=0;
const gameLogLocalServer=()=>/^https?:$/.test(location.protocol)&&["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const autoGameLogUnavailable=()=>gameLogLocalServer()||typeof window.tliDesktop?.gameLogSnapshots==="function"
  ?"Automatic lookup needs the planner's local server (node scripts/serve.js) or the desktop app."
  :"Choose your UE_game.log.";
function clearGameLogResults(){ gameLogSources=new Map(); gameLogRows=[]; gameLogImport=null; $("#import-game-log-snapshots").innerHTML=""; $("#import-game-log-summary").innerHTML=""; $("[data-import-game-log-build]").disabled=true; }
function showGameLogPicker(show){ document.querySelectorAll("#import-game-log-dialog .game-log-picker").forEach((node)=>{ node.hidden=!show; }); }
function resetGameLogImport(){ gameLogReadToken+=1; clearGameLogResults(); $("#import-game-log-file").value=""; $("#import-game-log-status").textContent=""; $("#import-game-log-found").hidden=true; $("#import-game-log-found").innerHTML=""; $("#import-game-log-auto-privacy").hidden=true; $("#import-game-log-dialog .game-log-choose").hidden=true; $("#import-game-log-reason").hidden=true; $("#import-game-log-reason").textContent=""; showGameLogPicker(false); }
async function requestGameLogSnapshots(){
  if(typeof window.tliDesktop?.gameLogSnapshots==="function") return window.tliDesktop.gameLogSnapshots();
  // Only the local server (node scripts/serve.js) has the reader; a static host (GitHub Pages) goes straight to the picker.
  if(!gameLogLocalServer()) return null;
  const response=await fetch("api/game-log/snapshots",{cache:"no-store",headers:{Accept:"application/json"}});
  if(!response.ok||!/json/.test(response.headers.get("content-type")||"")) return null;
  return response.json();
}
async function findGameLog(){
  const token=gameLogReadToken;
  $("#import-game-log-status").textContent=t("Looking for UE_game.log…");
  let result=null;
  try { result=await requestGameLogSnapshots(); } catch { result=null; }
  if(token!==gameLogReadToken) return;
  $("#import-game-log-status").textContent="";
  const auto=result?.found&&Array.isArray(result.files)?gameLogAutoSnapshots(result.files):null;
  if(!auto?.rows.length){
    showGameLogPicker(true);
    $("#import-game-log-reason").textContent=result&&result.found===false&&result.reason?result.reason:autoGameLogUnavailable();
    $("#import-game-log-reason").hidden=false;
    return;
  }
  gameLogSources=auto.sources; gameLogRows=auto.rows;
  $("#import-game-log-found").innerHTML=gameLogFoundMarkup(result.files[0]);
  $("#import-game-log-found").hidden=false; $("#import-game-log-auto-privacy").hidden=false;
  $("#import-game-log-dialog .game-log-choose").hidden=false;
  await selectGameLogSnapshot(gameLogRows[0].id);
}
async function selectGameLogSnapshot(id){
  const source=gameLogSources.get(id), token=gameLogReadToken; if(!source) return;
  $("#import-game-log-snapshots").innerHTML=gameLogSnapshotListMarkup(gameLogRows,id);
  try {
    const idMap=await loadGameIdMap();
    if(token!==gameLogReadToken) return;
    gameLogImport=importSnapshot(source.scan,source.dumpId,idMap);
    $("#import-game-log-status").textContent="";
    $("#import-game-log-summary").innerHTML=gameLogSummaryMarkup(gameLogImport.report);
    $("[data-import-game-log-build]").disabled=false;
  } catch { if(token!==gameLogReadToken) return; gameLogImport=null; $("#import-game-log-summary").innerHTML=""; $("[data-import-game-log-build]").disabled=true; $("#import-game-log-status").textContent=t("This snapshot could not be turned into a build."); }
}
$("#import-game-log").addEventListener("click", () => { resetGameLogImport(); $("#import-game-log-dialog").showModal(); findGameLog(); });
$("[data-cancel-import-game-log]").addEventListener("click", () => $("#import-game-log-dialog").close());
$("#import-game-log-dialog").addEventListener("close", resetGameLogImport);
$("[data-game-log-choose-file]").addEventListener("click", () => { $("#import-game-log-dialog .game-log-choose").hidden=true; showGameLogPicker(true); $("#import-game-log-file").focus(); });
$("#import-game-log-file").addEventListener("change", async (event) => {
  const file=event.target.files?.[0], token=++gameLogReadToken;
  clearGameLogResults();
  if(!file){ $("#import-game-log-status").textContent=""; return; }
  $("#import-game-log-found").hidden=true; $("#import-game-log-auto-privacy").hidden=true; $("#import-game-log-reason").hidden=true;
  $("#import-game-log-status").textContent=t("Reading the log…");
  // Read in this browser only (readGameLogFile never throws; its status says which problem it was); nothing is
  // uploaded or stored. A failure after a good read (id map, listing) is the planner's, not the file's.
  const idMapPromise=loadGameIdMap(); idMapPromise.catch(()=>{});
  const read=await readGameLogFile(file);
  if(token!==gameLogReadToken) return;
  if(read.status!=="ok"){ $("#import-game-log-status").innerHTML=gameLogFileStatusMarkup(read,file.name); return; }
  try {
    const idMap=await idMapPromise, scan=read.scan;
    if(token!==gameLogReadToken) return;
    gameLogSources=new Map(scan.dumps.map((dump)=>[dump.id,{scan,dumpId:dump.id}]));
    gameLogRows=listSnapshots(scan,idMap).sort((a,b)=>(a.stamp<b.stamp?1:-1));
    $("#import-game-log-status").innerHTML=gameLogFileStatusMarkup(read,file.name);
    $("#import-game-log-snapshots").innerHTML=gameLogSnapshotListMarkup(gameLogRows);
  } catch(error) { if(token===gameLogReadToken){ clearGameLogResults(); $("#import-game-log-status").innerHTML=gameLogListFailedMarkup(error,file.name); } }
});
$("#import-game-log-snapshots").addEventListener("click", (event) => {
  const choice=event.target.closest("[data-game-log-snapshot]"); if(!choice) return;
  selectGameLogSnapshot(choice.dataset.gameLogSnapshot);
});
$("[data-import-game-log-build]").addEventListener("click", () => {
  if(!gameLogImport) return;
  persistPlannerState();
  const {state,report}=gameLogImport;
  const imported=createBuild({ name:gameLogBuildName(heroById(state.hero.selectedHeroId)?.name,report.source?.stamp), notes:importReportText(report), state, activate:true });
  applyPlannerState(loadPlannerState()); selectedSkillIndex=0;
  renderCandidateViews();
  $("#import-game-log-dialog").close();
  activateWorkspaceView("builds",{scroll:false});
  showToast(t("{name} imported and active", { name: imported.name }));
});
let toastTimer;
// The toast is plain text (textContent): messages carry names as they are, never HTML-escaped (an escaped name showed
// "Vendetta&#39;s Sting"; fixed 2026-10-21). toastText keeps escapeHtml's percentage spacing and null handling, without the entities.
const toastText = (value) => normalizePercentageText(value);
function showToast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = t(message); // fixed messages have a translation; built ones stay English
  $("#toast").classList.add("visible");
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 2200);
}

if(!calculationsPaused)runGuardedRender(render);

const effectLabels = {
  afflictionPerSecond: "Affliction per second", damageOverTimePercent: "Damage over time", movementSpeedPercent: "Movement speed",
  skillAreaPercent: "Skill area", skillEffectDurationPercent: "Skill effect duration", damagePercent: "Damage",
  maxEnergyShieldPercent: "Maximum energy shield", energyShieldChargeSpeedPercent: "Energy shield charge speed",
  reapingRecoverySpeedPercent: "Reaping recovery speed", focusBlessingStacksOnReap: "Focus Blessing stacks on Reap",
  afflictionEffectPercent: "Affliction effect", enemyAllResistanceAtMaxAfflictionPercent: "Enemy all resistance at max Affliction",
  reapingDurationPercent: "Reaping duration", startsEnergyShieldChargeOnReap: "Starts energy shield charge on Reap",
  intervalSeconds: "Interval", chanceToGainBlurOnReapPercent: "Chance to gain Blur on Reap", maxLifePercent: "Maximum life",
  firePenetrationAgainstIgnitedPercent: "Fire penetration against Ignited enemies", inflictsFireInfiltrationAgainstIgnited: "Inflicts Fire Infiltration",
  igniteChanceAgainstNotIgnitedPercent: "Ignite chance against enemies not Ignited", igniteChancePercent: "Ignite chance",
  fireDamageOverTimePercent: "Fire damage over time", baseIgniteDamage: "Base Ignite damage", additionalIgniteStacks: "Additional Ignite stacks",
  attackAndCastSpeedPercent: "Attack and cast speed", allSkillLevels: "All skill levels", gainsBlurWhenEnergyShieldStartsCharging: "Gain Blur when shield starts charging",
  blurEffectPercent: "Blur effect", movementSpeedWhileBlurPercent: "Movement speed while Blur is active",
  movementSpeedCannotFallBelowBaseWhileBlur: "Movement speed cannot fall below base", sealedManaCompensationPercent: "Sealed mana compensation"
  ,blockRatioPercent: "Block Ratio"
};
const effectLabel = (key) => effectLabels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const formatEffect = (key, value) => {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (key.endsWith("Percent")) return `${value > 0 ? "+" : ""}${value}%`;
  if (key.endsWith("Seconds")) return `${value} s`;
  return `${value > 0 ? "+" : ""}${value}`;
};
const nodeTitle = (node) => {
  if (node.replacedBy) return node.replacedBy;
  // A Prophecy of Revelation replacement (talents carry no name): its type, as an uncaptured node's title.
  if (node.prophecyOfRevelation) return `${titleCase(node.type || "micro")} Talent`;
  const effects = node.effectsPerRank || node.effects || {};
  return effectLabel(Object.keys(effects)[0] || "Talent node");
};
const nodeIcon = (node) => {
  const keys = Object.keys(node.effectsPerRank || node.effects || {});
  if (node.replacedBy) return "◆";
  if (keys.some((key) => /shield|life|defense/i.test(key))) return "⬡";
  if (keys.some((key) => /speed|duration|reaping/i.test(key))) return "⌛";
  if (keys.some((key) => /affliction|ignite|damage|fire/i.test(key))) return "✦";
  return "◇";
};

function currentTalentPanel() {
  return allTalentPanelsSs13.find((panel) => panel.name === activeTalentPanel);
}

function setTalentSlateMode(enabled) {
  talentSlateMode=enabled;
  const talentView=$("#talents-view"),talentLayout=talentView.querySelector(":scope > .talent-layout");
  const slateLayout=document.querySelector(".slate-layout");
  const treePanel=talentLayout.querySelector(".talent-tree-panel");
  if(enabled&&!talentView.classList.contains("showing-slates")){
    const height=Math.max(650,Math.ceil(toPagePx(talentLayout.getBoundingClientRect().height)));
    talentLayout.style.setProperty("--slate-panel-height",`${height}px`);
  }
  talentView.classList.toggle("showing-slates",enabled);
  if(enabled){ treePanel.hidden=true; if(slateLayout.parentElement!==talentLayout) talentLayout.append(slateLayout); }
  else { talentLayout.style.removeProperty("--slate-panel-height"); treePanel.hidden=false; const slateView=$("#slates-view"); if(slateLayout.parentElement!==slateView) slateView.insertBefore(slateLayout,slateView.querySelector(".slate-audit")); }
}

function activeTalentLayouts() {
  const layouts={...professionTreeLayoutsAllSs13};
  for(const [name,id] of Object.entries(plannerState.talents.installedPrisms||{})) {
    const graph=layouts[name],coordinate=plannerState.talents.installedPrismNodes?.[name];
    const prism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===id);
    if(!graph||!coordinate||!prism)continue;
    layouts[name]={...graph,nodes:prismTalentNodes(graph.nodes,prism,coordinate)};
  }
  return layouts;
}

function talentDisplayNodes(panel = currentTalentPanel()) {
  const allocated = new Map(panel.allocatedNodes.map((node) => [node.coordinate.join(","), node]));
  const nodes=professionTreeLayoutsAllSs13[panel.name].nodes.map((layoutNode) => {
    const captured = allocated.get(layoutNode.coordinate.join(","));
    return captured ? { ...layoutNode, ...captured, captured: true } : { ...layoutNode, placeholder: true };
  });
  const prism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel.name]);
  const coordinate=plannerState.talents.installedPrismNodes?.[panel.name];
  // Thea's Prophecy of Revelation (design decided 2026-11-03): on the 4th selected tree, while the trait is active (the planner's own
  // flag), a replaced node shows its replacement's text in the tree and tooltip; its captured effect map is the original's, so it goes.
  let prophecy=false; try { prophecy=Boolean(currentPlanner()?.prophecyOfRevelation); } catch { prophecy=false; }
  const replaced=withProphecyReplacements(nodes,panel.name,(plannerState.talents.selectedTrees||[]).indexOf(panel.name),prophecy).map((node)=>{ if(!node.prophecyOfRevelation)return node; const { effects:_effects, effectsPerRank:_perRank, ...rest }=node; return rest; });
  return prismTalentNodes(replaced,prism,coordinate);
}

function renderTalents() {
  renderHeroTraitTree();
  renderHeroPanel();
  const panels = allTalentPanelsSs13;
  const panel = currentTalentPanel();
  const displayNodes = talentDisplayNodes(panel);
  const rankFor = (node) => talentRanks.get(`${panel.name}:${node.coordinate}`) || 0;
  const rankObject = Object.fromEntries(talentRanks);
  const layouts=activeTalentLayouts();
  const pointTotals = talentPointTotals(layouts, rankObject);
  const panelPoints = pointTotals.panels[panel.name];
  const totalPoints = pointTotals.total;
  const installedPrism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel.name]);
  const hasInstalledPrism=Boolean(installedPrism);
  const installedPrismCoordinate=plannerState.talents.installedPrismNodes?.[panel.name];
  const placingPrism=pendingPrismPlacement?.panel===panel.name;
  const nativeTalentCoordinates=new Set(professionTreeLayoutsAllSs13[panel.name].nodes.map((node)=>node.coordinate.join(",")));
  $("#talent-total").textContent = `${totalPoints}/${MAX_TALENT_POINTS}`;
  $("#talent-total").classList.toggle("warning", totalPoints >= MAX_TALENT_POINTS);
  const noTreeSelected=!plannerState.talents.selectedTrees?.[activeTalentSlot]; $("#talent-board-name").textContent = noTreeSelected ? "" : displayGameText("talent",panel.name);
  const boardPoints = document.querySelector("#talent-board-points"); if (boardPoints) boardPoints.textContent = `${panelPoints} panel · ${totalPoints}/${MAX_TALENT_POINTS} total`; /* not shown since 2026-10-30 */
  $("#talent-board-kind").textContent = t(hasInstalledPrism ? "Advanced panel · Prism override" : "Talent panel");
  const selectedTrees=plannerState.talents.selectedTrees;
  const activePanelSlot=selectedTrees.indexOf(panel.name);
  const prismButton=$("[data-install-prism]");
  if(prismButton) prismButton.hidden=activePanelSlot<=0;
  $("#prism-placement-prompt").hidden=!placingPrism;
  if(placingPrism)$("#prism-placement-name").textContent=prismDisplayName((plannerState.talents.prismInventory||[]).find((item)=>item.id===pendingPrismPlacement.id));
  $(".talent-board-heading").className=`talent-board-heading ${noTreeSelected ? "" : talentFamilyClass(panel.name)}`;
  const slateGridIcon = `<span class="talent-slate-emblem" aria-hidden="true"><svg viewBox="0 0 64 64"><g>${[[24,4],[34,4],[14,14],[24,14],[34,14],[44,14],[4,24],[14,24],[24,24],[34,24],[44,24],[54,24],[4,34],[14,34],[24,34],[34,34],[44,34],[54,34],[14,44],[24,44],[34,44],[44,44],[24,54],[34,54]].map(([x,y])=>`<rect x="${x}" y="${y}" width="8" height="8" rx="1"/>`).join("")}</g></svg></span>`;
  $("#talent-board-tabs").innerHTML = `<p class="eyebrow"><span>${t("Talent trees")}</span></p>${[0,1,2,3].map((slot) => { const name=selectedTrees[slot]; const item=allProfessionTalentCatalogueSs13[name]; const disabled=slot>0 && !selectedTrees[slot-1]; return `<button type="button" class="talent-tree-slot ${talentFamilyClass(name)} ${!talentSlateMode&&name===panel.name ? "active" : ""} ${!name ? "empty" : ""}" data-talent-slot="${slot}" ${disabled ? "disabled" : ""}>${name ? artwork(tliArt.talentPanels[name] || item?.emblem,name,"talent-panel-art") : '<span class="empty-tree-art">+</span>'}<span><strong>${name ? gameName("talent",name) : t(disabled ? "Select previous" : "Click to select")}</strong>${name ? `<em>${t("{points} pts", { points: pointTotals.panels[name] })}</em>` : ""}</span></button>`; }).join("")}<button type="button" class="talent-divinity-link ${talentSlateMode ? "active" : ""}" data-talent-slates>${slateGridIcon}<strong>${t("Slates")}</strong></button><div class="talent-slot-total"><small>${t("Total points")}</small><strong>${totalPoints} / ${MAX_TALENT_POINTS}</strong></div>`;
  const pickerOptions = talentOptionsForSlot(activeTalentSlot,selectedTrees);
  $("#talent-picker-title").textContent = activeTalentSlot===0 ? "Select a God tree" : activeTalentSlot===1 ? `Select a ${selectedTrees[0] || "God"} class tree` : `Select talent tree ${activeTalentSlot+1}`;
  $("#talent-panel-picker-grid").innerHTML = pickerOptions.map((name) => { const item=allProfessionTalentCatalogueSs13[name]; return `<button type="button" class="talent-picker-card ${talentFamilyClass(name)} ${selectedTrees[activeTalentSlot]===name ? "selected" : ""} ${activeTalentSlot===0 ? "god-tree" : "class-tree"}" data-select-panel="${escapeHtml(name)}" aria-pressed="${selectedTrees[activeTalentSlot]===name}">${artwork(tliArt.talentPanels[name] || item.emblem,name,"talent-picker-art")}<span>${activeTalentSlot===0 ? "God tree" : "Class tree"}</span><strong>${gameName("talent",name)}</strong><small>${pointTotals.panels[name]} points</small></button>`; }).join("");

  const coreEntries=prismReplacesCore(installedPrism)?[{name:installedPrism.base,effects:{"Base affix":prismBaseEffect(installedPrism.type,installedPrism.base,installedPrism.legendaryAffix,installedPrism.baseAffix)},prism:true}]:panel.coreTalents;
  if (prismReplacesCore(installedPrism)) {
    const core=coreEntries[0]; const details=Object.values(core.effects || {}).join(" · ");
    $("#core-talents").innerHTML=`<article class="core-talent prism">${artwork(prismIcon(installedPrism),core.name,"core-art")}<div><span>${t("Prism override")}</span><strong>${gameName("core",core.name)}</strong><small>${modifierTextMarkup(details)}</small></div></article>`;
  } else {
    const thresholds=[...new Set(coreEntries.map((core)=>core.unlockPoints))].sort((a,b)=>a-b);
    $("#core-talents").innerHTML=thresholds.map((threshold)=>{ const selectedName=plannerState.talents.coreSelections[`${panel.name}:${threshold}`]; const core=coreEntries.find((item)=>item.name===selectedName); const locked=panelPoints<threshold; return `<button type="button" class="core-talent core-selector ${core ? "selected" : ""} ${locked ? "locked" : ""}" data-core-slot="${threshold}">${core ? artwork(tliArt.coreTalents[core.name] || core.icon,core.name,"core-art") : '<span class="empty-core-art">+</span>'}<div><span>${t("{threshold} point core", { threshold })}${locked ? ` · ${t("locked")}` : ""}</span><strong>${core?gameName("core",core.name):t("Select core talent")}</strong><small>${core?gameLineHtml("core",core.description):t("Choose one available core talent")}</small></div></button>`; }).join("");
    if (installedPrism?.type === "ethereal") $("#core-talents").insertAdjacentHTML("beforeend",`<article class="core-talent prism">${artwork(prismIcon(installedPrism),installedPrism.base,"core-art")}<div><span>${t("Separate prism effect")}</span><strong>${gameName("core",installedPrism.base)}</strong><small>${modifierTextMarkup(prismBaseEffect(installedPrism.type,installedPrism.base,installedPrism.legendaryAffix,installedPrism.baseAffix))}</small></div></article>`);
  }

  const graph = layouts[panel.name];
  const trimConnection=([x1,y1,x2,y2])=>{
    const start={x:x1+.5,y:y1+.5}, end={x:x2+.5,y:y2+.5}, dx=end.x-start.x, dy=end.y-start.y;
    const distance=Math.sqrt((dx/.18)**2+(dy/.31)**2), inset=distance?1/distance:0;
    return {x1:start.x+dx*inset,y1:start.y+dy*inset,x2:end.x-dx*inset,y2:end.y-dy*inset};
  };
  const prerequisiteFreeCoordinates=inverseImageReflectedCoordinates(installedPrism,installedPrismCoordinate);
  const connections = '<svg class="talent-connections" viewBox="0 0 7 5" preserveAspectRatio="none" aria-hidden="true">' + graph.edges.filter(([x1,y1,x2,y2])=>!prerequisiteFreeCoordinates.has(`${x1},${y1}`)&&!prerequisiteFreeCoordinates.has(`${x2},${y2}`)).map((edge) => { const [x1,y1,x2,y2]=edge, trimmed=trimConnection(edge); const left = x1 <= x2 ? [x1,y1] : [x2,y2]; const right = x1 <= x2 ? [x2,y2] : [x1,y1]; const leftRank = (talentRanks.get(`${panel.name}:${left}`) || 0) || (hasInstalledPrism&&left.join(",")===installedPrismCoordinate); const rightRank = (talentRanks.get(`${panel.name}:${right}`) || 0) || (hasInstalledPrism&&right.join(",")===installedPrismCoordinate); const state = leftRank && rightRank ? "active" : leftRank ? "reachable" : "locked"; return '<line class="' + state + '" x1="' + trimmed.x1 + '" y1="' + trimmed.y1 + '" x2="' + trimmed.x2 + '" y2="' + trimmed.y2 + '"></line>'; }).join("") + "</svg>";
  const prismBounds=installedPrism&&installedPrismCoordinate?prismAreaBounds(installedPrism,installedPrismCoordinate):null;
  const reflectedBounds=inverseImageReflectedBounds(installedPrism,installedPrismCoordinate);
  const prismAreaBox=prismBounds?`<div class="prism-area-box" style="grid-column:${prismBounds.left+1}/span ${prismBounds.width};grid-row:${prismBounds.top+1}/span ${prismBounds.height}" aria-hidden="true"></div>${reflectedBounds?`<div class="prism-area-box inverse-reflected-area" style="grid-column:${reflectedBounds.left+1}/span ${reflectedBounds.width};grid-row:${reflectedBounds.top+1}/span ${reflectedBounds.height}" aria-hidden="true"></div>`:""}`:"";
  $("#talent-stage").innerHTML = connections + prismAreaBox + displayNodes.map((node) => {
    const rank = rankFor(node); const max = node.maxRank || (node.effectsPerRank ? 3 : 1); const coordinate = node.coordinate.join(",");
    const symbol = node.placeholder ? (node.type === "legendary" ? "✧" : node.type === "medium" ? "◇" : "·") : nodeIcon(node);
    const isPrismNode=hasInstalledPrism&&coordinate===installedPrismCoordinate;
    const isAffected=installedPrism?.type==="inverse"?prerequisiteFreeCoordinates.has(coordinate)&&!isPrismNode:prismBounds&&!isPrismNode&&node.coordinate[0]>=prismBounds.left&&node.coordinate[0]<prismBounds.left+prismBounds.width&&node.coordinate[1]>=prismBounds.top&&node.coordinate[1]<prismBounds.top+prismBounds.height;
    const prismGlow=Boolean(isAffected)&&prismAffectsNode(installedPrism,node.type);
    const icon = tliArt.talents[panel.name]?.[node.reflectedFrom||coordinate] || node.icon;
    const availability = canAllocateTalent({ panel:panel.name,node,graph,layouts,ranks:rankObject,prismCoordinate:hasInstalledPrism?installedPrismCoordinate:null,prerequisiteFreeCoordinates });
    const label = (node.placeholder ? "Unallocated " + node.type + " talent" : nodeTitle(node)) + (node.prophecyOfRevelation ? ": " + gameLineHtml("talent",node.description || "") + " (replaced by Prophecy of Revelation)" : "");
    const nodeStyle='--column:' + (node.coordinate[0] + 1) + ';--row:' + (node.coordinate[1] + 1);
    const talentButton='<button type="button" role="gridcell" class="talent-node ' + (rank ? "allocated " : "") + (node.placeholder && !rank ? "available " : "") + (!rank && !availability.allowed ? "locked " : "") + (node.type === "legendary" ? "legendary-node " : "") + (isAffected ? "prism-affected-node " : "") + (prismGlow ? "prism-affected " : "") + (node.reflectedFrom ? "inverse-reflected-node " : "") + (placingPrism&&nativeTalentCoordinates.has(coordinate) ? "prism-placement-target " : "") + (isPrismNode ? "prism-covered-node " : "") + '" style="' + nodeStyle + '" data-coordinate="' + coordinate + '" data-node-type="' + (node.type || "captured") + '" aria-label="' + label + ", rank " + rank + " of " + max + (availability.allowed ? '' : ', ' + availability.reason) + (isAffected?", within Inverse Image reflected area":"") + '">' + (icon ? '<img class="talent-node-art" src="' + icon + '" alt="">' : '<span class="node-symbol">' + symbol + '</span>') + '<span class="node-rank">' + rank + "/" + max + "</span></button>";
    if(!isPrismNode)return talentButton;
    return talentButton+'<button type="button" class="talent-node prism-node installed-prism-node" style="' + nodeStyle + '" data-coordinate="' + coordinate + '" data-node-type="' + (node.type || "captured") + '" aria-label="' + escapeHtml(prismDisplayName(installedPrism)) + ' installed here">' + (prismIcon(installedPrism) ? '<img class="talent-node-art" src="' + prismIcon(installedPrism) + '" alt="">' : '<span class="node-symbol">✦</span>') + '</button>';
  }).join("");
  const blockRatio=Number(installedPrism?.rareAffix?.match(/^All Legendary Medium Talent within the area also gain: \+(\d+)% Block Ratio$/)?.[1]||0);
  const activeLegendaryCount=prismBounds?displayNodes.filter((node)=>node.type==="legendary"&&node.coordinate.join(",")!==installedPrismCoordinate&&node.coordinate[0]>=prismBounds.left&&node.coordinate[0]<prismBounds.left+prismBounds.width&&node.coordinate[1]>=prismBounds.top&&node.coordinate[1]<prismBounds.top+prismBounds.height&&rankFor(node)>0).length:0;
  const prismAudit = blockRatio ? `<div class="audit-row prism-audit"><span><strong>${escapeHtml(prismDisplayName(installedPrism))} area bonus</strong><small>${prismArea(installedPrism)} area · ${activeLegendaryCount} allocated Legendary Medium Talents</small></span><span>+${blockRatio}% × ${activeLegendaryCount} = <strong>+${blockRatio*activeLegendaryCount}% Block Ratio</strong></span></div>` : "";
  const impact = currentTalentSlateImpact();
  const changedTalentEffects = Object.entries(impact.talentDelta).filter(([,value]) => value !== 0);
  const candidateSummary = `<div class="candidate-effect-summary"><article><span>${t("Talent/slate damage multiplier")}</span><strong>×${impact.factors.damageMultiplier}</strong></article><article><span>${t("Sealed Mana Compensation")}</span><strong>+${impact.sealedManaCompensationPercent}%</strong></article><article><span>${t("Disintegrate additional stacks")}</span><strong>${impact.disintegrate.candidateAdditionalStacks}</strong></article></div>${changedTalentEffects.length ? `<div class="candidate-delta-list">${changedTalentEffects.map(([key,value]) => `<span>${effectLabel(key)} <strong>${formatEffect(key,value)}</strong></span>`).join("")}</div>` : `<p class="muted">${t("Talent ranks match the captured baseline.")}</p>`}`;
  $("#talent-audit").innerHTML = `${candidateSummary}<div class="audit-grid">${prismAudit}${displayNodes.filter((node) => rankFor(node) > 0 && node.coordinate.join(",")!==installedPrismCoordinate).map((node) => `<div class="audit-row"><span><strong>${nodeTitle(node)}</strong><small>Coordinate ${node.coordinate.join(" · ")} · Rank ${rankFor(node)}${node.reflectedFrom?` · Reflected from ${node.reflectedFrom}`:""}</small></span><span>${effectSummary(node, rankFor(node),node.reflectedFrom?inverseImageEffectMultiplier(installedPrism,node.type):1)}</span></div>`).join("")}</div>`;
  setTalentSlateMode(talentSlateMode);
}

function prismName(item){return item.type==="inverse"?"Inverse Image":`Ethereal Prism: ${item.base}`;}
// The shown prism name: the base (a core talent) in the game's own text; "Ethereal Prism" / "Inverse Image" have no game row.
function prismDisplayName(item){const english=prismName(item), whole=displayGameText("prism",english); if(whole!==english)return whole; return item.type==="inverse"?"Inverse Image":`Ethereal Prism: ${displayGameText("core",item.base)}`;}
function prismIcon(item){return item.type==="ethereal"?etherealPrismIcons[item.base]||"":"./src/assets/tli/ui-s12-lengjing-golden01.webp";}
function prismAffixSections(item,showCoverage=false){
  const badge=(kind)=>showCoverage?coverageBadge(prismAffixCoverage(item,kind),prismAffixCoverageReason(item,kind)):"";
  // Every prism line goes through the shared keyword markup (core names such as "… with Fiery Fantasy" and other keywords; Alt
  // lists their effects). In the tooltip a keyword's effect lines take the affix's own badge (core descriptions stay unbadged).
  const text=(line,kind)=>modifierTextMarkup(line,showCoverage?()=>prismAffixCoverage(item,kind):null);
  if(item.type==="inverse")return `<section class="prism-affix-section base"><h4>${t("Prism Exclusive Effect")}</h4><p>${text(prismBaseEffect(item.type,item.base),"base")} ${badge("base")}</p></section><section class="prism-affix-section inverse-fixed"><h4>${t("Fixed Affixes")}</h4>${Object.entries(inverseImageRolls).map(([kind,range])=>{const value=inverseImageRoll(item,kind);return `<p>${escapeHtml(range.label)}: <strong class="${inverseRollSign(value)}">${value}</strong> ${badge(kind)}</p>`;}).join("")}</section>`;
  return `<section class="prism-affix-section base"><h4>${t("Base Affix")}</h4><p>${text(prismBaseEffect(item.type,item.base,item.legendaryAffix,item.baseAffix),"base")} ${badge("base")}</p></section>${[["radiusAffix","Radius Affix"],["rareAffix","Rare Affix"],["legendaryAffix","Legendary Affix"]].filter(([key])=>item[key]&&(key!=="legendaryAffix"||prismSupportsLegendaryAffix(item))).map(([key,label])=>`<section class="prism-affix-section ${key}"><h4>${label}</h4><p>${text(item[key],key)} ${badge(key)}</p></section>`).join("")}`;
}
function prismTooltipHtml(item){
  const icon=prismIcon(item);
  return `<div class="prism-tooltip-head">${icon?`<img src="${icon}" alt="">`:""}<strong>${escapeHtml(prismDisplayName(item))}</strong><small>${item.type==="inverse"?"Inverse Image":"Ethereal Prism"}</small></div><div class="prism-tooltip-body"><p class="prism-effect-area">Effect Area: <strong>${prismArea(item)}</strong> ${coverageBadge("Planner only")}</p>${prismAffixSections(item,true)}</div><footer>${t("Click to change · Right-click to remove")}</footer>`;
}
function renderPrismInventory(){
  const slot=activePrismTreeSlot+1,panel=plannerState.talents.selectedTrees[activePrismTreeSlot],items=plannerState.talents.prismInventory||[],installed=plannerState.talents.installedPrisms||{};
  $("#prism-inventory-title").textContent=t("Install Prism - Tree Slot {slot}", { slot });
  $("#prism-inventory-list").innerHTML=items.length?`<div class="prism-inventory-items">${items.map((item)=>{const usedAt=Object.entries(installed).find(([,id])=>id===item.id)?.[0];return `<article class="prism-inventory-item"><div class="prism-inventory-summary"><span class="prism-item-icon">${prismIcon(item)?`<img src="${prismIcon(item)}" alt="">`:"✦"}</span><span class="prism-inventory-details"><strong>${escapeHtml(prismDisplayName(item))}</strong><small>${item.type==="inverse"?"Inverse Image":"Ethereal Prism"} · ${prismArea(item)} area${usedAt?` · Installed in ${escapeHtml(usedAt)}`:""}</small></span></div><button type="button" class="prism-action prism-action-edit" data-edit-crafted-prism="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(prismDisplayName(item))}">${t("Edit")}</button><button type="button" class="prism-action prism-action-install" data-install-crafted-prism="${escapeHtml(item.id)}" ${usedAt&&usedAt!==panel?"disabled":""}>${usedAt===panel?"Equipped":"Install"}</button><button type="button" class="prism-action prism-action-delete" data-delete-crafted-prism="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(prismDisplayName(item))}">×</button></article>`;}).join("")}</div>${installed[panel]?`<button type="button" class="prism-unequip" data-unequip-prism>${t("Unequip current Prism")}</button>`:""}`:'<div class="prism-inventory-empty"><span>No prisms crafted yet</span><button type="button" data-open-prism-crafter>Craft First Prism</button></div>';
}
function openPrismInventory(){
  activePrismTreeSlot=plannerState.talents.selectedTrees.indexOf(activeTalentPanel);
  if(activePrismTreeSlot<=0)return;
  renderPrismInventory();$("#prism-inventory-dialog").showModal();
}
function inverseRollSign(value){return value<0?"negative":value>0?"positive":"zero";}
function inverseRollStyle(range,value){
  const width=range.max-range.min;
  const zero=100*(0-range.min)/width;
  const current=100*(value-range.min)/width;
  return `--inverse-start:${Math.min(zero,current)}%;--inverse-end:${Math.max(zero,current)}%`;
}
function inverseImageControl(kind,range){
  const value=inverseImageRoll(prismDraft,kind);
  return `<div class="inverse-roll ${inverseRollSign(value)}" style="${inverseRollStyle(range,value)}"><label for="inverse-${kind}">${escapeHtml(range.label)}</label><input id="inverse-${kind}" type="number" min="${range.min}" max="${range.max}" step="1" value="${value}" data-inverse-roll="${kind}" data-inverse-input aria-label="${escapeHtml(range.label)}"><input type="range" min="${range.min}" max="${range.max}" step="1" value="${value}" data-inverse-roll="${kind}" data-inverse-slider aria-label="${escapeHtml(range.label)} slider"><small><span>${range.min}</span><span>${range.max}</span></small></div>`;
}
function renderPrismCrafterPreview(){
  const draft=prismDraft,name=draft.base?prismDisplayName(draft):"",icon=prismIcon(draft);
  $("#prism-crafter-preview").innerHTML=draft.base?`<div class="prism-preview-card ${draft.type==="inverse"?"inverse-preview":""}"><span class="prism-preview-icon">${icon?`<img src="${icon}" alt="">`:"✦"}</span><h3>${gameName("prism",name)}</h3><small>${draft.type==="inverse"?"INVERSE IMAGE":"ETHEREAL PRISM"}</small><div><p class="prism-effect-area">Effect Area: <strong>${prismArea(draft)}</strong></p>${prismAffixSections(draft)}</div></div>`:'<div class="prism-preview-empty">Select options to preview item</div>';
}
// The prism crafter on the gear item card's layout (user request 2026-12-04, "do the prism crafter too"): a strip on top (Inverse Image
// and the 24 Ethereal Prism bases as picture tiles), the prism card on the left (its art, name and Effect Area, the base effect, then its
// rows: Haze's Base Affix, the Radius / Rare / Legendary slots; for an Inverse Image the three Mod Values with typed boxes) and the side
// panel on the right, always shown, listing the selected row's pool (or, for a Mod Value, its slider). prismDraft stays the state and every
// pick goes through the old form's own writes (setPrismDraftBase, `${kind}Affix`, inverseRolls), so Craft and Save build the prism the
// old form built. The tick rules are the slate crafter's (src/slate-craft-panel.js, each row its own pool); the selected row and the
// panel's search are UI state, never on prismDraft.
let prismCraftRow=null, prismCraftQuery="", prismPanelEntries=[], prismPanelTab=null, prismPanelTabFor=null;
// The Rare and Legendary lists in tabs by the node tier each line targets (user request 2026-12-04; src/prism-crafting.js
// prismAffixTargetTier, the calculation's match): a tab with no rows is not shown; a row opens on its current affix's tab, else Micro.
// The search keeps its text across tabs and filters the tab shown.
function prismPanelTabs(row,draft){
  if(!row||(row.kind!=="rare"&&row.kind!=="legendary"))return null;
  const byTier=new Map(PRISM_AFFIX_TIER_TABS.map(([key])=>[key,[]]));
  for(const affix of row.accepts)byTier.get(prismAffixTargetTier(row.kind,affix)).push(affix);
  const tabs=PRISM_AFFIX_TIER_TABS.filter(([key])=>byTier.get(key).length);
  const owner=`${row.key}|${draft.base}`;
  if(prismPanelTabFor!==owner||!tabs.some(([key])=>key===prismPanelTab)){ prismPanelTabFor=owner; const own=row.value?prismAffixTargetTier(row.kind,row.value):null; prismPanelTab=tabs.some(([key])=>key===own)?own:tabs.some(([key])=>key==="micro")?"micro":tabs[0]?.[0]??null; }
  return {tabs,active:prismPanelTab,affixes:byTier.get(prismPanelTab)||[]};
}
const PRISM_ROW_LABELS={base:"Base Affix",radius:"Radius Affix",rare:"Rare Affix",legendary:"Legendary Affix"};
const PRISM_ROW_EMPTY={base:"+ Add base affix",radius:"+ Add radius affix",rare:"+ Add rare affix",legendary:"+ Add legendary affix"};
function newPrismDraft(type){ const inverse=type==="inverse"; return {type,base:inverse?"Inverse Image":"",radiusAffix:"",rareAffix:"",legendaryAffix:"",...(inverse?{inverseRolls:{micro:-100,medium:-100,legendary:-100}}:{})}; }
// The base select's write (an affix the new base cannot roll is cleared; Haze keeps its Base Affix).
function setPrismDraftBase(value){ prismDraft.base=value; if(!prismRareAffixesForBase(prismDraft.base).includes(prismDraft.rareAffix))prismDraft.rareAffix=""; if(!prismLegendaryAffixesForBase(prismDraft.base).includes(prismDraft.legendaryAffix))prismDraft.legendaryAffix=""; prismDraft.baseAffix=prismDraftBaseAffix(prismDraft); }
function prismAffixPool(kind,draft=prismDraft){ return kind==="base"?prismHazeBaseAffixes:kind==="rare"?prismRareAffixesForBase(draft.base):kind==="legendary"?prismLegendaryAffixesForBase(draft.base):prismAffixes[kind]||[]; }
// The old select's option label (Haze's "; " as " / ", the Fortitude lines' stack count up front).
function prismAffixOptionLabel(kind,affix){ return kind==="base"?affix.replaceAll("; "," / "):kind==="legendary"&&affix.includes("Gains a stack of Fortitude")?`Fortitude — ${affix.match(/Owns (\d+) additional/)?.[1]||"?"} additional stack(s) — ${affix}`:affix; }
// A Rare row's scale chip: Phantasmagoria (level 3) rolls the ×1.75 values, every other base the ordinary ones (src/prism-crafting.js).
const prismScaleChip=(kind,draft)=>kind==="rare"?`<b class="prism-scale-chip${prismLevel(draft.base)===3?" amplified":""}">${prismLevel(draft.base)===3?"×1.75":"×1"}</b>`:`<i class="craft-card-chip-space" aria-hidden="true"></i>`;
function prismCraftRows(draft=prismDraft){
  if(draft.type==="inverse")return Object.entries(inverseImageRolls).map(([kind,range])=>({key:kind,kind:"roll",value:inverseImageRoll(draft,kind),filled:true,removable:false,label:range.label}));
  if(!draft.base)return [];
  const kinds=[...(draft.base==="Haze"?["base"]:[]),"radius","rare",...(prismSupportsLegendaryAffix(draft)?["legendary"]:[])];
  return kinds.map((kind)=>({key:kind,kind,value:draft[`${kind}Affix`]||"",filled:Boolean(draft[`${kind}Affix`]),accepts:prismAffixPool(kind,draft),label:t(PRISM_ROW_LABELS[kind])}));
}
function prismCardValueInput(row){ const range=inverseImageRolls[row.key]; return `<input type="number" class="craft-card-value-input prism-card-value ${inverseRollSign(row.value)}" inputmode="numeric" data-prism-card-value="${row.key}" data-min="${range.min}" data-max="${range.max}" data-committed="${row.value}" value="${row.value}" step="1" aria-label="${escapeHtml(range.label)}">`; }
function prismCardRowMarkup(row,selected,draft){
  const summary=row.kind==="roll"?`<i class="craft-card-chip-space" aria-hidden="true"></i><span class="craft-card-text">${escapeHtml(row.label)} <small class="prism-roll-range">(${inverseImageRolls[row.key].min} – ${inverseImageRolls[row.key].max})</small></span>`
    :row.filled?`${prismScaleChip(row.kind,draft)}<span class="craft-card-text">${modifierTextMarkup(prismAffixOptionLabel(row.kind,row.value))}</span>`
    :`<span class="craft-card-empty">${escapeHtml(t(PRISM_ROW_EMPTY[row.kind]))}</span>`;
  return `<div class="craft-card-row${selected?" open":""}" data-card-row="${row.key}"><div class="craft-card-row-head"><button type="button" class="craft-card-row-button" data-prism-row="${row.key}" aria-pressed="${selected}" aria-label="${escapeHtml(row.label)}"${row.filled&&row.removable!==false?` title="${escapeHtml(t("Right-click to remove"))}"`:""}><span class="craft-card-row-summary">${summary}</span></button><span class="craft-card-values">${row.kind==="roll"?prismCardValueInput(row):""}</span></div></div>`;
}
function prismPanelMarkup(row,draft){
  const tabbed=prismPanelTabs(row,draft);
  prismPanelEntries=row&&row.kind!=="roll"?(tabbed?tabbed.affixes:row.accepts).map((affix)=>({value:affix,label:prismAffixOptionLabel(row.kind,affix)})):[];
  const tabs=tabbed?`<div class="craft-affix-panel-tabs" role="tablist">${tabbed.tabs.map(([key,label])=>`<button type="button" role="tab" class="craft-affix-panel-tab" data-prism-panel-tab="${key}" aria-selected="${key===tabbed.active}">${t(label)}</button>`).join("")}</div>`:"";
  const list=prismPanelEntries.map((option,index)=>{ const checked=row.value===option.value; return `<button type="button" class="craft-affix-option${checked?" checked":""}" data-prism-panel-option="${index}" data-search-text="${escapeHtml(`${option.label} ${displayGameLine("prism",option.label)}`)}" aria-pressed="${checked}"><span class="craft-affix-option-text">${modifierTextMarkup(option.label)}</span>${prismScaleChip(row.kind,draft)}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`; }).join("");
  const roll=row?.kind==="roll", removable=row?.filled&&row.removable!==false;
  const none=!row?`<p class="craft-affix-panel-none">${escapeHtml(t("Choose a prism above."))}</p>`:"";
  return `<aside class="craft-affix-panel prism-affix-panel" data-prism-panel data-slot-empty="${!row?.filled}" data-no-list="${roll}" aria-label="${escapeHtml(t("Possible Affixes"))}">${tabs}<label class="craft-affix-panel-search"><span aria-hidden="true">⌕</span><input type="search" data-affix-panel-search tabindex="-1" value="${escapeHtml(prismCraftQuery)}" placeholder="${escapeHtml(t("Search affixes…"))}" aria-label="${escapeHtml(t("Search affixes…"))}" autocomplete="off" spellcheck="false"></label><div class="craft-affix-panel-head"><span>${t("Possible Affixes")}</span><small>${row&&!roll?prismPanelEntries.length:""}</small></div><div class="craft-affix-panel-list" data-affix-panel-list>${none}${list}</div><p class="craft-affix-panel-none" data-affix-panel-nomatch hidden>${t("No matching affixes")}</p><section class="craft-affix-panel-slot">${row?`<h4>${escapeHtml(t("Selected slot: {slot}",{slot:row.label}))}</h4>`:""}${roll?`<div class="inverse-rolls prism-panel-roll">${inverseImageControl(row.key,inverseImageRolls[row.key])}</div>`:`<p class="craft-affix-panel-empty">${t("Pick an affix above for this slot.")}</p>${removable?`<div class="prism-panel-slot-choice">${modifierTextMarkup(prismAffixOptionLabel(row.kind,row.value))}</div><div class="craft-card-picker-actions"><button type="button" class="craft-card-clear" data-prism-row-clear="${row.key}">${t("Remove")}</button></div>`:""}`}</section></aside>`;
}
function renderPrismCrafter(){
  const draft=prismDraft, form=$("#prism-crafter-form"), inverse=draft.type==="inverse";
  $("#prism-crafter-dialog").classList.add("prism-card-crafting");
  $("#prism-crafter-title").textContent=t(`${prismEditingId?"Edit":"Craft"} ${inverse?"Inverse Image":"Prism"}`);
  const scrolls=["[data-prism-card-body]","[data-affix-panel-list]"].map((selector)=>form.querySelector(selector)?.scrollTop??0);
  const rows=prismCraftRows(draft); prismCraftRow=keptSlateRow(rows,prismCraftRow); const row=rows.find((entry)=>entry.key===prismCraftRow)||null;
  // The strip (user request 2026-12-04): Inverse Image, then every Ethereal Prism base as a picture tile; an edit keeps its prism type.
  const inverseTile=`<button type="button" class="prism-strip-tile prism-inverse-tile${inverse?" active":""}"${inverse?"":` data-prism-type="inverse"`} aria-pressed="${inverse}" ${prismEditingId&&!inverse?"disabled":""}><img src="${prismIcon({type:"inverse"})}" alt=""><span>${t("Inverse Image")}</span></button>`;
  const baseTiles=etherealPrismBases.map((base)=>{ const active=!inverse&&draft.base===base; return `<button type="button" class="prism-strip-tile${active?" active":""}" data-prism-base-tile="${escapeHtml(base)}" aria-pressed="${active}" title="${escapeHtml(`Ethereal Prism: ${displayGameText("core",base)}`)}" ${prismEditingId&&inverse?"disabled":""}>${etherealPrismIcons[base]?`<img src="${etherealPrismIcons[base]}" alt="">`:`<i aria-hidden="true">✦</i>`}<span>${gameName("core",base)}</span></button>`; }).join("");
  const strip=`<div class="craft-card-strip prism-craft-strip"><div class="prism-strip-tiles" role="group" aria-label="${escapeHtml(t("Base Prism"))}">${inverseTile}${baseTiles}</div></div>`;
  const section=(key,label,list,count="",note="",extra="")=>cardSectionMarkup({key,label,count,note,rows:`${extra}${list.map((entry)=>prismCardRowMarkup(entry,entry.key===prismCraftRow,draft)).join("")}`});
  const icon=prismIcon(draft);
  let body;
  if(inverse){
    body=`<p class="prism-card-area">${t("Radius")}: <strong>3x3</strong></p>${cardSectionMarkup({key:"exclusive",label:t("Prism Exclusive Effect"),rows:cardFixedLineMarkup(modifierTextMarkup(prismBaseEffect(draft.type,draft.base)))})}${section("rolls",t("Mod Values"),rows)}`;
  }else if(draft.base){
    const random=rows.filter((entry)=>entry.kind!=="base");
    body=`<p class="prism-card-area">${t("Effect Area")}: <strong>${prismArea(draft)}</strong></p>${cardSectionMarkup({key:"core",label:t(prismReplacesCore(draft)?"Core Talent":"Prism Effect"),note:t(prismReplacesCore(draft)?"This prism replaces the panel core talent":"This prism does not replace the panel core talent"),rows:cardFixedLineMarkup(modifierTextMarkup(prismBaseEffect(draft.type,draft.base,draft.legendaryAffix,draft.baseAffix)))})}${draft.base==="Haze"?section("base",t("Base Affix"),rows.filter((entry)=>entry.kind==="base")):""}${section("random",t("Random Affixes"),random,`${random.filter((entry)=>entry.filled).length}/${random.length}`)}`;
  }else body=`<p class="craft-card-note prism-card-choose">${escapeHtml(t("Choose a prism above."))}</p>`;
  const name=draft.base?prismDisplayName(draft):t("Ethereal Prism"), line=inverse?`${t("INVERSE IMAGE")} · ${t("Ultimate")}`:`${t("ETHEREAL PRISM")}${draft.base?` · Lv ${prismLevel(draft.base)}`:""}`;
  const card=`<div class="craft-card-wrap"><article class="craft-item-card prism-craft-card${inverse?" inverse":""}" data-prism-card><header class="craft-card-head prism-card-head"><span class="prism-card-art">${draft.base&&icon?`<img src="${icon}" alt="">`:`<i aria-hidden="true">✦</i>`}</span><div><strong>${draft.base?gameName("prism",name):escapeHtml(name)}</strong><small>${escapeHtml(line)}</small></div></header><div class="craft-card-body item-mod-sections" data-prism-card-body>${body}</div></article></div>`;
  form.innerHTML=`<div class="item-card-crafter craft-affix-panel-open prism-card-crafter">${strip}<div class="craft-card-stage">${card}${prismPanelMarkup(row,draft)}</div></div>`;
  ["[data-prism-card-body]","[data-affix-panel-list]"].forEach((selector,index)=>{ const element=form.querySelector(selector); if(element)element.scrollTop=scrolls[index]; });
  applyPanelSearch(form.querySelector("[data-prism-panel]"));
  renderPrismCrafterPreview();
  $("[data-confirm-prism-craft]").disabled=!draft.base;
  $("[data-confirm-prism-craft]").textContent=prismEditingId?"Save Changes":"Craft";
}
function selectPrismRow(key){ if(prismCraftRow!==key){ prismCraftRow=key; prismCraftQuery=""; renderPrismCrafter(); } focusPanelSearch($("#prism-crafter-form"))||$(`#prism-crafter-form [data-prism-row="${key}"]`)?.focus({preventScroll:true}); }
function togglePrismPanelOption(index){
  const rows=prismCraftRows(), value=prismPanelEntries[Number(index)]?.value; if(value==null)return;
  const step=slatePanelToggle({rows,selectedKey:prismCraftRow,value}); if(!step)return;
  prismDraft[`${step.key}Affix`]=step.action==="add"?value:"";
  const before=prismCraftRow; prismCraftRow=step.nextSelected; if(prismCraftRow!==before)prismCraftQuery="";
  renderPrismCrafter();
  const again=[...document.querySelectorAll("#prism-crafter-form [data-prism-panel-option]")].find((element)=>prismPanelEntries[Number(element.dataset.prismPanelOption)]?.value===value);
  focusPanelSearch($("#prism-crafter-form"))||(again||$(`#prism-crafter-form [data-prism-row="${prismCraftRow}"]`))?.focus({preventScroll:true});
}
function clearPrismRow(key){ const row=prismCraftRows().find((entry)=>entry.key===key); if(!row?.filled||row.removable===false)return; prismDraft[`${key}Affix`]=""; prismCraftRow=key; renderPrismCrafter(); $(`#prism-crafter-form [data-prism-row="${key}"]`)?.focus({preventScroll:true}); }
function choosePrismBase(base){
  if(prismDraft.type==="inverse"){ if(prismEditingId)return; prismDraft=newPrismDraft("ethereal"); }
  if(prismDraft.base===base)return;
  setPrismDraftBase(base); prismCraftRow=null; prismCraftQuery=""; renderPrismCrafter(); focusPanelSearch($("#prism-crafter-form"));
}
// A Mod Value typed on the card: the old number input's write (rounded, clamped to the range), the panel's slider and number following.
function setPrismCardRoll(input,commit=false){
  const kind=input.dataset.prismCardValue, range=inverseImageRolls[kind], raw=input.value;
  if(raw===""||!Number.isFinite(Number(raw))){ if(commit)input.value=input.dataset.committed; return; }
  const value=Math.max(range.min,Math.min(range.max,Math.round(Number(raw))));
  prismDraft.inverseRolls={...prismDraft.inverseRolls,[kind]:value};
  if(commit){ input.value=value; input.dataset.committed=String(value); }
  input.classList.remove("negative","positive","zero"); input.classList.add(inverseRollSign(value));
  const control=$(`#prism-crafter-form .inverse-roll:has([data-inverse-roll="${kind}"])`);
  if(control){ control.querySelectorAll("[data-inverse-roll]").forEach((element)=>{ element.value=value; }); control.classList.remove("negative","positive","zero"); control.classList.add(inverseRollSign(value)); control.style.cssText=inverseRollStyle(range,value); }
  renderPrismCrafterPreview();
}
$("#prism-crafter-form")?.addEventListener("input",(event)=>{
  if(!prismDraft)return;
  if(event.target.matches?.("[data-prism-panel] [data-affix-panel-search]")){ prismCraftQuery=event.target.value; applyPanelSearch(event.target.closest("[data-prism-panel]")); return; }
  if(event.target.matches?.("[data-prism-card-value]")){ setPrismCardRoll(event.target); return; }
  // The panel's slider and number (the old controls, their own handler writes the draft): the card's box follows.
  const roll=event.target.closest?.("[data-inverse-roll]"); if(roll&&roll.value!==""&&Number.isFinite(Number(roll.value))){ const range=inverseImageRolls[roll.dataset.inverseRoll], card=$(`#prism-crafter-form [data-prism-card-value="${roll.dataset.inverseRoll}"]`), value=Math.max(range.min,Math.min(range.max,Math.round(Number(roll.value)))); if(card){ card.value=value; card.dataset.committed=String(value); card.classList.remove("negative","positive","zero"); card.classList.add(inverseRollSign(value)); } }
});
$("#prism-crafter-form")?.addEventListener("change",(event)=>{ if(prismDraft&&event.target.matches?.("[data-prism-card-value]"))setPrismCardRoll(event.target,true); });
$("#prism-crafter-form")?.addEventListener("contextmenu",(event)=>{ const key=event.target.closest?.("[data-prism-card] [data-card-row]")?.dataset.cardRow; if(!key||!prismDraft)return; const row=prismCraftRows().find((entry)=>entry.key===key); if(!row?.filled||row.removable===false)return; event.preventDefault(); clearPrismRow(key); });
// Tab cycles only the card's typed boxes (the Mod Values), wrapping; from elsewhere it goes to the selected row's box first.
$("#prism-crafter-dialog")?.addEventListener("keydown",(event)=>{
  if(!prismDraft||event.target.closest?.("#select-search-popover"))return;
  const active=document.activeElement, isValue=active instanceof HTMLInputElement&&active.matches("[data-prism-card-value]");
  if(isValue&&event.key==="Enter"){ event.preventDefault(); setPrismCardRoll(active,true); active.select(); return; }
  if(event.key!=="Tab"||event.altKey||event.ctrlKey||event.metaKey)return;
  const chain=[...document.querySelectorAll("#prism-crafter-form [data-prism-card-value]")]; if(!chain.length)return;
  event.preventDefault(); if(isValue)setPrismCardRoll(active,true);
  const at=chain.indexOf(active), anchor=chain.findIndex((element)=>element.dataset.prismCardValue===prismCraftRow);
  const target=at>=0?chain[(at+(event.shiftKey?-1:1)+chain.length)%chain.length]:chain[anchor>=0?anchor:event.shiftKey?chain.length-1:0];
  target.focus(); target.select();
});
function openPrismCrafter(item=null){
  if($("#prism-inventory-dialog").open)$("#prism-inventory-dialog").close();
  prismEditingId=item?.id||null; prismCraftRow=null; prismCraftQuery=""; prismPanelTabFor=null;
  prismDraft=item?{...item,...(item.inverseRolls?{inverseRolls:{...item.inverseRolls}}:{})}:{type:"ethereal",base:"",radiusAffix:"",rareAffix:"",legendaryAffix:""};
  renderPrismCrafter();$("#prism-crafter-dialog").showModal();focusPanelSearch($("#prism-crafter-form"));
}
function clearInverseReflectedRanks(panel,item,coordinate){
  for(const target of inverseImageReflectionMap(professionTreeLayoutsAllSs13[panel]?.nodes||[],item,coordinate).keys())talentRanks.set(`${panel}:${target}`,0);
}
function reconcileTalentRanksAfterPrismChange(panel){
  const layouts=activeTalentLayouts(),graph=layouts[panel];
  if(!graph)return;
  const prism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel]);
  const prismCoordinate=plannerState.talents.installedPrismNodes?.[panel];
  const result=pruneInvalidTalentRanks({panel,graph,layouts,ranks:Object.fromEntries(talentRanks),prismCoordinate,
    prerequisiteFreeCoordinates:inverseImageReflectedCoordinates(prism,prismCoordinate)});
  for(const key of result.removed)talentRanks.set(key,0);
}
function installCraftedPrism(id){
  const item=(plannerState.talents.prismInventory||[]).find((entry)=>entry.id===id),panel=plannerState.talents.selectedTrees[activePrismTreeSlot];
  if(!item||!panel)return;
  const other=Object.entries(plannerState.talents.installedPrisms||{}).find(([name,installedId])=>name!==panel&&(plannerState.talents.prismInventory||[]).find((entry)=>entry.id===installedId)?.type===item.type);
  if(other){showToast(`${item.type==="inverse"?"Inverse Image":"Ethereal Prism"} is already installed in ${other[0]}`);return;}
  pendingPrismPlacement={id,panel};
  if($("#prism-inventory-dialog").open)$("#prism-inventory-dialog").close();
  renderTalents();
  $("#prism-placement-prompt").scrollIntoView({block:"center",behavior:"smooth"});
}
function placeCraftedPrism(coordinate){
  if(!pendingPrismPlacement)return;
  const {id,panel}=pendingPrismPlacement,item=(plannerState.talents.prismInventory||[]).find((entry)=>entry.id===id);
  if(!item||activeTalentPanel!==panel)return;
  if(!professionTreeLayoutsAllSs13[panel]?.nodes.some((node)=>node.coordinate.join(",")===coordinate))return;
  const previous=(plannerState.talents.prismInventory||[]).find((entry)=>entry.id===plannerState.talents.installedPrisms?.[panel]);
  clearInverseReflectedRanks(panel,previous,plannerState.talents.installedPrismNodes?.[panel]);
  clearInverseReflectedRanks(panel,item,coordinate);
  plannerState.talents.installedPrisms={...(plannerState.talents.installedPrisms||{}),[panel]:id};
  plannerState.talents.installedPrismNodes={...(plannerState.talents.installedPrismNodes||{}),[panel]:coordinate};
  talentRanks.set(`${panel}:${coordinate}`,0);
  if(previous?.type==="inverse"||item.type==="inverse")reconcileTalentRanksAfterPrismChange(panel);
  pendingPrismPlacement=null;
  persistPlannerState();renderCandidateViews();showToast(`${prismName(item)} installed on node ${coordinate}`);
}

document.addEventListener("change",(event)=>{
  if(!prismDraft)return;
  if(event.target.matches("[data-prism-base]")){setPrismDraftBase(event.target.value);renderPrismCrafter();}
  if(event.target.matches("[data-prism-affix]")){prismDraft[`${event.target.dataset.prismAffix}Affix`]=event.target.value;renderPrismCrafter();}
  if(event.target.matches("[data-inverse-roll]")){const kind=event.target.dataset.inverseRoll;event.target.value=inverseImageRoll(prismDraft,kind);}
});
document.addEventListener("input",(event)=>{
  if(!prismDraft||prismDraft.type!=="inverse"||!event.target.matches("[data-inverse-roll]"))return;
  const kind=event.target.dataset.inverseRoll,raw=event.target.value;
  if(raw===""||!Number.isFinite(Number(raw)))return;
  const range=inverseImageRolls[kind],value=Math.max(range.min,Math.min(range.max,Math.round(Number(raw))));
  prismDraft.inverseRolls={...prismDraft.inverseRolls,[kind]:value};
  const partner=event.target.closest(".inverse-roll").querySelector(event.target.matches("[data-inverse-slider]")?"[data-inverse-input]":"[data-inverse-slider]");
  partner.value=value;
  const control=event.target.closest(".inverse-roll");
  control.classList.remove("negative","positive","zero");
  control.classList.add(inverseRollSign(value));
  control.style.cssText=inverseRollStyle(range,value);
  renderPrismCrafterPreview();
});

function renderCoreTalentPicker(threshold) {
  const panel=currentTalentPanel();
  const points=talentPointTotals(activeTalentLayouts(),Object.fromEntries(talentRanks)).panels[panel.name];
  const options=panel.coreTalents.filter((core)=>core.unlockPoints===threshold);
  const locked=points<threshold;
  $("#core-picker-title").textContent=t("Select {threshold}-point core talent", { threshold });
  $("#core-picker-status").textContent=locked ? `${points}/${threshold} points in ${panel.name}. These choices unlock at ${threshold} points.` : `Choose one core talent for ${panel.name}.`;
  $("#core-talent-picker-grid").innerHTML=options.map((core)=>`<button type="button" class="core-picker-option ${plannerState.talents.coreSelections[`${panel.name}:${threshold}`]===core.name ? "selected" : ""}" data-core-option="${core.name}" ${locked ? "disabled" : ""}>${artwork(tliArt.coreTalents[core.name] || core.icon,core.name,"core-picker-art")}<span><strong>${gameName("core",core.name)}</strong><small>${gameLineHtml("core",core.description)}</small></span></button>`).join("");
}

// Sage's Special Scent Bottle (Licorice Tincture Blend) uses the Basic bottle's Elixir (user statement 2026-11-02): that choice, else Active slot 2's; no picker of its own.
const sageTinctureBlendSelected = () => plannerState.hero.selectedHeroId==="sage-licorice-note"&&plannerState.hero.selectedTraits?.["sage-licorice-note:level75"]==="Licorice Tincture Blend";
function sageSpecialElixir(){
  const name=plannerState.hero.sageScent?.specialElixir||skillBoardRows(currentEditedSetups().filter((setup)=>setup.enabled!==false&&setup.role!=="support"),plannerState.skills.boardSlots,"skills")[2]?.name;
  return sageElixirsSs13.find((entry)=>entry.name===name)||null;
}
const sageScentList = (kind) => sageScentIngredientsSs13[kind==="specialFunctional"?"functional":kind];

function renderSageScentBottle(){
  const scent=plannerState.hero.sageScent||{}, elixir=sageElixirsSs13.find((entry)=>entry.name===scent.elixir), special=sageTinctureBlendSelected();
  const slot=(kind,label,extra="")=>{ const value=scent[kind], ingredient=sageScentList(kind).find((entry)=>entry.name===value); // An empty slot is a plain solid ring (user 2026-10-30: no dashes, no "+"), named "Add <ingredient>" for screen readers.
  return `<button type="button" class="sage-ingredient-slot ${extra} ${value?"filled":""}" data-open-sage-scent="${kind}" ${ingredient?`data-sage-scent-tooltip="${kind}"`:`aria-label="Add ${label}"`}><span>${label}</span><b${ingredient?"":" aria-hidden=\"true\""}>${ingredient?`<img src="${ingredient.icon}" alt="">`:""}</b>${ingredient?`<small>${gameName("ingredient",ingredient.name)}</small>`:""}</button>`; };
  const specialElixir=special?sageSpecialElixir():null;
  const specialBlock=special?`<button type="button" class="sage-basic-scent sage-special ${specialElixir?"filled":""}" data-open-sage-scent="specialElixir" ${specialElixir?'data-sage-scent-tooltip="specialElixir"':'aria-label="Add Special Scent Bottle Elixir"'}>${specialElixir?`<img src="${specialElixir.icon}" alt=""><strong>${gameName("skill",specialElixir.name)}</strong><small>${specialElixir.tags.map(escapeHtml).join(" · ")}</small>`:'<b>+</b>'}</button><div class="sage-scent-divider sage-special">${t("Special Scent")}</div>${slot("special","Special Ingredient","sage-special")}${slot("specialFunctional","Functional Ingredient","sage-special sage-special-functional")}`:"";
  $("#hero-trait-tree").innerHTML=`<section class="sage-scent-panel ${special?"has-special":""}"><button type="button" class="sage-basic-scent ${elixir?"filled":""}" data-open-sage-scent="elixir" ${elixir?'data-sage-scent-tooltip="elixir"':""}>${elixir?`<img src="${elixir.icon}" alt=""><strong>${gameName("skill",elixir.name)}</strong><small>${elixir.tags.map(escapeHtml).join(" · ")}</small>`:'<b>+</b>'}</button><div class="sage-scent-divider">${t("Basic Scent")}</div>${slot("damage","Damage Ingredient")}${slot("defense","Defense Ingredient")}${slot("functional","Functional Ingredient")}${specialBlock}</section>`;
}

function renderSageScentSelector(){
  const query=sageScentQuery.trim().toLowerCase(), isElixir=sageScentSelectorKind==="elixir"||sageScentSelectorKind==="specialElixir";
  const options=(isElixir?sageElixirsSs13:sageScentList(sageScentSelectorKind)).filter((entry)=>entry.name.toLowerCase().includes(query));
  $("#sage-scent-title").textContent=isElixir?"Select Elixir Skill":`Select ${titleCase(sageScentSelectorKind==="specialFunctional"?"functional":sageScentSelectorKind)} Ingredient`;
  $("#sage-scent-search").placeholder=isElixir?"Search skills...":"Search ingredients...";
  $("#sage-scent-options").innerHTML=options.map((entry)=>`<button type="button" class="sage-scent-option" data-select-sage-scent="${escapeHtml(entry.name)}"><img src="${entry.icon}" alt=""><span><strong>${gameName("ingredient",entry.name)}</strong>${isElixir?`<small>${entry.tags.map((tag)=>`<i>${gameName("tag",tag)}</i>`).join("")}</small>`:`<small>${gameLineHtml("ingredient",entry.description)}</small>`}</span></button>`).join("")||'<p class="hero-selector-empty">No matching choices.</p>';
}

const carinoProjectileSupportOptions = () => {
  const installed=currentEditedSetups().flatMap((setup)=>setup.supports||[]).map((support)=>support.name);
  const wellPrepared=plannerState.hero.selectedTraits["carino-ranger-of-glory:level75"]==="Well Prepared";
  return carinoSpecialAmmoOptions(refdataSupportCatalogSs13,refdataSkillCatalogSs13,installed,wellPrepared);
};

function renderCarinoAmmoSelector(){
  if(activeHeroTraitSupportId){ renderHeroTraitSupportSelector(); return; }
  const installed=plannerState.hero.carinoSpecialAmmoSupports||[];
  const query=carinoAmmoQuery.toLowerCase();
  const options=carinoProjectileSupportOptions().filter((entry)=>!query||`${gameSearchText("support",entry.name)} ${entry.exclusiveFor} ${entry.category}`.toLowerCase().includes(query));
  $("#carino-ammo-title").textContent=t("Select Special Ammo Support · Slot {slot}", { slot: activeCarinoAmmoSlot+1 });
  $("#carino-ammo-selector .carino-ammo-help").textContent=plannerState.hero.selectedTraits["carino-ranger-of-glory:level75"]==="Well Prepared"?"Choose a compatible Projectile support that is not installed on the skill panel.":"Choose a compatible regular Projectile support. Well Prepared unlocks Magnificent and Noble supports.";
  $("#carino-ammo-options").innerHTML=options.map((entry)=>`<button type="button" class="sage-scent-option carino-ammo-option ${installed.includes(entry.name)?"installed":""}" data-select-carino-ammo="${escapeHtml(entry.name)}" ${installed.includes(entry.name)?"disabled":""}>${artwork(entry.icon,entry.name,"support-art")}<span><strong>${currentLanguage()==="en"?escapeHtml(entry.name.replace(/ \((Magnificent|Noble)\)$/,"")):gameName("support",entry.name)}</strong><small><i>${escapeHtml(t(titleCase(entry.category)))}</i><i>${entry.exclusiveFor?gameName("skill",entry.exclusiveFor):escapeHtml(t("Projectile compatible"))}</i></small><small>${(entry.effects||[]).map((effect)=>gameLineHtml("support",effect)).join(" ")}</small></span></button>`).join("")||'<p class="hero-selector-empty">No matching Projectile supports.</p>';
}

// The hero-trait support slots, shared with the calculation (src/hero-trait-slot-supports.js; user decision 2026-12-02).
const heroTraitSupportConfig = HERO_TRAIT_SUPPORT_SLOTS;

function heroTraitSupportOptions(){
  return refdataSupportCatalogSs13.filter((support)=>!support.passiveOnly&&["regular","magnificent","noble","activation"].includes(support.category));
}

function renderHeroTraitSupportSelector(){
  const config=heroTraitSupportConfig[activeHeroTraitSupportId];
  const selected=plannerState.hero.heroTraitSupports?.[activeHeroTraitSupportId]||"";
  const query=carinoAmmoQuery.toLowerCase();
  const options=heroTraitSupportOptions().filter((entry)=>!query||`${gameSearchText("support",entry.name)} ${entry.exclusiveFor||""} ${entry.category}`.toLowerCase().includes(query));
  document.querySelector("#carino-ammo-selector .eyebrow").textContent=config.hero;
  $("#carino-ammo-title").textContent=`Select ${config.skill} Support`;
  $("#carino-ammo-search").placeholder=t("Search supports...");
  $("#carino-ammo-selector .carino-ammo-help").textContent=`Choose a Support Skill or Activation Medium Support Skill for ${config.skill}.`;
  $("#carino-ammo-options").innerHTML=options.map((entry)=>`<button type="button" class="sage-scent-option carino-ammo-option ${selected===entry.name?"installed":""}" data-select-hero-trait-support="${escapeHtml(entry.name)}">${artwork(entry.icon,entry.name,"support-art")}<span><strong>${currentLanguage()==="en"?escapeHtml(entry.name.replace(/ \((Magnificent|Noble)\)$/,"")):gameName("support",entry.name)}</strong><small><i>${escapeHtml(t(titleCase(entry.category)))}</i>${entry.exclusiveFor?`<i>${gameName("skill",entry.exclusiveFor)}</i>`:""}</small><small>${(entry.effects||[]).map((effect)=>gameLineHtml("support",effect)).join(" ")}</small></span></button>`).join("")||'<p class="hero-selector-empty">No matching supports.</p>';
}

function carinoAmmoSlotsMarkup(selectedHero,traits){
  if(selectedHero.id!=="carino-ranger-of-glory")return "";
  const level75Key=`${selectedHero.id}:level75`;
  const level75Choices=traits.filter((trait)=>trait.level===75);
  const selected75=plannerState.hero.selectedTraits[level75Key];
  const unlocked=selected75==="Well Prepared"?3:2;
  const selections=plannerState.hero.carinoSpecialAmmoSupports||[];
  const slots=Array.from({length:3},(_,index)=>{
    const support=refdataSupportCatalogSs13.find((entry)=>entry.name===selections[index]);
    const locked=index>=unlocked;
    return `<button type="button" class="carino-ammo-slot ${support?"filled":""} ${locked?"locked":""}" data-open-carino-ammo="${index}" ${support?`data-support-tooltip="${escapeHtml(support.name)}" data-parent-skill="Special Ammo" data-carino-support-slot="${index}"`:""} ${locked?"disabled":""} title="${locked?"Requires Well Prepared":support?gameName("support",support.name):`Select Special Ammo support ${index+1}`}" aria-label="${locked?"Requires Well Prepared":support?`Edit ${gameName("support",support.name)}; right-click to remove`:`Select support for Special Ammo slot ${index+1}`}">${support?artwork(support.icon,support.name,"carino-ammo-art"):'<b>+</b>'}</button>`;
  }).join("");
  return `<div class="carino-ammo-slots" aria-label="${t("Special Ammo supports")}">${slots}</div>`;
}

function heroTraitSupportSlotMarkup(selectedHero){
  const config=heroTraitSupportConfig[selectedHero.id];
  if(!config)return "";
  const name=plannerState.hero.heroTraitSupports?.[selectedHero.id]||"";
  const support=refdataSupportCatalogSs13.find((entry)=>entry.name===name);
  return `<div class="carino-ammo-slots hero-trait-support-slot" aria-label="${gameName("skill",config.skill)} support"><button type="button" class="carino-ammo-slot ${support?"filled":""}" data-open-hero-trait-support="${selectedHero.id}" ${support?`data-support-tooltip="${escapeHtml(support.name)}" data-hero-trait-support-id="${selectedHero.id}"`:""} title="${support?gameName("support",support.name):`Select ${gameName("skill",config.skill)} support`}" aria-label="${support?`Edit ${gameName("support",support.name)}; right-click to remove`:`Select support for ${gameName("skill",config.skill)}`}">${support?artwork(support.icon,support.name,"carino-ammo-art"):"<b>+</b>"}</button></div>`;
}

// Trait level the tooltip shows, the rule src/character-stats.js heroTraitStatLines and the planner apply (user-stated rule
// 2026-10-13; src/hero-memory-rules.js): a memory gives 1 (any), 2 (enhancement 30+), 3 (Ultimate 50), plus its own "+N to
// Hero Trait Level". Base trait: that of the base-slot memory (1 without one, open). A 45/60/75 trait: 0 (inactive) with no
// memory in its slot, else that of its slot memory + the planner's non-memory "+N" lines; max 5.
function heroTraitTooltipLevel(levelKey="base"){
  const bonus=heroTraitLevelBonus((currentPlanner().modifierTexts||[]).filter((line)=>line.origin!=="trait"));
  if(levelKey==="base")return Math.max(1,Math.min(5,baseTraitLevelForMemory(baseTraitReduction()===null?null:baseTraitMemory())));
  if(String(levelKey).endsWith(":extra"))return EXTRA_PICK_LEVEL; // Youga's fourth tree row: max level (src/hero-trait-tree.js)
  const tier=String(levelKey).match(/level\d+/)?.[0];
  return slotTraitLevel(plannerState.hero,[levelKey,tier],(bonus.all||0)+(bonus.nonBase||0),nonBaseTraitLevelExtras(plannerState.hero.selectedHeroId,artificialMoonGate(plannerState.hero).active)); // Bing's sixth rank (Q-H2)
}

// Trait Path tab of a trait-tree hero (Selena – Dance of the Deep, Thea – Wisdom of The Gods, Youga – The Ultimate One;
// src/hero-trait-tree.js). The board keeps Selena's style; picks are row-indexed in hero.treeTraits[heroId].
function renderSelenaDanceTree(traits){
  const heroId=plannerState.hero.selectedHeroId, tree=heroTraitTree(heroId), rules=heroTreeRules(plannerState.hero,heroId);
  const selected=heroTreeSelections(plannerState.hero,heroId);
  const picked=selected.filter(Boolean), selectedSet=new Set(picked), atLimit=picked.length>=rules.capacity;
  const traitByName=new Map(traits.map((trait)=>[trait.name,trait]));
  const lines=treeLinesMarkup(tree.nodes,selectedSet);
  const nodes=tree.nodes.map((node)=>{
    const trait=traitByName.get(node.name), parentReady=node.base||node.parent===tree.base||selectedSet.has(node.parent), chosen=node.base||selectedSet.has(node.name), locked=!node.base&&!chosen&&(!parentReady||atLimit);
    return `<button type="button" class="selena-dance-node ${node.base?"base":""} ${chosen?"selected":""} ${locked?"locked":""}" style="--node-x:${node.x/4}%;--node-y:${node.y}px" ${locked?"disabled":""} data-selena-dance-node="${escapeHtml(node.name)}" data-hero-trait-tooltip="${escapeHtml(node.name)}" data-hero-trait-level-key="${node.base?"base":selected.includes(node.name)?treeRowLevelKey(heroId,selected.indexOf(node.name)):`${heroId}:tree`}" aria-pressed="${chosen}">${artwork(trait?.icon,node.name,"selena-dance-node-art")}<span>${node.base?"Base":trait?.level?`Lv.${trait.level}`:""}</span></button>`;
  }).join("");
  $("#hero-trait-tree").innerHTML=`<section class="selena-dance-tree"><header><span>${t("Hero trait path")}</span><strong>${picked.length}/${rules.capacity} selected</strong></header><div class="selena-dance-tree-board"><svg viewBox="0 0 400 275" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div></section>`;
  positionTraitTreeBoard();
}

// Connection lines of a trait tree, in the coordinates of its nodes (inset to the node edges; lit when both ends are picked).
function treeLinesMarkup(nodes,selectedSet){
  const byName=new Map(nodes.map((node)=>[node.name,node]));
  return nodes.filter((node)=>node.parent).map((node)=>{
    const parent=byName.get(node.parent), dx=node.x-parent.x, dy=node.y-parent.y, length=Math.hypot(dx,dy)||1, inset=27;
    const x1=parent.x+dx/length*inset, y1=parent.y+dy/length*inset, x2=node.x-dx/length*inset, y2=node.y-dy/length*inset;
    const active=(parent.base||selectedSet.has(parent.name))&&selectedSet.has(node.name);
    return `<line class="${active?"active":""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join("");
}
// Places the trait tree at the board's width (src/hero-trait-tree.js treeBoardLayout): node centres and lines in px, the
// board at least as tall as the layout, re-run when the board resizes. A hidden board (0 px wide) keeps the tree's own
// layout in % until it shows.
let traitTreeBoardObserver=null;
function positionTraitTreeBoard(){
  traitTreeBoardObserver?.disconnect(); traitTreeBoardObserver=null;
  const board=$("#hero-trait-tree .selena-dance-tree-board"), tree=heroTraitTree(plannerState.hero.selectedHeroId);
  if(!board||!tree)return;
  if(typeof ResizeObserver==="function"){ traitTreeBoardObserver=new ResizeObserver(()=>layoutTraitTreeBoard(board,tree)); traitTreeBoardObserver.observe(board); }
  layoutTraitTreeBoard(board,tree);
}
function layoutTraitTreeBoard(board,tree){
  const width=board.clientWidth;
  if(!width||!board.isConnected||board.dataset.layoutSize===`${width}x${board.clientHeight}`)return;
  const layout=treeBoardLayout(tree,width), selectedSet=new Set(heroTreeSelections(plannerState.hero).filter(Boolean));
  board.style.minHeight=`${layout.height}px`;
  for(const node of layout.nodes){
    const element=[...board.querySelectorAll("[data-selena-dance-node]")].find((item)=>item.dataset.selenaDanceNode===node.name);
    element?.style.setProperty("--node-x",`${node.x}px`); element?.style.setProperty("--node-y",`${node.y}px`);
  }
  const svg=board.querySelector("svg"), height=board.clientHeight;
  svg.setAttribute("viewBox",`0 0 ${width} ${height}`); svg.innerHTML=treeLinesMarkup(layout.nodes,selectedSet);
  board.dataset.layoutSize=`${width}x${height}`;
}

// Stores a trait tree's rows and re-renders like the other trait changes (pick, remove and drag-move all land here).
function commitTreeTraits(heroId,rows){
  plannerState.hero.treeTraits={...(plannerState.hero.treeTraits||{}),[heroId]:rows};
  persistPlannerState(); renderHeroTraitTree(); render(); renderConfiguration();
}

function renderHeroTraitTree() {
  const selectedHero=heroById(plannerState.hero.selectedHeroId);
  if(!selectedHero){
    $("#selected-hero-name").textContent=t("No hero selected");
    $("#selected-hero-trait").textContent=t("Choose a hero trait");
    $("#selected-hero-portrait").innerHTML='<span class="hero-avatar-fallback" aria-hidden="true">+</span>';
    $("#hero-detail-tabs").hidden=true;
    $("#hero-trait-tree").classList.remove("hero-trait-columns");
    $("#hero-trait-tree").setAttribute("aria-label",t("No hero selected"));
    $("#hero-trait-tree").innerHTML='<div class="hero-traits-pending"><strong>Select a hero</strong><span>Choose a hero to configure its base trait, memories, and special trait options.</span><button type="button" class="button" data-change-hero>Choose Hero</button></div>';
    return;
  }
  $("#selected-hero-name").textContent=displayGameText("hero",selectedHero.name);
  $("#selected-hero-trait").textContent=displayGameText("trait",selectedHero.trait);
  $("#selected-hero-portrait").innerHTML=selectedHero.image ? `<img src="${selectedHero.image}" alt="${gameName("hero",selectedHero.name)}">` : `<span class="hero-avatar-fallback" aria-hidden="true">${escapeHtml(selectedHero.name.slice(0,2).toUpperCase())}</span>`;
  const sage=selectedHero.id==="sage-licorice-note";
  const treeHero=Boolean(heroTraitTree(selectedHero.id));
  const detailTabs=$("#hero-detail-tabs"), secondaryTab=detailTabs.querySelector("button:last-child");
  if(sage&&!["traits","scent"].includes(activeHeroDetailTab))activeHeroDetailTab="traits";
  if(treeHero&&!["traits","path"].includes(activeHeroDetailTab))activeHeroDetailTab="traits";
  detailTabs.hidden=!(sage||treeHero);
  secondaryTab.dataset.heroDetailTab=treeHero?"path":"scent";
  secondaryTab.textContent=treeHero?"Trait Path":"Scent Bottle";
  if(!sage&&!treeHero)activeHeroDetailTab="traits";
  $("#hero-detail-tabs").querySelectorAll("button").forEach((button)=>button.classList.toggle("active",button.dataset.heroDetailTab===activeHeroDetailTab));
  $("#hero-trait-tree").classList.remove("hero-trait-columns");
  if(sage&&activeHeroDetailTab==="scent"){ renderSageScentBottle(); return; }
  $("#hero-trait-tree").setAttribute("aria-label",`${displayGameText("hero",selectedHero.name)}, ${displayGameText("trait",selectedHero.trait)} hero traits`);
  const traits=allHeroTraitsSs13[selectedHero.id]?.traits||[];
  if(treeHero&&activeHeroDetailTab==="path"){ renderSelenaDanceTree(traits); return; }
  const stateKey=(level)=>selectedHero.id==="selena-sing-with-the-tide"?`level${level}`:`${selectedHero.id}:level${level}`;
  const tierRows=[45,60,75].map((level)=>[stateKey(level),level,traits.filter((trait)=>trait.level===level)]);
  const baseTrait=traits.find((trait)=>trait.level===1);
  const dualTraitHero=selectedHero.id==="bing-creative-genius";
  const creativeGeniusUpper={45:["Inspiration Overflow"],60:["Mind Domain","Trouble Maker"],75:["Brainstorm","Flash of Brilliance"]};
  const memoryIcon = (name) => selectedHero.id==="selena-sing-with-the-tide"&&name === "Ceaseless Tide" ? tliArt.hero.memories["Ceaseless Tide"] : baseTrait?.icon;
  const danceSelections=treeHero?heroTreeSelections(plannerState.hero,selectedHero.id):[];
  // Youga – The Ultimate One with "+1 Max Youga Count in the Universe": a fourth tree column after Lv75 (src/hero-trait-tree.js).
  const extraTreeRow=treeHero&&heroTreeCapacity(plannerState.hero,selectedHero.id)>TREE_ROW_LEVELS.length?treeExtraRowMarkup(selectedHero.id,traits,danceSelections,artwork):"";
  const baseSupports=carinoAmmoSlotsMarkup(selectedHero,traits)||heroTraitSupportSlotMarkup(selectedHero);
  const baseSlot=equippedBaseTraitSlot(plannerState.hero),slottedBaseMemory=baseTraitMemory();
  // Layout step 2 (user-approved 2026-10-30; mockup research/layout-mockup-2026-10-30-hero/): one column per trait level (BASE /
  // LV45 / LV60 / LV75), its choices stacked in their data order (the chosen one bright, gold-ringed, with its LV pill wherever it sits, no ✓ (user 2026-10-30), aria-pressed="true";
  // "· Inactive" at level 0, the no-memory rule of src/hero-memory-rules.js slotTraitLevel; user feedback 2026-10-30: only the
  // highlight moves, no arc), the slot memory at the column's foot with its enhancement.
  const enhancementBadge=(memory)=>memory&&Number.isFinite(Number(memory.enhancementLevel))?`<b class="hero-memory-enh" aria-hidden="true">${escapeHtml(String(memory.enhancementLevel))}</b>`:"";
  const traitButton=(trait,name,{selected,levelKey,attributes="",extraClass=""})=>{
    const level=selected?heroTraitTooltipLevel(levelKey):null, inactive=selected&&levelKey!=="base"&&level===0;
    const pill=selected?`<span class="hero-choice-level">LV.${level}${inactive?` · ${t("Inactive")}`:""}</span>`:"";
    return `<button type="button" class="hero-choice${selected?" selected":""}${inactive?" is-inactive":""}${extraClass?` ${extraClass}`:""}" ${attributes}data-hero-trait-tooltip="${escapeHtml(name)}" data-hero-trait-level-key="${escapeHtml(levelKey)}" aria-label="${gameName("trait",name)}${selected?`, level ${level}${inactive?", inactive":""}`:""}" aria-pressed="${selected}"><span class="hero-choice-icon">${artwork(trait?.icon,name,"hero-choice-art")}</span><span class="hero-choice-name">${gameName("trait",name)}</span>${pill}</button>`;
  };
  const column=(head,choices,foot,{className="",attributes=""}={})=>`<div class="hero-trait-col${className?` ${className}`:""}"${attributes?` ${attributes}`:""}><header class="hero-col-head"><strong>${t(head)}</strong></header><div class="hero-col-choices">${choices}</div><div class="hero-col-memory">${foot}</div></div>`;
  const baseMemorySlot=baseSlot?`<button type="button" class="hero-memory-socket base-memory-socket ${slottedBaseMemory?`filled memory-rarity-${escapeHtml(slottedBaseMemory.rarity)}`:""}" data-memory-tier="base" aria-label="${slottedBaseMemory?`Manage base trait ${gameName("memory",slottedBaseMemory.name)}${heroMemoryIsRevived(slottedBaseMemory)?", revived":""}`:"Add base trait memory"}">${slottedBaseMemory?artwork(heroMemoryIcon(slottedBaseMemory.type),slottedBaseMemory.name,"hero-memory-art")+memorySocketRevivalBadge(slottedBaseMemory)+enhancementBadge(slottedBaseMemory):'<b>+</b>'}</button>`:"";
  // No base trait slot (no equipped memory with an Artificial Moon / Base Trait Slot revived affix; user 2026-10-30): no slot at all.
  const baseFoot=baseMemorySlot?`<small>${t("Base trait slot")}</small>${baseMemorySlot}`:"";
  const baseName=baseTrait?.name||selectedHero.trait;
  const baseColumn=column("Base",`${traitButton(baseTrait,baseName,{selected:true,levelKey:"base"})}${baseSupports}`,baseFoot,{className:`hero-col-base${baseSupports?" hero-col-supports":""}`});
  const tree=$("#hero-trait-tree");
  tree.classList.add("hero-trait-columns");
  tree.innerHTML = `${baseColumn}${tierRows.map(([key,level,choices]) => {
    const memory = plannerState.hero.memories[key] || "";
    const craftedMemory=(plannerState.hero.memoryInventory||[]).find((item)=>item.id===plannerState.hero.equippedMemoryIds?.[key]);
    const memoryButton=`<button type="button" class="hero-memory-socket ${memory ? "filled" : ""} ${craftedMemory?`memory-rarity-${escapeHtml(craftedMemory.rarity)}`:""}" data-memory-tier="${key}" aria-label="${memory ? `Manage ${escapeHtml(memory)}${heroMemoryIsRevived(craftedMemory)?", revived":""}` : `Add level ${level} hero memory`}">${memory ? artwork(craftedMemory?heroMemoryIcon(craftedMemory.type):memoryIcon(memory),memory,"hero-memory-art")+memorySocketRevivalBadge(craftedMemory)+enhancementBadge(craftedMemory) : '<b>+</b>'}</button>`;
    const foot=`<small>${t("Memory")}</small>${memoryButton}`;
    if(treeHero){
      // hero.treeTraits[heroId] is row-indexed (Lv45 / 60 / 75); each pick is levelled by its row's memory (src/character-stats.js) and can be dragged to another column.
      const row=TREE_ROW_LEVELS.indexOf(level), pick=danceSelections[row], chosen=pick?traits.filter((trait)=>trait.name===pick&&trait.level>1):[];
      const chosenButtons=chosen.map((trait)=>traitButton(trait,trait.name,{selected:true,levelKey:key,attributes:`data-selena-dance-pick="${row}" `,extraClass:"selena-dance-pick"})).join("");
      return column(`LV${level}`,chosenButtons,foot,{className:chosen.length?"":"hero-col-empty",attributes:`data-selena-dance-row="${row}"`});
    }
    const choiceButtons=(groupChoices,selectionKey)=>{
      const legacySelection=plannerState.hero.selectedTraits[key];
      const selected=plannerState.hero.selectedTraits[selectionKey]||(groupChoices.some((choice)=>choice.name===legacySelection)?legacySelection:"");
      return groupChoices.map((choice) => traitButton(choice,choice.name,{selected:selected===choice.name,levelKey:key,attributes:`data-hero-trait-tier="${selectionKey}" data-hero-trait="${escapeHtml(choice.name)}" `})).join("");
    };
    let choiceMarkup=choiceButtons(choices,key);
    if(dualTraitHero){
      const upperNames=new Set(creativeGeniusUpper[level]||[]), upper=choices.filter((choice)=>upperNames.has(choice.name)), lower=choices.filter((choice)=>!upperNames.has(choice.name));
      choiceMarkup=`<div class="hero-trait-choice-group upper" aria-label="Level ${level} upper trait choice">${choiceButtons(upper,`${key}:upper`)}</div><div class="hero-trait-choice-group lower" aria-label="Level ${level} lower trait choice">${choiceButtons(lower,`${key}:lower`)}</div>`;
    }
    return column(`LV${level}`,choiceMarkup,foot,{className:dualTraitHero?"dual-trait-tier":""});
  }).join("")}${extraTreeRow}`;
}


// Hero and Follower panels (src/follower-panel.js; 2026-10-15). Since the tabbed layout (2026-10-29) each is its own section
// tab (Hero, Follower), so both panels are always rendered; the old HERO | FOLLOWER strip is gone.
function activeBuildViewId(){ try{ return loadBuildLibrary().activeBuildId||""; }catch{ return ""; } }
function renderHeroPanel(){
  $("#hero-panel-hero").hidden=false; $("#follower-panel").hidden=false;
  $("#follower-panel").innerHTML=followerPanelMarkup({state:plannerState,planner:currentPlanner(),artwork});
}
function renderFollowerSelector(){ $("#follower-selector-grid").innerHTML=followerPickerMarkup(followerSelectorQuery,plannerState); }
// A follower skill slot opens the skill board's picker (#skill-selector) as selectorKind "follower-skill" (src/follower-panel.js followerSkillSelectorView; 2026-10-15 user request).
let followerSelectorSlot=0;
// The picker's editor draft { name, tier, affixes } of the highlighted skill (src/follower-panel.js followerSkillDraft): it opens on the
// slot's own skill, tier and affixes and resets to a newly highlighted skill's (the slot's values when it is the slot's skill).
let followerSelectorDraft=null;
function openFollowerSkillSelector(slot){ selectorKind="follower-skill"; followerSelectorSlot=slot; followerSelectorDraft=null; selectorTargetSetupName=null; selectorTargetSupportSlot=null; selectorQuery=""; selectorChoiceIndex=followerSelectorInitialIndex(plannerState,slot); $("#skill-selector-search").value=""; renderSkillSelector(); $("#skill-selector").showModal(); $("#skill-selector-search").focus(); }
function renderFollowerSkillSelector(){ const highlighted=followerSelectorEntries(plannerState,followerSelectorSlot)[selectorChoiceIndex]||null; if(followerSelectorDraft?.name!==highlighted?.name) followerSelectorDraft=highlighted?followerSkillDraft(plannerState,followerSelectorSlot,highlighted.name):null; const view=followerSkillSelectorView({state:plannerState,slot:followerSelectorSlot,query:selectorQuery,choiceIndex:selectorChoiceIndex,draft:followerSelectorDraft,artwork}); $("#skill-selector-title").textContent=view.title; $("#skill-selector-search").placeholder="Search skills…"; $("#skill-selector-results").innerHTML=view.resultsHtml; $("#skill-selector-detail").innerHTML=view.detailHtml; const confirm=$("[data-confirm-skill-selector]"); confirm.disabled=view.confirmDisabled; confirm.textContent=view.confirmLabel; }
function commitFollower(next,message){ plannerState.followers=next; persistPlannerState(); renderHeroPanel(); render(); renderConfiguration(); if(message)showToast(message); }

const memoryTypesByTier={level45:"Memory of Origin",level60:"Memory of Discipline",level75:"Memory of Progress"};
const heroMemoryIcons={
  "Memory of Origin":"./src/assets/tli/gear/Memory_Origin.webp",
  "Memory of Discipline":"./src/assets/tli/gear/Memory_Discipline.webp",
  "Memory of Progress":"./src/assets/tli/gear/Memory_Progress.webp"
};
const heroMemoryIcon=(type)=>heroMemoryIcons[type]||heroMemoryIcons["Memory of Origin"];
function heroMemoryTypeForTier(tier){ return memoryTypesByTier[String(tier||"").split(":").pop()]; }
function heroMemoryTierForType(type){
  const levelTier=Object.keys(memoryTypesByTier).find((tier)=>memoryTypesByTier[tier]===type);
  if(!levelTier)return null;
  const heroId=plannerState.hero.selectedHeroId;
  return heroId&&heroId!=="selena-sing-with-the-tide"?`${heroId}:${levelTier}`:levelTier;
}
function baseTraitMemory(){
  return plannerState.hero.memoryInventory?.find((memory)=>memory.id===plannerState.hero.baseTraitMemoryId)||null;
}
function canEquipBaseTraitMemory(memory){
  return memoryFitsBaseTraitSlot(memory,equippedBaseTraitSlot(plannerState.hero),Object.values(plannerState.hero.equippedMemoryIds||{}))&&!heroMemoryIsRevived(memory);
}
function baseTraitReduction(){
  const slot=equippedBaseTraitSlot(plannerState.hero),target=baseTraitMemory();
  if(!target||!memoryFitsBaseTraitSlot(target,slot,Object.values(plannerState.hero.equippedMemoryIds||{}))||heroMemoryIsRevived(target))return null;
  return slot.reduction;
}
function clearInvalidBaseTraitMemory(){
  if(plannerState.hero.baseTraitMemoryId&&baseTraitReduction()===null){plannerState.hero.baseTraitMemoryId="";plannerState.hero.baseTraitMemoryRoll=null;}
}
function heroMemoryIsRevived(memory){ return Boolean(memory&&(memory.revivalMethod&&memory.revivalMethod!=="none"||memory.waxAndWane||memory.risingMoon||memory.revivedAffix)); }
// idPrefix keeps the SVG ids unique when the same memory also shows on the Overview (both views are in the DOM).
function memorySocketRevivalBadge(memory,idPrefix=""){
  if(!heroMemoryIsRevived(memory))return "";
  const symbolId=`${idPrefix}memory-moon-${String(memory.id).replace(/[^a-z0-9_-]/gi,"")}`;
  return `<span class="hero-memory-revival-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><defs><linearGradient id="${symbolId}-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#c9efff"/><stop offset="1" stop-color="#65bdf0"/></linearGradient><mask id="${symbolId}-cut" maskUnits="userSpaceOnUse"><rect width="24" height="24" fill="#fff"/><circle cx="14.9" cy="9" r="5.9" fill="#000"/></mask></defs><circle class="moon-disc" cx="12" cy="12" r="10.2"/><circle class="moon-crescent" cx="12" cy="12" r="6.7" fill="url(#${symbolId}-shine)" mask="url(#${symbolId}-cut)"/></svg></span>`;
}
function memoryRevivalBadge(memory){return heroMemoryIsRevived(memory)?'<span class="memory-revival-badge"><span aria-hidden="true">☾</span> Revived</span>':"";}
function memoryRevivedDetailsMarkup(details){
  const lines=details.split(/\r?\n/).map((line)=>line.trim()).filter(Boolean);
  const effects=lines.filter((line)=>!/^Hero Trait Exclusive:/i.test(line));
  const exclusive=lines.find((line)=>/^Hero Trait Exclusive:/i.test(line));
  const trait=exclusive?.replace(/^Hero Trait Exclusive:\s*/i,"").split(/\s*\|\s*/);
  return `<div class="memory-revived-detail"><ul>${effects.map((line)=>`<li>${gameLineHtml("memory",line)}</li>`).join("")}</ul>${trait?`<div class="memory-revived-exclusive"><small>${t("Hero trait exclusive")}</small><span>${escapeHtml(trait.filter(Boolean).join(" · "))}</span></div>`:""}</div>`;
}
function memoryRevivedAffixMarkup(memory){
  const name=normalizeRevivedAffix(memory.revivedAffix),special=lunarPhaseRevivedAffixesSs13.includes(name);
  const effect=revivedAffixForMemoryType(memory.revivedAffix,memory.type,memory.revivedTier,memory.revivedRoll);
  const tier=revivedAffixTiers(name).length?memory.revivedTier:null;
  const rawDetails=lunarPhaseRevivedAffixDetailsSs13[name];
  const details=name?.startsWith("Artificial Moon:")
    ? rawDetails?.replace(/\s*Reduces the Base Stats and Random Affixes of Memories installed in this slot by \d+%/i,"")
    : rawDetails;
  return `<div class="memory-revived-effect ${special?"special":""}">${Number.isInteger(tier)?affixTierBadge(`T${tier}`):""}<span class="memory-revived-name">${gameLineHtml("memory",effect)}</span>${details?`<small class="memory-revived-hint">${t("Hold Alt for details")}</small>${memoryRevivedDetailsMarkup(details)}`:""}</div>`;
}
function otherEquippedRevivedMemory(memory){
  const equippedIds=[...Object.values(plannerState.hero.equippedMemoryIds||{}),plannerState.hero.baseTraitMemoryId];
  return heroMemoryIsRevived(memory)&&equippedIds.some((id)=>id&&id!==memory.id&&heroMemoryIsRevived(plannerState.hero.memoryInventory?.find((item)=>item.id===id)));
}
// Lunar Phase memories follow the selected hero loadout (user rule 2026-12-04; the UI layer only: normalizePlannerState, the planner
// calculation, imports and fixtures read the memory slots as stored). With a hero selected, a memory whose revived Lunar Phase belongs to
// another hero loadout can't be equipped into this hero's slots, and is unequipped from them (it stays in the inventory) when the hero or
// loadout changes, when an equipped memory is edited to such a phase, and once when a build loads; each unequip is saved like a user
// action. Any-hero phases (lunarPhaseHero null) always fit. A revived memory never sits in the base trait slot.
function lunarPhaseMismatch(memory){ return lunarPhaseConflict(memory,plannerState.hero?.selectedHeroId); }
function lunarPhaseRefusal(info){ return t("This memory's Lunar Phase belongs to {loadout}. Change the hero or the Lunar Phase affix to equip it.",{loadout:`${info.hero} – ${info.trait}`}); }
// Unequips the selected hero's mismatched Lunar Phase memories (state only; the caller saves and renders) and returns the toast, or "".
function unequipMismatchedLunarMemories(){
  const hero=plannerState.hero;
  if(!hero?.equippedMemoryIds)return "";
  const removed=mismatchedLunarSlots(hero,Object.values(memoryTypesByTier).map(heroMemoryTierForType));
  for(const {tier} of removed){
    if(hero.memories)hero.memories[tier]="";
    if(hero.memoryTraitLevels)hero.memoryTraitLevels[tier]=0;
    delete hero.equippedMemoryIds[tier];
  }
  if(!removed.length)return "";
  clearInvalidBaseTraitMemory();
  const names=removed.map(({memory})=>toastText(memory.name||memory.type)).join(", ");
  return removed.length===1
    ? t("{memory} unequipped: its Lunar Phase belongs to {loadout}",{memory:names,loadout:`${removed[0].info.hero} – ${removed[0].info.trait}`})
    : t("{memories} unequipped: their Lunar Phases belong to other hero loadouts",{memories:names});
}
function unequipHeroMemory(tier){
  if(!tier||!plannerState.hero.equippedMemoryIds?.[tier])return;
  hidePlannerTooltip();
  plannerState.hero.memories[tier]="";
  plannerState.hero.memoryTraitLevels[tier]=0;
  delete plannerState.hero.equippedMemoryIds[tier];
  clearInvalidBaseTraitMemory();
  persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();showToast("Hero memory unequipped");
}
function equipHeroMemory(memory){
  const tier=heroMemoryTierForType(memory?.type);
  if(!tier)return;
  const lunar=lunarPhaseMismatch(memory);
  if(lunar){showToast(lunarPhaseRefusal(lunar));return;}
  if(otherEquippedRevivedMemory(memory)){showToast("Only one revived memory can be equipped");return;}
  hidePlannerTooltip();
  plannerState.hero.equippedMemoryIds||={};
  plannerState.hero.equippedMemoryIds[tier]=memory.id;
  plannerState.hero.memories[tier]=memory.name;
  plannerState.hero.memoryTraitLevels[tier]=traitLevelBonusForEnhancement(memory.enhancementLevel);
  clearInvalidBaseTraitMemory();
  persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();showToast(t("{name} equipped", { name: toastText(memory.name) }));
}
function openHeroMemorySlot(memory,preferBase=false){
  const baseOpen=!plannerState.hero.baseTraitMemoryId&&canEquipBaseTraitMemory(memory);
  const tier=heroMemoryTierForType(memory?.type);
  const regularOpen=Boolean(tier&&!plannerState.hero.equippedMemoryIds?.[tier]&&!plannerState.hero.memories?.[tier]&&!otherEquippedRevivedMemory(memory));
  if(preferBase&&baseOpen)return "base";
  if(regularOpen)return tier;
  return baseOpen?"base":null;
}
function renderHeroMemoryInventory(){
  const inventory=plannerState.hero.memoryInventory||[];
  const equipped=plannerState.hero.equippedMemoryIds||{};
  const baseMode=activeHeroMemoryTier==="base",requiredType=equippedBaseTraitSlot(plannerState.hero)?.memoryType?.replace(/^Memory of /,"")||"";
  $("#hero-memory-title").textContent=baseMode?t("Hero Memories · Base Trait Slot"):t("Hero Memories"); $("#hero-memory-selector")?.classList.remove("memory-crafting");
  $("#hero-memory-content").innerHTML=`<div class="hero-memory-inventory"><div class="hero-memory-list">${baseMode?`<p class="hero-memory-slot-hint">${escapeHtml(t("This slot accepts {type}. Right-click any memory to equip it in an open compatible slot.",{type:displayGameText("memory",`Memory of ${requiredType}`)}))}</p>`:""}${inventory.length?inventory.map((memory)=>{const tier=Object.keys(equipped).find((key)=>equipped[key]===memory.id),baseEquipped=plannerState.hero.baseTraitMemoryId===memory.id,compatible=canEquipBaseTraitMemory(memory),disabled=baseMode?!compatible&&!baseEquipped:!tier&&otherEquippedRevivedMemory(memory),available=tier||baseEquipped||openHeroMemorySlot(memory,baseMode),lunar=!tier&&!baseMode&&lunarPhaseMismatch(memory);return `<article class="hero-memory-item memory-rarity-${escapeHtml(memory.rarity)} ${available&&!lunar?"":"incompatible"}" data-memory-inventory-id="${escapeHtml(memory.id)}"><img src="${heroMemoryIcon(memory.type)}" alt=""><div><strong>${gameName("memory",memory.name)}</strong><small>${gameName("memory",memory.type)} · ${escapeHtml(memoryRarityLabel(memory.rarity))}${tier?` · ${t("Equipped at Lv.{level}",{level:tier.match(/level(\d+)$/)?.[1]})}`:""}${baseEquipped?` · ${t("Base trait slot")}`:""}</small></div><button type="button" ${baseMode?`data-equip-base-memory="${escapeHtml(memory.id)}" ${disabled?`disabled title="${escapeHtml(t("Only a matching, unequipped memory fits this base trait slot"))}"`:""}`:`data-equip-crafted-memory="${escapeHtml(memory.id)}" ${lunar?`title="${escapeHtml(lunarPhaseRefusal(lunar))}" `:""}${disabled?`disabled title="${escapeHtml(t("Only one revived memory can be equipped"))}"`:""}`}>${t(baseMode?baseEquipped?"Unequip":compatible?"Equip":"Unavailable":tier?"Unequip":"Equip")}</button><button type="button" data-copy-crafted-memory="${escapeHtml(memory.id)}" aria-label="${escapeHtml(t("Copy"))} ${gameName("memory",memory.name)}">${t("Copy")}</button><button type="button" data-edit-crafted-memory="${escapeHtml(memory.id)}" aria-label="${escapeHtml(t("Edit"))} ${gameName("memory",memory.name)}">✎</button><button type="button" data-delete-crafted-memory="${escapeHtml(memory.id)}" aria-label="${escapeHtml(t("Delete"))} ${gameName("memory",memory.name)}">×</button></article>`;}).join(""):`<div class="hero-memory-empty">${t("No memories crafted yet")}<br><button type="button" class="button" data-craft-hero-memory>${t("Craft your first Memory")}</button></div>`}</div><div class="hero-memory-inventory-footer">${baseMode?plannerState.hero.baseTraitMemoryId?`<button type="button" class="button button-secondary" data-clear-base-memory>${t("Unequip slot")}</button>`:"":plannerState.hero.memories?.[activeHeroMemoryTier]?`<button type="button" class="button button-secondary" data-clear-hero-memory>${t("Unequip slot")}</button>`:""}<button type="button" class="button" data-craft-hero-memory>${t("Craft Memory")}</button></div></div>`;
}
function startHeroMemoryCraft(memory=null){
  editingMemoryId=memory?.id||null; memoryCraftRow=null; memoryPanelQuery="";
  memoryDraft=memory?structuredClone(memory):{id:"",name:"",type:activeHeroMemoryTier==="base"?(equippedBaseTraitSlot(plannerState.hero)?.memoryType||"Memory of Origin"):heroMemoryTypeForTier(activeHeroMemoryTier),rarity:"",baseStat:"",enhancementLevel:1,waxAndWane:false,risingMoon:false,revivedAffix:"",revivedTier:1,revivedRoll:null,fixedAffixes:["",""],randomAffixes:["",""],fixedTiers:[1,1],randomTiers:[0,0],fixedRolls:[null,null],randomRolls:[null,null],traitLevelBonus:1};
  memoryDraft.name=memoryDraft.type;
  const oldRevivedEntry=regularRevivedAffixesSs13.find((entry)=>entry.effect===memoryDraft.revivedAffix);
  memoryDraft.revivedTier=memoryDraft.revivedTier??oldRevivedEntry?.tier??1;
  memoryDraft.revivedRoll=memoryDraft.revivedRoll??(oldRevivedEntry?revivedAffixRollRange(oldRevivedEntry.effect)?.max:null)??null;
  memoryDraft.revivedAffix=memoryDraft.revivedAffix==="Artificial Moon"?`Artificial Moon: ${memoryDraft.type.replace(/^Memory of /,"")}`:normalizeRevivedAffix(memoryDraft.revivedAffix);
  if(memoryDraft.revivedAffix.startsWith("Artificial Moon:"))memoryDraft.revivedRoll=null;
  delete memoryDraft.revivalMethod;
  memoryDraft.risingMoon=Boolean(memoryDraft.risingMoon||memoryDraft.fixedTiers?.includes(0));
  memoryDraft.enhancementLevel=clampMemoryEnhancement(memoryDraft.enhancementLevel,memoryDraft.rarity);
  memoryDraft.traitLevelBonus=traitLevelBonusForEnhancement(memoryDraft.enhancementLevel);
  memoryDraft.fixedTiers||=[1,1];memoryDraft.randomTiers||=[0,0];memoryDraft.fixedRolls||=[null,null];memoryDraft.randomRolls||=[null,null];
  renderHeroMemoryCraft();
  focusPanelSearch($("#hero-memory-content"));
}
function memoryRollRange(effect){const match=effect.match(/\((-?\d+)[–-](-?\d+)\)/);return match?{min:Number(match[1]),max:Number(match[2])}:null;}
function rolledMemoryAffix(effect,roll){const range=memoryRollRange(effect);return range&&Number.isFinite(roll)?rolledMemoryAffixText(effect,roll):effect;}
const memoryAffixKey=(effect)=>effect.replace(/[-+%()–\d.]/g,"").replace(/\s+/g," ").trim().toLowerCase();
// A slot's tier choices by rarity (src/affix-tier-eligibility.js; affix tier audit 2026-10-26): fixed T0 is Rising Moon (Full Moon
// Revival, Ultimate), random T0 rolls only on Ultimate. A stored tier the rarity does not allow (keepTier) stays, flagged; each
// entry carries its flag ("" when allowed).
function memoryTierOptions(group,effect,keepTier=null){
  if(!effect)return [];
  const kind=group==="fixedAffixes"?"Fixed Affix":"Random Affix",key=memoryAffixKey(effect);
  const tiers=heroMemoryTierAffixesSs13.filter((entry)=>entry.type===memoryDraft.type&&entry.kind===kind&&memoryAffixKey(entry.effect)===key);
  if(group==="fixedAffixes"&&memoryDraft.risingMoon)tiers.push(...heroMemoryFixedT0AffixesSs13.filter((entry)=>entry.type===memoryDraft.type&&memoryAffixKey(entry.baseEffect)===key));
  return tiers.map((entry)=>({...entry,flag:memoryTierEligibility({kind,tier:entry.tier,rarity:memoryDraft.rarity,risingMoon:memoryDraft.risingMoon}).flag})).filter((entry)=>!entry.flag||entry.tier===keepTier).sort((a,b)=>b.tier-a.tier);
}
// The crafting preview's Trait Level: the same rule as the hover tooltip. Non-base form only when the edited memory sits in a
// 45 / 60 / 75 slot; otherwise (base slot, new or unequipped memory) the base-slot form.
function draftMemoryTraitLevelText(){
  if(!memoryDraft)return "";
  const nonBase=Boolean(editingMemoryId)&&plannerState.hero.baseTraitMemoryId!==editingMemoryId&&Object.values(plannerState.hero.equippedMemoryIds||{}).includes(editingMemoryId);
  const fixedAffixes=(memoryDraft.fixedAffixes||[]).map((value,index)=>value?memoryResolvedAffix("fixedAffixes",index):"");
  return memoryTraitLevelText({...memoryDraft,fixedAffixes},nonBase);
}
// The base trait slot in the crafting preview (user request 2026-11-13): opened from the base slot's inventory dialog, or editing the
// memory in that slot. A draft that fits shows its implicit and random affixes reduced, each with the game's "(−57%)" tag, at the
// slot's own reduction: the opening memory's revived roll (slot.reduction). Display only.
function draftBaseTraitContext(){
  const slot=equippedBaseTraitSlot(plannerState.hero);
  if(!slot||!memoryDraft)return null;
  if(activeHeroMemoryTier!=="base"&&!(editingMemoryId&&editingMemoryId===plannerState.hero.baseTraitMemoryId))return null;
  const fit=baseTraitSlotFit({...memoryDraft,id:editingMemoryId||memoryDraft.id},slot);
  const slotReduction=baseTraitSlotReduction(slot);
  return {fit,slotReduction,reduction:fit.fits?slotReduction:null};
}
function draftImplicitHtml(){
  const line=baseTraitReducedLine(memoryScaledBaseStat(memoryDraft.baseStat,memoryDraft.type,memoryDraft.enhancementLevel,memoryDraft.waxAndWane,memoryDraft.rarity),draftBaseTraitContext()?.reduction??null);
  return gameLineHtml("memory",line.text)+line.tagHtml;
}
function draftAffixRowHtml(group,index){
  const effect=memoryResolvedAffix(group,index),line=group==="randomAffixes"?baseTraitReducedLine(effect,draftBaseTraitContext()?.reduction??null):{text:effect,tagHtml:""};
  return memoryAffixRowContent(line.text,memoryDraft[group==="fixedAffixes"?"fixedTiers":"randomTiers"][index],line.tagHtml);
}
function memoryResolvedAffix(group,index){
  const effect=memoryDraft[group][index];if(!effect)return "";
  const tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers",rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls";
  const selectedTier=memoryDraft[tierGroup][index];
  const tierEffect=memoryTierOptions(group,effect,selectedTier).find((entry)=>entry.tier===selectedTier)?.effect||effect;
  const range=memoryRollRange(tierEffect),roll=memoryDraft[rollGroup][index];
  return rolledMemoryAffix(tierEffect,range&&Number.isFinite(roll)?Math.max(range.min,Math.min(range.max,roll)):roll);
}
function memoryAffixControl(group,index,value,label){
  const tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers",rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls",activeTier=memoryDraft[tierGroup][index],tiers=memoryTierOptions(group,value,activeTier),activeEffect=tiers.find((entry)=>entry.tier===activeTier)?.effect||value,activeFlag=tiers.find((entry)=>entry.tier===activeTier)?.flag||"",range=memoryRollRange(activeEffect),roll=memoryDraft[rollGroup]?.[index]??range?.max;
  const numericTiers=!range&&tiers.length>1&&tiers.every((entry)=>memoryTierNumericValue(entry.effect)!==null)&&new Set(tiers.map((entry)=>memoryTierNumericValue(entry.effect))).size===tiers.length;
  const tierValues=numericTiers?tiers.map((entry)=>memoryTierNumericValue(entry.effect)):[];
  const tierIndex=Math.max(0,tiers.findIndex((entry)=>entry.tier===activeTier));
  const controls=range?`<div class="memory-roll-controls"><input type="range" min="${range.min}" max="${range.max}" value="${roll}" data-memory-field="${rollGroup}.${index}" aria-label="${label} roll slider"><input type="number" min="${range.min}" max="${range.max}" step="1" value="${roll}" data-memory-field="${rollGroup}.${index}" aria-label="${label} roll value"></div>`:numericTiers?`<div class="memory-roll-controls"><input type="range" min="0" max="${tiers.length-1}" step="1" value="${tierIndex}" data-memory-tier-slider="${group}.${index}" aria-label="${label} tier value slider"><input type="number" min="${Math.min(...tierValues)}" max="${Math.max(...tierValues)}" step="any" value="${tierValues[tierIndex]}" data-memory-tier-value="${group}.${index}" aria-label="${label} tier value"></div>`:"";
  const chips=[...tiers].sort((a,b)=>a.tier-b.tier).map((entry)=>`<button type="button" class="affix-tier-badge craft-tier-chip tier-t${entry.tier}${entry.tier===activeTier?" active":""}${entry.flag?" craft-tier-chip-kept":""}" data-memory-tier-choice="${group}.${index}.${entry.tier}" aria-pressed="${entry.tier===activeTier}"${entry.flag?` title="${escapeHtml(memoryFlagText(entry.flag))}"`:""}>T${entry.tier}</button>`).join("");
  return `<label class="memory-slot-control">${chips?`<span class="craft-tier-chips memory-tier-row" role="group">${chips}</span>`:""}${activeFlag?`<small class="affix-level-warning">Kept as saved: T${escapeHtml(String(activeTier))} ${escapeHtml(activeFlag)}</small>`:""}${controls}</label>`;
}
function focusMemoryRollValue(field){
  const input=Array.from(document.querySelectorAll('#hero-memory-content input[type="number"]')).find((element)=>element.dataset.memoryField===field||element.dataset.memoryTierValue===field);
  if(input){input.focus();input.select();}
}
// A revived affix family's name: its game text, else the UI table (seven families have no game row of their own), else English.
function revivedAffixOptionName(name){ const shown=displayGameText("memory",name); return escapeHtml(shown!==name?shown:t(name)); }
// The English flags and labels of src/affix-tier-eligibility.js ("needs Epic or better", "needs Magic or better (a Normal memory has 0
// Fixed Affixes)", "+60% base stat") shown in the current language; anything else stays as it is.
function memoryFlagText(text){
  const value=String(text??"");
  if(currentLanguage()==="en")return value;
  const slot=/^needs (\w+) or better \(an? (\w+) memory has (\d+) (Fixed|Random) Affix(?:es)?\)$/.exec(value);
  if(slot)return t("needs {rarity} or better (a {current} memory has {count} {kind})",{rarity:t(slot[1]),current:t(slot[2]),count:slot[3],kind:t(`${slot[4]} Affixes`)});
  const better=/^needs (\w+) or better$/.exec(value); if(better)return t("needs {rarity} or better",{rarity:t(better[1])});
  const needs=/^needs (Ultimate|Rising Moon)$/.exec(value); if(needs)return t("needs {what}",{what:t(needs[1])});
  const base=/^([+-]\d+%) base stat$/.exec(value); if(base)return t("{percent} base stat",{percent:base[1]});
  return value;
}
// The Hero Memory crafter (user request 2026-12-04, "the hero memory crafter to match the new way we implemented with gear"): the gear
// item card's layout (src/craft-item-card.js, the panel styles of src/craft-affix-panel.js). A strip on top (type, rarity, base stat,
// enhancement level), the memory card on the left (Base Stat, Fixed Affixes, Random Affixes, Memory Revival; each filled row its tier
// chip, its line and its typed value) and the side panel on the right, always shown, listing the selected row's choices
// (src/memory-craft-panel.js: rows, fill target, next row, the same family once per kind). Every pick goes through the dialog's own
// draft update (updateMemoryDraftField), so the memory saved is the one the old form saved. The selected row and the panel's search are
// UI state, never on memoryDraft (Save spreads the draft).
let memoryCraftRow=null, memoryPanelQuery="", memoryRevivedTab=null, memoryRevivedTabRow=null;
const MEMORY_KIND_GROUP={fixed:"fixedAffixes",random:"randomAffixes"};
// Memory Revival by rarity (src/affix-tier-eligibility.js memoryRevivalOptions): a choice the rarity does not allow is not offered unless
// saved, and a saved one stays, flagged "Kept as saved: needs <rarity>".
function memoryRevivalFlagHtml(draft,option,label){ const text=memoryRevivalFlag(option,draft.rarity); return text?`<small class="affix-level-warning">${escapeHtml(t("Kept as saved: {label} {flag}",{label:t(label),flag:memoryFlagText(text)}))}</small>`:""; }
function memoryCanRevive(draft){ const allowed=memoryRevivalOptions(draft.rarity); return Boolean(allowed.revivedAffix||allowed.lunarPhase||allowed.artificialMoon); }
function memoryCraftRows(draft=memoryDraft){ return memoryCardRows({slots:memoryAffixSlots(draft.rarity),draft,revival:memoryCanRevive(draft)}); }
function memoryAffixPool(draft,kind){ const base=heroMemoryAffixesSs13.filter((entry)=>entry.type===draft.type&&entry.kind===kind); return kind==="Fixed Affix"&&draft.risingMoon?[...base,...heroMemoryFixedT0AffixesSs13.filter((entry)=>entry.type===draft.type&&!base.some((item)=>memoryAffixKey(item.effect)===memoryAffixKey(entry.baseEffect))).map((entry)=>({...entry,effect:entry.baseEffect}))]:base; }
// The tier a pick lands on: the family's best tier the rarity rolls (src/affix-tier-eligibility.js memoryRarityTiers, user decision
// 2026-12-04: Magic T3, Rare T2, Epic T1, Ultimate T1 fixed and T0 random); a Fixed T0 only by picking it (Rising Moon). options:
// memoryTierOptions' entries (flagged ones are a kept saved tier).
function memoryPickTier(group,options){ const allowed=options.filter((entry)=>!entry.flag), pool=group==="fixedAffixes"&&allowed.some((entry)=>entry.tier>=1)?allowed.filter((entry)=>entry.tier>=1):allowed; return pool.length?Math.min(...pool.map((entry)=>entry.tier)):0; }
// Wax and Wane and Rising Moon as small toggle chips in the Base Stat and Fixed Affixes headings (user request 2026-12-04), each its
// form checkbox (data-memory-field), shown when the rarity allows it or the memory holds it (then flagged as before).
function memoryHeadingChip(draft,field){
  const allowed=memoryRevivalOptions(draft.rarity); if(!allowed[field]&&!draft[field])return "";
  const on=Boolean(draft[field]), wax=field==="waxAndWane", label=wax?waxAndWaneLabel(draft.rarity,draft.enhancementLevel):"", percent=wax?(/^[+-]\d+%/.exec(label)?.[0]||""):"";
  const title=wax?memoryFlagText(label):t("T0 fixed affixes"), flag=on?memoryRevivalFlag(field,draft.rarity):"";
  return `<label class="memory-heading-chip${on?" on":""}${flag?" kept":""}" title="${escapeHtml(flag?`${title} · ${t("Kept as saved: {flag}",{flag:memoryFlagText(flag)})}`:title)}"><input type="checkbox" data-memory-field="${field}" ${on?"checked":""}><span class="memory-chip-switch" aria-hidden="true"></span>☾ ${escapeHtml(t(wax?"Wax and Wane":"Rising Moon"))}${percent?` ${escapeHtml(percent)}`:""}</label>`;
}
function memoryHeadingChipFlag(draft,field,label){ return draft[field]?memoryRevivalFlagHtml(draft,field,label):""; }
function memoryRevivedSlotControls(draft){
  const tiers=revivedAffixTiers(draft.revivedAffix),active=tiers.find((entry)=>entry.tier===draft.revivedTier)||tiers[0]; if(!active)return "";
  const range=revivedAffixRollRange(active.effect),roll=range?Math.max(range.min,Math.min(range.max,draft.revivedRoll??range.max)):null;
  return `<div class="memory-revived-controls"><span class="craft-tier-chips memory-tier-row" role="group">${tiers.map((entry)=>`<button type="button" class="affix-tier-badge craft-tier-chip tier-t${entry.tier}${entry.tier===active.tier?" active":""}" data-revived-tier="${entry.tier}" aria-pressed="${entry.tier===active.tier}">T${entry.tier}</button>`).join("")}</span>${range?`<div class="memory-roll-controls"><input type="range" min="${range.min}" max="${range.max}" value="${roll}" data-memory-field="revivedRoll" aria-label="${t("Revived affix roll slider")}"><input type="number" min="${range.min}" max="${range.max}" step="1" value="${roll}" data-memory-field="revivedRoll" aria-label="${t("Revived affix roll value")}"></div>`:""}</div>`;
}
// A row's typed value on the card: the roll of a ranged line, a tier's own number (a line whose tiers differ by a fixed number).
function memoryCardValueSpec(row,draft){
  if(row.kind==="revived"){ const tiers=revivedAffixTiers(draft.revivedAffix),active=tiers.find((entry)=>entry.tier===draft.revivedTier)||tiers[0],range=revivedAffixRollRange(active?.effect); return range?{value:Math.max(range.min,Math.min(range.max,draft.revivedRoll??range.max)),min:range.min,max:range.max}:null; }
  const group=row.group,tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers",rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls",tier=draft[tierGroup][row.index],tiers=memoryTierOptions(group,draft[group][row.index],tier),active=tiers.find((entry)=>entry.tier===tier),range=memoryRollRange(active?.effect||draft[group][row.index]);
  // The bounds over every tier the slot offers (a ranged tier's range, a fixed-number tier's number), so a typed value can move the tier.
  const bounds=tiers.flatMap((entry)=>{ const own=memoryRollRange(entry.effect); if(own)return [own.min,own.max]; const number=memoryTierNumericValue(entry.effect); return number===null?[]:[number]; });
  if(range){ const roll=draft[rollGroup][row.index]; return {value:Number.isFinite(roll)?Math.max(range.min,Math.min(range.max,roll)):range.max,min:Math.min(range.min,...bounds),max:Math.max(range.max,...bounds)}; }
  const number=memoryTierNumericValue(active?.effect||""); if(number===null||tiers.length<2||new Set(bounds).size<2)return null;
  return {value:number,min:Math.min(...bounds),max:Math.max(...bounds)};
}
// A stored tier the rarity does not roll stays (the calculation reads it as stored), flagged on its row: "T1 needs Epic or better".
function memoryStoredTierFlag(row,draft){ if(!row.filled||(row.kind!=="fixed"&&row.kind!=="random"))return ""; const tierGroup=row.group==="fixedAffixes"?"fixedTiers":"randomTiers", tier=draft[tierGroup][row.index], entry=memoryTierOptions(row.group,draft[row.group][row.index],tier).find((item)=>item.tier===tier); return entry?.flag?`T${tier} ${entry.flag}`:""; }
function memoryRowLabel(row){ return row.kind==="base"?t("Base Stat"):row.kind==="revived"?t("Revived Affix"):`${t(row.kind==="fixed"?"Fixed":"Random")} ${row.index+1}`; }
function memoryCardRowMarkup(row,draft,selected){
  const spec=row.filled&&row.kind!=="base"?memoryCardValueSpec(row,draft):null, flag=row.kind==="base"?"":row.kind==="revived"?(row.filled?memoryLunarHeroFlag(draft):""):memoryAffixSlotFlag(row.group,row.index,draft.rarity)||memoryStoredTierFlag(row,draft);
  const summary=!row.filled?`<span class="craft-card-empty">${escapeHtml(t(row.kind==="fixed"?"+ Add fixed affix":row.kind==="random"?"+ Add random affix":row.kind==="base"?"+ Add base stat":"+ Add revived affix"))}</span>`:row.kind==="base"?`<i class="craft-card-chip-space" aria-hidden="true"></i><span class="craft-card-text memory-implicit ${draft.waxAndWane?"wax-applied":""}">${draftImplicitHtml()}</span>`:row.kind==="revived"?memoryRevivedAffixMarkup(draft):draftAffixRowHtml(row.group,row.index);
  const value=spec?`<input type="number" class="craft-card-value-input" inputmode="decimal" data-memory-card-value="${row.key}" data-min="${spec.min}" data-max="${spec.max}" data-committed="${spec.value}" value="${spec.value}" aria-label="${escapeHtml(memoryRowLabel(row))}">`:"";
  return `<div class="craft-card-row${selected?" open":""}" data-card-row="${row.key}"><div class="craft-card-row-head"><button type="button" class="craft-card-row-button" data-memory-row="${row.key}" aria-pressed="${selected}" aria-label="${escapeHtml(memoryRowLabel(row))}"${row.filled?` title="${escapeHtml(t("Right-click to remove"))}"`:""}><span class="craft-card-row-summary"${row.filled&&row.kind!=="revived"?` data-memory-preview-affix="${row.group}.${row.index}"`:""}>${summary}</span></button><span class="craft-card-values">${value}</span></div>${flag?`<small class="affix-level-warning" data-memory-slot-flag="${row.group}.${row.index}">${escapeHtml(t("Kept as saved: {flag}",{flag:memoryFlagText(flag)}))}</small>`:""}</div>`;
}
// The planner's selected hero loadout (heroCatalogSs13 entry), or null.
function memorySelectedHero(){ return heroCatalogSs13.find((hero)=>hero.id===plannerState.hero?.selectedHeroId)||null; }
// The Revived Affix panel's tabs (user request 2026-12-04): "Revived Affix" (the regular ones) and "Lunar Phase", shown when the rarity can
// take a Lunar Phase or the memory holds one; it opens on the tab of the current revived choice, else Revived Affix.
function memoryLunarTabShown(draft){ const allowed=memoryRevivalOptions(draft.rarity); return lunarPhaseRevivedAffixesSs13.some((name)=>allowed[revivedAffixRevivalOption(name,true)])||lunarPhaseRevivedAffixesSs13.includes(draft.revivedAffix); }
function memoryRevivedPanelTab(draft){ const tab=memoryRevivedTab||(lunarPhaseRevivedAffixesSs13.includes(draft.revivedAffix)?"lunar":"regular"); return tab==="lunar"&&memoryLunarTabShown(draft)?"lunar":"regular"; }
// A saved Lunar Phase of another hero loadout than the selected one stays, flagged on its card row: "<Hero – Loadout>'s Lunar Phase".
function memoryLunarHeroFlag(draft){ const hero=memorySelectedHero(), info=lunarPhaseHero(draft.revivedAffix); return hero&&info&&info.loadoutId!==hero.id?t("{hero}'s Lunar Phase",{hero:`${info.hero} – ${info.trait}`}):""; }
// The panel's options for the selected row: [{ value, text (HTML), search, tier, checked }] and the group headings of the revived list.
function memoryPanelOptions(row,rows,draft){
  if(!row)return [];
  if(row.kind==="base")return heroMemoryAffixesSs13.filter((entry)=>entry.type===draft.type&&entry.kind==="Base Stats").map((entry)=>({value:entry.effect,group:"",text:gameLineHtml("memory",memoryScaledBaseStat(entry.effect,draft.type,draft.enhancementLevel,draft.waxAndWane,draft.rarity)),search:`${entry.effect} ${memoryBaseStatLabel(entry.effect)}`,tier:null,checked:draft.baseStat===entry.effect}));
  if(row.kind==="revived"){
    const allowed=memoryRevivalOptions(draft.rarity), option=(name,group)=>{ const first=revivedAffixTiers(name)[0]; return {value:name,group,text:`${revivedAffixOptionName(name)}${first?`<small class="memory-panel-option-line">${gameLineHtml("memory",first.effect)}</small>`:""}`,search:`${name} ${first?.effect||""}`,tier:first?String(first.tier):null,checked:draft.revivedAffix===name}; };
    const known=regularRevivedAffixNamesSs13.includes(draft.revivedAffix)||lunarPhaseRevivedAffixesSs13.includes(draft.revivedAffix);
    if(memoryRevivedPanelTab(draft)==="lunar"){
      // Lunar Phase follows the hero loadout (user decision 2026-12-04; the data names a loadout per phase, src/hero-exclusive-revivals.js
      // lunarPhaseHero): the selected loadout's phases, then the ones every hero can take, as one flat list with no headings (the panel's
      // note names the loadout); with no hero, all of them under their loadout's heading. A saved phase of another loadout stays (checked,
      // flagged on its row).
      const hero=memorySelectedHero(), byHero=(name)=>lunarPhaseHero(name);
      const names=lunarPhaseRevivedAffixesSs13.filter((name)=>(allowed[revivedAffixRevivalOption(name,true)]||draft.revivedAffix===name)&&(!hero||!byHero(name)||byHero(name).loadoutId===hero.id||draft.revivedAffix===name));
      const label=(name)=>{ const info=byHero(name); return info?`${info.hero} – ${info.trait}`:t("Any hero"); };
      const rank=(name)=>{ const info=byHero(name); return !info?2:hero?(info.loadoutId===hero.id?0:3):0; };
      const ordered=[...names].sort((a,b)=>rank(a)-rank(b)||(byHero(a)?.hero||"").localeCompare(byHero(b)?.hero||"")||(byHero(a)?.trait||"").localeCompare(byHero(b)?.trait||"")||names.indexOf(a)-names.indexOf(b));
      return ordered.map((name)=>option(name,hero?"":label(name)));
    }
    const regular=regularRevivedAffixNamesSs13.filter((name)=>allowed.revivedAffix||draft.revivedAffix===name).map((name)=>option(name,""));
    return [...regular,...(draft.revivedAffix&&!known?[{value:draft.revivedAffix,group:"",text:escapeHtml(t("Saved effect")),search:draft.revivedAffix,tier:null,checked:true}]:[])];
  }
  const group=row.group;
  // A family the rarity cannot roll at any tier is not offered (user request 2026-12-04), unless the memory holds it (kept, flagged).
  return memoryAffixPool(draft,row.kind==="fixed"?"Fixed Affix":"Random Affix").filter((entry)=>memoryTierOptions(group,entry.effect).length||memoryFamilyRow(rows,row.kind,entry.effect,draft)).map((entry)=>{ const options=memoryTierOptions(group,entry.effect),tier=memoryPickTier(group,options),effect=options.find((item)=>item.tier===tier)?.effect||entry.effect;
    return {value:entry.effect,group:"",text:gameLineHtml("memory",effect),search:[entry.effect,...options.map((item)=>item.effect)].join(" "),tier:options.length?String(tier):null,checked:Boolean(memoryFamilyRow(rows,row.kind,entry.effect,draft))}; });
}
function memoryPanelMarkup(row,rows,draft){
  if(memoryRevivedTabRow!==row?.key){ memoryRevivedTab=null; memoryRevivedTabRow=row?.key??null; }
  const options=memoryPanelOptions(row,rows,draft); let lastGroup=null;
  const revivedTab=row?.kind==="revived"?memoryRevivedPanelTab(draft):null, hero=memorySelectedHero();
  const tabs=revivedTab?`<div class="craft-affix-panel-tabs" role="tablist">${[["regular","Revived Affix"],...(memoryLunarTabShown(draft)?[["lunar","Lunar Phase"]]:[])].map(([key,label])=>`<button type="button" role="tab" class="craft-affix-panel-tab" data-memory-panel-tab="${key}" aria-selected="${revivedTab===key}">${t(label)}</button>`).join("")}</div>`:"";
  const note=revivedTab==="lunar"?`<p class="craft-affix-panel-note">${escapeHtml(hero?t("Lunar Phases for {hero}",{hero:`${hero.name} – ${hero.trait}`}):t("All heroes"))}</p>`:"";
  const list=options.map((option)=>{ const heading=option.group&&option.group!==lastGroup?`<p class="craft-affix-panel-group">${escapeHtml(option.group)}</p>`:""; lastGroup=option.group; return `${heading}<button type="button" class="craft-affix-option${option.checked?" checked":""}" data-memory-panel-option="${escapeHtml(option.value)}" data-search-text="${escapeHtml(option.search)}" aria-pressed="${option.checked}"><span class="craft-affix-option-text">${option.text}</span>${option.tier!=null?affixTierBadge(`T${option.tier}`):`<i class="craft-card-chip-space" aria-hidden="true"></i>`}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`; }).join("");
  const filled=Boolean(row?.filled), host=!row||row.kind==="base"?"":row.kind==="revived"?(filled?`${memoryRevivedSlotControls(draft)}${draft.revivedAffix?memoryRevivalFlagHtml(draft,revivedAffixRevivalOption(draft.revivedAffix,lunarPhaseRevivedAffixesSs13.includes(draft.revivedAffix)),revivedAffixRevivalOption(draft.revivedAffix,lunarPhaseRevivedAffixesSs13.includes(draft.revivedAffix))==="revivedAffix"?"Revived Affix":draft.revivedAffix):""}`:""):(filled?memoryAffixControl(row.group,row.index,draft[row.group][row.index],memoryRowLabel(row)):"");
  return `<aside class="craft-affix-panel memory-affix-panel" data-memory-panel data-slot-empty="${!filled}" aria-label="${escapeHtml(t("Possible Affixes"))}">${tabs}<label class="craft-affix-panel-search"><span aria-hidden="true">⌕</span><input type="search" data-affix-panel-search tabindex="-1" value="${escapeHtml(memoryPanelQuery)}" placeholder="${escapeHtml(t("Search affixes…"))}" aria-label="${escapeHtml(t("Search affixes…"))}" autocomplete="off" spellcheck="false"></label><div class="craft-affix-panel-head"><span>${t(row?.kind==="revived"?(revivedTab==="lunar"?"Lunar Phase":"Revived Affix"):row?.kind==="base"?"Base Stat":"Possible Affixes")}</span><small>${row?.kind==="base"?"":t("Highest Tier")}</small></div><div class="craft-affix-panel-list" data-affix-panel-list>${note}${list||`<p class="craft-affix-panel-none">${escapeHtml(t(row?"No affixes of this kind for this memory.":"Normal memories have no Fixed or Random affixes"))}</p>`}</div><p class="craft-affix-panel-none" data-affix-panel-nomatch hidden>${t("No matching affixes")}</p><section class="craft-affix-panel-slot">${row?`<h4>${escapeHtml(t("Selected slot: {slot}",{slot:memoryRowLabel(row)}))}</h4>`:""}<p class="craft-affix-panel-empty">${t("Pick an affix above for this slot.")}</p>${host}${filled?`<div class="craft-card-picker-actions"><button type="button" class="craft-card-clear" data-memory-row-clear="${row.key}">${t("Remove")}</button></div>`:""}</section></aside>`;
}
// A re-render removes a focused box, whose blur can fire its change (and so another render) while innerHTML is being replaced: skip that one.
let memoryCraftRendering=false;
function renderHeroMemoryCraft(){
  if(memoryCraftRendering)return; memoryCraftRendering=true; try{ renderHeroMemoryCraftNow(); } finally { memoryCraftRendering=false; }
}
function renderHeroMemoryCraftNow(){
  const draft=memoryDraft,maxEnhancement=memoryMaxEnhancementForRarity(draft.rarity),content=$("#hero-memory-content");
  const scrolls=["[data-memory-card-scroll]","[data-affix-panel-list]"].map((selector)=>content.querySelector(`.memory-card-crafter ${selector}`)?.scrollTop??0);
  const baseContext=draftBaseTraitContext(),slots=memoryAffixSlots(draft.rarity),rows=memoryCraftRows(draft);
  memoryCraftRow=keptMemoryRow(rows,memoryCraftRow); const row=rows.find((entry)=>entry.key===memoryCraftRow)||null;
  $("#hero-memory-title").textContent=editingMemoryId?t("Edit Memory"):t("Craft Memory");
  $("#hero-memory-selector")?.classList.add("memory-crafting");
  // The strip (user request 2026-12-04): the memory types as picture tiles and the rarities as text boxes in their colours; the base stat
  // and the enhancement level sit on the card. The tiles and boxes are the form's own data-memory-type / data-memory-rarity controls.
  const strip=`<div class="craft-card-strip memory-craft-strip" data-rarity="${escapeHtml(draft.rarity||"")}"><div class="memory-type-tiles" role="group" aria-label="${escapeHtml(t("Memory Type"))}">${Object.values(memoryTypesByTier).map((type)=>`<button type="button" class="memory-type-tile${draft.type===type?" active":""}" data-memory-type="${escapeHtml(type)}" aria-pressed="${draft.type===type}"><img src="${heroMemoryIcon(type)}" alt=""><span>${escapeHtml(displayGameText("memory",type).replace(/^Memory of /,""))}</span></button>`).join("")}</div><div class="memory-rarity-boxes" role="group" aria-label="${escapeHtml(t("Crafting Rarity"))}">${MEMORY_RARITIES.map(({key,label})=>`<button type="button" class="memory-rarity-box memory-rarity-${key}${draft.rarity===key?" active":""}" data-memory-rarity="${key}" aria-pressed="${draft.rarity===key}">${escapeHtml(t(label))}</button>`).join("")}</div></div>`;
  const section=(key,label,count,body,headingExtra="")=>cardSectionMarkup({key,label,count,rows:body,headingExtra});
  const affixRows=(kind)=>rows.filter((entry)=>entry.kind===kind).map((entry)=>memoryCardRowMarkup(entry,draft,entry.key===memoryCraftRow)).join("");
  const revivalSection=memoryCanRevive(draft)||draft.revivedAffix;
  const enhancement=`<div class="memory-card-enhancement"><span>${t("Enhancement Level")}</span><span class="memory-roll-controls memory-enhancement-controls"><input type="range" min="1" max="${maxEnhancement}" step="1" value="${draft.enhancementLevel}" data-memory-field="enhancementLevel" aria-label="${t("Enhancement level slider")}"><input type="number" class="craft-card-value-input" min="1" max="${maxEnhancement}" step="1" value="${draft.enhancementLevel}" data-memory-field="enhancementLevel" data-memory-tab aria-label="${t("Enhancement level value")}"></span><small>/ ${maxEnhancement}</small></div>`;
  const card=`<div class="craft-card-wrap"><article class="craft-item-card hero-memory-preview memory-craft-card memory-rarity-${escapeHtml(draft.rarity||"normal")}" data-memory-card><header class="craft-card-head memory-card-head"><img src="${heroMemoryIcon(draft.type)}" alt=""><div><strong>${gameName("memory",draft.type)}</strong><small>${escapeHtml(t(memoryRarityLabel(draft.rarity||"normal")))} · ${escapeHtml(t("HERO MEMORY"))}</small></div>${memoryRevivalBadge(draft)}</header><div class="craft-card-body item-mod-sections" data-memory-card-scroll>${enhancement}<p class="memory-card-levels"><span data-memory-trait-preview>${t("Trait Level")} <b class="memory-trait-bonus">${draftMemoryTraitLevelText()}</b></span>${baseContext?`<br>${baseTraitSlotNoteHtml(baseContext.fit,baseContext.slotReduction)}`:""}</p>${section("base",t("Base Stat"),"",`${memoryHeadingChipFlag(draft,"waxAndWane","Wax and Wane")}${affixRows("base")}`,memoryHeadingChip(draft,"waxAndWane"))}${revivalSection?section("revival",t("Memory Revival"),"",affixRows("revived")):""}${slots.fixed||draft.fixedAffixes.some(Boolean)||draft.risingMoon?section("fixed",t("Fixed Affixes"),`${draft.fixedAffixes.filter(Boolean).length}/${slots.fixed}`,`${memoryHeadingChipFlag(draft,"risingMoon","Rising Moon")}${affixRows("fixed")}`,memoryHeadingChip(draft,"risingMoon")):""}${slots.random||draft.randomAffixes.some(Boolean)?section("random",t("Random Affixes"),`${draft.randomAffixes.filter(Boolean).length}/${slots.random}`,affixRows("random")):""}${!slots.fixed&&!slots.random?`<p class="muted memory-no-affix-slots">${escapeHtml(t("Normal memories have no Fixed or Random affixes"))}</p>`:""}</div></article></div>`;
  content.innerHTML=`<div class="hero-memory-craft item-card-crafter craft-affix-panel-open memory-card-crafter">${strip}<div class="craft-card-stage">${card}${memoryPanelMarkup(row,rows,draft)}</div><div class="hero-memory-craft-actions"><button type="button" class="button button-secondary" data-back-hero-memory>${t("Cancel")}</button><button type="button" class="button" data-save-crafted-memory ${draft.rarity&&draft.baseStat?"":"disabled"}>${t(editingMemoryId?"Save Changes":"Craft")}</button></div></div>`;
  ["[data-memory-card-scroll]","[data-affix-panel-list]"].forEach((selector,index)=>{ const element=content.querySelector(`.memory-card-crafter ${selector}`); if(element)element.scrollTop=scrolls[index]; });
  applyPanelSearch(content.querySelector("[data-memory-panel]"));
}
// A row's value through the form's own update (the select change the old form made): an affix (its default tier and roll) or the revived
// affix; "" clears it.
function setMemoryRowValue(key,value){ const [kind,indexText]=String(key).split("-"), field=kind==="base"?"baseStat":kind==="revived"?"revivedAffix":`${MEMORY_KIND_GROUP[kind]}.${indexText}`; updateMemoryDraftField({dataset:{memoryField:field},type:"select-one",value}); }
function toggleMemoryPanelOption(value){
  const rows=memoryCraftRows(), row=rows.find((entry)=>entry.key===memoryCraftRow); if(!row)return;
  const step=memoryPanelToggle({rows,selectedKey:memoryCraftRow,kind:row.kind,value,draft:memoryDraft}); if(!step)return;
  setMemoryRowValue(step.key,step.action==="add"?value:"");
  memoryCraftRow=step.nextSelected; if(step.nextSelected!==row.key)memoryPanelQuery="";
  renderHeroMemoryCraft();
  const again=[...document.querySelectorAll("#hero-memory-content [data-memory-panel-option]")].find((element)=>element.dataset.memoryPanelOption===value); focusPanelSearch($("#hero-memory-content"))||(again||$(`#hero-memory-content [data-memory-row="${memoryCraftRow}"]`))?.focus({preventScroll:true});
}
// A typed value on the card: a ranged line's roll (the tier holding it, src/craft-item-card.js chooseTierAndValue), or a tier's own number.
function commitMemoryCardValue(input){
  if(!memoryDraft)return false; const key=input.dataset.memoryCardValue, value=Number(input.value);
  if(input.value===""||!Number.isFinite(value)||String(value)===input.dataset.committed){ input.value=input.dataset.committed??input.value; return false; }
  if(key==="revived"){ const tiers=revivedAffixTiers(memoryDraft.revivedAffix).map((entry)=>({key:entry.tier,ranges:[revivedAffixRollRange(entry.effect)],eligible:true})).filter((entry)=>entry.ranges[0]); const pick=chooseTierAndValue({tiers,currentKey:memoryDraft.revivedTier,value}); if(!pick)return false; memoryDraft.revivedTier=pick.key; memoryDraft.revivedRoll=pick.value; }
  else { const [kind,indexText]=key.split("-"), index=Number(indexText), group=MEMORY_KIND_GROUP[kind], tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers", rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls", tiers=memoryTierOptions(group,memoryDraft[group][index],memoryDraft[tierGroup][index]);
    // A tier that writes a fixed number holds just that number (the Random tiers below T0 often do).
    const ranged=tiers.map((entry)=>{ const range=memoryRollRange(entry.effect), number=range?null:memoryTierNumericValue(entry.effect); return {key:entry.tier,ranges:[range||(number===null?null:{min:number,max:number})],rolled:Boolean(range),eligible:!entry.flag}; }).filter((entry)=>entry.ranges[0]);
    if(ranged.some((entry)=>entry.rolled)){ const pick=chooseTierAndValue({tiers:ranged,currentKey:memoryDraft[tierGroup][index],value}); if(!pick)return false; memoryDraft[tierGroup][index]=pick.key; memoryDraft[rollGroup][index]=ranged.find((entry)=>entry.key===pick.key)?.rolled?pick.value:null; }
    else { const entry=closestMemoryTier(tiers,value); if(!entry)return false; memoryDraft[tierGroup][index]=entry.tier; memoryDraft[rollGroup][index]=null; } }
  input.dataset.committed=input.value; renderHeroMemoryCraft(); return true;
}
// The Enhancement Level box is not a Tab stop (user request 2026-12-04): Tab cycles the affix values only.
function memoryCardValueChain(){ return numberTabChain($("#hero-memory-content [data-memory-card]")).filter((element)=>element.matches("[data-memory-card-value]")); }
function updateMemoryDraftField(input){
  if(!memoryDraft)return;
  const field=input.dataset.memoryField;
  const value=input.type==="checkbox"?input.checked:input.type==="range"||input.type==="number"?Number(input.value):input.value;
  if(/^(fixedAffixes|randomAffixes|fixedRolls|randomRolls)\./.test(field||"")){
    const [group,indexText]=field.split("."),index=Number(indexText);
    if(group==="fixedRolls"||group==="randomRolls"){
      const affixGroup=group==="fixedRolls"?"fixedAffixes":"randomAffixes",tierGroup=group==="fixedRolls"?"fixedTiers":"randomTiers",tiers=memoryTierOptions(affixGroup,memoryDraft[affixGroup][index],memoryDraft[tierGroup][index]);
      const effect=tiers.find((entry)=>entry.tier===memoryDraft[tierGroup][index])?.effect||memoryDraft[affixGroup][index],range=memoryRollRange(effect);
      memoryDraft[group][index]=range?Math.max(range.min,Math.min(range.max,value)):value;
    }else{
      memoryDraft[group][index]=value;
      const rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls",tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers";
      // The family's best tier the rarity rolls (memoryPickTier; Fixed T0 only by picking it).
      const options=memoryTierOptions(group,value), chosen=memoryPickTier(group,options);
      memoryDraft[tierGroup][index]=chosen;
      memoryDraft[rollGroup][index]=memoryRollRange(options.find((entry)=>entry.tier===chosen)?.effect||value)?.max??null;
    }
  }
  else if(field==="revivedAffix"){
    memoryDraft.revivedAffix=value;
    memoryDraft.revivedTier=1;
    memoryDraft.revivedRoll=revivedAffixRollRange(revivedAffixTiers(value)[0]?.effect)?.max??null;
  }
  else if(field==="revivedRoll"){
    const effect=revivedAffixTiers(memoryDraft.revivedAffix).find((entry)=>entry.tier===memoryDraft.revivedTier)?.effect;
    const range=revivedAffixRollRange(effect);
    memoryDraft.revivedRoll=range?Math.max(range.min,Math.min(range.max,value)):null;
  }
  else memoryDraft[field]=field==="enhancementLevel"?clampMemoryEnhancement(value,memoryDraft.rarity):value;
  if(field==="risingMoon"&&!value){memoryDraft.fixedAffixes=memoryDraft.fixedAffixes.map((effect)=>effect&&!heroMemoryTierAffixesSs13.some((entry)=>entry.type===memoryDraft.type&&entry.kind==="Fixed Affix"&&memoryAffixKey(entry.effect)===memoryAffixKey(effect))?"":effect);memoryDraft.fixedTiers=memoryDraft.fixedTiers.map((tier)=>tier===0?1:tier);}
  if(field==="enhancementLevel")memoryDraft.traitLevelBonus=traitLevelBonusForEnhancement(memoryDraft.enhancementLevel);
}
function updateMemoryAffixPreview(group,index){
  const preview=$("#hero-memory-content .hero-memory-preview")?.querySelector(`[data-memory-preview-affix="${group}.${index}"]`);
  if(preview)preview.innerHTML=draftAffixRowHtml(group,index);
}
document.addEventListener("input",(event)=>{
  const tierSlider=event.target.closest("#hero-memory-content [data-memory-tier-slider]");
  if(tierSlider){
    const [group,indexText]=tierSlider.dataset.memoryTierSlider.split("."),index=Number(indexText),tiers=memoryTierOptions(group,memoryDraft[group][index],memoryDraft[group==="fixedAffixes"?"fixedTiers":"randomTiers"][index]),entry=tiers[Number(tierSlider.value)];
    if(entry){memoryDraft[group==="fixedAffixes"?"fixedTiers":"randomTiers"][index]=entry.tier;memoryDraft[group==="fixedAffixes"?"fixedRolls":"randomRolls"][index]=null;const number=tierSlider.parentElement.querySelector("[data-memory-tier-value]");if(number)number.value=memoryTierNumericValue(entry.effect);tierSlider.closest("label").querySelectorAll("[data-memory-tier-choice]").forEach((button)=>button.classList.toggle("active",Number(button.dataset.memoryTierChoice.split(".")[2])===entry.tier));updateMemoryAffixPreview(group,index);}
    return;
  }
  if(!event.target.matches("#hero-memory-content [data-memory-field]"))return;
  if(event.target.type==="number"&&event.target.value==="")return;
  updateMemoryDraftField(event.target);
  const roll=event.target.dataset.memoryField?.match(/^(fixedRolls|randomRolls)\.(\d+)$/);
  if(roll){event.target.closest(".memory-roll-controls")?.querySelectorAll(`[data-memory-field="${roll[1]}.${roll[2]}"]`).forEach((control)=>{if(control!==event.target)control.value=memoryDraft[roll[1]][Number(roll[2])];});updateMemoryAffixPreview(roll[1]==="fixedRolls"?"fixedAffixes":"randomAffixes",Number(roll[2]));}
  if(event.target.dataset.memoryField==="revivedRoll"){
    event.target.closest(".memory-roll-controls")?.querySelectorAll('[data-memory-field="revivedRoll"]').forEach((control)=>{if(control!==event.target)control.value=memoryDraft.revivedRoll;});
    const preview=$("#hero-memory-content .memory-revived-effect .memory-revived-name");
    if(preview)preview.textContent=revivedAffixForMemoryType(memoryDraft.revivedAffix,memoryDraft.type,memoryDraft.revivedTier,memoryDraft.revivedRoll);
  }
  if(event.target.dataset.memoryField==="enhancementLevel"){
    event.target.closest(".memory-enhancement-controls")?.querySelectorAll('[data-memory-field="enhancementLevel"]').forEach((control)=>{if(control!==event.target)control.value=memoryDraft.enhancementLevel;});
    const label=event.target.closest("label")?.querySelector("strong");if(label)label.textContent=`Lv.${memoryDraft.enhancementLevel}`;
    const level=$("#hero-memory-content [data-memory-enhancement-preview]"),trait=$("#hero-memory-content [data-memory-trait-preview]");
    if(level)level.textContent=`Enhancement Level ${memoryDraft.enhancementLevel}/${memoryMaxEnhancementForRarity(memoryDraft.rarity)}`;
    if(trait)trait.innerHTML=`Trait Level <b class="memory-trait-bonus">${draftMemoryTraitLevelText()}</b>`;
    const implicit=$("#hero-memory-content .memory-implicit");if(implicit)implicit.innerHTML=draftImplicitHtml();
  }
});
document.addEventListener("change",(event)=>{
  const tierControl=event.target.closest("#hero-memory-content [data-memory-tier-slider],#hero-memory-content [data-memory-tier-value]");
  if(tierControl){
    const id=tierControl.dataset.memoryTierSlider||tierControl.dataset.memoryTierValue,[group,indexText]=id.split("."),index=Number(indexText),tiers=memoryTierOptions(group,memoryDraft[group][index],memoryDraft[group==="fixedAffixes"?"fixedTiers":"randomTiers"][index]);
    const entry=tierControl.dataset.memoryTierValue!==undefined?closestMemoryTier(tiers,tierControl.value):tiers[Number(tierControl.value)];
    if(entry)memoryDraft[group==="fixedAffixes"?"fixedTiers":"randomTiers"][index]=entry.tier;
    const scroll=$("#hero-memory-content .hero-memory-form")?.scrollTop||0;renderHeroMemoryCraft();($("#hero-memory-content .hero-memory-form")||{}).scrollTop=scroll;return;
  }
  if(!event.target.matches("#hero-memory-content [data-memory-field]"))return;
  updateMemoryDraftField(event.target);
  const scroll=$("#hero-memory-content .hero-memory-form")?.scrollTop||0;
  renderHeroMemoryCraft();
  ($("#hero-memory-content .hero-memory-form")||{}).scrollTop=scroll;
});

// The memory crafter's strip selects, panel search and the card's typed values (renderHeroMemoryCraft).
$("#hero-memory-content")?.addEventListener("change",(event)=>{
  if(!memoryDraft)return;
  const type=event.target.closest("[data-memory-strip-type]"); if(type){ if(memoryDraft.type!==type.value){ memoryDraft.type=type.value; memoryDraft.name=type.value; memoryDraft.baseStat=""; renderHeroMemoryCraft(); } return; }
  const rarity=event.target.closest("[data-memory-strip-rarity]"); if(rarity){ if(!rarity.value)return; const rarityChanged=memoryDraft.rarity!==rarity.value; memoryDraft.rarity=rarity.value; if(rarityChanged)trimMemoryDraftToRarity(memoryDraft); memoryDraft.enhancementLevel=clampMemoryEnhancement(memoryDraft.enhancementLevel,memoryDraft.rarity); memoryDraft.traitLevelBonus=traitLevelBonusForEnhancement(memoryDraft.enhancementLevel); renderHeroMemoryCraft(); return; }
  const value=event.target.closest("[data-memory-card-value]"); if(value){ const key=value.dataset.memoryCardValue; if(commitMemoryCardValue(value))$(`#hero-memory-content [data-memory-card-value="${key}"]`)?.focus({preventScroll:true}); }
});
// Right-click on a filled memory row (base stat, revived, fixed, random) removes it as the panel's Remove does (user request 2026-12-04).
$("#hero-memory-content")?.addEventListener("contextmenu",(event)=>{
  if(!memoryDraft||event.target.closest?.("input,select,textarea"))return;
  const key=event.target.closest?.("[data-memory-card] [data-card-row]")?.dataset.cardRow, row=key&&memoryCraftRows().find((entry)=>entry.key===key); if(!row?.filled)return;
  event.preventDefault(); setMemoryRowValue(key,""); memoryCraftRow=key; renderHeroMemoryCraft(); $(`#hero-memory-content [data-memory-row="${key}"]`)?.focus({preventScroll:true});
});
$("#hero-memory-content")?.addEventListener("input",(event)=>{ if(memoryDraft&&event.target.matches?.("[data-affix-panel-search]")){ memoryPanelQuery=event.target.value; applyPanelSearch(event.target.closest("[data-memory-panel]")); } });
// Tab moves only through the card's typed values, wrapping (as the gear crafter, user request 2026-12-03); from a strip or panel box to
// the first value after the selected row. Enter commits a typed value, Esc puts back its last committed value.
function memoryCardKeydown(event){
  if(!memoryDraft||!$("#hero-memory-content .memory-card-crafter")||event.target.closest?.(".craft-cost-box,#select-search-popover"))return;
  const active=document.activeElement, isValue=active instanceof HTMLInputElement&&active.matches("[data-memory-card-value]");
  if(isValue&&event.key==="Enter"){ event.preventDefault(); const key=active.dataset.memoryCardValue; if(commitMemoryCardValue(active))$(`#hero-memory-content [data-memory-card-value="${key}"]`)?.select(); return; }
  if(isValue&&event.key==="Escape"&&active.value!==active.dataset.committed){ event.preventDefault(); event.stopPropagation(); active.value=active.dataset.committed; active.select(); return; }
  if(event.key!=="Tab"||event.altKey||event.ctrlKey||event.metaKey)return;
  const chain=memoryCardValueChain(); if(!chain.length)return;
  const beside=!isValue&&active instanceof HTMLInputElement&&active.type==="number"&&Boolean(active.closest("#hero-memory-content .craft-card-strip,#hero-memory-content [data-memory-panel]"));
  const target=cardTabTarget({chain,active,backward:event.shiftKey,anchor:beside?$(`#hero-memory-content [data-card-row="${memoryCraftRow}"]`):null,follows:followsInDocument,contains:containsElement}); if(!target)return;
  event.preventDefault(); event.stopPropagation();
  const index=chain.indexOf(target), targetKey=target.dataset.memoryCardValue; if(isValue)commitMemoryCardValue(active); else if(active instanceof HTMLInputElement&&active.type==="number")active.blur();
  const next=$(`#hero-memory-content [data-memory-card-value="${targetKey}"]`)||memoryCardValueChain()[index]; next?.focus(); next?.select?.();
}
$("#hero-memory-selector")?.addEventListener("keydown",memoryCardKeydown,true);
// With the focus on the page itself (a clicked strip button re-rendered away), Tab still goes to the card values.
document.addEventListener("keydown",(event)=>{ if(!$("#hero-memory-selector")?.open||event.key!=="Tab"||(event.target!==document.body&&event.target!==document.documentElement))return; memoryCardKeydown(event); },true);
$("#hero-memory-selector")?.addEventListener("focusin",(event)=>{ if(event.target instanceof HTMLInputElement&&event.target.matches("[data-memory-card-value],[data-memory-tab]"))event.target.select(); });

function effectSummary(node, rank, multiplier=1) {
  if (node.replacedBy) return "Core replaced";
  const effects = node.effectsPerRank || node.effects || {}; if (!Object.keys(effects).length && node.description) return talentEffectText(node.description, rank, multiplier);
  return Object.entries(effects).slice(0, 2).map(([key,value]) => `${formatEffect(key, typeof value === "number" ? value * (node.effectsPerRank?rank:1) * multiplier : value)} ${effectLabel(key)}`).join(" · ");
}

const titleCase = (value) => value.replace(/([A-Z])/g, " $1").replace(/^./, (character) => character.toUpperCase());

// A two-handed weapon in Weapon 1 blocks Weapon 2 (user request 2026-11-22; in game the slot shows the main weapon greyed under a
// "no" circle). The blocked tile carries no data-equipment-slot, so no click, picker, drag or drop handler reaches it; a Weapon 2 item a
// saved build still holds stays stored (the calculation leaves it out, src/planner.js) and a right-click on the tile unequips it.
function offHandBlock(){ return twoHandedOffHandBlock(currentEquipmentImpact().allItems, disabledEquipmentSlots); }
function activeMainHandItem(){ return disabledEquipmentSlots.has("mainHand")?null:currentEquipmentImpact().allItems.find((entry)=>entry.slot==="mainHand")||null; }
function blockedOffHandTitle(block){ return `Blocked: ${block.mainHand.name} is two-handed${block.stored?`\n${block.stored.name} kept in Weapon 2 but not counted: Weapon 1 is two-handed (right-click to unequip it)`:""}`; }
const BLOCKED_SLOT_GLYPH = '<svg class="two-handed-blocked-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><line x1="5.6" y1="18.4" x2="18.4" y2="5.6" stroke="currentColor" stroke-width="2"/></svg>';
function blockedOffHandIcon(block){ return `<img src="${gearIcon(block.mainHand)}" alt="">${BLOCKED_SLOT_GLYPH}`; }
function blockedOffHandTile(label, block){
  const title=blockedOffHandTitle(block);
  return `<button type="button" class="equipment-item disabled two-handed-blocked${block.stored?" two-handed-stored":""}" data-blocked-equipment-slot="secondaryHand" aria-disabled="true" aria-label="${escapeHtml(`${t(label)}: ${title}`)}" title="${escapeHtml(title)}"><span>${t(label)}</span><b>${blockedOffHandIcon(block)}</b><strong>${t("Two-handed")}</strong><small>${t(block.stored?"Not counted":"Blocked")}</small></button>`;
}
function renderEquipment() {
  const equipmentImpact = currentEquipmentImpact();
  const items = equipmentImpact.allItems;
  const blocked = twoHandedOffHandBlock(items, disabledEquipmentSlots);
  if(blocked&&selectedEquipmentSlot==="secondaryHand")selectedEquipmentSlot="mainHand";
  const activeItems = items.filter((item) => !disabledEquipmentSlots.has(item.slot));
  const equipmentCount = document.querySelector("#equipment-count"); if (equipmentCount) equipmentCount.textContent = `${activeItems.length}/10`; /* not shown since 2026-10-29 */
  $("#equipment-grid").innerHTML = equipmentSlots.map(([slot,label]) => { if(slot==="secondaryHand"&&blocked)return blockedOffHandTile(label,blocked); const item=items.find((entry)=>entry.slot===slot); const empty=!item||disabledEquipmentSlots.has(slot); return `<button type="button" class="equipment-item ${slot===selectedEquipmentSlot?"selected":""}${!empty&&curseItemOffReason(item)?" curse-limit-item":""} ${empty?"disabled":`rarity-${itemCardRarity(itemDisplayRarity(item),item)}${sixAffixClass(item)}${pricelessClass(item)}${itemLevel100Class(item)}${/scepter/i.test(item.base||"")?" scepter-icon":""}${/\bwand\b/i.test(item.base||"")?" wand-icon":""}`}" data-equipment-slot="${slot}" title="${t(empty?"Select this slot, then choose an Inventory item":"Right-click to unequip")}">${!empty&&curseItemOffReason(item)?curseOffBadge(curseItemOffReason(item)):""}<span>${t(label)}</span><b>${empty?"+":`<img src="${gearIcon(item)}" alt="">`}</b><strong>${empty?t("Empty"):gameName("item",item.name)}</strong><small>${empty?t("Select slot"):`Lv.${item.level||100}`}</small></button>`; }).join("");
  const inventory=inventoryItems();
  const inventoryCount=document.querySelector("#inventory-count"); if(inventoryCount)inventoryCount.textContent=`(${inventory.length})`; /* not shown since 2026-10-29 */
  $("#equipment-inventory").innerHTML=inventory.length ? `<div class="gear-inventory-grid">${inventory.map((item)=>{ const curse=isItemEquipped(item)?curseItemOffReason(item):""; /* the equipped copy's curse past the limit: the Gear tile's outline and badge (user request 2026-12-01) */ return `<article class="inventory-item rarity-${itemCardRarity(itemDisplayRarity(item),item)}${sixAffixClass(item)}${pricelessClass(item)}${itemLevel100Class(item)}${curse?" curse-limit-item":""}" data-equip-inventory="${escapeHtml(item.id)}"><button type="button" class="inventory-item-main" data-equip-inventory="${escapeHtml(item.id)}"><span class="inventory-item-icon"><img src="${gearIcon(item)}" alt="">${curse?curseOffBadge(curse):""}</span><strong>${gameName("item",item.name)}</strong><small>${escapeHtml(item.base||titleCase(item.slot))} · Lv.${item.level||100}</small></button>${isItemEquipped(item)?`<em class="equipment-status">${t("Equipped")}</em>`:""}<span class="inventory-item-tools"><button type="button" data-quick-edit-item="${escapeHtml(item.id)}" title="${t("Edit item")}">✎</button><button type="button" data-duplicate-item="${escapeHtml(item.id)}" title="${t("Duplicate item")}">◉</button></span></article>`; }).join("")}</div>`:`<div class="gear-empty"><strong>${t("No items crafted yet")}</strong><span>${t("Use a crafting button above to add an item.")}</span></div>`;
  const item=items.find((entry)=>entry.slot===selectedEquipmentSlot);
  if(!item||disabledEquipmentSlots.has(selectedEquipmentSlot)){ $("#equipment-inspector").innerHTML=`<div class="comparison-empty"><strong>${equipmentSlots.find(([slot])=>slot===selectedEquipmentSlot)?.[1]||"Slot"} is empty</strong><span>${t("Select a compatible item in Inventory to equip it here.")}</span></div>`; renderEquipmentComparison(); return; }
  const edited=Boolean(plannerState.equipmentOverrides[item.slot]);
  $("#equipment-inspector").innerHTML=`<div class="equipment-editor-heading"><div><h2>${gameName("item",item.name)}</h2><p class="muted">${escapeHtml(item.base||titleCase(item.slot))} · Lv.${item.level||100}${item.energy?` · Energy ${item.energy}`:""}</p></div><span>${edited?"Inventory item":"Captured item"}</span></div><ul class="modifier-list">${(item.modifiers||[]).map((modifier,index)=>`<li class="${item.corrodedModifierIndices?.includes(index)?"corrosion-affix":""}">${gameLineHtml("affix",modifier)}</li>`).join("")||"<li>No affixes recorded</li>"}${(item.corrosionModifiers||[]).map((modifier)=>`<li class="corrosion-affix">${gameLineHtml("affix",modifier)}</li>`).join("")}</ul><div class="equipment-editor-actions"><button class="button button-secondary" type="button" data-edit-equipped="${item.slot}">${t("Edit item")}</button><button class="button button-secondary" type="button" data-unequip-item="${item.slot}">${t("Unequip")}</button></div>`;
  renderEquipmentComparison();
}

function compatibleEquipmentSlot(item){
  if(item.slot==="leftRing"){
    const equipped=currentEquipmentImpact().allItems.filter((entry)=>!disabledEquipmentSlots.has(entry.slot)), occupied=(slot)=>equipped.some((entry)=>entry.slot===slot);
    if(selectedEquipmentSlot==="rightRing")return "rightRing";
    if(selectedEquipmentSlot==="leftRing"&&!occupied("leftRing"))return "leftRing";
    if(occupied("leftRing")&&!occupied("rightRing"))return "rightRing";
    if(!occupied("leftRing"))return "leftRing";
    return selectedEquipmentSlot==="rightRing"?"rightRing":"leftRing";
  }
  if(item.slot==="mainHand"){
    // A two-hander only goes in Weapon 1, and Weapon 2 takes nothing while Weapon 1 holds one (user request 2026-11-22).
    if(isTwoHandedItem(item)||isTwoHandedItem(activeMainHandItem()))return "mainHand";
    if(selectedEquipmentSlot==="secondaryHand")return "secondaryHand";
    if(!disabledEquipmentSlots.has("mainHand")&&disabledEquipmentSlots.has("secondaryHand"))return "secondaryHand";
    return "mainHand";
  }
  return item.slot;
}
function equipmentEnergyAllowed(slot){ return !["necklace","belt","leftRing","rightRing"].includes(slot); }
function maxEquipmentEnergy(itemLevel,slot,base=""){
  if(!equipmentEnergyAllowed(slot))return 0;
  const level=Number(itemLevel);
  const singleHandCaps=[0,9,12,15,18,21,34,48,61];
  const band=Number.isFinite(level)&&level>=45?Math.min(8,Math.floor((level-45)/5)+1):0;
  const twoHanded=slot==="chest"||TWO_HANDED_WEAPON_TYPES.includes(base);
  return singleHandCaps[band]*(twoHanded?2:1);
}
function selectedBeltBlend(root,selector="[data-craft-belt-blend]"){ return beltBlendById(root?.querySelector(selector)?.value); }
function towerSequencesForType(type){ return towerSequencesSs13.filter((entry)=>entry.weaponType===type); }
function towerSequenceById(id){ return towerSequencesSs13.find((entry)=>entry.id===id); }
function towerSequenceOptions(type,selectedId=""){
  return towerSequenceOptionMarkup(towerSequencesForType(type),selectedId);
}
function itemWeaponType(item){ return rareBaseItemsSs13.find((entry)=>entry.id===item?.baseId)?.type||craftItemTypes.find(([type])=>type===item?.base)?.[0]||item?.base||""; }
function modifiersWithoutSpecials(item){ const blend=beltBlendById(item?.beltBlendId), sequence=towerSequenceById(item?.towerSequenceId); let modifiers=[...(item?.modifiers||[])]; for(const special of [...(item?.beltBlendModifiers||[]),blend?.modifier,sequence?.modifier,...(item?.rarity==="legendary"?item.implicitModifiers||[]:[])]){ const index=modifiers.lastIndexOf(special); if(index>=0)modifiers.splice(index,1); } return modifiers; }
function applyEditedModifierStructure(item,values){
  if(![item.implicitModifiers,item.baseAffixModifiers,item.prefixModifiers,item.suffixModifiers,item.legendaryModifiers].some(Array.isArray))return;
  // A legendary item's base implicit is not edited (modifiersWithoutSpecials leaves it out); it keeps its lines.
  let offset=0; for(const key of ["implicitModifiers","baseAffixModifiers","prefixModifiers","suffixModifiers","legendaryModifiers"].filter((key)=>!(item.rarity==="legendary"&&key==="implicitModifiers"))){ const count=item[key]?.length||0; item[key]=values.slice(offset,offset+count); offset+=count; }
}
function equippedInventorySource(item){
  const sourceId=plannerState?.equipmentOverrides?.[item?.slot]?.sourceInventoryId;
  return sourceId?(plannerState.equipmentInventory||[]).find((entry)=>entry.id===sourceId):null;
}
function itemDisplayRarity(item){
  const displayItem=item?.rarity?item:(equippedInventorySource(item)||item);
  if(displayItem?.rarity==="vorax"||/^Vorax Limb:/i.test(displayItem?.name||item?.name||"")||/^Vorax(?: Gear| Limb:)/i.test(displayItem?.base||item?.base||"")) return "vorax";
  const normalized=(item?.name||"").replace(/ - Priceless$/i,"").toLowerCase();
  if(displayItem?.rarity==="legendary"||legendaryGearSs13.some((entry)=>entry.name.toLowerCase()===normalized)) return "legendary";
  const base=rareBaseForItem(item,[normalized,item?.base]);
  const implicitCount=base?.modifiers?.length||0;
  const affixCount=gearAffixCount(item,implicitCount);
  return affixCount===0?"common":affixCount<=2?"magic":"epic";
}
// Non-legendary gear colour follows its prefix + suffix count (user rule 2026-10-26, from an in-game screenshot; base affixes,
// implicits and corrosion lines do not count): 0 Normal, 1-2 Magic, 3-5 Epic, all 6 the six-affix pink (hasSixCraftAffixes).
// Items saved without prefix / suffix lists count their lines past the implicits, base affixes and special lines.
function gearAffixCount(item,implicitCount=0){ const displayItem=item?.prefixModifiers||item?.suffixModifiers?item:(equippedInventorySource(item)||item); if(Array.isArray(displayItem?.prefixModifiers)||Array.isArray(displayItem?.suffixModifiers)) return (displayItem.prefixModifiers?.filter(Boolean).length||0)+(displayItem.suffixModifiers?.filter(Boolean).length||0); return Math.max(0,modifiersWithoutSpecials(displayItem).length-implicitCount-(displayItem?.baseAffixModifiers?.filter(Boolean).length||0)); }
function hasSixCraftAffixes(item){ if(["legendary","vorax"].includes(itemDisplayRarity(item)))return false; const base=rareBaseForItem(item,[(item?.name||"").replace(/ - Priceless$/i,"").toLowerCase(),item?.base]); return gearAffixCount(item,base?.modifiers?.length||0)>=6; }
function sixAffixClass(item){ return hasSixCraftAffixes(item)?" six-affix":""; }
function isPricelessItem(item){ const namedPriceless=/(?:^|\s)-?\s*Priceless$/i.test(item?.name||""); const rarity=itemDisplayRarity(item); const level100Crafted=Number(item?.itemLevel)===100&&!["legendary","vorax"].includes(rarity); return namedPriceless||level100Crafted; }
// Priceless no longer has its own pink look (user rule 2026-10-26): its colour follows the affix count and it shows the swirl
// (itemLevel100Class), like an item level 100 item.
function pricelessClass(){ return ""; }
// The swirl artwork ("item-level-100" class): item level 100 or Priceless, whatever the colour (user rule 2026-10-26).
function itemLevel100Class(item){ return !["vorax","legendary"].includes(itemDisplayRarity(item))&&(Number(item?.itemLevel??equippedInventorySource(item)?.itemLevel)===100||isPricelessItem(item))?" item-level-100":""; }
function inventoryItems(){ const removed=new Set(plannerState.removedInventoryItemIds||[]); return [...selenaScorchingBeamGearSs13.items.map((item)=>({...item,id:`captured-${item.slot}`,rarity:"captured"})),...(plannerState.equipmentInventory||[])].filter((item)=>!removed.has(item.id)); }
function equipInventoryItem(item,targetSlot=null){
  if(!item) return; const slot=targetSlot||compatibleEquipmentSlot(item);
  if(!canDropGearInSlot(item,slot,{mainHandItem:activeMainHandItem()})){ if(slot==="secondaryHand")showToast(isTwoHandedItem(item)?`${toastText(item.name)} is two-handed: it goes in Weapon 1`:`Weapon 2 is blocked: ${toastText(activeMainHandItem()?.name||"Weapon 1")} is two-handed`); return; }
  const previousSlot=equippedSlotForInventoryItem(item);
  if(previousSlot&&previousSlot!==slot)disabledEquipmentSlots.add(previousSlot);
  // Equipping a two-hander into Weapon 1 unequips Weapon 2 (game behaviour); its item stays in the Inventory.
  if(slot==="mainHand"&&isTwoHandedItem(item))disabledEquipmentSlots.add("secondaryHand");
  const {id,source:sourceUrl,slot:sourceSlot,remoteIcon,...override}=item;
  for(const [equippedSlot,equipped] of Object.entries(plannerState.equipmentOverrides||{}))if(equippedSlot!==slot&&equipped.sourceInventoryId===id)delete plannerState.equipmentOverrides[equippedSlot];
  plannerState.equipmentOverrides[slot]={...structuredClone(override),sourceInventoryId:id}; disabledEquipmentSlots.delete(slot); selectedEquipmentSlot=slot; persistPlannerState(); renderCandidateViews(); showToast(t("{name} equipped", { name: toastText(item.name) }));
}
function editingLegendaryModifierTemplate(source,index){ const corroded=editingCorrodedModifierIndices.has(index), choice=placeholderOption(source.id,index,editingPlaceholderChoices.get(index)); if(choice)return placeholderOptionTemplate(choice,corroded); if(source.id==="Folklore_of_Locking_Fingers"&&index===2)return folkloreRingModifier(editingFolkloreRingOption,corroded); const tierTemplate=corroded?null:legendaryTierTemplate(source.id,index,editingTierChoices.get(index)); if(tierTemplate)return tierTemplate; return corroded?(corrodedLinesFor(source)[index]||source.modifiers[index]):source.modifiers[index]; }
// Legendary (and captured legendary) items edit their catalog lines only; base implicits and other non-catalog lines are
// found by text (src/legendary-editor-model.js), stay out of the controls and are kept as they are on save.
function legendaryEditorSource(item){ if(!item||!["legendary","captured"].includes(item.rarity))return null; return legendarySourceForItem(item,legendaryGearSs13,corrodedLinesById); }
function inventoryLegendaryModel(item,source=legendaryEditorSource(item)){ return source?legendaryEditorModel(item,source,{corrodedLines:corrodedLinesFor(source),specialTexts:[beltBlendById(item?.beltBlendId)?.modifier,towerSequenceById(item?.towerSequenceId)?.modifier,...(item?.beltBlendModifiers||[])].filter(Boolean)}):null; }
function editingLegendaryLineText(source,index){ if(editingLegendaryTexts.has(index))return normalizePercentageText(editingLegendaryTexts.get(index)); const template=editingLegendaryModifierTemplate(source,index), ranges=modifierRollRanges(template); return ranges.length?resolveModifierRolls(template,ranges.map(preferredModifierRoll)):normalizePercentageText(template); }
function inventoryEditingPreview(item){ const source=legendaryEditorSource(item); if(!source)return item; const model=inventoryLegendaryModel(item,source); return {...item,...applyLegendaryEditorEdits(item,model,{texts:new Map(editableLegendarySlots(model,source).map((slot)=>[slot.catalogIndex,editingLegendaryLineText(source,slot.catalogIndex)])),corrodedCatalog:editingCorrodedModifierIndices})}; }
function renderInventoryItemDialog(){
  const item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId); if(!item) return;
  $("#inventory-item-title").textContent=item.name;
  if(inventoryItemEditing){
    $("#inventory-item-dialog").classList.add("gear-editor-dialog");
    const weaponType=itemWeaponType(item), sequenceEntries=towerSequencesForType(weaponType);
    $("#inventory-item-body").innerHTML=`<div class="gear-edit-layout"${legendaryEditorSource(item)?` data-legendary-item-id="${escapeHtml(legendaryEditorSource(item).id)}"${isTransformedAember(item)?` data-legendary-aember="true"`:""}`:""}><section><div class="gear-edit-selected ${item.rarity==="vorax"?"rarity-vorax":`rarity-${itemCardRarity("legendary",item)}`}"><img src="${gearIcon(item)}" alt=""><span><strong>${gameName("item",item.name)}</strong><small>${escapeHtml(item.base||titleCase(item.slot))}${isTransformedAember(item)?` <em class="aember-origin-chip">${t("From First Aember · Corroded")}</em>`:""}</small></span><button type="button" data-change-edit-item>${t("Change")}</button></div><div class="gear-edit-pair"><label>${t("Item level")}<input type="number" min="1" max="100" data-inventory-edit-level value="${item.level||100}"></label>${equipmentEnergyAllowed(item.slot)?`<label>${t("Equipment Energy")}<input type="number" min="0" data-inventory-edit-energy value="${item.energy||0}"></label>`:""}</div><label>${t("Base item")}<input data-inventory-edit-base value="${escapeHtml(item.base||"")}"></label>${item.slot==="belt"?`<label>${t("Belt Blend")}<select data-edit-belt-blend>${beltBlendOptions(item.beltBlendId)}</select></label>`:""}${sequenceEntries.length?`<label>${t("TOWER Sequence")}<select data-edit-tower-sequence>${towerSequenceOptions(weaponType,item.towerSequenceId)}</select></label>`:""}<label>${t("Corrosion Implicit")}<select data-edit-corrosion>${editCorrosionOptions(item)}</select></label><h3>${t(item.rarity==="legendary"?"Legendary Mods":legendaryEditorSource(item)?"Legendary affixes":"Prefixes and Suffixes")}</h3><div class="gear-mod-editor">${(legendaryEditorSource(item)?editableLegendarySlots(inventoryLegendaryModel(item),legendaryEditorSource(item)).map((slot)=>modifierEditorControl(item,slot.text,slot.catalogIndex)):modifiersWithoutSpecials(item).map((modifier,index)=>modifierEditorControl(item,modifier,index))).join("")||"<p>No modifiers configured.</p>"}${editCorrosionRows(item)}</div></section><aside><small>${t("Preview")}</small>${equipmentPreview(inventoryEditingPreview(item))}</aside></div>`;
    $("#inventory-item-dialog footer").innerHTML='<button class="button button-secondary" type="button" data-close-inventory-item>Cancel</button><button class="button" type="button" data-save-inventory-item>Save Changes</button>';
    $("#inventory-item-dialog footer").hidden=false;
  } else {
    $("#inventory-item-dialog").classList.remove("gear-editor-dialog");
    $("#inventory-item-body").innerHTML=`<div class="inventory-quick-actions rarity-${itemCardRarity(itemDisplayRarity(item),item)}${sixAffixClass(item)}${pricelessClass(item)}"><img src="${gearIcon(item)}" alt=""><strong>${gameName("item",item.name)}</strong><button type="button" data-equip-selected-item>${isItemEquipped(item)?"Unequip":"Equip"}</button><button type="button" data-edit-inventory-item>${t("Edit")}</button><button type="button" data-copy-inventory-item>${t("Copy")}</button><button type="button" class="danger" data-delete-inventory-item>${t("Delete")}</button></div>`;
  }
  if(!inventoryItemEditing) $("#inventory-item-dialog footer").hidden=true;
}
function equippedSlotForInventoryItem(item){ const overrideSlot=Object.entries(plannerState.equipmentOverrides||{}).find(([slot,override])=>override.sourceInventoryId===item?.id&&!disabledEquipmentSlots.has(slot))?.[0]; if(overrideSlot)return overrideSlot; if(item?.id?.startsWith("captured-"))return currentEquipmentImpact().allItems.find((entry)=>!disabledEquipmentSlots.has(entry.slot)&&entry.name===item.name&&entry.slot===item.slot)?.slot||null; return null; }
function isItemEquipped(item){
  const overrideSlot=equippedSlotForInventoryItem(item);
  if(overrideSlot) return true;
  if(item?.id&&!item.id.startsWith("captured-"))return false;
  return currentEquipmentImpact().allItems.some((entry)=>!disabledEquipmentSlots.has(entry.slot)&&entry.name===item.name&&entry.slot===item.slot);
}
const capturedGearIcons={
  "Long Night Sorcerer's Robe - Priceless":"./src/assets/tli/gear/base-Long_Night_Sorcerers_Robe.webp",
  "Elder Sage Girdle - Priceless":"./src/assets/tli/gear/base-Elder_Sage_Girdle.webp",
  "Dark Gaze Scepter - Priceless":"./src/assets/tli/gear/base-Dark_Gaze_Scepter.webp",
  "Vorax Limb: Digits":"./src/assets/tli/gear/base-Vorax_Limb_Digits.webp"
};
function gearIcon(item){
  // A rare item shows its own base's icon (by base id), so a stored icon from an older lookup cannot stick.
  const ownBase=rareBaseById(item.baseId); if(ownBase) return ownBase.icon;
  if(item.icon) return item.icon;
  const normalizedName=(item.name||"").replace(/ - Priceless$/i,"").trim().toLowerCase();
  const normalizedBase=(item.base||"").trim().toLowerCase();
  return capturedGearIcons[item.name]
    ||(rareBaseByName(normalizedName)||rareBaseByName(normalizedBase))?.icon
    ||legendaryEntryForItem(item)?.icon
    ||legendaryGearSs13.find((entry)=>entry.slot===compatibleEquipmentSlot(item))?.icon
    ||legendaryGearSs13[0]?.icon||"";
}
function modifierRollRange(text){ const match=text.match(/\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)/); return match?{min:Number(match[1]),max:Number(match[2])}:null; }
function resolveModifierRoll(template,value){ return template.replace(/\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)/,String(value)); }
function modifierRollRanges(text){ return [...text.matchAll(/\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)/g)].map((match)=>({min:Number(match[1]),max:Number(match[2]),token:match[0]})); }
function modifierRollStep(range){ const decimals=Math.max(String(range.min).split(".")[1]?.length||0,String(range.max).split(".")[1]?.length||0); return decimals?1/(10**decimals):1; }
function preferredModifierRoll(range){ return range.max<=0?range.min:range.max; }
function negativeRollFill(range,value){ return range.max===range.min?100:((range.max-Number(value))/(range.max-range.min))*100; }
function updateNegativeRollVisual(range){ if(!range?.classList.contains("negative-roll-range"))return; const min=Number(range.min), max=Number(range.max); range.style.setProperty("--roll-fill",`${negativeRollFill({min,max},range.value)}%`); }
function resolveModifierRolls(template,values){ let index=0; return template.replace(/\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)/g,(match,low,high,offset,whole)=>{ const value=String(values[index++]); /* a clause-leading range that spans zero ("(-1–1) Main Skill Level") carries no sign of its own: a positive roll is written "+N" so the signed readers see it */ return Number(low)<=0&&Number(value)>0&&!/^[+-]/.test(value)&&(offset===0||/\n\s*$/.test(whole.slice(0,offset)))?`+${value}`:value; }).replace(/(\d)\s+%/g,"$1%"); }
function modifierSignature(text){ return legendaryModifierSignature(text); }
function legendaryKnownModifierSignatures(source){ const options=source.id==="Folklore_of_Locking_Fingers"?[folkloreRingModifier("left"),folkloreRingModifier("right"),folkloreRingModifier("left",true),folkloreRingModifier("right",true)]:[]; return new Set([...source.modifiers,...corrodedLinesFor(source),...options,...allPlaceholderTemplates(source.id)].map(modifierSignature)); }
function resolvedRollValues(template,resolved){
  const range=/\((-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\)/g, escape=(text)=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/\s+/g,"\\s+"), parts=[]; let cursor=0,match;
  while((match=range.exec(template))){ parts.push(escape(template.slice(cursor,match.index)),"(-?\\d+(?:\\.\\d+)?)"); cursor=match.index+match[0].length; }
  const result=String(resolved||"").match(new RegExp(`^${parts.join("")}${escape(template.slice(cursor))}$`,"i")); return result?result.slice(1).map(Number):[];
}
function tierMatchesResolved(tier,resolved){ const ranges=modifierRollRanges(tier.template); if(!ranges.length)return String(tier.template).replace(/\s+/g," ").trim().toLowerCase()===String(resolved).replace(/\s+/g," ").trim().toLowerCase(); const values=resolvedRollValues(tier.template,resolved); return modifierSignature(tier.template)===modifierSignature(resolved)&&values.length===ranges.length&&values.every((value,index)=>Number.isFinite(value)&&value>=ranges[index].min&&value<=ranges[index].max); }
function legendaryModifierTemplate(item,index,corroded=selectedLegendaryCorrodedModifiers.has(index)){ const choice=placeholderOption(item.id,index,selectedLegendaryPlaceholderChoices.get(index)); if(choice)return placeholderOptionTemplate(choice,corroded); if(item.id==="Folklore_of_Locking_Fingers"&&index===2)return folkloreRingModifier(selectedFolkloreRingOption,corroded); const tierTemplate=corroded?null:legendaryTierTemplate(item.id,index,selectedLegendaryTierChoices.get(index)); if(tierTemplate)return tierTemplate; return corroded?(corrodedLinesFor(item)[index]||item.modifiers[index]):item.modifiers[index]; }
function configuredLegendaryModifiers(){ const selected=legendaryGearSs13[selectedLegendaryIndex]; if(!selected) return []; return selected.modifiers.map((_,index)=>{ const template=legendaryModifierTemplate(selected,index), sliders=[...document.querySelectorAll(`[data-legendary-roll="${index}"]`)]; return sliders.length?resolveModifierRolls(template,sliders.map((slider)=>slider.value)):normalizePercentageText(template); }); }
function configuredLegendaryModifiersWithSpecials(){ const blend=beltBlendById(selectedLegendaryBeltBlendId), sequence=towerSequenceById(selectedLegendaryTowerSequenceId); return [...configuredLegendaryModifiers(),...(blend?[blend.modifier]:[]),...(sequence?[sequence.modifier]:[])]; }
function maxRolledLegendaryModifiers(item){ return item.modifiers.map((_,index)=>{ const template=legendaryModifierTemplate(item,index), ranges=modifierRollRanges(template); return ranges.length?resolveModifierRolls(template,ranges.map(preferredModifierRoll)):template; }); }
function affixRollInputs(range,attributes,current){ const value=Number.isFinite(current)?current:preferredModifierRoll(range), negativeOnly=range.max<=0, fill=negativeRollFill(range,value); return `<span class="affix-roll-inputs${negativeOnly?" negative-roll":""}"><input type="range" class="${negativeOnly?"negative-roll-range":""}" min="${range.min}" max="${range.max}" step="${modifierRollStep(range)}" value="${value}" style="${negativeOnly?`--roll-fill:${fill}%`:""}" ${attributes}><input class="affix-roll-number" type="number" min="${range.min}" max="${range.max}" step="${modifierRollStep(range)}" value="${value}" data-affix-roll-number></span><em>${value}</em>`; }
// A joined legendary line's parts (src/calculation-coverage.js gearJoinedLineParts: Magmaskull, Iron Nest, Stray Bird's return line, …), one row each with its own badge (and its reason as the title), in the keyword lines' row markup, instead of one combined row badge.
function gearJoinedPartsMarkup(parts){ return parts.map((part)=>`<span class="keyword-roll-line"><span>${gameLineHtml("affix",String(part.text??"").replace(/(\d)\s+%/g,"$1%"))}</span><b class="${part.status==="In calc"?"calculated":neutralStatuses.has(part.status)?"neutral":"pending"}"${part.reason?` title="${escapeHtml(`${part.status}: ${part.reason}`)}"`:""}>${escapeHtml(t(part.status))}</b></span>`).join(""); }
// A modifier line as HTML (the one helper for every tooltip line: gear, belt blends, slates, memories, kismets, pact nodes, prisms,
// talents). A keyword roll (Pantheon's Elegy's Dirges), a named gear affix (Wield My Sword, src/named-gear-affixes.js), a belt
// blend's bracketed name or a core talent named on its own (src/core-talent-keywords.js; Alt lists its description, unbadged)
// shows its keyword in the revived-memory keyword style; holding Alt (body.revival-alt-held, setRevivalAltDetails) expands it into its effect lines, each with its own badge when `lineStatus` (line -> status) is given, else inline "Keyword: effect"; the lines after the keyword (a joined "Stray Bird +50% …", split by src/legendary-joined-lines.js, a donor's "+13% Block Ratio") stay shown, each with its own badge when `lineStatus` is given. Other lines are plain text.
function modifierTextMarkup(text,lineStatus=null){ const clean=String(text??"").replace(/(\d)\s+%/g,"$1%"), parts=keywordRollParts(clean); if(!parts)return gameLineHtml("affix",clean); const effect=lineStatus?`<span class="keyword-roll-effect keyword-roll-lines">${parts.effect.map((line,lineIndex)=>{ if(parts.description)return `<span class="keyword-roll-line"><span>${gameLineHtml("affix",line)}</span></span>`; const fixed=parts.statuses?.[lineIndex], status=fixed?.status||lineStatus(line); return `<span class="keyword-roll-line"><span>${gameLineHtml("affix",line)}</span><b class="${status==="In calc"?"calculated":neutralStatuses.has(status)?"neutral":"pending"}"${fullTextTitle(fixed?.reason)}>${escapeHtml(t(status))}</b></span>`; }).join("")}</span>`:`<span class="keyword-roll-effect">${parts.inline?` · ${gameName("keyword",parts.keyword)}`:""}: ${gameLineHtml("affix",parts.effect.join("\n"))}</span>`; if(parts.inline)return `<span class="keyword-roll">${escapeHtml(parts.inline.before)}<span class="keyword-roll-name">${gameName("keyword",parts.keyword)}</span>${escapeHtml(parts.inline.after)}<small class="keyword-roll-hint">${t("Hold Alt for details")}</small>${effect}</span>`; return `<span class="keyword-roll"><span class="keyword-roll-name">${gameName("keyword",parts.keyword)}</span>${effect}</span>${parts.rest.map((line)=>{ if(!lineStatus)return `\n${gameLineHtml("affix",line)}`; const status=lineStatus(line); return `<span class="keyword-roll-line"><span>${gameLineHtml("affix",line)}</span><b class="${status==="In calc"?"calculated":neutralStatuses.has(status)?"neutral":"pending"}">${escapeHtml(t(status))}</b></span>`; }).join("")}`; }
// A dropdown of the rolls a "<Random …>" placeholder line can take; empty when the line is not a resolved placeholder.
// A tier dropdown for a tiered legendary line (src/legendary-affix-tiers.js, e.g. Ice Pulse's Spell Damage); it sets the line's
// roll range. Empty for every other line, and while the line is corroded (the corroded form has its own range).
function legendaryTierControl(sourceId,index,chosen,corroded,attribute){ const tiers=legendaryLineTiers(sourceId,index); if(!tiers||corroded)return ""; const current=tiers.some((entry)=>entry.tier===Number(chosen))?Number(chosen):tiers[0].tier; return `<label class="legendary-ring-choice">${t("Tier")}<select ${attribute}="${index}">${tiers.map((entry)=>`<option value="${entry.tier}" ${entry.tier===current?"selected":""}>T${entry.tier} · ${gameLineHtml("affix",entry.text.replace(/(\d|\))\s+%/g,"$1%"))}</option>`).join("")}</select></label>`; }
function placeholderChoiceControl(sourceId,index,chosen,attribute){ const pool=placeholderPool(sourceId,index); if(!pool)return ""; return `<label class="legendary-ring-choice">${t("Random roll")}<select ${attribute}="${index}"><option value="">Not chosen · ${escapeHtml(pool.placeholder)}</option>${pool.options.map((option)=>`<option value="${escapeHtml(option.id)}" ${option.id===chosen?"selected":""}>${gameLineHtml("affix",option.label)}</option>`).join("")}</select></label>`; }
function legendaryModifierControl(item,index,kept){ const corroded=selectedLegendaryCorrodedModifiers.has(index), template=legendaryModifierTemplate(item,index,corroded), ranges=modifierRollRanges(template), values=kept&&kept.length===ranges.length?kept.map(Number):ranges.map(preferredModifierRoll), resolved=ranges.length?resolveModifierRolls(template,values):normalizePercentageText(template); const ringChoice=item.id==="Folklore_of_Locking_Fingers"&&index===2?`<label class="legendary-ring-choice">${t("Ring effect")}<select data-legendary-ring-option><option value="left" ${selectedFolkloreRingOption==="left"?"selected":""}>${t("Left Ring · regain Blur")}</option><option value="right" ${selectedFolkloreRingOption==="right"?"selected":""}>${t("Right Ring · gain Blur Rating")}</option></select></label>`:""; return `<div class="legendary-mod-control ${corroded?"corrosion-affix":""}"><span><button type="button" data-toggle-legendary-corrosion="${index}" ${corrodedLinesFor(item)[index]?"":"disabled"}>${t(corroded?"Corroded":"Normal")}</button><span data-legendary-mod="${index}">${modifierTextMarkup(resolved)}</span></span>${ringChoice}${placeholderChoiceControl(item.id,index,selectedLegendaryPlaceholderChoices.get(index),"data-legendary-placeholder")}${legendaryTierControl(item.id,index,selectedLegendaryTierChoices.get(index),corroded,"data-legendary-tier")}${ranges.map((range,rangeIndex)=>`<label>${affixRollInputs(range,`data-legendary-roll="${index}" data-range-index="${rangeIndex}"`,values[rangeIndex])}</label>`).join("")}</div>`; }
function interpolateCorrosionRoll(entry,percent=100){ if(entry.min===entry.max)return entry.min; const lows=[...entry.min.matchAll(/-?\d+(?:\.\d+)?/g)].map(m=>Number(m[0])), highs=[...entry.max.matchAll(/-?\d+(?:\.\d+)?/g)].map(m=>Number(m[0])); let i=0; return entry.min.replace(/-?\d+(?:\.\d+)?/g,(raw)=>{const lo=Number(raw),hi=highs[i]??lo;i+=1;const value=lo+(hi-lo)*(Number(percent)/100);return Number.isInteger(lo)&&Number.isInteger(hi)?String(Math.round(value)):String(Math.round(value*10)/10);}); }
function configuredCorrosionModifier(){ const entry=corrosionImplicitsForBase(selectedLegendaryBase)[selectedCorrosionIndex]; if(!entry)return ""; return interpolateCorrosionRoll(entry,$("[data-corrosion-roll]")?.value??100); }
// Rare / Vorax crafter: the item type's corrosion base pool (src/corrosion-implicit-options.js; Vorax gear has none), as in the
// legendary editor. An edited item's saved corrosion lines stay as saved (select.dataset.savedLines / savedChoice) until another
// line is chosen or the roll moves; "current" keeps saved lines the pool does not hold.
function craftCorrosionPool(type){ return corrosionPoolForItem({base:type,rarity:equipmentCraftMode}); }
function craftCorrosionOptions(type,chosen="-1",savedLines=[]){ return `<option value="-1">${t("None")}</option>${craftCorrosionPool(type).map((entry,index)=>`<option value="${index}" ${String(index)===String(chosen)?"selected":""}>${gameLineHtml("affix",entry.label)}</option>`).join("")}${savedLines.length?`<option value="current" ${chosen==="current"?"selected":""}>${gameLineHtml("affix",savedLines.join(" · "))}</option>`:""}`; }
function craftCorrosionRow(type,index,percent=100,text=null){ const entry=craftCorrosionPool(type)[Number(index)]; return entry?`<div class="fixed-mod corrosion-affix"><b>${t("Corroded")}</b><span data-craft-corrosion-text>${gameLineHtml("affix",text||interpolateCorrosionRoll(entry,percent))}</span>${entry.min!==entry.max?`<input type="range" min="0" max="100" value="${percent}" data-craft-corrosion-roll>`:""}</div>`:""; }
function configuredCraftCorrosion(body){ const select=body?.querySelector("[data-craft-corrosion]"); if(!select)return []; if(select.dataset.savedChoice===select.value&&!select.dataset.rollTouched){ try{ return JSON.parse(select.dataset.savedLines||"[]"); }catch{ return []; } } if(select.value==="current")return []; const entry=craftCorrosionPool(body.querySelector("[data-craft-type]")?.value)[Number(select.value)]; return entry?[interpolateCorrosionRoll(entry,body.querySelector("[data-craft-corrosion-roll]")?.value??100)]:[]; }
// Inventory editor: the item base's whole corrosion pool (src/corrosion-implicit-options.js), plus the saved lines when the pool
// does not hold them, so they are never dropped by opening the editor.
function editCorrosionOptions(item){ const pool=corrosionPoolForItem(item), saved=(item.corrosionModifiers||[]).filter(Boolean), kept=corrosionEditorChoice(pool,saved).value==="current", value=editingCorrosionImplicit.value; return `<option value="" ${value===""?"selected":""}>${t("None")}</option>${pool.map((entry,index)=>`<option value="pool:${index}" ${value===`pool:${index}`?"selected":""}>${gameLineHtml("affix",entry.label)}</option>`).join("")}${kept?`<option value="current" ${value==="current"?"selected":""}>${escapeHtml(saved.join(" · "))}</option>`:""}`; }
function editCorrosionEntry(item){ const value=editingCorrosionImplicit.value; return value.startsWith("pool:")?corrosionPoolForItem(item)[Number(value.slice(5))]||null:null; }
function editCorrosionRows(item){ const entry=editCorrosionEntry(item); return editingCorrosionImplicit.lines.map((modifier)=>`<div class="fixed-mod corrosion-affix" data-edit-corrosion-row><b>${t("Corroded")}</b><span data-edit-corrosion-text>${gameLineHtml("affix",modifier)}</span>${entry&&entry.min!==entry.max?`<input type="range" min="0" max="100" value="${editingCorrosionImplicit.percent}" data-edit-corrosion-roll>`:""}</div>`).join(""); }
// First Aember crafting (src/first-aember.js; research/first-aember-2026-10-28.md; provisional, open question first-aember-crafting),
// only in the Craft Legendary dialog (user, 2026-10-28: not in the inventory item editor, where the lines stay on the item as its
// corrosionModifiers and show as its kept corrosion lines): up to 4 Aember base affixes from First Aember's STR Gloves corrosion
// pool, no line twice; the Desecration row switches the dialog to one of the 18 other Matchless gloves (kept: Aember lines, item
// level, Energy), "Revert to First Aember" switches back, and Add to Inventory creates the item shown.
function aemberEditingTexts(){ return editingAemberLines.map((line)=>line.text).filter(Boolean); }
function aemberLineRow(line,position){ const entry=aemberPool()[line.index], ranges=entry?corrosionEntryRanges(entry):[], values=entry?corrosionEntryValues(entry,line.text)||[]:[]; return `<div class="legendary-mod-control corrosion-affix" data-aember-row="${position}" title="${escapeHtml(t("Right-click to remove"))}"><span><button type="button" data-remove-aember="${position}">${t("Remove")}</button><span data-aember-text>${modifierTextMarkup(line.text)}</span></span>${ranges.map((range,rangeIndex)=>`<label>${affixRollInputs(range,`data-aember-roll="${position}" data-range-index="${rangeIndex}"`,values[rangeIndex])}</label>`).join("")}</div>`; }
function aemberEditorHtml(item){ const lines=aemberEditingTexts(), pool=aemberPool(), available=pool.filter((_,index)=>canAddAemberLine(lines,index)).length, full=lines.length>=AEMBER_MAX_LINES; const base=isTransformedAember(item)?(item.implicitModifiers||[]).find(Boolean)||legendaryGameBase(item).line:""; const targets=aemberTransformTargets(legendaryGearSs13); return `${base?`<div class="fixed-mod aember-base-line"><b>${t("Base")}</b><span>${gameLineHtml("affix",base)}</span></div>`:""}<h3>Aember base affixes <small>${lines.length} / ${AEMBER_MAX_LINES}</small></h3><div class="gear-mod-editor aember-lines">${editingAemberLines.map(aemberLineRow).join("")}</div><label>Add Aember affix <small>${full?"maximum reached":`${available} of ${pool.length} available`}</small><select data-add-aember ${full?"disabled":""}><option value="">${t("Choose a line…")}</option>${pool.map((entry,index)=>`<option value="${index}" ${canAddAemberLine(lines,index)?"":"disabled"}>${gameLineHtml("affix",entry.label.replace(/\n/g," · "))}</option>`).join("")}</select></label>${isFirstAember(item)?`<div class="aember-transform-row"><label>${t("Desecration Corrosion")}<select data-aember-target>${targets.map((entry)=>`<option value="${escapeHtml(entry.id)}">${gameName("legendary",entry.name)} · ${escapeHtml(legendaryGameBase(entry).type.replace(/ Gloves$/,""))}</option>`).join("")}</select></label><button type="button" class="button" data-aember-transform>${t("Transform")}</button></div>`:""}`; }
// The dialog's First Aember state as an item: the catalog First Aember, or the glove it was turned into (with the provenance marker).
function craftAemberItem(selected=legendaryGearSs13[selectedLegendaryIndex]){ if(!selected)return null; if(craftAemberTargetId&&selected.id===craftAemberTargetId)return {...selected,rarity:"legendary",aemberSource:AEMBER_SOURCE}; return selected.id===FIRST_AEMBER_ID?{...selected,rarity:"legendary"}:null; }
// Craft Legendary opens (and Change returns) with the cursor in the legendary search (user request 2026-11-18).
function focusLegendarySearch(){ $("#equipment-crafter-body [data-legendary-search]")?.focus(); }
// The crafter side panel's search field takes the cursor (user request 2026-12-04, "so they can start typing right away") when a crafter
// opens, a card row is selected, a panel tab is switched and a tick moves the selection: gear (Rare / Vorax / Legendary / graft),
// memory, slate and prism. Never on a value box, Tab or a slider (those paths do not call it). A hidden or list-less panel (a Mod Value
// row) has none: false, so the caller keeps its own focus. Text already there is selected, so typing replaces it; no scroll.
function focusPanelSearch(root){
  const input=[...(root?.querySelectorAll?.("[data-affix-panel-search]")||[])].find((element)=>!element.disabled&&!element.closest('[hidden],[data-no-list="true"]')&&element.getClientRects().length>0);
  if(!input)return false;
  input.focus({preventScroll:true}); if(input.value)input.select(); return true;
}
function craftLegendaryEnergy(slot){ return equipmentEnergyAllowed(slot)?Number($("#equipment-crafter-body [data-legendary-energy]")?.value)||0:0; }
// The Craft Legendary dialog's item (preview and Add to Inventory): First Aember's Aember lines take the Corrosion Implicit's place;
// a transformed glove is built by craftTransformedAember (its own base and base defence, First Aember's level).
function legendaryCraftItem(modifiers=configuredLegendaryModifiersWithSpecials()){
  const selected=legendaryGearSs13[selectedLegendaryIndex]; if(!selected)return null;
  const aember=craftAemberItem(selected), corrosion=aember?"":configuredCorrosionModifier();
  if(aember&&isTransformedAember(aember))return craftTransformedAember(legendaryGearSs13.find((entry)=>entry.id===FIRST_AEMBER_ID),selected,{lines:aemberEditingTexts(),energy:craftLegendaryEnergy(selected.slot),itemLevel:100,legendaryModifiers:modifiers,corrodedModifierIndices:[...selectedLegendaryCorrodedModifiers]});
  const implicitModifiers=legendaryGameBaseLines({...selected,modifiers})?.lines||[];
  return {...selected,base:selectedLegendaryBase,corrodedModifierIndices:[...selectedLegendaryCorrodedModifiers],implicitModifiers,modifiers:[...modifiers,...implicitModifiers],corrosionModifiers:aember?aemberEditingTexts():corrosion?[corrosion]:[]};
}
function refreshLegendaryCraftPreview(){ const body=$("#equipment-crafter-body"), card=body?.querySelector("[data-legendary-card]"), item=legendaryCraftItem(); if(card&&item)refreshLegendaryCard(body,card,item); }
// Add / Remove re-render the Aember section only, so the legendary lines' rolls and Energy stay as set.
function refreshAemberSection(){ const section=$("#equipment-crafter-body [data-aember-section]"), item=craftAemberItem(); if(section&&item)section.innerHTML=aemberEditorHtml(item); refreshLegendaryCraftPreview(); }
// The Normal/Corroded toggle, Tier and placeholder choices re-render only their own line (and the preview), so the other lines' rolls,
// Energy and the scroll position stay as set; the changed line opens on its new template's default roll.
function refocusReplaced(selector){ const next=document.querySelector(selector); if(next&&!next.disabled)next.focus({preventScroll:true}); }
function refreshLegendaryModRow(index,focusSelector){ const selected=legendaryGearSs13[selectedLegendaryIndex], row=$(`#equipment-crafter-body [data-toggle-legendary-corrosion="${index}"]`)?.closest(".legendary-mod-control"); if(!selected||!row){ renderEquipmentCrafterKeepingInputs({keepEnergy:true}); return; } row.outerHTML=legendaryModifierControl(selected,index); if(focusSelector)refocusReplaced(focusSelector); refreshLegendaryCraftPreview(); }
function refreshInventoryEditPreview(item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId)){ const preview=$("#inventory-item-body .gear-edit-layout aside"); if(preview&&item)preview.innerHTML=`<small>${t("Preview")}</small>${equipmentPreview(inventoryEditingPreview(item))}`; }
function refreshInventoryModRow(index,focusSelector){ const item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId), row=$(`#inventory-item-body [data-toggle-edit-corrosion="${index}"]`)?.closest(".legendary-mod-control"); if(!item||!row){ renderInventoryItemDialog(); return; } row.outerHTML=modifierEditorControl(item,null,index); if(focusSelector)refocusReplaced(focusSelector); refreshInventoryEditPreview(item); }
// Full Craft Legendary re-render (Base, Corrosion Implicit) that keeps every line's roll whose template is unchanged, the Energy (optional) and the scroll.
function currentLegendaryRolls(){ const selected=legendaryGearSs13[selectedLegendaryIndex], rolls=new Map(); if(!selected)return rolls; document.querySelectorAll("#equipment-crafter-body [data-toggle-legendary-corrosion]").forEach((button)=>{ const index=Number(button.dataset.toggleLegendaryCorrosion), sliders=[...button.closest(".legendary-mod-control").querySelectorAll("[data-legendary-roll]")]; if(sliders.length)rolls.set(index,{template:legendaryModifierTemplate(selected,index),values:sliders.map((slider)=>Number(slider.value))}); }); return rolls; }
function renderEquipmentCrafterKeepingInputs({keepEnergy=false}={}){ const body=$("#equipment-crafter-body"), section=body?.querySelector(".legendary-config-layout [data-card-scroll]"), scroll=section?.scrollTop||0, energy=body?.querySelector("[data-legendary-energy]")?.value, rolls=currentLegendaryRolls(); renderEquipmentCrafter(); const selected=legendaryGearSs13[selectedLegendaryIndex]; if(selected)rolls.forEach((kept,index)=>{ if(kept.template!==legendaryModifierTemplate(selected,index))return; const row=body.querySelector(`[data-toggle-legendary-corrosion="${index}"]`)?.closest(".legendary-mod-control"); if(row)row.outerHTML=legendaryModifierControl(selected,index,kept.values); }); const input=body?.querySelector("[data-legendary-energy]"); if(keepEnergy&&input&&energy!=null)input.value=energy; const nextSection=body?.querySelector(".legendary-config-layout [data-card-scroll]"); if(nextSection)nextSection.scrollTop=scroll; refreshLegendaryCraftPreview(); }
// Transform / Revert switch the dialog's legendary (its lines start at their default rolls, as on picking it); Energy is kept.
function craftAemberTransform(targetId){
  const index=legendaryGearSs13.findIndex((entry)=>entry.id===targetId); if(index<0)return;
  const energy=$("#equipment-crafter-body [data-legendary-energy]")?.value, entry=legendaryGearSs13[index];
  selectedLegendaryIndex=index; craftAemberTargetId=targetId===FIRST_AEMBER_ID?"":targetId; selectedLegendaryBase=craftAemberTargetId?legendaryGameBase(entry).type:defaultBaseForItem(entry);
  selectedLegendaryTowerSequenceId=""; selectedLegendaryBeltBlendId=""; selectedCorrosionIndex=-1; selectedLegendaryCorrodedModifiers=new Set(); selectedLegendaryPlaceholderChoices=new Map(); selectedLegendaryTierChoices=new Map();
  openCardPicker=null; renderEquipmentCrafter(); const input=$("#equipment-crafter-body [data-legendary-energy]"); if(input&&energy!=null){ input.value=energy; refreshLegendaryCraftPreview(); }
  showToast(craftAemberTargetId?`Transformed into ${toastText(entry.name)}`:"Reverted to First Aember");
}
function selectEditCorrosion(item,value){ const saved=corrosionEditorChoice(corrosionPoolForItem(item),item?.corrosionModifiers), savedLines=(item?.corrosionModifiers||[]).filter(Boolean), entry=value.startsWith("pool:")?corrosionPoolForItem(item)[Number(value.slice(5))]:null; editingCorrosionImplicit=value&&value===saved.value?{value,percent:saved.percent,lines:savedLines}:entry?{value,percent:100,lines:[interpolateCorrosionRoll(entry,100)]}:{value:"",percent:100,lines:[]}; const editor=$("#inventory-item-body .gear-mod-editor"); if(!editor)return; editor.querySelectorAll("[data-edit-corrosion-row]").forEach((row)=>row.remove()); editor.insertAdjacentHTML("beforeend",editCorrosionRows(item)); }
function modifierEditorControl(item,modifier,index){ const source=legendaryEditorSource(item)||legendaryEntryForItem(item); if(legendaryEditorSource(item)){ const corroded=editingCorrodedModifierIndices.has(index), template=editingLegendaryModifierTemplate(source,index), ranges=modifierRollRanges(template), resolved=editingLegendaryLineText(source,index), values=rollValuesFromText(template,resolved)||ranges.map(preferredModifierRoll), ringChoice=source.id==="Folklore_of_Locking_Fingers"&&index===2?`<label class="legendary-ring-choice">${t("Ring effect")}<select data-edit-legendary-ring-option><option value="left" ${editingFolkloreRingOption==="left"?"selected":""}>${t("Left Ring · regain Blur")}</option><option value="right" ${editingFolkloreRingOption==="right"?"selected":""}>${t("Right Ring · gain Blur Rating")}</option></select></label>`:""; return `<div class="legendary-mod-control ${corroded?"corrosion-affix":""}"><span><button type="button" data-toggle-edit-corrosion="${index}" ${corrodedLinesFor(source)[index]?"":"disabled"}>${corroded?"Corroded":"Normal"}</button><span data-edit-modifier-text="${index}">${modifierTextMarkup(resolved)}</span><input type="hidden" data-edit-modifier="${index}" value="${escapeHtml(resolved)}"></span>${ringChoice}${placeholderChoiceControl(source.id,index,editingPlaceholderChoices.get(index),"data-edit-legendary-placeholder")}${legendaryTierControl(source.id,index,editingTierChoices.get(index),corroded,"data-edit-legendary-tier")}${ranges.map((range,rangeIndex)=>`<label>${affixRollInputs(range,`data-edit-legendary-roll="${index}" data-range-index="${rangeIndex}"`,values[rangeIndex])}</label>`).join("")}</div>`; } const range=modifierRollRange(source?.modifiers?.[index]||modifier); if(!range)return `<div class="fixed-mod"><b>${t("Normal")}</b><input data-edit-modifier="${index}" value="${escapeHtml(modifier)}"></div>`; const value=Math.min(range.max,Math.max(range.min,Number(modifier.match(/-?\d+(?:\.\d+)?/)?.[0])||range.max)); return `<label><span><b>${t("Normal")}</b><input data-edit-modifier="${index}" value="${escapeHtml(modifier)}"></span><span class="affix-roll-inputs"><input type="range" min="${range.min}" max="${range.max}" step="${modifierRollStep(range)}" value="${value}" data-modifier-roll><input class="affix-roll-number" type="number" min="${range.min}" max="${range.max}" step="${modifierRollStep(range)}" value="${value}" data-affix-roll-number></span><em>${range.min}–${range.max}</em></label>`; }
function itemModifierSections(item){
  const modifiers=item.modifiers||[], used=new Set(), entries=(values,tone="",badges=[])=>(values||[]).map((text,position)=>{ const index=modifiers.findIndex((value,i)=>value===text&&!used.has(i)); if(index>=0)used.add(index); return {text,index,tone,badge:badges[position]||""}; });
  const base=rareBaseForItem(item,[item.base]);
  // A corrosion line removes the rolled Base Affixes; the Base Stats lines stay (src/gear-base-stats.js).
  // A legendary with no stored implicits shows its game base's lines, the ones the calculation adds (src/legendary-base-lines.js).
  const gameBase=missingLegendaryBaseLines(item), corrodedBase=(item.corrosionModifiers||[]).length>0, implicit=gameBase.length?[]:(item.implicitModifiers??base?.modifiers??[]), replacedBaseAffixes=corrosionRemovesBaseAffixes(item);
  if(replacedBaseAffixes)entries(item.baseAffixModifiers);
  const blend=beltBlendById(item.beltBlendId), blendModifiers=blend?[blend.modifier]:(item.beltBlendModifiers||[]), sequence=towerSequenceById(item.towerSequenceId);
  const baseBadges=(item.baseAffixModifiers||[]).map((resolved,position)=>item.baseAffixTierIds?.[position]||Object.entries(baseAffixTiersSs13[item.base]||{}).find(([template])=>modifierSignature(template)===modifierSignature(resolved))?.[1]||"").map((tier)=>tier?`T${tier}`:"");
  const craftedEntries=(values,offset)=>{ let position=0; return [0,1,2].flatMap((slot)=>{ const index=offset+slot, familyId=item.craftAffixFamilyIds?.[index]; if(!familyId)return []; const text=values?.[position++]; if(!text)return []; const legendary=Boolean(item.craftAffixLegendary?.[index]), badge=legendary?"L":item.craftAffixTierIds?.[index]?`T${item.craftAffixTierIds[index]}`:""; return entries([text],legendary?"legendary":"",[badge]).map((entry)=>legendary?{...entry,donor:graftLineDonor(item,familyId,text)}:entry); }); };
  const inferredBadges=(values,side)=>(values||[]).map((resolved)=>{ for(const family of (item.rarity==="vorax"?voraxCraftingSs13.affixes[item.base]:craftAffixesSs13[item.base])?.[side]||[]){ const tier=family.tiers.find((candidate)=>tierMatchesResolved(candidate,resolved)); if(tier)return `T${tier.tier}`; } return ""; });
  const prefixEntries=item.craftAffixFamilyIds?.length?craftedEntries(item.prefixModifiers,0):entries(item.prefixModifiers,"",inferredBadges(item.prefixModifiers,"prefix"));
  const suffixEntries=item.craftAffixFamilyIds?.length?craftedEntries(item.suffixModifiers,3):entries(item.suffixModifiers,"",inferredBadges(item.suffixModifiers,"suffix"));
  const sections=[
    {label:corrodedBase?"Implicit · Corroded":"Implicit",detail:gameBase[0]?.base||(itemDisplayRarity(item)==="legendary"?legendaryGameBaseLines(item)?.base:"")||base?.name||item.base||titleCase(item.slot),entries:[...entries(implicit),...gameBase.map(({line})=>({text:line,index:-1,tone:""})),...(item.corrosionModifiers||[]).map((text)=>({text,index:-1,tone:"corrosion"}))]},
    {label:"Base Affix",entries:replacedBaseAffixes?[]:entries(item.baseAffixModifiers,"",baseBadges)},
    {label:"Belt Blend",detail:blend?.label||"",entries:entries(blendModifiers)},
    {label:"TOWER Sequence",detail:sequence?`${sequence.grade} · ${sequence.sequence}`:"",entries:entries(sequence?[sequence.modifier]:[])},
    {label:"Prefix",entries:prefixEntries},
    {label:"Suffix",entries:suffixEntries},
    {label:"Legendary Mod",entries:entries(item.legendaryModifiers)}
  ];
  const legendarySource=legendaryEntryForItem(item);
  const structuredLegendarySignatures=item.legendaryModifiers?.length&&legendarySource
    ? legendaryKnownModifierSignatures(legendarySource)
    : new Set();
  const remainder=modifiers.map((text,index)=>({text,index})).filter((entry)=>!used.has(entry.index)&&!structuredLegendarySignatures.has(modifierSignature(entry.text)));
  if(remainder.length){
    if(itemDisplayRarity(item)==="legendary")sections.push({label:"Legendary Mod",entries:remainder});
    else {
      const prefixSection=sections.find((section)=>section.label==="Prefix"), suffixSection=sections.find((section)=>section.label==="Suffix");
      const prefixCount=Math.min(3,Math.ceil(remainder.length/2));
      prefixSection.entries.push(...remainder.slice(0,prefixCount));
      suffixSection.entries.push(...remainder.slice(prefixCount));
    }
  }
  return sections.filter((section)=>section.entries.length);
}
// A Vorax Legendary graft line's donor legendary (user request 2026-12-04, "the small donor legendary icon there instead" of the "L"):
// the saved line's graft family by id in the item base's graft pool, else the pool line its text resolves from (as the crafter reads it).
function graftLineDonor(item,familyId,text){ if(item?.rarity!=="vorax")return null; const pool=voraxLegendaryAffixPool(item.base); const family=pool.find((entry)=>entry.id===familyId)||pool.find((entry)=>entry.tiers.some((tier)=>tierMatchesResolved(tier,text))); return family?.donor||null; }
// An item line's badge: a graft line with a known donor shows the donor's icon in the badge's place (no frame), else the tier badge.
function itemLineBadge(entry){ const donor=entry?.badge==="L"&&entry.donor?graftDonor(entry.donor):null; if(!donor?.icon)return affixTierBadge(entry?.badge); const name=displayGameText("legendary",donor.name); return `<img class="affix-donor-icon" src="${escapeHtml(donor.icon)}" alt="" loading="lazy" decoding="async" title="${escapeHtml(name)}">`; }
function affixTierBadge(badge){ if(!badge)return ""; const key=badge.toLowerCase().replace("+","plus"); return `<i class="affix-tier-badge tier-${escapeHtml(key)}">${escapeHtml(badge)}</i>`; }
function previewModifierSections(item){ const corroded=new Set(item.corrodedModifierIndices||[]); return itemModifierSections(item).map((section)=>`<section class="item-mod-section"><h4>${escapeHtml(t(section.label))}${section.detail?`<small>${gameLineHtml("item",section.detail)}</small>`:""}</h4>${section.entries.length?`<ul>${section.entries.map((entry)=>`<li class="${entry.tone==="legendary"||entry.badge==="L"?"legendary-affix ":""}${entry.tone==="corrosion"||corroded.has(entry.index)?"corrosion-affix":""}">${itemLineBadge(entry)}<span>${modifierTextMarkup(entry.text)}</span></li>`).join("")}</ul>`:""}</section>`).join(""); }
// A glove transformed from First Aember shows First Aember's own icon in the card's top-left corner (user request 2026-10-28).
function aemberOriginBadge(item){ if(!isTransformedAember(item))return ""; const icon=legendaryGearSs13.find((entry)=>entry.id===FIRST_AEMBER_ID)?.icon; return icon?`<img class="aember-origin-badge" src="${icon}" alt="Transformed from First Aember" title="${t("Transformed from First Aember")}">`:""; }
function equipmentPreview(item){ const rarity=itemDisplayRarity(item), rarityLabel=t(rarity==="vorax"?"VORAX GEAR":rarity.toUpperCase()); return `<article class="equipment-preview rarity-${itemCardRarity(rarity,item)}${sixAffixClass(item)}${pricelessClass(item)}${itemLevel100Class(item)}">${aemberOriginBadge(item)}<img src="${gearIcon(item)}" alt=""><p>${rarityLabel}</p><h3>${gameName("item",item.name)}</h3><small>${gameName("itemType",item.base||titleCase(item.slot))} · ${escapeHtml(t("Require Lv {level}",{level:item.level||1}))}</small><div class="item-mod-sections">${previewModifierSections(item)||`<p>${t("Configure affixes to preview this item.")}</p>`}</div></article>`; }
// voraxLegendaryAffixPool (src/vorax-legendary-pool.js): the graftable Legendary lines of a Vorax base, every roll of a donor's rolled or placeholder slot included.
function isVoraxLegendaryAffix(body,index){ return body?.querySelector(`[data-toggle-vorax-legendary="${index}"]`)?.dataset.legendaryActive==="true"; }
function craftAffixPool(type,index,body=$("#equipment-crafter-body")){ if(equipmentCraftMode==="vorax"&&isVoraxLegendaryAffix(body,index))return voraxLegendaryAffixPool(type); return (equipmentCraftMode==="vorax"?voraxCraftingSs13.affixes[type]:craftAffixesSs13[type])?.[index<3?"prefix":"suffix"]||[]; }
// A craft family's label "[Basic Affix] +# Max Life": the library tag and the line translate apart (the tag blocks the line's lookup).
function craftFamilyLabelText(label){ const match=/^\[([^\]]+)\]\s*([\s\S]*)$/.exec(String(label??"")); return match?`[${t(match[1])}] ${displayGameTemplate("affix",match[2])}`:displayGameTemplate("affix",label); }
function craftAffixFamilyOptions(type,index){ return `<option value="">${t("None")}</option>${craftAffixPool(type,index).map((family)=>`<option value="${escapeHtml(family.id)}">${escapeHtml(craftFamilyLabelText(family.label))}</option>`).join("")}`; }
function craftAffixControl(label,index,type){ return `<div class="craft-affix-control"><span>${equipmentCraftMode==="vorax"?`<button type="button" class="vorax-legendary-toggle" data-toggle-vorax-legendary="${index}" data-legendary-active="false" aria-pressed="false" title="${t("Use a Legendary item affix in this slot")}"><span class="vorax-legendary-gem" aria-hidden="true"></span>${t("Legendary")}</button>`:""}<span>${label}</span></span><select data-craft-affix-family="${index}">${craftAffixFamilyOptions(type,index)}</select><div class="craft-affix-config" data-craft-affix-config="${index}"></div></div>`; }
function craftAffixFamily(body,index){ const type=body.querySelector("[data-craft-type]")?.value, id=body.querySelector(`[data-craft-affix-family="${index}"]`)?.value; return craftAffixPool(type,index).find((family)=>family.id===id); }
// Tier choices at the entered item level (src/affix-tier-eligibility.js): the allowed tiers plus a stored tier above the level,
// kept and flagged "needs item level N" (affix tier audit 2026-10-26), so a lower item level never drops or changes a saved affix.
function eligibleCraftAffixTiers(body,family,keepTier=""){ return craftTierChoices(family,body.querySelector("[data-craft-level]")?.value,{mode:equipmentCraftMode,keepTier}); }
function craftAffixRollControls(index,tier){ return modifierRollRanges(tier?.template||"").map((range,rangeIndex)=>`<label>${affixRollInputs(range,`data-craft-affix-roll="${index}" data-range-index="${rangeIndex}"`)}</label>`).join(""); }
const craftTierRank=(tier)=>(String(tier)==="0+"?-0.5:Number(tier));
function updateCraftAffixConfig(index,preferredTier=""){
  const body=$("#equipment-crafter-body"), family=craftAffixFamily(body,index), config=body?.querySelector(`[data-craft-affix-config="${index}"]`); if(!config)return;
  if(!family){config.innerHTML="";delete config.dataset.family;delete config.dataset.tier;return;}
  // The same family and tier re-rendered (item level change) keeps its rolls; a family's rendered tier stays when none is given.
  const sameFamily=config.dataset.family===family.id, renderedTier=sameFamily?config.dataset.tier||"":"", rolls=[...config.querySelectorAll(`[data-craft-affix-roll="${index}"]`)].map((slider)=>slider.value);
  const keep=preferredTier||renderedTier, choices=eligibleCraftAffixTiers(body,family,keep);
  if(!choices.length){config.innerHTML='<small class="affix-level-warning">No tiers available at this item level.</small>';delete config.dataset.family;delete config.dataset.tier;return;}
  const selected=choices.find((choice)=>choice.tier.tier===keep)||choices.find((choice)=>choice.allowed&&choice.tier.tier==="1")||choices.find((choice)=>choice.allowed)||choices[0];
  // The item card shows the tiers as chips (src/craft-item-card.js); the Tier select stays the slot's value, hidden.
  // A family in a panel group offers every tier of the group (T0+, T0, T1, T2, …): a chip of another member switches the slot to that
  // catalog entry and tier (the chip click handler).
  const chipTitle=(choice)=>t("Needs item level {level}",{level:choice.requiredLevel}), group=panelGroupMap(body,index)?.[family.id], members=group?craftAffixPool(body.querySelector("[data-craft-type]")?.value,index,body).filter((entry)=>panelGroupMap(body,index)[entry.id]===group):[family];
  const chips=members.length>1?members.flatMap((member)=>(member.id===family.id?choices:eligibleCraftAffixTiers(body,member)).map((choice)=>({tier:choice.tier.tier,allowed:choice.allowed,title:chipTitle(choice),family:member.id}))).sort((a,b)=>craftTierRank(a.tier)-craftTierRank(b.tier)):choices.map((choice)=>({tier:choice.tier.tier,allowed:choice.allowed,title:chipTitle(choice)}));
  config.innerHTML=`${isVoraxLegendaryAffix(body,index)?"":`${tierChipsMarkup(index,chips,selected.tier.tier)}<label class="craft-tier-select" hidden>${t("Tier")}<select data-craft-affix-tier="${index}">${choices.map((choice)=>`<option value="${escapeHtml(choice.tier.tier)}" ${choice===selected?"selected":""}>T${escapeHtml(choice.tier.tier)} · Requires Lv.${choice.requiredLevel}</option>`).join("")}</select></label>`}${selected.allowed?"":`<small class="affix-level-warning" data-craft-affix-flag="${index}">Kept as saved: ${escapeHtml(selected.flag)}</small>`}<div class="craft-tier-rolls" data-craft-affix-rolls="${index}">${craftAffixRollControls(index,selected.tier)}</div>`;
  Object.assign(config.dataset,{family:family.id,tier:selected.tier.tier});
  if(sameFamily&&renderedTier===selected.tier.tier&&rolls.length)setCraftRollValues(`[data-craft-affix-roll="${index}"]`,"data-craft-affix-roll",rolls);
}
function configuredCraftAffixes(body,indices=[0,1,2,3,4,5]){ return indices.map((index)=>body.querySelector(`[data-craft-affix-family="${index}"]`)).filter(Boolean).map((select)=>{ const index=Number(select.dataset.craftAffixFamily), family=craftAffixFamily(body,index), tierValue=body.querySelector(`[data-craft-affix-tier="${index}"]`)?.value, tier=isVoraxLegendaryAffix(body,index)?family?.tiers[0]:family?.tiers.find((entry)=>entry.tier===tierValue); if(!tier)return ""; const sliders=[...body.querySelectorAll(`[data-craft-affix-roll="${index}"]`)]; return sliders.length?resolveModifierRolls(tier.template,sliders.map((slider)=>slider.value)):tier.template; }).filter(Boolean); }
function towerSequenceAllowed(type){ return towerSequencesForType(type).length>0; }
function rareBasesForType(type){ return rareBaseItemsSs13.filter((entry)=>entry.type===type&&!isLegacyRareBase(entry)).sort((a,b)=>b.level-a.level||a.name.localeCompare(b.name)); }
function rareBaseOptions(type){ return rareBasesForType(type).map((entry)=>`<option value="${escapeHtml(entry.id)}">Lv ${entry.level} · ${gameName("item",entry.name)}</option>`).join(""); }
function baseAffixOptions(type){ return `<option value="">${t("None")}</option>${(baseAffixesSs13[type]||[]).map((affix)=>`<option value="${escapeHtml(affix)}" data-tier="${escapeHtml(baseAffixTiersSs13[type]?.[affix]||"")}">${gameLineHtml("affix",affix.replaceAll("\n"," / "))}</option>`).join("")}`; }
function voraxBaseAffixOptions(type,slot){
  const pool=voraxBaseAffixSlotPool(type,slot);
  return `<option value="">${t("None")}</option>${pool.map((affix)=>`<option value="${escapeHtml(affix.modifier)}" data-tier="${escapeHtml(affix.tier)}">T${escapeHtml(affix.tier)} · ${gameLineHtml("affix",affix.modifier.replaceAll("\n"," / "))}</option>`).join("")}`;
}
function baseAffixRollControls(index,template){
  const ranges=modifierRollRanges(template);
  return ranges.map((range,rangeIndex)=>`<label class="base-affix-roll">${affixRollInputs(range,`data-base-affix-roll="${index}" data-range-index="${rangeIndex}"`)}</label>`).join("");
}
function configuredBaseAffixes(body){
  return [0,1].map((index)=>body.querySelector(`[data-craft-base-affix="${index}"]`)).filter(Boolean).map((select)=>{ const index=Number(select.dataset.craftBaseAffix);
    const template=select.value.trim(); if(!template) return "";
    const sliders=[...body.querySelectorAll(`[data-base-affix-roll="${index}"]`)];
    return sliders.length?resolveModifierRolls(template,sliders.map((slider)=>slider.value)):template;
  }).filter(Boolean);
}
function definedItemFields(item){ return Object.fromEntries(Object.entries(item).filter(([,value])=>value!==undefined)); }
function currentCraftPreview(){
  const body=$("#equipment-crafter-body"), type=body?.querySelector("[data-craft-type]"); if(!type) return null;
  const selected=type.selectedOptions[0], baseAffixModifiers=configuredBaseAffixes(body), prefixModifiers=configuredCraftAffixes(body,[0,1,2]), suffixModifiers=configuredCraftAffixes(body,[3,4,5]), modifiers=[...baseAffixModifiers,...prefixModifiers,...suffixModifiers];
  const baseAffixTierIds=[0,1].map((index)=>body.querySelector(`[data-craft-base-affix="${index}"]`)).filter(Boolean).map((select)=>select.value?select.selectedOptions[0]?.dataset.tier||"":"");
  const craftAffixFamilyIds=[0,1,2,3,4,5].map((index)=>body.querySelector(`[data-craft-affix-family="${index}"]`)?.value||"");
  const craftAffixTierIds=[0,1,2,3,4,5].map((index)=>isVoraxLegendaryAffix(body,index)?"L":body.querySelector(`[data-craft-affix-tier="${index}"]`)?.value||"");
  const craftAffixLegendary=[0,1,2,3,4,5].map((index)=>isVoraxLegendaryAffix(body,index));
  const baseEntry=equipmentCraftMode==="rare"?rareBaseItemsSs13.find((entry)=>entry.id===body.querySelector("[data-craft-base]")?.value):equipmentCraftMode==="vorax"?voraxCraftingSs13.bases.find((entry)=>entry.name===type.value):null;
  const slot=baseEntry?.slot||selected.dataset.slot;
  const blend=slot==="belt"?selectedBeltBlend(body):null; if(blend)modifiers.push(blend.modifier);
  const sequence=towerSequenceById(body.querySelector("[data-craft-sequence]")?.value); if(sequence)modifiers.push(sequence.modifier);
  const corrosionModifiers=configuredCraftCorrosion(body);
  return definedItemFields({corrosionModifiers:corrosionModifiers.length?corrosionModifiers:undefined,name:baseEntry?.name||rareBaseById(body.querySelector("[data-craft-base]")?.value)?.name||`${equipmentCraftMode==="vorax"?"Crafted":"Rare"} ${type.value}`,base:type.value,baseId:baseEntry?.id,beltBlendId:blend?.id,towerSequenceId:sequence?.id,implicitModifiers:[...(baseEntry?.modifiers||[])],baseAffixModifiers,baseAffixTierIds,prefixModifiers,suffixModifiers,craftAffixFamilyIds,craftAffixTierIds,craftAffixLegendary,slot,level:baseEntry?.level||Number(body.querySelector("[data-craft-level]")?.value)||100,itemLevel:Number(body.querySelector("[data-craft-level]")?.value)||100,energy:equipmentEnergyAllowed(slot)?Number(body.querySelector("[data-craft-energy]")?.value)||0:0,icon:baseEntry?.icon,source:baseEntry?.source,modifiers:[...(baseEntry?.modifiers||[]),...modifiers],affixCount:modifiers.length,defenses:{},rarity:equipmentCraftMode});
}
function updateCraftPreview(){ const body=$("#equipment-crafter-body"), card=body?.querySelector("[data-craft-item-card]:not([data-legendary-card])"), item=card&&currentCraftPreview(); if(item)refreshCraftCard(body,card,item); }
// ---------------------------------------------------------------------------------------------------------------------------------
// The Craft dialogs' item card (src/craft-item-card.js; orchestrator design 2026-12-03): the card is the editor. The pickers hold the
// dialog's own controls (the data-craft-* / data-legendary-* selects, inputs and sliders), which stay the only source of the item
// (currentCraftPreview, the Add to Inventory handler); the refreshes below only redraw the card's header, row summaries and counts.
function craftCardClasses(item){ return `craft-item-card equipment-preview rarity-${itemCardRarity(itemDisplayRarity(item),item)}${sixAffixClass(item)}${pricelessClass(item)}${itemLevel100Class(item)}`; }
function craftCardHeadHtml(item,itemLevel){ const rarity=itemDisplayRarity(item), rarityLabel=t(rarity==="vorax"?"VORAX GEAR":rarity.toUpperCase()); return `${aemberOriginBadge(item)}<img src="${gearIcon(item)}" alt=""><div class="craft-card-title"><h3>${gameName(rarity==="legendary"?"legendary":"item",item.name)}</h3><small>${escapeHtml(rarityLabel)} · ${gameName("itemType",item.base||titleCase(item.slot))} · ${escapeHtml(t("Item level {level}",{level:itemLevel}))}</small>${isTransformedAember(item)?`<em class="aember-origin-chip">${t("From First Aember · Corroded")}</em>`:""}</div>`; }
function setCardSummary(root,key,summary){ const target=root.querySelector(`[data-card-summary="${key}"]`); if(!target)return; target.innerHTML=cardSummaryMarkup(summary); const row=target.closest("[data-card-row]"); if(row)row.dataset.cardEmpty=String(Boolean(summary.empty));
  // A filled row with a Remove button is removed by a right-click too (user request 2026-12-04): its button says so.
  const toggle=row?.querySelector("[data-card-row-toggle]"); if(toggle){ if(!summary.empty&&cardRowRemovable(root,key))toggle.title=t("Right-click to remove"); else toggle.removeAttribute("title"); } }
function cardRowRemovable(root,key){ const body=root?.closest?.("#equipment-crafter-body")||$("#equipment-crafter-body"); return Boolean(body?.querySelector(`[data-card-clear="${CSS.escape(String(key))}"]`)); }
// Right-click removes a filled removable row (user request 2026-12-04, "make right click remove affixes"), exactly as its Remove button:
// the card rows with a Remove button (prefix / suffix, base affix, corrosion, Belt Blend, TOWER and their legendary forms) and First
// Aember's lines. Legendary Mod lines, implicit lines, empty rows and the value boxes keep the browser's menu.
$("#equipment-crafter-body")?.addEventListener("contextmenu",(event)=>{
  if(event.target.closest?.("input,select,textarea"))return;
  const aember=event.target.closest?.("[data-aember-row]"); if(aember){ const remove=aember.querySelector("[data-remove-aember]"); if(remove){ event.preventDefault(); remove.click(); } return; }
  const row=event.target.closest?.("[data-card-row]"); if(!row||row.dataset.cardEmpty==="true")return;
  const clear=$("#equipment-crafter-body").querySelector(`[data-card-clear="${CSS.escape(row.dataset.cardRow)}"]`); if(!clear)return;
  event.preventDefault(); clear.click();
});
function setCardCount(root,key,html){ const target=root.querySelector(`[data-card-count="${key}"]`); if(target)target.innerHTML=html; }
function setCardNote(root,key,text){ const target=root.querySelector(`[data-card-note="${key}"]`); if(!target)return; target.textContent=text; target.hidden=!text; }
// A row is shown only while its select offers more than None (an item type with no base affixes or no corrosion pool hides them). The
// select is found in the dialog body too: a picker docked in the Rare side panel sits outside the card.
function cardRowAvailable(root,key){ const selector=`[data-card-picker="${key}"] select`, select=root.querySelector(selector)||root.closest?.("#equipment-crafter-body")?.querySelector(selector), row=root.querySelector(`[data-card-row="${key}"]`); const available=Boolean(select&&select.options.length>1); if(row)row.hidden=!available; return available; }
// A belt blend's name beside its section heading, unless the line already shows it (a Medium Talent is named by its effect, a named
// talent's line starts with its [Name]).
function cardBlendDetail(blend){ return blend&&!String(blend.modifier||"").includes(blend.label)?gameLineHtml("item",blend.label):""; }
function rollValues(root,selector){ return [...root.querySelectorAll(selector)].map((slider)=>slider.value); }
// The typed values of a row (round 3, user request 2026-12-03): one per rolled number, read from the picker's own sliders; a row with
// nothing rolled has none. A focused input keeps what is being typed (syncCardValueInputs).
// slot: the number's place in the line (`template`, fixed numbers counted; rangeSlotIndexes), so Tab keeps its place when a tier fixes one.
function sliderSpecs(root,selector,template=""){ const slots=rangeSlotIndexes(template); return [...root.querySelectorAll(selector)].map((slider,index)=>({value:slider.value,min:slider.min,max:slider.max,slot:slots[Number(slider.dataset.rangeIndex??index)]??index})); }
function setCardValues(card,key,specs,rank){ syncCardValueInputs(card.querySelector(`[data-card-values="${key}"]`),key,specs,{rank,label:t("Roll value")},document.activeElement); }
// A corrosion implicit's numbers move together with its percent slider (interpolateCorrosionRoll); each number that rolls is a typed
// value with its own low and high (numberIndex: its place in the line).
const numbersOf=(text)=>[...String(text??"").matchAll(/-?\d+(?:\.\d+)?/g)].map((match)=>Number(match[0]));
function corrosionValueSpecs(entry,text){ if(!entry||entry.min===entry.max)return []; const lows=numbersOf(entry.min), highs=numbersOf(entry.max), shown=numbersOf(text); return lows.map((low,numberIndex)=>({numberIndex,value:shown[numberIndex]??low,min:Math.min(low,highs[numberIndex]??low),max:Math.max(low,highs[numberIndex]??low)})).filter((spec)=>spec.min!==spec.max); }
function cardCorrosionEntry(key){ const body=$("#equipment-crafter-body"); if(key==="lcorrosion")return corrosionImplicitsForBase(selectedLegendaryBase)[selectedCorrosionIndex]||null; const select=body?.querySelector("[data-craft-corrosion]"); return select&&/^\d+$/.test(select.value)?craftCorrosionPool(body.querySelector("[data-craft-type]")?.value)[Number(select.value)]||null:null; }
function refreshCraftCard(body,card,item){
  card.className=craftCardClasses(item);
  const head=card.querySelector("[data-card-head]"); if(head)head.innerHTML=craftCardHeadHtml(item,item.itemLevel||100);
  const implicit=card.querySelector("[data-card-implicit]"); if(implicit)implicit.innerHTML=(item.implicitModifiers||[]).map((line)=>cardFixedLineMarkup(modifierTextMarkup(line))).join("");
  const corrosionShown=cardRowAvailable(card,"corrosion"); if(corrosionShown)setCardSummary(card,"corrosion",item.corrosionModifiers?.length?{text:modifierTextMarkup(item.corrosionModifiers.join("\n"))}:{empty:t("+ Add corrosion implicit")});
  const implicitSection=card.querySelector('[data-card-section="implicit"]'); if(implicitSection)implicitSection.hidden=!corrosionShown&&!(item.implicitModifiers||[]).length;
  card.querySelector('[data-card-row="corrosion"]')?.classList.toggle("craft-card-corroded",Boolean(item.corrosionModifiers?.length));
  setCardValues(card,"corrosion",corrosionShown&&item.corrosionModifiers?.length&&body.querySelector("[data-craft-corrosion-roll]")?corrosionValueSpecs(cardCorrosionEntry("corrosion"),item.corrosionModifiers[0]):[],CARD_VALUE_RANKS.corrosion);
  // A corrosion line removes the rolled Base Affixes in game (src/gear-base-stats.js); the rows stay editable and the item keeps them.
  const replaced=corrosionRemovesBaseAffixes(item); let baseCount=0, baseShown=0;
  [0,1].forEach((index)=>{ const key=`base-${index}`, select=body.querySelector(`[data-craft-base-affix="${index}"]`); if(!cardRowAvailable(card,key))return; baseShown+=1; card.querySelector(`[data-card-row="${key}"]`)?.classList.toggle("craft-card-replaced",replaced&&Boolean(select?.value));
    if(!select?.value){ setCardSummary(card,key,{empty:t("+ Add base affix")}); setCardValues(card,key,[],CARD_VALUE_RANKS.base); return; } baseCount+=1; const tier=select.selectedOptions[0]?.dataset.tier||"", values=rollValues(body,`[data-base-affix-roll="${index}"]`);
    setCardSummary(card,key,{chip:affixTierBadge(tier?`T${tier}`:""),text:modifierTextMarkup(values.length?resolveModifierRolls(select.value.trim(),values):select.value.trim())}); setCardValues(card,key,sliderSpecs(body,`[data-base-affix-roll="${index}"]`,select.value),CARD_VALUE_RANKS.base); });
  const baseSection=card.querySelector('[data-card-section="base"]'); if(baseSection)baseSection.hidden=!baseShown; setCardCount(card,"base",`${baseCount}/2`); setCardNote(card,"base",replaced&&baseCount?t("Removed by the corrosion implicit"):"");
  const blend=selectedBeltBlend(body); setCardSummary(card,"blend",blend?{text:modifierTextMarkup(blend.modifier)}:{empty:t("+ Add belt blend")}); setCardCount(card,"blend",cardBlendDetail(blend));
  const sequence=towerSequenceById(body.querySelector("[data-craft-sequence]")?.value); setCardSummary(card,"tower",sequence?{text:modifierTextMarkup(sequence.modifier)}:{empty:t("+ Add TOWER sequence")}); setCardCount(card,"tower",sequence?escapeHtml(`${sequence.grade} · ${sequence.sequence}`):"");
  const counts={prefix:0,suffix:0};
  [0,1,2,3,4,5].forEach((index)=>{ const key=`affix-${index}`, side=index<3?"prefix":"suffix", family=craftAffixFamily(body,index), legendary=isVoraxLegendaryAffix(body,index); card.querySelector(`[data-card-row="${key}"]`)?.classList.toggle("craft-card-legendary-line",legendary&&Boolean(family));
    if(!family){ setCardSummary(card,key,{empty:t(side==="prefix"?"+ Add prefix":"+ Add suffix")}); setCardValues(card,key,[],CARD_VALUE_RANKS[side]); return; } counts[side]+=1;
    const tierValue=body.querySelector(`[data-craft-affix-tier="${index}"]`)?.value||"", text=configuredCraftAffixes(body,[index])[0]||"", flag=body.querySelector(`[data-craft-affix-flag="${index}"]`)?.textContent||graftRollRepeatFlag(body,index);
    syncTierChips(body,index,tierValue);
    setCardSummary(card,key,text?{chip:legendary?graftDonorChip(family):affixTierBadge(tierValue?`T${tierValue}`:""),text:modifierTextMarkup(text),warning:flag}:{text:escapeHtml(craftFamilyLabelText(family.label)),warning:t("No tiers at this item level")}); setCardValues(card,key,text?sliderSpecs(body,`[data-craft-affix-roll="${index}"]`,family.tiers?.find((tier)=>String(tier.tier)===String(tierValue))?.template||""):[],CARD_VALUE_RANKS[side]); });
  setCardCount(card,"prefix",`${counts.prefix}/3`); setCardCount(card,"suffix",`${counts.suffix}/3`);
  openCardPicker=setCardPicker(body,openCardPicker);
}
function refreshLegendaryCard(body,card,item){
  card.className=`${craftCardClasses({...item,rarity:"legendary"})}`;
  const head=card.querySelector("[data-card-head]"); if(head)head.innerHTML=craftCardHeadHtml({...item,rarity:item.rarity||"legendary"},Number(body.querySelector("[data-legendary-item-level]")?.dataset.legendaryItemLevel)||100);
  const implicit=card.querySelector("[data-card-implicit]"); if(implicit)implicit.innerHTML=(item.implicitModifiers||[]).map((line)=>cardFixedLineMarkup(modifierTextMarkup(line))).join("");
  const corrosionShown=cardRowAvailable(card,"lcorrosion"), implicitSection=card.querySelector('[data-card-section="implicit"]'); if(implicitSection)implicitSection.hidden=!corrosionShown&&!(item.implicitModifiers||[]).length;
  if(corrosionShown){ const corrosion=configuredCorrosionModifier(); setCardSummary(card,"lcorrosion",corrosion?{text:modifierTextMarkup(corrosion)}:{empty:t("+ Add corrosion implicit")}); card.querySelector('[data-card-row="lcorrosion"]')?.classList.toggle("craft-card-corroded",Boolean(corrosion)); setCardValues(card,"lcorrosion",corrosion&&body.querySelector("[data-corrosion-roll]")?corrosionValueSpecs(cardCorrosionEntry("lcorrosion"),corrosion):[],CARD_VALUE_RANKS.corrosion); }
  const blend=beltBlendById(selectedLegendaryBeltBlendId); setCardSummary(card,"lblend",blend?{text:modifierTextMarkup(blend.modifier)}:{empty:t("+ Add belt blend")}); setCardCount(card,"lblend",cardBlendDetail(blend));
  const sequence=towerSequenceById(selectedLegendaryTowerSequenceId); setCardSummary(card,"ltower",sequence?{text:modifierTextMarkup(sequence.modifier)}:{empty:t("+ Add TOWER sequence")}); setCardCount(card,"ltower",sequence?escapeHtml(`${sequence.grade} · ${sequence.sequence}`):"");
  openCardPicker=setCardPicker(body,openCardPicker);
}
// The rare / Vorax card: a compact strip (item type, base item, item level, Energy), then the item card with a picker per line.
function craftCardRowControlLabel(label,control){ return `<label class="craft-card-control"><span>${label}</span>${control}</label>`; }
// The Rare crafter's affix side panel (src/craft-affix-panel.js; orchestrator design 2026-12-03, the game's craft screen): a Prefix or
// Suffix row clicked on the card is the selected slot (openCardPicker "affix-N"); the panel beside the card lists the side's pool by
// library, and its rows drive the slots' own selects with the events the old picker sent, so the item is built as before. The selected
// slot's picker (its hidden family select, tier chips, rolls and Remove) is docked in the panel's "Selected slot" area and goes back to
// its row when the selection moves. Rare only: Vorax and Legendary keep their inline pickers.
let affixPanelLibrary="Basic Affix";
const isRareAffixKey=(key)=>(equipmentCraftMode==="rare"||equipmentCraftMode==="vorax")&&/^affix-[0-5]$/.test(String(key??""));
// The Base Affix slots open the same panel (user request 2026-12-03): one select's options per slot, no library tabs.
// The Corrosion Implicit, Belt Blend and TOWER Sequence rows too (user requests 2026-12-03, "corrosion too", "the belt blend and
// tower sequence too"): single slots.
const RARE_PANEL_KEYS=["affix-0","affix-1","affix-2","affix-3","affix-4","affix-5","base-0","base-1","corrosion","blend","tower","lcorrosion","lblend","ltower"];
// The Vorax crafter takes the same panel (user request 2026-12-03, "apply the panel to legendary and vorax too").
function rarePanelKind(key){ const text=String(key??""); if(equipmentCraftMode==="legendary")return ["lcorrosion","lblend","ltower"].includes(text)?text:/^lmod-\d+$/.test(text)?"lmod":text==="aember"?"aember":null; if(equipmentCraftMode!=="rare"&&equipmentCraftMode!=="vorax")return null; return /^affix-[0-5]$/.test(text)?"affix":/^base-[01]$/.test(text)?"base":["corrosion","blend","tower"].includes(text)?text:null; }
const isRarePanelKey=(key)=>Boolean(rarePanelKind(key));
function affixPanelMarkup(){ return `<aside class="craft-affix-panel" data-craft-affix-panel hidden aria-label="${escapeHtml(t("Possible Affixes"))}"><div class="craft-affix-panel-tabs" role="tablist" data-affix-panel-tabs></div><label class="craft-affix-panel-search"><span aria-hidden="true">⌕</span><input type="search" data-affix-panel-search tabindex="-1" placeholder="${escapeHtml(t("Search affixes…"))}" aria-label="${escapeHtml(t("Search affixes…"))}" autocomplete="off" spellcheck="false"></label><div class="craft-affix-panel-head"><span>${t("Possible Affixes")}</span><small>${t("Highest Tier")}</small></div><div class="craft-affix-panel-list" data-affix-panel-list></div><p class="craft-affix-panel-none" data-affix-panel-nomatch hidden>${t("No matching affixes")}</p><section class="craft-affix-panel-slot"><h4 data-affix-panel-slot-label></h4><p class="craft-affix-panel-empty">${t("Pick an affix above for this slot.")}</p><div data-affix-panel-host></div></section></aside>`; }
// A Vorax slot's Legendary graft line is its own affix type (a donor's line, not a craft family): only the same line clashes.
// A Vorax slot's Legendary graft line is its own affix type (a donor's line, not a craft family). The rolls of one donor line (a rolled
// slot or placeholder: the graft data's slotIndex, src/vorax-legendary-pool.js) are one type (user rule 2026-12-04, "block it"): once
// one roll is on the item the others are greyed, the slot being replaced excepted.
const graftLineKey=graftLineTypeKey;
const panelFamily=(body,index,family)=>family&&isVoraxLegendaryAffix(body,index)?{...family,typeKey:graftLineKey(family)}:family;
// A saved item holding two rolls of one donor line keeps both; the later one is flagged on its card row.
function graftRollRepeatFlag(body,index){ if(!isVoraxLegendaryAffix(body,index))return ""; const family=craftAffixFamily(body,index); if(!family)return ""; const key=graftLineKey(family); return [0,1,2,3,4,5].slice(0,index).some((slot)=>isVoraxLegendaryAffix(body,slot)&&craftAffixFamily(body,slot)&&graftLineKey(craftAffixFamily(body,slot))===key)?t("Another roll of this line is already on the item"):""; }
// Catalog entries that are tiers of one game family (config_modifier byte 4) are one panel row (user request 2026-12-03, "one affix class
// appears as three separate rows"; src/data/gear/panel-family-groups-ss14.generated.js): the slot's pool grouped, and a slot holding any
// member is that group's entry. A Vorax Legendary graft pool is not grouped.
function panelGroupMap(body,index){ if(isVoraxLegendaryAffix(body,index))return null; const type=body.querySelector("[data-craft-type]")?.value; return (equipmentCraftMode==="vorax"?panelFamilyGroupsSs14.vorax:equipmentCraftMode==="rare"?panelFamilyGroupsSs14.craft:null)?.[type]||null; }
function panelPool(body,index){ const type=body.querySelector("[data-craft-type]")?.value; return groupPanelFamilies(craftAffixPool(type,index,body).map((family)=>panelFamily(body,index,family)),panelGroupMap(body,index)); }
function affixPanelSlotEntries(body){ return [0,1,2,3,4,5].map((index)=>{ const family=panelFamily(body,index,craftAffixFamily(body,index)); return affixSlotEntry(family&&panelGroupMap(body,index)?.[family.id]?panelGroupFamily(family,panelPool(body,index)):family); }); }
// Each panel row's picker in its row, the open one (a Rare affix or base slot) in the panel; moves only what is out of place.
function dockAffixPickers(body,key){ const panel=body?.querySelector("[data-craft-affix-panel]"), host=panel?.querySelector("[data-affix-panel-host]"); if(!host)return;
  RARE_PANEL_KEYS.forEach((slotKey)=>{ const picker=body.querySelector(`[data-card-picker="${slotKey}"]`), row=body.querySelector(`[data-card-row="${slotKey}"]`); if(!picker||!row)return; const home=slotKey===key?host:row; if(picker.parentElement!==home)home.appendChild(picker); }); }
// setOpenCardPicker with the panel: a Rare panel row opens (selects) through the panel. The panel always shows (user request
// 2026-12-03, "make it so the affix selector side always shows"): with nothing selected it selects the first empty prefix, else the
// first empty suffix, else Prefix 1 (src/craft-affix-panel.js defaultPanelSlot), on its slot's library tab.
function setCardPicker(body,key){ const panel=body?.querySelector("[data-craft-affix-panel]"); if(!panel)return setOpenCardPicker(body,key);
  const rowShown=(rowKey)=>{ const kind=rarePanelKind(rowKey); if(kind==="lmod")return legendaryLineHasChoice(body,String(rowKey).slice(5)); if(kind==="aember")return Boolean(body.querySelector(".craft-card-aember")); const row=body.querySelector(`[data-card-row="${rowKey}"]`); return Boolean(row&&!row.hidden&&!row.closest("[hidden]")); };
  if(equipmentCraftMode==="legendary"){ if(!isRarePanelKey(key)||!rowShown(key))key=null;
    const kind=rarePanelKind(key); panel.hidden=!kind; dockAffixPickers(body,LEGENDARY_PANEL_KEYS.includes(key)?key:null); dockLegendaryLine(body,key);
    let open=kind?String(key):null; if(LEGENDARY_PANEL_KEYS.includes(key)){ open=setOpenCardPicker(body,key); } else setOpenCardPicker(body,null);
    body.querySelector(".item-card-crafter")?.classList.toggle("craft-affix-panel-open",!panel.hidden); renderAffixPanel(body,open); return open; }
  if(!isRarePanelKey(key)||!rowShown(key)){ const slots=affixPanelSlotEntries(body), slot=defaultPanelSlot(slots); affixPanelLibrary=defaultPanelLibrary(slots,slot,panelLibraries(body.querySelector("[data-craft-level]")?.value,{mode:equipmentCraftMode})); key=`affix-${slot}`; }
  const docked=isRarePanelKey(key)?String(key):null; panel.hidden=!docked; dockAffixPickers(body,docked); const open=setOpenCardPicker(body,key);
  if(docked&&open!==docked){ panel.hidden=true; dockAffixPickers(body,null); }
  body.querySelector(".item-card-crafter")?.classList.toggle("craft-affix-panel-open",!panel.hidden); renderAffixPanel(body,open); return open; }
// The panel's search field (user request 2026-12-03, "make these affixes searchable"): it filters the list's rows by a case-insensitive
// substring of their text, in English (data-search-text) and as shown; kept across tabs, cleared when the selected row changes.
let panelSearchKey=null;
function applyPanelSearch(panel){
  const input=panel?.querySelector("[data-affix-panel-search]"), list=panel?.querySelector("[data-affix-panel-list]"); if(!input||!list)return;
  // The searchable select's matcher (src/affix-editor-input.js, user request 2026-12-04: "6 evasion" finds "+6% Evasion" as before): words in
  // any order, each a substring (a number a whole number of the row, ranges' ends included), "%" and "+" ignored; the row's English text
  // joins its shown text (searchableText), so a Chinese view finds English words too.
  const query=input.value.trim(), tokens=affixSearchTokens(query), rows=[...list.querySelectorAll(".craft-affix-option")]; let shown=0;
  for(const row of rows){ const match=!tokens.length||affixSearchMatches(tokens,searchableText(`${row.dataset.searchText||""} ${row.textContent}`)); row.hidden=!match; if(match)shown+=1; }
  for(const heading of list.querySelectorAll(".craft-affix-panel-group")){ let next=heading.nextElementSibling, any=false; while(next&&!next.matches(".craft-affix-panel-group")){ if(next.matches(".craft-affix-option")&&!next.hidden)any=true; next=next.nextElementSibling; } heading.hidden=!any; }
  const none=panel.querySelector("[data-affix-panel-nomatch]"); if(none)none.hidden=!(query&&rows.length&&!shown);
}
function renderAffixPanel(body,key=openCardPicker){
  const panel=body?.querySelector("[data-craft-affix-panel]"), input=panel?.querySelector("[data-affix-panel-search]");
  if(input&&String(key??"")!==String(panelSearchKey??"")){ if(document.activeElement!==input)input.value=""; panelSearchKey=key??null; panelCategory=null; }
  renderAffixPanelList(body,key); applyPanelSearch(panel);
}
function renderAffixPanelList(body,key=openCardPicker){
  const panel=body?.querySelector("[data-craft-affix-panel]"); if(!panel||panel.hidden||!isRarePanelKey(key))return;
  if(rarePanelKind(key)==="lmod"||rarePanelKind(key)==="aember")return renderLegendaryPanel(body,panel,key);
  panel.dataset.noList="false"; body.querySelector(".craft-card-aember")?.classList.remove("craft-card-selected");
  if(rarePanelKind(key)!=="affix")return renderOptionPanel(body,panel,key);
  const index=Number(String(key).slice(6)), side=slotSide(index), level=body.querySelector("[data-craft-level]")?.value, type=body.querySelector("[data-craft-type]")?.value, legendaryGraft=isVoraxLegendaryAffix(body,index), shownLibraries=panelLibraries(level,{mode:equipmentCraftMode}), libraries=legendaryGraft?[null]:shownLibraries, slots=affixPanelSlotEntries(body);
  if(!legendaryGraft&&!libraries.includes(affixPanelLibrary))affixPanelLibrary=libraries[0];
  // A Vorax slot's Legendary graft toggle sits at the tab row's right end (user request 2026-12-03, "put the legendary box at the top"):
  // it drives the slot's own toggle; while it is on the list is the graft pool and the library tabs are disabled.
  const graftToggle=equipmentCraftMode==="vorax"?`<button type="button" class="craft-affix-panel-graft" data-panel-vorax-legendary="${index}" aria-pressed="${legendaryGraft}" title="${escapeHtml(t("Use a Legendary item affix in this slot"))}"><span class="vorax-legendary-gem" aria-hidden="true"></span>${t("Legendary")}</button>`:"";
  panel.querySelector("[data-affix-panel-tabs]").innerHTML=shownLibraries.map((library)=>`<button type="button" role="tab" class="craft-affix-panel-tab" data-affix-panel-tab="${escapeHtml(library)}" aria-selected="${!legendaryGraft&&library===affixPanelLibrary}"${legendaryGraft?" disabled":""}>${t(library)}</button>`).join("")+graftToggle;
  const reasonText=(row)=>row.reason==="type"?t(legendaryGraft?"(Another roll of this line is already on the item)":"(The same type of affix already exists)"):row.reason==="cap"?t(row.library==="Ultimate Affix"?"(At most 2 Ultimate affixes)":"(At most 2 Advanced affixes)"):row.reason==="level"?(row.requiredLevel==null?t("(Not in a Vorax item level band)"):t("(Needs item level {level})",{level:row.requiredLevel})):"";
  // One graft legendary per item (user rule 2026-12-04): with a graft line from donor X in another slot than the one a tick fills, the
  // list holds X's lines only (a saved item with two donors: both), under a note naming them.
  const donorsOnItem=legendaryGraft?graftListDonors([0,1,2,3,4,5].map((slot)=>isVoraxLegendaryAffix(body,slot)?craftAffixFamily(body,slot)?.donor||null:null),index):[];
  const families=panelPool(body,index).filter((family)=>!donorsOnItem.length||donorsOnItem.includes(family?.donor));
  // A graft list belongs to its own slot (the Legendary toggle is per slot): a tick fills or replaces that slot, never another one.
  const rows=affixPanelRows({families,slots,selectedSlot:index,library:legendaryGraft?null:affixPanelLibrary,itemLevel:level,mode:equipmentCraftMode,fillSelected:legendaryGraft});
  const donorNames=donorsOnItem.map((name)=>displayGameText("legendary",graftDonor(name)?.name||name));
  const donorNote=donorNames.length?`<p class="craft-affix-panel-note" data-graft-donor-note>${escapeHtml(donorNames.length>1?t("Showing lines from {donors} (the item's graft legendaries).",{donors:donorNames.join(t(" and "))}):t("Showing lines from {donor} (the item's graft legendary).",{donor:donorNames[0]}))}</p>`:"";
  panel.querySelector("[data-affix-panel-list]").innerHTML=donorNote+(rows.length?rows.map((row)=>{ const reason=reasonText(row), donor=legendaryGraft?graftDonor(row.family?.donor):null, donorName=donor?displayGameText("legendary",donor.name):""; return `<button type="button" class="craft-affix-option${row.checked?" checked":""}${legendaryGraft?" with-donor-icon":""}${RED_GRAFT_DONORS.has(donor?.id)?" red-donor":""}" data-affix-panel-family="${escapeHtml(row.id)}" data-search-text="${escapeHtml(`${row.rangeText} ${row.family?.searchText||row.family?.label||""}`)}" aria-pressed="${row.checked}"${donorName?` title="${escapeHtml(donorName)}"`:""}${row.disabled?` disabled aria-disabled="true"`:""}>${legendaryGraft?(donor?.icon?`<img class="craft-affix-option-icon" src="${escapeHtml(donor.icon)}" alt="" loading="lazy" decoding="async" title="${escapeHtml(donorName)}">`:`<i class="craft-affix-option-icon" aria-hidden="true"></i>`):""}<span class="craft-affix-option-text">${modifierTextMarkup(row.rangeText)}${reason?`<small>${escapeHtml(reason)}</small>`:""}</span>${row.tier?affixTierBadge(row.tier==="L"?"L":`T${row.tier}`):`<i class="craft-card-chip-space" aria-hidden="true"></i>`}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`; }).join(""):`<p class="craft-affix-panel-none">${t("No affixes of this kind for this item.")}</p>`);
  panel.querySelector("[data-affix-panel-slot-label]").textContent=t("Selected slot: {slot}",{slot:side==="prefix"?t("Prefix {number}",{number:index+1}):t("Suffix {number}",{number:index-2})});
  panel.dataset.slotEmpty=String(!slots[index]);
}
// A click on a prefix or suffix row keeps the library tab (user request 2026-12-03); a filled slot whose affix is in another library
// shows that affix's tab, and a tab the slot does not have falls back (src/craft-affix-panel.js keptPanelLibrary).
// A Vorax graft line's donor legendary (user request 2026-12-03): its catalog entry, for the row's icon and name.
// Graft donors drawn on the red Vorax card art in the graft list (user request 2026-12-04), by the legendary catalog's id: no flag in the
// catalog or the reference page sets them apart (all three are ordinary quality-100 legendaries there).
const RED_GRAFT_DONORS=new Set(["Lone_Walkers_Boots","Pantheons_Elegy","Eternity"]);
let graftDonors=null;
function graftDonor(name){ if(!name)return null; graftDonors??=new Map(legendaryGearSs13.map((entry)=>[entry.name.toLowerCase(),entry])); return graftDonors.get(String(name).toLowerCase())||null; }
// A Vorax card row holding a Legendary graft line shows its donor legendary's icon in the chip column (user request 2026-12-03), else the
// "L" chip; the row keeps its legendary styling (craft-card-legendary-line).
function graftDonorChip(family){ const donor=graftDonor(family?.donor); if(!donor?.icon)return affixTierBadge("L"); const name=displayGameText("legendary",donor.name); return `<img class="craft-card-donor-icon" src="${escapeHtml(donor.icon)}" alt="" loading="lazy" decoding="async" title="${escapeHtml(name)}">`; }
function selectAffixSlot(body,index){ const slots=affixPanelSlotEntries(body); affixPanelLibrary=keptPanelLibrary(affixPanelLibrary,slots,index,panelLibraries(body.querySelector("[data-craft-level]")?.value,{mode:equipmentCraftMode}),{filledSelection:true}); openCardPicker=setCardPicker(body,`affix-${index}`); }
// A family row: add it (fill target) or remove it (a checked row); the selection then moves (src/craft-affix-panel.js affixPanelToggle).
function toggleAffixPanelFamily(body,id){
  if(!isRareAffixKey(openCardPicker))return; const index=Number(String(openCardPicker).slice(6)), family=panelPool(body,index).find((entry)=>entry.id===id); if(!family)return;
  const step=affixPanelToggle({slots:affixPanelSlotEntries(body),selectedSlot:index,family,fillSelected:isVoraxLegendaryAffix(body,index)}); if(step.action==="blocked")return;
  // A group's tick lands on the row's tier (T1, else the best craftable one) in its own catalog entry, as picking that entry and tier
  // in the slot's selects would.
  const summary=family.members&&step.action==="add"?familyPanelSummary(family,body.querySelector("[data-craft-level]")?.value,{mode:equipmentCraftMode}):null;
  const select=body.querySelector(`[data-craft-affix-family="${step.slot}"]`), value=step.action==="add"?(summary?.familyId||family.id):""; if(select&&select.value!==value){ select.value=value; select.dispatchEvent(new Event("input",{bubbles:true})); select.dispatchEvent(new Event("change",{bubbles:true})); }
  const tierSelect=summary?.tier&&body.querySelector(`[data-craft-affix-tier="${step.slot}"]`); if(tierSelect&&tierSelect.value!==summary.tier&&[...tierSelect.options].some((option)=>option.value===summary.tier)){ tierSelect.value=summary.tier; tierSelect.dispatchEvent(new Event("input",{bubbles:true})); }
  openCardPicker=setCardPicker(body,`affix-${step.nextSelected}`); focusPanelSearch(body)||body.querySelector(`[data-affix-panel-family="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
}
// The option rows (Base Affix 1 / 2): the slot's select options, one row each; a tick sets the group's selects as a pick in the
// select would (src/craft-affix-panel.js optionPanelToggle).
function optionPanelGroup(body,key){
  const kind=rarePanelKind(key);
  if(kind==="base"&&equipmentCraftMode==="vorax"){ const slot=Number(String(key).slice(5)); return {kind,selects:[body.querySelector(`[data-craft-base-affix="${slot}"]`)],selected:0,keyOf:()=>`base-${slot}`,tab:t("Base Affix"),label:()=>t(`Base Affix ${slot+1}`),text:(option)=>option.value}; }
  if(kind==="base"){ const selects=[0,1].map((index)=>body.querySelector(`[data-craft-base-affix="${index}"]`)); return {kind,selects,selected:Number(String(key).slice(5)),keyOf:(index)=>`base-${index}`,tab:t("Base Affix"),label:(index)=>t(`Base Affix ${index+1}`),text:(option)=>option.value}; }
  if(kind==="corrosion"){ const select=body.querySelector("[data-craft-corrosion]"), pool=craftCorrosionPool(body.querySelector("[data-craft-type]")?.value); return {kind,selects:[select],selected:0,keyOf:()=>"corrosion",tab:t("Corrosion Implicit"),label:()=>t("Corrosion Implicit"),text:(option)=>pool[Number(option.value)]?.label??option.textContent}; }
  if(kind==="lcorrosion"){ const select=body.querySelector("[data-legendary-corrosion]"), pool=corrosionImplicitsForBase(selectedLegendaryBase); return {kind,selects:[select],selected:0,keyOf:()=>"lcorrosion",tab:t("Corrosion Implicit"),label:()=>t("Corrosion Implicit"),text:(option)=>pool[Number(option.value)]?.label??option.textContent}; }
  if(kind==="lblend"||kind==="ltower"){ const blend=kind==="lblend", select=body.querySelector(blend?"[data-legendary-belt-blend]":"[data-legendary-tower-sequence]"); return {kind,selects:[select],selected:0,keyOf:()=>kind,tab:t(blend?"Belt Blend":"TOWER Sequence"),label:()=>t(blend?"Belt Blend":"TOWER Sequence"),text:(option)=>(blend?beltBlendById(option.value):towerSequenceById(option.value))?.modifier??option.textContent,...(blend?BLEND_TABS:TOWER_TABS)}; }
  if(kind==="blend")return {kind,selects:[body.querySelector("[data-craft-belt-blend]")],selected:0,keyOf:()=>"blend",tab:t("Belt Blend"),label:()=>t("Belt Blend"),text:(option)=>beltBlendById(option.value)?.modifier??option.textContent,note:(option)=>{ const blend=beltBlendById(option.value); return blend&&!String(blend.modifier||"").includes(blend.label)?displayGameLine("item",blend.label):""; },...BLEND_TABS};
  if(kind==="tower")return {kind,selects:[body.querySelector("[data-craft-sequence]")],selected:0,keyOf:()=>"tower",tab:t("TOWER Sequence"),label:()=>t("TOWER Sequence"),text:(option)=>towerSequenceById(option.value)?.modifier??option.textContent,note:(option)=>{ const sequence=towerSequenceById(option.value); return sequence?`${sequence.grade} · ${sequence.sequence}`:""; },...TOWER_TABS};
  return null;
}
function optionPanelValues(group){ return group.selects.map((select)=>{ const value=select?.value??""; return value===""||value==="-1"?"":value; }); }
function optionPanelOptions(group){ return [...(group.selects[group.selected]?.options||[])].filter((option)=>option.value!==""&&option.value!=="-1").map((option)=>({value:option.value,tier:option.dataset.tier||"",text:group.text(option),note:group.note?.(option)||""})); }
// The Belt Blend list is split by blend category (user request 2026-12-03, the game's own tabs "Medium Talent", "Core Talents",
// "Aromatic Talent") and the TOWER Sequence list by grade ("Intermediate Sequence", "Advanced Sequence"): the tab opens on the current
// option's category, else the first; a category with no option for this item shows no tab.
const BLEND_TAB_LABELS={"Medium Talent":"Medium Talent","Core Talent":"Core Talents","Aromatic Talent":"Aromatic Talent"};
const BLEND_TABS={categories:BELT_BLEND_CATEGORIES,categoryOf:(value)=>beltBlendById(value)?.category||"",tabLabels:BLEND_TAB_LABELS};
const TOWER_TABS={categories:["Intermediate","Advanced"],categoryOf:(value)=>towerSequenceById(value)?.grade||"",tabLabels:{Intermediate:"Intermediate Sequence",Advanced:"Advanced Sequence"}};
let panelCategory=null;
function renderOptionPanel(body,panel,key){
  const group=optionPanelGroup(body,key); if(!group)return; const values=optionPanelValues(group), rows=optionPanelRows({options:optionPanelOptions(group),values});
  const categories=group.categories?.filter((category)=>rows.some((row)=>group.categoryOf(row.value)===category));
  if(categories&&!categories.includes(panelCategory))panelCategory=categories.includes(group.categoryOf(values[group.selected]))?group.categoryOf(values[group.selected]):categories[0];
  panel.querySelector("[data-affix-panel-tabs]").innerHTML=categories?.length?categories.map((category)=>`<button type="button" role="tab" class="craft-affix-panel-tab" data-affix-panel-category-tab="${escapeHtml(category)}" aria-selected="${category===panelCategory}">${escapeHtml(t(group.tabLabels?.[category]||category))}</button>`).join(""):`<button type="button" role="tab" class="craft-affix-panel-tab" aria-selected="true" tabindex="-1">${escapeHtml(group.tab)}</button>`;
  const inTab=(row)=>!categories?.length||group.categoryOf(row.value)===panelCategory;
  panel.querySelector("[data-affix-panel-list]").innerHTML=rows.length?rows.map((row,index)=>!inTab(row)?"":`<button type="button" class="craft-affix-option${row.checked?" checked":""}" data-affix-panel-option="${index}" data-search-text="${escapeHtml(`${row.text} ${row.note||""}`)}" aria-pressed="${row.checked}"><span class="craft-affix-option-text">${modifierTextMarkup(row.text)}${row.note?`<small>${escapeHtml(row.note)}</small>`:""}</span>${row.tier?affixTierBadge(`T${row.tier}`):`<i class="craft-card-chip-space" aria-hidden="true"></i>`}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`).join(""):`<p class="craft-affix-panel-none">${t("No affixes of this kind for this item.")}</p>`;
  panel.querySelector("[data-affix-panel-slot-label]").textContent=t("Selected slot: {slot}",{slot:group.label(group.selected)});
  panel.dataset.slotEmpty=String(!values[group.selected]);
}
function toggleOptionPanel(body,optionIndex){
  const group=optionPanelGroup(body,openCardPicker); if(!group)return; const option=optionPanelOptions(group)[Number(optionIndex)]; if(!option)return;
  const step=optionPanelToggle({values:optionPanelValues(group),selected:group.selected,value:option.value}), select=group.selects[step.slot]; if(!select)return;
  const value=step.action==="add"?option.value:cardRowNoneValue(select); if(value!=null&&select.value!==value){ select.value=value; select.dispatchEvent(new Event("input",{bubbles:true})); select.dispatchEvent(new Event("change",{bubbles:true})); }
  openCardPicker=setCardPicker(body,group.keyOf(step.nextSelected)); focusPanelSearch(body)||body.querySelector(`[data-affix-panel-option="${Number(optionIndex)}"]`)?.focus({preventScroll:true});
}
// The Rare crafter's Item level is a select (user request 2026-12-03; src/craft-affix-panel.js itemLevelOptions): its value is the level
// every reader takes (tier eligibility, the Ultimate tab, Energy, the Priceless look, the craft cost), so a saved 90 reads 90.
// The Vorax crafter has its own three bands (user-stated rule 2026-12-04; src/craft-affix-panel.js voraxItemLevelOptions).
function craftLevelOptions(level){ return (equipmentCraftMode==="vorax"?voraxItemLevelOptions:itemLevelOptions)(level,(value)=>t("Lv {level} (saved)",{level:value})).map((option)=>`<option value="${option.value}"${option.selected?" selected":""}>${escapeHtml(option.label)}</option>`).join(""); }
function setCraftLevelControl(body,level){ const control=body.querySelector("[data-craft-level]"); if(!control)return; if(control instanceof HTMLSelectElement){ control.innerHTML=craftLevelOptions(level); return; } control.value=level; }
// Craft Legendary takes the same panel (user request 2026-12-03, "apply the panel to legendary and vorax too"), on demand only (user
// request 2026-12-03: "only make the selector on the right come up if you add a corrosion implicit or if the legendary has multiple
// affixes to select like we had a drop down before"): hidden by default, opened by the corrosion, Belt Blend and TOWER rows, a line with
// a former drop-down (a `<Random …>` roll, a Tier, the Folklore ring) and First Aember's Aember list; a click on another line, outside,
// or Esc closes it. A line's Normal / Corroded chip stays on the card. Keys:
// lcorrosion / lblend / ltower (single-slot option lists, as Rare), lmod-N (a Legendary Mod line) and aember (First Aember's base-affix
// lines). A selected line's own control row (its Normal / Corroded toggle, choice selects and rolls) is docked in the panel's Selected
// slot area and a summary row holds its place on the card; the panel's lists drive that row's own controls, so the item is built as
// before. The choices of a line: its Normal and Corroded forms when they differ, its `<Random …>` roll, its tier, the Folklore ring.
const LEGENDARY_PANEL_KEYS=["lcorrosion","lblend","ltower"];
function legendaryLineRow(body,index){ return body.querySelector(`[data-toggle-legendary-corrosion="${index}"]`)?.closest(".legendary-mod-control")||null; }
function legendaryLineChoices(item,index){
  const groups=[], body=$("#equipment-crafter-body"), row=legendaryLineRow(body,index);
  const placeholder=row?.querySelector("[data-legendary-placeholder]"); if(placeholder)groups.push({key:"placeholder",label:t("Random roll"),untick:true,rows:[...placeholder.options].filter((option)=>option.value).map((option)=>({value:option.value,text:option.textContent,checked:placeholder.value===option.value}))});
  const tier=row?.querySelector("[data-legendary-tier]"), tiers=tier?legendaryLineTiers(item.id,index)||[]:[]; if(tier&&tiers.length)groups.push({key:"tier",label:t("Tier"),rows:tiers.map((entry)=>({value:String(entry.tier),text:entry.text,tier:String(entry.tier),checked:tier.value===String(entry.tier)}))});
  const ring=row?.querySelector("[data-legendary-ring-option]"); if(ring)groups.push({key:"ring",label:t("Ring effect"),rows:[...ring.options].map((option)=>({value:option.value,text:option.textContent,checked:ring.value===option.value}))});
  return groups;
}
// A line opens the panel only when it has a former drop-down (a Random roll, a Tier, the ring option).
function legendaryLineHasChoice(body,index){ return Boolean(legendaryLineRow(body,index)?.querySelector("[data-legendary-placeholder],[data-legendary-tier],[data-legendary-ring-option]")); }
// Rare and Vorax keep the panel always shown; Craft Legendary opens it on demand.
const panelAlwaysOn=()=>equipmentCraftMode==="rare"||equipmentCraftMode==="vorax";
// Each docked line back in its card place, then the selected one (lmod-N) docked with a summary row in its place.
function dockLegendaryLine(body,key){
  const host=body.querySelector("[data-affix-panel-host]"); if(!host)return;
  host.querySelectorAll(":scope>.legendary-mod-control").forEach((row)=>{ const index=row.querySelector("[data-toggle-legendary-corrosion]")?.dataset.toggleLegendaryCorrosion, summary=body.querySelector(`[data-lmod-summary="${index}"]`); if(summary)summary.replaceWith(row); else body.querySelector(".craft-card-legendary-mods")?.appendChild(row); });
  body.querySelectorAll("[data-lmod-summary]").forEach((summary)=>summary.remove());
  const match=/^lmod-(\d+)$/.exec(String(key??"")); if(!match)return;
  const row=legendaryLineRow(body,match[1]); if(!row||host.contains(row))return;
  row.insertAdjacentHTML("beforebegin",`<div class="craft-card-row open legendary-line-summary" data-lmod-summary="${match[1]}"><div class="craft-card-row-head"><button type="button" class="craft-card-row-button" data-lmod-select="${match[1]}"><span class="craft-card-text" data-lmod-summary-text></span></button><span class="craft-card-values" data-card-values="lmod-${match[1]}"></span></div></div>`);
  host.appendChild(row);
}
function renderLegendaryPanel(body,panel,key){
  const item=legendaryGearSs13[selectedLegendaryIndex]; if(!item)return;
  const tabs=panel.querySelector("[data-affix-panel-tabs]"), list=panel.querySelector("[data-affix-panel-list]"), label=panel.querySelector("[data-affix-panel-slot-label]");
  body.querySelector(".craft-card-aember")?.classList.toggle("craft-card-selected",key==="aember");
  if(key==="aember"){
    const texts=aemberEditingTexts(), full=texts.length>=AEMBER_MAX_LINES;
    tabs.innerHTML=`<button type="button" role="tab" class="craft-affix-panel-tab" aria-selected="true" tabindex="-1">${t("Aember base affixes")}</button>`;
    list.innerHTML=aemberPool().map((entry,index)=>{ const checked=editingAemberLines.some((line)=>line.index===index), disabled=!checked&&!canAddAemberLine(texts,index), reason=disabled?t(full?"(At most 4 Aember affixes)":"(The same type of affix already exists)"):""; return `<button type="button" class="craft-affix-option${checked?" checked":""}" data-affix-panel-choice="aember:${index}" data-search-text="${escapeHtml(entry.label)}" aria-pressed="${checked}"${disabled?` disabled aria-disabled="true"`:""}><span class="craft-affix-option-text">${modifierTextMarkup(entry.label)}${reason?`<small>${escapeHtml(reason)}</small>`:""}</span><i class="craft-card-chip-space" aria-hidden="true"></i><i class="craft-affix-option-check" aria-hidden="true"></i></button>`; }).join("");
    label.textContent=t("Selected slot: {slot}",{slot:t("Aember base affixes")}); panel.dataset.slotEmpty="true"; panel.dataset.noList="false"; return;
  }
  const index=Number(String(key).slice(5)), groups=legendaryLineChoices(item,index);
  tabs.innerHTML=`<button type="button" role="tab" class="craft-affix-panel-tab" aria-selected="true" tabindex="-1">${t("Legendary Mod {number}",{number:index+1})}</button>`;
  list.innerHTML=groups.map((group)=>`${groups.length>1?`<p class="craft-affix-panel-group">${escapeHtml(group.label)}</p>`:""}${group.rows.map((row)=>`<button type="button" class="craft-affix-option${row.checked?" checked":""}" data-affix-panel-choice="${group.key}:${escapeHtml(row.value)}" data-search-text="${escapeHtml(`${row.label||""} ${row.text}`)}" aria-pressed="${row.checked}"><span class="craft-affix-option-text">${row.label?`<b>${escapeHtml(row.label)}</b> `:""}${modifierTextMarkup(row.text)}</span>${row.tier?affixTierBadge(`T${row.tier}`):`<i class="craft-card-chip-space" aria-hidden="true"></i>`}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`).join("")}`).join("");
  label.textContent=t("Selected slot: {slot}",{slot:t("Legendary Mod {number}",{number:index+1})});
  panel.dataset.slotEmpty="false"; panel.dataset.noList=String(!groups.length);
  const summary=body.querySelector(`[data-lmod-summary="${index}"] [data-lmod-summary-text]`); if(summary)summary.innerHTML=modifierTextMarkup(configuredLegendaryModifiers()[index]||"");
  // The docked line's rolls keep their typed boxes on the card (user request 2026-12-03: Tab goes through the card's numbers only).
  const values=body.querySelector(`[data-card-values="lmod-${index}"]`); if(values)syncCardValueInputs(values,`lmod-${index}`,sliderSpecs(body,`[data-legendary-roll="${index}"]`,legendaryModifierTemplate(item,index)),{rank:CARD_VALUE_RANKS.line,label:t("Roll value")},document.activeElement);
}
// A list row of a Legendary Mod line or the Aember list: drives the row's own control (the toggle's click, a select's events).
function applyLegendaryChoice(body,choice){
  const [group,...rest]=String(choice).split(":"), value=rest.join(":"), fire=(select,next)=>{ if(!select||select.value===next)return; select.value=next; select.dispatchEvent(new Event("input",{bubbles:true})); select.dispatchEvent(new Event("change",{bubbles:true})); };
  if(group==="aember"){ const index=Number(value), position=editingAemberLines.findIndex((line)=>line.index===index); if(position>=0)body.querySelector(`[data-remove-aember="${position}"]`)?.click(); else fire(body.querySelector("[data-add-aember]"),String(index)); }
  else { const index=Number(String(openCardPicker).slice(5)), row=legendaryLineRow(body,index); if(!row)return;
    if(group==="form"){ if((value==="corroded")!==selectedLegendaryCorrodedModifiers.has(index))row.querySelector("[data-toggle-legendary-corrosion]")?.click(); }
    else if(group==="placeholder"){ const select=row.querySelector("[data-legendary-placeholder]"); fire(select,select?.value===value?"":value); }
    else if(group==="tier")fire(row.querySelector("[data-legendary-tier]"),value);
    else if(group==="ring")fire(row.querySelector("[data-legendary-ring-option]"),value); }
  openCardPicker=setCardPicker(body,openCardPicker); focusPanelSearch(body)||body.querySelector(`[data-affix-panel-choice="${CSS.escape(String(choice))}"]`)?.focus({preventScroll:true});
}
function renderEquipmentCrafter(){
  const body=$("#equipment-crafter-body"); $("#equipment-crafter-title").textContent=t(equipmentCraftMode==="legendary"?"Craft Legendary":equipmentCraftMode==="vorax"?"Craft Vorax Item":"Craft Rare Item");
  // The footer names the action: an edit (populateCraftEditor) says Save Changes; every other render says Add to Inventory again.
  const save=$("#equipment-crafter [data-add-crafted-equipment]"); if(save)save.textContent=t(editingCraftItemId?"Save Changes":"Add to Inventory");
  if(equipmentCraftMode==="vorax"&&!selectedVoraxBaseName){ body.innerHTML=`<div class="vorax-select-layout"><section><small>${t("Select Limb")}</small><div class="vorax-base-grid">${voraxCraftingSs13.bases.map((base)=>`<button type="button" data-select-vorax-base="${escapeHtml(base.name)}"><img src="${escapeHtml(base.icon)}" alt=""><span>${gameName("item",base.label)}</span></button>`).join("")}</div></section></div>`; return; }
  if(equipmentCraftMode==="legendary"){
    const entries=legendaryGearSs13.filter((entry)=>!equipmentSearch||`${gameSearchText("legendary",entry.name)} ${entry.variant?`${entry.variant} ${t(entry.variant)} `:""}${entry.modifiers.join(" ")}`.toLowerCase().includes(equipmentSearch.toLowerCase())); const selected=legendaryGearSs13[selectedLegendaryIndex];
    const corrosionPool=selected?corrosionImplicitsForBase(selectedLegendaryBase):[], corrosion=corrosionPool[selectedCorrosionIndex], corrosionText=corrosion?interpolateCorrosionRoll(corrosion,100):"";
    const aember=craftAemberItem(selected), transformed=Boolean(aember&&isTransformedAember(aember));
    const legendaryStrip=`<div class="craft-card-strip"><button type="button" class="craft-strip-change" data-change-legendary>${t("Change")}</button>${equipmentEnergyAllowed(selected?.slot)?`<label class="craft-strip-field craft-strip-number"><span>${t("Energy")}</span><input data-legendary-energy type="number" min="0" value="${maxEquipmentEnergy(100,selected?.slot,selectedLegendaryBase)}"></label>`:""}${transformed?`<button type="button" class="aember-revert" data-aember-revert>${t("Revert to First Aember")}</button>`:""}</div>`;
    const legendaryCorrosionRow=aember?"":cardRowMarkup({key:"lcorrosion",clearLabel:t("Remove"),controls:`${craftCardRowControlLabel(t("Corrosion Implicit"),`<select data-legendary-corrosion><option value="-1">${t("None")}</option>${corrosionPool.map((entry,index)=>`<option value="${index}" ${index===selectedCorrosionIndex?"selected":""}>${gameLineHtml("affix",entry.label)}</option>`).join("")}</select>`)}${corrosion?`<div class="fixed-mod corrosion-affix"><b>${t("Corroded")}</b><span data-corrosion-text>${gameLineHtml("affix",corrosionText)}</span>${corrosion.min!==corrosion.max?`<input type="range" min="0" max="100" value="100" data-corrosion-roll>`:""}</div>`:""}`});
    body.innerHTML=selected?`<div class="legendary-config-layout item-card-crafter" data-craft-mode="legendary" data-legendary-item-id="${escapeHtml(selected.id)}" data-legendary-item-base="${escapeHtml(selectedLegendaryBase||"")}" data-legendary-item-level="100"${aember?` data-legendary-aember="true"`:""}>${legendaryStrip}<div class="craft-card-stage"><div class="craft-card-wrap" id="legendary-config-preview"><article class="craft-item-card equipment-preview rarity-${itemCardRarity("legendary",selected)}" data-craft-item-card data-legendary-card><header class="craft-card-head" data-card-head></header><div class="craft-card-body item-mod-sections" data-card-scroll>${cardSectionMarkup({key:"implicit",label:t("Implicit"),rows:`<div class="craft-card-fixed-lines" data-card-implicit></div>${legendaryCorrosionRow}`})}${aember?`<section class="item-mod-section craft-card-section craft-card-aember"><div class="aember-section" data-aember-section>${aemberEditorHtml(aember)}</div></section>`:""}${selected.slot==="belt"?cardSectionMarkup({key:"lblend",label:t("Belt Blend"),rows:cardRowMarkup({key:"lblend",clearLabel:t("Remove"),controls:craftCardRowControlLabel(t("Belt Blend"),`<select data-legendary-belt-blend>${beltBlendOptions(selectedLegendaryBeltBlendId)}</select>`)})}):""}${towerSequenceAllowed(selectedLegendaryBase)?cardSectionMarkup({key:"ltower",label:t("TOWER Sequence"),rows:cardRowMarkup({key:"ltower",clearLabel:t("Remove"),controls:craftCardRowControlLabel(t("TOWER Sequence"),`<select data-legendary-tower-sequence>${towerSequenceOptions(selectedLegendaryBase,selectedLegendaryTowerSequenceId)}</select>`)})}):""}${cardSectionMarkup({key:"lmods",label:t("Legendary Mod"),count:String(selected.modifiers.length),rows:`<div class="gear-mod-editor craft-card-legendary-mods">${selected.modifiers.map((_,index)=>legendaryModifierControl(selected,index)).join("")}</div>`})}</div></article></div>${affixPanelMarkup()}</div></div>`:`<div class="legendary-craft-layout"><section><label class="gear-search">⌕<input type="search" data-legendary-search value="${escapeHtml(equipmentSearch)}" placeholder="${t("Search legendaries…")}"></label><div class="legendary-results">${entries.slice(0,120).map((entry)=>`<button type="button" class="legendary-choice" data-legendary-id="${entry.id}"><img src="${entry.icon}" alt=""><span><strong>${gameName("legendary",entry.name)}</strong><small>${t(titleCase(entry.slot))} · Lv.${entry.level}${entry.variant?` · ${escapeHtml(t(entry.variant))}`:""}</small></span></button>`).join("")}</div><small>${t("{count} legendary gear available", { count: entries.length })}${entries.length>120?` · ${t("refine the search to see more")}`:""}</small></section></div>`;
    if(selected){ openCardPicker=setCardPicker(body,openCardPicker); refreshLegendaryCraftPreview(); }
  } else {
    const types=equipmentCraftMode==="vorax"?voraxItemTypes.filter(([name])=>name===selectedVoraxBaseName):craftItemTypes;
    const initialBases=equipmentCraftMode==="rare"?rareBaseOptions(types[0][0]):`<option value="${escapeHtml(types[0][0])}">${gameName("itemType",types[0][0])}</option>`;
    const initialBase=equipmentCraftMode==="rare"?rareBasesForType(types[0][0])[0]:equipmentCraftMode==="vorax"?voraxCraftingSs13.bases.find((entry)=>entry.name===types[0][0]):null;
    const affixRow=(index)=>cardRowMarkup({key:`affix-${index}`,clearLabel:t("Remove"),controls:craftAffixControl(index<3?t("Prefix {number}", { number: index+1 }):t("Suffix {number}", { number: index-2 }),index,types[0][0])});
    const baseAffixRow=(index,control)=>cardRowMarkup({key:`base-${index}`,clearLabel:t("Remove"),controls:control});
    body.innerHTML=`<div class="item-card-crafter" data-craft-mode="${equipmentCraftMode}"><div class="craft-card-strip"><label class="craft-strip-field"><span>${t("Item type")}</span><select data-craft-type>${types.map(([name,slot])=>`<option value="${escapeHtml(name)}" data-slot="${slot}">${gameName("itemType",name)}</option>`).join("")}</select></label><label class="craft-strip-field"><span>${t("Base item")}</span><select data-craft-base>${initialBases}</select></label><label class="craft-strip-field craft-strip-level"><span>${t("Item level")}</span><select data-craft-level>${craftLevelOptions(equipmentCraftMode==="vorax"?89:100)}</select></label><label class="craft-strip-field craft-strip-number" data-equipment-energy-field ${equipmentEnergyAllowed(types[0][1])?"":"hidden"}><span>${t("Energy")}</span><input data-craft-energy type="number" min="0" value="${maxEquipmentEnergy(equipmentCraftMode==="vorax"?89:100,types[0][1],types[0][0])}"></label></div><div class="craft-card-stage"><div class="craft-card-wrap" id="crafted-equipment-preview"><article class="${craftCardClasses(initialBase?{...initialBase,base:initialBase.type,implicitModifiers:initialBase.modifiers,rarity:"rare",itemLevel:100}:{name:types[0][0],base:types[0][0],slot:types[0][1],level:100,itemLevel:100,modifiers:[]})}" data-craft-item-card><header class="craft-card-head" data-card-head></header><div class="craft-card-body item-mod-sections" data-card-scroll>${cardSectionMarkup({key:"implicit",label:t("Implicit"),rows:`<div class="craft-card-fixed-lines" data-card-implicit></div>${cardRowMarkup({key:"corrosion",clearLabel:t("Remove"),controls:`${craftCardRowControlLabel(t("Corrosion Implicit"),`<select data-craft-corrosion>${craftCorrosionOptions(types[0][0])}</select>`)}<div data-craft-corrosion-row></div>`})}`})}${cardSectionMarkup({key:"base",label:t("Base Affix"),count:"0/2",rows:`${baseAffixRow(0,`<div class="base-affix-control"><label>${t("Base Affix 1")}<select data-craft-base-affix="0">${equipmentCraftMode==="rare"?baseAffixOptions(types[0][0]):voraxBaseAffixOptions(types[0][0],0)}</select></label><div class="base-affix-rolls" data-base-affix-rolls="0"></div></div>`)}${baseAffixRow(1,`<div class="base-affix-control"><label>${t("Base Affix 2")}<select data-craft-base-affix="1">${equipmentCraftMode==="rare"?baseAffixOptions(types[0][0]):voraxBaseAffixOptions(types[0][0],1)}</select></label><div class="base-affix-rolls" data-base-affix-rolls="1"></div></div>`)}`})}${cardSectionMarkup({key:"blend",label:t("Belt Blend"),attributes:"data-belt-blend-field",hidden:types[0][1]!=="belt",rows:cardRowMarkup({key:"blend",clearLabel:t("Remove"),controls:craftCardRowControlLabel(t("Belt Blend"),`<select data-craft-belt-blend>${beltBlendOptions()}</select>`)})})}${cardSectionMarkup({key:"tower",label:t("TOWER Sequence"),attributes:"data-tower-sequence-field",hidden:!towerSequenceAllowed(types[0][0]),rows:cardRowMarkup({key:"tower",clearLabel:t("Remove"),controls:craftCardRowControlLabel(t("TOWER Sequence"),`<select data-craft-sequence>${towerSequenceOptions(types[0][0])}</select>`)})})}${cardSectionMarkup({key:"prefix",label:t("Prefix"),count:"0/3",rows:[0,1,2].map(affixRow).join("")})}${cardSectionMarkup({key:"suffix",label:t("Suffix"),count:"0/3",rows:[3,4,5].map(affixRow).join("")})}</div></article></div>${equipmentCraftMode==="rare"||equipmentCraftMode==="vorax"?affixPanelMarkup():""}</div></div>`;
    openCardPicker=setCardPicker(body,openCardPicker); updateCraftPreview();
  }
}
function setCraftRollValues(containerSelector,attribute,values){
  const controls=[...document.querySelectorAll(containerSelector)]; controls.forEach((range,index)=>{ if(values[index]===undefined)return; range.value=String(values[index]); updateNegativeRollVisual(range); const numberInput=range.closest(".affix-roll-inputs")?.querySelector("[data-affix-roll-number]"); if(numberInput)numberInput.value=range.value; range.closest("label")?.querySelector("em")?.replaceChildren(range.value); });
}
function populateCraftEditor(item){
  const body=$("#equipment-crafter-body"), type=body.querySelector("[data-craft-type]"); if(!body||!type)return;
  type.value=item.base||itemWeaponType(item); type.dispatchEvent(new Event("input",{bubbles:true}));
  setCraftLevelControl(body,item.itemLevel||item.level||(equipmentCraftMode==="vorax"?89:100));
  const base=body.querySelector("[data-craft-base]"); if(base&&item.baseId)base.value=item.baseId;
  const energy=body.querySelector("[data-craft-energy]"); if(energy)energy.value=item.energy||0;
  const blend=body.querySelector("[data-craft-belt-blend]"); if(blend)blend.value=item.beltBlendId||"";
  const sequence=body.querySelector("[data-craft-sequence]"); if(sequence)sequence.value=item.towerSequenceId||"";
  const corrosionSelect=body.querySelector("[data-craft-corrosion]"), savedCorrosion=(item.corrosionModifiers||[]).filter(Boolean);
  if(corrosionSelect&&savedCorrosion.length){ const choice=corrosionEditorChoice(craftCorrosionPool(type.value),savedCorrosion), chosen=choice.value==="current"?"current":String(choice.index); corrosionSelect.innerHTML=craftCorrosionOptions(type.value,chosen,choice.value==="current"?savedCorrosion:[]); Object.assign(corrosionSelect.dataset,{savedLines:JSON.stringify(savedCorrosion),savedChoice:chosen}); delete corrosionSelect.dataset.rollTouched; const row=body.querySelector("[data-craft-corrosion-row]"); if(row)row.innerHTML=choice.value==="current"?"":craftCorrosionRow(type.value,choice.index,choice.percent,savedCorrosion[0]); }
  (item.baseAffixModifiers||[]).slice(0,2).forEach((resolved,index)=>{ const select=body.querySelector(`[data-craft-base-affix="${index}"]`), template=[...select.options].find((option)=>modifierSignature(option.value)===modifierSignature(resolved))?.value; if(!template)return; select.value=template; select.dispatchEvent(new Event("input",{bubbles:true})); setCraftRollValues(`[data-base-affix-roll="${index}"]`,"data-base-affix-roll",resolvedRollValues(template,resolved)); });
  const storedFamilies=item.craftAffixFamilyIds, storedTiers=item.craftAffixTierIds;
  (item.craftAffixLegendary||[]).slice(0,6).forEach((active,index)=>{ if(!active)return; const toggle=body.querySelector(`[data-toggle-vorax-legendary="${index}"]`); if(!toggle)return; toggle.dataset.legendaryActive="true"; toggle.setAttribute("aria-pressed","true"); toggle.closest(".craft-affix-control")?.classList.add("legendary-affix-active"); const select=body.querySelector(`[data-craft-affix-family="${index}"]`); if(select)select.innerHTML=craftAffixFamilyOptions(type.value,index); });
  if(Array.isArray(storedFamilies)&&storedFamilies.some(Boolean)){
    let prefixIndex=0, suffixIndex=0;
    // A stored family id the catalog no longer has (2026-10-22: the four SS14 families reference data first listed without an id now carry
    // their game ids) or a tier it does not list (an imported drop-only tier) falls back to the line's text, as unstored items do.
    storedFamilies.slice(0,6).forEach((familyId,index)=>{ if(!familyId)return; const resolved=index<3?(item.prefixModifiers||[])[prefixIndex++]:(item.suffixModifiers||[])[suffixIndex++]; let family=craftAffixPool(type.value,index).find((entry)=>entry.id===familyId), tier=isVoraxLegendaryAffix(body,index)?family?.tiers[0]:family?.tiers.find((candidate)=>String(candidate.tier)===String(storedTiers?.[index]||"")); if((!family||!tier)&&resolved&&!isVoraxLegendaryAffix(body,index)) for(const entry of craftAffixPool(type.value,index)){ const found=entry.tiers.find((candidate)=>tierMatchesResolved(candidate,resolved)); if(found){family=entry;tier=found;break;} } if(!family||!tier)return; const select=body.querySelector(`[data-craft-affix-family="${index}"]`); select.value=family.id; updateCraftAffixConfig(index,tier.tier); if(resolved)setCraftRollValues(`[data-craft-affix-roll="${index}"]`,"data-craft-affix-roll",resolvedRollValues(tier.template,resolved)); });
  } else {
    [[item.prefixModifiers||[],0],[item.suffixModifiers||[],3]].forEach(([resolvedModifiers,offset])=>resolvedModifiers.slice(0,3).forEach((resolved,position)=>{ const index=offset+position, pool=craftAffixPool(type.value,index); let family,tier; for(const entry of pool){ const found=entry.tiers.find((candidate)=>tierMatchesResolved(candidate,resolved)); if(found){family=entry;tier=found;break;} } if(!family||!tier)return; const select=body.querySelector(`[data-craft-affix-family="${index}"]`); select.value=family.id; updateCraftAffixConfig(index,tier.tier); setCraftRollValues(`[data-craft-affix-roll="${index}"]`,"data-craft-affix-roll",resolvedRollValues(tier.template,resolved)); }));
  }
  updateCraftPreview();
  $("#equipment-crafter-title").textContent=`Edit ${item.name}`; const save=$("#equipment-crafter [data-add-crafted-equipment]"); if(save)save.textContent=t("Save Changes");
}
function openCraftedItemEditor(item){ editingCraftItemId=item.id; equipmentCraftMode=item.rarity==="vorax"?"vorax":"rare"; selectedVoraxBaseName=equipmentCraftMode==="vorax"?(item.base||item.name):""; openCardPicker=null; renderEquipmentCrafter(); populateCraftEditor(item); openCardPicker=setCardPicker($("#equipment-crafter-body"),null); $("#inventory-item-dialog").close(); $("#equipment-crafter").showModal(); }
function openInventoryItemEditor(item){
  if(!item)return;
  normalizeSunsEmbraceItem(item);
  selectedInventoryItemId=item.id;
  if(item.rarity!=="legendary"&&!legendaryEditorSource(item)&&plannerState.equipmentInventory.some((entry)=>entry.id===item.id)){ openCraftedItemEditor(item); return; }
  inventoryItemEditing=true;
  const legendaryModel=inventoryLegendaryModel(item);
  // The editor keys corrosion and line text by catalog index; corrodedModifierIndices are positions in item.modifiers.
  editingCorrodedModifierIndices=legendaryModel?new Set(legendaryModel.slots.filter((slot)=>slot.corroded).map((slot)=>slot.catalogIndex)):new Set(item.corrodedModifierIndices||[]);
  editingLegendaryTexts=new Map(legendaryModel?legendaryModel.slots.filter((slot)=>slot.position>=0).map((slot)=>[slot.catalogIndex,slot.text]):[]);
  const corrosionChoice=corrosionEditorChoice(corrosionPoolForItem(item),item.corrosionModifiers);
  editingCorrosionImplicit={value:corrosionChoice.value,percent:corrosionChoice.percent,lines:(item.corrosionModifiers||[]).filter(Boolean)};
  editingFolkloreRingOption=folkloreRingOptionFromModifiers(item.legendaryModifiers||item.modifiers);
  const placeholderSource=legendaryEditorSource(item);
  editingPlaceholderChoices=new Map(legendaryModel&&placeholderSource?legendaryModel.slots.filter((slot)=>slot.position>=0).map((slot)=>[slot.catalogIndex,placeholderOptionForText(placeholderSource.id,slot.catalogIndex,slot.text,slot.corroded)?.option.id]).filter(([,id])=>id):[]);
  // A tiered line keeps the tier its stored roll was rolled in (Ice Pulse "+29% Spell Damage" opens on T2); unset = the best tier.
  editingTierChoices=new Map(legendaryModel&&placeholderSource?legendaryModel.slots.filter((slot)=>slot.position>=0&&!slot.corroded).map((slot)=>[slot.catalogIndex,legendaryTierForText(placeholderSource,slot.catalogIndex,slot.text)]).filter(([,tier])=>tier):[]);
  renderInventoryItemDialog();
  const dialog=$("#inventory-item-dialog");
  if(!dialog.open)dialog.showModal();
}

function renderEquipmentCatalog() {
  const entries = refdataEquipmentCatalogSs13.filter((entry) => entry.slot === selectedEquipmentSlot);
  $("#equipment-catalog-results").innerHTML = entries.length ? entries.map((entry,index) => `<article class="catalog-card"><div><strong>${gameName("item",entry.name)}</strong><small>${gameName("item",entry.base)} · Lv.${entry.level} · ${entry.modifiers.length} affixes</small></div><button class="button" type="button" data-apply-equipment-catalog="${index}" data-equipment-catalog-slot="${entry.slot}">${t("Apply template")}</button></article>`).join("") : `<p class="muted">No verified template is loaded for ${titleCase(selectedEquipmentSlot)} yet.</p>`;
}

function renderEquipmentComparison() {
  const slot = [...disabledEquipmentSlots][0];
  const captured = { gloves: 1, mainHand: 2, secondaryHand: 3 };
  const equipmentImpact = currentEquipmentImpact();
  const overrideSlots = Object.keys(plannerState.equipmentOverrides);
  if (slot || overrideSlots.length) {
    const deltaPercent = (equipmentImpact.factors.nonLimitDamageMultiplier - 1) * 100;
    const baselineEnergy = selenaScorchingBeamGearSs13.items.reduce((sum,item) => sum + (item.energy || 0), 0);
    $("#comparison-status").textContent = `${equipmentImpact.recognizedCount} recognized affixes`;
    $("#equipment-comparison").innerHTML = `<div class="comparison-hero"><span>${overrideSlots.length + disabledEquipmentSlots.size} gear edits</span><strong>×${equipmentImpact.factors.nonLimitDamageMultiplier} non-limit damage</strong><em>${deltaPercent >= 0 ? "+" : ""}${format(deltaPercent)}%</em></div><div class="comparison-grid"><div><span>${t("Equipment Energy")}</span><small>${baselineEnergy} → ${equipmentImpact.equipmentEnergy}</small><strong>${equipmentImpact.equipmentEnergy - baselineEnergy >= 0 ? "+" : ""}${equipmentImpact.equipmentEnergy - baselineEnergy}</strong></div><div><span>${t("Gear Ignite limit")}</span><small>${equipmentImpact.baselineGearIgniteLimit} → ${equipmentImpact.candidateGearIgniteLimit}</small><strong>${equipmentImpact.candidateGearIgniteLimit - equipmentImpact.baselineGearIgniteLimit}</strong></div><div><span>${t("Base Ignite factor")}</span><small>recognized affixes</small><strong>×${equipmentImpact.factors.baseIgniteFactor}</strong></div><div><span>${t("Unrecognized")}</span><small>retained, not calculated</small><strong>${equipmentImpact.unrecognized.length}</strong></div></div>${equipmentImpact.unrecognized.length ? `<details class="unrecognized-affixes"><summary>Excluded affixes (${equipmentImpact.unrecognized.length})</summary><ul>${equipmentImpact.unrecognized.map((entry) => `<li><strong>${titleCase(entry.slot)}</strong> · ${escapeHtml(entry.text.replace(/(\d)\s+%/g,"$1%"))}</li>`).join("")}</ul></details>` : ""}`;
    return;
  }
  if (!slot) { $("#comparison-status").textContent = "Captured baseline"; $("#equipment-comparison").innerHTML = `<div class="comparison-empty"><strong>${t("No candidate gear change")}</strong><span>${t("Edit an item or disable one to compare it with the captured build.")}</span></div>`; return; }
  if (captured[slot] == null) { $("#comparison-status").textContent = "Energy only"; $("#equipment-comparison").innerHTML = `<div class="comparison-empty comparison-warning"><strong>${titleCase(slot)} disabled</strong><span>Energy and modifier ledgers update, but no clean damage capture exists for this isolated removal.</span></div>`; return; }
  const comparison = compareObservedDamageStates(selenaScorchingBeamObservedSnapshots[0], selenaScorchingBeamObservedSnapshots[captured[slot]]);
  $("#comparison-status").textContent = "Measured capture";
  $("#equipment-comparison").innerHTML = `<div class="comparison-hero"><span>Candidate without ${titleCase(slot)}</span><strong>${format(comparison.igniteDps.candidate)} Ignite DPS</strong><em>${comparison.igniteDps.percent}%</em></div><div class="comparison-grid"><div><span>${t("Spell DPS")}</span><small>${format(comparison.spellDps.baseline)} → ${format(comparison.spellDps.candidate)}</small><strong>${comparison.spellDps.percent}%</strong></div><div><span>${t("Ignite DPS")}</span><small>${format(comparison.igniteDps.baseline)} → ${format(comparison.igniteDps.candidate)}</small><strong>${comparison.igniteDps.percent}%</strong></div><div><span>${t("Affliction/s")}</span><small>${comparison.afflictionPerSecond.baseline} → ${comparison.afflictionPerSecond.candidate}</small><strong>${comparison.afflictionPerSecond.delta}</strong></div></div>`;
}

function selectedPactspiritLevel(name){
  const fallback = plannerState.pacts.kismetSlotMode ? 1 : selenaScorchingBeamPactsSs13.pactspirits.find((spirit)=>spirit.name===name)?.rank||1;
  return pactspiritLevel(name,plannerState.pacts.spiritLevels,fallback);
}

// The game's pact page limits (src/pact-limits.js; user decision 2026-10-21): the build's character level, else 100.
const pactCharacter=()=>buildCharacterLevel(plannerState);
const currentPactLimits=()=>resolvePactLimits(plannerState.pacts,pactCharacter());
// Why a pact node or kismet slot is past the limit ("Over the limit: not counted …") or blocked from allocation, for the tooltip.
function pactLimitNote(key,{allocateBlock=null}={}){
  const limits=currentPactLimits();
  if(limits.excludedNodes.includes(key)||limits.excludedKismets.includes(key))return `<p class="curse-limit-note">Over the limit: not counted — ${escapeHtml(limits.reasons[key]||"")}</p>`;
  return allocateBlock?`<p class="curse-limit-note">${escapeHtml(allocateBlock)}</p>`:"";
}
// Kismet picker order: Legendary, Epic, Rare.
const KISMET_RARITY_ORDER=(item)=>({Legendary:0,Epic:1,Rare:2})[item.rarity]??3;
function renderPacts() {
  const slots=Array.from({length:3},(_,index)=>plannerState.pacts.selectedSpirits?.[index]||"");
  const limits=currentPactLimits(),overLimit=new Set([...limits.excludedNodes,...limits.excludedKismets]);
  $("#pactspirit-count").textContent=`${slots.filter(Boolean).length}/3`;
  $("#pactspirits").innerHTML=slots.map((name,index)=>{
    const entry=pactspiritCatalogSs13.find((candidate)=>candidate.name===name);
    const level=selectedPactspiritLevel(name);
    const tree=pactspiritTreesSs13[name]||[];
    const sequence=orderedPactspiritNodes(tree);
    const allocatedCount=sequence.filter((node,nodeIndex)=>["inner","mid","outer","destiny"].includes(node.ring)&&plannerState.pacts.nativeNodeQuantities?.[`${name}:${nodeIndex}`]>0).length;
    const destinyIndex=sequence.findIndex((node)=>node.ring==="destiny");
    const destinyAllocated=destinyIndex>=0&&plannerState.pacts.nativeNodeQuantities?.[`${name}:${destinyIndex}`]>0;
    const nodeHtml=sequence.map((node,nodeIndex)=>{
      const key=kismetSlotKey(name,nodeIndex),equipped=plannerState.pacts.kismetSlots?.[key],kismet=kismetCatalogSs13.find((item)=>item.name===equipped?.name),kind=kismetKindForRing(node.ring),icon=pactNodeIcon(node,{kismet,fateUnlockId:plannerState.pacts.fateUnlocks?.[name]});
      const isFate=node.ring==="destiny",isNative=node.ring==="inner"||node.ring==="mid",allocatable=isNative||node.ring==="outer"||isFate,unlock=fateSlotChoice(plannerState.pacts.fateUnlocks?.[name]);
      const allocated=allocatable&&plannerState.pacts.nativeNodeQuantities?.[`${name}:${nodeIndex}`]>0;
      const status=allocatable&&plannerState.pacts.kismetSlotMode?`<i class="pact-node-status" aria-hidden="true">${allocated?"✓":"+"}</i>`:"";
      // Past the Pact Point budget: greyed and not allocatable (src/pact-limits.js); a saved page past a limit: red, not counted.
      const blocked=allocatable&&plannerState.pacts.kismetSlotMode&&!allocated?pactNodeAllocationBlock(plannerState.pacts,name,nodeIndex,pactCharacter()):null;
      const over=overLimit.has(key);
      const action=plannerState.pacts.kismetSlotMode?`${over?"Over the limit: not counted; ":""}${allocated?"Allocated":blocked?`Unallocated (${blocked})`:"Unallocated"}; left-click to ${allocated?"refund":"allocate"}${kind?"; right-click for Kismet":isFate?"; right-click for Fate slots":""}${kismet?"; drag to move or swap, right-click during drag to copy":""}`:kind?"Click to craft a Kismet":isFate?"Click to unlock Fate slots":"";
      return `<span class="pact-tree-node pact-tree-${node.ring} ${pactNodeBorderClass(node,{kismet,fateInstalled:Boolean(unlock)})}${allocated?" allocated":""}${allocatable&&plannerState.pacts.kismetSlotMode&&!allocated?" unallocated":""}${blocked?" pact-limit-blocked":""}${over?" pact-over-limit":""}${kismet?" has-kismet":""}${kind||isFate?" craftable":""}${unlock&&isFate&&allocated?" fate-unlocked":""}" tabindex="0" ${allocatable&&plannerState.pacts.kismetSlotMode?`role="button" aria-pressed="${allocated}" data-pact-node-allocate="${escapeHtml(name)}:${nodeIndex}"${blocked?` aria-disabled="true" data-pact-limit-block="${escapeHtml(blocked)}"`:""}`:""} data-pact-node-tooltip ${kind?`data-kismet-node="${escapeHtml(key)}" data-kismet-kind="${kind}"`:isFate?`data-open-fate-slot="${escapeHtml(name)}"`:""} data-node-name="${escapeHtml(node.name)}" data-node-effect="${escapeHtml(isFate?(unlock?"Undetermined Fate installed · unlocks additional Fate slots":"+6% Damage · +6% Minion Damage"):node.effect)}" data-node-ring="${node.ring}" data-node-icon="${icon}" aria-label="${escapeHtml(`${displayGameText("pactNode",node.name)}: ${action}`)}"><img src="${icon}" alt="">${status}</span>`;
    }).join("");
    const extraHtml=fateExtraSlots(name,destinyAllocated||!plannerState.pacts.kismetSlotMode?plannerState.pacts.fateUnlocks?.[name]:null).map((slot)=>{
      const equipped=plannerState.pacts.kismetSlots?.[slot.key],kismet=kismetCatalogSs13.find((item)=>item.name===equipped?.name&&item.kind===slot.kind),label=`Extra ${slot.kind=== "micro"?"Micro":"Medium"} Fate Slot ${slot.index}`;
      // A Fate slot whose Undetermined Fate Slots node is past the Pact Point budget is not counted either.
      return `<span class="pact-tree-node pact-tree-${slot.kind==="micro"?"inner":"mid"} pact-tree-extra ${pactNodeBorderClass({ring:slot.kind==="micro"?"inner":"mid"},{kismet})}${kismet?" has-kismet":""}${overLimit.has(`${name}:${destinyIndex}`)?" pact-over-limit":""} craftable" tabindex="0" data-pact-node-tooltip data-kismet-node="${escapeHtml(slot.key)}" data-kismet-kind="${slot.kind}" data-node-name="${label}" data-node-effect="${kismet?escapeHtml(kismet.affixes.join(" · ")):"Right-click to choose a Kismet"}" data-node-ring="${slot.kind==="micro"?"inner":"mid"}" data-node-icon="${kismet?.icon||""}" aria-label="${escapeHtml(kismet?`${displayGameText("kismet",kismet.name)} equipped; right-click to edit`:label)}">${kismet?`<img src="${kismet.icon}" alt="">`:'<span aria-hidden="true">+</span>'}</span>`;
    }).join("");
    const treeHtml=sequence.length?`<div class="pact-tree" aria-label="${gameName("pact",name)} Pactspirit tree">${nodeHtml}${extraHtml}</div><small class="pact-node-count">${t("{count} allocated", { count: allocatedCount })}</small>`:"";
    return `<article class="pact-slot${entry?` rarity-${entry.rarity.toLowerCase()}`:""}"><button type="button" class="pact-slot-select" data-open-pactspirit-selector="${index}" ${entry?`data-pactspirit-name="${escapeHtml(name)}"`:""}><span class="pact-slot-portrait ${entry?"filled":"empty"}">${entry?`<img src="${entry.icon}" alt="">`:'<span aria-hidden="true">+</span>'}</span>${entry?`<span><strong>${gameName("pact",name)}</strong><small>${t(entry.category)} · ${t(entry.rarity)}</small></span>`:`<span class="pact-slot-empty">Select Pactspirit ${index+1}</span>`}</button>${entry?`<label>${t("Level")}<select data-pactspirit-level="${escapeHtml(name)}">${Array.from({length:6},(_,rank)=>`<option value="${rank+1}" ${level===rank+1?"selected":""}>${rank+1}</option>`).join("")}</select></label>${treeHtml}<button type="button" class="pact-slot-remove" data-remove-pactspirit="${index}" aria-label="Remove ${gameName("pact",name)}" title="${t("Remove Pactspirit")}">×</button>`:""}</article>`;
  }).join("");
  const kismets=equippedKismetSummary(selenaScorchingBeamPactsSs13,plannerState.pacts);
  const group=(label,count,max,title="")=>`<section class="pact-kismet-group"${title?` title="${escapeHtml(title)}"`:""}><h3>${t(label)} <strong${count>max?' class="over-limit"':""}>${count}<span> / ${max}</span></strong></h3></section>`;
  // Kismet-slot pages: the game's limits (src/pact-limits.js) — Pact Points by character level, 9 Micro / 4 Medium Destinies plus
  // the Undetermined Fate slots. A count past its limit reads red (the extra items are not counted).
  $("#pact-kismet-summary").innerHTML=limits.applies
    ?group("Pact Points",limits.points.allocated,limits.points.budget,`${limits.points.levelText}: ${limits.points.base} from level${limits.points.quest?` + ${limits.points.quest} from the two progress steps (+1, +2; assumed done)`:""}${limits.points.extra?` + ${limits.points.extra} from Rare / Legendary Pactspirits`:""}, up to ${limits.points.cap}`)
      +group("Micro Kismets",limits.micro.installed+limits.micro.inFateSlots,limits.micro.limit+limits.micro.fateSlots,`${limits.micro.limit} Micro Fates${limits.micro.fateSlots?` + ${limits.micro.fateSlots} Undetermined Fate slot${limits.micro.fateSlots===1?"":"s"}`:""}`)
      +group("Medium Kismets",limits.medium.installed+limits.medium.inFateSlots,limits.medium.limit+limits.medium.fateSlots,`${limits.medium.limit} Medium Fates, Kismets and Dual Kismets${limits.medium.fateSlots?` + ${limits.medium.fateSlots} Undetermined Fate slot${limits.medium.fateSlots===1?"":"s"}`:""}`)
    :group("Micro Kismets",kismets.microCount,kismets.microMax)+group("Medium Kismets",kismets.mediumCount,kismets.mediumMax);
}

function removeSelectedPactspirit(index){
  if(!plannerState.pacts.selectedSpirits[index])return;
  plannerState.pacts.selectedSpirits[index]="";
  plannerState.pacts.activeSpirits=activeCapturedPactspirits(plannerState.pacts.selectedSpirits,selenaScorchingBeamPactsSs13.pactspirits.map((spirit)=>spirit.name));
  hidePlannerTooltip();
  refreshPactCandidate();
}

const slateAffixes = (slate) => plannerState.slates?.affixOverrides?.[slate.id] || slate.fixed || [];
const netherKingFixedChoices=new Set(netherKingFixedPool.map((affix)=>slateAffixChoice(affix,"Nether King").value));
// A saved base (fixed) slot keeps any Nether King node line: the base slots now offer the Ultimate nodes too, and a saved SS13
// node with no SS14 match stays as written (src/nether-king-migration.js; slates audit 2026-10-22, user-approved).
const netherKingBaseLine=(affix)=>netherKingFixedChoices.has(affix)||/^Nether King:/.test(affix||"");
function slateCraftedAffixGroups(slate){
  const saved=slate.affixGroups;
  if(slate.god!=="Nether King")return saved||{fixed:(slate.affixes||[]).slice(0,2),random:(slate.affixes||[]).slice(2)};
  if(saved){
    const fixed=(saved.fixed||[]).filter((affix)=>!affix||netherKingBaseLine(affix));
    const brand=[...(saved.fixed||[]).filter((affix)=>affix&&!netherKingBaseLine(affix)),...(saved.brand||saved.random||[])];
    return {fixed,brand};
  }
  const affixes=slate.affixes||[];
  let fixedCount=0;
  // Lists saved without groups predate the Ultimate base slots (an Ultimate there is a Brand); an unmatched SS13 node is a base affix.
  while(fixedCount<2&&(netherKingFixedChoices.has(affixes[fixedCount])||netherKingLineNote(affixes[fixedCount])))fixedCount+=1;
  return {fixed:affixes.slice(0,fixedCount),brand:affixes.slice(fixedCount)};
}

function renderPactspiritSelector(){
  const search=$("[data-pactspirit-search]")?.value.trim().toLowerCase()||"",category=$("[data-pactspirit-category]")?.value||"All";
  const entries=pactspiritCatalogSs13.filter((entry)=>(category==="All"||entry.category===category)&&(!search||`${gameSearchText("pact",entry.name)} ${entry.description}`.toLowerCase().includes(search)));
  const groups=[...new Set(entries.map((entry)=>entry.category))];
  $("#pactspirit-selector-results").innerHTML=groups.map((group)=>`<section class="pactspirit-selector-group"><h3>${escapeHtml(group)} <small>(${entries.filter((entry)=>entry.category===group).length})</small></h3><div class="pactspirit-selector-grid">${sortPactspirits(entries.filter((entry)=>entry.category===group)).map((entry)=>`<button type="button" class="pactspirit-choice rarity-${entry.rarity.toLowerCase()}" data-select-pactspirit="${escapeHtml(entry.name)}"><img src="${entry.icon}" alt=""><span><strong>${gameName("pact",entry.name)}</strong><small>${t(entry.rarity)} · ${t(entry.category)}</small><em>${gameLineHtml("pact",entry.description)}</em></span></button>`).join("")}</div></section>`).join("")||'<p class="pactspirit-no-results">No Pactspirits match your search.</p>';
}
function openFateSlotSelector(name){
  const dialog=$("#fate-slot-selector"),selected=plannerState.pacts.fateUnlocks?.[name];
  dialog.dataset.spiritName=name;
  $("#fate-slot-options").innerHTML=fateSlotChoices.map((choice)=>`<button type="button" data-select-fate-slots="${choice.id}" class="${choice.id===selected?"selected":""}">${escapeHtml(choice.label)}<span aria-hidden="true">${choice.id===selected?"✓":"›"}</span></button>`).join("");
  dialog.showModal();
}
function selectFateSlots(choiceId){
  const dialog=$("#fate-slot-selector"),name=dialog.dataset.spiritName,choice=fateSlotChoice(choiceId);
  if(!name||!choice)return;
  const nextUnlocks={...(plannerState.pacts.fateUnlocks||{}),[name]:choice.id};
  const validKeys=new Set(fateExtraSlots(name,choice.id).map((slot)=>slot.key));
  const nextKismets=Object.fromEntries(Object.entries(plannerState.pacts.kismetSlots||{}).filter(([key])=>key!==`${name}:10`&&(!key.startsWith(`${name}:extra:`)||validKeys.has(key))));
  plannerState.pacts.fateUnlocks=nextUnlocks;
  plannerState.pacts.kismetSlots=nextKismets;
  plannerState.pacts.kismetSlotMode=true;
  dialog.close();hidePlannerTooltip();refreshPactCandidate();
}
function clearFateSlots(name){
  if(!name)return;
  const unlocks={...(plannerState.pacts.fateUnlocks||{})};
  delete unlocks[name];
  plannerState.pacts.fateUnlocks=unlocks;
  plannerState.pacts.kismetSlots=Object.fromEntries(Object.entries(plannerState.pacts.kismetSlots||{}).filter(([key])=>!key.startsWith(`${name}:extra:`)));
  hidePlannerTooltip();refreshPactCandidate();
}
function clearKismetNode(key){
  if(!plannerState.pacts.kismetSlots?.[key])return;
  const slots={...plannerState.pacts.kismetSlots};
  delete slots[key];
  plannerState.pacts.kismetSlots=slots;
  hidePlannerTooltip();refreshPactCandidate();
}
function kismetChoices(){
  return kismetCatalogSs13.filter((item)=>item.kind===activeKismetSlot?.kind).sort((a,b)=>KISMET_RARITY_ORDER(a)-KISMET_RARITY_ORDER(b)||a.name.localeCompare(b.name));
}
function renderKismetChoices(){
  const query=$("#kismet-search").value.trim().toLowerCase();
  const choices=kismetChoices().filter((item)=>!query||`${gameSearchText("kismet",item.name)} ${item.affixes.join(" ")}`.toLowerCase().includes(query));
  $("#kismet-choice-list").innerHTML=choices.length?choices.map((item)=>`<button type="button" class="kismet-choice ${item.name===selectedKismetName?"selected":""}" data-select-kismet="${escapeHtml(item.name)}"><img src="${item.icon}" alt=""><span><strong>${gameName("kismet",item.name)}</strong><small>${gameLineHtml("kismet",item.affixes.join(" · "))}</small></span><em class="${item.rarity.toLowerCase()}">${escapeHtml(t(item.rarity))}</em></button>`).join(""):'<p class="kismet-no-results">No matching kismets.</p>';
}
function renderKismetPreview(){
  const entry=kismetCatalogSs13.find((item)=>item.name===selectedKismetName),previewBoost=entry&&activeKismetSlot?microFateEffectScale({...plannerState.pacts,kismetSlots:{...plannerState.pacts.kismetSlots,[activeKismetSlot.key]:{name:entry.name}}},activeKismetSlot.key):null;
  // Past the game's install limit: Confirm is disabled and the preview says why (src/pact-limits.js kismetInstallBlock).
  const installBlock=entry&&activeKismetSlot?kismetInstallBlock({...plannerState.pacts,kismetSlotMode:true},activeKismetSlot.key,entry.kind,pactCharacter()):null;
  const confirm=$("[data-confirm-kismet]");
  if(confirm){confirm.disabled=Boolean(installBlock);confirm.title=installBlock||"";}
  $("#kismet-preview").innerHTML=(installBlock?`<p class="curse-limit-note">${escapeHtml(installBlock)}</p>`:"")+(entry?`<div class="kismet-preview-head"><img src="${entry.icon}" alt=""><div><strong>${gameName("kismet",entry.name)}</strong><small>${entry.rarity} · ${entry.kind=== "micro"?"Micro":"Medium"} Kismet${starTrailNote(previewBoost)?` · ${starTrailNote(previewBoost)}`:""}</small></div></div><ul>${kismetAffixesWithRolls(entry,selectedKismetRolls).map((affix)=>`<li>${previewBoost&&previewBoost.scale!==1?boostedKismetAffixHtml(affix,previewBoost):gameLineHtml("kismet",affix)}</li>`).join("")}</ul><p>Install to replace this ${entry.kind=== "micro"?"Micro":"Medium"} node.</p>`:"");
}
function renderKismetDetails(){
  const entry=kismetCatalogSs13.find((item)=>item.name===selectedKismetName);
  const controls=entry?kismetRollControls(entry):[];
  $("#kismet-roll-controls").innerHTML=controls.length?controls.map((control,index)=>`<label class="kismet-roll-row"><span>Value ${index+1}: <strong data-kismet-roll-output="${index}">${selectedKismetRolls[index]}</strong></span><div><input type="range" data-kismet-roll-range="${index}" min="${control.min}" max="${control.max}" step="${control.step}" value="${selectedKismetRolls[index]}"><input type="number" data-kismet-roll-number="${index}" min="${control.min}" max="${control.max}" step="${control.step}" value="${selectedKismetRolls[index]}" aria-label="Value ${index+1}"></div><small>${gameLineHtml("kismet",entry.affixes[control.affixIndex])}</small></label>`).join(""):'<p class="kismet-fixed-roll">This Kismet has fixed effects.</p>';
  renderKismetPreview();
}
function selectKismetChoice(name){
  const entry=kismetCatalogSs13.find((item)=>item.name===name&&item.kind===activeKismetSlot?.kind);
  if(!entry)return;
  selectedKismetName=name;
  selectedKismetRolls=normalizeKismetRolls(entry);
  renderKismetChoices();renderKismetDetails();
}
function openKismetCrafter(key,kind){
  activeKismetSlot={key,kind};
  const saved=plannerState.pacts.kismetSlots?.[key],entry=kismetCatalogSs13.find((item)=>item.name===saved?.name&&item.kind===kind)||kismetChoices()[0];
  selectedKismetName=entry?.name||"";
  selectedKismetRolls=entry?normalizeKismetRolls(entry,saved?.name===entry.name?saved.rolls:[]):[];
  $("#kismet-crafter-title").textContent=t(kind==="micro"?"Select Micro Kismet":"Select Medium Kismet");
  $("#kismet-search").value="";
  renderKismetChoices();renderKismetDetails();
  $("#kismet-crafter").showModal();
  $("#kismet-search").focus();
}
function saveKismetSlot(clear=false){
  if(!activeKismetSlot)return;
  const next={...(plannerState.pacts.kismetSlots||{})};
  if(clear)delete next[activeKismetSlot.key];
  else {
    const entry=kismetCatalogSs13.find((item)=>item.name===selectedKismetName&&item.kind===activeKismetSlot.kind);if(!entry)return;
    // The game's install limits (src/pact-limits.js: 9 Micro / 4 Medium Destinies; Undetermined Fate slots on top).
    const block=kismetInstallBlock({...plannerState.pacts,kismetSlotMode:true},activeKismetSlot.key,entry.kind,pactCharacter());
    if(block){showToast(block);return;}
    next[activeKismetSlot.key]={name:entry.name,rolls:normalizeKismetRolls(entry,selectedKismetRolls)};
  }
  plannerState.pacts.kismetSlots=next;
  plannerState.pacts.kismetSlotMode=true;
  $("#kismet-crafter").close();activeKismetSlot=null;hidePlannerTooltip();refreshPactCandidate();
}
const slateAsset=(name)=>`./src/assets/tli/slates/${name}`;
const slateShapeArt=(shape,god=selectedSlateGod)=>{const cells={corner:[[0,0],[0,1],[1,1]],line:[[0,0],[0,1]],tee:[[0,0],[1,0],[1,1]],single:[[0,0]]}[shape]||[[0,0]];return `<span class="god-slate-shape ${slateGodKey(god)}">${cells.map(([x,y])=>`<i style="--x:${x};--y:${y}"></i>`).join("")}</span>`;};
const godSlateAssets={deception:["AI"],hunting:["Agi"],knowledge:["Int"],machines:["SI"],might:["Str"],war:["SA"]};
const slateShapeCodes=["Z1","L1","O1","T1"];
function renderSlateInventory(){
  const inventory=plannerState.slates?.inventory||[];
  $("#slate-inventory").classList.remove("slate-crafting");
  $("#slate-inventory-header").innerHTML=`<strong id="slate-inventory-title">${t("Slate Inventory")}</strong><button type="button" class="picker-close" data-close-slate-inventory aria-label="${t("Close slate inventory")}">×</button>`;
  $("#slate-crafter-body").innerHTML=`<div class="crafted-slate-inventory"><div class="crafted-slate-list">${inventory.length?inventory.map((slate)=>{const icon=craftedSlateIcon(slate),equipped=equippedSlateIds.has(slate.id),staged=!!parkedSlates[slate.id];return `<article class="crafted-slate-item ${equipped?"equipped":staged?"staged":""}" data-crafted-slate-inventory="${escapeHtml(slate.id)}"><span class="crafted-slate-icon">${icon?`<img src="${escapeHtml(icon)}" alt="">`:slateShapeArt(slate.shape,slate.god)}</span><span><strong>${gameName("slate",slate.name)}${equipped?'<em class="crafted-slate-equipped-badge">Equipped</em>':staged?'<em class="crafted-slate-equipped-badge">Workspace</em>':""}</strong><small>${slate.affixes.filter(Boolean).length} affix${slate.affixes.filter(Boolean).length===1?"":"es"} · ${gameName("talent",slate.god)}</small></span><span class="crafted-slate-tools"><button type="button" data-duplicate-crafted-slate="${escapeHtml(slate.id)}" title="${t("Duplicate")}">▢</button><button type="button" data-edit-crafted-slate="${escapeHtml(slate.id)}" title="${t("Edit")}">✎</button><button type="button" data-remove-crafted-slate="${escapeHtml(slate.id)}" title="${t("Remove from grid")}" ${equipped||staged?"":"disabled"}>⊘</button><button type="button" data-delete-crafted-slate="${escapeHtml(slate.id)}" title="${t("Delete")}">×</button></span></article>`;}).join(""):`<div class="crafted-slate-empty"><strong>${t("No crafted slates yet")}</strong><span>${t("Craft a slate to add it to this build's inventory.")}</span></div>`}</div><button type="button" class="button crafted-slate-create" data-open-slate-crafter>${t("Craft Slate")}</button></div>`;
}
// The Divinity Slate crafter on the gear item card's layout (user request 2026-12-04, "now update the slate crafting"): a strip on top
// (the gods, the Nether King types or the legendary templates as picture tiles; the shape tiles with Rotate / Flip), the slate card on
// the left (its art, name and rarity, then its rows) and the side panel on the right, always shown, listing the selected row's choices
// (src/slate-craft-panel.js: rows, fill target, next row, the same affix once). The dialog's own controls stay the state: its selects
// (the .slate-affix-row selects, data-legendary-affix, data-sparks-copy-rule, data-legendary-copy-rule, data-banishment-effect) sit
// in a hidden form, the shape tiles, preview and transforms in the strip, and every pick writes the select as the searchable select
// did (the same option, input and change events), so Add to Inventory and Save build the slate the old form built. The selected row
// and the panel's search are UI state, reset on each render.
let slateCraftRow=null, slateCraftQuery="", slateCraftPanelRow=undefined, slateCraftPanelSource=undefined, slatePedigreeNotice="", slatePanelEntries=[];
const SLATE_CRAFT_GODS=["Goddess of Deception","Goddess of Hunting","Goddess of Knowledge","God of Machines","God of Might","God of War"];
const LEGENDARY_SLATE_TEMPLATES=[["game-captures/sparks-of-moth-fire.webp","Sparks of Moth Fire"],["game-captures/fallen-starlight.webp","Fallen Starlight"],["game-captures/corner-of-divinity.webp","A Corner of Divinity"],["game-captures/space-rift.svg","Space Rift"],["game-captures/pedigree-of-gods.webp","Pedigree of Gods"],["game-captures/residence-of-stars.svg","Residence of Stars"],["game-captures/prairie-ablaze.webp","When Sparks Set the Prairie Ablaze"]];
const NETHER_SLATE_TYPES=["Judgment","Contamination","Offspring"];
// A god's tile art: its own one-piece slate (the Z1 capture the shape tiles use).
const slateGodTileArt=(god)=>{ const key=slateGodKey(god); return godSlateCaptureByKey[key]?slateAsset(`game-captures/${godSlateCaptureByKey[key]}.svg`):slateAsset("game-captures/goddess-of-deception-divinity.webp"); };
const slateStripTile=(attributes,active,image,label,className="")=>`<button type="button" class="slate-strip-tile${className?` ${className}`:""}${active?" active":""}" ${attributes} aria-pressed="${active}"><img src="${image}" alt=""><span>${label}</span></button>`;
const slateTransformButtons=(rules={rotate:true,flip:true})=>`${rules.rotate?`<button type="button" data-craft-transform="rotate">↻ ${t("Rotate")}</button>`:""}${rules.flip?`<button type="button" data-craft-transform="flip-h">↔ ${t("Flip H")}</button><button type="button" data-craft-transform="flip-v">↕ ${t("Flip V")}</button>`:""}`;
function renderSlateCrafter(){
  const body=$("#slate-crafter-body"), affixPool=divinitySlateAffixesSs13[selectedSlateGod]||[];
  $("#slate-inventory").classList.add("slate-crafting");
  slateCraftRow=null; slateCraftQuery=""; slateCraftPanelRow=undefined; slateCraftPanelSource=undefined; slatePedigreeNotice=""; slatePanelEntries=[];
  $("#slate-inventory-header").innerHTML=`<button type="button" class="${activeSlateCrafterTab==="craft"?"active":""}" data-slate-inventory-tab="craft">${t("Craft Slate")}</button><button type="button" class="${activeSlateCrafterTab==="legendary"?"active":""}" data-slate-inventory-tab="legendary">${t("Craft Legendary Slate")}</button><button type="button" class="${activeSlateCrafterTab==="judgment"?"active":""}" data-slate-inventory-tab="judgment">${t("Nether King")}</button><button type="button" class="picker-close" data-close-slate-inventory aria-label="${t("Close slate inventory")}">×</button>`;
  const legendary=activeSlateCrafterTab==="legendary", nether=activeSlateCrafterTab==="judgment";
  const noTemplate=legendary&&!LEGENDARY_SLATE_TEMPLATES.some(([,name])=>name===selectedLegendarySlateName);
  const actions=`<div class="slate-inventory-actions"><button type="button" class="button button-secondary" data-back-slate-inventory>${editingCraftedSlateId?"Cancel":"Back to Inventory"}</button><button type="button" class="button" data-add-crafted-slate${noTemplate?" disabled":""}>${editingCraftedSlateId?"Save Changes":"Add to Inventory"}</button></div>`;
  const affixRow=(label,control)=>`<label class="slate-affix-row"><span>${label}</span>${control}</label>`;
  const blankSelect=(attributes="")=>`<select${attributes}><option value="">${t("Select affix…")}</option></select>`;
  let tiles="", shapes="", form="", cardClass="", cardName="", cardLine="";
  if(legendary){
    const name=selectedLegendarySlateName, icon=slateGameCaptureByName[name];
    tiles=`<div class="slate-strip-tiles" role="group" aria-label="${escapeHtml(t("Legendary Template"))}">${LEGENDARY_SLATE_TEMPLATES.map(([art,template])=>slateStripTile(`data-slate-template="${escapeHtml(template)}"`,template===name,slateAsset(art),gameName("slate",template),"slate-template-tile")).join("")}</div>`;
    if(!noTemplate){
      const rules=slateTransformRules(name), shapeKey=name==="Sparks of Moth Fire"?"single":name==="Residence of Stars"?"residence":"legendary";
      shapes=`<div class="slate-shape-options slate-strip-shapes"><button type="button" class="active" data-craft-shape="${shapeKey}"><img src="${icon}" alt="${gameName("slate",name)} shape"></button><span class="slate-shape-preview"><img src="${icon}" alt=""></span><div class="slate-transform-options">${name==="Residence of Stars"?`<small class="slate-transform-note">${t("Orientation is fixed")}</small>`:name==="Sparks of Moth Fire"?slateTransformButtons():slateTransformButtons(rules)}</div></div>`;
      if(name==="Sparks of Moth Fire")form=affixRow(t("Slot 1"),`<select data-sparks-copy-rule aria-label="${t("Sparks of Moth Fire copy direction")}">${sparksOfMothFireCopyRules.map((rule,index)=>`<option value="${escapeHtml(rule)}">${sparksOfMothFireDirections[index]} · ${escapeHtml(rule)}</option>`).join("")}</select>`);
      else if(name==="Space Rift")form=affixRow(t("Slot 1"),`<select data-legendary-copy-rule aria-label="${t("Space Rift copy direction")}">${spaceRiftCopyRules.map((rule,index)=>`<option value="${escapeHtml(rule)}">${index?"→ Right":"← Left"} · ${escapeHtml(rule)}</option>`).join("")}</select>`);
      else if(legendaryTalentSlotTypes[name])form=(legendaryTalentSlotTypes[name]||[]).map((types,index)=>affixRow(`Slot ${index+1}`,`<select data-legendary-affix="${index}" aria-label="${gameName("slate",name)} affix ${index+1}"><option value="">Select ${escapeHtml(types.join(" or "))}…</option></select>`)).join("");
    }
    cardName=noTemplate?t("Legendary Template"):gameName("slate",name); cardLine=`${t("DIVINITY SLATE")} · ${t("LEGENDARY")}`; cardClass="slate-card-legendary";
  }else if(nether){
    const netherName=`Nether King's Divinity: ${selectedNetherSlateType}`, netherIcon=slateGameCaptureByName[netherName];
    tiles=`<div class="slate-strip-tiles" role="group" aria-label="${escapeHtml(t("Nether King Type"))}">${NETHER_SLATE_TYPES.map((type)=>slateStripTile(`data-nether-slate-type="${type}"`,type===selectedNetherSlateType,slateGameCaptureByName[`Nether King's Divinity: ${type}`],type,"slate-nether-tile")).join("")}</div>`;
    shapes=`<div class="slate-shape-options slate-strip-shapes"><button type="button" class="active" data-craft-shape="authority"><img src="${netherIcon}" alt=""></button><span class="slate-shape-preview"><img src="${netherIcon}" alt=""></span><div class="slate-transform-options">${slateTransformButtons()}</div></div>`;
    form=`${selectedNetherSlateType==="Offspring"?affixRow(t("Bonus Effect"),`<select data-banishment-effect aria-label="${t("Banishment Bonus Effect")}"><option value="">${t("Select Bonus Effect…")}</option>${Object.keys(BANISHMENT_EFFECTS).map((name)=>`<option value="${escapeHtml(name)}">${escapeHtml(`Effect: ${name}`)}</option>`).join("")}</select>`):""}${[1,2,3,4,5].map((slot)=>affixRow(t("Slot {number}",{number:slot}),blankSelect())).join("")}`;
    cardName=gameName("slate",netherName); cardLine="NETHER KING'S DIVINITY · LEGENDARY"; cardClass="nether";
  }else{
    const godKey=slateGodKey(selectedSlateGod), suffix=godSlateAssets[godKey]?.[0], nativeSlateFiles=suffix?slateShapeCodes.map(shape=>`UI_TalantNG_${shape}_0_Icon_${suffix}_112.webp`):[], native=Boolean(suffix), nativeArt=(file)=>`<img src="${file.includes("_Z1_")&&godSlateCaptureByKey[godKey]?slateAsset(`game-captures/${godSlateCaptureByKey[godKey]}.svg`):godKey==="deception"&&file.includes("_Z1_")?slateAsset("game-captures/goddess-of-deception-divinity.webp"):godSlateShapeCapture(godKey,slateShapeCodes.find(shape=>file.includes(`_${shape}_`)))}" alt="${selectedSlateGod} slate">`;
    tiles=`<div class="slate-strip-tiles" role="group" aria-label="${escapeHtml(t("God"))}">${SLATE_CRAFT_GODS.map((god)=>slateStripTile(`data-slate-god="${god}"`,god===selectedSlateGod,slateGodTileArt(god),gameName("talent",god),`slate-god-tile ${slateGodFamilyClass(god)}`)).join("")}</div>`;
    shapes=`<div class="slate-shape-options slate-strip-shapes ${native?"native-slate-assets":""}">${native?nativeSlateFiles.map((file,index)=>`<button type="button" class="${index?"":"active"}" data-craft-shape="${godKey}-${index}">${nativeArt(file)}</button>`).join(""):["corner","line","tee","single"].map((shape,index)=>`<button type="button" class="${index?"":"active"}" data-craft-shape="${shape}">${slateShapeArt(shape)}</button>`).join("")}<span class="slate-shape-preview">${native?nativeArt(nativeSlateFiles[0]):slateShapeArt("corner")}</span><div class="slate-transform-options">${slateTransformButtons()}</div></div>`;
    form=[1,2,3,4,5].map((slot)=>affixRow(t("Slot {number}",{number:slot}),blankSelect())).join("");
    cardName=gameName("talent",selectedSlateGod); cardLine=`${t("DIVINITY SLATE")} · ${t("MAGIC")}`; cardClass=slateGodFamilyClass(selectedSlateGod);
  }
  const card=`<div class="craft-card-wrap"><article class="craft-item-card slate-craft-item ${cardClass}" data-slate-card><header class="craft-card-head slate-card-head"><span class="slate-card-art" data-slate-card-art></span><div><strong>${cardName}</strong><small>${cardLine}</small></div></header><div class="craft-card-body item-mod-sections" data-slate-card-body></div></article></div>`;
  body.innerHTML=`<div class="item-card-crafter craft-affix-panel-open slate-card-crafter" data-mode="${escapeHtml(activeSlateCrafterTab)}"><div class="craft-card-strip slate-craft-strip">${tiles}${shapes}</div><div class="craft-card-stage">${card}<aside class="craft-affix-panel slate-affix-panel" data-slate-panel aria-label="${escapeHtml(t("Possible Affixes"))}"></aside></div><div class="slate-craft-form" hidden>${form}</div>${actions}</div>`;
  const legendaryName=selectedLegendarySlateName, optionPool=legendaryName==="Pedigree of Gods"?[...allDivinitySlateAffixes,...pedigreeCoreAffixesSs13]:allDivinitySlateAffixes;
  [...body.querySelectorAll("[data-legendary-affix]")].forEach((select,index)=>setSlateAffixPool(select,optionPool.filter((affix)=>(legendaryTalentSlotTypes[legendaryName]||[])[index].includes(affix.name)),selectedSlateGod,true));
  if(!legendary)[...body.querySelectorAll(".slate-affix-row select:not([data-banishment-effect])")].forEach((select,index)=>setSlateAffixPool(select,nether?(index<2?netherKingBasePool:netherKingBrandPool):affixPool,selectedSlateGod));
  updateSlateCraftPreview();
  focusPanelSearch(body);
}
// A pool select's values as a Set, kept per pool (the rows' `accepts`).
const slatePoolValueSets=new WeakMap();
function slatePoolValues(select){ const pool=slateAffixSelectPools.get(select); if(!pool)return null; if(!slatePoolValueSets.has(pool))slatePoolValueSets.set(pool,new Set(pool.map((choice)=>choice.value))); return slatePoolValueSets.get(pool); }
// The card's rows, read from the hidden form's selects (src/slate-craft-panel.js row shape, plus the select and a label).
function slateCraftRows(){
  const form=$("#slate-crafter-body .slate-craft-form"); if(!form)return [];
  const rows=[], plain=(select)=>[...select.options].map((option)=>option.value).filter(Boolean);
  const copy=form.querySelector("[data-sparks-copy-rule],[data-legendary-copy-rule]");
  if(copy)rows.push({key:"copy",kind:"copy",select:copy,value:copy.value,filled:Boolean(copy.value),accepts:plain(copy),removable:false,label:t("Fixed Affix")});
  [...form.querySelectorAll("[data-legendary-affix]")].forEach((select,index)=>rows.push({key:`slot-${index}`,kind:"slot",select,value:select.value,filled:Boolean(select.value),accepts:slatePoolValues(select),label:t("Slot {number}",{number:index+1})}));
  const bonus=form.querySelector("[data-banishment-effect]");
  if(bonus)rows.push({key:"bonus",kind:"bonus",select:bonus,value:bonus.value,filled:Boolean(bonus.value),accepts:plain(bonus),label:t("Bonus Effect")});
  if(activeSlateCrafterTab!=="legendary"){
    const late=activeSlateCrafterTab==="judgment"?"brand":"random";
    [...form.querySelectorAll(".slate-affix-row select:not([data-banishment-effect])")].forEach((select,index)=>{ const kind=index<2?"fixed":late, at=index<2?index:index-2; rows.push({key:`${kind}-${at}`,kind,select,value:select.value,filled:Boolean(select.value),accepts:slatePoolValues(select),label:`${t(kind==="fixed"?"Fixed":kind==="brand"?"Brand":"Random")} ${at+1}`}); });
  }
  return rows;
}
// An affix value ("Tree: Talent type: effect", legendary "Tree: Talent type: Talent — effect") as card or panel markup: the tree and
// type on a small line, the effect, the Core Talent and MAX ACTIVE badges (the old preview card's reading).
function slateAffixValueParts(value,choice=null){
  const tree=choice?.dataset.affixTree||value.slice(0,Math.max(0,value.indexOf(": "))), details=choice?.dataset.affixDetails||(tree?value.slice(tree.length+2):value);
  const colon=details.indexOf(": "), type=colon<0?"":details.slice(0,colon), effect=colon<0?details:details.slice(colon+2);
  const core=/\bLv\.[12] Core Talent\b/.test(type), coreName=core?effect.match(/^(.+?)\s+[—–]\s+/)?.[1]:"";
  return {tree,type,effect,core,coreName,limited:choice?.dataset.maxDivinityEffect==="1",family:choice?.dataset.affixFamily||""};
}
function slateAffixValueHtml(parts){
  // The caption: the tree (a god's own tree or one of its class trees) in that god's colour (slateAffixFamilyClass, the card's and the
  // tooltip's mapping), the talent type muted after it.
  const family=slateAffixFamilyClass(parts.tree)||(parts.family?`talent-family-${escapeHtml(parts.family)}`:"");
  const meta=`${parts.tree?`<b class="slate-affix-tree-name ${family}">${escapeHtml(displayGameText("talent",parts.tree))}</b>`:""}${parts.tree&&parts.type?" · ":""}${parts.type?escapeHtml(displayGameText("talent",parts.type)):""}`;
  const effect=parts.coreName?`<span class="keyword-roll-name">${gameName("core",parts.coreName)}</span>${escapeHtml(parts.effect.slice(parts.coreName.length))}`:modifierTextMarkup(parts.effect);
  return `${parts.core?'<strong class="core-slate-badge">Core Talent</strong>':""}<small class="slate-affix-meta">${meta}</small><span class="slate-affix-effect">${effect}</span>`;
}
const slateMaxBadge=`<strong class="max-divinity-badge" title="${escapeHtml("Only one copy of this effect is active across equipped slates")}">MAX ACTIVE: 1</strong>`;
const sparksDirectionOf=(rule)=>sparksOfMothFireDirections[Math.max(0,sparksOfMothFireCopyRules.indexOf(rule))];
function slateCopyRuleHtml(rule){ const sparks=sparksOfMothFireCopyRules.includes(rule), direction=sparks?sparksDirectionOf(rule):spaceRiftCopyRules.indexOf(rule)===1?"→ Right":"← Left"; return `<span class="sparks-preview-direction"><span class="sparks-preview-arrow" aria-hidden="true">${direction[0]}</span><strong>From ${escapeHtml(direction.slice(2).toLowerCase())}</strong></span><span class="slate-affix-effect">${escapeHtml(rule)}</span>`; }
function slateBonusHtml(name){ const effect=BANISHMENT_EFFECTS[name]; return `<span class="slate-affix-effect"><b>${escapeHtml(`Effect: ${name}`)}</b></span>${(effect?.lines||[]).map((line)=>`<small class="slate-affix-line">${modifierTextMarkup(line)}</small>`).join("")}`; }
// A row's choice on the card or in the panel.
function slateRowChoiceHtml(row,value){
  if(row.kind==="copy")return slateCopyRuleHtml(value);
  if(row.kind==="bonus")return slateBonusHtml(value);
  const choice=slateAffixSelectPools.get(row.select)?.find((entry)=>entry.value===value)||null, parts=slateAffixValueParts(value,choice);
  return `${slateAffixValueHtml(parts)}${parts.limited?slateMaxBadge:""}`;
}
function slateCardRowMarkup(row,selected){
  const empty=row.kind==="fixed"?"+ Add fixed affix":row.kind==="random"?"+ Add random affix":row.kind==="brand"?"+ Add Brand talent node":row.kind==="bonus"?"+ Add Bonus Effect":"+ Add talent affix";
  const types=row.kind==="slot"?(legendaryTalentSlotTypes[selectedLegendarySlateName]||[])[Number(row.key.slice(5))]||[]:[];
  const summary=row.filled?`<span class="craft-card-text slate-card-affix">${slateRowChoiceHtml(row,row.value)}</span>`:`<span class="craft-card-empty">${escapeHtml(t(empty))}${types.length?` <small>${escapeHtml(types.map((type)=>displayGameText("talent",type)).join(" / "))}</small>`:""}</span>`;
  return `<div class="craft-card-row${selected?" open":""}" data-card-row="${row.key}"><div class="craft-card-row-head"><button type="button" class="craft-card-row-button" data-slate-row="${row.key}" aria-pressed="${selected}" aria-label="${escapeHtml(row.label)}"${row.filled&&row.removable!==false?` title="${escapeHtml(t("Right-click to remove"))}"`:""}><span class="craft-card-row-summary slate-card-row-summary">${summary}</span></button><span class="craft-card-values"></span></div></div>`;
}
// The panel's choices for a row: [{ value, html, search }] in the select's own order (the pool's, or its options').
function slatePanelOptions(row){
  if(!row)return [];
  const pool=slateAffixSelectPools.get(row.select);
  if(pool)return pool.map((choice)=>({value:choice.value,html:slateRowChoiceHtml(row,choice.value),search:`${choice.textContent} ${choice.value}`}));
  return [...row.select.options].filter((option)=>option.value).map((option)=>({value:option.value,html:slateRowChoiceHtml(row,option.value),search:`${option.textContent} ${row.kind==="bonus"?(BANISHMENT_EFFECTS[option.value]?.lines||[]).join(" "):""}`}));
}
function slatePanelMarkup(row){
  slatePanelEntries=slatePanelOptions(row);
  const list=slatePanelEntries.map((option,index)=>`<button type="button" class="craft-affix-option slate-affix-option" data-slate-panel-option="${index}" data-search-text="${escapeHtml(option.search)}" aria-pressed="false"><span class="craft-affix-option-text">${option.html}</span><i class="craft-card-chip-space" aria-hidden="true"></i><i class="craft-affix-option-check" aria-hidden="true"></i></button>`).join("");
  const head=row?.kind==="copy"?"Copy direction":row?.kind==="bonus"?"Bonus Effect":"Possible Affixes";
  const note=!row?`<p class="craft-affix-panel-none">${escapeHtml(t(activeSlateCrafterTab==="legendary"&&!slateCraftRows().length&&!$("#slate-crafter-body [data-craft-shape]")?"Choose a legendary slate above.":"This slate has no choices to make."))}</p>`:"";
  return `<label class="craft-affix-panel-search"><span aria-hidden="true">⌕</span><input type="search" data-affix-panel-search tabindex="-1" value="${escapeHtml(slateCraftQuery)}" placeholder="${escapeHtml(t("Search affixes…"))}" aria-label="${escapeHtml(t("Search affixes…"))}" autocomplete="off" spellcheck="false"></label><div class="craft-affix-panel-head"><span>${t(head)}</span><small>${row?`${slatePanelEntries.length}`:""}</small></div><div class="craft-affix-panel-list" data-affix-panel-list>${note}${list}</div><p class="craft-affix-panel-none" data-affix-panel-nomatch hidden>${t("No matching affixes")}</p><section class="craft-affix-panel-slot" data-slate-panel-slot></section>`;
}
function slatePanelSlotMarkup(row){
  if(!row)return "";
  const removable=row.filled&&row.removable!==false;
  return `<h4>${escapeHtml(t("Selected slot: {slot}",{slot:row.label}))}</h4><p class="craft-affix-panel-empty">${t("Pick an affix above for this slot.")}</p>${row.filled?`<div class="slate-panel-slot-choice">${slateRowChoiceHtml(row,row.value)}</div>`:""}${removable?`<div class="craft-card-picker-actions"><button type="button" class="craft-card-clear" data-slate-row-clear="${row.key}">${t("Remove")}</button></div>`:""}`;
}
// The card and panel from the form's selects; called after every change (the selects' change listener below, the shape and transform
// handlers, the edit path). The panel's list is built when the selected row changes; otherwise only its checks move.
function updateSlateCraftPreview(){
  const body=$("#slate-crafter-body"), card=body?.querySelector("[data-slate-card]"), panel=body?.querySelector("[data-slate-panel]");
  if(!card||!panel)return;
  const rows=slateCraftRows(); slateCraftRow=keptSlateRow(rows,slateCraftRow); const row=rows.find((entry)=>entry.key===slateCraftRow)||null;
  const preview=body.querySelector(".slate-shape-preview"), art=preview?.querySelector("img,.god-slate-shape"), artSlot=card.querySelector("[data-slate-card-art]");
  if(activeSlateCrafterTab==="judgment"){ const brands=rows.filter((entry)=>entry.kind==="brand"&&entry.filled).length; artSlot.innerHTML=netherCraftGrowthMarkup(`Nether King's Divinity: ${selectedNetherSlateType}`,brands,art?.style.transform||""); }
  else artSlot.innerHTML=art?art.outerHTML:"";
  const section=(key,label,list,count=true,note="")=>cardSectionMarkup({key,label,count:count?`${list.filter((entry)=>entry.filled).length}/${list.length}`:"",note,rows:list.map((entry)=>slateCardRowMarkup(entry,entry.key===slateCraftRow)).join("")});
  const of=(kind)=>rows.filter((entry)=>entry.kind===kind);
  let sections="";
  if(activeSlateCrafterTab==="legendary"){
    const name=selectedLegendarySlateName;
    if(!body.querySelector("[data-craft-shape]"))sections=`<p class="craft-card-note slate-card-choose">${escapeHtml(t("Choose a legendary slate above."))}</p>`;
    else if(of("copy").length)sections=section("fixed",t("Fixed Affix"),of("copy"),false);
    else if(of("slot").length){ sections=section("talents",t("Talent Affixes"),of("slot"),true,""); if(slatePedigreeNotice)sections=sections.replace('<div class="craft-card-rows">',`<p class="notice" data-pedigree-slot-notice>${escapeHtml(slatePedigreeNotice)}</p><div class="craft-card-rows">`); }
    else sections=cardSectionMarkup({key:"fixed",label:t("Fixed Affix"),rows:cardFixedLineMarkup(escapeHtml(name==="Residence of Stars"?residenceOfStarsCopyRule:prairieAblazeCopyRule))});
  }else{
    if(activeSlateCrafterTab==="judgment"){ const type=selectedNetherSlateType; sections+=cardSectionMarkup({key:"authority",label:t("Authority Effect"),rows:`${cardFixedLineMarkup(`<b>${escapeHtml(`Nether King's Divinity: ${type}`)}</b><br>${escapeHtml(AUTHORITY_TEXTS[type==="Offspring"?"Banishment":type]||"")}`)}${of("bonus").map((entry)=>slateCardRowMarkup(entry,entry.key===slateCraftRow)).join("")}`}); }
    sections+=section("fixed",t("Fixed Affixes"),of("fixed"));
    sections+=activeSlateCrafterTab==="judgment"?section("brand",t("Brand Talent Nodes"),of("brand"),true,`${t("Block grows with filled Brand Talent Nodes")} (0–1 → 1 block, 2 → 2, 3 → Authority)`):section("random",t("Random Affixes"),of("random"));
  }
  const scroll=card.querySelector("[data-slate-card-body]").scrollTop;
  card.querySelector("[data-slate-card-body]").innerHTML=sections; card.querySelector("[data-slate-card-body]").scrollTop=scroll;
  if(slateCraftPanelRow!==(row?.key??null)){
    // The list is built again only for another pool (a Brand row after a Brand row keeps it; its search is cleared).
    const source=row?(slateAffixSelectSources.get(row.select)||row.select):null;
    slateCraftPanelRow=row?.key??null;
    if(source!==slateCraftPanelSource||!panel.childElementCount){ slateCraftPanelSource=source; panel.innerHTML=slatePanelMarkup(row); }
    else { const search=panel.querySelector("[data-affix-panel-search]"); if(search)search.value=slateCraftQuery; }
    applyPanelSearch(panel); card.querySelector(`[data-card-row="${row?.key}"]`)?.scrollIntoView?.({block:"nearest"});
  }
  // Checked: the selected row's own choice (the same affix may sit in two rows, as the old form allowed).
  const held=new Set(row?.filled?[row.value]:[]);
  panel.querySelectorAll("[data-slate-panel-option]").forEach((option)=>{ const checked=held.has(slatePanelEntries[Number(option.dataset.slatePanelOption)]?.value); if(option.classList.contains("checked")!==checked){ option.classList.toggle("checked",checked); option.setAttribute("aria-pressed",String(checked)); } });
  panel.dataset.slotEmpty=String(!row?.filled);
  const slot=panel.querySelector("[data-slate-panel-slot]"); if(slot)slot.innerHTML=slatePanelSlotMarkup(row);
}
// Writes a row's choice into its select as the searchable select did (src: chooseSearchableOption): a pool option carrying the choice's
// dataset, or the select's own option; "" empties it. Then the input and change events, which refresh the card.
function writeSlateRowValue(row,value){
  const select=row.select, choice=value?slateAffixSelectPools.get(select)?.find((entry)=>entry.value===value):null;
  if(choice)applySlateAffixChoice(select,choice);
  else if(value)select.value=value;
  else select.selectedIndex=0;
  select.dispatchEvent(new Event("input",{bubbles:true})); select.dispatchEvent(new Event("change",{bubbles:true}));
}
function toggleSlatePanelOption(index){
  const rows=slateCraftRows(), value=slatePanelEntries[Number(index)]?.value; if(value==null)return;
  const step=slatePanelToggle({rows,selectedKey:slateCraftRow,value}); if(!step)return;
  const target=rows.find((entry)=>entry.key===step.key); if(!target)return;
  slateCraftRow=step.nextSelected; if(slateCraftRow!==slateCraftPanelRow)slateCraftQuery="";
  writeSlateRowValue(target,step.action==="add"?value:"");
  const again=[...document.querySelectorAll("#slate-crafter-body [data-slate-panel-option]")].find((element)=>slatePanelEntries[Number(element.dataset.slatePanelOption)]?.value===value);
  focusPanelSearch($("#slate-crafter-body"))||(again||$(`#slate-crafter-body [data-slate-row="${slateCraftRow}"]`))?.focus({preventScroll:true});
}
function clearSlateRow(key){ const row=slateCraftRows().find((entry)=>entry.key===key); if(!row?.filled||row.removable===false)return; slateCraftRow=key; writeSlateRowValue(row,""); $(`#slate-crafter-body [data-slate-row="${key}"]`)?.focus({preventScroll:true}); }
$("#slate-crafter-body")?.addEventListener("contextmenu",(event)=>{ const key=event.target.closest?.("[data-slate-card] [data-card-row]")?.dataset.cardRow; if(!key)return; const row=slateCraftRows().find((entry)=>entry.key===key); if(!row?.filled||row.removable===false)return; event.preventDefault(); clearSlateRow(key); });
$("#slate-crafter-body")?.addEventListener("input",(event)=>{ if(event.target.matches?.("[data-slate-panel] [data-affix-panel-search]")){ slateCraftQuery=event.target.value; applyPanelSearch(event.target.closest("[data-slate-panel]")); } });
document.addEventListener("change",(event)=>{if(event.target.matches("#slate-crafter-body .slate-affix-row select"))updateSlateCraftPreview();});
function openCraftedSlateEditor(slate){
  editingCraftedSlateId=slate.id;
  selectedNetherSlateType=slate.name.split("Nether King's Divinity: ")[1]||"Judgment";
  selectedSlateGod=slate.god==="Nether King"?"Goddess of Deception":slate.god;
  activeSlateCrafterTab=slate.god==="Nether King"?"judgment":slate.rarity==="legendary"?"legendary":"craft";
  selectedLegendarySlateName=activeSlateCrafterTab==="legendary"?(slate.template||slate.name):"";
  renderSlateCrafter();
  if(activeSlateCrafterTab==="legendary"){
    const preview=$(".slate-shape-preview");
    const copyRule=$("[data-sparks-copy-rule]");
    if(copyRule){ const savedRule=slate.copyRule||slate.affixes?.[0]; if(sparksOfMothFireCopyRules.includes(savedRule))copyRule.value=savedRule; }
    const legendaryRule=$("[data-legendary-copy-rule]");
    if(legendaryRule&&spaceRiftCopyRules.includes(slate.copyRule))legendaryRule.value=slate.copyRule;
    // Pedigree slots hold rolled talent nodes; a saved value outside the slot's pool is cleared here only (storage changes on Save).
    const pedigree=selectedLegendarySlateName===PEDIGREE_OF_GODS?normalizePedigreeAffixes(slate.affixes||[]):null;
    if(pedigree?.cleared.length)slatePedigreeNotice=`Pedigree of Gods slots hold rolled talent nodes only. The saved value in slot ${pedigree.cleared.map((item)=>item.slot).join(", ")} is not a valid node and was cleared; choose the node shown on your slate.`;
    [...document.querySelectorAll("[data-legendary-affix]")].forEach((select,index)=>{
      const affix=(pedigree?pedigree.affixes:slate.affixes)?.[index]||"";
      if(affix&&![...select.options].some((option)=>option.value===affix))select.add(new Option(affix,affix));
      select.value=affix;
    });
    if(preview?.firstElementChild){ preview.dataset.rotation=String(slate.rotation||0); preview.dataset.flipX=String(slate.flipX||1); preview.dataset.flipY=String(slate.flipY||1); const art=slateArtTransform(selectedLegendarySlateName,slate.rotation||0,slate.flipX||1,slate.flipY||1); preview.firstElementChild.style.transform=`rotate(${art.rotation}deg) scale(${art.flipX}, ${art.flipY})`; }
    const template=[...document.querySelectorAll("[data-slate-template]")].find((button)=>button.dataset.slateTemplate===slate.name);
    if(template&&!preview){ template.classList.add("active"); const card=$(".slate-empty-preview"),image=template.querySelector("img"); card.className="slate-craft-card"; card.innerHTML=`${image?.outerHTML||""}<strong>${gameName("slate",slate.name)}</strong><small>${t("DIVINITY SLATE")} · ${t("LEGENDARY")}</small>`; }
    updateSlateCraftPreview();
    return;
  }
  const banishmentEffect=$("[data-banishment-effect]"); if(banishmentEffect&&slate.authorityEffect)banishmentEffect.value=slate.authorityEffect;
  const shape=[...document.querySelectorAll("[data-craft-shape]")].find((button)=>button.dataset.craftShape===slate.shape); if(shape){ document.querySelectorAll("[data-craft-shape]").forEach((button)=>button.classList.toggle("active",button===shape)); const art=shape.querySelector("img,.god-slate-shape"),preview=$(".slate-shape-preview"); if(art&&preview){ preview.innerHTML=art.outerHTML; preview.dataset.rotation=String(slate.rotation); preview.dataset.flipX=String(slate.flipX); preview.dataset.flipY=String(slate.flipY); preview.firstElementChild.style.transform=`rotate(${slate.rotation}deg) scale(${slate.flipX}, ${slate.flipY})`; } }
  [...document.querySelectorAll("#slate-crafter-body .slate-affix-row select:not([data-banishment-effect])")].forEach((select,index)=>{
    const savedGroups=slateCraftedAffixGroups(slate);
    const savedSlots=[...savedGroups.fixed,...Array(Math.max(0,2-savedGroups.fixed.length)).fill(""),...(savedGroups.random||savedGroups.brand||[])];
    const affix=savedSlots?.[index]||"";
    if(affix&&![...select.options].some((option)=>option.value===affix))select.add(new Option(affix,affix));
    select.value=affix;
  });
  updateSlateCraftPreview();
}
function renderSlateEditor(slate) {
  const affixes=slateAffixes(slate),rules=slateTransformRules(slate);
  $("#slate-editor-title").textContent=`Edit ${titleCase(slate.rarity)} Slate`;
  $("#slate-editor-content").innerHTML=`<div class="slate-editor-layout"><section><p class="eyebrow">${t("Legendary template")}</p><h2>${gameName("slate",slate.name)}</h2><div class="slate-editor-shape"><img src="${slate.icon||slate.cellIcon||""}" alt=""><div>${rules.rotate?`<button type="button" data-slate-rotate="${slate.id}" data-slate-rotate-dir="1">↻ Rotate</button><button type="button" data-slate-rotate="${slate.id}" data-slate-rotate-dir="-1">↶ Rotate back</button>`:""}${rules.flip?`<button type="button" data-slate-flip="${slate.id}" data-slate-flip-axis="x">↔ Flip H</button><button type="button" data-slate-flip="${slate.id}" data-slate-flip-axis="y">↕ Flip V</button>`:""}${!rules.rotate&&!rules.flip?"Orientation is fixed":""}</div></div><fieldset><legend>Affixes (${affixes.length})</legend>${affixes.map((effect,index)=>`<label class="slate-affix-row"><span>Slot ${index+1}</span><input type="text" data-slate-affix="${index}" value="${escapeHtml(effect)}"></label>`).join("")}<button type="button" class="button button-secondary add-affix" data-add-slate-affix>${t("Add affix")}</button></fieldset></section><aside><span>${t("Preview")}</span><div class="slate-craft-card"><strong>${gameName("slate",slate.name)}</strong><small>${t("DIVINITY SLATE")} · ${t(slate.rarity.toUpperCase())}</small></div></aside></div><div class="slate-editor-footer"><button type="button" class="button button-secondary" data-close-slate-editor>${t("Cancel")}</button><button type="button" class="button" data-save-slate-editor="${slate.id}">${t("Save Changes")}</button></div>`;
}

function centerSlateGridInPanel(){
  const panel=document.querySelector("#talents-view.showing-slates .slate-board-panel");
  const stage=panel?.querySelector(".slate-stage"),grid=stage?.querySelector(".divinity-board");
  if(!panel||!stage||!grid||!panel.clientHeight)return;
  const panelRect=panel.getBoundingClientRect(),stageRect=stage.getBoundingClientRect();
  const centeredTop=toPagePx(panelRect.top+panelRect.height/2-stageRect.top)-grid.offsetHeight/2;
  stage.style.setProperty("--slate-grid-top",`${Math.max(0,Math.round(centeredTop))}px`);
}

function renderSlates() {
  const slates = slatesForBoard();
  const judgmentAffected = judgmentAffectedSlateIds(slates, slatePlacements, equippedSlateIds);
  // The same outline for the slates an active Banishment counts or a Contamination projects onto (2026-11-02).
  const authorityMarked = authorityMarkedSlates(slates, slatePlacements, [...equippedSlateIds]);
  $("#slate-count").textContent = equippedSlateIds.size;
  const adjacent = new Set(slates.filter((item) => item.copyRule && slatePlacements[item.id]).flatMap((item) => adjacentSlateIds(item, slatePlacements, slates)));
  const cells = SLATE_BOARD_ROWS.flatMap((columns,row) => columns.map((column) => `<button type="button" class="slate-cell" data-slate-cell="${column},${row+1}" aria-label="Board cell ${column}, ${row+1}"></button>`)).join("");
  const pieces = slates.filter((slate) => equippedSlateIds.has(slate.id) && slatePlacements[slate.id]).map((slate,index) => { const placement=slatePlacements[slate.id],flipX=placement.flipX||1,flipY=placement.flipY||1; const [width,height]=slateSize(slate,placement.rotation,flipX,flipY); const [baseWidth,baseHeight]=slateSize(slate,0); const offsets=slateOffsets(slate,placement.rotation,flipX,flipY); const grown=slateGrownIndexes(slate,placement); const neighbors=slate.copyRule ? adjacentSlateIds(slate,slatePlacements,slates).length : 0; return `<button type="button" class="slate-piece ${slate.copyRule ? "copy-slate" : ""}${slateCurseOffReason(slate) ? " curse-limit-item" : ""}${slateMaxActiveOff(slate.id) ? " max-active-limited" : ""} ${judgmentAffected.has(slate.id) || authorityMarked.has(slate.id) ? "judgment-affected" : ""} ${adjacent.has(slate.id) ? "copied-by-neighbor" : ""} ${selectedSlateId===slate.id ? "selected" : ""}" style="--slate-column:${placement.column};--slate-row:${placement.row};--slate-width:${width};--slate-height:${height};--slate-base-width:${baseWidth};--slate-base-height:${baseHeight};--slate-art-width:${baseWidth*72}px;--slate-art-height:${baseHeight*72}px;--slate-rotation:${placement.rotation||0}deg;--slate-flip-x:${flipX};--slate-flip-y:${flipY}${slateArtVars(slate,placement.rotation||0,flipX,flipY)}" data-slate-id="${slate.id}" aria-label="${gameName("slate",slate.name)}: hover for affixes">${slatePieceTiles(slate,offsets,grown)}${slate.icon ? `<img class="slate-piece-art" src="${slate.icon}" alt=""${slatePieceArtMask(slate,grown)}>` : ""}<span>${index+1}</span><strong>${gameName("slate",slate.name)}</strong>${slate.copyRule ? `<em>${neighbors} adjacent</em>` : ""}</button>`; }).join("");
  const parkedPieces=slates.filter((slate)=>parkedSlates[slate.id]&&!equippedSlateIds.has(slate.id)).map((slate)=>{const placement=parkedSlates[slate.id],flipX=placement.flipX||1,flipY=placement.flipY||1,[width,height]=slateSize(slate,placement.rotation,flipX,flipY),[baseWidth,baseHeight]=slateSize(slate,0),offsets=slateOffsets(slate,placement.rotation,flipX,flipY);return `<button type="button" class="slate-piece parked-slate ${slate.copyRule?"copy-slate":""}" style="--park-x:${placement.x}%;--park-y:${placement.y}%;--slate-width:${width};--slate-height:${height};--slate-base-width:${baseWidth};--slate-base-height:${baseHeight};--slate-art-width:${baseWidth*72}px;--slate-art-height:${baseHeight*72}px;--slate-rotation:${placement.rotation||0}deg;--slate-flip-x:${flipX};--slate-flip-y:${flipY}${slateArtVars(slate,placement.rotation||0,flipX,flipY)}" data-slate-id="${slate.id}" aria-label="${gameName("slate",slate.name)}: parked outside the grid; drag onto the grid to equip">${slatePieceTiles(slate,offsets,slateGrownIndexes(slate,placement))}${slate.icon?`<img class="slate-piece-art" src="${slate.icon}" alt=""${slatePieceArtMask(slate,slateGrownIndexes(slate,placement))}>`:""}<strong>${gameName("slate",slate.name)}</strong></button>`;}).join("");
  const selectedForTools=slates.find((slate)=>slate.id===selectedSlateId), selectedPlacement=selectedForTools&&(slatePlacements[selectedForTools.id]||parkedSlates[selectedForTools.id]);
  const quickTools=selectedForTools&&selectedPlacement&&(equippedSlateIds.has(selectedForTools.id)||parkedSlates[selectedForTools.id])?`<div class="slate-quick-tools" style="--tool-x:${slateToolsPosition?.x??8}px;--tool-y:${slateToolsPosition?.y??8}px"><strong>${gameName("slate",selectedForTools.name)}</strong><div><button type="button" data-slate-move="${selectedForTools.id}" title="${t("Move")}">✥</button>${slateTransformRules(selectedForTools).rotate?`<button type="button" data-slate-rotate="${selectedForTools.id}" data-slate-rotate-dir="1" title="${t("Rotate clockwise (D)")}">↻</button><button type="button" data-slate-rotate="${selectedForTools.id}" data-slate-rotate-dir="-1" title="${t("Rotate counter-clockwise (A)")}">↶</button>`:""}${slateTransformRules(selectedForTools).flip?`<button type="button" data-slate-flip="${selectedForTools.id}" data-slate-flip-axis="x" title="${t("Flip horizontal (S)")}">↔</button><button type="button" data-slate-flip="${selectedForTools.id}" data-slate-flip-axis="y" title="${t("Flip vertical (W)")}">↕</button>`:""}<button type="button" data-edit-slate="${selectedForTools.id}" title="${t("Edit affixes")}">✎</button><button type="button" class="danger" data-slate-remove="${selectedForTools.id}" title="${t("Remove")}">×</button></div></div>`:"";
  $("#slate-board").innerHTML = `<div class="slate-board-toolbar slate-board-toolbar-actions">${qolHelpButton("slates")}<button type="button" class="button button-secondary" data-slate-inventory>${t("Inventory")}</button></div><div class="slate-stage"><div class="divinity-board ${slateEditMode ? "editing" : ""}">${cells}${pieces}</div>${parkedPieces}</div>`;
  requestAnimationFrame(centerSlateGridInPanel);
  // A slate's own outline along the outer edge of its grown cells (each tile's exterior sides): the Judgment / authority marking, and
  // the red ring of a slate whose Max Active copy the calculation left out (2026-12-04; the Overview's copy keeps the variables).
  const markExteriorEdges=(selector,prefix,inset,border)=>{ for(const piece of document.querySelectorAll(selector)){
    const tiles=[...piece.querySelectorAll(":scope > i")];
    const position=(tile)=>[Number(tile.style.getPropertyValue("--piece-column")),Number(tile.style.getPropertyValue("--piece-row"))];
    const occupied=new Set(tiles.map((tile)=>position(tile).join(",")));
    for(const tile of tiles){
      const [column,row]=position(tile);
      for(const [side,neighbor] of [["top",[column,row-1]],["right",[column+1,row]],["bottom",[column,row+1]],["left",[column-1,row]]]){
        const exterior=!occupied.has(neighbor.join(","));
        tile.style.setProperty(`--${prefix}-${side}-inset`,exterior?inset:"0px");
        tile.style.setProperty(`--${prefix}-${side}-border`,exterior?border:"0px");
      }
    }
  } };
  markExteriorEdges("#slate-board .slate-piece.judgment-affected","judgment","6px","2px");
  markExteriorEdges("#slate-board .slate-piece.max-active-limited","max-active","0px","3px");
  if(quickTools) $("#slate-board .slate-stage").insertAdjacentHTML("beforeend",quickTools);
  const slate = slates.find((item) => item.id === selectedSlateId) || slates[0];
  const equipped = equippedSlateIds.has(slate.id);
  const copyResolved = slate.copyStatus === "resolved-from-talents-affected-popup";
  const neighbors=slatePlacements[slate.id] ? adjacentSlateIds(slate,slatePlacements,slates) : [];
  $("#slate-inspector").innerHTML = `<h2>${gameName("slate",slate.name)}</h2><p class="muted">Lv.${slate.level} · ${titleCase(slate.rarity)} Divinity Slate${slate.direction ? ` · ${slate.direction}` : ""}</p><div class="slate-edit-actions"><button class="button button-secondary" type="button" data-slate-rotate="${slate.id}" ${!equipped||!slateTransformRules(slate).rotate ? "disabled" : ""}>Rotate 90°</button><button class="button button-secondary" type="button" data-slate-remove="${slate.id}">${equipped ? "Unequip" : "Place slate"}</button></div>${slate.copyRule ? `<div class="copy-warning ${copyResolved ? "resolved" : ""}"><strong>${neighbors.length} adjacent slate${neighbors.length===1?"":"s"}</strong><span>${slate.copyRule}</span></div>` : ""}${slate.authority ? `<div class="slate-authority">${slate.authority}</div>` : ""}${slate.amplifiedPercent ? `<div class="slate-amplified">Displayed effects already include +${slate.amplifiedPercent}%</div>` : ""}<ul class="modifier-list">${(slate.fixed || []).map((effect) => `<li>${gameLineHtml("slate",effect)}</li>`).join("")}${(slate.brands || []).map((effect) => `<li class="brand-effect">${gameLineHtml("slate",effect)}</li>`).join("")}${(slate.copiedTalents || []).map((effect) => `<li class="copied-effect">${gameLineHtml("slate",effect)}</li>`).join("")}</ul>`;
  const selectedBoosted=judgmentAffected.has(slate.id);
  // The link boost after Judgment's Effect Increase Multipliers, as the calc reads it (src/candidate-sources.js judgmentLinkPercent).
  const selectedLinkPercent=judgmentLinkPercentOf(slate.id);
  const selectedJudgment={linked:selectedBoosted,linkPercent:selectedLinkPercent,ownAuthority:Boolean(isActiveJudgment(slate)&&equippedSlateIds.has(slate.id)&&slatePlacements[slate.id])};const selectedAffix=(effect)=>scaleJudgmentAffix(effect,slate.amplifiedPercent||0,judgmentAffixTargetPercent(slate,effect,selectedJudgment));
  const inspectorBonus=$("#slate-inspector .slate-amplified");
  if(inspectorBonus)inspectorBonus.textContent=selectedBoosted?`Judgment · Affix effect +${selectedLinkPercent}%`:"Judgment bonus inactive at this position";
  else if(selectedBoosted)$("#slate-inspector .modifier-list").insertAdjacentHTML("beforebegin",`<div class="slate-amplified">Judgment · Affix effect +${selectedLinkPercent}%</div>`);
  $("#slate-inspector .modifier-list").innerHTML=`${(slate.fixed||[]).map((effect)=>`<li>${escapeHtml(selectedAffix(effect))}</li>`).join("")}${(slate.brands||[]).map((effect)=>`<li class="brand-effect">${escapeHtml(selectedAffix(effect))}</li>`).join("")}${(slate.copiedTalents||[]).map((effect)=>`<li class="copied-effect">${gameLineHtml("slate",effect)}</li>`).join("")}`;
  const unresolved = slates.filter((item) => equippedSlateIds.has(item.id) && item.copyStatus === "adjacency-needs-confirmation");
  $("#slate-audit-status").textContent = unresolved.length ? `${unresolved.length} copy links unresolved` : "All links resolved";
  $("#slate-audit-status").classList.toggle("warning", unresolved.length > 0);
  const impact = currentTalentSlateImpact();
  const changedSlateEffects = Object.entries(impact.slateDelta).filter(([,value]) => value !== 0);
  $("#slate-audit").innerHTML = `<div class="candidate-effect-summary"><article><span>${t("Candidate damage multiplier")}</span><strong>×${impact.factors.damageMultiplier}</strong></article><article><span>${t("Base Ignite factor")}</span><strong>×${impact.factors.baseIgniteFactor}</strong></article><article><span>${t("Disintegrate scaling")}</span><strong>+${impact.disintegrate.additionalIgniteDamagePercent}%</strong></article></div>${changedSlateEffects.length ? `<div class="candidate-delta-list">${changedSlateEffects.map(([key,value]) => `<span>${effectLabel(key)} <strong>${formatEffect(key,value)}</strong></span>`).join("")}</div>` : `<p class="muted">${t("Equipped slates match the captured baseline.")}</p>`}<div class="audit-grid">${slates.filter((item) => equippedSlateIds.has(item.id)).map((item) => `<div class="audit-row"><span><strong>${gameName("slate",item.name)}</strong><small>Lv.${item.level}${item.amplifiedPercent ? ` · displayed +${item.amplifiedPercent}% effect` : " · native values"}</small></span><span>${item.copyRule ? (item.copiedTalents ? `${item.copiedTalents.length} copied effects confirmed` : "Copy pending") : `${(item.fixed || []).length + (item.brands || []).length} captured effects`}</span></div>`).join("")}</div>`;
}

const skillRoleLabels = { main: "Main damage", empower: "Empower", elixir: "Elixir", curse: "Curse", aura: "Precise aura" };
const skillStatLabel = (key) => key.replace(/Percent$/, "").replace(/([A-Z])/g, " $1").replace(/^./, (character) => character.toUpperCase());
const skillStatValue = (key, value) => {
  if (Array.isArray(value)) return `${value[0]}–${value[1]}`;
  if (key.endsWith("Percent")) return `${value}%`;
  if (key.endsWith("Seconds")) return `${value} s`;
  return value;
};

// Item-granted supports ("Main Skill is supported by Lv. N X"; src/support-slot-transfer.js itemGrantedSupports) take none of the
// skill's 5 sockets in game (user report 2026-10-27, Magmaskull). They are not shown on the skill bar (user 2026-10-27: the row stays
// a normal skill row); the skill's hover tooltip and the inspector list them, one compact row each: icon, "Lv.N <Support>", item, status badge.
function grantedSupportsListHtml(setup){
  const granted=itemGrantedSupports(setup);
  if(!granted.length)return "";
  const planner=currentPlanner();
  return `<div class="granted-supports-list"><h4>${t("Granted supports · no socket")}</h4>${granted.map((support)=>{
    const coverage=classifySkillCoverage(planner,{skillName:setup.name,supportName:support.name,installed:true,enabled:setup.enabled!==false&&support.enabled!==false});
    return `<div class="granted-support-entry">${artwork(tliArt.supports[support.name],support.name,"lane-support-art")}<b class="granted-support-name">${skillLevelLabel({baseLevel:escapeHtml(String(support.baseLevel??support.level)),addedLevels:support.addedLevels})} ${gameName("support",support.name)}</b><em class="granted-support-item" title="${escapeHtml(t("From {source}", { source: support.grantSource?displayGameText("item",support.grantSource):t("an item") }))}">${support.grantSource?gameName("item",support.grantSource):escapeHtml(t("an item"))}</em>${coverageBadge(coverage.status,coverage.reason?`${coverage.status}: ${coverage.reason}`:"")}</div>`;
  }).join("")}</div>`;
}

// Module skill affixes (Programs / Protocols / the Ultimate module's Aura Overwrites and Source Codes; src/module-protocols.js,
// 2026-10-28). The skill selector edits up to 3 slots (the Ultimate module item's count; the others carry 1 or 2), each a select of
// the game's rollable rows, no duplicates; values are fixed in the game, so there is no roll. The module's hover tooltip lists the
// picks as orange-diamond lines, as the game does, each with its calculation badge (planner.moduleProtocols).
function savedSelectorModuleAffixes(setup,name){
  if(!setup||!isModuleSkillName(name)||setup.name!==name)return [];
  return (plannerState.skills.moduleProtocols?.[setupStateKey(setup)]||[]).map((entry)=>entry?.id??null);
}
function storeModuleAffixes(replacedKey,setupKey,skillName){
  const map={...(plannerState.skills.moduleProtocols||{})};
  if(replacedKey)delete map[replacedKey];
  if(setupKey){ if(isModuleSkillName(skillName)&&selectorModuleAffixes.some(Boolean))map[setupKey]=selectorModuleAffixes.map((id)=>id?{id}:null); else delete map[setupKey]; }
  const normalized=normalizeModuleProtocols(map);
  if(normalized)plannerState.skills.moduleProtocols=normalized; else delete plannerState.skills.moduleProtocols;
}
function moduleAffixEditorHtml(entry){
  if(selectorKind!=="skill"||!isModuleSkillName(entry?.name))return "";
  const options=moduleAffixOptions();
  const groups=[["Program","Programs"],["Protocol","Protocols"],["Aura Overwrite","Aura Overwrites · Ultimate module"],["Source Code","Source Codes · Ultimate module"]];
  const slots=Array.from({length:MODULE_AFFIX_SLOT_COUNT},(_,index)=>selectorModuleAffixes[index]??null);
  return `<section class="special-support-config module-affix-config"><div class="special-affix-block"><div class="special-support-heading"><strong>${t("Protocols")}</strong><span>${slots.filter(Boolean).length}/${MODULE_AFFIX_SLOT_COUNT}</span></div>${slots.map((id,index)=>{
    const record=id?moduleAffixById(id):null;
    const taken=new Set(slots.filter((other,otherIndex)=>other&&otherIndex!==index).map((other)=>moduleAffixById(other)?.affix));
    return `<label class="activation-roll-kind module-affix-slot"><span>Affix ${index+1}</span><select data-module-affix-slot="${index}"><option value="">${t("None")}</option>${groups.map(([family,label])=>`<optgroup label="${escapeHtml(label)}">${options.filter((option)=>option.family===family).map((option)=>`<option value="${option.id}" ${option.id===id?"selected":""} ${taken.has(option.affix)?"disabled":""}>${gameName("affix",option.name)}</option>`).join("")}</optgroup>`).join("")}</select></label>${record?`<p class="module-affix-text">${record.text.map(escapeHtml).join("<br>")}</p>`:""}`;
  }).join("")}</div></section>`;
}
function moduleAffixTooltipHtml(setup){
  if(!setup||!isModuleSkillName(setup.name))return "";
  const resolved=(currentPlanner().moduleProtocols||[]).find((entry)=>entry.setupKey===setupStateKey(setup));
  const affixes=resolved?.affixes||(plannerState.skills.moduleProtocols?.[setupStateKey(setup)]||[]).map((entry)=>entry&&moduleAffixById(entry.id)).filter(Boolean);
  if(!affixes.length)return "";
  return `<div class="module-affix-lines">${affixes.map((affix)=>`<div class="module-affix-line"><span class="module-affix-name">${gameName("affix",affix.name)}</span>${affix.status?coverageBadge(affix.status,affix.reason?`${affix.status}: ${affix.reason}`:""):""}<small>${affix.text.map(escapeHtml).join("<br>")}</small></div>`).join("")}</div>`;
}

function renderSkills() {
  const planner = currentPlanner();
  const activation = planner.activation;
  const { profile, setups, energy, allocation, activeNames } = activation;
  const boardGranted = (setup) => Boolean(setup?.traitGranted || setup?.itemGranted);
  const activeIndexes = setups.map((setup,index) => setup.enabled && !boardGranted(setup) ? index : -1).filter((index) => index >= 0);
  if (!setups[selectedSkillIndex]?.enabled || boardGranted(setups[selectedSkillIndex])) selectedSkillIndex = activeIndexes[0] ?? 0;
  const selected = setups[selectedSkillIndex]?.enabled && !boardGranted(setups[selectedSkillIndex]) ? setups[selectedSkillIndex] : null;
  const auraLedger = planner.aura;
  const observedReservation = selenaCompleteSkillLoadoutSs13.observedReservation;
  const displayedAuraLedger = auraLedger.planned || auraLedger;
  const maximumMana = observedReservation.mana.maximum;
  const maximumLife = observedReservation.life.maximum;
  const sealedMana = maximumMana * displayedAuraLedger.manaReservedPercent / 100;
  const sealedLife = maximumLife * displayedAuraLedger.lifeReservedPercent / 100;
  const manaDemandPercent = displayedAuraLedger.manaDemandPercent ?? displayedAuraLedger.manaReservedPercent;
  const lifeDemandPercent = displayedAuraLedger.lifeDemandPercent ?? displayedAuraLedger.lifeReservedPercent;
  const manaOverCapacity = manaDemandPercent >= 100;
  const lifeOverCapacity = lifeDemandPercent >= 100;
  const reservationInvalid = manaOverCapacity || lifeOverCapacity;
  const reservationSummary = $("#aura-reservation-summary");
  reservationSummary.hidden = activeSkillBoardTab !== "auras";
  reservationSummary.classList.toggle("over-capacity", reservationInvalid);
  reservationSummary.classList.toggle("mana-over-capacity", manaOverCapacity);
  reservationSummary.classList.toggle("life-over-capacity", lifeOverCapacity);
  $("#aura-sealed-mana").textContent = `${format(sealedMana)} / ${format(maximumMana)}`;
  $("#aura-mana-percent").textContent = `${format(displayedAuraLedger.manaReservedPercent)}% sealed${manaOverCapacity ? ` · ${format(manaDemandPercent)}% requested before cap` : ` · ${format(Math.max(0, maximumMana - sealedMana))} usable`}`;
  $("#aura-mana-meter").style.width = `${Math.min(100, displayedAuraLedger.manaReservedPercent)}%`;
  $("#aura-sealed-life").textContent = `${format(sealedLife)} / ${format(maximumLife)}`;
  $("#aura-life-percent").textContent = `${format(displayedAuraLedger.lifeReservedPercent)}% sealed${lifeOverCapacity ? ` · ${format(lifeDemandPercent)}% requested before cap` : ` · ${format(Math.max(0, maximumLife - sealedLife))} usable`}`;
  $("#aura-life-meter").style.width = `${Math.min(100, displayedAuraLedger.lifeReservedPercent)}%`;
  const reservationStatus = $("#aura-reservation-status");
  reservationStatus.hidden = !reservationInvalid;
  reservationStatus.innerHTML = reservationInvalid
    ? `<strong>${t("Aura reservation over capacity")}</strong><span>${[manaOverCapacity ? "Mana reservation reaches 100%" : "", lifeOverCapacity ? "Life reservation reaches 100%" : ""].filter(Boolean).join(" · ")}. Every Aura is still counted in the calculation.</span>`
    : "";
  $("#energy-total").textContent = `${allocation.knownAllocated}/${energy.available}`;
  $("#energy-meter").style.setProperty("--energy-ratio", `${Math.min(100, allocation.knownAllocated / energy.available * 100)}%`);
  $("#energy-source-list").innerHTML = `${energy.sources.map((source) => `<div class="energy-source ${source.enabled ? "" : "disabled"}"><span>${gameName("skill",source.name)}</span><strong>${source.enabled ? "+" : "−"}${source.value}</strong></div>`).join("")}<div class="energy-source"><span>${t("Other captured character sources")}</span><strong>+${profile.nonEquipmentEnergy}</strong></div>`;
  $("#energy-allocation").innerHTML = allocation.allocations.map((entry) => `<div class="energy-allocation-row"><span>${gameName("skill",entry.name)}<small>${setups[entry.index].enabledSupportSlots} support slots</small></span><strong class="energy-${entry.status}">${entry.cost ?? "?"} · ${entry.status === "insufficient-energy" ? "insufficient Energy · counted" : entry.status === "uncaptured" ? "cost unknown · counted" : entry.status}</strong></div>`).join("");
  const activationChanged = setups.some((setup) => setup.supports.some((support) => !support.enabled)) || allocation.knownAllocated !== profile.observedUsed || allocation.allocations.some((entry) => entry.status !== "active");
  $("#mana-reserved").textContent = `${format(activationChanged ? auraLedger.manaReservedPercent : 100 - observedReservation.mana.unsealedPercent)}%`;
  $("#mana-remaining").textContent = activationChanged ? `${format(auraLedger.manaRemainingPercent)}% modeled unsealed` : `${observedReservation.mana.unsealed}/${observedReservation.mana.maximum} unsealed · ${observedReservation.mana.unsealedPercent}%`;
  $("#life-reserved").textContent = `${format(activationChanged ? auraLedger.lifeReservedPercent : 100 - observedReservation.life.unsealedPercent)}%`;
  $("#life-remaining").textContent = activationChanged ? `${format(auraLedger.lifeRemainingPercent)}% modeled unsealed` : `${observedReservation.life.unsealed}/${observedReservation.life.maximum} unsealed · ${observedReservation.life.unsealedPercent}%`;
  $("#reservation-model-status").textContent = `Model: ${format(auraLedger.manaReservedPercent)}% Mana · ${format(auraLedger.lifeReservedPercent)}% Life`;
  $("#aura-ledger").innerHTML = auraLedger.entries.map((entry) => `<article class="aura-ledger-card"><div><small>${entry.reservation.resource} reservation</small><h3>${gameName("skill",entry.name)}</h3></div><strong>${format(entry.reservation.reservedPercent)}%</strong>${entry.reservation.uncappedReservedPercent > 99.99 ? `<small>${format(entry.reservation.uncappedReservedPercent)}% requested before cap</small>` : ""}<dl><div><dt>${t("Base seal")}</dt><dd>${entry.reservation.baseSealedPercent}%</dd></div><div><dt>${t("Installed supports")}</dt><dd>${entry.reservation.supportMultiplierPercents ? entry.reservation.supportMultiplierPercents.map((percent) => `${percent}%`).join(" × ") : `${entry.reservation.installedSupportCount} × ${entry.reservation.fixedSupportMultiplierPercent}%`}</dd></div><div><dt>${t("Normal compensation")}</dt><dd>+${entry.reservation.totalCompensationPercent}%</dd></div>${entry.reservation.additionalCompensationPercents.length ? `<div><dt>${t("Additional penalties")}</dt><dd>${entry.reservation.additionalCompensationPercents.map((value) => `${value}%`).join(" × ")}</dd></div>` : ""}<div><dt>${t("Aura Effect")}</dt><dd>+${entry.auraEffectPercent}%</dd></div></dl></article>`).join("");
  const setupCount = document.querySelector("#skill-setup-count"); if (setupCount) setupCount.textContent = activeIndexes.length; // no longer shown since the tabbed layout (user, 2026-10-29)
  const groups = [
    ["Damage & empower", ["main", "empower"]],
    ["Utility & curses", ["elixir", "curse"]],
    ["Precise auras", ["aura"]]
  ];
  const boardSetups = skillBoardRows(setups,plannerState.skills.boardSlots,activeSkillBoardTab,{traitGrants:true});
  const supportSlots = (setup) => supportSlotsForSetup(setup,plannerState.skills.supportOrder[setupStateKey(setup)],{traitGrants:true});
  const slotEnergy = (setup) => energyCostForSupportPositions(setup.role, setup.occupiedSupportSlots || supportSlots(setup).map(Boolean), profile);
  const dynamicEnergyUsed = setups.filter((setup)=>setup.enabled).reduce((sum,setup)=>sum+slotEnergy(setup),0);
  $("#energy-total").textContent = `${dynamicEnergyUsed}/${energy.available}`; $("#energy-meter").style.setProperty("--energy-ratio", `${Math.min(100,dynamicEnergyUsed/energy.available*100)}%`);
  $("#energy-meter").closest(".energy-panel").classList.toggle("overused",dynamicEnergyUsed>energy.available);
  const boardRows = Array.from({length:activeSkillBoardTab === "auras" ? 4 : 5}, (_,row) => boardSetups[row] || null);
  $("#skill-groups").innerHTML = boardRows.map((skill,row) => {
    const supports = skill ? supportSlots(skill) : [];
    return `<article class="catalogue-skill-row${boardGranted(skill)?" trait-granted-row":""}${skill?.slotInactive?" curse-limit-row":""}${activeSkillBoardTab!=="auras"&&curseSkillOverLimit(skill?.name)?" curse-limit-row":""}" data-skill-board-row="${row}"><button type="button" class="skill-primary-socket ${skill ? "" : "empty-skill-slot"}${boardGranted(skill)?" trait-granted-socket":""}" ${boardGranted(skill)?"":'data-open-catalog="skill"'} data-selector-row="${row}" ${skill?`data-skill-tooltip="${escapeHtml(skill.name)}"`:""} ${skill?"":`title="${t("Select skill")}"`} aria-label="${skill?.traitGranted ? `${gameName("skill",skill.name)}, granted by ${gameName("trait",skill.traitGranted.trait)}` : skill?.itemGranted ? `${gameName("skill",skill.name)}, from ${gameName("item",skill.itemGranted.item)}` : skill ? `Replace ${gameName("skill",skill.name)}` : `Select ${activeSkillBoardTab === "auras" ? "Aura" : "Active"} ${row+1}`}">${skill ? artwork(tliArt.skills[skill.name],skill.name,"skill-glyph") : "−"}</button><div class="skill-row-name" ${skill?`data-skill-tooltip="${escapeHtml(skill.name)}"`:""}>${activeSkillBoardTab!=="auras"&&curseSkillOverLimit(skill?.name)?curseOffBadge(curseLimitState()?.warning):""}${skill?.slotInactive?`<em class="curse-off-badge" title="${escapeHtml(skill.slotInactive)}" aria-label="${escapeHtml(skill.slotInactive)}">INACTIVE</em>`:""}<strong>${skill ? gameName("skill",skill.name) : `${activeSkillBoardTab === "auras" ? "Aura" : "Active"} ${row+1}`}</strong>${skill ? `<small>Lv.${skill.effectiveLevel}</small>` : ""}</div><div class="skill-support-sockets">${Array.from({length:5},(_,slot) => { const support=supports[slot]; return `<button type="button" class="skill-support-socket ${support?"":"empty-support-socket"}${support?.traitGranted?" trait-granted-socket":""}" ${support?.traitGranted?"":'data-open-catalog="support"'} data-selector-row="${row}" data-selector-support-slot="${slot}" ${support?`data-support-tooltip="${escapeHtml(support.name)}" data-parent-skill="${escapeHtml(skill?.name||"")}"`:""} ${skill ? "" : "disabled"} title="${support?.traitGranted?`Granted by ${gameName("trait",support.traitGranted.trait)}`:support?"Drag to move · right-click while dragging to duplicate":"Add support"}" aria-label="${support ? `Replace ${gameName("support",support.name)}` : `Add support ${slot+1} to ${gameName("skill",skill?.name||"empty skill")}`}">${support ? artwork(tliArt.supports[support.name],support.name,"lane-support-art") : ""}</button>`; }).join("")}</div><strong class="skill-row-energy">${skill ? slotEnergy(skill) : "−"}</strong></article>`;
  }).join("");
  document.querySelectorAll("#skill-groups .skill-row-name small").forEach((label,index) => {
    const skill = boardRows.filter(Boolean)[index];
    // No item names on the row (user 2026-10-27): an item-granted Main Skill's item is in its hover tooltip.
    if (skill) label.innerHTML = skillLevelLabel(skill)+(skill.traitGranted?` · ${escapeHtml(skill.traitGranted.replaces?`replaces ${skill.traitGranted.replaces}`:"trait skill")}`:"");
  });

  if (!selected) {
    $("#skill-inspector").innerHTML = `<div class="comparison-empty"><strong>${t("Select an active skill")}</strong><span>${t("Its level and supports will appear here.")}</span></div>`;
    $("#support-heading").textContent = "Selected skill supports"; $("#support-count").textContent = "0/0";
    $("#support-grid").innerHTML = `<div class="comparison-empty"><strong>${t("No support slots available")}</strong><span>${t("Add an active skill first.")}</span></div>`;
    $("#skill-comparison").innerHTML = ""; return;
  }
  const damageProgression = leveledSkillDamage(selected);
  const values = [...Object.entries(selected.observed || selected.databaseLevel20 || {}), ...(damageProgression.additionalPercent !== null ? [["additionalDamageFromLevelsPercent", damageProgression.additionalPercent]] : []), ...damageProgression.ranges.map(({key,leveled})=>[`levelScaled${key[0].toUpperCase()}${key.slice(1)}`,leveled])];
  $("#skill-inspector").innerHTML = `<div class="skill-title">${artwork(tliArt.skills[selected.name], selected.name, "large-skill-glyph")}<div><small>${skillRoleLabels[selected.role]}</small><h2>${gameName("skill",selected.name)}</h2></div></div><button class="button button-secondary remove-skill-button" type="button" data-remove-skill="${escapeHtml(selected.name)}">${t("Remove skill")}</button><div class="skill-edit-controls"><label><span>${t("Base level")}</span><input type="number" min="1" max="40" data-skill-level="baseLevel" data-skill-name="${selected.name}" value="${selected.baseLevel}"></label><label><span>${t("Added levels")}</span><input type="number" min="0" max="30" data-skill-level="addedLevels" data-skill-name="${selected.name}" value="${selected.addedLevels}"></label><div><button class="button button-secondary" type="button" data-skill-priority="up" data-skill-name="${selected.name}" ${selectedSkillIndex === 0 ? "disabled" : ""}>${t("Move earlier")}</button><button class="button button-secondary" type="button" data-skill-priority="down" data-skill-name="${selected.name}" ${selectedSkillIndex === setups.length - 1 ? "disabled" : ""}>${t("Move later")}</button></div></div><div class="effective-level"><span>${t("Effective level")}</span><strong>${selected.effectiveLevel}</strong><small>Base ${selected.baseLevel} + ${selected.addedLevels}</small></div><dl class="effect-list skill-values">${values.map(([key,value]) => `<div><dt>${skillStatLabel(key)}</dt><dd>${skillStatValue(key,value)}</dd></div>`).join("")}</dl><p class="skill-source-note">Support affix values follow the game's level tables where available. Damage estimates remain anchored to the captured support baseline; Scorching Beam level damage above 20 is modeled separately.</p>`;
  const levelContributions = selected.levelBonusSources || [];
  const levelIsManual = plannerState.skills.skillLevels[setupStateKey(selected)]?.manualAddedLevels;
  const levelRows = levelContributions.length
    ? levelContributions.map(({name,text,levels})=>`<div><dt>${gameName("name",name)}<small>${gameLineHtml("affix",text || "")}</small></dt><dd>${levels > 0 ? "+" : ""}${levels}</dd></div>`).join("")
    : `<div><dt>${t("No equipped level bonuses")}</dt><dd>+0</dd></div>`;
  $("#skill-inspector .effective-level").insertAdjacentHTML("afterend",`<div class="skill-level-sources"><strong>${t("Added level sources")}</strong>${levelIsManual ? `<p>Manually set to +${selected.addedLevels}; equipped sources are listed below.</p>` : ""}<dl>${levelRows}</dl></div>`);
  // Item-granted supports: listed here, not as support cards (they take no socket; user 2026-10-27).
  const grantedList = grantedSupportsListHtml(selected);
  if (grantedList) $("#skill-inspector .skill-level-sources").insertAdjacentHTML("afterend", grantedList);
  $("#support-heading").textContent = `${displayGameText("skill",selected.name)} supports`;
  const socketedSupports = selected.supports.filter((support) => !support.granted || support.traitGranted);
  $("#support-count").textContent = `${socketedSupports.filter((support) => support.enabled).length}/${socketedSupports.length} enabled`;
  $("#support-grid").innerHTML = `${socketedSupports.length ? socketedSupports.map((support,index) => {
    const calibrated = selected.name === "Scorching Beam" && ["Additional Ignite", "Control Spell", "Guard", "Refracted Prism"].includes(support.name);
    const supportCoverage = classifySkillCoverage(currentPlanner(), { skillName: selected.name, supportName: support.name, enabled: selected.enabled !== false && support.enabled !== false }), supportCoverageText = `${supportCoverage.status}${supportCoverage.reason ? `: ${supportCoverage.reason}` : ""}`;
    const key = supportStateKey(setupStateKey(selected), support.name);
    const catalog=refdataSupportCatalogSs13.find((entry)=>entry.name===support.name);
    const display=catalog?supportDisplaySs13(catalog,support.effectiveLevel||support.level):null;
    return `<article class="support-card ${support.enabled ? "" : "disabled"}${support.incompatible ? " incompatible" : ""}"><div><span>${index + 1}</span><label>Level <input type="number" min="1" max="40" data-support-level="${escapeHtml(key)}" value="${support.level}">${support.addedLevels ? `<small>${skillLevelLabel(support)}</small>` : ""}</label></div><div class="support-title">${artwork(tliArt.supports[support.name], support.name, "support-art")}<h3>${gameName("support",support.name)}</h3></div>${support.manaCostMultiplierPercent !== 100 ? `<p class="support-cost">${support.manaCostMultiplierPercent}% mana multiplier</p>` : ""}<ul>${(display?.effects||support.displayEffects||support.effects).map((effect) => `<li>${gameLineHtml("support",effect)}</li>`).join("")}${(support.specialConfig?supportTierDisplayLines(support.name,support.specialConfig)||[]:[]).map((line) => `<li class="support-tier-item">${supportTierLineHtml(line,(text)=>gameLineHtml("support",text))}</li>`).join("")}</ul><label class="support-toggle"><span title="${escapeHtml(supportCoverageText)}">${support.custom && !support.incompatible ? "Custom effect: audit only" : escapeHtml(supportCoverageText)}${calibrated ? "; capture comparison below" : ""}</span><input type="checkbox" data-support-enabled="${escapeHtml(support.name)}" data-support-setup="${selected.name}" ${(support.incompatible ? support.savedEnabled !== false : support.enabled) ? "checked" : ""}${support.incompatible ? ` disabled title="${escapeHtml(supportCoverageText)}"` : ""}></label>${support.custom ? `<button class="remove-custom-support" type="button" data-remove-support="${escapeHtml(support.name)}" data-support-setup="${selected.name}">${t("Remove custom support")}</button>` : ""}</article>`;
  }).join("") : `<p class="muted">${t("No linked supports captured.")}</p>`}<article class="support-card add-support-card"><h3>${t("Add custom support")}</h3><label><span>${t("Name")}</span><input type="text" data-custom-support-name placeholder="${t("Support name")}"></label><label><span>${t("Level")}</span><input type="number" min="1" max="40" value="20" data-custom-support-level></label><label><span>${t("Mana multiplier %")}</span><input type="number" min="1" value="100" data-custom-support-mana></label><label><span>${t("Effects")}</span><textarea rows="4" data-custom-support-effects placeholder="${t("One effect per line")}"></textarea></label><button class="button" type="button" data-add-support="${selected.name}" ${selected.enabledSupportSlots >= 5 ? "disabled" : ""}>${t("Add support")}</button><small>${t("Custom text is preserved in the share code; Energy is calculated immediately.")}</small></article>`;
  const prediction = currentPlanner().townSupportPrediction;
  const disabled = selected.supports.filter((support) => !support.enabled && !support.custom);
  const baselineLevels = { "Refracted Prism": 30, Guard: 25, "Control Spell": 30, "Additional Ignite": 30 };
  const usesCapturedLevels = selected.supports.every((support) => baselineLevels[support.name] === undefined || support.level === baselineLevels[support.name]);
  const observation = selected.name === "Scorching Beam" && usesCapturedLevels ? findSupportValidation(disabled.map((support) => support.name)) : null;
  $("#skill-comparison").innerHTML = selected.name === "Scorching Beam" ? `<p class="comparison-warning">Town support-only estimate: holds gear, talents, auras, and skill level at the captured baseline. Combat estimates are shown in Character. Recorded values use the full-precision, zone-reset single-support series.</p><div class="comparison-grid"><div><span>${t("Predicted Spell DPS")}</span><strong>${format(prediction.spellDps)}</strong>${observation ? `<small>Recorded ${format(observation.spellDps)} · error ${format((prediction.spellDps / observation.spellDps - 1) * 100)}%</small>` : ""}</div><div><span>${t("Predicted Ignite DPS")}</span><strong>${format(prediction.igniteDps)}</strong>${observation ? `<small>Recorded ${format(observation.igniteDps)} · error ${format((prediction.igniteDps / observation.igniteDps - 1) * 100)}%</small>` : ""}</div></div>` : "";
}

function selectorEntries() {
  // A Minion's own skills (Blazing Dance, Overpower, Firebird, …) belong to its summon, not the player: never offered on any
  // tab (src/minion-skill-owners.js; game stone tag "Minion Skill").
  if (selectorKind === "skill") return boardSkillChoices(refdataSkillCatalogSs13, { tab: activeSkillBoardTab, heroId: plannerState.hero.selectedHeroId });
  if (selectorKind === "hero-support") return heroTraitSupportOptions();
  const setup = selectorTargetSetup();
  if (!setup) return refdataSupportCatalogSs13;
  const skillTags = refdataSkillCatalogSs13.find((entry) => entry.name === setup.name)?.tags || [];
  return refdataSupportCatalogSs13.filter((entry) => {
    if (selectorKind === "support" && !supportFitsSlot(entry,selectorTargetSupportSlot)) return false;
    // A family target ("Modularization", "Synthetic Troop") is decided by the game filter (src/support-compatibility.js).
    if (entry.exclusiveFor) return exclusiveSupportFits(entry,refdataSkillCatalogSs13.find((skill)=>skill.name===setup.name)||(setup.itemGranted?setup:{name:setup.name}),setup.supports);
    if (setup.role === "aura") {
      // The game's tag filter decides when the aura and the support both have a stone record (src/support-compatibility.js).
      // A Spirit Magus summon reads its Minion skills' tags too (src/support-compatibility.js supportFilterTagIds; Blind from their Hit).
      if (gameRuleDecides(entry, refdataSkillCatalogSs13.find((skill)=>skill.name===setup.name))) return supportCanSupportSkill(entry,refdataSkillCatalogSs13.find((skill)=>skill.name===setup.name),setup.supports);
      if(skillTags.includes("Focus") && !entry.passiveOnly && supportCanSupportSkill(entry,refdataSkillCatalogSs13.find((skill)=>skill.name===setup.name),setup.supports)) return true;
      const description=(entry.effects||[]).join(" ").toLowerCase();
      const supportsPassive=/supports passive skill/.test(description);
      const supportsAura=/supports aura skills?/.test(description);
      const supportsArea=/supports area skills?\./.test(description)&&skillTags.includes("Area");
      if(supportsPassive||supportsAura||supportsArea)return true;
      return entry.passiveOnly&&entry.tags.some((tag)=>tag!=="Support"&&skillTags.includes(tag));
    }
    // An item-granted Main Skill (True Flame Immolation, Barrier Burst) is not in the catalog: its setup carries the stone's tags.
    return !entry.passiveOnly && supportCanSupportSkill(entry,refdataSkillCatalogSs13.find((skill)=>skill.name===setup.name)||(setup.itemGranted?setup:undefined),setup.supports);
  });
}

function renderHeroSelector(){
  // A hero's number is its trait's place among that hero's traits in catalog order (the game's order: Bing 2 = Creative Genius),
  // so "bing 2" and "bing2" both find it.
  const query=heroSelectorQuery.trim().toLowerCase().replace(/\s+/g," ");
  const heroNumber=(hero)=>heroCatalogSs13.filter((other)=>other.name===hero.name).indexOf(hero)+1;
  const loadoutMatches=(hero)=>{ const n=heroNumber(hero); return `${hero.name} ${hero.trait} ${displayGameText("hero",hero.name)} ${displayGameText("trait",hero.trait)}|${hero.name} ${n}|${hero.name}${n}`.toLowerCase().includes(query); };
  // One group card per hero (catalog order), its loadouts as tiles side by side (user design 2026-12-04): a hero-name match keeps the
  // whole group, otherwise only the matching loadouts stay, and a group with none is left out.
  const groups=[];
  for(const hero of heroCatalogSs13){ const group=groups.find((entry)=>entry.name===hero.name); if(group) group.loadouts.push(hero); else groups.push({name:hero.name,loadouts:[hero]}); }
  const selectedId=plannerState.hero.selectedHeroId;
  const markup=groups.map((group)=>{
    const nameMatch=!query||`${group.name} ${displayGameText("hero",group.name)}`.toLowerCase().includes(query);
    const loadouts=nameMatch?group.loadouts:group.loadouts.filter(loadoutMatches);
    if(!loadouts.length) return "";
    const current=group.loadouts.some((hero)=>hero.id===selectedId);
    const tiles=loadouts.map((hero)=>{ const selected=selectedId===hero.id;
      return `<button type="button" class="hero-loadout-tile${selected?" selected":""}" data-select-hero="${hero.id}" aria-pressed="${selected}" aria-label="${gameName("hero",hero.name)} – ${gameName("trait",hero.trait)}">${hero.image?`<img src="${hero.image}" alt="">`:`<span class="hero-card-fallback" aria-hidden="true">${escapeHtml(hero.name.slice(0,2).toUpperCase())}</span>`}<small>${gameName("trait",hero.trait)}</small></button>`; }).join("");
    return `<section class="hero-select-group${current?" current":""}" role="group" aria-label="${gameName("hero",group.name)}"><h3 class="hero-select-group-name">${gameName("hero",group.name)}</h3><div class="hero-select-loadouts">${tiles}</div></section>`;
  }).join("");
  $("#hero-selector-grid").innerHTML=markup || '<p class="hero-selector-empty">No heroes match that search.</p>';
}
function selectorBoardSetups(traitGrants=false) { return skillBoardRows(currentEditedSetups(),plannerState.skills.boardSlots,activeSkillBoardTab,{traitGrants}); }
function auraFamilyName(name) { return String(name || "").replace(/^Precise:\s*/i, "").trim().toLowerCase(); }
// The skill board's picker (#skill-selector) for one board row (a skill, or one of its support sockets). Used by the board's
// sockets (data-open-catalog) and the sidebar's empty Main skill box (row 0 of the Active skills).
function openCatalogSelector(kind, row, supportSlot = null) {
  selectorKind = kind; selectorTargetRow = row; selectorTargetSupportSlot = supportSlot;
  const board = selectorBoardSetups(selectorKind === "support");
  const target = board[selectorTargetRow]; if (target) selectedSkillIndex = currentEditedSetups().findIndex((setup) => setupStateKey(setup) === setupStateKey(target));
  selectorTargetSetupName = target ? setupStateKey(target) : null;
  selectorQuery = ""; selectorChoiceIndex = -1; selectorLevel = 20; selectorSpecialConfig = null; selectorModuleAffixes = []; supportCrafterFor = null;
  if (selectorKind === "skill" && target) {
    selectorChoiceIndex = selectorEntries().findIndex((entry) => entry.name === target.name);
    selectorModuleAffixes = savedSelectorModuleAffixes(target, target.name);
    // The selector edits the saved base level; "+N level" sources are added on top by the planner.
    selectorLevel = selectorBaseLevel(target);
  } else if (selectorKind === "support" && target && selectorTargetSupportSlot !== null) {
    const enabled = userInstalledSupports(target);
    const byName = new Map(enabled.map((support) => [support.name, support]));
    const slots = Array.from({ length: 5 }, () => null);
    (plannerState.skills.supportOrder[setupStateKey(target)] || []).slice(0, 5).forEach((name, index) => { slots[index] = byName.get(name) || null; byName.delete(name); });
    for (const support of byName.values()) { const index = slots.indexOf(null); if (index >= 0) slots[index] = support; }
    const installed = slots[selectorTargetSupportSlot];
    if (installed) {
      selectorChoiceIndex = selectorEntries().findIndex((entry) => entry.name === installed.name);
      selectorLevel = installed.level;
      selectorSpecialConfig = { ...defaultConfigurableSupportConfig(installed.name, installed.effects), ...(normalizeProgressionSupportConfig(installed.name, installed.specialConfig) || {}) };
    }
  }
  $("#skill-selector-search").value = ""; renderSkillSelector(); $("#skill-selector").showModal(); if (!(supportCrafterFor && focusPanelSearch($("#skill-selector-detail")))) $("#skill-selector-search").focus();
}
function selectorTargetSetup() { const board=selectorBoardSetups(selectorKind==="support"); return (selectorTargetSetupName&&board.find((setup)=>setupStateKey(setup)===selectorTargetSetupName))||board[selectorTargetRow]||null; }
function selectorTargetSupport() {
  if(selectorKind==="hero-support"){
    const name=plannerState.hero.heroTraitSupports?.[activeHeroTraitSupportId]||"";
    const entry=refdataSupportCatalogSs13.find((support)=>support.name===name);
    return entry?{...entry,level:plannerState.hero.heroTraitSupportLevels?.[activeHeroTraitSupportId]||entry.level||20,specialConfig:plannerState.hero.heroTraitSupportConfigs?.[activeHeroTraitSupportId]}:null;
  }
  const setup=selectorTargetSetup();
  if(!setup||selectorTargetSupportSlot===null)return null;
  const enabled=userInstalledSupports(setup);
  const byName=new Map(enabled.map((support)=>[support.name,support]));
  const slots=Array.from({length:5},()=>null);
  const setupKey=setupStateKey(setup), hasExplicitOrder=Object.hasOwn(plannerState.skills.supportOrder,setupKey);
  (plannerState.skills.supportOrder[setupKey]||[]).slice(0,5).forEach((name,index)=>{slots[index]=byName.get(name)||null;byName.delete(name);});
  if(!hasExplicitOrder) for(const support of byName.values()){const index=slots.indexOf(null);if(index>=0)slots[index]=support;}
  return slots[selectorTargetSupportSlot];
}
// The support crafter (user request 2026-12-04, "Any skill that has different affix tiers should get that craftable box to the right";
// src/support-crafter.js): a tiered support's config is a support card (one row per affix line: tier chip, line, typed values) and a
// panel beside it with the selected row's choices and its tier chips, slider and number box. Every pick, value and tier goes through
// src/support-crafter.js's transitions, the ones the selector's older handlers run, into selectorSpecialConfig; the selected row and the
// panel search are UI state (never on the config, which Confirm saves).
let supportCrafterFor=null, supportCrafterRow=null, supportCrafterQuery="";
function supportCrafterSupportLine(text){ return translatedHighlight("support",text,highlightedSupportEffect(text)); }
function supportCrafterValueInputs(row){ return row.values.map((spec,index)=>`${index?`<span class="support-crafter-value-separator" aria-hidden="true">/</span>`:""}<input type="number" class="support-crafter-value" inputmode="decimal" data-support-card-value="${row.key}" data-index="${index}" value="${spec.value}" step="any" data-min="${spec.min}" data-max="${spec.max}" data-committed="${spec.value}" aria-label="${escapeHtml(row.values.length>1?`${supportCrafterRowLabel(row)} (${index+1})`:supportCrafterRowLabel(row))}">`).join(""); }
function supportCrafterRowSummary(row){ return row.tier!=null&&row.text?`${affixTierBadge(`T${row.tier}`)}<span class="support-crafter-row-text">${supportCrafterSupportLine(row.text)}</span>`:`<i class="support-crafter-chip-space" aria-hidden="true"></i><span class="support-crafter-empty">${escapeHtml(t("Not rolled"))}${row.emptyText?` · <span>${escapeHtml(row.emptyText)}</span>`:""}</span>`; }
function supportCrafterRowLabel(row){ return row.key==="main"?t("Main affix"):t("Affix {number}",{number:row.label.replace(/\D+/g,"")}); }
// The selected row's own controls under the panel: its tier chips (the old tier buttons' data attributes, so their click handlers run),
// one slider and number box per rolled value (the old roll controls) and Remove for a line that can be left unrolled.
function supportCrafterSlotHtml(name,kind,row){
  if(!row)return "";
  const chip=(tier,active,attributes)=>`<button type="button" class="affix-tier-badge craft-tier-chip support-crafter-chip tier-t${tier}${active?" active":""}" ${attributes} aria-pressed="${active}">T${tier}</button>`;
  const control=(label,value,range,attributes,numberAttributes,unit="")=>`<label class="special-roll-label"><span>${escapeHtml(label)}</span><strong>${value}${unit}</strong></label><div class="special-roll-control"><input type="range" min="${range.min}" max="${range.max}" step="${range.step}" value="${value}" ${attributes}><input type="number" min="${range.min}" max="${range.max}" step="${range.step}" value="${value}" ${numberAttributes}><output>${value}${unit}</output></div>`;
  if(kind==="special"){
    const tiers=specialSupportTierData(name), tier=tiers.find((entry)=>entry.tier===row.tier)||tiers[0], roll=row.values[0].value;
    return `<div class="special-affix-block support-crafter-slot-block"><div class="craft-tier-chips" role="group" aria-label="${escapeHtml(t("Tier"))}">${tiers.map((entry)=>chip(entry.tier,entry.tier===tier.tier,`data-special-tier="${entry.tier}"`)).join("")}</div><label class="special-roll-label"><span>${gameLineHtml("support",tier.effect)}</span><strong>${roll>=0?"+":""}${roll}%</strong></label><div class="special-roll-control"><input type="range" min="${tier.min}" max="${tier.max}" step="${tier.step}" value="${roll}" data-special-roll><input type="number" min="${tier.min}" max="${tier.max}" step="${tier.step}" value="${roll}" data-special-roll-number><output>${roll>=0?"+":""}${roll}%</output></div></div>`;
  }
  if(kind==="progression"){
    const tiers=progressionSupportTierData(name), labels=progressionRangeLabels(name,row.tier);
    return `<div class="special-support-config support-crafter-slot-block"><div class="special-affix-block"><div class="craft-tier-chips" role="group" aria-label="${escapeHtml(t("Tier"))}">${tiers.map((entry)=>chip(entry.tier,entry.tier===row.tier,`data-progression-tier="${entry.tier}"`)).join("")}</div>${row.values.map((spec)=>control(labels[spec.rangeIndex]||t("Affix value {number}",{number:spec.rangeIndex+1}),spec.value,spec,`data-progression-roll="${spec.rangeIndex}"`,`data-progression-roll-number="${spec.rangeIndex}"`)).join("")}</div></div>`;
  }
  const line=activationMediumAffixLines(name)?.[row.lineIndex], removeButton=row.removable&&row.tier!=null?`<div class="craft-card-picker-actions"><button type="button" class="craft-card-clear support-crafter-clear" data-affix-line="${row.lineIndex}" data-affix-tier="off">${t("Remove")}</button></div>`:"";
  if(row.tier==null)return `<p class="support-crafter-slot-empty">${t("Pick an affix above for this slot.")}</p>`;
  return `<div class="special-affix-block support-crafter-slot-block"><div class="craft-tier-chips" role="group" aria-label="${escapeHtml(t("Tier"))}">${line.options.map((option)=>chip(option.tier,option.tier===row.tier,`data-affix-line="${row.lineIndex}" data-affix-tier="${option.tier}"`)).join("")}</div>${row.values.map((spec,index)=>control(`${row.values.length>1?`${t("Value {number}",{number:index+1})} · `:""}${rangeLabel(spec)}`,spec.value,spec,`data-affix-roll="${row.lineIndex}" data-affix-roll-index="${index}"`,`data-affix-roll-number="${row.lineIndex}" data-affix-roll-index="${index}"`)).join("")}${removeButton}</div>`;
}
// User follow-up 2026-12-04 ("don't do this top one, just move the other one up"): no support card of its own; the preview card sits
// beside the panel and its affix lines are the selectable rows. Returns { lines (the preview's effect lines), panel } or null.
function supportCrafterParts(entry){
  const name=entry.name, kind=supportCrafterKind(name); if(!kind||!selectorSpecialConfig)return null;
  if(supportCrafterFor!==name){ supportCrafterFor=name; supportCrafterRow=null; supportCrafterQuery=""; }
  const rows=supportCrafterRows(name,selectorSpecialConfig); supportCrafterRow=keptSupportRow(rows,supportCrafterRow); const row=rows.find((item)=>item.key===supportCrafterRow)||null;
  const starBonus=specialSupportStarBonusFor(name,selectorSpecialConfig.stars), starLine=kind==="special"?`Star bonus · +${starBonus}% additional damage`:kind==="progression"&&progressionSupportHasStars(name)?`Star level · +${starBonus}% additional damage`:"";
  const stars=starLine?`<div class="special-stars support-crafter-stars"><span><strong>${t("Star level")}</strong><small>+${starBonus}% additional damage</small></span><div>${[1,2,3,4,5].map((count)=>`<button type="button" class="${count===selectorSpecialConfig.stars?"active":""}" data-special-stars="${count}" aria-label="${count} stars">${"★".repeat(count)}</button>`).join("")}</div></div>`:"";
  const setAll=kind==="am"?`<div class="support-crafter-setall"><span>${t("Set all affixes")}</span><div class="craft-tier-chips" role="group">${progressionSupportTierData(name).map((tier)=>`<button type="button" class="affix-tier-badge craft-tier-chip support-crafter-chip tier-t${tier.tier}${rows.every((item)=>item.tier==null||item.tier===tier.tier)&&rows.some((item)=>item.tier===tier.tier)?" active":""}" data-progression-tier="${tier.tier}" aria-pressed="false">T${tier.tier}</button>`).join("")}</div></div>`:"";
  const rowHtml=(item)=>`<div class="support-crafter-row${item.key===supportCrafterRow?" open":""}" data-support-card-row="${item.key}"><button type="button" class="support-crafter-row-button" data-support-row="${item.key}" aria-pressed="${item.key===supportCrafterRow}" aria-label="${escapeHtml(supportCrafterRowLabel(item))}"${item.removable&&item.tier!=null?` title="${escapeHtml(t("Right-click to remove"))}"`:""}><span class="support-crafter-row-summary">${supportCrafterRowSummary(item)}</span></button><span class="support-crafter-values">${supportCrafterValueInputs(item)}</span></div>`;
  const lines=`${rows.map(rowHtml).join("")}${starLine?`<p>${supportCrafterSupportLine(starLine)}</p>`:""}`;
  const options=row?.options||[];
  const search=options.length>6?`<label class="craft-affix-panel-search support-crafter-search"><span aria-hidden="true">⌕</span><input type="search" data-affix-panel-search data-support-panel-search tabindex="-1" value="${escapeHtml(supportCrafterQuery)}" placeholder="${escapeHtml(t("Search affixes…"))}" aria-label="${escapeHtml(t("Search affixes…"))}" autocomplete="off" spellcheck="false"></label>`:"";
  const list=options.map((option)=>`<button type="button" class="craft-affix-option support-crafter-option${option.checked?" checked":""}" data-support-option="${escapeHtml(option.id)}" data-search-text="${escapeHtml(option.search||option.text)}" aria-pressed="${option.checked}"><span class="craft-affix-option-text">${supportCrafterSupportLine(option.text)}</span>${affixTierBadge(`T${option.tier}`)}<i class="craft-affix-option-check" aria-hidden="true"></i></button>`).join("");
  const panel=`<aside class="support-crafter-panel" data-support-panel aria-label="${escapeHtml(t(kind==="am"?"Affix choices":"Tier choices"))}">${setAll}${stars}${search}<div class="support-crafter-panel-head"><span>${t(kind==="am"?"Affix choices":"Tier choices")}</span><small>${t("Tier")}</small></div><div class="support-crafter-panel-list" data-affix-panel-list>${list}</div><p class="support-crafter-none" data-affix-panel-nomatch hidden>${t("No matching affixes")}</p><section class="support-crafter-slot">${row?`<h4>${escapeHtml(t("Selected slot: {slot}",{slot:supportCrafterRowLabel(row)}))}</h4>`:""}${supportCrafterSlotHtml(name,kind,row)}</section></aside>`;
  return { lines, panel };
}
// The card's rows and values in place after a slider moved (the slider's own handler set the config): no redraw, the focus stays.
function refreshSupportCrafterCard(){
  const card=$("#skill-selector-detail [data-support-crafter-card]"), name=selectorEntries()[selectorChoiceIndex]?.name; if(!card||!name||!selectorSpecialConfig)return;
  for(const row of supportCrafterRows(name,selectorSpecialConfig)){
    const element=card.querySelector(`[data-support-card-row="${row.key}"]`); if(!element)continue;
    const summary=element.querySelector(".support-crafter-row-summary"); if(summary)summary.innerHTML=supportCrafterRowSummary(row);
    element.querySelectorAll("[data-support-card-value]").forEach((input)=>{ const spec=row.values[Number(input.dataset.index)]; if(!spec||input===document.activeElement)return; input.value=String(spec.value); input.dataset.committed=String(spec.value); });
  }
  // The slot's value above each slider (the older handlers update only the hidden output for some kinds).
  $("#skill-selector-detail .support-crafter-slot")?.querySelectorAll(".special-roll-control").forEach((control)=>{ const number=control.querySelector('input[type="number"]'), strong=control.previousElementSibling?.querySelector("strong"); if(!number||!strong)return; const value=Number(number.value); strong.textContent=number.matches("[data-special-roll-number]")?`${value>=0?"+":""}${value}%`:String(value); });
}
// A typed card value: the tier holding it (src/support-crafter.js applySupportTypedValue), then a redraw. Returns true when it moved.
function commitSupportCardValue(input){
  const name=selectorEntries()[selectorChoiceIndex]?.name, value=Number(input.value); if(!name||!selectorSpecialConfig)return false;
  if(input.value===""||!Number.isFinite(value)||String(value)===input.dataset.committed){ input.value=input.dataset.committed??input.value; return false; }
  const row=supportCrafterRows(name,selectorSpecialConfig).find((item)=>item.key===input.dataset.supportCardValue); if(!row)return false;
  input.dataset.committed=input.value; supportCrafterRow=row.key;
  selectorSpecialConfig=applySupportTypedValue(name,selectorSpecialConfig,row,Number(input.dataset.index),value); renderSkillSelector(); return true;
}
function supportCardValueChain(){ return [...document.querySelectorAll("#skill-selector-detail [data-support-crafter-card] [data-support-card-value]")].filter((element)=>!element.disabled&&!element.closest("[hidden]")); }
function renderSkillSelector() {
  if (selectorKind === "follower-skill") { renderFollowerSkillSelector(); return; }
  const entries = selectorEntries();
  const query = selectorQuery.toLowerCase();
  const selectedSetup = selectorTargetSetup();
  const matches = entries.map((entry,index) => ({entry,index})).filter(({entry}) => !query || [entry.name,displayGameText(selectorKind==="support"?"support":"skill",entry.name),...(entry.tags || []),...(entry.effects || [])].join(" ").toLowerCase().includes(query));
  const supportSelector=selectorKind==="support"||selectorKind==="hero-support";
  const selectorLabel = selectorKind === "skill"
    ? t(activeSkillBoardTab === "auras" ? "Passive Skill / Aura" : "Active Skill")
    : t("Support for {skill}", { skill: selectorKind==="hero-support" ? (heroTraitSupportConfig[activeHeroTraitSupportId]?.skill||t("trait skill")) : (selectedSetup?.name || t("active skill")) });
  $("#skill-selector-title").textContent = t("Select {label} · {count} available", { label: selectorLabel, count: entries.length });
  $("#skill-selector-search").placeholder = t(selectorKind === "skill" ? "Search skills…" : "Search supports…");
  $("#skill-selector-results").innerHTML = matches.map(({entry,index}) => `<button type="button" class="selector-result ${index === selectorChoiceIndex ? "selected" : ""}" data-selector-choice="${index}">${artwork(entry.icon,entry.name,"support-art")}<span><strong>${gameName((selectorKind==="support"?"support":"skill"),entry.name)}</strong><small>${(entry.tags || ["Support"]).map((tag) => `<em>${gameName("tag",tag)}</em>`).join("")}</small></span></button>`).join("") || `<p class="muted">${t("No matching entries.")}</p>`;
  const entry = entries[selectorChoiceIndex];
  if (!entry) { $("#skill-selector-detail").innerHTML = `<p>Select a ${selectorKind} to configure</p>`; $("[data-confirm-skill-selector]").disabled = true; return; }
  const currentSupportName = supportSelector ? selectorTargetSupport()?.name : null;
  const installed = selectorKind === "support"
    ? selectedSetup?.supports.some((support) => support.enabled && support.name === entry.name && support.name !== currentSupportName)
    : selectorKind === "hero-support" ? false : (activeSkillBoardTab === "auras" || isSpiritMagusSkill(entry)) && currentEditedSetups().some((setup) => (setup.enabled || setup.slotInactive) && setup.role === "aura" && setupStateKey(setup) !== setupStateKey(selectedSetup) && auraFamilyName(setup.name) === auraFamilyName(entry.name));
  const activeSupportCount = selectedSetup?.supports.filter((support)=>support.enabled).length || 0;
  const replacingSupport = selectorKind === "support" && Boolean((plannerState.skills.supportOrder[setupStateKey(selectedSetup)] || [])[selectorTargetSupportSlot]) || selectorKind === "support" && selectorTargetSupportSlot < activeSupportCount;
  const full = selectorKind === "support" && (!selectedSetup || (activeSupportCount >= 5 && !replacingSupport));
  const tags = entry.tags || ["Spell", "Support"];
  const specialTiers = supportSelector ? configurableSupportTierData(entry.name) : null;
  const progressionTiers = supportSelector ? progressionSupportTierData(entry.name) : null;
  const starSupport = Boolean(specialSupportTierData(entry.name));
  if (specialTiers || progressionTiers) selectorSpecialConfig = { ...defaultConfigurableSupportConfig(entry.name, selectorTargetSupport()?.effects || entry.effects), ...(normalizeProgressionSupportConfig(entry.name, selectorSpecialConfig) || {}) };
  const selectedTier = specialTiers?.find((tier) => tier.tier === selectorSpecialConfig?.tier) || specialTiers?.[0];
  const progressionTier = progressionTiers?.find((tier) => tier.tier === selectorSpecialConfig?.tier) || progressionTiers?.[0];
  const skillDisplay = selectorKind === "skill" ? skillDisplaySs13(entry, selectorLevel) : null;
  const supportDisplay = supportSelector ? supportDisplaySs13(entry, selectorLevel) : null;
  const facts = skillDisplay?.facts || supportDisplay?.facts || [];
  const tierControlHtml=(tiers,tierValue,rollValue,prefix="",effectOverride="")=>{ const tier=tiers.find((item)=>item.tier===tierValue)||tiers[0], sign=!prefix&&rollValue>=0?"+":"", unit=prefix?" s":"%"; return `<div class="special-affix-block"><div class="special-support-heading"><strong>${prefix?"Activation affix":"Main affix"}</strong><span>Tier ${tier.tier}</span></div><div class="special-tier-buttons ${tiers.length===4?"four-tiers":""}">${tiers.map((item)=>`<button type="button" class="${item.tier===tier.tier?"active":""}" data-${prefix||"special"}-tier="${item.tier}">T${item.tier}<small>${item.min===item.max?item.min:`${item.min}–${item.max}`}${unit}</small></button>`).join("")}</div><label class="special-roll-label"><span>${gameLineHtml("support",effectOverride||tier.effect)}</span><strong>${sign}${rollValue}${unit}</strong></label><div class="special-roll-control"><input type="range" min="${tier.min}" max="${tier.max}" step="${tier.step}" value="${rollValue}" data-${prefix||"special"}-roll><input type="number" min="${tier.min}" max="${tier.max}" step="${tier.step}" value="${rollValue}" data-${prefix||"special"}-roll-number><output>${sign}${rollValue}${unit}</output></div></div>`; };
  const affixLines = supportSelector ? activationMediumAffixLines(entry.name) : null;
  const affixTierLabel = (option) => option.ranges.length ? option.ranges.map(({min,max})=>min===max?min:`${min}–${max}`).join(" · ") : "Fixed";
  const mediumControlsHtml = affixLines && progressionTier ? (() => {
    const lineConfigs = activationMediumLineConfigs(entry.name, selectorSpecialConfig);
    const selectedText = new Map((activationMediumSelectedLines(entry.name, selectorSpecialConfig) || []).map((line) => [line.index, line.text]));
    return `<section class="special-support-config activation-affix-config"><div class="special-affix-block"><div class="special-support-heading"><strong>${t("Set all affixes")}</strong><span>Tier ${progressionTier.tier}</span></div><div class="special-tier-buttons ${progressionTiers.length===4?"four-tiers":""}">${progressionTiers.map((tier)=>`<button type="button" class="${tier.tier===progressionTier.tier?"active":""}" data-progression-tier="${tier.tier}">T${tier.tier}</button>`).join("")}</div></div>${(() => { let shown = 0; return affixLines.map((line, index) => {
      const members = line.choiceGroup ? affixLines.map((other, otherIndex) => other.choiceGroup === line.choiceGroup ? otherIndex : -1).filter((otherIndex) => otherIndex >= 0) : null;
      if (members && index !== (members.find((member) => lineConfigs[member].tier != null) ?? members[0])) return "";
      const choiceLabel = (member) => /cooldown/.test(affixLines[member].signature) ? "Cooldown Recovery Speed" : "Additional Duration";
      const choiceSelect = members ? `<label class="activation-roll-kind activation-affix-choice"><span>${t("Affix stat")}</span><select data-affix-choice="${index}">${members.map((member) => `<option value="${member}" ${member === index ? "selected" : ""}>${choiceLabel(member)}</option>`).join("")}</select></label>` : "";
      const selected = lineConfigs[index], option = line.options.find((item) => item.tier === selected.tier);
      const buttons = [...line.options.map((item)=>`<button type="button" class="${item.tier===selected.tier?"active":""}" data-affix-line="${index}" data-affix-tier="${item.tier}">T${item.tier}<small>${escapeHtml(String(affixTierLabel(item)))}</small></button>`), ...(line.optional&&!members?[`<button type="button" class="${selected.tier==null?"active":""}" data-affix-line="${index}" data-affix-tier="off">${t("Off")}<small>${t("Not rolled")}</small></button>`]:[])];
      return `<div class="special-affix-block"><div class="special-support-heading"><strong>Affix ${++shown}</strong><span>${selected.tier==null?"Off":`Tier ${selected.tier}`}</span></div><p>${escapeHtml(option?selectedText.get(index)||"":"Not on this item")}</p>${choiceSelect}<div class="special-tier-buttons ${buttons.length===4?"four-tiers":""}">${buttons.join("")}</div>${option?option.ranges.map((range,rollIndex)=>{const roll=selected.rolls[rollIndex]??range.max;return `<label class="special-roll-label"><span>${option.ranges.length>1?`Value ${rollIndex+1} · `:""}${range.min}–${range.max}</span><strong>${roll}</strong></label><div class="special-roll-control"><input type="range" min="${range.min}" max="${range.max}" step="${range.step}" value="${roll}" data-affix-roll="${index}" data-affix-roll-index="${rollIndex}"><input type="number" min="${range.min}" max="${range.max}" step="${range.step}" value="${roll}" data-affix-roll-number="${index}" data-affix-roll-index="${rollIndex}"><output>${roll}</output></div>`;}).join(""):""}</div>`;
    }).join(""); })()}</section>`;
  })() : "";
  const progressionControlsHtml=mediumControlsHtml||(progressionTier?`<section class="special-support-config"><div class="special-affix-block"><div class="special-support-heading"><strong>${progressionSupportHasStars(entry.name)?"Main affix":"Affixes"}</strong><span>Tier ${progressionTier.tier}</span></div><div class="special-tier-buttons ${progressionTiers.length===4?"four-tiers":""}">${progressionTiers.map((tier)=>`<button type="button" class="${tier.tier===progressionTier.tier?"active":""}" data-progression-tier="${tier.tier}">T${tier.tier}<small>${tier.ranges.length?tier.ranges.map(({min,max})=>min===max?min:`${min}–${max}`).join(" · "):"Fixed"}</small></button>`).join("")}</div><p>${progressionSupportText(entry.name,selectorSpecialConfig).split(" | ").map(escapeHtml).join("<br>")}</p>${progressionTier.ranges.map((range,index)=>{const roll=selectorSpecialConfig.rolls?.[index]??range.max;return `<label class="special-roll-label"><span>${escapeHtml(progressionRangeLabels(entry.name,progressionTier.tier)[index]||`Affix value ${index+1}`)}</span><strong>${roll}</strong></label><div class="special-roll-control"><input type="range" min="${range.min}" max="${range.max}" step="${range.step}" value="${roll}" data-progression-roll="${index}"><input type="number" min="${range.min}" max="${range.max}" step="${range.step}" value="${roll}" data-progression-roll-number="${index}"><output>${roll}</output></div>`;}).join("")}</div>${progressionSupportHasStars(entry.name)?`<div class="special-stars"><span><strong>${t("Star level")}</strong><small>+${specialSupportStarBonusFor(entry.name,selectorSpecialConfig.stars)}% additional damage</small></span><div>${[1,2,3,4,5].map((stars)=>`<button type="button" class="${stars===selectorSpecialConfig.stars?"active":""}" data-special-stars="${stars}" aria-label="${stars} stars">${"★".repeat(stars)}</button>`).join("")}</div></div>`:""}</section>`:"");
  const secondaryTiers=activationMediumSecondaryTierData(entry.name);
  const skillLevelEditor=`<div class="selector-level"><strong>${t("Skill Level:")}</strong><div><button type="button" data-selector-level-step="-1">−</button><input type="number" min="1" max="40" value="${selectorLevel}" data-selector-level><button type="button" data-selector-level-step="1">+</button></div></div>`;
  const crafter = supportSelector ? supportCrafterParts(entry) : null;
  const levelEditor = crafter ? skillLevelEditor : `${skillLevelEditor}${progressionControlsHtml}${specialTiers ?`<section class="special-support-config">${secondaryTiers?tierControlHtml(secondaryTiers,selectorSpecialConfig.secondaryTier,selectorSpecialConfig.secondaryRoll,"activation-trigger"):""}${!starSupport?`<label class="activation-roll-kind"><span>${t("Main affix stat")}</span><select data-activation-roll-kind><option value="duration" ${selectorSpecialConfig.rollKind==="duration"?"selected":""}>${t("Additional Duration")}</option><option value="cooldown" ${selectorSpecialConfig.rollKind==="cooldown"?"selected":""}>${t("Cooldown Recovery Speed")}</option></select></label>`:""}${tierControlHtml(specialTiers,selectorSpecialConfig.tier,selectorSpecialConfig.roll,"",!starSupport?`additional ${selectorSpecialConfig.rollKind==="cooldown"?"Cooldown Recovery Speed":"Duration"} for the supported skill`:"")}${starSupport ? `<div class="special-stars"><span><strong>${t("Star level")}</strong><small>+${specialSupportStarBonusFor(entry.name,selectorSpecialConfig.stars)}% additional damage</small></span><div>${[1,2,3,4,5].map((stars) => `<button type="button" class="${stars === selectorSpecialConfig.stars ? "active" : ""}" data-special-stars="${stars}" aria-label="${stars} stars">${"★".repeat(stars)}</button>`).join("")}</div></div>` : ""}</section>` : ""}`;
  const specialEffects = progressionTier ? supportTierDisplayLines(entry.name,selectorSpecialConfig,{starLine:progressionSupportHasStars(entry.name)?`Star level · +${specialSupportStarBonusFor(entry.name,selectorSpecialConfig.stars)}% additional damage`:null}) : specialTiers ? [...(entry.name==="Activation Medium: Spell Burst" ? supportDisplay?.effects || entry.effects : []), ...(secondaryTiers ? [`Activation affix · T${selectorSpecialConfig.secondaryTier} · Prepares the supported skill every ${selectorSpecialConfig.secondaryRoll} s`] : []), ...(starSupport ? [`Star bonus · +${specialSupportStarBonusFor(entry.name,selectorSpecialConfig.stars)}% additional damage`] : []), `T${selectedTier.tier} · ${selectorSpecialConfig.roll >= 0 ? "+" : ""}${selectorSpecialConfig.roll}% ${!starSupport?`additional ${selectorSpecialConfig.rollKind==="cooldown"?"Cooldown Recovery Speed":"Duration"} for the supported skill`:selectedTier.effect}`] : skillDisplay?.effects || supportDisplay?.effects || entry.effects;
  const effectReference=skillDisplay?.effectEstimate?`<p class="skill-effect-reference">${escapeHtml(skillDisplay.effectEstimate)}</p>`:(skillDisplay&&!skillDisplay.hasLevelProgression||supportDisplay&&!supportDisplay.hasLevelProgression&&!specialTiers&&!progressionTier)&&selectorLevel!==20?"":"";
  const previewEffects=`${effectReference}<div class="selector-effect-list"><h4>${gameName((selectorKind==="support"?"support":"skill"),entry.name)}:</h4>${crafter?crafter.lines:(specialEffects?.length?specialEffects:[t("No further level-scaling details.")]).map((effect)=>`<p>${supportSelector?supportTierLineHtml(effect,(line)=>translatedHighlight("support",line,highlightedSupportEffect(line))):entry.role==="aura"?translatedHighlight("skill",effect,highlightedAuraEffect(effect)):translatedHighlight("skill",effect,highlightedSkillEffect(effect,entry.name))}</p>`).join("")}${selectorKind==="skill"?minionInherentSkillsHtml(entry.name):""}</div>`;
  const preview = `<article class="selector-preview ${supportSelector ? "support" : entry.role==="aura" ? "aura" : ""}${crafter ? " support-crafter-preview" : ""}"${crafter ? " data-support-crafter-card" : ""}><div class="selector-preview-head">${artwork(entry.icon,entry.name,"support-art")}<h3>${gameName((selectorKind==="support"?"support":"skill"),entry.name)}</h3><small>Lv. ${selectorLevel}</small><div class="selector-tags">${tags.map((tag) => `<span>${gameName("tag",tag)}</span>`).join("")}</div></div><div class="selector-facts"><div class="selector-stat-rows">${facts.map(([label,value]) => `<div class="${label==="Effectiveness of Added Damage"?"skill-added-damage-stat":""}"><span>${escapeHtml(t(String(label)))}:</span><strong>${label==="Main Stat"?gameName("tag",String(value)):escapeHtml(String(value))}</strong></div>`).join("")}</div>${previewEffects}${full ? `<p class="comparison-warning">${t("All five support slots are occupied. Remove a support before confirming another.")}</p>` : ""}</div></article>`;
  $("#skill-selector-detail").innerHTML = `${levelEditor}${moduleAffixEditorHtml(entry)}${crafter ? `<section class="support-crafter" data-support-crafter><div class="support-crafter-stage">${preview}${crafter.panel}</div></section>` : preview}`;
  $("[data-confirm-skill-selector]").disabled = installed || full;
  $("[data-confirm-skill-selector]").textContent = installed ? "Installed" : "Confirm";
  applyPanelSearch($("#skill-selector-detail [data-support-panel]"));
}

function renderConfiguration() {
  const activation = currentSkillActivation();
  const planner = currentPlanner();
  // Config card (src/configuration-panel.js; coordinator design with the user 2026-10-14): Scenario, exclusive choices,
  // best-case assumptions and Advanced inputs. Manual mode lists only the conditions with a source in this build, read from
  // the same build in automatic mode.
  const probe = plannerState.combat.conditionMode === "manual" ? conditionSourceProbe() : null;
  // Keyboard focus on a "Skill use" control survives the re-render (and a switch to Every moves it to the new seconds input).
  const focused = document.activeElement?.closest?.("#combat-conditions") ? document.activeElement : null;
  const focusSelector = (document.activeElement === document.body || focused) && skillUseFocus ? skillUseFocus : (focused?.dataset?.skillUseSeconds ? `[data-skill-use-seconds="${CSS.escape(focused.dataset.skillUseSeconds)}"]` : focused?.dataset?.skillUseMode ? `[data-skill-use-mode="${focused.dataset.skillUseMode}"][data-skill-use-key="${CSS.escape(focused.dataset.skillUseKey)}"]` : null);
  $("#combat-conditions").innerHTML = configurationPanelMarkup({ planner, combat: plannerState.combat, probe, activeNames: activation.activeNames, open: { ...configSectionOpen, assumptions: bestCaseAssumptionsOpen }, format, icon: (name) => artwork(tliArt.skills[name], "", "skill-glyph config-projectile-icon") });
  if (focusSelector) document.querySelector(`#combat-conditions ${focusSelector}`)?.focus();
}

function damageBucketDiagram(theoretical, planner) {
  // Damage path page (src/damage-path-panel.js): path tabs, summary card and stage sections.
  return damagePathPanelMarkup({ theoretical, planner, selected: selectedDamagePath, format });
}

// Life, Energy Shield and the other resource figures the stat sheet shows (renderCharacter; the planner search passes a kept
// baseline so it calculates nothing).
function characterResources(planner, baselineEquipment = calculateEquipmentCandidate(selenaScorchingBeamGearSs13.items, {}, selenaScorchingBeamObservedSnapshots[0])) {
  const equipment = planner.equipment, talentSlate = planner.talentSlate;
  const defenseDelta = (key) => (equipment.defenses[key] || 0) - (baselineEquipment.defenses[key] || 0);
  const esFlatDelta = defenseDelta("maxEnergyShield") + defenseDelta("gearEnergyShield") + (equipment.delta["maxEnergyShield:flat"] || 0);
  const gearResourceFactor = stat => (100 + (equipment.candidate[`${stat}:increased`] || 0)) / (100 + (equipment.baseline[`${stat}:increased`] || 0));
  const energyShield = Math.max(0, (7377 + esFlatDelta) * gearResourceFactor("maxEnergyShieldPercent") * (1 + (talentSlate.talentDelta.maxEnergyShieldPercent || 0) / 100));
  const life = Math.max(0, 2150 * gearResourceFactor("maxLifePercent") * (1 + (talentSlate.talentDelta.maxLifePercent || 0) / 100));
  return { life, energyShield, mana: 525, armour: equipment.defenses.armor || 0, evasion: equipment.defenses.evasion || 0 };
}
// Collapsible panels re-rendered by innerHTML (<details data-persist-open="key">: Total modeled DPS, Defence layers) keep
// the viewer's open state across recalculations and reloads (a UI convenience in localStorage; the build is untouched).
const PERSISTED_DETAILS_KEY = "tli-details-open";
const persistedOpenDetails = (() => { try { return new Set(JSON.parse(localStorage.getItem(PERSISTED_DETAILS_KEY) || "[]")); } catch { return new Set(); } })();
document.addEventListener("toggle", (event) => {
  const key = event.target?.dataset?.persistOpen;
  if (!key) return;
  if (event.target.open) persistedOpenDetails.add(key); else persistedOpenDetails.delete(key);
  try { localStorage.setItem(PERSISTED_DETAILS_KEY, JSON.stringify([...persistedOpenDetails])); } catch {}
}, true);
function restorePersistedDetails(root) {
  for (const details of root?.querySelectorAll?.("details[data-persist-open]") || []) if (persistedOpenDetails.has(details.dataset.persistOpen)) details.open = true;
}
function renderCharacter() {
  const planner = currentPlanner();
  const activation = planner.activation;
  const equipment = planner.equipment;
  const talentSlate = planner.talentSlate;
  const pact = planner.pact;
  const theoretical = damagePathPlanner(capturePlannerState(), planner, damagePathPlannerCache).theoretical;
  // Energy never switches a setup off (user decision 2026-10-21): the setups past the budget or with an unknown cost are counted
  // and listed as warnings.
  const inactive = activation.allocation.allocations.filter((entry) => entry.status !== "active" && entry.status !== "disabled");
  $("#character-status").textContent = inactive.length ? `${inactive.length} over Energy · counted` : `${activation.allocation.allocations.filter((entry) => entry.status === "active").length} active`;
  $("#character-status-detail").textContent = inactive.map((entry) => `${displayGameText("skill",entry.name)} (${entry.status === "insufficient-energy" ? "insufficient Energy: counted anyway" : "Energy cost unknown: counted anyway"})`).join(" · ");
  $("#character-status").classList.toggle("warning", inactive.length > 0);
  $("#stat-sheet").innerHTML = renderStatSheet(planner, selectedStatSheetSkill, characterResources(planner), format, escapeHtml);
  restorePersistedDetails($("#stat-sheet"));
  $("#damage-path").innerHTML = damagePathControlsMarkup() + damageBucketDiagram(theoretical, planner);
  for (const tab of $("#stats-panel-options").querySelectorAll("[data-stats-panel]")) {
    const selected = tab.dataset.statsPanel === activeStatsPanel;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  }
  $("#stat-sheet").hidden = activeStatsPanel !== "sheet";
  $("#damage-path").hidden = activeStatsPanel !== "damage-path";
}

function selectStatsPanel(panel) {
  activeStatsPanel = panel;
  saveWorkspaceLocation();
  for (const tab of $("#stats-panel-options").querySelectorAll("[data-stats-panel]")) {
    const selected = tab.dataset.statsPanel === activeStatsPanel;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  }
  $("#stat-sheet").hidden = activeStatsPanel !== "sheet";
  $("#damage-path").hidden = activeStatsPanel !== "damage-path";
}
$("#stats-panel-options").addEventListener("click", (event) => {
  const button = event.target.closest("[data-stats-panel]");
  if (!button) return;
  selectStatsPanel(button.dataset.statsPanel);
});

$("#stat-sheet").addEventListener("change", (event) => {
  if (event.target.id !== "stat-sheet-skill") return;
  selectedStatSheetSkill = event.target.value;
  saveWorkspaceLocation();
  renderCharacter();
  renderStatsSidebar();
});

function selectDamagePathTab(value, { focus = false } = {}) {
  selectedDamagePath = /^(hit|ignite|reaping|combined|hit:[\w:-]+|ailment:[\w:-]+)$/.test(value) ? value : "hit";
  saveWorkspaceLocation();
  for (const tab of $("#damage-path").querySelectorAll("[data-damage-path-tab]")) {
    const selected = tab.dataset.damagePathTab === selectedDamagePath;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus();
  }
  for (const view of $("#damage-path").querySelectorAll("[data-damage-path-view]")) view.hidden = view.dataset.damagePathView !== selectedDamagePath;
}
// Open questions "Copy questions" (src/open-questions-panel.js): plain text of the build's applicable questions.
async function copyOpenQuestions(button) {
  const planner = currentPlanner();
  const text = openQuestionsText(openQuestionsFor(planner, planner?.state));
  try { await navigator.clipboard.writeText(text); }
  catch { showToast("Clipboard access was unavailable"); return; }
  button.textContent = t("Copied");
  clearTimeout(button.copiedTimer);
  button.copiedTimer = setTimeout(() => { button.textContent = t("Copy questions"); }, 1600);
}
// Report buttons: each opens the in-planner feedback dialog (src/feedback-dialog.js) with its GitHub form's fields; "Send to
// GitHub" puts the compact build code in the URL when it is included and fits (else copies it) and opens the pre-filled
// issue form in a new tab (the desktop app hands it to the system browser, electron/main.cjs setWindowOpenHandler).
const feedbackDialog = createFeedbackDialog({ dialog: $("#feedback-dialog"), toast: showToast });
function currentBuildCode() {
  try { return encodePlannerState(plannerState); } catch { return ""; }
}
function reportCalculation() {
  persistPlannerState();
  const context = calculationReportContext(currentPlanner(), selectedStatSheetSkill);
  feedbackDialog.open("calculation", { ...context, version: APP_VERSION, platform: platformName(window), buildCode: currentBuildCode() });
}
for (const view of ["#stat-sheet", "#damage-path"]) $(view).addEventListener("click", (event) => {
  if (event.target.closest("[data-report-calculation]")) reportCalculation();
});
$("[data-report-bug]").addEventListener("click", () => {
  persistPlannerState();
  feedbackDialog.open("bug", { area: bugAreaForView({ view: activeWorkspaceView, statsPanel: activeStatsPanel, slateMode: talentSlateMode }), version: APP_VERSION, platform: platformName(window), buildCode: currentBuildCode() });
});
$("#damage-path").addEventListener("click", (event) => {
  const submit = event.target.closest("[data-submit-open-question]");
  if (!submit) return;
  event.preventDefault();
  const entry = OPEN_QUESTIONS.find((item) => item.id === submit.dataset.submitOpenQuestion);
  if (!entry) return;
  persistPlannerState();
  feedbackDialog.open("answer", { entry, version: APP_VERSION, platform: platformName(window), buildCode: currentBuildCode() });
});
$("#damage-path").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-damage-path-tab]");
  if (tab) selectDamagePathTab(tab.dataset.damagePathTab);
  const copy = event.target.closest("[data-copy-open-questions]");
  if (copy) copyOpenQuestions(copy);
});
$("#damage-path").addEventListener("keydown", (event) => {
  const tab = event.target.closest("[data-damage-path-tab]");
  if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  const tabs = [...$("#damage-path").querySelectorAll("[data-damage-path-tab]")];
  const index = tabs.indexOf(tab);
  const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
  event.preventDefault();
  selectDamagePathTab(tabs[next].dataset.damagePathTab, { focus: true });
});

const tooltipSelector = "[data-damage-source],[data-kill-time],[data-damage-limit],.talent-node,.core-talent,.equipment-item,.inventory-item,.skill-setup,.support-card:not(.add-support-card),[data-skill-tooltip],[data-support-tooltip],.skill-primary-socket:not(.empty-skill-slot),[data-hero-trait-support-id],[data-hero-trait-tooltip],[data-tree-extra-row-tooltip],[data-sage-scent-tooltip],.hero-memory-socket.filled,.hero-memory-item,.pactspirit,.kismet-toggle,.micro-quantity,.slate-chip,.slate-piece,.crafted-slate-item,[data-pactspirit-name],[data-pact-node-tooltip],[data-follower-skill-tooltip],[data-follower-tooltip],[data-qol-help]";
let tooltipAnchorX=0,tooltipAnchorY=0;
let tooltipAnchorElement=null;
function savedMemoryAffix(memory,group,index){
  const effect=memory[group]?.[index];if(!effect)return "";
  const fixed=group==="fixedAffixes",tier=memory[fixed?"fixedTiers":"randomTiers"]?.[index],roll=memory[fixed?"fixedRolls":"randomRolls"]?.[index];
  const catalog=fixed&&tier===0?heroMemoryFixedT0AffixesSs13:heroMemoryTierAffixesSs13;
  const match=catalog.find((entry)=>entry.type===memory.type&&entry.kind===(fixed?"Fixed Affix":"Random Affix")&&entry.tier===tier&&memoryAffixKey(entry.baseEffect||entry.effect)===memoryAffixKey(effect));
  const tierEffect=match?.effect||effect,range=memoryRollRange(tierEffect);
  return rolledMemoryAffix(tierEffect,range&&Number.isFinite(roll)?Math.max(range.min,Math.min(range.max,roll)):roll);
}
function memoryAffixRowContent(effect,tier,tagHtml=""){
  return `${Number.isInteger(tier)?affixTierBadge(`T${tier}`):""}<span>${modifierTextMarkup(effect)}${tagHtml}</span>`;
}
// The memory's contribution to its slot's trait level, from the same rule the calculation uses (hero-memory-rules.js).
function memoryTraitLevelText(memory,nonBase){
  const {enhancement,affix,total,capped}=memoryTraitLevelContribution(memory,{nonBase});
  return `+${total}${capped?" (capped)":affix?` (${enhancement} enhancement + ${affix} affix)`:""}`;
}
function heroMemoryTooltipContent(element){
  const id=element.dataset.memoryInventoryId||(element.dataset.memoryTier==="base"?plannerState.hero.baseTraitMemoryId:plannerState.hero.equippedMemoryIds?.[element.dataset.memoryTier]);
  const memory=plannerState.hero.memoryInventory?.find((item)=>item.id===id);
  if(!memory)return null;
  const baseSlotted=plannerState.hero.baseTraitMemoryId===id,reduction=baseSlotted?baseTraitReduction():null;
  const lunar=element.dataset.memoryInventoryId&&!Object.values(plannerState.hero.equippedMemoryIds||{}).includes(id)?lunarPhaseMismatch(memory):null;
  const memoryModel=currentPlanner().heroMemories;
  const equipped=Object.values(plannerState.hero.equippedMemoryIds||{}).includes(id)||(baseSlotted&&reduction!==null);
  const status=(text)=>heroMemoryLineCoverage(memoryModel,id,text,equipped);
  const section=(label,entries)=>entries.length?`<section${label==="Implicit"?` class="memory-implicit ${memory.waxAndWane?"wax-applied":""}"`:""}><h4>${label}</h4>${entries.map((entry)=>typeof entry==="string"?`<p>${modifierTextMarkup(entry)} ${coverageBadge(status(entry))}</p>`:entry.plain?`<p>${modifierTextMarkup(entry.effect)}${entry.tagHtml||""} ${coverageBadge(status(entry.effect))}</p>`:`<div class="memory-affix-row">${memoryAffixRowContent(entry.effect,entry.tier,entry.tagHtml)} ${coverageBadge(entry.status||status(entry.effect))}</div>`).join("")}</section>`:"";
  const fixed=(memory.fixedAffixes||[]).map((_,index)=>({effect:savedMemoryAffix(memory,"fixedAffixes",index),tier:memory.fixedTiers?.[index]})).filter((entry)=>entry.effect);
  const random=(memory.randomAffixes||[]).map((_,index)=>({effect:savedMemoryAffix(memory,"randomAffixes",index),tier:memory.randomTiers?.[index]})).filter((entry)=>entry.effect).map((entry)=>{const line=baseTraitReducedLine(entry.effect,reduction);return {...entry,effect:line.text,tagHtml:line.tagHtml};});
  const implicitText=memoryScaledBaseStat(memory.baseStat,memory.type,memory.enhancementLevel,memory.waxAndWane,memory.rarity);
  const implicitLine=baseTraitReducedLine(implicitText,reduction),implicit=reduction===null?implicitText:{plain:true,effect:implicitLine.text,tagHtml:implicitLine.tagHtml};
  const revival=[memory.waxAndWane?`Wax and Wane · ${waxAndWaneLabel(memory.rarity,memory.enhancementLevel)}`:"",memory.risingMoon?"Rising Moon · fixed affix tier increased":""].filter(Boolean);
  return {memoryHtml:`<div class="memory-tooltip-head"><img src="${heroMemoryIcon(memory.type)}" alt=""><div><strong>${gameName("memory",memory.name||memory.type)}</strong><small>${escapeHtml(t(memoryRarityLabel(memory.rarity||"normal"))).toUpperCase()} · ${escapeHtml(t("HERO MEMORY"))}</small></div></div>${memoryRevivalBadge(memory)}<div class="memory-tooltip-body">${lunar?`<p class="affix-level-warning memory-lunar-refusal">${escapeHtml(lunarPhaseRefusal(lunar))}</p>`:""}<p>Enhancement Level <b>${memory.enhancementLevel}/${memoryMaxEnhancementForRarity(memory.rarity)}</b></p><p>Trait Level <b>${memoryTraitLevelText(memory,!baseSlotted&&Object.values(plannerState.hero.equippedMemoryIds||{}).includes(id))}</b></p>${reduction===null?"":`<p>Base Trait Slot <b>${baseTraitReductionLabel(reduction)} to base stats and random affixes</b></p>`}${section("Implicit",[implicit])}${section("Memory Revival",revival.map(effect=>({effect,status:equipped?"Applied to rolls":"Not equipped"})))}${memory.revivedAffix?`<section><h4>Revived Affix${lunarPhaseRevivedAffixesSs13.includes(normalizeRevivedAffix(memory.revivedAffix))?" · Lunar Phase":""}</h4>${memoryRevivedAffixMarkup(memory)}${memory.revivedAffix==="Ceaseless Tide"?`<p>When equipped on Sing with the Tide: +80% additional Tide Effect and ×0.8 cast speed while in Bard. Movement is not simulated.</p>`:""}${coverageBadge(!equipped?"Not equipped":memory.revivedAffix==="Ceaseless Tide"&&memoryModel.ceaselessTide?"In calc":equippedBaseTraitSlot(plannerState.hero)?.source.id===memory.id?"Enables base slot":(catsNightSafariStatus(currentPlanner(),memory)||revivedAffixCoverage(currentPlanner(),memory))?.status||"Not modeled",(catsNightSafariStatus(currentPlanner(),memory)||revivedAffixCoverage(currentPlanner(),memory))?.reason||"")}</section>`:""}${section("Fixed Affixes",fixed)}${section("Random Affixes",random)}</div><small>${element.dataset.memoryInventoryId?"Right-click to equip or unequip":"Right-click to unequip"}</small>`,rarity:memory.rarity||"normal"};
}
// A linked slate's Judgment boost as the calc reads it (40 + its Effect Increase Multipliers; src/nether-king-authority.js).
function judgmentLinkPercentOf(id){return currentPlanner()?.resolvedSlates?.find((item)=>item.id===id)?.judgmentLinkPercent??JUDGMENT_LINK_EFFECT_PERCENT;}
function slateTooltipContent(element){
  const id=element.dataset.slateId||element.dataset.craftedSlateInventory;
  const slate=slatesForBoard().find((item)=>item.id===id);
  if(!slate)return null;
  const icon=slate.icon||slate.cellIcon||"";
  const pose=slatePlacements[id]||parkedSlates[id]||slate;
  const art=slateArtTransform(slate,Number(pose.rotation)||0,pose.flipX,pose.flipY);
  const rotation=((art.rotation%360)+360)%360,flipX=art.flipX,flipY=art.flipY;
  const affixes=slateAffixes(slate);
  const affected=judgmentAffectedSlateIds(slatesForBoard(),slatePlacements,equippedSlateIds).has(slate.id);
  const authorityMark=authorityMarkedSlates(slatesForBoard(),slatePlacements,[...equippedSlateIds]).get(slate.id)||null;
  const linkPercent=judgmentLinkPercentOf(slate.id);
  const judgmentContext={linked:affected,linkPercent,ownAuthority:Boolean(isActiveJudgment(slate)&&equippedSlateIds.has(slate.id)&&slatePlacements[slate.id])};const displayed=(affix)=>scaleJudgmentAffix(affix,slate.amplifiedPercent||0,judgmentAffixTargetPercent(slate,affix,judgmentContext));
  const limited=new Set(Object.values(divinitySlateAffixesSs13).flat().filter((affix)=>affix.maxDivinityEffect===1).map((affix)=>`${affix.tree}: ${affix.name}: ${affix.effect}`));
  // Max Active copies the calculation left out on this placed slate (the last rows holding each lost key; a whole slate past its count: all).
  const maxOff=equippedSlateIds.has(slate.id)&&slatePlacements[slate.id]?slateMaxActiveOff(slate.id):null, maxOffNotes=maxOff?slateMaxActiveNotes(slate.id):[];
  const maxOffLeft=new Map(); for(const entry of maxOff?.lost||[])if(entry.field==="fixed"||entry.field==="brands")maxOffLeft.set(entry.key,(maxOffLeft.get(entry.key)||0)+1);
  const maxOffRow=(affix)=>{ if(maxOff?.whole)return maxOffNotes[0]; const key=[maxActiveDivinityKey(displayed(affix)),maxActiveDivinityKey(affix)].find((candidate)=>maxOffLeft.get(candidate)>0); if(!key)return ""; maxOffLeft.set(key,maxOffLeft.get(key)-1); return maxOffNotes[maxOff.lost.findIndex((entry)=>entry.key===key)]||""; };
  const renderAffixRows=(entries,offs=[])=>entries.filter(Boolean).map((affix,index)=>[affix,offs[index]||""]).map(([affix,off])=>{
    const core=affix.match(/^(.+?): (Lv\.[12] Core Talent): (.+?)(?:\s+[—–]\s+|$)/);
    return `<li class="${core?"core-slate-affix":""} ${limited.has(affix)?"max-one-divinity":""}${off?" max-active-off":""}">${core?`<strong class="core-slate-badge">${t("Core Talent")}</strong><span class="core-slate-summary">${coloredSlateAffix(`${core[1]}: `)}<span class="keyword-roll-name">${gameName("core",core[3])}</span></span><small class="core-slate-hint">${t("Hold Alt for details")}</small><span class="core-slate-detail">${coloredSlateAffix(displayed(affix))}</span>`:`<span>${slateAffixMarkup(displayed(affix),(line)=>slateLineCoverage(line,equippedSlateIds.has(slate.id)&&!!slatePlacements[slate.id]))}</span>`}<div class="slate-affix-badges">${off?maxActiveOffBadge(off):""}${limited.has(affix)?'<strong class="max-divinity-badge" title="Only one copy of this effect is active across equipped slates">Max active: 1</strong>':""}${netherKingLineNote(affix)?`<strong class="max-divinity-badge" title="${t("Saved before SS14: no SS14 Nether King node has this wording, so it applies as written")}">${escapeHtml(netherKingLineNote(affix))}</strong>`:""}${(()=>{ const placed=equippedSlateIds.has(slate.id)&&!!slatePlacements[slate.id]; if(/^Copies?\b/i.test(affix))return coverageBadge(placed?"In calc":"Not equipped"); const status=slateLineCoverage(displayed(affix),placed,slate.id); const reason=placed&&(status==="Inactive"||status==="No DPS effect")?slateLineCoverageReason(displayed(affix),slate.id):""; return placed?curseLimitedBadge(status,reason?`${status}: ${reason}`:"",displayed(affix)):coverageBadge(status,reason?`${status}: ${reason}`:""); })()}</div></li>`;
  }).join("");
  const template=slate.template||slate.name;
  const craftedGroups=slate.affixes&&!legendaryTalentSlotTypes[template]&&!slate.copyRule?slateCraftedAffixGroups(slate):null;
  const groups=craftedGroups?[["Fixed Affixes",craftedGroups.fixed],["Random Affixes",craftedGroups.random||craftedGroups.brand||[]]]:slate.brands?[["Fixed Affixes",affixes],["Brand Talent Nodes",slate.brands]]:legendaryTalentSlotTypes[template]?[["Talent Affixes",affixes]]:slate.copyRule?[["Fixed Affix",affixes.length?affixes:[slate.copyRule]]]:[["Fixed Affixes",affixes.slice(0,2)],["Random Affixes",affixes.slice(2)]];
  // The lost copies sit on the slate's last rows holding their key (the stronger-copy rule keeps the first on a tie), across its groups.
  const groupOffs=groups.map(([,entries])=>entries.filter(Boolean).map(()=>"")); [...groups.entries()].reverse().forEach(([group,[,entries]])=>{ const rows=entries.filter(Boolean); for(let index=rows.length-1;index>=0;index-=1)groupOffs[group][index]=maxOffRow(rows[index]); });
  const affixSections=groups.map(([title,entries],group)=>{const rows=renderAffixRows(entries,groupOffs[group]);return rows?`<section><h3>${escapeHtml(t(title))}</h3><ul>${rows}</ul></section>`:"";}).join("");
  const copySlate=isCopySlate(slate);
  const placed=equippedSlateIds.has(slate.id)&&!!slatePlacements[slate.id];
  // Talents a Contamination projects onto this slate (src/nether-king-authority.js), at their projected strength, under its own lines.
  const projected=placed?(currentPlanner().resolvedSlates.find(item=>item.id===slate.id)?.projectedAffixSources||[]):[];
  const projectedSection=projected.length?`<section class="slate-copied-affixes slate-projected-affixes"><ul>${projected.map(({affix,effectPercent})=>`<li><div class="copied-affix-meta"><small>${escapeHtml(`Projected from Contamination (${effectPercent<0?"−":"+"}${Math.abs(effectPercent)}%)`)}</small></div><span>${slateAffixMarkup(affix,(line)=>slateLineCoverage(line,placed))}</span>${curseLimitedBadge(slateLineCoverage(affix,placed),"",affix)}</li>`).join("")}</ul></section>`:"";
  const copied=copySlate&&placed?(currentPlanner().resolvedSlates.find(item=>item.id===slate.id)?.copiedAffixSources || []):[];
  // Projected or copied Max Active copies the calculation left out (resolvedSlates drops them from the sources): listed, NOT COUNTED.
  const lostShared=(maxOff?.lost||[]).filter((entry)=>entry.field==="projectedTalents"||entry.field==="copiedTalents").map((entry,index)=>`<section class="slate-copied-affixes slate-projected-affixes max-active-off"><ul><li><div class="copied-affix-meta"><small>${escapeHtml(entry.field==="projectedTalents"?"Projected from Contamination":"Copied")}</small></div><span>${slateAffixMarkup(entry.affix)}</span>${maxActiveOffBadge(maxOffNotes[maxOff.lost.indexOf(entry)]||"")}</li></ul></section>`).join("");
  const copiedSection=copySlate?`<section class="slate-copied-affixes"><h3>${t("Copied affixes")}</h3>${copied.length?`<ul>${copied.map(({source,affix})=>`<li><div class="copied-affix-meta"><small>${gameName("slate",source)}</small><strong class="copied-affix-badge">${t("Copied")}</strong></div><span>${slateAffixMarkup(affix,(line)=>slateLineCoverage(line,placed))}</span>${coverageBadge(slateLineCoverage(affix,placed))}</li>`).join("")}</ul>`:`<p>${placed?"No eligible adjacent affixes to copy.":"Place on the grid to see copied affixes."}</p>`}</section>`:"";
  return {slateHtml:`<div class="slate-tooltip-head ${slateGodFamilyClass(slate.god)}">${icon?`<img src="${escapeHtml(icon)}" alt="" style="transform:scale(${flipX},${flipY}) rotate(${rotation}deg)">`:""}<div><strong>${gameName("slate",slate.name)}</strong><small>${escapeHtml(t("DIVINITY SLATE"))} · ${escapeHtml(t(String(slate.rarity||"magic").toUpperCase()))}</small></div></div>${affected?`<div class="slate-judgment-badge">${escapeHtml(t("Judgment · Affix effect +{percent}%",{percent:linkPercent}))}</div>`:""}${authorityMark?`<div class="slate-judgment-badge">${escapeHtml(authorityMark.label)}</div>`:""}${curseLimitNoteHtml(placed?slateCurseOffReason(slate):"")}${maxOffNotes.map(curseLimitNoteHtml).join("")}<div class="slate-craft-affix-preview">${affixSections||`<p>${copySlate?"Copy effect":"No affixes selected."}</p>`}${projectedSection}${copiedSection}${lostShared}</div>`};
}
// A summon's own Minion skills (src/minion-skill-owners.js: a Spirit Magus's Base, Empower, Enhanced and Ultimate; a Synthetic
// Troop's or a module's skills; the Minion casts them, so they are not board skills): a heading and one line per skill (name,
// then its tags) inside the card's existing effect list. "" for any other skill.
function minionInherentSkillsHtml(summonName){
  const skills=minionInherentSkills(summonName);
  if(!skills.length)return "";
  return `<h4>${gameName("skill",skills[0].minion)} skills:</h4>${skills.map((skill)=>`<p><strong>${gameName("skill",skill.name)}</strong> · ${skill.tags.map((tag)=>gameName("tag",tag)).join(", ")}</p>`).join("")}`;
}
function skillTooltipContent(element){
  const heroSupportId=element.dataset.heroTraitSupportId;
  const boardSetups=skillBoardRows(currentEditedSetups(),plannerState.skills.boardSlots,activeSkillBoardTab,{traitGrants:true});
  const rowSetup=boardSetups[Number(element.dataset.selectorRow)];
  const supportSlot=Number(element.dataset.selectorSupportSlot);
  const supportName=element.dataset.supportTooltip||(Number.isInteger(supportSlot)?rowSetup?.supports?.filter((entry)=>entry.enabled)[supportSlot]?.name:"");
  const skillName=element.dataset.skillTooltip||element.dataset.parentSkill||heroTraitSupportConfig[heroSupportId]?.skill||rowSetup?.name;
  const setup=(element.closest("#skill-groups") ? rowSetup : null)||currentEditedSetups().find((entry)=>entry.name===skillName)||rowSetup;
  const heroInstalled=heroSupportId&&supportName?{...refdataSupportCatalogSs13.find((entry)=>entry.name===supportName),level:plannerState.hero.heroTraitSupportLevels?.[heroSupportId]||20,specialConfig:plannerState.hero.heroTraitSupportConfigs?.[heroSupportId]}:null;
  const installed=heroInstalled||(supportName?setup?.supports.find((entry)=>entry.name===supportName):setup);
  const catalog=supportName?refdataSupportCatalogSs13.find((entry)=>entry.name===supportName):refdataSkillCatalogSs13.find((entry)=>entry.name===skillName);
  if(!installed&&!catalog)return null;
  const name=supportName||skillName, level=installed?.effectiveLevel||installed?.level||catalog?.level||catalog?.baseLevel||20;
  const levelLabel=installed?.baseLevel !== undefined ? skillLevelLabel(installed) : `Lv. ${level}`;
  const tags=catalog?.tags||(!supportName&&setup?.itemGranted?setup.tags:null)||[supportName?"Support":skillRoleLabels[setup?.role]||"Skill"];
  const skillDisplay=!supportName&&catalog?skillDisplaySs13(catalog,level):null;
  const supportDisplay=supportName&&catalog?supportDisplaySs13(catalog,level):null;
  const facts=skillDisplay?.facts||supportDisplay?.facts||[];
  const detailEffects=installed?.displayEffects||installed?.effects||catalog?.effects||[];
  const observed=setup&&!supportName?Object.entries(setup.observed||setup.databaseLevel20||{}).slice(0,5).map(([key,value])=>`${titleCase(key)}: ${Array.isArray(value)?value.join("–"):value}`):[];
  const effects=skillDisplay?.effects?.length?skillDisplay.effects:supportDisplay?.effects?.length?supportDisplay.effects:detailEffects.length?detailEffects:observed;
  const icon=supportName?(catalog?.icon||tliArt.supports[name]):(catalog?.icon||tliArt.skills[name]);
  const specialTiers=supportName?configurableSupportTierData(name):null;
  const progressionTiers=supportName?progressionSupportTierData(name):null;
  const specialConfig=(specialTiers||progressionTiers)?(normalizeProgressionSupportConfig(name,installed?.specialConfig)||defaultConfigurableSupportConfig(name, installed?.effects||catalog?.effects)):null;
  const specialTier=specialTiers?.find((entry)=>entry.tier===specialConfig?.tier);
  const progressionTier=progressionTiers?.find((entry)=>entry.tier===specialConfig?.tier);
  const secondaryTiers=supportName?activationMediumSecondaryTierData(name):null;
  const secondaryTier=secondaryTiers?.find((entry)=>entry.tier===specialConfig?.secondaryTier);
  const headerMeta=Number.isFinite(specialConfig?.stars)?`<small class="special-support-stars" aria-label="${specialConfig.stars} stars">${"★".repeat(specialConfig.stars)}${"☆".repeat(5-specialConfig.stars)} <em>${specialConfig.stars}/5</em></small><small>${levelLabel}</small>`:`<small>${specialConfig ? `Tier ${specialConfig.tier} · ${levelLabel}` : !supportName && setup ? skillLevelLabel(setup) : levelLabel}</small>`;
  const effectReference=skillDisplay?.effectEstimate?`<p class="skill-effect-reference">${escapeHtml(skillDisplay.effectEstimate)}</p>`:(skillDisplay&&!skillDisplay.hasLevelProgression||supportDisplay&&!supportDisplay.hasLevelProgression&&!specialTier&&!progressionTier)&&level!==20?"":"";
  const displayEffects=specialConfig&&progressionTier
    ? supportTierDisplayLines(name,specialConfig,{starLine:progressionSupportHasStars(name)?`Star level · +${specialSupportStarBonusFor(name,specialConfig.stars)}% additional damage`:null})
    : specialConfig&&specialTier
    ? [...(name==="Activation Medium: Spell Burst"?[supportDisplay?.effects?.[0]||catalog?.effects?.[0]||"Triggers the supported skill when activating Spell Burst. Interval: 0.1s"]:[]),...(secondaryTier?[`Activation affix · T${specialConfig.secondaryTier} · Prepares the supported skill every ${specialConfig.secondaryRoll} s`]:[]),`T${specialConfig.tier} · ${specialConfig.roll >= 0 ? "+" : ""}${specialConfig.roll}% ${specialConfig.rollKind ? `additional ${specialConfig.rollKind === "cooldown" ? "Cooldown Recovery Speed" : "Duration"} for the supported skill` : specialTier.effect}`,...(Number.isFinite(specialConfig.stars)?[`Star bonus · ${specialConfig.stars} ★ · +${specialSupportStarBonusFor(name,specialConfig.stars)}% additional damage`]:[])]
    : effects;
  const isAura=!supportName&&(catalog?.role==="aura"||setup?.role==="aura");
  const supportCoverageArgs={skillName:setup?.name||skillName,supportName,installed:Boolean(installed),enabled:!(setup?.enabled===false||installed?.enabled===false)}, supportClauses=supportName?supportClauseCoverage(currentPlanner(),supportCoverageArgs):[], supportOverall=supportName?classifySkillCoverage(currentPlanner(),supportCoverageArgs):null, supportLineBadge=(line)=>{const lineCoverage=supportLineCoverage(supportClauses,line,supportOverall);return lineCoverage?` ${coverageBadge(lineCoverage.status,lineCoverage.reason?`${lineCoverage.status}: ${lineCoverage.reason}`:"")}`:"";}, supportLineText=(line)=>supportLineCoverage(supportClauses,line,null)?.displayText||line, effectsHtml=`${effectReference}<div class="skill-tooltip-effect-list"><h4>${gameName((supportName?"support":"skill"),name)}:</h4>${(displayEffects.length?displayEffects:[t("No further level-scaling details.")]).map((effect)=>`<p>${supportName?String(effect).split("\n").map((line)=>`${supportTierLineHtml(supportLineText(line),(text)=>translatedHighlight("support",text,highlightedSupportEffect(text)))}${supportLineBadge(line)}`).join("\n"):isAura?translatedHighlight("skill",effect,highlightedAuraEffect(effect)):translatedHighlight("skill",effect,highlightedSkillEffect(effect,name))}</p>`).join("")}${supportName?"":minionInherentSkillsHtml(name)}</div>`;
  const coverage=classifySkillCoverage(currentPlanner(),{skillName:supportName?(setup?.name||skillName):name,supportName:supportName||"",installed:Boolean(installed),enabled:!(setup?.enabled===false||installed?.enabled===false)});
  return {supportTooltip:Boolean(supportName),auraTooltip:isAura,skillHtml:`<div class="skill-tooltip-head"><img src="${icon||""}" alt=""><div><strong>${gameName((supportName?"support":"skill"),name)}</strong>${headerMeta}</div></div><div class="skill-tooltip-tags">${tags.map((tag)=>`<span>${gameName("tag",tag)}</span>`).join("")}${coverageBadge(coverage.status,coverage.reason?`${coverage.status}: ${coverage.reason}`:"")}</div>${!supportName&&curseSkillOverLimit(name)?curseLimitNoteHtml(curseLimitState()?.warning):""}${traitGrantNoteHtml(installed)}${!supportName&&setup?.itemGranted?`<p class="trait-grant-note">${escapeHtml(`Granted by ${setup.itemGranted.item}${setup.itemGranted.replaces?` — replaces ${setup.itemGranted.replaces}`:""}`)}</p>`:""}${!supportName&&setup?grantedSupportsListHtml(setup):""}<div class="skill-tooltip-facts">${facts.map(([label,value])=>`<div class="${label==="Effectiveness of Added Damage"?"skill-added-damage-stat":""}"><span>${escapeHtml(t(String(label)))}</span><b>${label==="Main Stat"?gameName("tag",String(value)):escapeHtml(String(value))}</b></div>`).join("")}</div>${!supportName&&setup?moduleAffixTooltipHtml(setup):""}${effectsHtml}${!supportName&&setup?skillUptimeHtml(currentPlanner().skillUptime?.[setup.setupKey],escapeHtml):""}${!supportName&&setup?minionSkillRatesHtml(summonMinionSkillRates(currentPlanner(),setup.setupKey),escapeHtml):""}${catalog?.source||setup?.source?`<small class="skill-tooltip-source">${heroSupportId||element.dataset.carinoSupportSlot!==undefined?"Click to edit · Right-click to remove":"Hover details"}</small>`:""}`};
}
// A support display line with its tier prefix ("T1 · …", "Main affix · T0 · …") drawn as the gear tooltips' coloured tier chip (user
// request 2026-12-04; src/support-crafter.js supportTierLineParts); `render` draws the rest of the line (a line without a tier, as is).
function supportTierLineHtml(line,render){ const parts=supportTierLineParts(line); return parts?`<span class="support-tier-line">${affixTierBadge(`T${parts.tier}`)}<span>${render(parts.text)}</span></span>`:render(line); }
function gearTooltipContent(element) {
  const inventoryId=element.dataset.equipInventory;
  const item=inventoryId?inventoryItems().find((entry)=>entry.id===inventoryId):currentEquipmentImpact().allItems.find((entry)=>entry.slot===element.dataset.equipmentSlot);
  if(!item||(!inventoryId&&disabledEquipmentSlots.has(item.slot))) return null;
  const rarity=titleCase(itemDisplayRarity(item));
  const active=inventoryId?isItemEquipped(item):!disabledEquipmentSlots.has(item.slot);
  const impact=currentEquipmentImpact();
  const corrodedIndices=new Set(item.corrodedModifierIndices||[]), kindCodes={Implicit:"I","Implicit · Corroded":"I","Base Affix":"BA","Belt Blend":"BL","TOWER Sequence":"TS",Prefix:"P",Suffix:"S","Legendary Mod":"L","Corrosion Implicit":"C",Affix:"A"};
  const sections=itemModifierSections(item).map((section)=>({...section,entries:section.entries.map((entry)=>{ const corroded=entry.tone==="corrosion"||corrodedIndices.has(entry.index), legendary=entry.tone==="legendary"||entry.badge==="L"; const status=gearLineCoverage(item,entry.text,active,currentPlanner().block,currentPlanner().lowResources,currentPlanner().blurEffects), curseReason=active?curseLineLeftOutReason(entry.text,item):"", coreReason=active&&(status==="Inactive"||status==="No DPS effect")?gearLineCoverageReason(item,entry.text):(active?gearCopyReason(item,entry.text):"");const parts=keywordRollParts(String(entry.text??"").replace(/(\d)\s+%/g,"$1%"))?null:gearJoinedLineParts(item,entry.text,active,currentPlanner().block,currentPlanner().lowResources,currentPlanner().blurEffects);return {...entry,legendary,status,parts,curseReason,coreReason,tone:corroded?"corrosion":status==="In calc"?"calculated":"pending",kind:corroded?"C":kindCodes[section.label]||"A"}; })}));
  return {title:item.name,rarity:itemCardRarity(rarity.toLowerCase(),item).split(" ")[0],sixAffix:hasSixCraftAffixes(item),priceless:Boolean(pricelessClass(item)),itemLevel100:Boolean(itemLevel100Class(item)),html:`${aemberOriginBadge(item)}<div class="gear-tooltip-head"><img src="${gearIcon(item)}" alt=""><strong>${gameName("item",item.name)}</strong><div><span>${gameName("itemType",item.base||titleCase(item.slot))}</span><em class="${rarity.toLowerCase()}">${escapeHtml(t(rarity))}</em></div></div><div class="gear-tooltip-body">${curseLimitNoteHtml(sections.flatMap((section)=>section.entries).find((row)=>row.curseReason)?.curseReason)}<span class="gear-level">${escapeHtml(t("Require Lv {level}",{level:item.level||1}))}</span>${item.energy&&equipmentEnergyAllowed(item.slot)?`<span class="gear-energy">${item.energy} ${escapeHtml(t("Equipment Energy"))}</span>`:""}<div class="tooltip-mod-sections">${sections.map((section)=>`<section><h4>${escapeHtml(t(section.label))}${section.detail?`<small>${gameLineHtml("item",section.detail)}</small>`:""}</h4>${section.entries.length?`<ul>${section.entries.map((row)=>`<li class="${row.legendary?"legendary-affix ":""}${row.tone==="corrosion"?"corrosion-affix":""}">${row.badge?itemLineBadge(row):`<i>${row.kind}</i>`}${row.parts?`<span>${gearJoinedPartsMarkup(row.parts)}</span>`:`<span>${modifierTextMarkup(row.text,(line)=>gearLineCoverage(item,line,active,currentPlanner().block,currentPlanner().lowResources,currentPlanner().blurEffects))}</span><b class="${row.status==="In calc"?"calculated":neutralStatuses.has(row.status)?"neutral":"pending"}"${row.curseReason||row.coreReason?` title="${escapeHtml(`${t(row.status)}: ${row.curseReason||row.coreReason}`)}"`:""}>${escapeHtml(t(row.status))}</b>`}</li>`).join("")}</ul>`:""}</section>`).join("")||`<p>${t("No modifiers configured")}</p>`}</div></div><small>${t(inventoryId?"Click to manage · Right-click to equip":"Click to inspect · Right-click to unequip")}</small>`};
}
function sageScentTooltipContent(element){
  const kind=element.dataset.sageScentTooltip, isElixir=kind==="elixir"||kind==="specialElixir";
  const name=kind==="specialElixir"?sageSpecialElixir()?.name:plannerState.hero.sageScent?.[kind];
  const entry=isElixir?sageElixirsSs13.find((item)=>item.name===name):sageScentList(kind)?.find((item)=>item.name===name);
  if(!entry)return null;
  const label=isElixir?"Elixir Skill":`${titleCase(kind==="specialFunctional"?"functional":kind)} Ingredient`;
  const inactiveNote=kind==="specialFunctional"?currentPlanner()?.lineEffects?.state?.sage?.specialFunctionalNote||"":"";
  const tags=isElixir?entry.tags||[]:[];
  // The Elixir at the bottle's level (src/elixir-model.js), like the skill tooltips; Ingredients keep their description.
  const elixirCatalog=isElixir?refdataSkillCatalogSs13.find((item)=>item.name===name)||null:null;
  const elixirLevel=isElixir?(currentPlanner()?.lineEffects?.combat?.elixir?.setups||[]).find((setup)=>kind==="elixir"?setup.bottle==="basic":setup.name===name)?.level:null;
  const lines=(elixirCatalog?skillDisplaySs13(elixirCatalog,elixirLevel).effects.join("\n"):entry.description||"").split("\n").map((line)=>line.trim()).filter(Boolean);
  return {scentHtml:`<div class="sage-tooltip-head"><img src="${escapeHtml(entry.icon)}" alt=""><div><small>${escapeHtml(label)}</small><strong>${gameName("ingredient",entry.name)}</strong></div></div>${tags.length?`<div class="sage-tooltip-tags">${tags.map((tag)=>`<span>${gameName("tag",tag)}</span>`).join("")}</div>`:""}<div class="sage-tooltip-effects">${lines.map((line)=>`<p>${gameLineHtml("ingredient",line)}</p>`).join("")}${inactiveNote?`<p>${coverageBadge("Inactive",inactiveNote)} ${escapeHtml(inactiveNote)}</p>`:""}</div><small class="sage-tooltip-hint">${t("Click to change")}</small>`};
}
function damageSourceTooltipContent(element) {
  const source = element.dataset.damageSource;
  const category = element.dataset.damageCategory || "";
  if (source === "Total Intelligence (0.5% per point)") {
    const planner = currentPlanner();
    const memory = planner.heroMemories?.totals?.["intelligence:flat"] || 0;
    const gear = planner.equipment?.candidate?.["intelligence:flat"] || 0;
    return { title: "Intelligence damage bonus", body: "Hero memories: " + memory + "\nEquipment: " + gear + "\nModeled total: " + (memory + gear) + " Intelligence\nOne additional damage factor: +" + (memory + gear) * 0.5 + "%" };
  }
  if (source === "Slates: additional Max Damage") return { title: "Additional Max Damage", body: "Raises the upper roll of Scorching Beam hits. The lower roll is unchanged. The equipped Fallen Starlight value already includes Judgment's increase; Prairie does not copy this affix. Ignite uses a separate base-damage attribute." };
  if (source.startsWith("Core talent: ")) {
    const name=source.slice("Core talent: ".length);
    const core=Object.values(allProfessionTalentCatalogueSs13).flatMap(panel=>panel.coreTalents||[]).find(core=>core.name===name);
    return { title:name, body:core?.description||"Core talent contribution" };
  }
  if (source.startsWith("Hero memor")) {
    const memories = currentPlanner().heroMemories;
    const line = memories.lines.find(line => source === line.source + ": " + line.text || source === line.source + ": Intelligence");
    if (line) return heroMemoryTooltipContent({ dataset: { memoryInventoryId: line.memoryId } });
    return { title: source, body: memories.lines.filter(line => line.stat === "intelligence").map(line => line.source + ": " + line.text).join("\n") };
  }
  const planner = currentPlanner();
  const proxy = (className, dataset) => {
    const target = document.createElement("span");
    target.className = className;
    Object.assign(target.dataset, dataset);
    return plannerTooltipContent(target);
  };
  const support = source.startsWith("Support: ") ? source.slice(9)
    : /Disintegrate/.test(source) ? "Scorching Beam: Disintegrate (Noble)"
    : source.endsWith(" support") ? source.slice(0, -8) : null;
  if (support) return proxy("", { supportTooltip: support, parentSkill: "Scorching Beam" });
  if (source.startsWith("Aura: ")) {
    const family = source.slice(6);
    const setup = planner.activation.setups.find((entry) => planner.activation.activeNames.has(entry.name) && (entry.name === family || entry.name === `Precise: ${family}`));
    if (setup) return proxy("", { skillTooltip: setup.name });
  }
  const skill = planner.activation.setups.find((entry) => source === entry.name || source.startsWith(`${entry.name} level `) || source.startsWith(`${entry.name} average `));
  if (skill) return proxy("", { skillTooltip: skill.name });
  const traitName = /Selena level 10|Bard state|Tide effect|Enemy On the Tide/.test(source) ? "Sing with the Tide"
    : source.startsWith("Idyll of the Tide") ? "Idyll of the Tide" : source;
  const trait = [...document.querySelectorAll("[data-hero-trait-tooltip]")].find((entry) => entry.dataset.heroTraitTooltip === traitName);
  if (trait) return plannerTooltipContent(trait);
  const heroTrait = allHeroTraitsSs13[plannerState.hero.selectedHeroId]?.traits.find((entry) => entry.name === traitName);
  const treeRow = heroTreeSelections(plannerState.hero).indexOf(traitName);
  if (heroTrait) return proxy("", { heroTraitTooltip: traitName, heroTraitLevelKey: heroTrait.level <= 1 ? "base" : treeRow >= 0 ? treeRowLevelKey(plannerState.hero.selectedHeroId, treeRow) : `level${heroTrait.level}` });
  const namedGear = planner.equipment.candidateItems.filter((item) => source === item.name || source.startsWith(`${item.name}:`));
  if (namedGear.length === 1) return proxy("equipment-item", { equipmentSlot: namedGear[0].slot });
  const namedSlate = slatesForBoard().find((item) => source === item.name);
  if (namedSlate) return proxy("slate-piece", { slateId: namedSlate.id });
  if (source.startsWith("Kismet: ")) {
    const name = source.slice(8);
    const slot = Object.entries(plannerState.pacts.kismetSlots || {}).find(([, item]) => item.name === source || item.name === name);
    if (slot) return proxy("", { pactNodeTooltip: "", kismetNode: slot[0], nodeName: "Equipped Kismet" });
    const kismet = kismetCatalogSs13.find((item) => item.name === source || item.name === name);
    if (kismet) return { title: name, body: (kismet.affixes || []).join("\n") };
  }
  const keyMap = [
    [/base ignite/i, "baseIgniteDamage"], [/fire damage over time/i, "fireDamageOverTimePercent"],
    [/damage over time/i, "damageOverTimePercent"], [/elemental damage/i, "elementalDamagePercent"],
    [/ailment damage enhancement/i, "ailmentDamageEnhancementPercent"], [/intelligence/i, "intelligence"],
    [/fire infiltration/i, "inflictsFireInfiltrationAgainstIgnited"],
    [/additional ignite/i, "additionalIgniteDamagePercent"], [/additional fire/i, "additionalFireDamagePercent"],
    [/affliction effect/i, "afflictionEffectPercent"], [/reaping recovery/i, "reapingRecoverySpeedPercent"],
    [/reaping duration/i, "reapingDurationPercent"], [/damage/i, "damagePercent"]
  ];
  const stat = keyMap.find(([pattern]) => pattern.test(`${source} ${category}`))?.[1];
  const contributors = [];
  if (/^Equipment|^Equipped gear/.test(source) && stat) {
    const rows = collectNormalizedGearModifiers(planner.equipment.candidateItems).filter((item) => item.stat === stat);
    contributors.push(...rows.map((item) => `${item.source} (${equipmentSlots.find(([slot]) => slot === item.slot)?.[1] || item.slot})\n${item.text}`));
  } else if (namedGear.length > 1) {
    contributors.push(...namedGear.map((item) => `${item.name} (${equipmentSlots.find(([slot]) => slot === item.slot)?.[1] || item.slot})\n${(item.modifiers || []).join("\n")}`));
  } else if (/^Talent/.test(source) && stat) {
    const candidate = resolveTalentCandidate(selenaScorchingBeamTalentSetupSs13, allProfessionTalentCatalogueSs13, planner.state.talentRanks, planner.state.talents);
    for (const panel of candidate.setup.panels) for (const node of panel.allocatedNodes) {
      const value = (node.effectsPerRank?.[stat] || node.effects?.[stat] || 0) * (node.effectsPerRank ? node.rank : 1);
      if (node.rank > 0 && value) contributors.push(`${panel.name} · node ${node.coordinate} · rank ${node.rank}\n${formatEffect(stat, value)}`);
    }
  } else if (/^Divinity Slate/.test(source)) {
    const words = stat ? effectLabel(stat).replace(/percent|flat/gi, "").trim() : category;
    for (const slate of slatesForBoard().filter((item) => equippedSlateIds.has(item.id))) {
      const affixes = [...(slate.fixed || slate.affixes || []), ...(slate.brands || []), ...(slate.copiedTalents || [])].filter((line) => words && line.toLowerCase().includes(words.toLowerCase()));
      if (affixes.length) contributors.push(`${slate.name}\n${affixes.join("\n")}`);
    }
  } else if (/^Pacts/.test(source)) {
    const words = /additional damage/i.test(source) ? "additional damage" : stat ? effectLabel(stat) : category;
    for (const node of document.querySelectorAll("[data-pact-node-tooltip]")) {
      if (node.getAttribute("aria-pressed") !== "true") continue;
      const effect = node.dataset.nodeEffect || "";
      const matches = /additional damage/i.test(source) ? /^\+[\d.]+% additional damage$/i.test(effect.trim()) : words && effect.toLowerCase().includes(words.toLowerCase());
      if (matches) contributors.push(`${node.dataset.nodeName}\n${effect}`);
    }
    if (planner.state.pacts.kismetSlotMode && /additional damage/i.test(source)) for (const name of planner.state.pacts.selectedSpirits || []) {
      if (!name || planner.state.pacts.activeSpirits[name] === false) continue;
      const sequence = orderedPactspiritNodes(pactspiritTreesSs13[name] || []);
      const outer = sequence.findIndex((node) => node.ring === "outer");
      if (planner.state.pacts.nativeNodeQuantities[`${name}:${outer}`] !== 1) continue;
      const effects = pactspiritEffectsAtLevel(name, selectedPactspiritLevel(name)).filter((line) => /^\+[\d.]+% additional damage$/i.test(line));
      if (effects.length) contributors.push(`${name}\n${effects.join("\n")}`);
    }
    if (!planner.state.pacts.kismetSlotMode) for (const spirit of selenaScorchingBeamPactsSs13.pactspirits) {
      if (planner.state.pacts.activeSpirits[spirit.name] === false) continue;
      for (const node of spirit.unreplacedNativeNodes) {
        const quantity = planner.state.pacts.nativeNodeQuantities[`${spirit.name}:${node.name}`] ?? node.quantity;
        if (quantity && node.effectsPerNode[stat]) contributors.push(`${spirit.name} · ${node.name} ×${quantity}\n${formatEffect(stat, node.effectsPerNode[stat] * quantity)}`);
      }
      if (/additional damage/i.test(source)) {
        const effects = pactspiritEffectsAtLevel(spirit.name, selectedPactspiritLevel(spirit.name)).filter((line) => /^\+[\d.]+% additional damage$/i.test(line));
        if (effects.length) contributors.push(`${spirit.name}\n${effects.join("\n")}`);
      }
    }
    if (/reaping duration/i.test(category)) contributors.push(`Reaping Duration Fate nodes ×${planner.state.pacts.reapingDurationQuantity ?? 5}\n+12% Reaping Duration per node`);
  }
  return { title: source, body: contributors.length ? contributors.join("\n\n") : `${category || "Damage source"}\nThis row combines the selected planner sources. Its contribution is shown in the damage path.` };
}

function plannerTooltipContent(element) {
  if(element.matches("[data-tree-extra-row-tooltip]"))return {traitHtml:treeExtraRowTooltipHtml()};
  if(element.matches("[data-qol-help]"))return {qolHtml:qolHelpTooltipHtml(element.dataset.qolHelp)};
  // The stats sidebar's damage rows: one damage-limit tooltip in the skill tooltip's slate look (user decision 2026-12-01).
  // The kill-time dropdowns' own hovers (src/kill-time-tooltip.js): the tier box shows the tier's checks, the boss box the chosen boss
  // (the damage rows keep their damage-limit hover); hidden while a kill-time dropdown is open.
  if(element.matches("[data-kill-time]")){if(document.querySelector(".killtime-popover:not([hidden])"))return null;const html=element.dataset.killTime==="boss"?killTimeBossTooltipHtml(sidebarKillTimeView):killTimeTooltipHtml(sidebarKillTimeView);return html?{skillHtml:html,damageLimit:true}:null;}
  if(element.matches("[data-damage-limit]")){const html=sidebarDamageLimitHtml(sidebarDamageView);return html?{skillHtml:html,damageLimit:true}:null;}
  if(element.matches("[data-damage-source]"))return damageSourceTooltipContent(element);
  if(element.matches("[data-sage-scent-tooltip]"))return sageScentTooltipContent(element);
  if(element.matches(".core-talent")){
    const panel=element.dataset.corePanel?allTalentPanelsSs13.find((entry)=>entry.name===element.dataset.corePanel):currentTalentPanel(),isPrism=element.classList.contains("prism");
    const installed=isPrism?(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel.name]):null;
    const threshold=Number(element.dataset.coreSlot||0);
    const selectedName=plannerState.talents.coreSelections[`${panel.name}:${threshold}`];
    const core=isPrism?null:panel.coreTalents.find((item)=>item.unlockPoints===threshold&&item.name===selectedName);
    if(isPrism&&!installed)return null;
    const title=isPrism?installed.base:core?.name||`${threshold}-point Core Talent`;
    const icon=isPrism?prismIcon(installed):core&&(tliArt.coreTalents[core.name]||core.icon);
    const description=isPrism?prismBaseEffect(installed.type,installed.base,installed.legendaryAffix,installed.baseAffix):core?.description||"Choose a core talent to view its effects.";
    const lines=description.split(/\s*\|\s*|\n/).map((line)=>line.trim()).filter(Boolean);
    const label=isPrism?(prismReplacesCore(installed)?"Prism core override":"Separate prism effect"):`Core talent · ${threshold} points`;
    const badge=isPrism?"Prism":core?"Selected":element.classList.contains("locked")?"Locked":"Open";
    // The Overview is read-only: its cores say "Selected" without the click hint.
    const footer=isPrism?"Base prism effect":core?(element.closest("#overview-board")?"Selected":"Selected · Click to change"):element.classList.contains("locked")?`Requires ${threshold} points in ${panel.name}`:"Click to select a core talent";
    // A core's lines read as clauses: an Inactive line beside In calc lines is a clause not in force (coreLinesCoverage), its reason in the title.
    const coreLines=!isPrism&&core&&!modeledCoreTalents.includes(core.name)&&core.name!=="Daze"?coreLinesCoverage(lines):null;
    const coreStatus=core?.name==="Subtle Impact"&&!currentPlanner().conditions.blur?(currentPlanner().blurSources.some(source=>source.available)?"Inactive":"Missing Blur source"):!core&&!installed?"Not selected":isPrism?prismAffixCoverage(installed,"base"):core?.name==="Daze"?dazeStatus(currentPlanner()):modeledCoreTalents.includes(core?.name)?"In calc":coreLines.status;
    return {talentType:isPrism?"prism-core":"core",basicTalentHtml:`<div class="basic-talent-head"><span class="basic-talent-icon">${icon?`<img src="${escapeHtml(icon)}" alt="">`:"✦"}</span><div><small>${escapeHtml(label)}</small><strong>${gameName("talent",title)}</strong></div><b>${escapeHtml(t(badge))}</b></div><div class="basic-talent-body core-talent-body">${lines.map((line)=>`<p>${isPrism?modifierTextMarkup(line,()=>coreStatus):gameLineHtml("talent",line)}</p>`).join("")}${coverageBadge(coreStatus,isPrism?prismAffixCoverageReason(installed,"base"):coreLines?.status===coreStatus?coreLines.reason:"")}${core?.name==="Subtle Impact"?`<p>Damage over time only · Requires a Blur grant in the build and Blur enabled in Configuration. Conditional uptime is assumed.</p>`:core?.name==="Fueling"?`<p>${t("Nearby target assumed · Fire Resistance fixed at 0%.")}</p>`:core?.name==="True Flame"?`<p>${t("Fire hits only · Requires a modeled Ignite source and uses configured average Affliction.")}</p>`:""}</div><footer>${escapeHtml(footer)}</footer>`};
  }
  if(element.matches("[data-pact-node-tooltip]")){
    const {nodeName,nodeEffect,nodeRing,nodeIcon}=element.dataset;
    const limitNote=plannerState.pacts.kismetSlotMode?pactLimitNote(element.dataset.kismetNode||element.dataset.pactNodeAllocate||"",{allocateBlock:element.dataset.pactLimitBlock||null}):"";
    const equipped=plannerState.pacts.kismetSlots?.[element.dataset.kismetNode],kismet=kismetCatalogSs13.find((item)=>item.name===equipped?.name),kismetBoost=kismet?microFateEffectScale(plannerState.pacts,element.dataset.kismetNode):null;
    if(kismet)return {rarity:kismet.rarity==="Rare"?"magic":kismet.rarity.toLowerCase(),pactHtml:`<div class="pact-tooltip-head"><img src="${kismet.icon}" alt=""><div><strong>${gameName("kismet",kismet.name)}</strong><small>${escapeHtml(t(kismet.rarity))} · ${currentLanguage()==="en"?`${kismet.kind} Kismet`:escapeHtml(t(kismet.kind==="micro"?"Micro Kismet":"Medium Kismet"))}${starTrailNote(kismetBoost)?` · ${starTrailNote(kismetBoost)}`:""}</small></div></div>${limitNote}<ul class="pact-tooltip-rewards">${kismetAffixesWithRolls(kismet,equipped.rolls).map((affix)=>`<li>${keywordRollParts(affix)?modifierTextMarkup(affix):kismetBoost&&kismetBoost.scale!==1?boostedKismetAffixHtml(affix,kismetBoost):gameLineHtml("kismet",affix)} ${curseBadge(kismetAffixCoverage(affix,{key:element.dataset.kismetNode}),affix)}</li>`).join("")}</ul><footer>${plannerState.pacts.kismetSlotMode?(element.classList.contains("pact-tree-extra")?"Right-click to edit or clear":"Left-click to allocate · Right-click to edit or clear"):"Click to edit · Right-click to remove"} · Replaces ${gameName("pactNode",nodeName)}</footer>`};
    const spiritName=element.closest(".pact-slot")?.querySelector("[data-pactspirit-name]")?.dataset.pactspiritName;
    const level=spiritName?selectedPactspiritLevel(spiritName):1;
    const rewards=nodeRing==="outer"&&spiritName?pactspiritEffectsAtLevel(spiritName,level):[];
    const spiritRarity=pactspiritCatalogSs13.find((spirit)=>spirit.name===spiritName)?.rarity.toLowerCase();
    return {rarity:spiritRarity,pactHtml:`<div class="pact-tooltip-head">${nodeIcon?`<img src="${nodeIcon}" alt="">`:""}<div><strong>${gameName("pactNode",nodeName)}</strong><small>${nodeRing==="inner"?"Micro node":nodeRing==="mid"?"Medium node":nodeRing==="outer"?"Outer node":"Fate slot"}</small></div></div>${rewards.length?`<h4>${t("Level {level} bonuses", { level })}</h4><ul class="pact-tooltip-rewards">${rewards.map((effect)=>`<li>${modifierTextMarkup(effect)} ${curseBadge(pactEffectCoverage(effect),effect)}</li>`).join("")}</ul>`:nodeEffect?`<p>${modifierTextMarkup(nodeEffect)} ${curseBadge(pactEffectCoverage(nodeEffect),nodeEffect)}</p>`:""}${limitNote}<footer>${plannerState.pacts.kismetSlotMode?`Left-click to ${element.getAttribute("aria-pressed")==="true"?"refund":"allocate"}${nodeRing==="destiny"?" · Right-click to configure Fate slots":kismetKindForRing(nodeRing)?" · Right-click to add a Kismet":""}`:nodeRing==="destiny"?"Click to unlock extra Fate slots · Right-click to remove them":kismetKindForRing(nodeRing)?"Click to craft a Kismet · Right-click to remove":"Outer node"}</footer>`};
  }
  if(element.matches("[data-pactspirit-name]")){
    const entry=pactspiritCatalogSs13.find((spirit)=>spirit.name===element.dataset.pactspiritName);
    if(!entry)return null;
    const outer=pactspiritTreesSs13[entry.name]?.find((node)=>node.ring==="outer");
    const level=selectedPactspiritLevel(entry.name),rewards=pactspiritEffectsAtLevel(entry.name,level);
    return {rarity:entry.rarity.toLowerCase(),pactHtml:`<div class="pact-tooltip-head"><img src="${entry.icon}" alt=""><div><strong>${gameName("pact",entry.name)}</strong><small>${t(entry.category)} · ${t(entry.rarity)} · ${t("Level {level}", { level })}</small></div></div><h4>${t("Pactspirit overview")}</h4><p>${gameLineHtml("pact",entry.description)}</p>${entry.rarity!=="Magic"?`<p>Unlock ${entry.rarity==="Legendary"?2:1} Pact Node${entry.rarity==="Legendary"?"s":""} in advance</p>`:""}${outer?`<section class="pact-tooltip-feature"><img src="${outer.icon}" alt=""><strong>${gameName("pactNode",outer.name)}</strong></section>`:""}<h4>${t("Level {level} bonuses", { level })}</h4>${rewards.length?`<ul class="pact-tooltip-rewards">${rewards.map((effect)=>`<li>${modifierTextMarkup(effect)}</li>`).join("")}</ul>`:'<p>No level bonus listed.</p>'}${element.closest("#overview-board")?"":"<footer>Click to change · Right-click to remove</footer>"}`};
  }
  if(element.matches(".hero-memory-socket.filled,.hero-memory-item"))return heroMemoryTooltipContent(element);
  if(element.matches(".slate-piece,.crafted-slate-item"))return slateTooltipContent(element);
  if(element.matches("[data-follower-skill-tooltip]")){ const traitHtml=followerSkillTooltipHtml(element.dataset.followerSkillTooltip,{state:plannerState,planner:currentPlanner()}); return traitHtml?{traitHtml,rarity:followerTooltipRarity({state:plannerState,skillName:element.dataset.followerSkillTooltip}),followerTooltip:true}:null; }
  if(element.matches("[data-follower-tooltip]")){ const rarityId=element.dataset.followerTooltipRarity||null, traitHtml=followerTooltipHtml(element.dataset.followerTooltip,{state:plannerState,planner:currentPlanner(),rarityId}); return traitHtml?{traitHtml,rarity:followerTooltipRarity({state:plannerState,followerId:element.dataset.followerTooltip,rarityId}),followerTooltip:true}:null; }
  if(element.matches("[data-hero-trait-tooltip]")){
    const hero=heroById(plannerState.hero.selectedHeroId), trait=hero&&allHeroTraitsSs13[hero.id]?.traits.find((item)=>item.name===element.dataset.heroTraitTooltip);
    if(!trait)return null;
    const levelKey=element.dataset.heroTraitLevelKey||"base";
    const traitLevel=heroTraitTooltipLevel(levelKey);
    const emphasize=(line)=>{
      const progression=/\(([^()]*(?:\/)[^()]*)\)(%?)/g;
      let html="", offset=0;
      for(const match of line.matchAll(progression)){
        html+=traitKeywordTextHtml(hero.id,line.slice(offset,match.index));
        const values=match[1].split("/"), activeIndex=Math.min(values.length-1,traitLevel-1);
        html+=`<span class="trait-progression">(${values.map((value,index)=>`<${index===activeIndex?"b":"span"} class="${index===activeIndex?"trait-current-value":"trait-other-value"}">${escapeHtml(value.trim())}</${index===activeIndex?"b":"span"}>`).join('<span class="trait-separator">/</span>')})${escapeHtml(match[2])}</span>`;
        offset=match.index+match[0].length;
      }
      return html+traitKeywordTextHtml(hero.id,line.slice(offset));
    };
    const description=levelKey==="base"?baseTraitDescriptionForLevel(hero.id,trait.description):trait.description;
    const descriptionLines=description.split("\n").filter(Boolean);
    const visibleLines=withoutArtificialMoonLines(hero.id,descriptionLines);
    // Selected from the build's picks (shared by every view: the Hero tab's buttons, the trait path, the Overview's read-only icons,
    // search proxies), not only from aria-pressed, which the Overview's spans do not carry (user report 2026-11-12: "Not selected").
    const selected=heroTraitIsPicked(hero,trait.name,levelKey)||element.getAttribute("aria-pressed")==="true";
    return { traitHtml:`<div class="hero-trait-tooltip-head with-icon">${tooltipHeadIcon(trait.icon,"hero-trait")}<strong>${gameName("trait",trait.name)}</strong>${coverageBadge(heroTraitCoverage(hero.id,trait.name,visibleLines,selected),heroTraitCoverageReason(hero.id,trait.name,descriptionLines,selected))}<em>${escapeHtml(t("Level {level}",{level:traitLevel}))}</em></div><small class="hero-trait-unlock">${escapeHtml(t("Unlocks at hero level {level}",{level:trait.level}))}</small><div class="hero-trait-effects">${visibleLines.map((line)=>`<p>${emphasize(displayGameLine("trait",line))}</p>`).join("")}${String(levelKey).endsWith(":extra")?`<p>${escapeHtml(EXTRA_ROW_NOTE)}</p>`:""}${trait.name==="Sing with the Tide"?`<p>Damage effects use the current base trait level. Bard state is assumed; bubbles, movement, Tide duration and state switching are excluded from this tag.</p>`:trait.name==="Murmurs of the Distant Tide"?`<p>Additional Tide Effect scales the Tide damage bonuses in the stat sheet and damage path. Bard state is assumed; reduced Tide duration is ignored.</p>`:trait.name==="Idyll of the Tide"?`<p>Stat sheet and damage path use the Idyll stack count set in Combat, defaulting to 15. Stack buildup and loss are not simulated.</p>`:trait.name==="Wave Aria"?`<p>Damage component is included in calculations. Tide placement and duration are outside this badge’s scope.</p>`:""}</div>${traitKeywordDetailsHtml(hero.id,visibleLines)}<small class="hero-trait-source">CURRENT TRAIT LEVEL ${traitLevel}</small>` };
  }
  if(element.matches(".skill-primary-socket,.skill-support-socket,[data-skill-tooltip],[data-support-tooltip]"))return skillTooltipContent(element);
  if (element.matches(".talent-node")) {
    const panel=currentTalentPanel(),installed=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel.name]);
    const prismCoordinate=plannerState.talents.installedPrismNodes?.[panel.name];
    if(installed&&prismCoordinate===element.dataset.coordinate)return {prismHtml:prismTooltipHtml(installed)};
    const nodes=talentDisplayNodes(panel),node=nodes.find((item) => item.coordinate.join(",") === element.dataset.coordinate);
    if(!node)return null;
    const rank = talentRanks.get(panel.name + ":" + node.coordinate) || 0;
    const effects = node.effectsPerRank || node.effects || {};
    const type=node.type||"micro",max=node.maxRank||(node.effectsPerRank?3:1),title=node.placeholder?`${titleCase(type)} Talent`:nodeTitle(node);
    const icon=element.querySelector(".talent-node-art")?.getAttribute("src");
    const inverseMultiplier=node.reflectedFrom?inverseImageEffectMultiplier(installed,type):1;
    const effectRows=Object.entries(effects).map(([key,value])=>`<div class="basic-talent-effect"><span>${escapeHtml(effectLabel(key))}</span><strong>${escapeHtml(formatEffect(key,typeof value==="number"?value*(node.effectsPerRank?rank:1)*inverseMultiplier:value))}</strong>${coverageBadge(talentEffectCoverage(key,value,rank))}</div>`).join("");
    let prismEffects="";
    if(installed&&prismCoordinate&&element.classList.contains("prism-affected-node")){
      if(installed.type==="inverse"){
        const roll=inverseImageRoll(installed,type==="legendary"?"legendary":type==="medium"?"medium":"micro");
        prismEffects=node.reflectedFrom
          ? `<section class="basic-talent-prism"><h4>Inverse Image <span>Reflected from ${escapeHtml(node.reflectedFrom)}</span></h4><div class="talent-prism-affix ${rank>0?"active":"inactive"}"><b>${t("Fixed affix")}</b><p>${escapeHtml(titleCase(type))} Talent Effect Range: ${roll>0?"+":""}${roll}%</p><small>${rank>0?"Active on this reflected talent":"Allocate this reflected talent to activate"}</small></div></section>`
          : "";
      }else{
        const bounds=prismAreaBounds(installed,prismCoordinate);
        const activeLegendaryCount=nodes.filter((candidate)=>candidate.type==="legendary"&&candidate.coordinate.join(",")!==prismCoordinate&&candidate.coordinate[0]>=bounds.left&&candidate.coordinate[0]<bounds.left+bounds.width&&candidate.coordinate[1]>=bounds.top&&candidate.coordinate[1]<bounds.top+bounds.height&&(talentRanks.get(`${panel.name}:${candidate.coordinate}`)||0)>0).length;
        const affixes=prismNodeAffixes(installed,node.type,rank,activeLegendaryCount);
        prismEffects=`<section class="basic-talent-prism"><h4>Prism effects <span>${escapeHtml(prismDisplayName(installed))}</span></h4>${affixes.length?affixes.map((affix)=>`<div class="talent-prism-affix ${affix.active?"active":"inactive"}"><b>${affix.tier} affix</b><p>${modifierTextMarkup(affix.displayEffect??affix.effect)} ${coverageBadge(affix.active?prismAffixCoverage(installed,affix.tier==="Rare"?"rareAffix":"legendaryAffix"):"Inactive")}</p><small>${escapeHtml(affix.reason)}</small></div>`).join(""):'<p class="talent-prism-none">No node-specific affix applies to this talent.</p>'}</section>`;
      }
    }
    return {basicTalentHtml:`<div class="basic-talent-head"><span class="basic-talent-icon">${icon?`<img src="${escapeHtml(icon)}" alt="">`:"✦"}</span><div><small>${gameName("talent",type==="legendary"?"Legendary Medium Talent":`${titleCase(type)} Talent`)}</small><strong>${gameName("talent",title)}</strong></div><b>${rank}/${max}</b></div><div class="basic-talent-body">${effectRows||`<p>${modifierTextMarkup(node.description?talentEffectText(node.description,rank,inverseMultiplier):"Profession-tree node")}</p>${coverageBadge(talentLineCoverage(node.description||"",rank>0))}`}${node.prophecyOfRevelation?'<small class="talent-prophecy-note">Replaced by Prophecy of Revelation</small>':""}</div>${prismEffects}<footer>${t(rank>0?"Allocated":element.classList.contains("locked")?"Locked · prerequisites not met":"Click to allocate")}</footer>`};
  }
  if (element.matches(".equipment-item,.inventory-item")) return gearTooltipContent(element);
  if (element.matches(".skill-setup")) {
    const skill = currentEditedSetups()[Number(element.dataset.skillIndex)];
    return { title: skill.name + " · Lv." + skill.effectiveLevel, body: [skillRoleLabels[skill.role], "Energy: " + skill.energyCost, ...skill.supports.map((support) => (support.enabled ? "● " : "○ ") + support.name + " Lv." + support.level)].join("\n") };
  }
  if (element.matches(".slate-chip")) {
    const slate = selenaScorchingBeamSlatesSs13.slates.find((item) => item.id === element.dataset.slateId);
    return { title: slate.name + " · Lv." + slate.level, body: [slate.authority, ...(slate.fixed || []), ...(slate.brands || []), ...(slate.copiedTalents || []), slate.copyRule].filter(Boolean).join("\n") };
  }
  const title = element.querySelector("h2,h3,strong")?.textContent?.trim() || "Planner detail";
  const body = element.textContent.replace(/\s+/g, " ").trim();
  return { title, body };
}
function positionPlannerTooltip(x, y) {
  tooltipAnchorX=x;tooltipAnchorY=y;
  const tooltip = $("#planner-tooltip");
  // The damage-limit tooltip sits beside the sidebar's damage block, not over its rows (it is one tooltip for the block).
  const damageBlock=tooltipAnchorElement?.matches?.("[data-damage-limit],[data-kill-time]")&&tooltipAnchorElement.closest(".dummy-recount-panel");
  if(damageBlock){
    const box=damageBlock.getBoundingClientRect(),width=tooltip.offsetWidth,viewWidth=toPagePx(window.innerWidth),viewHeight=toPagePx(window.innerHeight);
    const right=toPagePx(box.right)+12,below=toPagePx(box.bottom)+8;
    const fitsRight=right+width<=viewWidth-10;
    tooltip.style.left=Math.max(10,fitsRight?right:Math.min(viewWidth-width-10,toPagePx(box.left)))+"px";
    tooltip.style.top=Math.max(10,Math.min(fitsRight?toPagePx(box.top):below,viewHeight-tooltip.offsetHeight-12))+"px";
    return;
  }
  const inventoryCard=tooltipAnchorElement?.closest?.("#equipment-inventory .inventory-item");
  if(inventoryCard){
    const box=inventoryCard.getBoundingClientRect(),card={left:toPagePx(box.left),right:toPagePx(box.right),top:toPagePx(box.top)};
    const width=tooltip.offsetWidth;
    const left=card.left-width-12>=10?card.left-width-12:Math.min(toPagePx(window.innerWidth)-width-10,card.right+12);
    const top=Math.min(Math.max(10,card.top),Math.max(10,toPagePx(window.innerHeight)-tooltip.offsetHeight-12));
    tooltip.style.left=Math.max(10,left)+"px";
    tooltip.style.top=top+"px";
    return;
  }
  const left = Math.min(toPagePx(window.innerWidth) - 370, toPagePx(x) + 18);
  const top = Math.min(toPagePx(window.innerHeight) - tooltip.offsetHeight - 12, toPagePx(y) + 18);
  tooltip.style.left = Math.max(10, left) + "px";
  tooltip.style.top = Math.max(10, top) + "px";
}
let tooltipPositionFrame = 0;
let pendingTooltipX = 0, pendingTooltipY = 0;
function scheduleTooltipPosition(x, y) {
  pendingTooltipX = x; pendingTooltipY = y;
  if (tooltipPositionFrame) return;
  tooltipPositionFrame = requestAnimationFrame(() => {
    tooltipPositionFrame = 0;
    if (tooltipAnchorElement) positionPlannerTooltip(pendingTooltipX, pendingTooltipY);
  });
}
let damageSourceTooltipHideTimer;
function showPlannerTooltip(element, x, y) {
  clearTimeout(damageSourceTooltipHideTimer);
  if (!document.body.classList.contains("unified-planner") && !element.matches("[data-damage-source],[data-qol-help]") && !element.matches("[data-damage-limit],[data-kill-time]")) return;
  const previousRenderPass = renderPassPlanner;
  renderPassPlanner = currentPlanner();
  let content;
  try { content = plannerTooltipContent(element); }
  finally { renderPassPlanner = previousRenderPass; }
  if(!content) return hidePlannerTooltip();
  const actionHint = element.getAttribute("title") || element.dataset.tooltipHint;
  if (element.hasAttribute("title")) {
    element.dataset.tooltipHint = actionHint;
    element.removeAttribute("title");
  }
  tooltipAnchorElement=element;
  const tooltip = $("#planner-tooltip");
  const host=element.closest("#slate-inventory,#hero-memory-selector,#follower-selector")||document.body;
  if(tooltip.parentElement!==host)host.appendChild(tooltip);
  if(content.rarity)tooltip.dataset.rarity=content.rarity;
  else delete tooltip.dataset.rarity;
  tooltip.classList.toggle("six-affix",Boolean(content.sixAffix));
  tooltip.classList.toggle("priceless-item",Boolean(content.priceless));
  tooltip.classList.toggle("item-level-100",Boolean(content.itemLevel100));
  tooltip.classList.toggle("gear-tooltip",Boolean(content.html));
  tooltip.classList.toggle("skill-tooltip",Boolean(content.skillHtml));
  tooltip.classList.toggle("damage-limit-tooltip",Boolean(content.damageLimit));
  tooltip.classList.toggle("support-tooltip",Boolean(content.supportTooltip));
  tooltip.classList.toggle("aura-tooltip",Boolean(content.auraTooltip));
  tooltip.classList.toggle("sage-scent-tooltip",Boolean(content.scentHtml));
  tooltip.classList.toggle("hero-trait-tooltip",Boolean(content.traitHtml));
  tooltip.classList.toggle("memory-tooltip",Boolean(content.memoryHtml));
  tooltip.classList.toggle("follower-tooltip",Boolean(content.followerTooltip));
  tooltip.classList.toggle("slate-tooltip",Boolean(content.slateHtml));
  tooltip.classList.toggle("pact-tooltip",Boolean(content.pactHtml));
  tooltip.classList.toggle("qol-help-tooltip",Boolean(content.qolHtml));
  tooltip.classList.toggle("prism-tooltip",Boolean(content.prismHtml));
  tooltip.classList.toggle("basic-talent-tooltip",Boolean(content.basicTalentHtml));
  tooltip.classList.toggle("damage-source-tooltip",element.matches("[data-damage-source]"));
  const sourceSummary = element.matches("[data-damage-source]") && !Object.keys(content).some((key) => key.endsWith("Html") || key === "html");
  tooltip.classList.toggle("source-summary-tooltip", sourceSummary);
  tooltip.dataset.talentType=content.basicTalentHtml?content.talentType||element.dataset.nodeType||"micro":"";
  tooltip.innerHTML=content.qolHtml||content.basicTalentHtml||content.prismHtml||content.pactHtml||content.slateHtml||content.memoryHtml||content.html||content.skillHtml||content.traitHtml||content.scentHtml||`<strong>${escapeHtml(content.title)}</strong><span>${escapeHtml(content.body)}</span><small>${sourceSummary ? "Source breakdown · scroll for more" : "Click to edit"}</small>`;
  if (actionHint) tooltip.insertAdjacentHTML("beforeend", `<small class="planner-tooltip-action-hint">${escapeHtml(actionHint)}</small>`);
  tooltip.setAttribute("aria-hidden", "false");
  tooltip.classList.add("visible");
  tooltipAnchorX=x;tooltipAnchorY=y;
  positionPlannerTooltip(x, y);
}
function hidePlannerTooltip() {
  clearTimeout(damageSourceTooltipHideTimer);
  tooltipAnchorElement=null;
  $("#planner-tooltip").classList.remove("visible");
  $("#planner-tooltip").setAttribute("aria-hidden", "true");
}
// A re-render that removes the hovered element fires no pointerout: hide the tooltip once its anchor is gone
// (src/tooltip-anchor-watch.js; e.g. equipping a slate from the open Slate Inventory).
installTooltipAnchorWatch({ getAnchor: () => tooltipAnchorElement, getTooltip: () => $("#planner-tooltip"), hide: hidePlannerTooltip });
// The mouse wheel scrolls a shown tooltip that overflows, wherever the pointer is (src/tooltip-wheel.js); at its
// end, or with no scrollable tooltip, the page scrolls as before. The slate board's wheel rotate / flip keeps the wheel.
installTooltipWheelScroll({ getTooltip: () => $("#planner-tooltip"), isVisible: (tooltip) => Boolean(tooltipAnchorElement) && tooltip.classList.contains("visible"), zoom: pageZoom, ignore: (event) => Boolean(event.target?.closest?.("#slate-board .slate-stage") && selectedSlateId && document.querySelector(".slate-quick-tools")) });
function setRevivalAltDetails(visible){
  document.body.classList.toggle("revival-alt-held",visible);
  if($("#planner-tooltip").classList.contains("visible"))requestAnimationFrame(()=>positionPlannerTooltip(tooltipAnchorX,tooltipAnchorY));
}
window.addEventListener("keydown",(event)=>{if(event.key==="Alt")setRevivalAltDetails(true);});
window.addEventListener("keyup",(event)=>{if(event.key==="Alt")setRevivalAltDetails(false);});
window.addEventListener("blur",()=>setRevivalAltDetails(false));

let tooltipScrollQuietUntil = 0;
window.addEventListener("scroll", (event) => {
  if (event.target instanceof Element && event.target.closest("#planner-tooltip")) return;
  tooltipScrollQuietUntil = performance.now() + 160;
  hidePlannerTooltip();
}, { passive: true, capture: true });

document.addEventListener("pointerover", (event) => {
  if (performance.now() < tooltipScrollQuietUntil) return;
  const target = event.target.closest(tooltipSelector);
  if (target && !target.contains(event.relatedTarget) && !(event.pointerType === "touch" && target.matches("[data-qol-help]"))) showPlannerTooltip(target, event.clientX, event.clientY);
});
document.addEventListener("pointermove", (event) => {
  if (event.target.closest("#planner-tooltip.damage-source-tooltip")) return;
  if(gearDrag&&event.pointerId===gearDrag.pointerId){
    const dx=event.clientX-gearDrag.startX,dy=event.clientY-gearDrag.startY;
    if(!gearDrag.moved&&Math.hypot(dx,dy)>=5){
      gearDrag.moved=true;
      gearDrag.element.classList.add("gear-drag-source");
      gearDrag.ghost=document.createElement("div");
      gearDrag.ghost.className="gear-drag-ghost";
      gearDrag.ghost.innerHTML=`<img src="${gearIcon(gearDrag.item)}" alt=""><span>${gameName("item",gearDrag.item.name)}</span>`;
      document.body.append(gearDrag.ghost);
      document.querySelectorAll("#equipment-grid [data-equipment-slot]").forEach((slot)=>slot.classList.toggle("gear-drop-eligible",canDropGearInSlot(gearDrag.item,slot.dataset.equipmentSlot,{mainHandItem:activeMainHandItem()})));
      if(gearDrag.fromSlot)$("#equipment-inventory").classList.add("gear-drop-eligible");
      hidePlannerTooltip();
    }
    if(gearDrag.moved){
      event.preventDefault();
      gearDrag.ghost.style.left=`${toPagePx(event.clientX)+14}px`;
      gearDrag.ghost.style.top=`${toPagePx(event.clientY)+14}px`;
      const pointed=document.elementFromPoint(event.clientX,event.clientY);
      const slot=pointed?.closest("#equipment-grid [data-equipment-slot]");
      const target=slot&&canDropGearInSlot(gearDrag.item,slot.dataset.equipmentSlot,{mainHandItem:activeMainHandItem()})?slot:gearDrag.fromSlot?pointed?.closest("#equipment-inventory"):null;
      gearDrag.target?.classList.remove("gear-drop-target");
      gearDrag.target=target||null;
      gearDrag.target?.classList.add("gear-drop-target");
    }
  }
  if (skillDrag && event.pointerId === skillDrag.pointerId) {
    const dx = event.clientX - skillDrag.startX, dy = event.clientY - skillDrag.startY;
    if (!skillDrag.moved && Math.hypot(dx, dy) >= 5) {
      skillDrag.moved = true;
      skillDrag.element.classList.add("skill-dragging");
      hidePlannerTooltip();
    }
    if (skillDrag.moved) {
      event.preventDefault();
      skillDrag.element.style.transform = `translate(${toPagePx(dx)}px, ${toPagePx(dy)}px)`;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("#skill-groups [data-skill-board-row]");
      skillDrag.target?.classList.remove("skill-drop-target");
      skillDrag.target = target || null;
      skillDrag.target?.classList.add("skill-drop-target");
    }
  }
  if(supportDrag&&event.pointerId===supportDrag.pointerId){
    const dx=event.clientX-supportDrag.startX,dy=event.clientY-supportDrag.startY;
    if(!supportDrag.moved&&Math.hypot(dx,dy)>=5){
      supportDrag.moved=true;
      document.body.classList.add("support-dragging");
      supportDrag.element.classList.toggle("support-drag-source",!supportDrag.duplicate);
      supportDrag.ghost=supportDrag.element.cloneNode(true);
      supportDrag.ghost.className=`support-drag-ghost${supportDrag.duplicate?" copying":""}`;
      document.body.append(supportDrag.ghost);
      hidePlannerTooltip();
    }
    if(supportDrag.moved){
      event.preventDefault();
      supportDrag.ghost.style.left=`${toPagePx(event.clientX)}px`;
      supportDrag.ghost.style.top=`${toPagePx(event.clientY)}px`;
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("#skill-groups .skill-support-socket:not(:disabled)");
      supportDrag.target?.classList.remove("support-drop-target");
      supportDrag.target=target||null;
      supportDrag.target?.classList.add("support-drop-target");
    }
  }
  if(kismetDrag&&event.pointerId===kismetDrag.pointerId){
    const dx=event.clientX-kismetDrag.startX,dy=event.clientY-kismetDrag.startY;
    if(!kismetDrag.moved&&Math.hypot(dx,dy)>=5){
      kismetDrag.moved=true;
      kismetDrag.element.classList.add("kismet-drag-source");
      kismetDrag.ghost=document.createElement("div");
      kismetDrag.ghost.className="kismet-drag-ghost";
      kismetDrag.ghost.innerHTML=`<img src="${kismetDrag.icon}" alt=""><b>+</b>`;
      kismetDrag.ghost.style.width=`${kismetDrag.element.offsetWidth}px`;
      kismetDrag.ghost.style.height=`${kismetDrag.element.offsetHeight}px`;
      document.body.append(kismetDrag.ghost);
      hidePlannerTooltip();
    }
    if(kismetDrag.moved){
      event.preventDefault();
      kismetDrag.ghost.style.left=`${toPagePx(event.clientX)-kismetDrag.ghost.offsetWidth/2}px`;
      kismetDrag.ghost.style.top=`${toPagePx(event.clientY)-kismetDrag.ghost.offsetHeight/2}px`;
      const pointed=document.elementFromPoint(event.clientX,event.clientY);
      const candidate=pointed?.closest(".pact-tree-node[data-kismet-node]");
      const target=candidate&&candidate.dataset.kismetKind===kismetDrag.kind&&(candidate.classList.contains("pact-tree-extra")||candidate.getAttribute("aria-pressed")==="true")?candidate:null;
      kismetDrag.target?.classList.remove("kismet-drop-target");
      kismetDrag.target=target;
      target?.classList.add("kismet-drop-target");
    }
  }
  if(selenaDanceDrag&&event.pointerId===selenaDanceDrag.pointerId){
    const dx=event.clientX-selenaDanceDrag.startX,dy=event.clientY-selenaDanceDrag.startY;
    if(!selenaDanceDrag.moved&&Math.hypot(dx,dy)>=5){
      selenaDanceDrag.moved=true;
      hidePlannerTooltip();
      selenaDanceDrag.element.classList.add("selena-dance-drag-source");
      selenaDanceDrag.ghost=document.createElement("div");
      selenaDanceDrag.ghost.className="kismet-drag-ghost";
      selenaDanceDrag.ghost.innerHTML=`<img src="${selenaDanceDrag.icon}" alt="">`;
      selenaDanceDrag.ghost.style.width=`${selenaDanceDrag.element.offsetWidth}px`;
      selenaDanceDrag.ghost.style.height=`${selenaDanceDrag.element.offsetHeight}px`;
      document.body.append(selenaDanceDrag.ghost);
      // Legal rows: after the move or swap every trait still sits in a later row than its prerequisite.
      const rules=heroTreeRules(plannerState.hero), rows=heroTreeSelections(plannerState.hero);
      document.querySelectorAll("#hero-trait-tree [data-selena-dance-row]").forEach((rowElement)=>{
        const row=Number(rowElement.dataset.selenaDanceRow);
        if(row===selenaDanceDrag.from)return;
        const legal=!rules.move(rows,selenaDanceDrag.from,row).error;
        rowElement.classList.add(legal?"selena-dance-drop-eligible":"selena-dance-drop-blocked");
      });
    }
    if(selenaDanceDrag.moved){
      event.preventDefault();
      selenaDanceDrag.ghost.style.left=`${toPagePx(event.clientX)-selenaDanceDrag.ghost.offsetWidth/2}px`;
      selenaDanceDrag.ghost.style.top=`${toPagePx(event.clientY)-selenaDanceDrag.ghost.offsetHeight/2}px`;
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("#hero-trait-tree .selena-dance-drop-eligible")||null;
      selenaDanceDrag.target?.classList.remove("selena-dance-drop-target");
      selenaDanceDrag.target=target;
      target?.classList.add("selena-dance-drop-target");
    }
  }
  if(prismDrag&&event.pointerId===prismDrag.pointerId){
    const dx=event.clientX-prismDrag.startX,dy=event.clientY-prismDrag.startY;
    if(!prismDrag.moved&&Math.hypot(dx,dy)>=5){prismDrag.moved=true;prismDrag.element.classList.add("prism-dragging");prismDrag.sourceNode?.classList.add("prism-source-revealed");hidePlannerTooltip();}
    if(prismDrag.moved){
      event.preventDefault();
      prismDrag.element.style.transform=`translate(${toPagePx(dx)}px, ${toPagePx(dy)}px)`;
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("#talent-stage .talent-node[data-coordinate]");
      prismDrag.target?.classList.remove("prism-drop-target");
      prismDrag.target=target&&target!==prismDrag.element?target:null;
      prismDrag.target?.classList.add("prism-drop-target");
    }
  }
  if ($("#planner-tooltip").classList.contains("visible")) scheduleTooltipPosition(event.clientX, event.clientY);
  if(slatePendingDrop)positionPendingSlate(event.clientX,event.clientY);
  if(slateDrag&&event.pointerId===slateDrag.pointerId){
    const dx=event.clientX-slateDrag.startX,dy=event.clientY-slateDrag.startY;
    if(!slateDrag.moved&&Math.hypot(dx,dy)>=4){ slateDrag.moved=true; slateDrag.element.classList.add("dragging"); hidePlannerTooltip(); }
    if(slateDrag.moved){ event.preventDefault(); slateDrag.element.style.transform=`translate(${toPagePx(dx)}px, ${toPagePx(dy)}px)`; }
  }
});

function positionPendingSlate(clientX,clientY){
  if(!slatePendingDrop)return;
  const piece=document.querySelector(`.divinity-board .slate-piece[data-slate-id="${CSS.escape(slatePendingDrop.id)}"]`),board=piece?.closest(".divinity-board"); if(!piece||!board)return;
  const rect=board.getBoundingClientRect();
  piece.classList.add("pending-drop");
  piece.style.left=`${toPagePx(clientX-rect.left)-piece.offsetWidth/2}px`;
  piece.style.top=`${toPagePx(clientY-rect.top)-piece.offsetHeight/2}px`;
}

function pickUpTransformedSlate(slate,current,candidate,clientX,clientY,action){
  slatePendingDrop={id:slate.id,original:{...current},transformed:candidate,action};
  slatePlacements={...slatePlacements,[slate.id]:candidate};
  selectedSlateId=null;
  slateToolsPosition=null;
  if($("#slate-editor").open)$("#slate-editor").close();
  renderSlates();
  positionPendingSlate(clientX,clientY);
  showToast(`Move the ${action} slate and click to place it`);
}

function finishPendingSlateDrop(event){
  if(!slatePendingDrop)return false;
  const pending=slatePendingDrop,stage=document.querySelector("#slate-board .slate-stage"),board=stage?.querySelector(".divinity-board"),slate=slatesForBoard().find((item)=>item.id===pending.id);
  let candidate=null;
  const boardRect=board?.getBoundingClientRect(),stageRect=stage?.getBoundingClientRect();
  const overBoard=boardRect&&event.clientX>=boardRect.left&&event.clientX<=boardRect.right&&event.clientY>=boardRect.top&&event.clientY<=boardRect.bottom;
  const overStage=stageRect&&event.clientX>=stageRect.left&&event.clientX<=stageRect.right&&event.clientY>=stageRect.top&&event.clientY<=stageRect.bottom;
  if(overBoard&&slate){ const cell=boardRect.width/6,[width,height]=slateSize(slate,pending.transformed.rotation,pending.transformed.flipX||1,pending.transformed.flipY||1); candidate={...pending.transformed,column:Math.round((event.clientX-boardRect.left-width*cell/2)/cell)+1,row:Math.round((event.clientY-boardRect.top-height*cell/2)/cell)+1}; }
  slatePendingDrop=null;
  if(candidate&&canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())){ slatePlacements={...slatePlacements,[pending.id]:candidate}; persistPlannerState(); showToast(t("{name} slate placed", { name: pending.action })); }
  else if(slate&&overStage&&!overBoard){
    const cell=boardRect.width/6,[width,height]=slateSize(slate,pending.transformed.rotation,pending.transformed.flipX||1,pending.transformed.flipY||1),w=width*cell,h=height*cell;
    const x=Math.max(0,Math.min(stageRect.width-w,event.clientX-stageRect.left-w/2)),y=Math.max(0,Math.min(stageRect.height-h,event.clientY-stageRect.top-h/2));
    parkedSlates={...parkedSlates,[pending.id]:{x:Math.round(x/stageRect.width*10000)/100,y:Math.round(y/stageRect.height*10000)/100,rotation:pending.transformed.rotation||0,flipX:pending.transformed.flipX||1,flipY:pending.transformed.flipY||1}};
    equippedSlateIds.delete(pending.id);const next={...slatePlacements};delete next[pending.id];slatePlacements=next;
    persistPlannerState();showToast("Slate parked beside the grid");
  }
  else { slatePlacements={...slatePlacements,[pending.id]:pending.original}; renderSlates(); showToast("Invalid drop · slate restored"); }
  return true;
}
document.addEventListener("pointerout", (event) => {
  const target = event.target.closest(tooltipSelector);
  if (target && !target.contains(event.relatedTarget) && !(event.pointerType === "touch" && target.matches("[data-qol-help]"))) {
    if (target.matches("[data-damage-source]")) damageSourceTooltipHideTimer = setTimeout(hidePlannerTooltip, 180);
    else hidePlannerTooltip();
  }
});
$("#planner-tooltip").addEventListener("pointerenter", () => clearTimeout(damageSourceTooltipHideTimer));
$("#planner-tooltip").addEventListener("pointerleave", (event) => {
  if (!tooltipAnchorElement?.contains(event.relatedTarget)) hidePlannerTooltip();
});
document.addEventListener("focusin", (event) => {
  const target = event.target.closest(tooltipSelector);
  if (target) { const box = target.getBoundingClientRect(); showPlannerTooltip(target, box.right, box.top); }
});
document.addEventListener("focusout", (event) => {
  if (event.target.closest(tooltipSelector)) hidePlannerTooltip();
});
// Section "?" help: hover and keyboard focus show it (above); a tap, pen click or Enter / Space toggles it
// (a mouse click only shows it, since hovering already did). Whether it was open is read at pointerdown.
let qolHelpOpenAtPointerDown = null;
document.addEventListener("pointerdown", (event) => {
  const button = event.target.closest?.("[data-qol-help]");
  qolHelpOpenAtPointerDown = button ? event.pointerType !== "mouse" && tooltipAnchorElement === button && $("#planner-tooltip").classList.contains("visible") : null;
}, true);
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-qol-help]");
  if (!button) return;
  event.preventDefault();
  const open = qolHelpOpenAtPointerDown ?? (tooltipAnchorElement === button && $("#planner-tooltip").classList.contains("visible"));
  qolHelpOpenAtPointerDown = null;
  if (open) hidePlannerTooltip();
  else { const box = button.getBoundingClientRect(); showPlannerTooltip(button, box.right, box.top); }
});

document.addEventListener("input", (event) => {
  if(event.target.matches("[data-pactspirit-search]")){renderPactspiritSelector();return;}
  if(event.target.matches("[data-affix-roll-number]")){
    const number=event.target, range=number.closest(".affix-roll-inputs")?.querySelector('input[type="range"]');
    if(range){ const value=Number(number.value), min=Number(number.min), max=Number(number.max); if(Number.isFinite(value)&&value>=min&&value<=max){ range.value=String(value); range.dispatchEvent(new Event("input",{bubbles:true})); } }
    return;
  }
  if(event.target.matches('[data-legendary-roll],[data-edit-legendary-roll],[data-modifier-roll],[data-base-affix-roll],[data-craft-affix-roll]')){
    updateNegativeRollVisual(event.target);
    const number=event.target.closest(".affix-roll-inputs")?.querySelector("[data-affix-roll-number]"); if(number)number.value=event.target.value;
  }
  if (event.target.matches("[data-legendary-search]")) {
    equipmentSearch=event.target.value; renderEquipmentCrafter();
    const search=$("[data-legendary-search]"); search?.focus(); search?.setSelectionRange(equipmentSearch.length,equipmentSearch.length);
  }
  if(event.target.matches("[data-craft-type]")){
    const base=$("#equipment-crafter-body [data-craft-base]");
    if(base) base.innerHTML=equipmentCraftMode==="rare"?rareBaseOptions(event.target.value):`<option value="${escapeHtml(event.target.value)}">${gameName("itemType",event.target.value)}</option>`;
    document.querySelectorAll("#equipment-crafter-body [data-craft-base-affix]").forEach((select)=>{ const index=Number(select.dataset.craftBaseAffix); select.innerHTML=equipmentCraftMode==="rare"?baseAffixOptions(event.target.value):voraxBaseAffixOptions(event.target.value,index); });
    document.querySelectorAll("#equipment-crafter-body [data-base-affix-rolls]").forEach((container)=>container.innerHTML="");
    document.querySelectorAll("#equipment-crafter-body [data-craft-affix-family]").forEach((select)=>{ const index=Number(select.dataset.craftAffixFamily); select.innerHTML=craftAffixFamilyOptions(event.target.value,index); updateCraftAffixConfig(index); });
    const sequenceField=document.querySelector("#equipment-crafter-body [data-tower-sequence-field]"), sequenceInput=sequenceField?.querySelector("[data-craft-sequence]"); if(sequenceField) sequenceField.hidden=!towerSequenceAllowed(event.target.value); if(sequenceInput)sequenceInput.innerHTML=towerSequenceOptions(event.target.value);
    const selectedSlot=event.target.selectedOptions[0]?.dataset.slot, energyField=document.querySelector("#equipment-crafter-body [data-equipment-energy-field]"), energyInput=energyField?.querySelector("[data-craft-energy]"); if(energyField) energyField.hidden=!equipmentEnergyAllowed(selectedSlot); if(energyInput)energyInput.value=String(maxEquipmentEnergy(document.querySelector("#equipment-crafter-body [data-craft-level]")?.value,selectedSlot,event.target.value));
    const blendField=document.querySelector("#equipment-crafter-body [data-belt-blend-field]"), blendSelect=blendField?.querySelector("[data-craft-belt-blend]"); if(blendField)blendField.hidden=selectedSlot!=="belt"; if(blendSelect&&selectedSlot!=="belt")blendSelect.value="";
    const corrosionSelect=document.querySelector("#equipment-crafter-body [data-craft-corrosion]"), corrosionRow=document.querySelector("#equipment-crafter-body [data-craft-corrosion-row]"); if(corrosionSelect){ corrosionSelect.innerHTML=craftCorrosionOptions(event.target.value); ["savedLines","savedChoice","rollTouched"].forEach((key)=>delete corrosionSelect.dataset[key]); } if(corrosionRow)corrosionRow.innerHTML="";
  }
  if(event.target.matches("[data-craft-corrosion]")){ const body=$("#equipment-crafter-body"), row=body?.querySelector("[data-craft-corrosion-row]"), saved=event.target.dataset.savedChoice===event.target.value&&!event.target.dataset.rollTouched?configuredCraftCorrosion(body)[0]:null; if(row)row.innerHTML=craftCorrosionRow(body.querySelector("[data-craft-type]")?.value,event.target.value,100,saved); updateCraftPreview(); }
  if(event.target.matches("[data-craft-corrosion-roll]")){ const body=$("#equipment-crafter-body"), select=body?.querySelector("[data-craft-corrosion]"); if(select)select.dataset.rollTouched="1"; const text=body?.querySelector("[data-craft-corrosion-text]"); if(text)text.textContent=displayGameLine("affix",configuredCraftCorrosion(body)[0]||""); updateCraftPreview(); }
  if(event.target.matches("[data-craft-base-affix]")){ const index=Number(event.target.dataset.craftBaseAffix), container=document.querySelector(`[data-base-affix-rolls="${index}"]`); if(container) container.innerHTML=baseAffixRollControls(index,event.target.value); }
  if(event.target.matches("[data-craft-affix-family]")){ updateCraftAffixConfig(Number(event.target.dataset.craftAffixFamily)); updateCraftPreview(); }
  if(event.target.matches("[data-craft-affix-tier]")){ const index=Number(event.target.dataset.craftAffixTier), body=$("#equipment-crafter-body"), family=craftAffixFamily(body,index), tier=family?.tiers.find((entry)=>entry.tier===event.target.value), rolls=body.querySelector(`[data-craft-affix-rolls="${index}"]`); if(rolls)rolls.innerHTML=craftAffixRollControls(index,tier); const config=body.querySelector(`[data-craft-affix-config="${index}"]`), choice=eligibleCraftAffixTiers(body,family,event.target.value).find((entry)=>entry.tier===tier); config?.querySelector("[data-craft-affix-flag]")?.remove(); if(choice&&!choice.allowed)rolls?.insertAdjacentHTML("beforebegin",`<small class="affix-level-warning" data-craft-affix-flag="${index}">Kept as saved: ${escapeHtml(choice.flag)}</small>`); if(config)config.dataset.tier=event.target.value; updateCraftPreview(); }
  if(event.target.matches("[data-craft-level]")){ const body=document.querySelector("#equipment-crafter-body"), energy=body?.querySelector("[data-craft-energy]"), type=body?.querySelector("[data-craft-type]"); if(energy&&type)energy.value=String(maxEquipmentEnergy(event.target.value,type.selectedOptions[0]?.dataset.slot,type.value)); }
  if(event.target.matches("[data-craft-level]")) document.querySelectorAll("#equipment-crafter-body [data-craft-affix-family]").forEach((select)=>{ const index=Number(select.dataset.craftAffixFamily), tier=document.querySelector(`[data-craft-affix-tier="${index}"]`)?.value; updateCraftAffixConfig(index,tier); });
  if(event.target.matches("[data-craft-level],[data-craft-type],[data-craft-base],[data-craft-energy],[data-craft-base-affix],[data-craft-belt-blend],[data-craft-sequence]")) updateCraftPreview();
  if(event.target.matches("[data-base-affix-roll]")){ event.target.closest("label")?.querySelector("em")?.replaceChildren(event.target.value); updateCraftPreview(); }
  if(event.target.matches("[data-craft-affix-roll]")){ event.target.closest("label")?.querySelector("em")?.replaceChildren(event.target.value); updateCraftPreview(); }
  if(event.target.matches("[data-legendary-base]")){ selectedLegendaryBase=event.target.value; if(towerSequenceById(selectedLegendaryTowerSequenceId)?.weaponType!==selectedLegendaryBase)selectedLegendaryTowerSequenceId=""; selectedCorrosionIndex=-1; renderEquipmentCrafterKeepingInputs(); }
  if(event.target.matches("[data-legendary-belt-blend],[data-legendary-tower-sequence]")){ if(event.target.matches("[data-legendary-belt-blend]"))selectedLegendaryBeltBlendId=event.target.value; else selectedLegendaryTowerSequenceId=event.target.value; refreshLegendaryCraftPreview(); }
  if(event.target.matches("[data-legendary-corrosion]")){ selectedCorrosionIndex=Number(event.target.value); renderEquipmentCrafterKeepingInputs({keepEnergy:true}); }
  if(event.target.matches("[data-edit-corrosion]")){ selectEditCorrosion(inventoryItems().find((entry)=>entry.id===selectedInventoryItemId),event.target.value); }
  if(event.target.matches("[data-edit-corrosion-roll]")){ const entry=editCorrosionEntry(inventoryItems().find((entry)=>entry.id===selectedInventoryItemId)); if(entry){ editingCorrosionImplicit={...editingCorrosionImplicit,percent:Number(event.target.value),lines:[interpolateCorrosionRoll(entry,event.target.value)]}; const text=event.target.closest("[data-edit-corrosion-row]")?.querySelector("[data-edit-corrosion-text]"); if(text)text.textContent=displayGameLine("affix",editingCorrosionImplicit.lines[0]); } }
  if(event.target.matches("[data-legendary-roll]")){ const index=Number(event.target.dataset.legendaryRoll), selected=legendaryGearSs13[selectedLegendaryIndex], control=event.target.closest(".legendary-mod-control"), sliders=[...control.querySelectorAll("[data-legendary-roll]")], text=resolveModifierRolls(legendaryModifierTemplate(selected,index),sliders.map((slider)=>slider.value)); control.querySelector("[data-legendary-mod]").innerHTML=modifierTextMarkup(text); event.target.closest("label").querySelector("em").textContent=event.target.value; refreshLegendaryCraftPreview(); }
  if(event.target.matches("[data-corrosion-roll]")){ const text=configuredCorrosionModifier(); $("[data-corrosion-text]").textContent=displayGameLine("affix",text); refreshLegendaryCraftPreview(); }
  if(event.target.matches("[data-edit-legendary-roll]")){ const index=Number(event.target.dataset.editLegendaryRoll), item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId), source=legendaryEditorSource(item)||legendaryEntryForItem(item), control=event.target.closest(".legendary-mod-control"), sliders=[...control.querySelectorAll("[data-edit-legendary-roll]")], template=editingLegendaryModifierTemplate(source,index), text=resolveModifierRolls(template,sliders.map((slider)=>slider.value)); control.querySelector("[data-edit-modifier-text]").innerHTML=modifierTextMarkup(text); control.querySelector("[data-edit-modifier]").value=text; editingLegendaryTexts.set(index,text); event.target.closest("label").querySelector("em").textContent=event.target.value; refreshInventoryEditPreview(item); }
});

function changeTalentRank(coordinate, delta, max=false) {
  const panel = currentTalentPanel();
  const displayNodes=talentDisplayNodes(panel);
  const node = displayNodes.find((item) => item.coordinate.join(",") === coordinate);
  if (!node) return;
  const prismCoordinate=plannerState.talents.installedPrisms?.[panel.name]?plannerState.talents.installedPrismNodes?.[panel.name]:null;
  const prism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[panel.name]);
  const prerequisiteFreeCoordinates=inverseImageReflectedCoordinates(prism,prismCoordinate);
  const layouts=activeTalentLayouts();
  const args = { panel:panel.name,node,graph:layouts[panel.name],layouts,ranks:Object.fromEntries(talentRanks),prismCoordinate,prerequisiteFreeCoordinates };
  if (delta > 0) {
    const allocation=max?allocateTalentToMaxWithPrerequisites(args):allocateTalentWithPrerequisites(args);
    if (!allocation.allowed) { showToast(allocation.reason); return; }
    talentRanks.clear();
    for(const [rankKey,rankValue] of Object.entries(allocation.ranks)) talentRanks.set(rankKey,rankValue);
    persistPlannerState();
    renderTalents(); render(); renderSkills(); renderConfiguration();
    return;
  }
  const rule = removeTalentWithDependents(args);
  if (!rule.allowed) { showToast(rule.reason); return; }
  talentRanks.clear();
  for(const [rankKey,rankValue] of Object.entries(rule.ranks)) talentRanks.set(rankKey,rankValue);
  persistPlannerState();
  renderTalents(); render(); renderSkills(); renderConfiguration();
}

function clearTalentTreeState(name) {
  if (!name) return;
  for (const key of [...talentRanks.keys()]) if (key.startsWith(name + ":")) talentRanks.set(key, 0);
  for (const key of Object.keys(plannerState.talents.coreSelections)) if (key.startsWith(name + ":")) delete plannerState.talents.coreSelections[key];
}

document.addEventListener("contextmenu", (event) => {
  if(kismetDrag?.moved){event.preventDefault();kismetDrag.duplicate=true;suppressKismetContextMenu=true;kismetDrag.ghost?.classList.add("copying");kismetDrag.element.classList.remove("kismet-drag-source");return;}
  if(suppressKismetContextMenu){event.preventDefault();return;}
  if(supportDrag){event.preventDefault();supportDrag.duplicate=true;suppressSupportContextMenu=true;supportDrag.ghost?.classList.add("copying");supportDrag.element.classList.remove("support-drag-source");return;}
  if(suppressSupportContextMenu){event.preventDefault();return;}
  const filledFollowerSlot=event.target.closest("[data-follower-skill-slot].filled");
  if(filledFollowerSlot){event.preventDefault();hidePlannerTooltip();commitFollower(setFollowerSkill(plannerState,Number(filledFollowerSlot.dataset.followerSkillSlot),null),"Skill slot cleared");return;}
  const allocatablePactNode=event.target.closest(".pact-tree-node[data-pact-node-allocate]");
  if(allocatablePactNode){
    event.preventDefault();
    if(allocatablePactNode.dataset.openFateSlot){
      if(allocatablePactNode.getAttribute("aria-pressed")==="true")openFateSlotSelector(allocatablePactNode.dataset.openFateSlot);
      else showToast("Allocate Undetermined Fate Slots first");
    }else if(allocatablePactNode.dataset.kismetNode)openKismetCrafter(allocatablePactNode.dataset.kismetNode,allocatablePactNode.dataset.kismetKind);
    return;
  }
  const fateNode=event.target.closest("[data-open-fate-slot]");
  if(fateNode){event.preventDefault();clearFateSlots(fateNode.dataset.openFateSlot);return;}
  const kismetNode=event.target.closest("[data-kismet-node]");
  if(kismetNode){event.preventDefault();if(plannerState.pacts.kismetSlotMode)openKismetCrafter(kismetNode.dataset.kismetNode,kismetNode.dataset.kismetKind);else clearKismetNode(kismetNode.dataset.kismetNode);return;}
  const equippedPact=event.target.closest(".pact-slot-select[data-pactspirit-name],.pact-slot-remove");
  if(equippedPact){event.preventDefault();removeSelectedPactspirit(Number(equippedPact.dataset.openPactspiritSelector??equippedPact.dataset.removePactspirit));return;}
  if(slateDrag){
    event.preventDefault();
    const slate=slatesForBoard().find((item)=>item.id===slateDrag.id); if(!slate)return;
    if(!slateTransformRules(slate).rotate){
      if(slate.template!=="Pedigree of Gods"&&slate.name!=="Pedigree of Gods")return;
      slateDrag.placement.flipX=-(slateDrag.placement.flipX||1);
    } else slateDrag.rotation=(slateDrag.rotation+90)%360;
    slateDrag.moved=true; slateDrag.element.classList.add("dragging"); hidePlannerTooltip();
    const flipX=slateDrag.placement.flipX||1,flipY=slateDrag.placement.flipY||1,[width,height]=slateSize(slate,slateDrag.rotation,flipX,flipY),offsets=slateOffsets(slate,slateDrag.rotation,flipX,flipY);
    slateDrag.element.style.setProperty("--slate-width",width);
    slateDrag.element.style.setProperty("--slate-height",height);
    slateDrag.element.style.setProperty("--slate-rotation",`${slateDrag.rotation}deg`);
    slateDrag.element.style.setProperty("--slate-flip-x",flipX);
    slateDrag.element.style.setProperty("--slate-flip-y",flipY);
    setSlateArtVars(slateDrag.element,slate,slateDrag.rotation,flipX,flipY);
    [...slateDrag.element.querySelectorAll(":scope>i")].forEach((cell,index)=>{ const [column,row]=offsets[Number(cell.dataset.cellIndex??index)]; cell.style.setProperty("--piece-column",column); cell.style.setProperty("--piece-row",row); });
    return;
  }
  const memoryRow=event.target.closest("[data-memory-inventory-id]");
  if(memoryRow){
    event.preventDefault();
    const id=memoryRow.dataset.memoryInventoryId,memory=plannerState.hero.memoryInventory?.find((item)=>item.id===id);
    if(!memory)return;
    const tier=Object.keys(plannerState.hero.equippedMemoryIds||{}).find((key)=>plannerState.hero.equippedMemoryIds[key]===id);
    if(tier){unequipHeroMemory(tier);return;}
    if(plannerState.hero.baseTraitMemoryId===id){
      plannerState.hero.baseTraitMemoryId="";plannerState.hero.baseTraitMemoryRoll=null;
      hidePlannerTooltip();persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();showToast("Base trait memory unequipped");return;
    }
    const openSlot=openHeroMemorySlot(memory,activeHeroMemoryTier==="base");
    if(openSlot==="base"){
      const slot=equippedBaseTraitSlot(plannerState.hero);
      plannerState.hero.baseTraitMemoryId=id;
      plannerState.hero.baseTraitMemoryRoll=slot.reduction;
      hidePlannerTooltip();persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();showToast(t("{name} equipped in base trait slot", { name: toastText(memory.name) }));
    }else if(openSlot)equipHeroMemory(memory);
    else showToast("No open compatible memory slot");
    return;
  }
  const memorySocket=event.target.closest("[data-memory-tier]");
  if(memorySocket?.dataset.memoryTier==="base"&&plannerState.hero.baseTraitMemoryId){event.preventDefault();plannerState.hero.baseTraitMemoryId="";plannerState.hero.baseTraitMemoryRoll=null;persistPlannerState();renderHeroTraitTree();return;}
  if(memorySocket&&plannerState.hero.equippedMemoryIds?.[memorySocket.dataset.memoryTier]){
    event.preventDefault();unequipHeroMemory(memorySocket.dataset.memoryTier);return;
  }
  const carinoSupport=event.target.closest("[data-open-carino-ammo][data-support-tooltip]");
  if(carinoSupport){
    event.preventDefault(); hidePlannerTooltip();
    const index=Number(carinoSupport.dataset.openCarinoAmmo),name=plannerState.hero.carinoSpecialAmmoSupports?.[index];
    plannerState.hero.carinoSpecialAmmoSupports[index]="";
    persistPlannerState(); renderHeroTraitTree(); showToast(t("{name} removed", { name: toastText(name||"Special Ammo support") })); return;
  }
  const heroTraitSupport=event.target.closest("[data-hero-trait-support-id]");
  if(heroTraitSupport){
    event.preventDefault(); hidePlannerTooltip();
    const id=heroTraitSupport.dataset.heroTraitSupportId, name=plannerState.hero.heroTraitSupports?.[id];
    delete plannerState.hero.heroTraitSupports[id];
    delete plannerState.hero.heroTraitSupportLevels[id];
    delete plannerState.hero.heroTraitSupportConfigs[id];
    persistPlannerState(); renderHeroTraitTree(); showToast(t("{name} removed", { name: toastText(name||"Trait support") })); return;
  }
  const craftedSlateInventory=event.target.closest("[data-crafted-slate-inventory]");
  if(craftedSlateInventory){
    event.preventDefault();
    const id=craftedSlateInventory.dataset.craftedSlateInventory,slate=slatesForBoard().find((item)=>item.id===id),saved=(plannerState.slates?.inventory||[]).find((item)=>item.id===id),startRotation=slatePlacements[id]?.rotation??parkedSlates[id]?.rotation??saved?.rotation??0,flipX=slatePlacements[id]?.flipX??parkedSlates[id]?.flipX??saved?.flipX??1,flipY=slatePlacements[id]?.flipY??parkedSlates[id]?.flipY??saved?.flipY??1;
    const rotations=slateTransformRules(slate).rotate?[startRotation,0,90,180,270].filter((value,index,array)=>array.indexOf(value)===index):[0];
    let placement=null;
    for(const rotation of rotations){ for(let row=1;row<=6&&!placement;row+=1){ for(let column=1;column<=6;column+=1){ const candidate={column,row,rotation,flipX,flipY}; if(canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())){ placement=candidate; break; } } } if(placement)break; }
    if(placement){
      slatePlacements={...slatePlacements,[id]:placement};
      equippedSlateIds.add(id); delete parkedSlates[id];
      selectedSlateId=null; slateToolsPosition=null; slatePlacementTarget=null; slateEditMode=false;
      const listScroll=$("#slate-inventory .crafted-slate-list")?.scrollTop||0;
      renderSlateInventory();
      $("#slate-inventory .crafted-slate-list").scrollTop=listScroll;
      persistPlannerState();
      showToast(t("{name} placed on the grid", { name: slate.name }));
    }
    else if(parkSlateBesideGrid(slate,startRotation,flipX,flipY)){
      const next={...slatePlacements};delete next[id];slatePlacements=next;
      equippedSlateIds.delete(id);selectedSlateId=null;slateToolsPosition=null;
      const listScroll=$("#slate-inventory .crafted-slate-list")?.scrollTop||0;
      persistPlannerState();renderCandidateViews();renderSlateInventory();
      $("#slate-inventory .crafted-slate-list").scrollTop=listScroll;
      showToast(t("{name} placed beside the full grid", { name: slate.name }));
    } else showToast("No space is available beside the grid for that slate");
    return;
  }
  const nodeButton = event.target.closest(".talent-node[data-coordinate]");
  if (nodeButton) {
    event.preventDefault(); hidePlannerTooltip();
    if(pendingPrismPlacement)return;
    const panelName=currentTalentPanel().name;
    if(plannerState.talents.installedPrismNodes?.[panelName]===nodeButton.dataset.coordinate&&plannerState.talents.installedPrisms?.[panelName]){const item=plannerState.talents.prismInventory.find((entry)=>entry.id===plannerState.talents.installedPrisms[panelName]);clearInverseReflectedRanks(panelName,item,nodeButton.dataset.coordinate);delete plannerState.talents.installedPrisms[panelName];delete plannerState.talents.installedPrismNodes[panelName];if(item?.type==="inverse")reconcileTalentRanksAfterPrismChange(panelName);persistPlannerState();renderCandidateViews();showToast("Prism removed from talent node");return;}
    const coordinate=nodeButton.dataset.coordinate,empty=!(talentRanks.get(`${currentTalentPanel().name}:${coordinate}`)||0);
    changeTalentRank(coordinate,empty?1:-1,empty);
    return;
  }
  const blockedEquipment = event.target.closest("#equipment-grid [data-blocked-equipment-slot]");
  if (blockedEquipment) {
    event.preventDefault(); const stored = offHandBlock()?.stored;
    if (stored) { disabledEquipmentSlots.add("secondaryHand"); persistPlannerState(); renderCandidateViews(); showToast(t("{name} unequipped", { name: toastText(stored.name) })); }
    return;
  }
  const equipment = event.target.closest("[data-equipment-slot]");
  if (equipment && !disabledEquipmentSlots.has(equipment.dataset.equipmentSlot)) {
    event.preventDefault(); disabledEquipmentSlots.add(equipment.dataset.equipmentSlot); persistPlannerState(); renderCandidateViews(); showToast(t("{name} unequipped", { name: titleCase(equipment.dataset.equipmentSlot) })); return;
  }
  const inventoryItem = event.target.closest("[data-equip-inventory]");
  if (inventoryItem) {
    event.preventDefault(); equipInventoryItem(inventoryItems().find((item)=>item.id===inventoryItem.dataset.equipInventory)); return;
  }
  const skillSocket = event.target.closest('[data-open-catalog="skill"]');
  if (skillSocket) {
    const board = selectorBoardSetups(); const setup = board[Number(skillSocket.dataset.selectorRow)];
    if (!setup) return;
    event.preventDefault();
    plannerState.skills.boardSlots=assignSkillBoardSlot(plannerState.skills.boardSlots,activeSkillBoardTab,board,Number(skillSocket.dataset.selectorRow),"");
    const setupKey=setupStateKey(setup), customIndex = plannerState.skills.customSetups.findIndex((item) => (item.instanceId||item.name) === setupKey);
    if (customIndex >= 0) plannerState.skills.customSetups.splice(customIndex, 1); else plannerState.skills.setupEnabled[setupKey] = false;
    delete plannerState.skills.customSupports[setupKey]; delete plannerState.skills.supportOrder[setupKey]; delete plannerState.skills.skillLevels[setupKey];
    persistPlannerState(); renderCandidateViews(); showToast(t("{name} removed", { name: toastText(setup.name) })); return;
  }
  const supportSocket = event.target.closest('[data-open-catalog="support"]');
  if (supportSocket) {
    const board = selectorBoardSetups(true); const setup = board[Number(supportSocket.dataset.selectorRow)]; const slot = Number(supportSocket.dataset.selectorSupportSlot);
    if (!setup) return;
    const setupKey=setupStateKey(setup), order = [...(plannerState.skills.supportOrder[setupKey] || userInstalledSupports(setup).map((support) => support.name))];
    const name = order[slot]; const support = setup.supports.find((item) => item.enabled && item.name === name);
    if (!support) return;
    event.preventDefault();
    if (support.custom) plannerState.skills.customSupports[setupKey] = (plannerState.skills.customSupports[setupKey] || []).filter((item) => item.name !== support.name);
    else plannerState.skills.supportEnabled[supportStateKey(setupKey, support.name)] = false;
    while (order.length < 5) order.push(""); order[slot] = ""; plannerState.skills.supportOrder[setupKey] = order.slice(0, 5);
    persistPlannerState(); renderCandidateViews(); showToast(t("{name} removed", { name: toastText(support.name) })); return;
  }
  const slate = event.target.closest("[data-slate-id]");
  if (slate && (equippedSlateIds.has(slate.dataset.slateId) || parkedSlates[slate.dataset.slateId])) {
    event.preventDefault(); const id = slate.dataset.slateId; equippedSlateIds.delete(id); delete parkedSlates[id]; const placements = {...slatePlacements}; delete placements[id]; slatePlacements = placements; persistPlannerState(); renderCandidateViews(); showToast("Slate removed"); return;
  }
  const core = event.target.closest("[data-core-slot]");
  if (core) {
    const panel = currentTalentPanel(); const key = `${panel.name}:${core.dataset.coreSlot}`;
    if (!plannerState.talents.coreSelections[key]) return;
    event.preventDefault(); delete plannerState.talents.coreSelections[key]; persistPlannerState(); renderCandidateViews(); showToast("Core talent removed"); return;
  }
  const tree = event.target.closest("[data-talent-slot]");
  if (tree) {
    const slot = Number(tree.dataset.talentSlot); if (!plannerState.talents.selectedTrees[slot]) return;
    event.preventDefault();
    for (let index = slot; index < plannerState.talents.selectedTrees.length; index += 1) {const name=plannerState.talents.selectedTrees[index];clearTalentTreeState(name);delete plannerState.talents.installedPrisms[name];delete plannerState.talents.installedPrismNodes[name];plannerState.talents.selectedTrees[index] = "";}
    persistPlannerState(); renderCandidateViews(); showToast("Talent tree removed"); return;
  }
  const spirit = event.target.closest("[data-pactspirit-name]");
  if (spirit && plannerState.pacts.activeSpirits[spirit.dataset.pactspiritName] !== false) {
    event.preventDefault(); plannerState.pacts.activeSpirits[spirit.dataset.pactspiritName] = false; persistPlannerState(); renderCandidateViews(); showToast(t("{name} removed", { name: toastText(spirit.dataset.pactspiritName) }));
  }
});

$("#inventory-item-dialog").addEventListener("click", (event) => {
  if (event.target !== event.currentTarget) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  if (outside) event.currentTarget.close();
});

document.addEventListener("keydown",(event)=>{
  if(event.target.matches("select:not([data-native-select])")&&event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){ event.preventDefault(); openSearchableSelect(event.target,event.key); return; }
  if(!event.target.matches("#select-search-popover input"))return;
  if(event.key==="Escape"){ event.preventDefault(); closeSearchableSelect(); }
  if(event.key==="Enter"&&searchableSelectMatches.length){ event.preventDefault(); chooseSearchableOption(searchableSelectMatches[0].index); }
});
document.addEventListener("pointerdown",(event)=>{ if(event.target.matches("select:not([data-native-select])")&&event.button===0){ event.preventDefault(); event.target.focus(); openSearchableSelect(event.target); } });
document.addEventListener("input",(event)=>{ if(event.target.matches("#select-search-popover input"))renderSearchableSelectResults(event.target.value); });
document.addEventListener("click",(event)=>{
  if(event.target.closest("[data-close-select-search]")){closeSearchableSelect();return;}
  const result=event.target.closest("[data-select-search-index]"); if(result){ chooseSearchableOption(result.dataset.selectSearchIndex); return; }
  if(event.target.matches('input[type="number"]'))event.target.select();
  if(searchableSelectTarget&&!event.target.closest("#select-search-popover")&&!event.target.closest("select"))closeSearchableSelect();
});
document.addEventListener("focusin",(event)=>{ if(event.target.matches('input[type="number"]'))event.target.select(); });
document.querySelector(".loadout-tab")?.addEventListener("contextmenu",(event)=>{ if(event.target.closest(".loadout-tab-rename"))return; event.preventDefault(); startActiveBuildRename(event.currentTarget); });
document.querySelector(".loadout-tab")?.addEventListener("keydown",(event)=>{ if(event.target!==event.currentTarget||!isRenameKey(event))return; event.preventDefault(); startActiveBuildRename(event.currentTarget); });
document.addEventListener("keydown",(event)=>{
  if(!["Enter"," "].includes(event.key)||!event.target.matches(".pact-tree-node[data-pact-node-allocate],.pact-tree-node[data-open-fate-slot],.pact-tree-node[data-kismet-node]"))return;
  event.preventDefault();event.target.click();
});

document.addEventListener("click", (event) => {
  if(slatePendingDrop&&finishPendingSlateDrop(event))return;
  const pactAllocation=event.target.closest("[data-pact-node-allocate]");
  if(pactAllocation){
    const key=pactAllocation.dataset.pactNodeAllocate;
    const spiritName=pactAllocation.closest(".pact-slot")?.querySelector("[data-pactspirit-name]")?.dataset.pactspiritName;
    const nodeIndex=Number(key.slice(key.lastIndexOf(":")+1));
    const nodeCount=orderedPactspiritNodes(pactspiritTreesSs13[spiritName]).length;
    // Allocating past the Pact Point budget is refused (src/pact-limits.js; the node is greyed with the same reason). Refunds always work.
    const allocating=!(plannerState.pacts.nativeNodeQuantities?.[`${spiritName}:${nodeIndex}`]>0);
    const block=allocating?pactNodeAllocationBlock(plannerState.pacts,spiritName,nodeIndex,pactCharacter()):null;
    if(block){showToast(block);return;}
    plannerState.pacts.nativeNodeQuantities=togglePactNodeChain(plannerState.pacts.nativeNodeQuantities,spiritName,nodeIndex,nodeCount);
    refreshPactCandidate();
    return;
  }
  if(plannerState.pacts.kismetSlotMode&&event.target.closest(".pact-tree-extra"))return;
  const fateNode=event.target.closest("[data-open-fate-slot]");
  if(fateNode){openFateSlotSelector(fateNode.dataset.openFateSlot);return;}
  const fateChoice=event.target.closest("[data-select-fate-slots]");
  if(fateChoice){selectFateSlots(fateChoice.dataset.selectFateSlots);return;}
  if(event.target.closest("[data-clear-fate-slots]")){clearFateSlots($("#fate-slot-selector").dataset.spiritName);$("#fate-slot-selector").close();return;}
  if(event.target.closest("[data-close-fate-slot]")){ $("#fate-slot-selector").close();return; }
  const kismetNode=event.target.closest("[data-kismet-node]");
  if(kismetNode){openKismetCrafter(kismetNode.dataset.kismetNode,kismetNode.dataset.kismetKind);return;}
  const kismetChoice=event.target.closest("[data-select-kismet]");
  if(kismetChoice){selectKismetChoice(kismetChoice.dataset.selectKismet);return;}
  if(event.target.closest("[data-confirm-kismet]")){saveKismetSlot();return;}
  if(event.target.closest("[data-clear-kismet-slot]")){saveKismetSlot(true);return;}
  if(event.target.closest("[data-close-kismet-crafter]")){$("#kismet-crafter").close();activeKismetSlot=null;return;}
  const openPact=event.target.closest("[data-open-pactspirit-selector]");
  if(openPact){
    selectedPactspiritSlot=Number(openPact.dataset.openPactspiritSelector);
    $("[data-pactspirit-search]").value="";
    $("[data-pactspirit-category]").innerHTML=['All',...new Set(pactspiritCatalogSs13.map((entry)=>entry.category))].map((category)=>`<option value="${category}">${category==="All"?t("All"):gameName("tag",category)}</option>`).join("");
    renderPactspiritSelector();$("#pactspirit-selector").showModal();$("[data-pactspirit-search]").focus();return;
  }
  if(event.target.closest("[data-close-pactspirit-selector]")){ $("#pactspirit-selector").close();return; }
  const pactChoice=event.target.closest("[data-select-pactspirit]");
  if(pactChoice){
    const outgoing=plannerState.pacts.selectedSpirits?.[selectedPactspiritSlot]||"",nextSpirits=selectPactspirit(plannerState.pacts.selectedSpirits,selectedPactspiritSlot,pactChoice.dataset.selectPactspirit);
    // The outgoing spirit's kismets (and its Undetermined Fate) go with the pact slot to the new spirit, whose chain is allocated up to them (src/pact-kismet-carry.js).
    if(outgoing&&!nextSpirits.includes(outgoing)){
      const carry=carryKismetsToSpirit(plannerState.pacts,outgoing,pactChoice.dataset.selectPactspirit);
      plannerState.pacts.kismetSlots=carry.kismetSlots;plannerState.pacts.fateUnlocks=carry.fateUnlocks;plannerState.pacts.nativeNodeQuantities=carry.nativeNodeQuantities;
      if(carry.kept.length)showToast(`${carry.kept.length} Kismet${carry.kept.length===1?"":"s"} found no free slot of ${carry.kept.length===1?"its":"their"} kind on ${pactChoice.dataset.selectPactspirit}: kept with ${outgoing}`);
    }
    plannerState.pacts.selectedSpirits=nextSpirits;
    plannerState.pacts.activeSpirits=activeCapturedPactspirits(plannerState.pacts.selectedSpirits,selenaScorchingBeamPactsSs13.pactspirits.map((spirit)=>spirit.name));
    $("#pactspirit-selector").close();refreshPactCandidate();return;
  }
  const removePact=event.target.closest("[data-remove-pactspirit]");
  if(removePact){removeSelectedPactspirit(Number(removePact.dataset.removePactspirit));return;}
  const heroDetailTab=event.target.closest("[data-hero-detail-tab]");
  if(heroDetailTab){ activeHeroDetailTab=heroDetailTab.dataset.heroDetailTab; renderHeroTraitTree(); return; }
  const openScent=event.target.closest("[data-open-sage-scent]");
  if(openScent){ sageScentSelectorKind=openScent.dataset.openSageScent; sageScentQuery=""; $("#sage-scent-search").value=""; renderSageScentSelector(); $("#sage-scent-selector").showModal(); $("#sage-scent-search").focus(); return; }
  if(event.target.closest("[data-close-sage-scent]")){ $("#sage-scent-selector").close(); return; }
  if(event.target.closest("[data-clear-sage-scent]")){ if(sageScentSelectorKind.startsWith("special"))delete plannerState.hero.sageScent[sageScentSelectorKind]; else plannerState.hero.sageScent[sageScentSelectorKind]=""; persistPlannerState(); $("#sage-scent-selector").close(); renderHeroTraitTree(); showToast("Scent slot cleared"); return; }
  const scentChoice=event.target.closest("[data-select-sage-scent]");
  if(scentChoice){ plannerState.hero.sageScent[sageScentSelectorKind]=scentChoice.dataset.selectSageScent; persistPlannerState(); $("#sage-scent-selector").close(); renderHeroTraitTree(); showToast(t("{name} selected", { name: toastText(scentChoice.dataset.selectSageScent) })); return; }
  const openCarinoAmmo=event.target.closest("[data-open-carino-ammo]");
  if(openCarinoAmmo){ activeHeroTraitSupportId=""; activeCarinoAmmoSlot=Number(openCarinoAmmo.dataset.openCarinoAmmo); carinoAmmoQuery=""; $("#carino-ammo-search").value=""; document.querySelector("#carino-ammo-selector .eyebrow").textContent="Ranger of Glory"; $("#carino-ammo-search").placeholder="Search projectile supports..."; $("#carino-ammo-selector .carino-ammo-help").textContent="Choose a support that can support a Projectile skill and is not installed on the skill panel."; renderCarinoAmmoSelector(); $("#carino-ammo-selector").showModal(); $("#carino-ammo-search").focus(); return; }
  const openHeroTraitSupport=event.target.closest("[data-open-hero-trait-support]");
  if(openHeroTraitSupport){
    activeHeroTraitSupportId=openHeroTraitSupport.dataset.openHeroTraitSupport;
    selectorKind="hero-support"; selectorQuery=""; selectorChoiceIndex=-1; selectorSpecialConfig=null;
    const installed=selectorTargetSupport();
    selectorLevel=installed?.level||20;
    if(installed){ selectorChoiceIndex=selectorEntries().findIndex((entry)=>entry.name===installed.name); selectorSpecialConfig={...defaultConfigurableSupportConfig(installed.name,installed.effects),...(normalizeProgressionSupportConfig(installed.name,installed.specialConfig)||{})}; }
    $("#skill-selector-search").value=""; renderSkillSelector(); $("#skill-selector").showModal(); $("#skill-selector-search").focus(); return;
  }
  if(event.target.closest("[data-close-carino-ammo]")){ $("#carino-ammo-selector").close(); return; }
  if(event.target.closest("[data-clear-carino-ammo]")){ if(activeHeroTraitSupportId){ plannerState.hero.heroTraitSupports[activeHeroTraitSupportId]=""; }else{ plannerState.hero.carinoSpecialAmmoSupports[activeCarinoAmmoSlot]=""; } persistPlannerState(); $("#carino-ammo-selector").close(); renderHeroTraitTree(); showToast("Support slot cleared"); return; }
  const carinoAmmoChoice=event.target.closest("[data-select-carino-ammo]");
  if(carinoAmmoChoice){ const name=carinoAmmoChoice.dataset.selectCarinoAmmo; if(!carinoProjectileSupportOptions().some((entry)=>entry.name===name))return; plannerState.hero.carinoSpecialAmmoSupports[activeCarinoAmmoSlot]=name; persistPlannerState(); $("#carino-ammo-selector").close(); renderHeroTraitTree(); showToast(t("{name} installed", { name: toastText(name) })); return; }
  const heroTraitSupportChoice=event.target.closest("[data-select-hero-trait-support]");
  if(heroTraitSupportChoice){ plannerState.hero.heroTraitSupports[activeHeroTraitSupportId]=heroTraitSupportChoice.dataset.selectHeroTraitSupport; persistPlannerState(); $("#carino-ammo-selector").close(); renderHeroTraitTree(); showToast(t("{name} installed", { name: toastText(heroTraitSupportChoice.dataset.selectHeroTraitSupport) })); return; }
  const heroPanelTab=event.target.closest("[data-hero-panel-tab]");
  if(heroPanelTab){ writeHeroPanelTab(activeBuildViewId(),heroPanelTab.dataset.heroPanelTab); hidePlannerTooltip(); renderHeroPanel(); return; }
  if(event.target.closest("[data-change-follower]")){ followerSelectorQuery=""; $("#follower-selector-search").value=""; renderFollowerSelector(); $("#follower-selector").showModal(); $("#follower-selector-search").focus(); return; }
  if(event.target.closest("[data-close-follower-selector]")){ $("#follower-selector").close(); return; }
  const followerChoice=event.target.closest("[data-select-follower]");
  if(followerChoice){ const next=pickFollower(plannerState,followerChoice.dataset.selectFollower,followerChoice.dataset.followerRarity); $("#follower-selector").close(); commitFollower(next,`${toastText(followerById(next.followerId)?.displayName||"Follower")} · ${toastText(followerRarityById(next.rarity)?.name||"")} selected`); return; }
  const followerSlot=event.target.closest("[data-follower-skill-slot]");
  if(followerSlot){ if(!followerSlot.disabled){ hidePlannerTooltip(); openFollowerSkillSelector(Number(followerSlot.dataset.followerSkillSlot)); } return; }
  if(event.target.closest("[data-change-hero]")){ heroSelectorQuery=""; $("#hero-selector-search").value=""; renderHeroSelector(); $("#hero-selector").showModal(); $("#hero-selector-search").focus(); return; }
  if(event.target.closest("[data-close-hero-selector]")){ $("#hero-selector").close(); return; }
  const heroChoice=event.target.closest("[data-select-hero]");
  if(heroChoice){
    const hero=heroById(heroChoice.dataset.selectHero);
    if(!hero)return;
    plannerState.hero=switchHeroLoadout(plannerState.hero,hero.id);
    // Only Iris 1 / 2 keep a Spirit Magus in an active skill slot: for any other hero it leaves the board (user decision 2026-10-21;
    // the board is build-wide, so switching back to Iris does not restore it).
    plannerState.skills=removeActiveSlotMagi(plannerState.skills,hero.id).skills;
    const lunarToast=unequipMismatchedLunarMemories();
    persistPlannerState(); $("#hero-selector").close(); renderCandidateViews(); showToast(lunarToast||`${toastText(hero.name)} · ${toastText(hero.trait)} selected`); return;
  }
  const closeTalentPicker = event.target.closest("[data-close-talent-picker]");
  if (closeTalentPicker) $("#talent-panel-picker").close();
  const closeCorePicker = event.target.closest("[data-close-core-picker]");
  if (closeCorePicker) $("#core-talent-picker").close();
  const resetTalentsButton=event.target.closest("[data-reset-talents]");
  if(resetTalentsButton){ clearTalentTreeState(activeTalentPanel); persistPlannerState(); renderCandidateViews(); showToast(t("{name} points reset", { name: toastText(activeTalentPanel) })); return; }
  const reselectTreeButton=event.target.closest("[data-reselect-tree]");
  if(reselectTreeButton){ const slot=plannerState.talents.selectedTrees.indexOf(activeTalentPanel); activeTalentSlot=slot>=0?slot:0; renderTalents(); $("#talent-panel-picker").showModal(); return; }
  const installPrismButton=event.target.closest("[data-install-prism]");
  if(installPrismButton){openPrismInventory();return;}
  if(event.target.closest("[data-cancel-prism-placement]")){pendingPrismPlacement=null;renderTalents();return;}
  if(event.target.closest("[data-close-prism-inventory]")){$("#prism-inventory-dialog").close();return;}
  if(event.target.closest("[data-open-prism-crafter]")){openPrismCrafter();return;}
  if(event.target.closest("[data-close-prism-crafter],[data-cancel-prism-crafter]")){$("#prism-crafter-dialog").close();openPrismInventory();return;}
  const editPrism=event.target.closest("[data-edit-crafted-prism]");
  if(editPrism){const item=plannerState.talents.prismInventory.find((entry)=>entry.id===editPrism.dataset.editCraftedPrism);if(item)openPrismCrafter(item);return;}
  const prismType=event.target.closest("[data-prism-type]");
  if(prismType){prismDraft=newPrismDraft(prismType.dataset.prismType);prismCraftRow=null;prismCraftQuery="";renderPrismCrafter();return;}
  const prismBaseTile=event.target.closest("#prism-crafter-form [data-prism-base-tile]");
  if(prismBaseTile&&prismDraft){choosePrismBase(prismBaseTile.dataset.prismBaseTile);return;}
  const prismPanelTabButton=event.target.closest("#prism-crafter-form [data-prism-panel-tab]");
  if(prismPanelTabButton&&prismDraft){prismPanelTab=prismPanelTabButton.dataset.prismPanelTab;renderPrismCrafter();focusPanelSearch($("#prism-crafter-form"))||$(`#prism-crafter-form [data-prism-panel-tab="${prismPanelTab}"]`)?.focus({preventScroll:true});return;}
  const prismRowButton=event.target.closest("#prism-crafter-form [data-prism-row]");
  if(prismRowButton&&prismDraft){selectPrismRow(prismRowButton.dataset.prismRow);return;}
  const prismOption=event.target.closest("#prism-crafter-form [data-prism-panel-option]");
  if(prismOption&&prismDraft){togglePrismPanelOption(prismOption.dataset.prismPanelOption);return;}
  const prismRowClear=event.target.closest("#prism-crafter-form [data-prism-row-clear]");
  if(prismRowClear&&prismDraft){clearPrismRow(prismRowClear.dataset.prismRowClear);return;}
  const installItem=event.target.closest("[data-install-crafted-prism]");
  if(installItem){installCraftedPrism(installItem.dataset.installCraftedPrism);return;}
  const deletePrism=event.target.closest("[data-delete-crafted-prism]");
  if(deletePrism){const id=deletePrism.dataset.deleteCraftedPrism;for(const [name,itemId] of Object.entries(plannerState.talents.installedPrisms||{}))if(itemId===id){const item=plannerState.talents.prismInventory.find((entry)=>entry.id===id);clearInverseReflectedRanks(name,item,plannerState.talents.installedPrismNodes[name]);delete plannerState.talents.installedPrisms[name];delete plannerState.talents.installedPrismNodes[name];if(item?.type==="inverse")reconcileTalentRanksAfterPrismChange(name);}plannerState.talents.prismInventory=plannerState.talents.prismInventory.filter((item)=>item.id!==id);persistPlannerState();renderCandidateViews();renderPrismInventory();return;}
  if(event.target.closest("[data-unequip-prism]")){const name=plannerState.talents.selectedTrees[activePrismTreeSlot],item=plannerState.talents.prismInventory.find((entry)=>entry.id===plannerState.talents.installedPrisms[name]);clearInverseReflectedRanks(name,item,plannerState.talents.installedPrismNodes[name]);delete plannerState.talents.installedPrisms[name];delete plannerState.talents.installedPrismNodes[name];if(item?.type==="inverse")reconcileTalentRanksAfterPrismChange(name);persistPlannerState();renderCandidateViews();renderPrismInventory();return;}
  if(event.target.closest("[data-confirm-prism-craft]")){if(!prismDraft?.base)return;const editing=Boolean(prismEditingId),item=prismCraftedItem(prismDraft,prismEditingId||globalThis.crypto?.randomUUID?.()||`prism-${Date.now()}`);if(editing){const index=plannerState.talents.prismInventory.findIndex((entry)=>entry.id===prismEditingId);if(index<0)return;plannerState.talents.prismInventory[index]=item;}else plannerState.talents.prismInventory.push(item);persistPlannerState();$("#prism-crafter-dialog").close();renderCandidateViews();renderPrismInventory();$("#prism-inventory-dialog").showModal();showToast(`${prismName(item)} ${editing?"updated":"crafted"}`);return;}
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    if(viewButton.dataset.view==="slates"){ activateWorkspaceView("talents"); setTalentSlateMode(true); renderTalents(); saveWorkspaceLocation(); }
    else if(viewButton.dataset.view==="builds"&&activeSectionTab==="notes") returnToBuild();
    else { if(viewButton.dataset.view==="talents") setTalentSlateMode(false); activateWorkspaceView(viewButton.dataset.view); }
  }
  const activateBuildButton = event.target.closest("[data-activate-build]");
  if (activateBuildButton) { persistPlannerState(); setActiveBuild(activateBuildButton.dataset.activateBuild); applyPlannerState(loadPlannerState()); renderCandidateViews(); returnToBuild(); showToast("Build selected"); }
  const editBuildButton = event.target.closest("[data-edit-build]");
  if (editBuildButton) { persistPlannerState(); setActiveBuild(editBuildButton.dataset.editBuild); applyPlannerState(loadPlannerState()); renderCandidateViews(); returnToBuild(); showToast("Build opened for editing"); }
  const newBuildButton = event.target.closest("[data-new-build]");
  if (newBuildButton) { createBuild({ name:"New build", state:emptyPlannerState() }); applyPlannerState(loadPlannerState()); selectedSkillIndex=0; renderCandidateViews(); returnToBuild(); showToast("New build ready · Rename it in Build Library"); }
  const duplicateBuildButton = event.target.closest("[data-duplicate-build]");
  if (duplicateBuildButton) { persistPlannerState(); duplicateActiveBuild(); applyPlannerState(loadPlannerState()); renderCandidateViews(); if(activeSectionTab==="notes")returnToBuild(); showToast("Build duplicated — safe to experiment"); }
  if (event.target.closest("[data-builds-back]")) { event.preventDefault(); returnToBuild(); }
  const saveMetaButton = event.target.closest("[data-save-build-meta]");
  if (saveMetaButton) { updateActiveBuildMetadata({ name: $("[data-build-name]").value }); /* no Notes field since 2026-10-29: saved notes stay as they are */ renderBuilds(); showToast("Build details saved"); }
  const deleteBuildButton = event.target.closest("[data-delete-build]");
  if (deleteBuildButton) {
    const build=loadBuildLibrary().builds.find((entry)=>entry.id===deleteBuildButton.dataset.deleteBuild);
    if(build){const dialog=$("#delete-build-confirm");dialog.dataset.buildId=build.id;$("#delete-build-message").textContent=t("This will permanently delete “{name}” and its autosaves from this browser. This cannot be undone.", { name: build.name });dialog.showModal();}
  }
  if(event.target.closest("[data-cancel-delete-build]")){$("#delete-build-confirm").close();delete $("#delete-build-confirm").dataset.buildId;}
  if(event.target.closest("[data-confirm-delete-build]")){
    const dialog=$("#delete-build-confirm"),id=dialog.dataset.buildId;
    dialog.close();delete dialog.dataset.buildId;
    if(id){deleteBuild(id);applyPlannerState(loadPlannerState());renderCandidateViews();activateWorkspaceView("builds",{scroll:false});showToast("Build deleted");}
  }
  if(event.target.closest("[data-backup-builds]")){persistPlannerState();try{showToast(`Backup downloaded · ${downloadBackup()}`);}catch{showToast("The backup could not be created");}}
  if(event.target.closest("[data-restore-builds]"))$("#restore-builds-file").click();
  if(event.target.closest("[data-resume-calculations]")){setSafeMode(sessionStorage,false);location.reload();}
  if(event.target.closest("[data-start-new-library]")){try{startNewLibrary();applyPlannerState(loadPlannerState());renderCandidateViews();renderLibraryNotice();updateStorageStatus();showToast("New library started · Your unreadable data stays backed up");}catch(error){showToast(error?.message||"A new library could not be started");}}
  if(event.target.closest("[data-delete-all-builds]"))$("#delete-all-builds-confirm").showModal();
  if(event.target.closest("[data-cancel-delete-all-builds]"))$("#delete-all-builds-confirm").close();
  if(event.target.closest("[data-confirm-delete-all-builds]")){$("#delete-all-builds-confirm").close();deleteAllBuilds();applyPlannerState(loadPlannerState());renderCandidateViews();activateWorkspaceView("builds",{scroll:false});showToast("All builds deleted");}
  const selenaDanceNode=event.target.closest("[data-selena-dance-node]");
  if(selenaDanceNode){
    if(selenaDanceNode.dataset.selenaDanceNode===heroTraitTree(plannerState.hero.selectedHeroId)?.base)return;
    const heroId=plannerState.hero.selectedHeroId, rules=heroTreeRules(plannerState.hero,heroId), name=selenaDanceNode.dataset.selenaDanceNode, before=heroTreeSelections(plannerState.hero,heroId), result=rules.toggle(before,name);
    if(result.error){ showToast(result.error); return; }
    commitTreeTraits(heroId,result.rows); showToast(before.includes(name)?"Trait path shortened":`${name} selected under ${rules.rowName(result.rows.indexOf(name))}`); return;
  }
  const traitChoiceButton = event.target.closest("[data-hero-trait]");
  if (traitChoiceButton) {
    const tier = traitChoiceButton.dataset.heroTraitTier;
    const name = traitChoiceButton.dataset.heroTrait;
    plannerState.hero.selectedTraits[tier] = name;
    persistPlannerState(); renderHeroTraitTree(); render(); renderConfiguration(); showToast(t("{name} selected", { name: toastText(name) }));
  }
  const memoryButton = event.target.closest("[data-memory-tier]");
  if (memoryButton) {
    activeHeroMemoryTier=memoryButton.dataset.memoryTier;
    renderHeroMemoryInventory();
    $("#hero-memory-selector").showModal();
  }
  if(event.target.closest("[data-close-hero-memory]")){ $("#hero-memory-selector").close(); return; }
  if(event.target.closest("[data-clear-base-memory]")){plannerState.hero.baseTraitMemoryId="";plannerState.hero.baseTraitMemoryRoll=null;persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();return;}
  const equipBaseMemoryButton=event.target.closest("[data-equip-base-memory]");
  if(equipBaseMemoryButton){
    const memory=plannerState.hero.memoryInventory?.find((item)=>item.id===equipBaseMemoryButton.dataset.equipBaseMemory),slot=equippedBaseTraitSlot(plannerState.hero);
    if(!slot||!canEquipBaseTraitMemory(memory)&&plannerState.hero.baseTraitMemoryId!==memory?.id)return;
    if(plannerState.hero.baseTraitMemoryId===memory.id){plannerState.hero.baseTraitMemoryId="";plannerState.hero.baseTraitMemoryRoll=null;}
    else{plannerState.hero.baseTraitMemoryId=memory.id;plannerState.hero.baseTraitMemoryRoll=slot.reduction;}
    persistPlannerState();renderHeroTraitTree();renderHeroMemoryInventory();return;
  }
  if(event.target.closest("[data-clear-hero-memory]")){ unequipHeroMemory(activeHeroMemoryTier); return; }
  if(event.target.closest("[data-craft-hero-memory]")){ startHeroMemoryCraft(); return; }
  if(event.target.closest("[data-back-hero-memory]")){ memoryDraft=null; editingMemoryId=null; renderHeroMemoryInventory(); return; }
  const memoryRowButton=event.target.closest("#hero-memory-content [data-memory-row]");
  if(memoryRowButton&&memoryDraft){ if(memoryCraftRow!==memoryRowButton.dataset.memoryRow){ memoryCraftRow=memoryRowButton.dataset.memoryRow; memoryPanelQuery=""; renderHeroMemoryCraft(); } focusPanelSearch($("#hero-memory-content"))||$(`#hero-memory-content [data-memory-row="${memoryCraftRow}"]`)?.focus({preventScroll:true}); return; }
  const memoryTab=event.target.closest("#hero-memory-content [data-memory-panel-tab]");
  if(memoryTab&&memoryDraft){ memoryRevivedTab=memoryTab.dataset.memoryPanelTab; renderHeroMemoryCraft(); focusPanelSearch($("#hero-memory-content"))||$(`#hero-memory-content [data-memory-panel-tab="${memoryRevivedTab}"]`)?.focus({preventScroll:true}); return; }
  const memoryOption=event.target.closest("#hero-memory-content [data-memory-panel-option]");
  if(memoryOption&&memoryDraft){ toggleMemoryPanelOption(memoryOption.dataset.memoryPanelOption); return; }
  const memoryRowClear=event.target.closest("#hero-memory-content [data-memory-row-clear]");
  if(memoryRowClear&&memoryDraft){ setMemoryRowValue(memoryRowClear.dataset.memoryRowClear,""); memoryCraftRow=memoryRowClear.dataset.memoryRowClear; renderHeroMemoryCraft(); $(`#hero-memory-content [data-memory-row="${memoryCraftRow}"]`)?.focus({preventScroll:true}); return; }
  const memoryTypeButton=event.target.closest("[data-memory-type]");
  if(memoryTypeButton){
    const nextType=memoryTypeButton.dataset.memoryType;
    if(memoryDraft.type===nextType)return;
    const scroll=$("#hero-memory-content .hero-memory-form")?.scrollTop||0;
    memoryDraft.type=nextType;
    memoryDraft.name=nextType;
    memoryDraft.baseStat="";
    renderHeroMemoryCraft();
    ($("#hero-memory-content .hero-memory-form")||{}).scrollTop=scroll;
    return;
  }
  const memoryRarityButton=event.target.closest("[data-memory-rarity]");
  if(memoryRarityButton){ const rarityChanged=memoryDraft.rarity!==memoryRarityButton.dataset.memoryRarity; memoryDraft.rarity=memoryRarityButton.dataset.memoryRarity; if(rarityChanged)trimMemoryDraftToRarity(memoryDraft); memoryDraft.enhancementLevel=clampMemoryEnhancement(memoryDraft.enhancementLevel,memoryDraft.rarity); memoryDraft.traitLevelBonus=traitLevelBonusForEnhancement(memoryDraft.enhancementLevel); renderHeroMemoryCraft(); return; }
  const revivedTierButton=event.target.closest("[data-revived-tier]");
  if(revivedTierButton){
    memoryDraft.revivedTier=Number(revivedTierButton.dataset.revivedTier);
    memoryDraft.revivedRoll=revivedAffixRollRange(revivedAffixTiers(memoryDraft.revivedAffix).find((entry)=>entry.tier===memoryDraft.revivedTier)?.effect)?.max??null;
    const scroll=$("#hero-memory-content .hero-memory-form")?.scrollTop||0;renderHeroMemoryCraft();($("#hero-memory-content .hero-memory-form")||{}).scrollTop=scroll;focusMemoryRollValue("revivedRoll");return;
  }
  const memoryTierButton=event.target.closest("[data-memory-tier-choice]");
  if(memoryTierButton){
    const [group,index,tier]=memoryTierButton.dataset.memoryTierChoice.split("."),tierGroup=group==="fixedAffixes"?"fixedTiers":"randomTiers",rollGroup=group==="fixedAffixes"?"fixedRolls":"randomRolls";
    memoryDraft[tierGroup][Number(index)]=Number(tier);
    memoryDraft[rollGroup][Number(index)]=memoryRollRange(memoryTierOptions(group,memoryDraft[group][Number(index)],Number(tier)).find((entry)=>entry.tier===Number(tier))?.effect||"")?.max??null;
    const scroll=$("#hero-memory-content .hero-memory-form")?.scrollTop||0;
    renderHeroMemoryCraft();($("#hero-memory-content .hero-memory-form")||{}).scrollTop=scroll;
    focusMemoryRollValue(`${rollGroup}.${index}`);
    if(document.activeElement?.dataset.memoryField!==`${rollGroup}.${index}`)focusMemoryRollValue(`${group}.${index}`);
    return;
  }
  const editMemoryButton=event.target.closest("[data-edit-crafted-memory]");
  if(editMemoryButton){ const memory=plannerState.hero.memoryInventory?.find((item)=>item.id===editMemoryButton.dataset.editCraftedMemory); if(memory)startHeroMemoryCraft(memory); return; }
  const copyMemoryButton=event.target.closest("[data-copy-crafted-memory]");
  if(copyMemoryButton){
    const original=plannerState.hero.memoryInventory?.find((item)=>item.id===copyMemoryButton.dataset.copyCraftedMemory);
    if(!original)return;
    const copy={...structuredClone(original),id:globalThis.crypto?.randomUUID?.()||`memory-${Date.now()}-${Math.random().toString(36).slice(2)}`};
    plannerState.hero.memoryInventory.push(copy);
    persistPlannerState();renderHeroMemoryInventory();showToast(t("{name} copied", { name: toastText(original.name) }));
    return;
  }
  const equipMemoryButton=event.target.closest("[data-equip-crafted-memory]");
  if(equipMemoryButton){ const memory=plannerState.hero.memoryInventory?.find((item)=>item.id===equipMemoryButton.dataset.equipCraftedMemory); if(memory){const tier=Object.keys(plannerState.hero.equippedMemoryIds||{}).find((key)=>plannerState.hero.equippedMemoryIds[key]===memory.id);if(tier)unequipHeroMemory(tier);else equipHeroMemory(memory);} return; }
  const deleteMemoryButton=event.target.closest("[data-delete-crafted-memory]");
  if(deleteMemoryButton){ const id=deleteMemoryButton.dataset.deleteCraftedMemory; plannerState.hero.memoryInventory=(plannerState.hero.memoryInventory||[]).filter((memory)=>memory.id!==id); for(const [tier,equippedId] of Object.entries(plannerState.hero.equippedMemoryIds||{}))if(equippedId===id){ delete plannerState.hero.equippedMemoryIds[tier]; plannerState.hero.memories[tier]=""; plannerState.hero.memoryTraitLevels[tier]=0; } clearInvalidBaseTraitMemory(); persistPlannerState(); renderHeroTraitTree(); renderHeroMemoryInventory(); showToast("Memory deleted"); return; }
  if(event.target.closest("[data-save-crafted-memory]")){ if(!memoryDraft?.rarity||!memoryDraft.baseStat)return; if(editingMemoryId&&(Object.values(plannerState.hero.equippedMemoryIds||{}).includes(editingMemoryId)||plannerState.hero.baseTraitMemoryId===editingMemoryId)&&otherEquippedRevivedMemory(memoryDraft)){showToast("Only one revived memory can be equipped");return;} plannerState.hero.memoryInventory||=[]; const enhancementLevel=clampMemoryEnhancement(memoryDraft.enhancementLevel,memoryDraft.rarity),memory={...memoryDraft,enhancementLevel,traitLevelBonus:traitLevelBonusForEnhancement(enhancementLevel),id:editingMemoryId||globalThis.crypto?.randomUUID?.()||`memory-${Date.now()}`,name:memoryDraft.type}; const index=plannerState.hero.memoryInventory.findIndex((item)=>item.id===memory.id); if(index>=0)plannerState.hero.memoryInventory[index]=memory; else plannerState.hero.memoryInventory.push(memory); for(const [tier,equippedId] of Object.entries(plannerState.hero.equippedMemoryIds||{}))if(equippedId===memory.id){ if(memory.type!==heroMemoryTypeForTier(tier)){delete plannerState.hero.equippedMemoryIds[tier];plannerState.hero.memories[tier]="";plannerState.hero.memoryTraitLevels[tier]=0;}else{plannerState.hero.memories[tier]=memory.name;plannerState.hero.memoryTraitLevels[tier]=traitLevelBonusForEnhancement(memory.enhancementLevel);} } clearInvalidBaseTraitMemory(); const lunarToast=unequipMismatchedLunarMemories(); memoryDraft=null; editingMemoryId=null; persistPlannerState(); renderHeroTraitTree(); renderHeroMemoryInventory(); showToast(lunarToast?`${t("{name} saved", { name: toastText(memory.name) })} · ${lunarToast}`:t("{name} saved", { name: toastText(memory.name) })); return; }
  const talentSlotButton=event.target.closest("[data-talent-slot]");
  if (talentSlotButton && !event.target.closest("[data-talent-slates]")) {
    pendingPrismPlacement=null;
    setTalentSlateMode(false);
    activeTalentSlot=Number(talentSlotButton.dataset.talentSlot);
    const selected=plannerState.talents.selectedTrees[activeTalentSlot];
    if (selected) { activeWorkspaceView="talents"; activeTalentPanel=selected; renderTalents(); saveWorkspaceLocation(); return; }
    renderTalents(); $("#talent-panel-picker").showModal();
  }
  const talentSlatesButton=event.target.closest("[data-talent-slates]");
  if(talentSlatesButton){ activeWorkspaceView="talents"; setTalentSlateMode(true); renderTalents(); renderSlates(); saveWorkspaceLocation(); }
  const selectPanelButton=event.target.closest("[data-select-panel]");
  if (selectPanelButton) {
    const name=selectPanelButton.dataset.selectPanel;
    const previous=plannerState.talents.selectedTrees[activeTalentSlot];
    if (previous!==name){clearTalentTreeState(previous);delete plannerState.talents.installedPrisms[previous];delete plannerState.talents.installedPrismNodes[previous];}
    plannerState.talents.selectedTrees[activeTalentSlot]=name;
    if (activeTalentSlot===0 && !talentFamiliesSs13[name].includes(plannerState.talents.selectedTrees[1])) {const removed=plannerState.talents.selectedTrees[1];clearTalentTreeState(removed);delete plannerState.talents.installedPrisms[removed];delete plannerState.talents.installedPrismNodes[removed];plannerState.talents.selectedTrees[1]="";}
    activeWorkspaceView="talents";
    activeTalentPanel=name;
    selectedTalentCoordinate=(currentTalentPanel().allocatedNodes[0]?.coordinate || currentTalentPanel().nodes[0].coordinate).join(",");
    persistPlannerState(); $("#talent-panel-picker").close(); renderTalents(); saveWorkspaceLocation();
  }
  const coreSlotButton=event.target.closest("[data-core-slot]");
  if (coreSlotButton) { activeCoreThreshold=Number(coreSlotButton.dataset.coreSlot); renderCoreTalentPicker(activeCoreThreshold); $("#core-talent-picker").showModal(); }
  const coreOptionButton=event.target.closest("[data-core-option]");
  if (coreOptionButton && !coreOptionButton.disabled) { plannerState.talents.coreSelections[`${activeTalentPanel}:${activeCoreThreshold}`]=coreOptionButton.dataset.coreOption; persistPlannerState(); $("#core-talent-picker").close(); renderTalents(); showToast(t("{name} selected", { name: coreOptionButton.dataset.coreOption })); }
  const nodeButton = event.target.closest(".talent-node[data-coordinate]");
  if (nodeButton) { hidePlannerTooltip(); if(pendingPrismPlacement){placeCraftedPrism(nodeButton.dataset.coordinate);return;} if(plannerState.talents.installedPrismNodes?.[activeTalentPanel]===nodeButton.dataset.coordinate&&plannerState.talents.installedPrisms?.[activeTalentPanel]){openPrismInventory();return;} changeTalentRank(nodeButton.dataset.coordinate, 1); }
  const equipmentButton = event.target.closest("[data-equipment-slot]");
  if (equipmentButton) {
    selectedEquipmentSlot=equipmentButton.dataset.equipmentSlot;
    const equippedItem=currentEquipmentImpact().allItems.find((entry)=>entry.slot===selectedEquipmentSlot);
    if(equippedItem&&!disabledEquipmentSlots.has(selectedEquipmentSlot)){
      const sourceId=plannerState.equipmentOverrides?.[selectedEquipmentSlot]?.sourceInventoryId;
      const inventoryItem=inventoryItems().find((entry)=>entry.id===sourceId)||inventoryItems().find((entry)=>entry.slot===selectedEquipmentSlot&&entry.name===equippedItem.name);
      if(inventoryItem){ selectedInventoryItemId=inventoryItem.id; inventoryItemEditing=false; renderInventoryItemDialog(); $("#inventory-item-dialog").showModal(); }
    } else renderEquipment();
  }
  const openEquipmentCraft=event.target.closest("[data-open-equipment-craft]");
  if(openEquipmentCraft){ editingCraftItemId=null; equipmentCraftMode=openEquipmentCraft.dataset.openEquipmentCraft; selectedVoraxBaseName=""; selectedLegendaryIndex=-1; selectedLegendaryBase=""; selectedLegendaryBeltBlendId=""; selectedLegendaryTowerSequenceId=""; selectedCorrosionIndex=-1; selectedLegendaryCorrodedModifiers=new Set(); selectedLegendaryPlaceholderChoices=new Map(); selectedLegendaryTierChoices=new Map(); selectedFolkloreRingOption="left"; craftAemberTargetId=""; editingAemberLines=[]; equipmentSearch=""; openCardPicker=null; renderEquipmentCrafter(); $("#equipment-crafter").showModal(); focusLegendarySearch(); if(!$("#equipment-crafter-body [data-legendary-search]"))focusPanelSearch($("#equipment-crafter-body")); }
  const voraxBaseChoice=event.target.closest("[data-select-vorax-base]");
  if(voraxBaseChoice){ selectedVoraxBaseName=voraxBaseChoice.dataset.selectVoraxBase; openCardPicker=null; renderEquipmentCrafter(); }
  if(event.target.closest("[data-change-vorax-base]")){ selectedVoraxBaseName=""; openCardPicker=null; renderEquipmentCrafter(); }
  const voraxLegendaryToggle=event.target.closest("[data-toggle-vorax-legendary]");
  if(voraxLegendaryToggle){
    const index=Number(voraxLegendaryToggle.dataset.toggleVoraxLegendary), activating=voraxLegendaryToggle.dataset.legendaryActive!=="true", body=$("#equipment-crafter-body");
    if(activating&&body.querySelectorAll('[data-toggle-vorax-legendary][data-legendary-active="true"]').length>=2){ showToast("A Vorax item can inherit up to two Legendary affixes"); return; }
    voraxLegendaryToggle.dataset.legendaryActive=String(activating); voraxLegendaryToggle.setAttribute("aria-pressed",String(activating)); voraxLegendaryToggle.closest(".craft-affix-control")?.classList.toggle("legendary-affix-active",activating);
    const select=body.querySelector(`[data-craft-affix-family="${index}"]`), type=body.querySelector("[data-craft-type]")?.value; if(select){ select.innerHTML=craftAffixFamilyOptions(type,index); select.value=""; }
    updateCraftAffixConfig(index); updateCraftPreview();
  }
  if(event.target.closest("[data-close-equipment-craft]")){ editingCraftItemId=null; $("#equipment-crafter").close(); }
  const legendaryChoice=event.target.closest("[data-legendary-id]");
  if(legendaryChoice){ selectedLegendaryIndex=legendaryGearSs13.findIndex((entry)=>entry.id===legendaryChoice.dataset.legendaryId); selectedLegendaryBase=defaultBaseForItem(legendaryGearSs13[selectedLegendaryIndex]); selectedLegendaryBeltBlendId=""; selectedLegendaryTowerSequenceId=""; selectedCorrosionIndex=-1; selectedLegendaryCorrodedModifiers=new Set(); selectedLegendaryPlaceholderChoices=new Map(); selectedLegendaryTierChoices=new Map(); selectedFolkloreRingOption="left"; craftAemberTargetId=""; editingAemberLines=[]; openCardPicker=null; renderEquipmentCrafter(); }
  if(event.target.closest("[data-change-legendary]")){ craftAemberTargetId=""; editingAemberLines=[]; selectedLegendaryIndex=-1; selectedLegendaryBase=""; selectedLegendaryBeltBlendId=""; selectedLegendaryTowerSequenceId=""; selectedCorrosionIndex=-1; selectedLegendaryCorrodedModifiers=new Set(); selectedLegendaryPlaceholderChoices=new Map(); selectedLegendaryTierChoices=new Map(); openCardPicker=null; renderEquipmentCrafter(); focusLegendarySearch(); }
  const toggleLegendaryCorrosion=event.target.closest("[data-toggle-legendary-corrosion]");
  if(toggleLegendaryCorrosion){ const index=Number(toggleLegendaryCorrosion.dataset.toggleLegendaryCorrosion); if(selectedLegendaryCorrodedModifiers.has(index)) selectedLegendaryCorrodedModifiers.delete(index); else selectedLegendaryCorrodedModifiers.add(index); refreshLegendaryModRow(index,`#equipment-crafter-body [data-toggle-legendary-corrosion="${index}"]`); }
  const addCraftedEquipment=event.target.closest("[data-add-crafted-equipment]");
  if(addCraftedEquipment){
    let item;
    if(equipmentCraftMode==="legendary") { const selected=legendaryGearSs13[selectedLegendaryIndex]; if(!selected){ showToast("Select a legendary item first"); return; } const aemberCraft=craftAemberItem(selected); if(aemberCraft&&isTransformedAember(aemberCraft)){ const {id:ignoredId,remoteIcon:ignoredIcon,...crafted}=legendaryCraftItem(configuredLegendaryModifiers()); item=crafted; } else { const {remoteIcon,variant:catalogVariant,...localItem}=structuredClone(selected), blend=beltBlendById(selectedLegendaryBeltBlendId), sequence=towerSequenceById(selectedLegendaryTowerSequenceId), legendaryModifiers=configuredLegendaryModifiers(), implicitModifiers=legendaryGameBaseLines({...selected,modifiers:legendaryModifiers})?.lines||[]; item={...localItem,...(blend?{beltBlendId:blend.id}:{}),...(sequence?{towerSequenceId:sequence.id}:{}),legendaryModifiers,...(implicitModifiers.length?{implicitModifiers}:{}),itemLevel:100,energy:equipmentEnergyAllowed(selected.slot)?Number($("#equipment-crafter-body [data-legendary-energy]")?.value)||0:0,modifiers:[...legendaryModifiers,...implicitModifiers,...(blend?[blend.modifier]:[]),...(sequence?[sequence.modifier]:[])],corrodedModifierIndices:[...selectedLegendaryCorrodedModifiers],base:selectedLegendaryBase||defaultBaseForItem(selected),rarity:"legendary"}; const corrosion=aemberCraft?"":configuredCorrosionModifier(), aemberLines=aemberCraft?aemberEditingTexts():[]; if(corrosion) item.corrosionModifiers=[corrosion]; if(aemberLines.length) item.corrosionModifiers=aemberLines; } }
    else item=currentCraftPreview();
    item=definedItemFields(item);
    const editingItem=editingCraftItemId?plannerState.equipmentInventory.find((entry)=>entry.id===editingCraftItemId):null, editedBefore=editingItem?structuredClone(editingItem):null, overridesBefore=structuredClone(plannerState.equipmentOverrides||{});
    if(editingItem){ const id=editingItem.id; Object.keys(editingItem).forEach((key)=>delete editingItem[key]); Object.assign(editingItem,item,{id}); for(const [slot,override] of Object.entries(plannerState.equipmentOverrides||{})){ if(override.sourceInventoryId===id){ const {id:ignored,source,slot:sourceSlot,remoteIcon,...updatedOverride}=editingItem; plannerState.equipmentOverrides[slot]={...structuredClone(updatedOverride),sourceInventoryId:id}; } } }
    else { item.id=`gear-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; plannerState.equipmentInventory.push(item); }
    // A save the state check refuses (an item field the saved shape does not hold) takes the item back out, so it cannot block every
    // later save of this tab; the dialog stays open with the reason.
    try{ persistPlannerState(); }catch(error){ if(editingItem){ const at=plannerState.equipmentInventory.findIndex((entry)=>entry.id===editedBefore.id); if(at>=0)plannerState.equipmentInventory[at]=editedBefore; } else plannerState.equipmentInventory=plannerState.equipmentInventory.filter((entry)=>entry.id!==item.id); plannerState.equipmentOverrides=overridesBefore; console.error(error); showToast(t("The item could not be saved: {reason}",{reason:error?.message||String(error)})); return; }
    const edited=Boolean(editingItem); editingCraftItemId=null; $("#equipment-crafter").close(); renderCandidateViews(); showToast(`${toastText(item.name)} ${edited?"updated":"added to Inventory"}`);
  }
  const inventoryButton=event.target.closest("[data-equip-inventory]");
  if(inventoryButton&&!event.target.closest("[data-quick-edit-item],[data-duplicate-item]")){ const item=inventoryItems().find((entry)=>entry.id===inventoryButton.dataset.equipInventory); if(item){ hidePlannerTooltip(); selectedInventoryItemId=item.id; inventoryItemEditing=false; renderInventoryItemDialog(); $("#inventory-item-dialog").showModal(); } }
  const quickEdit=event.target.closest("[data-quick-edit-item]");
  if(quickEdit){ const item=inventoryItems().find((entry)=>entry.id===quickEdit.dataset.quickEditItem); openInventoryItemEditor(item); }
  const duplicateItemButton=event.target.closest("[data-duplicate-item]");
  if(duplicateItemButton){ const source=inventoryItems().find((item)=>item.id===duplicateItemButton.dataset.duplicateItem); if(source){ const {id,...copy}=structuredClone(source); copy.id=`gear-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; copy.name=itemBaseName(copy); plannerState.equipmentInventory.push(copy); persistPlannerState(); renderCandidateViews(); showToast(t("{name} duplicated", { name: toastText(source.name) })); } }
  if(event.target.closest("[data-close-inventory-item]")) $("#inventory-item-dialog").close();
  if(event.target.closest("[data-equip-selected-item]")){ const item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId); if(isItemEquipped(item)){ disabledEquipmentSlots.add(equippedSlotForInventoryItem(item)||compatibleEquipmentSlot(item)); persistPlannerState(); renderCandidateViews(); showToast(t("{name} unequipped", { name: toastText(item.name) })); } else equipInventoryItem(item); $("#inventory-item-dialog").close(); }
  if(event.target.closest("[data-edit-inventory-item]")){ const item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId); openInventoryItemEditor(item); }
  if(event.target.closest("[data-copy-inventory-item]")){ const source=inventoryItems().find((item)=>item.id===selectedInventoryItemId); if(source){ const {id,...copy}=structuredClone(source); copy.id=`gear-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; copy.name=itemBaseName(copy); plannerState.equipmentInventory.push(copy); $("#inventory-item-dialog").close(); persistPlannerState(); renderCandidateViews(); showToast(t("{name} duplicated", { name: toastText(source.name) })); } }
  const toggleEditCorrosion=event.target.closest("[data-toggle-edit-corrosion]");
  if(toggleEditCorrosion){ const index=Number(toggleEditCorrosion.dataset.toggleEditCorrosion); if(editingCorrodedModifierIndices.has(index)) editingCorrodedModifierIndices.delete(index); else editingCorrodedModifierIndices.add(index); editingLegendaryTexts.delete(index); refreshInventoryModRow(index,`#inventory-item-body [data-toggle-edit-corrosion="${index}"]`); }
  if(event.target.closest("[data-delete-inventory-item]")){ const item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId); if(item?.id.startsWith("captured-")){ plannerState.removedInventoryItemIds=[...new Set([...(plannerState.removedInventoryItemIds||[]),item.id])]; disabledEquipmentSlots.add(item.slot); } else plannerState.equipmentInventory=plannerState.equipmentInventory.filter((entry)=>entry.id!==selectedInventoryItemId); for(const [slot,override] of Object.entries(plannerState.equipmentOverrides)){ if(override.sourceInventoryId===selectedInventoryItemId){ delete plannerState.equipmentOverrides[slot]; disabledEquipmentSlots.add(slot); } } $("#inventory-item-dialog").close(); persistPlannerState(); renderCandidateViews(); showToast("Item deleted from Inventory"); }
  if(event.target.closest("[data-save-inventory-item]")){ let item=plannerState.equipmentInventory.find((entry)=>entry.id===selectedInventoryItemId); const source=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId); if(!item&&source){ item={...structuredClone(source),id:`gear-${Date.now()}-${Math.random().toString(36).slice(2,7)}`}; plannerState.equipmentInventory.push(item); selectedInventoryItemId=item.id; } if(item){ item.level=Number($("[data-inventory-edit-level]").value)||item.level; item.energy=equipmentEnergyAllowed(item.slot)?Number($("[data-inventory-edit-energy]")?.value)||0:0; item.base=$("[data-inventory-edit-base]").value.trim()||item.base; const blend=item.slot==="belt"?beltBlendById($("[data-edit-belt-blend]")?.value):null, sequence=towerSequenceById($("[data-edit-tower-sequence]")?.value), editedModifiers=[...document.querySelectorAll("[data-edit-modifier]")].map((input)=>input.value.trim()).filter(Boolean); const legendarySource=legendaryEditorSource(item); if(legendarySource){ const texts=new Map([...document.querySelectorAll("[data-edit-modifier]")].map((input)=>[Number(input.dataset.editModifier),input.value.trim()]).filter(([,text])=>text)); Object.assign(item,applyLegendaryEditorEdits(item,inventoryLegendaryModel(item,legendarySource),{texts,corrodedCatalog:editingCorrodedModifierIndices,specials:[{from:beltBlendById(item.beltBlendId)?.modifier,to:blend?.modifier},{from:towerSequenceById(item.towerSequenceId)?.modifier,to:sequence?.modifier}]})); } else applyEditedModifierStructure(item,editedModifiers); if(blend)item.beltBlendId=blend.id;else delete item.beltBlendId; if(sequence)item.towerSequenceId=sequence.id;else delete item.towerSequenceId; if(!legendarySource){ item.modifiers=[...editedModifiers,...(item.rarity==="legendary"?item.implicitModifiers||[]:[])]; if(blend)item.modifiers.push(blend.modifier); if(sequence)item.modifiers.push(sequence.modifier); item.corrodedModifierIndices=[...editingCorrodedModifierIndices]; } item.corrosionModifiers=[...editingCorrosionImplicit.lines]; const base=rareBaseForItem(item,[(item.name||"").replace(/ - Priceless$/i,""),item.base]); if(!legendarySource)item.affixCount=Math.max(0,item.modifiers.length-(base?.modifiers?.length||0))+item.corrosionModifiers.length; inventoryItemEditing=false; persistPlannerState(); renderCandidateViews(); renderInventoryItemDialog(); showToast("Inventory item updated"); } }
  const unequipItem=event.target.closest("[data-unequip-item]");
  if(unequipItem){ disabledEquipmentSlots.add(unequipItem.dataset.unequipItem); persistPlannerState(); renderCandidateViews(); showToast(t("{name} unequipped", { name: titleCase(unequipItem.dataset.unequipItem) })); }
  if(event.target.closest("[data-reset-equipment]")){ equipmentSlots.forEach(([slot])=>disabledEquipmentSlots.add(slot)); plannerState.equipmentOverrides={}; persistPlannerState(); renderCandidateViews(); showToast("Gear reset to empty"); }
  const equipmentCatalogButton = event.target.closest("[data-apply-equipment-catalog]");
  if (equipmentCatalogButton) {
    const entries = refdataEquipmentCatalogSs13.filter((entry) => entry.slot === equipmentCatalogButton.dataset.equipmentCatalogSlot);
    const entry = entries[Number(equipmentCatalogButton.dataset.applyEquipmentCatalog)];
    if (entry) { const { source, slot, ...override } = entry; plannerState.equipmentOverrides[entry.slot] = structuredClone(override); disabledEquipmentSlots.delete(entry.slot); persistPlannerState(); renderCandidateViews(); showToast(t("{name} applied", { name: toastText(entry.name) })); }
  }
  const slateButton = event.target.closest("[data-slate-id]");
  if (slateButton&&suppressSlateClick){ suppressSlateClick=false; return; }
  if (slateButton) { const stage=slateButton.closest(".slate-stage"),rect=stage.getBoundingClientRect(); slateToolsPosition={x:toPagePx(event.clientX-rect.left),y:toPagePx(event.clientY-rect.top)}; selectedSlateId = slateButton.dataset.slateId; slatePlacementTarget=selectedSlateId; $("#slates-view").classList.add("editor-open"); renderSlates(); }
  const editSlateButton=event.target.closest("[data-edit-slate]");
  if(editSlateButton){
    const id=editSlateButton.dataset.editSlate;
    const crafted=(plannerState.slates.inventory||[]).find((item)=>item.id===id);
    if(crafted){ openCraftedSlateEditor(crafted); if(!$("#slate-inventory").open)$("#slate-inventory").showModal(); }
    else { const slate=slatesForBoard().find((item)=>item.id===id); if(slate){ renderSlateEditor(slate); $("#slate-editor").showModal(); } }
  }
  if(event.target.closest("[data-close-slate-editor]")) $("#slate-editor").close();
  const moveSlateButton=event.target.closest("[data-slate-move]");
  if(moveSlateButton){ slatePlacementTarget=moveSlateButton.dataset.slateMove; slateEditMode=true; renderSlates(); showToast("Choose an empty board cell"); }
  if(event.target.closest("[data-add-slate-affix]")){ const list=$("#slate-editor-content fieldset"); const index=list.querySelectorAll("[data-slate-affix]").length; event.target.closest("[data-add-slate-affix]").insertAdjacentHTML("beforebegin",`<label class="slate-affix-row"><span>Slot ${index+1}</span><input type="text" data-slate-affix="${index}" value=""></label>`); }
  const saveSlateEditor=event.target.closest("[data-save-slate-editor]");
  if(saveSlateEditor){ plannerState.slates.affixOverrides ||= {}; plannerState.slates.affixOverrides[saveSlateEditor.dataset.saveSlateEditor]=[...$("#slate-editor-content").querySelectorAll("[data-slate-affix]")].map((input)=>input.value.trim()).filter(Boolean); persistPlannerState(); $("#slate-editor").close(); renderCandidateViews(); showToast("Slate affixes saved"); }
  const slateEditButton=event.target.closest("[data-slate-edit]");
  if (slateEditButton) { slateEditMode=!slateEditMode; slatePlacementTarget=slateEditMode ? selectedSlateId : null; renderSlates(); }
  const slateInventoryButton=event.target.closest("[data-slate-inventory]");
  if (slateInventoryButton) { renderSlateInventory(); $("#slate-inventory").showModal(); }
  if (event.target.closest("[data-close-slate-inventory]")) $("#slate-inventory").close();
  if(event.target.closest("[data-open-slate-crafter]")){ editingCraftedSlateId=null; selectedLegendarySlateName=""; activeSlateCrafterTab="craft"; renderSlateCrafter(); }
  if(event.target.closest("[data-back-slate-inventory]")){ editingCraftedSlateId=null; renderSlateInventory(); }
  const inventoryTab=event.target.closest("[data-slate-inventory-tab]");
  if(inventoryTab){ activeSlateCrafterTab=inventoryTab.dataset.slateInventoryTab; if(activeSlateCrafterTab==="legendary"&&!editingCraftedSlateId)selectedLegendarySlateName=""; renderSlateCrafter(); }
  if(event.target.closest("[data-change-slate-template]")){ selectedLegendarySlateName=""; renderSlateCrafter(); }
  const slateTemplate=event.target.closest("[data-slate-template]");
  // The crafter strip's active tile (template, god, Nether King type) does nothing: a render would empty the slots being edited.
  if(slateTemplate?.closest(".slate-strip-tiles")&&slateTemplate.classList.contains("active"))return;
  if(event.target.closest("#slate-crafter-body .slate-strip-tile.active"))return;
  if(slateTemplate){ selectedLegendarySlateName=slateTemplate.dataset.slateTemplate; if(["Sparks of Moth Fire","Residence of Stars","When Sparks Set the Prairie Ablaze","Space Rift","Fallen Starlight","A Corner of Divinity","Pedigree of Gods"].includes(selectedLegendarySlateName))renderSlateCrafter(); else { document.querySelectorAll("[data-slate-template]").forEach((button)=>button.classList.toggle("active",button===slateTemplate)); const preview=$(".slate-empty-preview"); if(preview){ const image=slateTemplate.querySelector("img"); preview.className="slate-craft-card"; preview.innerHTML=`${image?.outerHTML||""}<strong>${gameName("slate",selectedLegendarySlateName)}</strong><small>${t("DIVINITY SLATE")} · ${t("LEGENDARY")}</small>`; } } }
  const slateRowButton=event.target.closest("#slate-crafter-body [data-slate-row]");
  if(slateRowButton){ if(slateCraftRow!==slateRowButton.dataset.slateRow){ slateCraftRow=slateRowButton.dataset.slateRow; slateCraftQuery=""; updateSlateCraftPreview(); } focusPanelSearch($("#slate-crafter-body"))||$(`#slate-crafter-body [data-slate-row="${slateCraftRow}"]`)?.focus({preventScroll:true}); return; }
  const slateOption=event.target.closest("#slate-crafter-body [data-slate-panel-option]");
  if(slateOption){ toggleSlatePanelOption(slateOption.dataset.slatePanelOption); return; }
  const slateRowClear=event.target.closest("#slate-crafter-body [data-slate-row-clear]");
  if(slateRowClear){ clearSlateRow(slateRowClear.dataset.slateRowClear); return; }
  const slateGodButton=event.target.closest("[data-slate-god]");
  if(slateGodButton){ selectedSlateGod=slateGodButton.dataset.slateGod; renderSlateCrafter(); }
  const netherTypeButton=event.target.closest("[data-nether-slate-type]");
  if(netherTypeButton){ selectedNetherSlateType=netherTypeButton.dataset.netherSlateType; renderSlateCrafter(); }
  const craftShape=event.target.closest("[data-craft-shape]");
  if(craftShape){ document.querySelectorAll("[data-craft-shape]").forEach((button)=>button.classList.toggle("active",button===craftShape)); const art=craftShape.querySelector("img,.god-slate-shape"), preview=document.querySelector(".slate-shape-preview"); if(art&&preview){ preview.innerHTML=art.outerHTML; preview.dataset.rotation="0"; preview.dataset.flipX="1"; preview.dataset.flipY="1"; updateSlateCraftPreview(); } }
  const craftTransform=event.target.closest("[data-craft-transform]");
  if(craftTransform){ const rules=slateTransformRules(activeSlateCrafterTab==="legendary"?selectedLegendarySlateName:""),operation=craftTransform.dataset.craftTransform; if((operation==="rotate"&&!rules.rotate)||(operation!=="rotate"&&!rules.flip))return; const preview=document.querySelector(".slate-shape-preview"), art=preview?.querySelector("img,.god-slate-shape"); if(preview&&art){ let rotation=Number.parseInt(preview.dataset.rotation||"0",10), flipX=Number.parseInt(preview.dataset.flipX||"1",10), flipY=Number.parseInt(preview.dataset.flipY||"1",10); if(operation==="rotate") rotation=(rotation+90)%360; if(operation==="flip-h") flipX*=-1; if(operation==="flip-v") flipY*=-1; preview.dataset.rotation=String(rotation); preview.dataset.flipX=String(flipX); preview.dataset.flipY=String(flipY); const pose=slateArtTransform(activeSlateCrafterTab==="legendary"?selectedLegendarySlateName:"",rotation,flipX,flipY); art.style.transform=`rotate(${pose.rotation}deg) scale(${pose.flipX}, ${pose.flipY})`; updateSlateCraftPreview(); } }
  if(event.target.closest("[data-add-crafted-slate]")){
    const activeShape=$("[data-craft-shape].active"), preview=$(".slate-shape-preview"), template=$("[data-slate-template].active");
    const fallbackName=activeSlateCrafterTab==="judgment"?`Nether King's Divinity: ${selectedNetherSlateType}`:template?.dataset.slateTemplate||selectedSlateGod;
    const previewImage=preview?.querySelector("img")||template?.querySelector("img")||$(".slate-craft-card img");
    const legendaryCopyRule=activeSlateCrafterTab!=="legendary"?"":fallbackName==="Sparks of Moth Fire"?$("[data-sparks-copy-rule]")?.value||sparksOfMothFireCopyRules[0]:fallbackName==="Residence of Stars"?residenceOfStarsCopyRule:fallbackName==="When Sparks Set the Prairie Ablaze"?prairieAblazeCopyRule:fallbackName==="Space Rift"?$("[data-legendary-copy-rule]")?.value||spaceRiftCopyRules[0]:"";
    const legendaryAffixSelects=[...document.querySelectorAll("[data-legendary-affix]")];
    const standardAffixSelects=[...document.querySelectorAll("#slate-crafter-body .slate-affix-row select:not([data-banishment-effect])")];
    const affixGroups=activeSlateCrafterTab==="legendary"?null:{fixed:standardAffixSelects.slice(0,2).map((select)=>select.value),[activeSlateCrafterTab==="judgment"?"brand":"random"]:standardAffixSelects.slice(2).map((select)=>select.value)};
    const affixes=legendaryCopyRule?[legendaryCopyRule]:legendaryAffixSelects.length?legendaryAffixSelects.map((select)=>select.value):standardAffixSelects.map((select)=>select.value).filter(Boolean);
    const crafted={ id:globalThis.crypto?.randomUUID?.()||`slate-${Date.now()}`, name:fallbackName, ...(activeSlateCrafterTab==="legendary"?{template:fallbackName}:{}), god:activeSlateCrafterTab==="judgment"?"Nether King":selectedSlateGod, shape:activeShape?.dataset.craftShape||"single", rotation:Number(preview?.dataset.rotation||0), flipX:Number(preview?.dataset.flipX||1), flipY:Number(preview?.dataset.flipY||1), affixes, ...(affixGroups?{affixGroups}:{}), ...(legendaryCopyRule?{copyRule:legendaryCopyRule}:{}), ...(activeSlateCrafterTab==="judgment"&&selectedNetherSlateType==="Offspring"&&$("[data-banishment-effect]")?.value?{authorityEffect:$("[data-banishment-effect]").value}:{}), rarity:activeSlateCrafterTab==="craft"?"magic":"legendary", icon:previewImage?.getAttribute("src")||"" };
    plannerState.slates.inventory ||= [];
    const editedIndex=editingCraftedSlateId?plannerState.slates.inventory.findIndex((slate)=>slate.id===editingCraftedSlateId):-1;
    let removedFromGrid=false;
    if(editedIndex>=0){
      crafted.id=editingCraftedSlateId;
      plannerState.slates.inventory[editedIndex]=crafted;
      if(equippedSlateIds.has(crafted.id)){
        const boardSlate=craftedSlateForBoard(crafted),current=slatePlacements[crafted.id];
        if(current&&!canPlaceSlate(boardSlate,current,slatePlacements,slatesForBoard())){
          let placement=null;
          for(let row=1;row<=6&&!placement;row+=1)for(let column=1;column<=6&&!placement;column+=1){
            const candidate={...current,row,column};
            if(canPlaceSlate(boardSlate,candidate,slatePlacements,slatesForBoard()))placement=candidate;
          }
          if(placement)slatePlacements={...slatePlacements,[crafted.id]:placement};
          else { equippedSlateIds.delete(crafted.id); const placements={...slatePlacements}; delete placements[crafted.id]; slatePlacements=placements; parkSlateBesideGrid(boardSlate,crafted.rotation||0,crafted.flipX||1,crafted.flipY||1); removedFromGrid=true; }
        }
      }
    } else plannerState.slates.inventory.push(crafted);
    editingCraftedSlateId=null;
    persistPlannerState();
    renderSlateInventory();
    if(removedFromGrid)renderCandidateViews();
    showToast(removedFromGrid?`${crafted.name} moved beside the grid; its new shape does not fit`:editedIndex>=0?`${crafted.name} updated`:`${crafted.name} added to Slate Inventory`);
  }
  const deleteCraftedSlate=event.target.closest("[data-delete-crafted-slate]");
  if(deleteCraftedSlate){ const id=deleteCraftedSlate.dataset.deleteCraftedSlate; plannerState.slates.inventory=(plannerState.slates.inventory||[]).filter((slate)=>slate.id!==id); equippedSlateIds.delete(id); delete parkedSlates[id]; const placements={...slatePlacements}; delete placements[id]; slatePlacements=placements; persistPlannerState(); renderSlateInventory(); showToast("Slate deleted"); }
  const duplicateCraftedSlate=event.target.closest("[data-duplicate-crafted-slate]");
  if(duplicateCraftedSlate){ const source=(plannerState.slates.inventory||[]).find((slate)=>slate.id===duplicateCraftedSlate.dataset.duplicateCraftedSlate); if(source){ plannerState.slates.inventory.push({...structuredClone(source),id:globalThis.crypto?.randomUUID?.()||`slate-${Date.now()}`,name:slateBaseName(source)}); persistPlannerState(); renderSlateInventory(); showToast("Slate duplicated"); } }
  const editCraftedSlate=event.target.closest("[data-edit-crafted-slate]");
  if(editCraftedSlate){ const slate=(plannerState.slates.inventory||[]).find((item)=>item.id===editCraftedSlate.dataset.editCraftedSlate); if(slate)openCraftedSlateEditor(slate); }
  const removeCraftedSlate=event.target.closest("[data-remove-crafted-slate]");
  if(removeCraftedSlate){ const id=removeCraftedSlate.dataset.removeCraftedSlate; equippedSlateIds.delete(id); delete parkedSlates[id]; const placements={...slatePlacements}; delete placements[id]; slatePlacements=placements; persistPlannerState(); renderSlateInventory(); showToast("Slate removed from grid"); }
  const slateOptimizeButton=event.target.closest("[data-slate-optimize]");
  if (slateOptimizeButton) { slatePlacements=autoPlaceSlates(slatesForBoard()); parkedSlates={}; equippedSlateIds.clear(); slatesForBoard().forEach((slate)=>equippedSlateIds.add(slate.id)); persistPlannerState(); renderCandidateViews(); showToast("Slates arranged on valid cells"); }
  const slateRotateButton=event.target.closest("[data-slate-rotate]");
  if (slateRotateButton) { const slate=slatesForBoard().find((item)=>item.id===slateRotateButton.dataset.slateRotate); if(slate&&slateTransformRules(slate).rotate){ const parked=!!parkedSlates[slate.id],current=parked?parkedSlates[slate.id]:slatePlacements[slate.id],direction=Number(slateRotateButton.dataset.slateRotateDir||1); if (current) { const candidate={...current,rotation:((current.rotation||0)+direction*90+360)%360}; if(parked){parkedSlates={...parkedSlates,[slate.id]:candidate};persistPlannerState();} else if (canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())) { slatePlacements={...slatePlacements,[slate.id]:candidate}; persistPlannerState(); if($("#slate-editor").open) renderSlateEditor(slate); } else pickUpTransformedSlate(slate,current,candidate,event.clientX,event.clientY,"Rotated"); } } }
  const slateFlipButton=event.target.closest("[data-slate-flip]");
  if(slateFlipButton){ const slate=slatesForBoard().find((item)=>item.id===slateFlipButton.dataset.slateFlip); if(slate&&slateTransformRules(slate).flip){const parked=!!parkedSlates[slate.id],current=parked?parkedSlates[slate.id]:slatePlacements[slate.id]; if(current){ const axis=slateFlipButton.dataset.slateFlipAxis,candidate={...current,[axis==="y"?"flipY":"flipX"]:-Number(current[axis==="y"?"flipY":"flipX"]||1)}; if(parked){parkedSlates={...parkedSlates,[slate.id]:candidate};persistPlannerState();} else if(canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())){ slatePlacements={...slatePlacements,[slate.id]:candidate}; persistPlannerState(); } else pickUpTransformedSlate(slate,current,candidate,event.clientX,event.clientY,"Flipped"); } } }
  const slateRemoveButton=event.target.closest("[data-slate-remove]");
  if (slateRemoveButton) { const id=slateRemoveButton.dataset.slateRemove; if (equippedSlateIds.has(id)||parkedSlates[id]) { equippedSlateIds.delete(id); delete parkedSlates[id]; const next={...slatePlacements}; delete next[id]; slatePlacements=next; selectedSlateId=null; slateToolsPosition=null; } else { slatePlacementTarget=id; slateEditMode=true; } persistPlannerState(); renderCandidateViews(); }
  const slateCellButton=event.target.closest("[data-slate-cell]");
  if (slateCellButton && slateEditMode && slatePlacementTarget) { const slate=slatesForBoard().find((item)=>item.id===slatePlacementTarget),previous=slatePlacements[slate.id]||parkedSlates[slate.id]||{}; const [column,row]=slateCellButton.dataset.slateCell.split(",").map(Number); const candidate={column,row,rotation:previous.rotation||0,flipX:previous.flipX||1,flipY:previous.flipY||1}; if (canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())) { slatePlacements={...slatePlacements,[slate.id]:candidate}; equippedSlateIds.add(slate.id); delete parkedSlates[slate.id]; persistPlannerState(); renderCandidateViews(); } else showToast("That slate overlaps or leaves the statue board"); }
  const skillButton = event.target.closest("[data-skill-index]");
  if (skillButton) { selectedSkillIndex = Number(skillButton.dataset.skillIndex); $("#skills-view").classList.add("editor-open"); renderSkills(); }
  const removeSkillButton = event.target.closest("[data-remove-skill]");
  if (removeSkillButton) {
    const name = removeSkillButton.dataset.removeSkill;
    const customIndex = plannerState.skills.customSetups.findIndex((setup) => setup.name === name);
    if (customIndex >= 0) plannerState.skills.customSetups.splice(customIndex, 1); else plannerState.skills.setupEnabled[name] = false;
    delete plannerState.skills.customSupports[name]; delete plannerState.skills.supportOrder[name]; delete plannerState.skills.skillLevels[name];
    selectedSkillIndex = 0; persistPlannerState(); renderCandidateViews(); showToast(t("{name} removed", { name: toastText(name) }));
  }
  if (event.target.closest("[data-reset-skills]")) {
    for (const setup of currentEditedSetups()) plannerState.skills.setupEnabled[setupStateKey(setup)] = false;
    plannerState.skills.customSetups = []; plannerState.skills.customSupports = {}; plannerState.skills.supportOrder = {}; plannerState.skills.skillLevels = {}; plannerState.skills.supportLevels = {}; plannerState.skills.specialSupportConfigs = {}; plannerState.skills.supportEnabled = {}; plannerState.skills.setupOrder = null; plannerState.skills.boardSlots = {skills:[],auras:[]}; delete plannerState.skills.moduleProtocols;
    selectedSkillIndex = 0; persistPlannerState(); renderCandidateViews(); showToast("Skills reset to empty");
  }
  const openCatalogButton = event.target.closest("[data-open-catalog]");
  if (openCatalogButton) openCatalogSelector(openCatalogButton.dataset.openCatalog, Number(openCatalogButton.dataset.selectorRow || 0), openCatalogButton.dataset.selectorSupportSlot === undefined ? null : Number(openCatalogButton.dataset.selectorSupportSlot));
  if (event.target.closest("[data-close-skill-selector]")) $("#skill-selector").close();
  if (event.target.closest("[data-clear-skill-search]")) { selectorQuery = ""; $("#skill-selector-search").value = ""; renderSkillSelector(); $("#skill-selector-search").focus(); }
  if (selectorKind === "follower-skill") { const choice=event.target.closest("[data-selector-choice]"); if(choice){ selectorChoiceIndex=Number(choice.dataset.selectorChoice); renderSkillSelector(); return; } if(event.target.closest("[data-clear-skill-slot]")){ $("#skill-selector").close(); commitFollower(setFollowerSkill(plannerState,followerSelectorSlot,null),"Skill slot cleared"); return; } const confirmFollower=event.target.closest("[data-confirm-skill-selector]"); if(confirmFollower&&!confirmFollower.disabled){ const entry=followerSelectorEntries(plannerState,followerSelectorSlot)[selectorChoiceIndex]; if(entry){ const draft=followerSelectorDraft?.name===entry.name?followerSelectorDraft:followerSkillDraft(plannerState,followerSelectorSlot,entry.name); followerSelectorDraft=null; $("#skill-selector").close(); commitFollower(applyFollowerSkillDraft(plannerState,followerSelectorSlot,draft),`${toastText(entry.name)} equipped`); } return; } }
  if (event.target.closest("[data-clear-skill-slot]")) {
    const selected = selectorTargetSetup();
    if(selectorKind==="hero-support"){
      delete plannerState.hero.heroTraitSupports[activeHeroTraitSupportId];
      delete plannerState.hero.heroTraitSupportLevels[activeHeroTraitSupportId];
      delete plannerState.hero.heroTraitSupportConfigs[activeHeroTraitSupportId];
    } else if (selectorKind === "skill" && (selected?.enabled || selected?.slotInactive)) {
      plannerState.skills.boardSlots=assignSkillBoardSlot(plannerState.skills.boardSlots,activeSkillBoardTab,selectorBoardSetups(),selectorTargetRow,"");
      const selectedKey=setupStateKey(selected), customIndex=plannerState.skills.customSetups.findIndex((setup)=>(setup.instanceId||setup.name)===selectedKey); if(customIndex>=0) plannerState.skills.customSetups.splice(customIndex,1); else plannerState.skills.setupEnabled[selectedKey]=false;
      delete plannerState.skills.customSupports[selectedKey]; delete plannerState.skills.supportOrder[selectedKey]; if (plannerState.skills.moduleProtocols) delete plannerState.skills.moduleProtocols[selectedKey];
    } else if (selectorKind === "support" && selected) {
      const selectedKey=setupStateKey(selected), order = [...(plannerState.skills.supportOrder[selectedKey] || userInstalledSupports(selected).map((support)=>support.name))];
      const supportName = order[selectorTargetSupportSlot]; const support=selected.supports.find((item)=>item.enabled && item.name===supportName);
      if(support){ if(support.custom) plannerState.skills.customSupports[selectedKey]=(plannerState.skills.customSupports[selectedKey]||[]).filter((item)=>item.name!==support.name); else plannerState.skills.supportEnabled[supportStateKey(selectedKey,support.name)]=false; }
      while(order.length<5) order.push(""); order[selectorTargetSupportSlot]=""; plannerState.skills.supportOrder[selectedKey]=order.slice(0,5);
    }
    $("#skill-selector").close(); selectedSkillIndex=0; persistPlannerState(); renderCandidateViews(); showToast("Slot cleared");
  }
  const selectorChoice = event.target.closest("[data-selector-choice]");
  if (selectorChoice) { selectorChoiceIndex = Number(selectorChoice.dataset.selectorChoice); const choice=selectorEntries()[selectorChoiceIndex]; const current=selectorTargetSupport(); selectorLevel = current?.name===choice?.name ? current.level : choice?.level || 20; const targetSetup=selectorTargetSetup(), saved=selectorKind==="hero-support" ? (current?.name===choice?.name?plannerState.hero.heroTraitSupportConfigs?.[activeHeroTraitSupportId]:null) : targetSetup ? plannerState.skills.specialSupportConfigs[supportStateKey(setupStateKey(targetSetup),choice?.name)] : null; selectorSpecialConfig = { ...defaultConfigurableSupportConfig(choice?.name, current?.name===choice?.name?current.effects:choice?.effects), ...(saved || {}) }; if (selectorKind === "skill") selectorModuleAffixes = savedSelectorModuleAffixes(targetSetup, choice?.name); renderSkillSelector(); focusPanelSearch($("#skill-selector-detail")); }
  // The support crafter (supportCrafterHtml): a card row selects it; a panel option sets the selected row (src/support-crafter.js).
  const supportRowButton = event.target.closest("#skill-selector-detail [data-support-row]");
  if (supportRowButton) { if (supportCrafterRow !== supportRowButton.dataset.supportRow) supportCrafterQuery = ""; supportCrafterRow = supportRowButton.dataset.supportRow; renderSkillSelector(); if (!focusPanelSearch($("#skill-selector-detail"))) $(`#skill-selector-detail [data-support-row="${supportCrafterRow}"]`)?.focus({ preventScroll: true }); return; }
  const supportOption = event.target.closest("#skill-selector-detail [data-support-option]");
  if (supportOption) { const name=selectorEntries()[selectorChoiceIndex]?.name, id=supportOption.dataset.supportOption, row=supportCrafterRows(name,selectorSpecialConfig).find((item)=>item.key===supportCrafterRow); if(row){ selectorSpecialConfig=applySupportOption(name,selectorSpecialConfig,row,id); renderSkillSelector(); if (!focusPanelSearch($("#skill-selector-detail"))) $(`#skill-selector-detail [data-support-option="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); } return; }
  const specialTierButton = event.target.closest("[data-special-tier]");
  if (specialTierButton) { const tier=Number(specialTierButton.dataset.specialTier); const name=selectorEntries()[selectorChoiceIndex]?.name, tierData=configurableSupportTierData(name)?.find((entry)=>entry.tier===tier); if(tierData){ selectorSpecialConfig=specialSetTier(name,selectorSpecialConfig,tier); renderSkillSelector(); } }
  const progressionTierButton = event.target.closest("[data-progression-tier]");
  const affixTierButton = event.target.closest("[data-affix-tier]");
  if (affixTierButton) { const name=selectorEntries()[selectorChoiceIndex]?.name, index=Number(affixTierButton.dataset.affixLine); if(activationMediumLineConfigs(name,selectorSpecialConfig)&&activationMediumAffixLines(name)?.[index]){ const value=affixTierButton.dataset.affixTier; selectorSpecialConfig=amSetLineTier(name,selectorSpecialConfig,index,value==="off"?null:value); renderSkillSelector(); } return; }
  if (progressionTierButton) { const tier=Number(progressionTierButton.dataset.progressionTier); const tierData=progressionSupportTierData(selectorEntries()[selectorChoiceIndex]?.name)?.find((entry)=>entry.tier===tier); if(tierData){ const name=selectorEntries()[selectorChoiceIndex]?.name; selectorSpecialConfig=progressionSetTier(name,selectorSpecialConfig,tier); renderSkillSelector(); } }
  const activationTriggerTierButton = event.target.closest("[data-activation-trigger-tier]");
  if (activationTriggerTierButton) { const secondaryTier=Number(activationTriggerTierButton.dataset.activationTriggerTier); const tierData=activationMediumSecondaryTierData(selectorEntries()[selectorChoiceIndex]?.name)?.find((entry)=>entry.tier===secondaryTier); if(tierData){ selectorSpecialConfig={ ...(selectorSpecialConfig || {}), secondaryTier, secondaryRoll:tierData.min }; renderSkillSelector(); } }
  const specialStarsButton = event.target.closest("[data-special-stars]");
  if (specialStarsButton) { selectorSpecialConfig={ ...(selectorSpecialConfig || {}), stars:Number(specialStarsButton.dataset.specialStars) }; renderSkillSelector(); }
  const selectorLevelStep = event.target.closest("[data-selector-level-step]");
  if (selectorLevelStep) { selectorLevel = Math.max(1, Math.min(40, selectorLevel + Number(selectorLevelStep.dataset.selectorLevelStep))); renderSkillSelector(); }
  const confirmSelector = event.target.closest("[data-confirm-skill-selector]");
  if (confirmSelector && !confirmSelector.disabled) {
    selectorLevel = Math.max(1, Math.min(40, Number($("#skill-selector-detail [data-selector-level]")?.value) || selectorLevel || 20));
    const entry = selectorEntries()[selectorChoiceIndex];
    if (!entry || selectorKind === "support" && !supportFitsSlot(entry,selectorTargetSupportSlot)) return;
    const selected = selectorTargetSetup();
    if (selectorKind === "hero-support") {
      plannerState.hero.heroTraitSupports[activeHeroTraitSupportId]=entry.name;
      plannerState.hero.heroTraitSupportLevels[activeHeroTraitSupportId]=selectorLevel;
      if(selectorSpecialConfig)plannerState.hero.heroTraitSupportConfigs[activeHeroTraitSupportId]={...selectorSpecialConfig};
      else delete plannerState.hero.heroTraitSupportConfigs[activeHeroTraitSupportId];
      persistPlannerState(); showToast(`${toastText(entry.name)} linked to ${toastText(heroTraitSupportConfig[activeHeroTraitSupportId]?.skill||"trait skill")}`);
    } else if (selectorKind === "skill") {
      const board = selectorBoardSetups();
      const replaced = board[selectorTargetRow];
      if(replaced?.name===entry.name){
        const replacedKey=setupStateKey(replaced);
        plannerState.skills.skillLevels[replacedKey]={baseLevel:selectorLevel};
      } else {
        if(replaced){ const replacedKey=setupStateKey(replaced), customIndex=plannerState.skills.customSetups.findIndex((setup)=>(setup.instanceId||setup.name)===replacedKey); if(customIndex>=0)plannerState.skills.customSetups.splice(customIndex,1);else plannerState.skills.setupEnabled[replacedKey]=false; }
        const magusActiveSlot=activeSkillBoardTab!=="auras"&&entry.role==="aura", disabledExisting=magusActiveSlot?null:currentEditedSetups().find((setup)=>setup.name===entry.name&&!setup.enabled&&!setup.slotInactive);
        if(disabledExisting&&!currentEditedSetups().some((setup)=>setup.name===entry.name&&setup.enabled)){
          const existingKey=setupStateKey(disabledExisting); plannerState.skills.setupEnabled[existingKey]=true; plannerState.skills.skillLevels[existingKey]={baseLevel:selectorLevel};
          plannerState.skills.supportOrder[existingKey]=["","","","",""];
          for(const support of disabledExisting.supports) plannerState.skills.supportEnabled[supportStateKey(existingKey,support.name)]=false;
          selectorTargetSetupName=existingKey;
        } else {
          const instanceId=`skill-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
          plannerState.skills.customSetups.push({ instanceId, role:entry.role, name:entry.name, baseLevel:selectorLevel, addedLevels:0, supports:[], enabledSupportSlots:0, ...(Number.isFinite(entry.sealedManaPercent)?{sealedManaPercent:entry.sealedManaPercent}:{}), ...(magusActiveSlot?{boardTab:"skills"}:{}), source:entry.source, custom:true });
          plannerState.skills.supportOrder[instanceId]=["","","","",""];
          selectorTargetSetupName=instanceId;
        }
      }
      plannerState.skills.boardSlots=assignSkillBoardSlot(plannerState.skills.boardSlots,activeSkillBoardTab,board,selectorTargetRow,selectorTargetSetupName);
      storeModuleAffixes(replaced&&replaced.name!==entry.name?setupStateKey(replaced):null,selectorTargetSetupName,entry.name);
      persistPlannerState(); selectedSkillIndex=currentEditedSetups().findIndex((setup)=>setupStateKey(setup)===selectorTargetSetupName); showToast(t("{name} setup added", { name: toastText(entry.name) }));
    } else {
      if (!selected) return;
      const selectedKey=setupStateKey(selected), order=[...(plannerState.skills.supportOrder[selectedKey] || userInstalledSupports(selected).map((support)=>support.name))]; while(order.length<5) order.push("");
      const replaced=selected.supports.find((support)=>support.enabled && support.name===order[selectorTargetSupportSlot]);
      if(replaced && replaced.name!==entry.name){ if(replaced.custom) plannerState.skills.customSupports[selectedKey]=(plannerState.skills.customSupports[selectedKey]||[]).filter((item)=>item.name!==replaced.name); else plannerState.skills.supportEnabled[supportStateKey(selectedKey,replaced.name)]=false; }
      plannerState.skills.customSupports[selectedKey] ||= [];
      const captured=selected.supports.find((support)=>support.name===entry.name && !support.custom);
      const selectedSupportKey=supportStateKey(selectedKey,entry.name);
      plannerState.skills.supportEnabled[selectedSupportKey]=true;
      if (selectorSpecialConfig) plannerState.skills.specialSupportConfigs[selectedSupportKey] = { ...selectorSpecialConfig };
      if(captured) {
        plannerState.skills.supportLevels[selectedSupportKey]=selectorLevel;
      } else {
        const custom=plannerState.skills.customSupports[selectedKey].find((support)=>support.name===entry.name);
        if(custom) custom.level=selectorLevel;
        else plannerState.skills.customSupports[selectedKey].push({ name: entry.name, level: selectorLevel, manaCostMultiplierPercent: specialSupportTierData(entry.name) ? 110 : entry.manaCostMultiplierPercent, effects: structuredClone(entry.effects), custom: true });
      }
      order[selectorTargetSupportSlot]=entry.name; plannerState.skills.supportOrder[selectedKey]=order.slice(0,5);
      persistPlannerState(); showToast(`${toastText(entry.name)} linked to ${toastText(selected.name)}`);
    }
    $("#skill-selector").close(); renderCandidateViews();
  }
  const skillBoardTab = event.target.closest("[data-skill-board-tab]");
  if(skillBoardTab){ activeSkillBoardTab=skillBoardTab.dataset.skillBoardTab; document.querySelectorAll("[data-skill-board-tab]").forEach((button)=>button.classList.toggle("active",button===skillBoardTab)); renderSkills(); }
  const saveEquipmentButton = event.target.closest("[data-save-equipment]");
  if (saveEquipmentButton) {
    const invalid = $("#equipment-inspector").querySelector(":invalid"); if (invalid) { invalid.reportValidity(); return; }
    const slot = saveEquipmentButton.dataset.saveEquipment;
    const editor = $("#equipment-inspector");
    const defenses = Object.fromEntries([...editor.querySelectorAll("[data-item-defense]")].map((input) => [input.dataset.itemDefense, Number(input.value)]).filter(([,value]) => value !== 0));
    plannerState.equipmentOverrides[slot] = { name: editor.querySelector("[data-item-name]").value.trim() || "Unnamed candidate item", energy: Number(editor.querySelector("[data-item-energy]").value), defenses, modifiers: editor.querySelector("[data-item-modifiers]").value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) };
    disabledEquipmentSlots.delete(slot); persistPlannerState(); renderCandidateViews(); showToast(t("{name} candidate saved", { name: titleCase(slot) }));
  }
  const restoreEquipmentButton = event.target.closest("[data-restore-equipment]");
  if (restoreEquipmentButton) {
    delete plannerState.equipmentOverrides[restoreEquipmentButton.dataset.restoreEquipment]; persistPlannerState(); renderCandidateViews(); showToast(t("{name} restored", { name: titleCase(restoreEquipmentButton.dataset.restoreEquipment) }));
  }
  const priorityButton = event.target.closest("[data-skill-priority]");
  if (priorityButton) {
    const order = currentEditedSetups().map((setup) => setup.name);
    const index = order.indexOf(priorityButton.dataset.skillName);
    const target = priorityButton.dataset.skillPriority === "up" ? index - 1 : index + 1;
    if (target >= 0 && target < order.length) { [order[index],order[target]] = [order[target],order[index]]; plannerState.skills.setupOrder = order; selectedSkillIndex = target; persistPlannerState(); renderSkills(); renderCharacter(); renderConfiguration(); }
  }
  const addSupportButton = event.target.closest("[data-add-support]");
  if (addSupportButton) {
    const invalid = $("#support-grid").querySelector(":invalid"); if (invalid) { invalid.reportValidity(); return; }
    const setupName = addSupportButton.dataset.addSupport;
    const panel = $("#support-grid");
    const name = panel.querySelector("[data-custom-support-name]").value.trim();
    if (!name) { showToast("Enter a support name"); }
    else {
      const supports = plannerState.skills.customSupports[setupName] || [];
      if (currentEditedSetups().find((setup) => setup.name === setupName).supports.some((support) => support.name === name)) showToast("That support name is already linked");
      else { supports.push({ name, level: Number(panel.querySelector("[data-custom-support-level]").value), manaCostMultiplierPercent: Number(panel.querySelector("[data-custom-support-mana]").value), effects: panel.querySelector("[data-custom-support-effects]").value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean), custom: true }); plannerState.skills.customSupports[setupName] = supports; persistPlannerState(); renderSkills(); renderCharacter(); showToast(t("{name} added", { name: toastText(name) })); }
    }
  }
  const removeSupportButton = event.target.closest("[data-remove-support]");
  if (removeSupportButton) {
    const setupName = removeSupportButton.dataset.supportSetup;
    plannerState.skills.customSupports[setupName] = (plannerState.skills.customSupports[setupName] || []).filter((support) => support.name !== removeSupportButton.dataset.removeSupport);
    persistPlannerState(); renderSkills(); renderCharacter(); showToast("Custom support removed");
  }
});

document.addEventListener("pointerdown",(event)=>{
  if(kismetDrag?.moved&&event.button===2){event.preventDefault();kismetDrag.duplicate=true;suppressKismetContextMenu=true;kismetDrag.ghost?.classList.add("copying");kismetDrag.element.classList.remove("kismet-drag-source");return;}
  if(supportDrag&&event.button===2){event.preventDefault();supportDrag.duplicate=true;suppressSupportContextMenu=true;supportDrag.ghost?.classList.add("copying");supportDrag.element.classList.remove("support-drag-source");return;}
  const selenaDancePick=event.target.closest("#hero-trait-tree [data-selena-dance-pick]");
  if(selenaDancePick&&event.button===0){
    const from=Number(selenaDancePick.dataset.selenaDancePick),name=heroTreeSelections(plannerState.hero)[from];
    if(name){
      selenaDancePick.setPointerCapture?.(event.pointerId);
      selenaDanceDrag={pointerId:event.pointerId,element:selenaDancePick,from,name,icon:selenaDancePick.querySelector("img")?.getAttribute("src")||"",startX:event.clientX,startY:event.clientY,moved:false,target:null,ghost:null};
    }
    return;
  }
  const inventoryGear=event.target.closest("#equipment-inventory .inventory-item-main[data-equip-inventory]");
  const equippedGear=event.target.closest("#equipment-grid .equipment-item:not(.disabled)[data-equipment-slot]");
  if((inventoryGear||equippedGear)&&event.button===0){
    const slot=equippedGear?.dataset.equipmentSlot;
    const equipped=slot?currentEquipmentImpact().allItems.find((entry)=>entry.slot===slot):null;
    const sourceId=slot?plannerState.equipmentOverrides?.[slot]?.sourceInventoryId:inventoryGear?.dataset.equipInventory;
    const item=inventoryItems().find((entry)=>entry.id===sourceId)||(equipped?inventoryItems().find((entry)=>entry.name===equipped.name&&(entry.slot===slot||canDropGearInSlot(entry,slot))):null);
    if(item){
      const element=inventoryGear||equippedGear;
      element.setPointerCapture?.(event.pointerId);
      gearDrag={pointerId:event.pointerId,element,item,fromSlot:slot||null,startX:event.clientX,startY:event.clientY,moved:false,target:null,ghost:null};
    }
    return;
  }
  const skillSocket = event.target.closest('#skill-groups .skill-primary-socket:not(.empty-skill-slot):not(.trait-granted-socket)');
  if (skillSocket && event.button === 0) {
    const row = Number(skillSocket.dataset.selectorRow);
    if (selectorBoardSetups()[row]) {
      skillSocket.setPointerCapture?.(event.pointerId);
      skillDrag = { pointerId:event.pointerId, element:skillSocket, from:row, tab:activeSkillBoardTab, startX:event.clientX, startY:event.clientY, moved:false, target:null };
    }
    return;
  }
  const supportSocket=event.target.closest('#skill-groups .skill-support-socket:not(.empty-support-socket):not(.trait-granted-socket)');
  if(supportSocket&&event.button===0){
    const row=Number(supportSocket.dataset.selectorRow),slot=Number(supportSocket.dataset.selectorSupportSlot),setup=selectorBoardSetups(true)[row];
    if(setup&&supportSlotsForSetup(setup,plannerState.skills.supportOrder[setupStateKey(setup)])[slot]){
      supportSocket.setPointerCapture?.(event.pointerId);
      supportDrag={pointerId:event.pointerId,element:supportSocket,fromRow:row,fromSlot:slot,setupKey:setupStateKey(setup),tab:activeSkillBoardTab,startX:event.clientX,startY:event.clientY,moved:false,duplicate:false,target:null,ghost:null};
    }
    return;
  }
  const kismetNode=event.target.closest(".pact-tree-node.has-kismet[data-kismet-node]");
  if(kismetNode&&event.button===0&&plannerState.pacts.kismetSlotMode){
    const key=kismetNode.dataset.kismetNode,slot=plannerState.pacts.kismetSlots?.[key];
    const entry=kismetCatalogSs13.find((item)=>item.name===slot?.name&&item.kind===kismetNode.dataset.kismetKind);
    if(entry){
      kismetNode.setPointerCapture?.(event.pointerId);
      kismetDrag={pointerId:event.pointerId,element:kismetNode,key,kind:entry.kind,name:entry.name,icon:entry.icon,startX:event.clientX,startY:event.clientY,moved:false,duplicate:false,target:null,ghost:null};
    }
    return;
  }
  const prismNode=event.target.closest("#talent-stage .installed-prism-node[data-coordinate]");
  if(prismNode&&event.button===0&&!pendingPrismPlacement){
    event.preventDefault();
    prismNode.setPointerCapture?.(event.pointerId);
    prismDrag={pointerId:event.pointerId,element:prismNode,sourceNode:prismNode.previousElementSibling,panel:activeTalentPanel,origin:prismNode.dataset.coordinate,startX:event.clientX,startY:event.clientY,moved:false,target:null};
    return;
  }
  const piece=event.target.closest(".slate-stage .slate-piece[data-slate-id]");
  if(!piece||event.button!==0)return;
  const parked=piece.classList.contains("parked-slate"),placement=parked?parkedSlates[piece.dataset.slateId]:slatePlacements[piece.dataset.slateId];
  if(!placement)return;
  event.preventDefault();
  piece.setPointerCapture?.(event.pointerId);
  const rect=piece.getBoundingClientRect();
  slateDrag={pointerId:event.pointerId,id:piece.dataset.slateId,element:piece,startX:event.clientX,startY:event.clientY,originLeft:rect.left,originTop:rect.top,parked,placement:{...placement},rotation:placement.rotation||0,moved:false,lastWheelAt:0};
});
function flipDraggedSlate(axis){
  if(!slateDrag)return false;
  const slate=slatesForBoard().find((item)=>item.id===slateDrag.id);
  if(!slate||!slateTransformRules(slate).flip)return false;
  const key=axis==="y"?"flipY":"flipX";
  slateDrag.placement[key]=-(slateDrag.placement[key]||1);
  refreshDraggedSlateShape(slate);
  return true;
}
function rotateDraggedSlate(direction){
  if(!slateDrag)return false;
  const slate=slatesForBoard().find((item)=>item.id===slateDrag.id);
  if(!slate||!slateTransformRules(slate).rotate)return false;
  slateDrag.rotation=(slateDrag.rotation+direction*90+360)%360;
  refreshDraggedSlateShape(slate);
  return true;
}
function refreshDraggedSlateShape(slate){
  slateDrag.moved=true;
  slateDrag.element.classList.add("dragging");
  hidePlannerTooltip();
  const flipX=slateDrag.placement.flipX||1,flipY=slateDrag.placement.flipY||1;
  const [width,height]=slateSize(slate,slateDrag.rotation,flipX,flipY),offsets=slateOffsets(slate,slateDrag.rotation,flipX,flipY);
  slateDrag.element.style.setProperty("--slate-width",width);
  slateDrag.element.style.setProperty("--slate-height",height);
  slateDrag.element.style.setProperty("--slate-rotation",`${slateDrag.rotation}deg`);
  slateDrag.element.style.setProperty("--slate-flip-x",flipX);
  slateDrag.element.style.setProperty("--slate-flip-y",flipY);
  setSlateArtVars(slateDrag.element,slate,slateDrag.rotation,flipX,flipY);
  [...slateDrag.element.querySelectorAll(":scope>i")].forEach((cell,index)=>{ const [column,row]=offsets[Number(cell.dataset.cellIndex??index)]; cell.style.setProperty("--piece-column",column); cell.style.setProperty("--piece-row",row); });
}

document.addEventListener("mousedown",(event)=>{
  if(!slateDrag||![1,3,4].includes(event.button))return;
  event.preventDefault();
  flipDraggedSlate(event.button===4?"y":"x");
});
document.addEventListener("mouseup",(event)=>{ if(slateDrag&&[1,3,4].includes(event.button))event.preventDefault(); });
document.addEventListener("keydown",(event)=>{
  const action=slateShortcutAction(event,{dragging:!!slateDrag}); if(!action)return;
  if(slateDrag){ if(action.rotate?rotateDraggedSlate(action.rotate):flipDraggedSlate(action.flip))event.preventDefault(); return; }
  if(!selectedSlateId)return;
  const selector=action.rotate?`[data-slate-rotate-dir="${action.rotate}"]`:`[data-slate-flip-axis="${action.flip}"]`;
  const button=document.querySelector(`.slate-quick-tools ${selector}`); if(!button||!button.getClientRects().length)return;
  event.preventDefault(); button.click();
});
document.addEventListener("auxclick",(event)=>{ if(slateDrag&&[1,3,4].includes(event.button))event.preventDefault(); });

$("#slate-board").addEventListener("wheel",(event)=>{
  if(!slateDrag){
    if(!selectedSlateId||!document.querySelector(".slate-quick-tools")||!event.target.closest(".slate-stage"))return;
    const slate=slatesForBoard().find((item)=>item.id===selectedSlateId);
    if(!slate||(!slateTransformRules(slate).rotate&&!slateTransformRules(slate).flip))return;
    event.preventDefault();
    const now=performance.now(); if(now-slateMenuLastWheelAt<80)return; slateMenuLastWheelAt=now;
    const parked=!!parkedSlates[selectedSlateId],current=parked?parkedSlates[selectedSlateId]:slatePlacements[selectedSlateId]; if(!current)return;
    const pedigree=slate.template==="Pedigree of Gods"||slate.name==="Pedigree of Gods";
    const axis=event.deltaY>=0?"flipX":"flipY";
    const candidate=pedigree?{...current,[axis]:-(current[axis]||1)}:{...current,rotation:((current.rotation||0)+(event.deltaY>=0?90:-90)+360)%360};
    if(parked){parkedSlates={...parkedSlates,[selectedSlateId]:candidate};persistPlannerState();renderSlates();}
    else if(canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())){ slatePlacements={...slatePlacements,[selectedSlateId]:candidate}; persistPlannerState();renderSlates(); }
    else pickUpTransformedSlate(slate,current,candidate,event.clientX,event.clientY,pedigree?"Flipped":"Rotated");
    return;
  }
  event.preventDefault();
  const now=performance.now(); if(now-slateDrag.lastWheelAt<80)return; slateDrag.lastWheelAt=now;
  flipDraggedSlate((event.deltaY||event.deltaX)>=0?"x":"y");
},{passive:false});

function finishSlateDrag(event,cancelled=false){
  if(!slateDrag||event.pointerId!==slateDrag.pointerId)return;
  const drag=slateDrag; slateDrag=null;
  drag.element.classList.remove("dragging"); drag.element.style.transform="";
  if(!drag.moved)return;
  suppressSlateClick=true;
  setTimeout(()=>{ suppressSlateClick=false; },0);
  if(cancelled){ renderSlates(); showToast("Slate returned to its original position"); return; }
  const stage=drag.element.closest(".slate-stage"),board=stage?.querySelector(".divinity-board");
  if(!stage||!board)return;
  const boardRect=board.getBoundingClientRect(),stageRect=stage.getBoundingClientRect(),cell=boardRect.width/6,dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
  const candidate={column:Math.round((drag.originLeft+dx-boardRect.left)/cell)+1,row:Math.round((drag.originTop+dy-boardRect.top)/cell)+1,rotation:drag.rotation,flipX:drag.placement.flipX||1,flipY:drag.placement.flipY||1};
  const slate=slatesForBoard().find((item)=>item.id===drag.id);
  const overBoard=event.clientX>=boardRect.left&&event.clientX<=boardRect.right&&event.clientY>=boardRect.top&&event.clientY<=boardRect.bottom;
  const overStage=event.clientX>=stageRect.left&&event.clientX<=stageRect.right&&event.clientY>=stageRect.top&&event.clientY<=stageRect.bottom;
  if(slate&&overBoard&&canPlaceSlate(slate,candidate,slatePlacements,slatesForBoard())){
    slatePlacements={...slatePlacements,[drag.id]:candidate}; equippedSlateIds.add(drag.id); delete parkedSlates[drag.id]; persistPlannerState(); showToast("Slate placed on grid");
  } else if(slate&&overStage&&!overBoard){
    const [width,height]=slateSize(slate,drag.rotation,drag.placement.flipX||1,drag.placement.flipY||1);
    let x=drag.originLeft+dx-stageRect.left,y=drag.originTop+dy-stageRect.top;
    const boardLeft=boardRect.left-stageRect.left,boardTop=boardRect.top-stageRect.top;
    const clamp=(value,max)=>Math.max(0,Math.min(max,value)),pieceWidth=width*cell,pieceHeight=height*cell;
    x=clamp(x,stageRect.width-pieceWidth);y=clamp(y,stageRect.height-pieceHeight);
    if(x<boardLeft+boardRect.width&&x+pieceWidth>boardLeft&&y<boardTop+boardRect.height&&y+pieceHeight>boardTop){
      const alternatives=[];
      if(boardLeft>=pieceWidth)alternatives.push([boardLeft-pieceWidth,y]);
      if(stageRect.width-boardLeft-boardRect.width>=pieceWidth)alternatives.push([boardLeft+boardRect.width,y]);
      if(boardTop>=pieceHeight)alternatives.push([x,boardTop-pieceHeight]);
      if(stageRect.height-boardTop-boardRect.height>=pieceHeight)alternatives.push([x,boardTop+boardRect.height]);
      alternatives.sort((a,b)=>(a[0]-x)**2+(a[1]-y)**2-(b[0]-x)**2-(b[1]-y)**2);
      if(alternatives.length)[x,y]=alternatives[0];
    }
    parkedSlates={...parkedSlates,[drag.id]:{x:Math.round(x/stageRect.width*10000)/100,y:Math.round(y/stageRect.height*10000)/100,rotation:drag.rotation,flipX:drag.placement.flipX||1,flipY:drag.placement.flipY||1}};
    equippedSlateIds.delete(drag.id); const next={...slatePlacements};delete next[drag.id];slatePlacements=next;
    persistPlannerState(); showToast("Slate parked beside the grid");
  } else { renderSlates(); showToast("That slate does not fit there"); }
}
function finishGearDrag(event,cancelled=false){
  if(!gearDrag||event.pointerId!==gearDrag.pointerId)return;
  const drag=gearDrag;gearDrag=null;
  drag.element.classList.remove("gear-drag-source");
  drag.target?.classList.remove("gear-drop-target");
  drag.ghost?.remove();
  document.querySelectorAll(".gear-drop-eligible").forEach((element)=>element.classList.remove("gear-drop-eligible","gear-drop-target"));
  if(!drag.moved)return;
  suppressGearClick=true;
  setTimeout(()=>{suppressGearClick=false;},0);
  const pointed=cancelled?null:document.elementFromPoint(event.clientX,event.clientY);
  const targetSlot=pointed?.closest("#equipment-grid [data-equipment-slot]")?.dataset.equipmentSlot;
  if(targetSlot&&canDropGearInSlot(drag.item,targetSlot,{mainHandItem:activeMainHandItem()})){
    if(targetSlot!==drag.fromSlot)equipInventoryItem(drag.item,targetSlot);
    return;
  }
  if(drag.fromSlot&&pointed?.closest("#equipment-inventory")){
    disabledEquipmentSlots.add(drag.fromSlot);
    persistPlannerState();renderCandidateViews();showToast(t("{name} unequipped", { name: toastText(drag.item.name) }));
    return;
  }
  showToast("Invalid drop · item returned to its original place");
}
function finishSkillDrag(event,cancelled=false){
  if (!skillDrag || event.pointerId !== skillDrag.pointerId) return;
  const drag = skillDrag;
  skillDrag = null;
  drag.target?.classList.remove("skill-drop-target");
  drag.element.classList.remove("skill-dragging");
  drag.element.style.transform = "";
  if (!drag.moved) return;
  suppressSkillClick = true;
  setTimeout(() => { suppressSkillClick = false; }, 0);
  const target = cancelled ? null : document.elementFromPoint(event.clientX, event.clientY)?.closest("#skill-groups [data-skill-board-row]");
  const to = target ? Number(target.dataset.skillBoardRow) : -1;
  if (drag.tab !== activeSkillBoardTab || to < 0) {
    showToast("Invalid drop · skill returned to its original slot");
    return;
  }
  if (to === drag.from) return;
  const rows = selectorBoardSetups();
  plannerState.skills.boardSlots = moveSkillBoardSlot(plannerState.skills.boardSlots, drag.tab, rows, drag.from, to);
  persistPlannerState();
  renderCandidateViews();
  const label = drag.tab === "auras" ? "Auras" : "Active skills";
  showToast(rows[to] ? `${label} swapped` : `${label} moved`);
}
function finishSupportDrag(event,cancelled=false){
  if(!supportDrag||event.pointerId!==supportDrag.pointerId||(!cancelled&&event.pointerType==="mouse"&&event.button!==0))return;
  const drag=supportDrag;supportDrag=null;
  document.body.classList.remove("support-dragging");
  if(drag.duplicate)setTimeout(()=>{suppressSupportContextMenu=false;},300);
  drag.target?.classList.remove("support-drop-target");
  drag.element.classList.remove("support-drag-source");
  drag.ghost?.remove();
  if(!drag.moved)return;
  suppressSupportClick=true;setTimeout(()=>{suppressSupportClick=false;},400);
  const target=cancelled?null:document.elementFromPoint(event.clientX,event.clientY)?.closest("#skill-groups .skill-support-socket:not(:disabled)");
  if(!target||drag.tab!==activeSkillBoardTab){showToast("Invalid drop · support returned to its slot");return;}
  const rows=selectorBoardSetups(true),fromSetup=rows[drag.fromRow],toSetup=rows[Number(target.dataset.selectorRow)];
  if(!fromSetup||!toSetup||setupStateKey(fromSetup)!==drag.setupKey){showToast("The skill board changed during the drag");return;}
  const result=transferSupportSlot(plannerState.skills,fromSetup,drag.fromSlot,toSetup,Number(target.dataset.selectorSupportSlot),{duplicate:drag.duplicate});
  if(result.error){showToast(result.error);return;}
  if(result.action==="unchanged")return;
  plannerState.skills=result.skills;
  persistPlannerState();renderCandidateViews();
  showToast(`${drag.duplicate?"Support duplicated":result.action==="swapped"?"Supports swapped":"Support moved"} to ${toastText(toSetup.name)}`);
}
function finishSelenaDanceDrag(event,cancelled=false){
  if(!selenaDanceDrag||event.pointerId!==selenaDanceDrag.pointerId)return;
  const drag=selenaDanceDrag;selenaDanceDrag=null;
  drag.element.classList.remove("selena-dance-drag-source");
  drag.ghost?.remove();
  document.querySelectorAll("#hero-trait-tree [data-selena-dance-row]").forEach((element)=>element.classList.remove("selena-dance-drop-eligible","selena-dance-drop-blocked","selena-dance-drop-target"));
  if(!drag.moved)return;
  suppressSelenaDanceClick=true;setTimeout(()=>{suppressSelenaDanceClick=false;},0);
  const target=cancelled?null:document.elementFromPoint(event.clientX,event.clientY)?.closest("#hero-trait-tree [data-selena-dance-row]");
  if(!target){showToast("Invalid drop · trait returned to its row");return;}
  const to=Number(target.dataset.selenaDanceRow);
  if(to===drag.from)return;
  const heroId=plannerState.hero.selectedHeroId,rules=heroTreeRules(plannerState.hero,heroId),before=heroTreeSelections(plannerState.hero,heroId),result=rules.move(before,drag.from,to);
  if(result.error){showToast(result.error);return;}
  const other=before[to];
  commitTreeTraits(heroId,result.rows);
  showToast(`Moved ${drag.name} under ${rules.rowName(to)}${other?` · ${other} moved under ${rules.rowName(drag.from)}`:""}`);
}
function finishKismetDrag(event,cancelled=false){
  if(!kismetDrag||event.pointerId!==kismetDrag.pointerId||(!cancelled&&event.pointerType==="mouse"&&event.button!==0))return;
  const drag=kismetDrag;kismetDrag=null;
  drag.target?.classList.remove("kismet-drop-target");
  drag.element.classList.remove("kismet-drag-source");
  drag.ghost?.remove();
  if(drag.duplicate)setTimeout(()=>{suppressKismetContextMenu=false;},300);
  if(!drag.moved)return;
  suppressKismetClick=true;setTimeout(()=>{suppressKismetClick=false;},400);
  const pointed=cancelled?null:document.elementFromPoint(event.clientX,event.clientY)?.closest(".pact-tree-node[data-kismet-node]");
  const target=pointed&&pointed.dataset.kismetKind===drag.kind&&(pointed.classList.contains("pact-tree-extra")||pointed.getAttribute("aria-pressed")==="true")?pointed:null;
  if(!target){showToast("Invalid drop · Kismet returned to its slot");return;}
  const result=transferKismetSlot(plannerState.pacts.kismetSlots,drag.key,target.dataset.kismetNode,{duplicate:drag.duplicate});
  if(result.error){showToast(result.error);return;}
  if(result.action==="unchanged")return;
  // A move or copy that would put the page past the game's install limits is refused (src/pact-limits.js).
  const limitsBefore=resolvePactLimits({...plannerState.pacts,kismetSlotMode:true},pactCharacter()),limitsAfter=resolvePactLimits({...plannerState.pacts,kismetSlotMode:true,kismetSlots:result.slots},pactCharacter());
  if(limitsAfter.excludedKismets.length>limitsBefore.excludedKismets.length){showToast(kismetInstallBlock({...plannerState.pacts,kismetSlotMode:true},"__drag__",drag.kind,pactCharacter())||`${drag.kind==="micro"?"Micro Fate":"Medium Destiny"} limit reached`);return;}
  plannerState.pacts.kismetSlots=result.slots;
  hidePlannerTooltip();refreshPactCandidate();
  showToast(`Kismet ${result.action}`);
}
function finishPrismDrag(event,cancelled=false){
  if(!prismDrag||event.pointerId!==prismDrag.pointerId)return;
  const drag=prismDrag;prismDrag=null;
  drag.target?.classList.remove("prism-drop-target");
  drag.element.classList.remove("prism-dragging");
  drag.sourceNode?.classList.remove("prism-source-revealed");
  drag.element.style.transform="";
  if(!drag.moved)return;
  suppressPrismClick=true;
  setTimeout(()=>{suppressPrismClick=false;},0);
  const target=cancelled?null:document.elementFromPoint(event.clientX,event.clientY)?.closest("#talent-stage .talent-node[data-coordinate]");
  const coordinate=target?.dataset.coordinate;
  const valid=coordinate&&drag.panel===activeTalentPanel&&professionTreeLayoutsAllSs13[drag.panel]?.nodes.some((node)=>node.coordinate.join(",")===coordinate);
  if(!valid){showToast("Invalid drop · Prism returned to its original node");return;}
  if(coordinate===drag.origin)return;
  const item=plannerState.talents.prismInventory.find((entry)=>entry.id===plannerState.talents.installedPrisms?.[drag.panel]);
  clearInverseReflectedRanks(drag.panel,item,drag.origin);
  clearInverseReflectedRanks(drag.panel,item,coordinate);
  plannerState.talents.installedPrismNodes[drag.panel]=coordinate;
  talentRanks.set(`${drag.panel}:${coordinate}`,0);
  if(item?.type==="inverse")reconcileTalentRanksAfterPrismChange(drag.panel);
  persistPlannerState();renderCandidateViews();showToast(`Prism moved to node ${coordinate}`);
}
document.addEventListener("pointerup",(event)=>{finishGearDrag(event);finishSkillDrag(event);finishSupportDrag(event);finishKismetDrag(event);finishPrismDrag(event);finishSlateDrag(event);finishSelenaDanceDrag(event);});
document.addEventListener("pointercancel",(event)=>{finishGearDrag(event,true);finishSkillDrag(event,true);finishSupportDrag(event,true);finishKismetDrag(event,true);finishPrismDrag(event,true);finishSlateDrag(event,true);finishSelenaDanceDrag(event,true);});
document.addEventListener("lostpointercapture",(event)=>{
  if(skillDrag?.pointerId===event.pointerId)finishSkillDrag(event,true);
  if(supportDrag?.pointerId===event.pointerId)finishSupportDrag(event,true);
  if(kismetDrag?.pointerId===event.pointerId)finishKismetDrag(event,true);
  if(selenaDanceDrag?.pointerId===event.pointerId)finishSelenaDanceDrag(event,true);
});
document.addEventListener("dragstart",(event)=>{if(event.target.closest("#talent-stage .installed-prism-node,#equipment-grid,#equipment-inventory,#skill-groups .skill-support-socket,.pact-tree-node.has-kismet,#hero-trait-tree [data-selena-dance-pick]"))event.preventDefault();});
document.addEventListener("click",(event)=>{if(suppressPrismClick&&event.target.closest("#talent-stage")){event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener("click",(event)=>{if(suppressSkillClick&&event.target.closest("#skill-groups")){event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener("click",(event)=>{if(suppressSupportClick&&event.target.closest("#skill-groups")){suppressSupportClick=false;event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener("click",(event)=>{if(suppressKismetClick&&event.target.closest("#pactspirits")){suppressKismetClick=false;event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener("click",(event)=>{if(suppressGearClick&&event.target.closest("#equipment-grid,#equipment-inventory")){event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener("click",(event)=>{if(suppressSelenaDanceClick&&event.target.closest("#hero-trait-tree")){suppressSelenaDanceClick=false;event.preventDefault();event.stopImmediatePropagation();}},true);
// Best-case assumptions: the section's open state survives re-renders; "Set all to best case" puts the whole Config tab back on
// full best case (src/combat-condition-mode.js bestCaseCombat).
document.addEventListener("click", (event) => {
  const summary = event.target.closest(".best-case-assumptions > summary");
  if (summary) bestCaseAssumptionsOpen = !summary.parentElement.open;
  if (!event.target.closest("[data-best-case-reset]")) return;
  event.preventDefault();
  plannerState.combat = bestCaseCombat(plannerState.combat, defaultPlannerState.combat);
  persistPlannerState(); renderConfiguration();
});
// Config card sections keep their open state across re-renders; a choice button pins that option of an exclusive group
// (combat.bestCaseOverrides; src/planner.js exclusiveChoicePins), and picking the best-case option clears the pin.
document.addEventListener("click", (event) => {
  const summary = event.target.closest("[data-config-section] > summary");
  if (summary && summary.parentElement.dataset.configSection !== "assumptions") configSectionOpen[summary.parentElement.dataset.configSection] = !summary.parentElement.open;
  const button = event.target.closest("[data-config-choice]");
  if (!button) return;
  const group = (currentPlanner().assumptions || []).find((item) => item.group === button.dataset.configChoice);
  const option = group?.compared?.[Number(button.dataset.choiceIndex)];
  if (!option || option.label === group.chosen) return;
  const overrides = { ...(plannerState.combat.bestCaseOverrides || {}) };
  // Every key of the group's options (the Distance group's 10 m option carries a second key), so a pin never keeps another option's key.
  for (const key of new Set((group.compared || []).flatMap((item) => Object.keys(item.overrides || {})))) { delete overrides[key]; delete plannerState.combat.conditions[key]; }
  if (option.label !== (group.best ?? group.chosen)) Object.assign(overrides, option.overrides);
  plannerState.combat.bestCaseOverrides = overrides;
  persistPlannerState(); renderConfiguration();
});
// "Skill use" (src/configuration-panel.js; user decision 2026-11-29): Auto clears the setup's choice, Never stores { mode: "never" }, Every
// keeps the saved seconds or starts at the Auto cadence (clamped to 0.1–600 s). An empty map is removed, so old codes stay unchanged.
// The control the user last worked stays focused through the re-renders an edit causes (the Config render and the deferred candidate
// render); a press or focus anywhere else releases it.
document.addEventListener("focusin", (event) => { if (skillUseFocus && !event.target.closest?.("[data-skill-use-mode],[data-skill-use-seconds]")) skillUseFocus = null; });
document.addEventListener("pointerdown", (event) => { if (skillUseFocus && !event.target.closest?.("[data-skill-use-mode],[data-skill-use-seconds]")) skillUseFocus = null; });
const writeSkillUse = (key, choice) => {
  const next = { ...(plannerState.combat.skillUse || {}) };
  if (choice) next[key] = choice; else delete next[key];
  if (Object.keys(next).length) plannerState.combat.skillUse = next; else delete plannerState.combat.skillUse;
  persistPlannerState(); renderConfiguration();
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-skill-use-mode]");
  if (!button) return;
  const key = button.dataset.skillUseKey, mode = button.dataset.skillUseMode, saved = plannerState.combat.skillUse?.[key];
  skillUseFocus = `[data-skill-use-mode="${mode}"][data-skill-use-key="${CSS.escape(key)}"]`;
  if (mode === "auto") { if (saved) writeSkillUse(key, null); return; }
  if (mode === "never") { if (saved?.mode !== "never") writeSkillUse(key, { mode: "never" }); return; }
  if (saved?.mode === "every") return;
  const seconds = clampCombatValue("skillUseSeconds", button.closest("[data-skill-use-default]")?.dataset.skillUseDefault ?? 4, { min: SKILL_USE_MIN_SECONDS, max: SKILL_USE_MAX_SECONDS }) ?? 4;
  skillUseFocus = `[data-skill-use-seconds="${CSS.escape(key)}"]`;
  writeSkillUse(key, { mode: "every", seconds });
});
// "Projectiles hitting the dummy" (src/configuration-panel.js; 2026-11-12): Auto clears the setup's count (the automatic best case).
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-projectile-hits-reset]");
  if (!button) return;
  const key = button.dataset.projectileHitsReset;
  if (!plannerState.combat.projectileHits || !(key in plannerState.combat.projectileHits)) return;
  const next = { ...plannerState.combat.projectileHits };
  delete next[key];
  if (Object.keys(next).length) plannerState.combat.projectileHits = next; else delete plannerState.combat.projectileHits;
  persistPlannerState(); renderConfiguration();
});

document.addEventListener("click", (event) => {
  if (!selectedSlateId || !talentSlateMode || event.target.closest("[data-slate-id],.slate-quick-tools")) return;
  selectedSlateId = null;
  slateToolsPosition = null;
  if (!slateEditMode) slatePlacementTarget = null;
  renderSlates();
});

$("#skill-selector-search").addEventListener("input", (event) => { selectorQuery = event.target.value.trim(); renderSkillSelector(); });
$("#kismet-search").addEventListener("input",renderKismetChoices);
$("#kismet-roll-controls").addEventListener("input",(event)=>{
  const target=event.target.closest("[data-kismet-roll-range],[data-kismet-roll-number]");
  if(!target)return;
  const index=Number(target.dataset.kismetRollRange??target.dataset.kismetRollNumber),entry=kismetCatalogSs13.find((item)=>item.name===selectedKismetName),control=entry&&kismetRollControls(entry)[index];
  if(!control)return;
  const value=Number(target.value);
  if(!Number.isFinite(value)||value<control.min||value>control.max)return;
  selectedKismetRolls[index]=value;
  const companion=$(target.matches("[data-kismet-roll-range]")?`[data-kismet-roll-number="${index}"]`:`[data-kismet-roll-range="${index}"]`);
  if(companion)companion.value=value;
  const output=$(`[data-kismet-roll-output="${index}"]`);if(output)output.textContent=value;
  renderKismetPreview();
});
$("#kismet-roll-controls").addEventListener("change",(event)=>{
  const target=event.target.closest("[data-kismet-roll-number]");if(!target)return;
  const entry=kismetCatalogSs13.find((item)=>item.name===selectedKismetName);if(!entry)return;
  const index=Number(target.dataset.kismetRollNumber),rolls=[...selectedKismetRolls];rolls[index]=target.value;
  selectedKismetRolls=normalizeKismetRolls(entry,rolls);
  target.value=selectedKismetRolls[index];
  $(`[data-kismet-roll-range="${index}"]`).value=selectedKismetRolls[index];
  $(`[data-kismet-roll-output="${index}"]`).textContent=selectedKismetRolls[index];
  renderKismetPreview();
});
$("#kismet-crafter").addEventListener("close",()=>{activeKismetSlot=null;});
$("#hero-selector-search").addEventListener("input",(event)=>{ heroSelectorQuery=event.target.value; renderHeroSelector(); });
$("#follower-selector-search").addEventListener("input",(event)=>{ followerSelectorQuery=event.target.value; renderFollowerSelector(); });
$("#follower-selector").addEventListener("click",(event)=>{ if(event.target===event.currentTarget) event.currentTarget.close(); });
$("#sage-scent-search").addEventListener("input",(event)=>{ sageScentQuery=event.target.value; renderSageScentSelector(); });
$("#hero-selector").addEventListener("click",(event)=>{ if(event.target===event.currentTarget) event.currentTarget.close(); });
$("#sage-scent-selector").addEventListener("click",(event)=>{ if(event.target===event.currentTarget) event.currentTarget.close(); });
$("#carino-ammo-selector").addEventListener("click",(event)=>{ if(event.target===event.currentTarget) event.currentTarget.close(); });
$("#carino-ammo-search").addEventListener("input",(event)=>{ carinoAmmoQuery=event.target.value.trim(); renderCarinoAmmoSelector(); });
$("#skill-selector-detail").addEventListener("input", (event) => { if (event.target.matches("[data-special-roll],[data-special-roll-number]")) { const entry=selectorEntries()[selectorChoiceIndex]; const tier=configurableSupportTierData(entry?.name)?.find((item)=>item.tier===selectorSpecialConfig?.tier); if(!tier)return; selectorSpecialConfig=specialSetRoll(entry.name,selectorSpecialConfig,event.target.value); const roll=selectorSpecialConfig.roll; const range=$("#skill-selector-detail [data-special-roll]"), numberInput=$("#skill-selector-detail [data-special-roll-number]"), output=$("#skill-selector-detail .special-roll-control output"); if(range)range.value=roll;if(numberInput)numberInput.value=roll;if(output)output.textContent=`${roll}%`; } });
$("#skill-selector-detail").addEventListener("input", (event) => { if (!event.target.matches("[data-affix-roll],[data-affix-roll-number]")) return; const name=selectorEntries()[selectorChoiceIndex]?.name, index=Number(event.target.dataset.affixRoll??event.target.dataset.affixRollNumber), rollIndex=Number(event.target.dataset.affixRollIndex), lines=activationMediumLineConfigs(name,selectorSpecialConfig), option=activationMediumAffixLines(name)?.[index]?.options.find((item)=>item.tier===lines?.[index]?.tier), range=option?.ranges[rollIndex]; if(!range)return; const value=Math.max(range.min,Math.min(range.max,Number(event.target.value))); if(!Number.isFinite(value))return; selectorSpecialConfig=amSetLineRoll(name,selectorSpecialConfig,index,rollIndex,value); const block=event.target.closest(".special-roll-control"); for(const input of block?.querySelectorAll("input")||[]) if(input!==event.target) input.value=value; const output=block?.querySelector("output"); if(output) output.textContent=String(value); const label=block?.previousElementSibling?.querySelector("strong"); if(label) label.textContent=String(value); });
$("#skill-selector-detail").addEventListener("change", (event) => { if (event.target.matches("[data-affix-roll],[data-affix-roll-number]")) renderSkillSelector(); });
$("#skill-selector-detail").addEventListener("input", (event) => { if (!event.target.matches("[data-progression-roll],[data-progression-roll-number]")) return; const entry=selectorEntries()[selectorChoiceIndex], tier=progressionSupportTierData(entry?.name)?.find((item)=>item.tier===selectorSpecialConfig?.tier), index=Number(event.target.dataset.progressionRoll??event.target.dataset.progressionRollNumber), range=tier?.ranges[index]; if(!range)return; const value=Math.max(range.min,Math.min(range.max,Number(event.target.value))); if(!Number.isFinite(value))return; selectorSpecialConfig=progressionSetRoll(entry.name,selectorSpecialConfig,index,value); const block=event.target.closest(".special-roll-control"); for(const input of block?.querySelectorAll("input")||[])input.value=value; const output=block?.querySelector("output");if(output)output.textContent=String(value); });
$("#skill-selector-detail").addEventListener("input", (event) => { if (event.target.matches("[data-activation-trigger-roll],[data-activation-trigger-roll-number]")) { const entry=selectorEntries()[selectorChoiceIndex]; const tier=activationMediumSecondaryTierData(entry?.name)?.find((item)=>item.tier===selectorSpecialConfig?.secondaryTier); if(!tier)return; const secondaryRoll=Math.max(tier.min,Math.min(tier.max,Number(event.target.value))); selectorSpecialConfig={ ...selectorSpecialConfig, secondaryRoll }; const range=$("#skill-selector-detail [data-activation-trigger-roll]"), numberInput=$("#skill-selector-detail [data-activation-trigger-roll-number]"), output=range?.closest(".special-roll-control")?.querySelector("output"); if(range)range.value=secondaryRoll;if(numberInput)numberInput.value=secondaryRoll;if(output)output.textContent=`${secondaryRoll} s`; } });
$("#skill-selector-detail").addEventListener("change", (event) => { if(event.target.matches("[data-affix-choice]")){ const name=selectorEntries()[selectorChoiceIndex]?.name, from=Number(event.target.dataset.affixChoice), to=Number(event.target.value); if(activationMediumLineConfigs(name,selectorSpecialConfig)&&from!==to){ selectorSpecialConfig=amSwapChoice(name,selectorSpecialConfig,from,to); renderSkillSelector(); } return; } if(event.target.matches("[data-activation-roll-kind]")){ selectorSpecialConfig={ ...selectorSpecialConfig, rollKind:event.target.value }; renderSkillSelector(); } });
$("#skill-selector-detail").addEventListener("change", (event) => { if (!event.target.matches("[data-module-affix-slot]")) return; const next=Array.from({length:MODULE_AFFIX_SLOT_COUNT},(_,index)=>selectorModuleAffixes[index]??null); next[Number(event.target.dataset.moduleAffixSlot)]=event.target.value?Number(event.target.value):null; selectorModuleAffixes=next; renderSkillSelector(); });
$("#skill-selector-detail").addEventListener("change", (event) => { if (event.target.matches("[data-selector-level]")) { selectorLevel = Math.max(1, Math.min(40, Number(event.target.value) || 20)); renderSkillSelector(); } if(event.target.matches("[data-special-roll],[data-special-roll-number],[data-progression-roll],[data-progression-roll-number],[data-activation-trigger-roll],[data-activation-trigger-roll-number]")) renderSkillSelector(); });
// The support crafter's card (supportCrafterHtml): a slider moving keeps the card's rows and values in step; a typed card value commits
// on change (leaving the box) or Enter; Esc puts back its last committed value; Tab cycles the card's values only (as the gear and memory
// crafters); a right-click on a row that can be left unrolled removes its affix (the panel's Remove); the panel search filters its options.
$("#skill-selector-detail").addEventListener("input", (event) => { if (event.target.matches("[data-special-roll],[data-special-roll-number],[data-progression-roll],[data-progression-roll-number],[data-affix-roll],[data-affix-roll-number]")) refreshSupportCrafterCard(); if (event.target.matches("[data-support-panel-search]")) { supportCrafterQuery = event.target.value; applyPanelSearch(event.target.closest("[data-support-panel]")); } });
$("#skill-selector-detail").addEventListener("change", (event) => { const input = event.target.closest?.("[data-support-card-value]"); if (!input) return; const key = input.dataset.supportCardValue, index = input.dataset.index, focused = document.activeElement === input; if (commitSupportCardValue(input) && focused) $(`#skill-selector-detail [data-support-card-value="${key}"][data-index="${index}"]`)?.focus({ preventScroll: true }); });
$("#skill-selector-detail").addEventListener("contextmenu", (event) => {
  if (event.target.closest?.("input,select,textarea")) return;
  const key = event.target.closest?.("[data-support-crafter-card] [data-support-card-row]")?.dataset.supportCardRow, name = selectorEntries()[selectorChoiceIndex]?.name; if (!key || !name) return;
  const row = supportCrafterRows(name, selectorSpecialConfig).find((item) => item.key === key); if (!row?.removable || row.tier == null) return;
  event.preventDefault(); selectorSpecialConfig = amSetLineTier(name, selectorSpecialConfig, row.lineIndex, null); supportCrafterRow = key; renderSkillSelector(); $(`#skill-selector-detail [data-support-row="${key}"]`)?.focus({ preventScroll: true });
});
$("#skill-selector")?.addEventListener("keydown", (event) => {
  if (!$("#skill-selector-detail [data-support-crafter-card]")) return;
  const active = document.activeElement, isValue = active instanceof HTMLInputElement && active.matches("[data-support-card-value]");
  if (isValue && event.key === "Enter") { event.preventDefault(); const key = active.dataset.supportCardValue, index = active.dataset.index; if (commitSupportCardValue(active)) $(`#skill-selector-detail [data-support-card-value="${key}"][data-index="${index}"]`)?.select(); return; }
  if (isValue && event.key === "Escape" && active.value !== active.dataset.committed) { event.preventDefault(); event.stopPropagation(); active.value = active.dataset.committed; active.select(); return; }
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
  const chain = supportCardValueChain(); if (!chain.length || (!isValue && !active?.closest?.("#skill-selector-detail [data-support-crafter]"))) return;
  const target = cardTabTarget({ chain, active, backward: event.shiftKey, anchor: isValue ? null : $(`#skill-selector-detail [data-support-card-row="${supportCrafterRow}"]`), follows: followsInDocument, contains: containsElement }); if (!target) return;
  event.preventDefault(); event.stopPropagation();
  const position = chain.indexOf(target), targetKey = target.dataset.supportCardValue, targetIndex = target.dataset.index;
  if (isValue) commitSupportCardValue(active);
  const next = $(`#skill-selector-detail [data-support-card-value="${targetKey}"][data-index="${targetIndex}"]`) || supportCardValueChain()[position]; next?.focus(); next?.select?.();
}, true);
$("#skill-selector")?.addEventListener("focusin", (event) => { if (event.target instanceof HTMLInputElement && event.target.matches("[data-support-card-value]")) event.target.select(); });

document.addEventListener("change", (event) => {
  // The Config tab's number inputs clamp to their range instead (src/configuration-panel.js clampCombatValue; 2026-11-12).
  if (!event.target.matches("[data-combat-value],[data-projectile-hits],[data-skill-use-seconds]") && event.target.checkValidity && !event.target.checkValidity()) { event.target.reportValidity(); return; }
  if(event.target.matches("[data-legendary-tier]")){ const index=Number(event.target.dataset.legendaryTier); selectedLegendaryTierChoices.set(index,Number(event.target.value)); refreshLegendaryModRow(index,`#equipment-crafter-body [data-legendary-tier="${index}"]`); return; }
  if(event.target.matches("[data-edit-legendary-tier]")){ const index=Number(event.target.dataset.editLegendaryTier); editingTierChoices.set(index,Number(event.target.value)); editingLegendaryTexts.delete(index); refreshInventoryModRow(index,`#inventory-item-body [data-edit-legendary-tier="${index}"]`); return; }
  if(event.target.matches("[data-legendary-placeholder]")){ const index=Number(event.target.dataset.legendaryPlaceholder); if(event.target.value)selectedLegendaryPlaceholderChoices.set(index,event.target.value); else selectedLegendaryPlaceholderChoices.delete(index); refreshLegendaryModRow(index,`#equipment-crafter-body [data-legendary-placeholder="${index}"]`); return; }
  if(event.target.matches("[data-edit-legendary-placeholder]")){ const index=Number(event.target.dataset.editLegendaryPlaceholder); if(event.target.value)editingPlaceholderChoices.set(index,event.target.value); else editingPlaceholderChoices.delete(index); editingLegendaryTexts.delete(index); refreshInventoryModRow(index,`#inventory-item-body [data-edit-legendary-placeholder="${index}"]`); return; }
  if(event.target.matches("[data-legendary-ring-option]")){
    selectedFolkloreRingOption=event.target.value;
    event.target.closest(".legendary-mod-control")?.querySelector("[data-legendary-mod]")?.replaceChildren(folkloreRingModifier(selectedFolkloreRingOption,selectedLegendaryCorrodedModifiers.has(2)));
    refreshLegendaryCraftPreview();
    return;
  }
  if(event.target.matches("[data-edit-legendary-ring-option]")){
    editingFolkloreRingOption=event.target.value;
    const text=folkloreRingModifier(editingFolkloreRingOption,editingCorrodedModifierIndices.has(2)),control=event.target.closest(".legendary-mod-control"),item=inventoryItems().find((entry)=>entry.id===selectedInventoryItemId);
    control?.querySelector("[data-edit-modifier-text]")?.replaceChildren(text);
    if(control?.querySelector("[data-edit-modifier]"))control.querySelector("[data-edit-modifier]").value=text;
    editingLegendaryTexts.set(2,text);
    const preview=$("#inventory-item-body .gear-edit-layout aside");
    if(item&&preview)preview.innerHTML=`<small>${t("Preview")}</small>${equipmentPreview(inventoryEditingPreview(item))}`;
    return;
  }
  if(event.target.matches("[data-pactspirit-category]")){renderPactspiritSelector();return;}
  if(event.target.matches("[data-pactspirit-level]")){plannerState.pacts.spiritLevels[event.target.dataset.pactspiritLevel]=Number(event.target.value);hidePlannerTooltip();persistPlannerState();return;}
  if (event.target.matches("[data-slate-equipped]")) {
    const id = event.target.dataset.slateEquipped;
    if (event.target.checked) equippedSlateIds.add(id); else equippedSlateIds.delete(id);
    persistPlannerState(); renderSlates(); render(); renderSkills(); renderConfiguration();
  }
  if (event.target.matches("[data-equipment-enabled]")) {
    const slot = event.target.dataset.equipmentEnabled;
    if (event.target.checked) disabledEquipmentSlots.delete(slot); else disabledEquipmentSlots.add(slot);
    persistPlannerState(); renderEquipment(); render(); renderSkills();
  }
  if (event.target.matches("[data-support-enabled]")) {
    const name = event.target.dataset.supportEnabled;
    const setupName = event.target.dataset.supportSetup || "Scorching Beam";
    plannerState.skills.supportEnabled[supportStateKey(setupName,name)] = event.target.checked;
    persistPlannerState(); renderSkills(); render(); renderCharacter(); renderConfiguration();
  }
  if (event.target.matches("[data-setup-enabled]")) {
    plannerState.skills.setupEnabled[event.target.dataset.setupEnabled] = event.target.checked;
    persistPlannerState(); renderSkills(); render(); renderCharacter(); renderConfiguration();
  }
  if (event.target.matches("[data-skill-level]")) {
    const name = event.target.dataset.skillName;
    plannerState.skills.skillLevels[name] = { ...(plannerState.skills.skillLevels[name] || {}), [event.target.dataset.skillLevel]: Number(event.target.value), ...(event.target.dataset.skillLevel === "addedLevels" ? { manualAddedLevels: true } : {}) };
    persistPlannerState(); renderSkills();
  }
  if (event.target.matches("[data-support-level]")) {
    plannerState.skills.supportLevels[event.target.dataset.supportLevel] = Number(event.target.value);
    persistPlannerState(); renderSkills();
  }
  if (event.target.matches("[data-auto-combat-conditions]")) {
    if (!event.target.checked) {
      const active = currentPlanner().conditions;
      for (const id of automaticCombatConditionIds) plannerState.combat.conditions[id] = active[id] !== false;
      // Keep the Life / Mana group choices automatic mode made (src/planner.js exclusiveConditionGroups).
      for (const id of ["lowLifeAssumed", "lowManaAssumed"]) plannerState.combat.conditions[id] = active[id] === true;
      plannerState.combat.conditions.nearTarget = active.nearTarget !== false;
      // The Distance group's 10 m alternative (no manual switch of its own: kept as the automatic choice left it).
      if (active.distantTenMeters === true) plannerState.combat.conditions.distantTenMeters = true; else delete plannerState.combat.conditions.distantTenMeters;
      // The Config tab's pinned choices (combat.bestCaseOverrides) become the manual switches they selected.
      plannerState.combat.conditions.blurRecentlyEnded = active.blurRecentlyEnded === true;
      plannerState.combat.bestCaseOverrides = Object.fromEntries(Object.entries(plannerState.combat.bestCaseOverrides || {}).filter(([id]) => !exclusiveChoiceConditionIds.includes(id)));
    }
    // Back to automatic: drop the manual Distance choice so the Distance group compares again (a saved nearTarget applies in both modes).
    if (event.target.checked) { delete plannerState.combat.conditions.nearTarget; delete plannerState.combat.conditions.distantTenMeters; }
    plannerState.combat.conditionMode = event.target.checked ? "auto" : "manual";
    persistPlannerState(); renderConfiguration();
  }
  // Best-case assumption switches (src/planner.js bestCaseAssumptions): stored per build in combat.bestCaseOverrides.
  if (event.target.matches("[data-best-case]")) { plannerState.combat.bestCaseOverrides = { ...(plannerState.combat.bestCaseOverrides || {}), [event.target.dataset.bestCase]: event.target.checked }; bestCaseAssumptionsOpen = true; persistPlannerState(); renderConfiguration(); }
  if (event.target.matches("[data-combat-condition]")) {
    if (event.target.dataset.combatCondition === "prebuiltSelfBuffs") plannerState.combat.bestCaseOverrides = { ...(plannerState.combat.bestCaseOverrides || {}), prebuiltSelfBuffs: event.target.checked }; else plannerState.combat.conditions[event.target.dataset.combatCondition] = event.target.checked; // Own buffs built before the fight: stored in combat.bestCaseOverrides (src/combat-condition-mode.js; 2026-10-14)
    persistPlannerState(); renderConfiguration();
  }
  // "Skill use": the seconds between uses, clamped to the input's 0.1–600 s; an empty or non-numeric entry writes nothing.
  if (event.target.matches("[data-skill-use-seconds]")) {
    const key = event.target.dataset.skillUseSeconds;
    const value = clampCombatValue("skillUseSeconds", event.target.value, { min: event.target.min, max: event.target.max });
    skillUseFocus = `[data-skill-use-seconds="${CSS.escape(key)}"]`;
    if (value == null) { renderConfiguration(); return; }
    writeSkillUse(key, { mode: "every", seconds: value });
  }
  // "Projectiles hitting the dummy": a whole count clamped to 1..fired (src/configuration-panel.js clampCombatValue); empty = automatic.
  if (event.target.matches("[data-projectile-hits]")) {
    const key = event.target.dataset.projectileHits;
    const value = clampCombatValue("projectileHits", event.target.value, { min: event.target.min, max: event.target.max });
    const next = { ...(plannerState.combat.projectileHits || {}) };
    if (value == null) delete next[key]; else next[key] = value;
    if (Object.keys(next).length) plannerState.combat.projectileHits = next; else delete plannerState.combat.projectileHits;
    persistPlannerState(); renderConfiguration();
  }
  if (event.target.matches("[data-combat-value]")) {
    const key = event.target.dataset.combatValue;
    // Clamped to the input's min / max, integer keys rounded (src/configuration-panel.js clampCombatValue); an empty or
    // non-numeric entry writes nothing and the card re-renders the stored value.
    const value = clampCombatValue(key, event.target.value, { min: event.target.min, max: event.target.max });
    if (value != null) plannerState.combat[key] = value;
    if (value != null) persistPlannerState();
    renderConfiguration();
  }
});

// ---- Planner search (Ctrl+F; src/planner-search.js; user request 2026-10-26) ------------------------------------------
// Finds any text of the current build, also the text only a tooltip, another tab, a collapsed section or an editor shows.
// The index is built on each open from the functions that render those tooltips and panels, with the cached planner (no
// recalculation, no state or storage change). Every matching result's element glows (.planner-search-match) on every view
// while the query stays; the chip in the top bar shows the glowing query when the panel is closed. Ctrl+F in the search
// field is left to the browser (its own find; in the desktop app nothing happens and the search stays open).
const plannerSearchDialog=$("#planner-search"), plannerSearchInput=$("#planner-search-input"), plannerSearchList=$("#planner-search-results"), plannerSearchChip=$("#planner-search-chip");
const cssValue=(value)=>globalThis.CSS?.escape?CSS.escape(String(value)):String(value).replace(/["\\]/g,"\\$&");
const squashText=(text)=>String(text??"").replace(/\s+/g,"").toLowerCase();
let plannerSearchBaselineEquipment=null;
function searchProxy(dataset,className=""){ const element=document.createElement("button"); if(className)element.className=className; Object.assign(element.dataset,dataset); return element; }
function tooltipSearchLines(content){
  if(!content)return [];
  const lines=[content.title||"",...String(content.body||"").split("\n")];
  for(const key of ["html","memoryHtml","slateHtml","skillHtml","traitHtml","pactHtml","basicTalentHtml","prismHtml","scentHtml"])if(content[key])lines.push(...htmlToSearchLines(content[key]));
  return withoutPrefixLines(lines);
}
// "Name", then "Name (2)", … for another entry of the same name, so each keeps its own results and target.
function searchLocationNamer(){ const counts=new Map(); return (location)=>{ const count=(counts.get(location)||0)+1; counts.set(location,count); return count>1?`${location} (${count})`:location; }; }
function domPathSelector(element,root,rootSelector){ const path=elementPath(element,root); return path?[rootSelector,...path.map((index)=>`:nth-child(${index+1})`)].join(" > "):null; }
function heroMemoryTierKey(hero,level){ return hero.id==="selena-sing-with-the-tide"?`level${level}`:`${hero.id}:level${level}`; }
// Whether a trait is the build's pick at this level key: a pickedHeroTraits entry, or a tree hero's row (the fourth row's ":extra" key
// included, treeRowLevelKey). The hero trait tooltip reads it, so every view of a chosen trait shows the same badge.
function heroTraitIsPicked(hero,name,levelKey="base"){
  if(!hero||!name)return false;
  if(pickedHeroTraits(hero).some((pick)=>pick.name===name&&pick.levelKey===levelKey))return true;
  return Boolean(heroTraitTree(hero.id))&&heroTreeSelections(plannerState.hero,hero.id).some((pick,row)=>pick===name&&treeRowLevelKey(hero.id,row)===levelKey);
}
// The traits the hero panel shows as picked ({ name, levelKey }), as renderHeroTraitTree lays them out.
function pickedHeroTraits(hero){
  const traits=allHeroTraitsSs13[hero.id]?.traits||[], base=traits.find((trait)=>trait.level===1), picks=[{name:base?.name||hero.trait,levelKey:"base"}];
  const treeHero=Boolean(heroTraitTree(hero.id)), rows=treeHero?heroTreeSelections(plannerState.hero,hero.id):[];
  TREE_ROW_LEVELS.forEach((level,row)=>{
    const key=heroMemoryTierKey(hero,level), choices=traits.filter((trait)=>trait.level===level);
    if(treeHero){ if(rows[row]&&traits.some((trait)=>trait.name===rows[row]&&trait.level>1))picks.push({name:rows[row],levelKey:key}); return; }
    const legacy=plannerState.hero.selectedTraits?.[key];
    for(const selectionKey of hero.id==="bing-creative-genius"?[`${key}:upper`,`${key}:lower`]:[key]){
      const name=plannerState.hero.selectedTraits?.[selectionKey]||(choices.some((choice)=>choice.name===legacy)?legacy:"");
      if(name&&choices.some((choice)=>choice.name===name))picks.push({name,levelKey:key});
    }
  });
  return picks;
}
function searchGear(index){
  const items=currentEquipmentImpact().allItems;
  for(const [slot,label] of equipmentSlots){
    const item=items.find((entry)=>entry.slot===slot);
    if(!item||disabledEquipmentSlots.has(slot))continue;
    index.add("Gear",`${label} · ${item.name}`,[item.name,item.base||"",...tooltipSearchLines(gearTooltipContent(searchProxy({equipmentSlot:slot},"equipment-item")))],{key:`gear:${slot}`,view:"talents",selector:`#equipment-grid .equipment-item[data-equipment-slot="${cssValue(slot)}"]`,verify:item.name,fallback:"#equipment-grid"});
  }
}
function searchInventory(index){
  const name=searchLocationNamer();
  for(const item of inventoryItems())index.add("Inventory",name(`Inventory · ${item.name}`),[item.name,item.base||"",...tooltipSearchLines(gearTooltipContent(searchProxy({equipInventory:item.id},"inventory-item")))],{key:`inventory:${item.id}`,view:"talents",selector:`#equipment-inventory article.inventory-item[data-equip-inventory="${cssValue(item.id)}"]`,fallback:"#equipment-inventory"});
}
// Every selected tree, not only the open one: its allocated nodes, core talents and prism (the tooltips read the open tree,
// so the tree is switched for the read and restored; nothing renders in between).
function searchTalents(index){
  const saved=activeTalentPanel;
  try{
    for(const tree of plannerState.talents.selectedTrees||[]){
      if(!tree||!allTalentPanelsSs13.some((panel)=>panel.name===tree))continue;
      activeTalentPanel=tree;
      const panel=currentTalentPanel(), name=searchLocationNamer(), target=(key,selector)=>({key,view:"talents",talentPanel:tree,selector,fallback:".talent-tree-panel"});
      const prism=(plannerState.talents.prismInventory||[]).find((item)=>item.id===plannerState.talents.installedPrisms?.[tree]), prismCoordinate=prism?plannerState.talents.installedPrismNodes?.[tree]:null;
      if(prism)index.add("Talents",`${tree} · ${prismName(prism)}`,htmlToSearchLines(prismTooltipHtml(prism)),target(`talent-prism:${tree}`,"#talent-stage .installed-prism-node"));
      if(!prismReplacesCore(prism))for(const threshold of new Set((panel.coreTalents||[]).map((core)=>core.unlockPoints))){
        const selected=plannerState.talents.coreSelections?.[`${tree}:${threshold}`];
        if(selected)index.add("Talents",`${tree} · ${selected}`,[selected,...tooltipSearchLines(plannerTooltipContent(searchProxy({coreSlot:String(threshold)},"core-talent")))],target(`talent-core:${tree}:${threshold}`,`#core-talents .core-talent[data-core-slot="${threshold}"]`));
      }
      for(const node of talentDisplayNodes(panel)){
        const coordinate=node.coordinate.join(",");
        if(!(talentRanks.get(`${tree}:${coordinate}`)>0)||coordinate===prismCoordinate)continue;
        const title=node.placeholder||nodeTitle(node)==="Talent node"?`${titleCase(node.type||"micro")} talent`:nodeTitle(node);
        index.add("Talents",name(`${tree} · ${title}`),tooltipSearchLines(plannerTooltipContent(searchProxy({coordinate},"talent-node"))),target(`talent:${tree}:${coordinate}`,`#talent-stage .talent-node[data-coordinate="${coordinate}"]:not(.installed-prism-node)`));
      }
    }
  }finally{activeTalentPanel=saved;}
}
function searchSlates(index){
  const name=searchLocationNamer();
  for(const slate of slatesForBoard()){
    const placed=equippedSlateIds.has(slate.id)&&Boolean(slatePlacements[slate.id]), parked=Boolean(parkedSlates[slate.id])&&!equippedSlateIds.has(slate.id);
    index.add("Slates",name(`${placed?"Slate":"Slate inventory"} · ${slate.name}`),[slate.name,...tooltipSearchLines(slateTooltipContent(searchProxy({slateId:slate.id},"slate-piece")))],{key:`slate:${slate.id}`,view:"talents",slates:true,selector:placed||parked?`#slate-board .slate-piece[data-slate-id="${cssValue(slate.id)}"]`:null,fallback:"#slate-board"});
  }
}
// The pact tooltips read the rendered spirit cards (a node's spirit, its allocation), so this one reads the Build view's DOM.
function searchPacts(index){
  const root=$("#pactspirits");
  if(!root)return;
  if(plannerSectionsStale)renderPacts();
  for(const slot of root.querySelectorAll(".pact-slot")){
    const spirit=slot.querySelector("[data-pactspirit-name]");
    if(!spirit)continue;
    const spiritName=spirit.dataset.pactspiritName, name=searchLocationNamer();
    index.add("Pacts",`Pactspirit · ${spiritName}`,[spiritName,...tooltipSearchLines(plannerTooltipContent(spirit))],{key:`pact:${spiritName}`,view:"talents",selector:`#pactspirits [data-pactspirit-name="${cssValue(spiritName)}"]`,fallback:"#pactspirits"});
    for(const node of slot.querySelectorAll("[data-pact-node-tooltip]")){
      if(plannerState.pacts.kismetSlotMode&&!node.classList.contains("allocated")&&!node.classList.contains("has-kismet"))continue;
      const lines=tooltipSearchLines(plannerTooltipContent(node)).filter(Boolean);
      if(!lines.length)continue;
      const attribute=node.dataset.kismetNode?`[data-kismet-node="${cssValue(node.dataset.kismetNode)}"]`:node.dataset.pactNodeAllocate?`[data-pact-node-allocate="${cssValue(node.dataset.pactNodeAllocate)}"]`:"";
      const selector=attribute?`#pactspirits ${attribute}`:domPathSelector(node,root,"#pactspirits");
      index.add("Pacts",name(`${spiritName} · ${lines[0]}`),lines,{key:`pact-node:${selector}`,view:"talents",selector,fallback:"#pactspirits"});
    }
  }
  const summary=$("#pact-kismet-summary");
  if(summary)for(const row of domSearchRows(summary))index.add("Pacts","Pact summary",row.text,{key:`pact-summary:${row.path.join(".")}`,view:"talents",container:"#pact-kismet-summary",path:row.path,verify:row.label,fallback:"#pact-kismet-summary"});
}
function searchHero(index){
  const hero=heroById(plannerState.hero.selectedHeroId);
  if(!hero)return;
  const area="Memories & Hero", target=(key,selector,detail="traits")=>({key,view:"talents",heroTab:"hero",heroDetail:detail,selector,fallback:".planner-hero-panel"});
  index.add(area,`Hero · ${hero.name}`,[hero.name,hero.trait],{key:"hero",view:"talents",heroTab:"hero",selector:"#hero-panel-hero .hero-showcase",fallback:".planner-hero-panel"});
  for(const {name,levelKey} of pickedHeroTraits(hero)){
    const proxy=searchProxy({heroTraitTooltip:name,heroTraitLevelKey:levelKey},"hero-choice"); proxy.setAttribute("aria-pressed","true");
    index.add(area,`Hero trait · ${name}`,[name,...tooltipSearchLines(plannerTooltipContent(proxy))],target(`hero-trait:${name}`,`#hero-trait-tree [data-hero-trait-tooltip="${cssValue(name)}"][aria-pressed="true"]`));
  }
  const equipped=new Set(), memoryName=(memory)=>memory?.name||memory?.type||"Hero memory";
  const slots=[...(equippedBaseTraitSlot(plannerState.hero)?[["base","Base trait memory"]]:[]),...TREE_ROW_LEVELS.map((level)=>[heroMemoryTierKey(hero,level),`Lv${level} memory`])];
  for(const [tier,label] of slots){
    const id=tier==="base"?plannerState.hero.baseTraitMemoryId:plannerState.hero.equippedMemoryIds?.[tier], memory=(plannerState.hero.memoryInventory||[]).find((item)=>item.id===id), legacy=tier==="base"?"":plannerState.hero.memories?.[tier]||"";
    if(!memory&&!legacy)continue;
    if(memory)equipped.add(memory.id);
    index.add(area,`${label} · ${memory?memoryName(memory):legacy}`,[memory?memoryName(memory):legacy,...(memory?tooltipSearchLines(heroMemoryTooltipContent(searchProxy({memoryTier:tier},"hero-memory-socket filled"))):[])],target(`memory:${tier}`,`#hero-trait-tree .hero-memory-socket[data-memory-tier="${cssValue(tier)}"]`));
  }
  const name=searchLocationNamer();
  for(const memory of plannerState.hero.memoryInventory||[])if(!equipped.has(memory.id))index.add(area,name(`Memory inventory · ${memoryName(memory)}`),[memoryName(memory),...tooltipSearchLines(heroMemoryTooltipContent(searchProxy({memoryInventoryId:memory.id},"hero-memory-item")))],{key:`memory-item:${memory.id}`,view:"talents",heroTab:"hero",selector:null,fallback:".planner-hero-panel"});
  const traitSupport=heroTraitSupportConfig[hero.id]?plannerState.hero.heroTraitSupports?.[hero.id]:"";
  if(traitSupport)index.add(area,`${heroTraitSupportConfig[hero.id].skill} support · ${traitSupport}`,[traitSupport,...tooltipSearchLines(skillTooltipContent(searchProxy({supportTooltip:traitSupport,heroTraitSupportId:hero.id})))],target("hero-trait-support",`#hero-trait-tree [data-hero-trait-support-id="${cssValue(hero.id)}"]`));
  if(hero.id==="carino-ranger-of-glory")(plannerState.hero.carinoSpecialAmmoSupports||[]).slice(0,3).forEach((support,slot)=>{ if(support)index.add(area,`Special Ammo ${slot+1} · ${support}`,[support,...tooltipSearchLines(skillTooltipContent(searchProxy({supportTooltip:support,parentSkill:"Special Ammo",carinoSupportSlot:String(slot)})))],target(`carino-ammo:${slot}`,`#hero-trait-tree [data-carino-support-slot="${slot}"]`)); });
  if(hero.id==="sage-licorice-note")for(const [kind,scent] of Object.entries(plannerState.hero.sageScent||{}))if(scent&&(!kind.startsWith("special")||sageTinctureBlendSelected()))index.add(area,`Scent Bottle · ${scent}`,[scent,...tooltipSearchLines(sageScentTooltipContent(searchProxy({sageScentTooltip:kind})))],target(`sage-scent:${kind}`,`#hero-trait-tree [data-sage-scent-tooltip="${cssValue(kind)}"]`,"scent"));
}
function searchSkills(index){
  const setups=currentEditedSetups();
  for(const tab of ["skills","auras"])skillBoardRows(setups,plannerState.skills.boardSlots,tab,{traitGrants:true}).forEach((setup,row)=>{
    if(!setup)return;
    const location=`${tab==="auras"?"Aura":"Active"} ${row+1} · ${setup.name}`, rowSelector=`#skill-groups .catalogue-skill-row[data-skill-board-row="${row}"]`;
    const target={key:`skill:${tab}:${row}`,view:"talents",skillTab:tab,selector:rowSelector,verify:setup.name,fallback:".catalogue-skill-panel"};
    index.add("Skills",location,[setup.name,...tooltipSearchLines(skillTooltipContent(searchProxy({skillTooltip:setup.name})))],target);
    for(const support of supportSlotsForSetup(setup,plannerState.skills.supportOrder?.[setupStateKey(setup)],{traitGrants:true}).filter(Boolean))
      index.add("Skills",`${location} · ${support.name}`,[support.name,...tooltipSearchLines(skillTooltipContent(searchProxy({supportTooltip:support.name,parentSkill:setup.name})))],{...target,key:`support:${tab}:${row}:${support.name}`,selector:`${rowSelector} .skill-support-socket[data-support-tooltip="${cssValue(support.name)}"]`,verify:null});
  });
}
// The FOLLOWER tab renders only while it is open: its markup is read from a <template> (inert, nothing loads).
function searchFollower(index){
  const planner=currentPlanner(), template=document.createElement("template");
  template.innerHTML=followerPanelMarkup({state:plannerState,planner,artwork});
  for(const element of template.content.querySelectorAll("[data-follower-tooltip]")){
    const id=element.dataset.followerTooltip, lines=htmlToSearchLines(followerTooltipHtml(id,{state:plannerState,planner,rarityId:element.dataset.followerTooltipRarity||null})||"");
    index.add("Follower",`Follower · ${lines[0]||id}`,[...domSearchRows(element).map((row)=>row.text),...lines],{key:`follower:${id}`,view:"talents",heroTab:"follower",selector:`#follower-panel [data-follower-tooltip="${cssValue(id)}"]`,fallback:".planner-hero-panel"});
  }
  for(const element of template.content.querySelectorAll("[data-follower-skill-tooltip]")){
    const skill=element.dataset.followerSkillTooltip;
    index.add("Follower",`Follower skill · ${skill}`,[...domSearchRows(element).map((row)=>row.text),...htmlToSearchLines(followerSkillTooltipHtml(skill,{state:plannerState,planner})||"")],{key:`follower-skill:${skill}`,view:"talents",heroTab:"follower",selector:`#follower-panel [data-follower-skill-tooltip="${cssValue(skill)}"]`,fallback:".planner-hero-panel"});
  }
}
// Config with every section open (collapsed sections included). Manual mode needs the automatic-mode probe: the one of the
// last Config render when the build is unchanged, else the rendered card as it is.
function searchConfiguration(index){
  const planner=currentPlanner(), manual=plannerState.combat.conditionMode==="manual", probe=manual?peekConditionProbe():null;
  let root=null;
  if(manual&&!probe){ if($("#combat-conditions").children.length)root=$("#combat-conditions"); }
  else{ const template=document.createElement("template"); template.innerHTML=configurationPanelMarkup({planner,combat:plannerState.combat,probe,activeNames:currentSkillActivation().activeNames,open:{scenario:true,choices:true,manual:true,assumptions:true,timing:true,advanced:true},format}); root=template.content; }
  if(!root)return;
  for(const row of domSearchRows(root)){
    const section=row.element.closest?.("[data-config-section]"), title=normalizeSearchText(section?.querySelector(".stat-section-title")?.textContent||"Configuration");
    index.add("Config",`Config · ${title}`,row.text,{key:`config:${row.path.join(".")}`,view:"configuration",container:"#combat-conditions",path:row.path,verify:row.label,configSection:section?.dataset.configSection||null,fallback:"#combat-conditions"});
  }
}
function statRowHeading(element){
  const summary=element.closest?.("details")?.querySelector(":scope > summary");
  // A row inside a stat row's drill-down is named by that row's label ("Max Life"), not its label and value run together.
  const title=summary?(summary.querySelector(".stat-section-title")||summary.querySelector(".stat-row-label")||summary).textContent:element.closest?.("section")?.querySelector("h2,h3")?.firstChild?.textContent;
  return normalizeSearchText(title||"");
}
// The stat sheet for the selected skill and every damage path view, as the Stats tab renders them. The damage path uses the
// planner's own theoretical figures at the Stats tab's 30% Fire Resistance; another setting reads the rendered page instead.
function searchStats(index){
  const planner=currentPlanner(), sheet=document.createElement("template");
  plannerSearchBaselineEquipment||=calculateEquipmentCandidate(selenaScorchingBeamGearSs13.items, {}, selenaScorchingBeamObservedSnapshots[0]);
  sheet.innerHTML=renderStatSheet(planner,selectedStatSheetSkill,characterResources(planner,plannerSearchBaselineEquipment),format,escapeHtml);
  // statTab: the stat category tab (Offense, Defense, …) that holds the row; the others are hidden.
  for(const row of domSearchRows(sheet.content)){ const heading=statRowHeading(row.element); index.add("Stats & Damage",heading?`Stats · ${heading}`:"Stats",row.text,{key:`stats:${row.path.join(".")}`,view:"character",statsPanel:"sheet",statTab:row.element.closest?.("[data-stat-tabpanel]")?.dataset.statTabpanel||null,container:"#stat-sheet",path:row.path,verify:row.label,fallback:"#stat-sheet"}); }
  let root=null;
  if(Number(plannerState.combat.targetFireResistancePercent)===30){ const template=document.createElement("template"); template.innerHTML=damagePathControlsMarkup()+damageBucketDiagram(planner.theoretical,planner); root=template.content; }
  else if($("#damage-path").children.length)root=$("#damage-path");
  if(!root)return;
  for(const row of domSearchRows(root)){
    const path=row.element.closest?.("[data-damage-path-view]")?.dataset.damagePathView||null, tab=path?root.querySelector(`[data-damage-path-tab="${cssValue(path)}"]`):null;
    index.add("Stats & Damage",`Damage path${tab?` · ${normalizeSearchText(tab.firstChild?.textContent||path)}`:""}`,row.text,{key:`damage:${row.path.join(".")}`,view:"character",statsPanel:"damage-path",damagePath:path,container:"#damage-path",path:row.path,verify:row.label,fallback:"#damage-path"});
  }
}
// The Builds page: every saved build of the library as its card and details show it (read only; opening a result shows the
// card and never loads the build).
function searchBuilds(index){
  const library=loadBuildLibrary(), name=searchLocationNamer();
  for(const entry of library.builds){
    const hero=heroById(entry.state?.hero?.selectedHeroId);
    index.add("Builds",name(`Build · ${entry.name}`),buildCardSearchLines(entry,{hero,active:entry.id===library.activeBuildId,updated:new Date(entry.updatedAt).toLocaleDateString()}),{key:`build:${entry.id}`,view:"builds",selector:`#build-list .build-list-card[data-build-card="${cssValue(entry.id)}"]`,fallback:"#build-list"});
  }
}
// Only the current page's areas are built (areasForPage): the search never finds what another page holds.
const PLANNER_SEARCH_COLLECTORS={"Gear":searchGear,"Inventory":searchInventory,"Talents":searchTalents,"Slates":searchSlates,"Pacts":searchPacts,"Memories & Hero":searchHero,"Skills":searchSkills,"Follower":searchFollower,"Config":searchConfiguration,"Stats & Damage":searchStats,"Builds":searchBuilds};
function buildPlannerSearchIndex(){
  const index=createSearchIndex(), previousPass=renderPassPlanner, areas=areasForPage(activeWorkspaceView);
  if(!areas.length)return index;
  try{
    renderPassPlanner=previousPass||currentPlanner();
    // In Chinese the index holds the shown (translated) text and, from a second pass with game text in English, the English
    // names and lines, so a search finds either (src/i18n.js withEnglishGameText).
    const collectAll=(target)=>{ for(const collect of areas.map((area)=>PLANNER_SEARCH_COLLECTORS[area])){
      try{ collect(target); }catch(error){ console.error("Planner search could not read part of the build", error); }
    } };
    if(currentLanguage()==="en") collectAll(index);
    else {
      const shown={...index,add:(area,location,lines,target)=>index.add(area,tParts(location),lines,target)};
      collectAll(shown);
      withEnglishGameText(()=>collectAll(shown));
    }
  }catch(error){ console.error("Planner search could not read the build", error); }
  finally{ renderPassPlanner=previousPass; }
  return index;
}
function resolvePlannerSearchTarget(target){
  if(!target)return null;
  if(target.talentPanel&&target.talentPanel!==activeTalentPanel)return null;
  if(target.skillTab&&target.skillTab!==activeSkillBoardTab)return null;
  const element=target.selector?document.querySelector(target.selector):target.container&&target.path?elementAtPath($(target.container),target.path):null;
  if(!element)return null;
  // A rendered-panel row (path) is checked by its own row text: a row nested in it (a "?" help button) is not part of it.
  const shown=target.path?elementRowLabel(element):`${element.textContent} ${element.getAttribute("aria-label")||""}`;
  if(target.verify&&!squashText(shown).includes(squashText(target.verify).slice(0,24)))return null;
  return element;
}
function applyPlannerSearchGlows(){
  const wanted=new Set();
  for(const target of plannerSearchGlowTargets.values()){ const element=resolvePlannerSearchTarget(target); if(element)wanted.add(element); }
  for(const element of document.querySelectorAll(".planner-search-match"))if(!wanted.has(element))element.classList.remove("planner-search-match");
  for(const element of wanted)element.classList.add("planner-search-match");
}
// The glow follows the planner's renders and tab switches: any re-render inside <main> re-applies it from the last match
// (the observer runs once the render has finished; a class change is no childList change, so it does not re-trigger itself);
// the index is not rebuilt.
function setPlannerSearchGlows(search){
  plannerSearchGlowTargets=search?.total?searchTargetsByKey(search):new Map();
  if(plannerSearchGlowTargets.size){
    plannerSearchGlowObserver||=new MutationObserver(applyPlannerSearchGlows);
    plannerSearchGlowObserver.observe(document.querySelector("main"),{childList:true,subtree:true});
  }else plannerSearchGlowObserver?.disconnect();
  applyPlannerSearchGlows();
  updatePlannerSearchChip();
}
function updatePlannerSearchChip(){
  const show=!plannerSearchDialog.open&&Boolean(plannerSearchResult?.total);
  plannerSearchChip.hidden=!show;
  if(show){ const label=plannerSearchChip.querySelector("[data-planner-search-reopen]"); label.textContent=highlightChipLabel(plannerSearchQuery); label.title=`Search this build for "${normalizeSearchText(plannerSearchQuery)}"`; }
}
function setPlannerSearchActive(position,{scroll=true}={}){
  const buttons=[...plannerSearchList.querySelectorAll("[data-planner-search-result]")];
  plannerSearchActive=buttons.length?Math.max(0,Math.min(buttons.length-1,position)):-1;
  buttons.forEach((button,index)=>{ const active=index===plannerSearchActive; button.classList.toggle("active",active); button.setAttribute("aria-selected",String(active)); });
  const current=buttons[plannerSearchActive];
  if(current){ plannerSearchInput.setAttribute("aria-activedescendant",current.id); if(scroll)current.scrollIntoView({block:"nearest"}); }
  else plannerSearchInput.removeAttribute("aria-activedescendant");
}
function renderPlannerSearchResults(){
  // Nothing to search: a page without search areas, or the Builds page with an empty library.
  if(!areasForPage(activeWorkspaceView).length||(activeWorkspaceView==="builds"&&!plannerSearchIndex?.entries.length)){ $("#planner-search-count").textContent=""; plannerSearchList.innerHTML='<p class="planner-search-note">Nothing to search on this page</p>'; setPlannerSearchActive(-1,{scroll:false}); return; }
  $("#planner-search-count").textContent=searchCountLabel(plannerSearchResult);
  let position=0;
  plannerSearchList.innerHTML=plannerSearchResult?plannerSearchResult.groups.map((group)=>`<section class="planner-search-group" role="group" aria-label="${escapeHtml(group.area)}"><h3>${escapeHtml(group.area)}</h3>${group.results.map((result)=>{ const index=position++; return `<button type="button" role="option" id="planner-search-result-${index}" class="planner-search-result" aria-selected="false" tabindex="-1" data-planner-search-result="${index}"><small>${escapeHtml(result.entry.location)}</small><span>${highlightSearchText(result.entry.text,result.ranges)}</span></button>`; }).join("")}</section>`).join("")+(plannerSearchResult.truncated?`<p class="planner-search-note">Showing first ${PLANNER_SEARCH_LIMIT}</p>`:""):"";
  setPlannerSearchActive(plannerSearchResult?.shown?0:-1,{scroll:false});
  plannerSearchList.scrollTop=0;
}
function runPlannerSearch(){
  clearTimeout(plannerSearchTimer); plannerSearchTimer=0;
  plannerSearchQuery=plannerSearchInput.value;
  plannerSearchResult=normalizeSearchText(plannerSearchQuery).length>=PLANNER_SEARCH_MIN_LENGTH?searchPlannerIndex(plannerSearchIndex||createSearchIndex(),plannerSearchQuery):null;
  renderPlannerSearchResults();
  setPlannerSearchGlows(plannerSearchResult);
}
// The panel is docked below the header (non-modal: the page stays visible, scrollable and clickable while it is open).
function placePlannerSearch(){
  const header=document.querySelector(".site-header")?.getBoundingClientRect();
  plannerSearchDialog.style.setProperty("--planner-search-top",`${Math.max(0,Math.round(toPagePx(header?.bottom||0)))+8}px`);
}
function openPlannerSearch(){
  hidePlannerTooltip();
  plannerSearchIndex=buildPlannerSearchIndex();
  plannerSearchInput.value=plannerSearchQuery;
  plannerSearchRevealedKey="";
  placePlannerSearch();
  if(!plannerSearchDialog.open)plannerSearchDialog.show();
  runPlannerSearch();
  plannerSearchInput.focus(); plannerSearchInput.select();
  updatePlannerSearchChip();
}
// The page changed with a query up: the index, results, glows and chip follow the new page's matches.
function refreshPlannerSearchForPage(){
  plannerSearchIndex=buildPlannerSearchIndex();
  plannerSearchInput.value=plannerSearchQuery;
  runPlannerSearch();
  updatePlannerSearchChip();
}
function closePlannerSearch(){
  clearTimeout(plannerSearchFollowTimer); plannerSearchFollowTimer=0;
  if(plannerSearchTimer)runPlannerSearch();
  if(plannerSearchDialog.open)plannerSearchDialog.close();
  updatePlannerSearchChip();
}
function clearPlannerSearch(){
  plannerSearchInput.value=""; plannerSearchQuery="";
  runPlannerSearch();
}
function flashPlannerSearchTarget(element){
  element.classList.remove("planner-search-flash"); void element.offsetWidth; element.classList.add("planner-search-flash");
  clearTimeout(element.plannerSearchFlashTimer); element.plannerSearchFlashTimer=setTimeout(()=>element.classList.remove("planner-search-flash"),2000);
}
// Shows a result (always on the current page; the page never switches, no editor opens, the build is unchanged): the
// sub-panel that holds it (switched as clicking its tab does), then its element scrolled to the centre, below the search
// panel when the open panel would cover it, and flashed; a collapsed section around it opens. Without a precise element,
// the section flashes.
function showPlannerSearchTarget(target){
  const view=target.view||"talents";
  if(view==="talents"){
    if(target.slates&&!talentSlateMode){ setTalentSlateMode(true); renderTalents(); renderSlates(); saveWorkspaceLocation(); }
    if(target.talentPanel&&(talentSlateMode||activeTalentPanel!==target.talentPanel)){ pendingPrismPlacement=null; setTalentSlateMode(false); const slot=plannerState.talents.selectedTrees.indexOf(target.talentPanel); if(slot>=0)activeTalentSlot=slot; activeTalentPanel=target.talentPanel; renderTalents(); saveWorkspaceLocation(); }
    if(target.skillTab&&target.skillTab!==activeSkillBoardTab){ activeSkillBoardTab=target.skillTab; document.querySelectorAll("[data-skill-board-tab]").forEach((button)=>button.classList.toggle("active",button.dataset.skillBoardTab===activeSkillBoardTab)); renderSkills(); }
    if(target.heroTab&&(target.heroTab==="follower")===$("#follower-panel").hidden){ writeHeroPanelTab(activeBuildViewId(),target.heroTab); renderHeroPanel(); }
    if(target.heroDetail&&target.heroDetail!==activeHeroDetailTab&&!$("#hero-detail-tabs").hidden){ activeHeroDetailTab=target.heroDetail; renderHeroTraitTree(); }
  }else if(view==="character"){
    if(target.statsPanel&&target.statsPanel!==activeStatsPanel)selectStatsPanel(target.statsPanel);
    // The stat sheet's category tab (Offense, Defense, …): a row in another category is hidden until its tab is shown.
    const statPanel=target.statTab?$("#stat-sheet .stat-panel"):null;
    if(statPanel&&!statPanel.querySelector(`[data-stat-tab="${cssValue(target.statTab)}"].active`))selectStatTab(statPanel,target.statTab);
    if(target.damagePath&&target.damagePath!==selectedDamagePath)selectDamagePathTab(target.damagePath);
  }
  // After the views above have rendered (a timer, not a frame: frames pause while the page is hidden); a newer reveal
  // replaces a pending one.
  clearTimeout(plannerSearchScrollTimer);
  plannerSearchScrollTimer=setTimeout(()=>{
    plannerSearchScrollTimer=0;
    let element=resolvePlannerSearchTarget(target);
    if(element)for(let details=element.closest("details:not([open])");details;details=details.parentElement?.closest("details:not([open])")){
      details.open=true;
      const key=details.dataset.configSection;
      if(key==="assumptions")bestCaseAssumptionsOpen=true; else if(key)configSectionOpen[key]=true;
    }
    element||=document.querySelector(target.fallback)||document.querySelector(`#${view}-view`);
    if(!element)return;
    const sectionPanel=element.closest("[data-section-panel]");
    if(sectionPanel?.hidden){ activateSectionTab(sectionPanel.dataset.sectionPanel,{scroll:false}); element=resolvePlannerSearchTarget(target)||document.querySelector(target.fallback)||document.querySelector(`#${view}-view`); if(!element)return; }
    element.scrollIntoView({block:"center",behavior:"auto"});
    const clear=plannerSearchDialog.open?scrollClearOfPanel(element.getBoundingClientRect(),plannerSearchDialog.getBoundingClientRect()):0;
    if(clear)window.scrollBy({top:clear,behavior:"auto"});
    flashPlannerSearchTarget(element);
  },0);
}
function openPlannerSearchResult(position){
  const result=flatSearchResults(plannerSearchResult)[position];
  if(!result)return;
  closePlannerSearch();
  plannerSearchRevealedKey=searchResultKey(result);
  showPlannerSearchTarget(result.entry.target||{});
}
// Live follow while the panel is open: the active result is shown once typing has settled and on ↑ / ↓ (the focus stays
// in the field); a result already shown is not shown again while the query changes around it.
function followPlannerSearch(position){
  const result=flatSearchResults(plannerSearchResult)[position];
  if(!result||!plannerSearchDialog.open)return;
  const key=searchResultKey(result);
  if(key===plannerSearchRevealedKey)return;
  plannerSearchRevealedKey=key;
  showPlannerSearchTarget(result.entry.target||{});
}
function settlePlannerSearch(){
  plannerSearchFollowTimer=0;
  if(plannerSearchTimer)runPlannerSearch();
  followPlannerSearch(plannerSearchActive);
}
plannerSearchInput.addEventListener("input",()=>{
  clearTimeout(plannerSearchTimer); plannerSearchTimer=setTimeout(runPlannerSearch,PLANNER_SEARCH_DEBOUNCE_MS);
  clearTimeout(plannerSearchFollowTimer); plannerSearchFollowTimer=setTimeout(settlePlannerSearch,PLANNER_SEARCH_FOLLOW_MS);
});
plannerSearchInput.addEventListener("keydown",(event)=>{
  // The planner's own keyboard shortcuts stay out of the search field.
  event.stopPropagation();
  if(event.key==="ArrowDown"||event.key==="ArrowUp"){
    event.preventDefault(); clearTimeout(plannerSearchFollowTimer); plannerSearchFollowTimer=0; if(plannerSearchTimer)runPlannerSearch();
    const count=flatSearchResults(plannerSearchResult).length;
    if(count){ setPlannerSearchActive(plannerSearchActive<0?0:(plannerSearchActive+(event.key==="ArrowDown"?1:count-1))%count); followPlannerSearch(plannerSearchActive); }
  }
  else if(event.key==="Enter"){ event.preventDefault(); if(plannerSearchTimer)runPlannerSearch(); openPlannerSearchResult(plannerSearchActive); }
});
plannerSearchDialog.addEventListener("keydown",(event)=>{
  if(event.key==="Escape"){ event.preventDefault(); event.stopPropagation(); closePlannerSearch(); return; }
  if(event.key!=="Tab")return;
  // Tab stays inside the panel: the field and the close button (results are reached with ↑ / ↓).
  event.preventDefault();
  const stops=[plannerSearchInput,plannerSearchDialog.querySelector("[data-planner-search-close]")];
  stops[(stops.indexOf(document.activeElement)+1)%stops.length].focus();
},true);
plannerSearchDialog.addEventListener("cancel",(event)=>{ event.preventDefault(); closePlannerSearch(); });
// A click on the page leaves the panel open (it is non-modal); the close button, Esc or opening a result close it.
plannerSearchDialog.addEventListener("click",(event)=>{
  if(event.target.closest("[data-planner-search-close]")){ closePlannerSearch(); return; }
  const result=event.target.closest("[data-planner-search-result]");
  if(result)openPlannerSearchResult(Number(result.dataset.plannerSearchResult));
});
plannerSearchList.addEventListener("pointermove",(event)=>{ const result=event.target.closest("[data-planner-search-result]"); if(result&&Number(result.dataset.plannerSearchResult)!==plannerSearchActive)setPlannerSearchActive(Number(result.dataset.plannerSearchResult),{scroll:false}); });
plannerSearchChip.addEventListener("click",(event)=>{
  if(event.target.closest("[data-planner-search-clear]"))clearPlannerSearch();
  else if(event.target.closest("[data-planner-search-reopen]"))openPlannerSearch();
});
// Over a modal editor the docked panel would sit inert behind it: Ctrl+F is left to the browser there.
const modalDialogOpen=()=>Boolean(document.querySelector("dialog:modal"));
window.addEventListener("keydown",(event)=>{
  const action=plannerSearchShortcut(event,{inputFocused:plannerSearchDialog.open&&document.activeElement===plannerSearchInput});
  if(!action)return;
  if(action==="native"){ event.stopImmediatePropagation(); return; }
  if(modalDialogOpen())return;
  event.preventDefault(); event.stopImmediatePropagation();
  openPlannerSearch();
},true);
// Esc also closes the panel with the focus on the page, unless the page used the key or a modal editor is open.
document.addEventListener("keydown",(event)=>{ if(event.key==="Escape"&&plannerSearchDialog.open&&!event.defaultPrevented&&!modalDialogOpen())closePlannerSearch(); });
window.addEventListener("resize",()=>{ if(plannerSearchDialog.open)placePlannerSearch(); });

const restoredWorkspaceLocation=readWorkspaceLocation();
if(restoredWorkspaceLocation){
  activeStatsPanel = ["sheet", "damage-path"].includes(restoredWorkspaceLocation.statsPanel) ? restoredWorkspaceLocation.statsPanel : "sheet";
  selectedDamagePath = /^(hit|ignite|reaping|combined|hit:[\w:-]+|ailment:[\w:-]+)$/.test(restoredWorkspaceLocation.damagePath || "") ? restoredWorkspaceLocation.damagePath : "hit";
  if (typeof restoredWorkspaceLocation.statSheetSkill === "string") selectedStatSheetSkill = restoredWorkspaceLocation.statSheetSkill;
  const slot=plannerState.talents.selectedTrees.indexOf(restoredWorkspaceLocation.panel);
  if(slot>=0){activeTalentSlot=slot;activeTalentPanel=restoredWorkspaceLocation.panel;}
  talentSlateMode=restoredWorkspaceLocation.view==="slates";
}
function updateRangeFill(range){
  const min=range.min===""?0:Number(range.min),max=range.max===""?100:Number(range.max),value=Number(range.value);
  const percent=max>min?Math.max(0,Math.min(100,(value-min)/(max-min)*100)):0;
  range.style.setProperty("--range-fill",`${percent}%`);
}
const refreshRangeFills=()=>document.querySelectorAll('input[type="range"]').forEach(updateRangeFill);
let rangeFillRefreshPending=false;
const scheduleRangeFillRefresh=()=>{
  if(rangeFillRefreshPending)return;
  rangeFillRefreshPending=true;
  requestAnimationFrame(()=>{rangeFillRefreshPending=false;refreshRangeFills();});
};
new MutationObserver((mutations)=>{
  if(mutations.some(({addedNodes})=>[...addedNodes].some((node)=>node.nodeType===1&&(node.matches?.('input[type="range"]')||node.querySelector?.('input[type="range"]')))))scheduleRangeFillRefresh();
}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("input",scheduleRangeFillRefresh);
document.addEventListener("change",scheduleRangeFillRefresh);
new ResizeObserver(centerSlateGridInPanel).observe($(".slate-board-panel"));
function restoreSummaryText({added,renamed,unchanged,skipped,saved}){
  const parts=[`Restored ${added} build${added===1?"":"s"}`];
  if(renamed)parts.push(`${renamed} renamed (same id already in library)`);
  if(unchanged)parts.push(`${unchanged} already in library`);
  if(skipped)parts.push(`${skipped} skipped (invalid)`);
  if(added&&!saved)parts.push("not saved: browser storage is full");
  return parts.join(" · ");
}
$("#restore-builds-file").addEventListener("change",async(event)=>{
  const file=event.target.files?.[0];
  event.target.value="";
  if(!file)return;
  let backup;
  try{backup=JSON.parse(await file.text());}catch{showToast("That file is not a valid backup (not JSON)");return;}
  try{persistPlannerState();const summary=restoreBuildsFromBackup(backup);renderBuilds();updateStorageStatus();showToast(restoreSummaryText(summary));}
  catch(error){showToast(error?.message||"That backup could not be restored");}
});
// Stored data that could not be loaded is kept unchanged (planner-state.js); say so and offer a backup.
function renderLibraryNotice(){
  document.querySelector(".library-notice")?.remove();
  let issues;try{issues=libraryLoadIssues();}catch{return;}
  const backupButton='<button class="button button-secondary" type="button" data-backup-builds>Download backup</button>';
  let html="";
  if(issues.unreadable)html=`<span>Your saved builds couldn't be read. They are kept unchanged in this browser, and nothing is saved until you choose.</span><span class="library-notice-actions">${backupButton}<button class="button" type="button" data-start-new-library>${t("Start a new library (your unreadable data stays backed up)")}</button></span>`;
  else if(issues.quarantinedBuilds.length){const count=issues.quarantinedBuilds.length;html=`<span>${count} build${count===1?"":"s"} couldn't be loaded and ${count===1?"is":"are"} kept unchanged: ${issues.quarantinedBuilds.map((entry)=>escapeHtml(entry.name)).join(", ")}.</span><span class="library-notice-actions">${backupButton}</span>`;}
  if(html)document.querySelector("main")?.insertAdjacentHTML("afterbegin",`<div class="notice library-notice" role="status">${html}</div>`);
}
renderLibraryNotice();
// Once when the planner opens a build: unequip the selected hero's mismatched Lunar Phase memories, saved like a user action.
{const lunarToast=unequipMismatchedLunarMemories();if(lunarToast){persistPlannerState();showLunarToastLater(lunarToast);}}
if(calculationsPaused)$("#builds-view").insertAdjacentHTML("afterbegin",'<div class="notice safe-mode-banner" role="status"><strong>Safe mode: calculations paused</strong><button class="button" type="button" data-resume-calculations>Resume calculations</button></div>');
renderCandidateViews();
scheduleRangeFillRefresh();
updateStorageStatus();
// Builds a failed save had kept aside (planner-state.js recoverUnsavedCopies) were put back when the planner opened.
{const recovered=takeRecoveredUnsavedBuilds();if(recovered)showToast(`Unsaved changes restored · ${toastText(recovered.names.join(", "))}${recovered.saved?"":" · still not saved: download a backup"}`);}
const restoredView=["talents","slates","skills","equipment","pacts","builds","character","configuration"].includes(restoredWorkspaceLocation?.view)?restoredWorkspaceLocation.view:"talents";
runGuardedRender(()=>{ const slates=hashOpensSlates(); activateSectionTab(sectionTabFromHash()||readStoredSectionTab()||VIEW_SECTION_TAB[restoredView]||"talents",{scroll:false,remember:false}); if(slates)openSlatesFromHash(); });
if(restoredView==="slates")activeWorkspaceView="talents";
coalesceRenders=true;
if(restoredWorkspaceLocation&&restoredWorkspaceLocation.view!=="overview"&&Number.isFinite(restoredWorkspaceLocation.scrollY))requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,restoredWorkspaceLocation.scrollY)));
window.addEventListener("pagehide",saveWorkspaceLocation);
// Each tab autosaves synchronously on every edit; this also writes anything
// still unsaved when the tab is hidden, closed or reloaded.
function flushPlannerState(){
  try{const state=capturePlannerState();upgradeExistingCorrodedItems(state);savePlannerState(state);}catch{}
}
window.addEventListener("pagehide",flushPlannerState);
window.addEventListener("beforeunload",flushPlannerState);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushPlannerState();});
// Another tab changed the shared build library. Policy (planner-state.js,
// reconcileExternalLibraryChange): this tab keeps its own build and its own
// in-memory state; only the Build Library list and names refresh. When another
// tab saved a different version of the build open here, a notice offers to
// reload it (never automatic); otherwise this tab's next edit wins. A build
// deleted elsewhere is not recreated: this tab moves to another build.
// A hidden tab keeps its state in sync (cheap) but recalculates and redraws only
// when it becomes visible again, so a save in one tab does not run the
// calculator in every background tab.
let deferredExternalChange=null;
function showExternalChange(change){
  if(change.recalculate)renderCandidateViews();
  if(change.deleted&&!loadBuildLibrary().builds.length)activateWorkspaceView("builds",{scroll:false});
  else if(!change.recalculate&&activeWorkspaceView==="builds")renderBuilds();
  if(change.message)showToast(change.message);
}
function hideOtherTabNotice(){document.getElementById("other-tab-notice")?.remove();}
// Same look as the toast, but it stays (with a Reload action) until used or dismissed.
function showOtherTabNotice(){
  if(document.getElementById("other-tab-notice"))return;
  document.body.insertAdjacentHTML("beforeend",'<div id="other-tab-notice" class="toast toast-action visible" role="status" aria-live="polite"><span>This build was changed in another tab · </span><button type="button" data-reload-other-tab>Reload it</button><button type="button" class="toast-dismiss" data-dismiss-other-tab aria-label="Dismiss">×</button></div>');
  const notice=document.getElementById("other-tab-notice");
  notice.querySelector("[data-reload-other-tab]").addEventListener("click",()=>{
    hideOtherTabNotice();
    applyPlannerState(loadPlannerState());
    pendingCandidateRender=false;
    renderCandidateViews();
    updateStorageStatus();
    showToast("Build reloaded");
  });
  notice.querySelector("[data-dismiss-other-tab]").addEventListener("click",()=>{dismissOpenBuildChange();hideOtherTabNotice();});
}
window.addEventListener("storage",(event)=>{
  if(event.key!==null&&event.key!==plannerLibraryStorageKey)return;
  const result=reconcileExternalLibraryChange(capturePlannerState());
  const hidden=document.visibilityState==="hidden";
  if(result.kind==="deleted"){
    hideOtherTabNotice();
    applyPlannerState(result.state);
    renderLibraryNotice();
    const change={recalculate:true,deleted:true,message:"The open build was deleted in another tab"};
    // applyPlannerState queued a render; a hidden tab skips it until it is shown.
    if(hidden){pendingCandidateRender=false;deferredExternalChange=change;return;}
    deferredExternalChange=null;showExternalChange(change);
    return;
  }
  // "dismissed": the user already closed the notice for this version.
  if(result.kind==="changed")showOtherTabNotice();
  else if(result.kind==="none")hideOtherTabNotice();
  updateStorageStatus();
  renderLibraryNotice();
  if(hidden){if(!deferredExternalChange)deferredExternalChange={recalculate:false,deleted:false,message:""};return;}
  if(activeWorkspaceView==="builds")renderBuilds();
});
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState!=="visible"||!deferredExternalChange)return;
  const change=deferredExternalChange;deferredExternalChange=null;showExternalChange(change);
});
// Affix editor input (user request 2026-11-12; src/affix-editor-input.js). (1) Picking an affix focuses and selects that line's
// first roll number after the pick's re-render. (2) A typed roll outside the line's tier but inside another tier of the same
// affix switches the tier and keeps the value: on change (Enter, Tab, blur) and on input after a 500 ms pause, in place, so the
// focused number keeps its text and caret. While a typed value sits outside the current tier its input event stops here (capture)
// so the editors' own clamps do not rewrite it mid-typing; a value no tier holds falls back to the editor's own clamp on change.
let affixPickFromSearch=false;
function rollRangeIndexOf(input){ const slider=input.closest(".affix-roll-inputs")?.querySelector('input[type="range"]'); return Number(slider?.dataset.rangeIndex||0); }
function clampToRange(range,value){ const low=Math.min(range.min,range.max), high=Math.max(range.min,range.max); return Math.min(high,Math.max(low,Number(value))); }
// The affixRollInputs rows of one line (gear, legendary): new ends and step on each slider / number pair, the edited pair takes
// `value`, the others keep theirs clamped (or take `others[index]`, the typed-roll rule's rolls). rangeIndex null: no pair takes `value`
// (the tier fixes the typed number). False when the tier has another number of ranges (the caller re-renders).
function retargetAffixRollInputs(container,ranges,rangeIndex,value,editedInput,others=null){
  const groups=[...(container?.querySelectorAll(".affix-roll-inputs")||[])]; if(!groups.length||groups.length!==ranges.length)return false;
  let edited=null;
  groups.forEach((group,index)=>{ const range=ranges[index], slider=group.querySelector('input[type="range"]'), number=group.querySelector("[data-affix-roll-number]"); if(!slider)return; const next=index===rangeIndex?Number(value):Number.isFinite(others?.[index])?Number(others[index]):clampToRange(range,slider.value), negativeOnly=range.max<=0;
    for(const input of [slider,number].filter(Boolean)){ input.min=String(range.min); input.max=String(range.max); input.step=String(modifierRollStep(range)); }
    group.classList.toggle("negative-roll",negativeOnly); slider.classList.toggle("negative-roll-range",negativeOnly); if(!negativeOnly)slider.style.removeProperty("--roll-fill");
    slider.value=String(next); if(number&&number!==editedInput&&number.value!==String(next))number.value=String(next); updateNegativeRollVisual(slider); group.parentElement?.querySelector("em")?.replaceChildren(String(next)); if(index===rangeIndex)edited=slider; });
  (edited||(rangeIndex==null?groups[0].querySelector('input[type="range"]'):null))?.dispatchEvent(new Event("input",{bubbles:true}));
  return true;
}
// Two-input roll controls (memory, support affixes): ends on the slider and the number, the slider takes the value.
function retargetRollPair(container,range,value,editedInput){ for(const input of container?.querySelectorAll("input")||[]){ if(input.type!=="range"&&input.type!=="number")continue; input.min=String(range.min); input.max=String(range.max); if(input.type==="range"||input!==editedInput)input.value=String(value); } }
function toggleTierButtons(buttons,isActive){ buttons.forEach((button)=>button.classList.toggle("active",isActive(button))); }
// A re-render replaced the edited number: focus its successor (a number input's caret position cannot be set).
function refocusRollInput(selector){ const next=document.querySelector(selector); if(next&&!next.disabled)next.focus({preventScroll:true}); }
// The Craft dialogs' typed-roll rule (round 3, user request 2026-12-03; src/craft-item-card.js chooseSlottedTier): the current tier when
// it holds the value, else the best tier holding it (all of the line's numbers first), else the nearest tier boundary. Committing only:
// while typing (the 500 ms pause) a value no tier holds is left as typed. The tiers' numbers line up by their place in the line
// (chooseSlottedTier: a tier that fixes a number holds it when it equals it), and apply gets the picked tier's rolls with them.
function chooseCardRoll(state){ return chooseSlottedTier({tiers:state.tiers,currentKey:state.currentKey,value:state.value,rangeIndex:state.rangeIndex,values:state.values}); }
function groupRollValues(root){ return [...(root?.querySelectorAll('.affix-roll-inputs input[type="range"]')||[])].map((slider)=>Number(slider.value)); }
const ROLL_TIER_EDITORS=[
  { // Craft gear and Vorax: a base affix's roll; the same affix's other tiers are other options of its select (a Vorax base affix pool
    // lists each tier), a rare base affix has one, so a typed value outside it clamps.
    selector:"#equipment-crafter-body [data-base-affix-rolls] [data-affix-roll-number]",
    read(input){ const body=$("#equipment-crafter-body"), container=input.closest("[data-base-affix-rolls]"), index=Number(container.dataset.baseAffixRolls), select=body?.querySelector(`[data-craft-base-affix="${index}"]`); if(!select?.value)return null;
      const signature=modifierSignature(select.value), options=[...select.options].filter((option)=>option.value&&modifierSignature(option.value)===signature), rangeIndex=rollRangeIndexOf(input);
      return { currentKey:select.value, rangeIndex, choose:chooseCardRoll, values:groupRollValues(container), tiers:options.map((option,position)=>({key:option.value,rank:Number(option.dataset.tier)||position,ranges:modifierRollRanges(option.value),template:option.value,eligible:true})),
        apply(key,value,picked){ if(select.value!==key){ select.value=key; select.dispatchEvent(new Event("input",{bubbles:true})); } const ranges=modifierRollRanges(key), target=picked&&"rangeIndex" in picked?picked.rangeIndex:rangeIndex, rolls=$(`#equipment-crafter-body [data-base-affix-rolls="${index}"]`); if(select.value===key&&rolls)retargetAffixRollInputs(rolls,ranges,target,value,input.isConnected?input:null,picked?.rangeValues); updateCraftPreview(); } }; } },
  { // Craft gear and Vorax: prefixes and suffixes (the Tier select of craftAffixControl)
    selector:"#equipment-crafter-body [data-craft-affix-rolls] [data-affix-roll-number]",
    read(input){ const body=$("#equipment-crafter-body"), container=input.closest("[data-craft-affix-rolls]"), index=Number(container.dataset.craftAffixRolls), select=body?.querySelector(`[data-craft-affix-tier="${index}"]`), family=select&&craftAffixFamily(body,index); if(!family)return null;
      const choices=eligibleCraftAffixTiers(body,family,select.value), rangeIndex=rollRangeIndexOf(input);
      return { currentKey:select.value, rangeIndex, choose:chooseCardRoll, values:groupRollValues(container), tiers:choices.map((choice)=>({key:choice.tier.tier,ranges:modifierRollRanges(choice.tier.template||""),template:choice.tier.template||"",eligible:choice.allowed})),
        apply(key,value,picked){ const choice=choices.find((entry)=>entry.tier.tier===key); if(!choice)return; select.value=key; const config=body.querySelector(`[data-craft-affix-config="${index}"]`); if(config)config.dataset.tier=key; config?.querySelector("[data-craft-affix-flag]")?.remove(); if(!choice.allowed)container.insertAdjacentHTML("beforebegin",`<small class="affix-level-warning" data-craft-affix-flag="${index}">Kept as saved: ${escapeHtml(choice.flag)}</small>`);
          const ranges=modifierRollRanges(choice.tier.template||""), target=picked&&"rangeIndex" in picked?picked.rangeIndex:rangeIndex, others=picked?.rangeValues; if(!retargetAffixRollInputs(container,ranges,target,value,input,others)){ container.innerHTML=craftAffixRollControls(index,choice.tier); retargetAffixRollInputs(container,ranges,target==null?null:Math.min(target,ranges.length-1),value,null,others); if(!document.activeElement||document.activeElement===document.body)refocusRollInput(`[data-craft-affix-rolls="${index}"] [data-affix-roll-number]`); }
          updateCraftPreview(); } }; } },
  { // Craft Legendary and the inventory item editor: a rolled line's Tier select (legendaryTierControl)
    selector:"#equipment-crafter-body .legendary-mod-control [data-affix-roll-number],#inventory-item-body .legendary-mod-control [data-affix-roll-number]",
    read(input){ const row=input.closest(".legendary-mod-control"), craft=Boolean(input.closest("#equipment-crafter-body")), select=row?.querySelector(craft?"[data-legendary-tier]":"[data-edit-legendary-tier]"); if(!select)return null;
      const index=Number(craft?select.dataset.legendaryTier:select.dataset.editLegendaryTier), editItem=craft?null:inventoryItems().find((entry)=>entry.id===selectedInventoryItemId), source=craft?legendaryGearSs13[selectedLegendaryIndex]:legendaryEditorSource(editItem), tiers=source?legendaryLineTiers(source.id,index):null; if(!tiers)return null;
      const rangeIndex=rollRangeIndexOf(input);
      return { currentKey:select.value, rangeIndex, ...(craft?{choose:chooseCardRoll,values:groupRollValues(row)}:{}), tiers:tiers.map((entry)=>({key:String(entry.tier),ranges:modifierRollRanges(entry.text),template:entry.text,eligible:true})),
        apply(key,value,picked){ select.value=key; if(craft)selectedLegendaryTierChoices.set(index,Number(key)); else { editingTierChoices.set(index,Number(key)); editingLegendaryTexts.delete(index); }
          const template=craft?legendaryModifierTemplate(source,index):editingLegendaryModifierTemplate(source,index), ranges=modifierRollRanges(template), target=picked&&"rangeIndex" in picked?picked.rangeIndex:rangeIndex, others=picked?.rangeValues;
          if(!retargetAffixRollInputs(row,ranges,target,value,input,others)){ if(craft)refreshLegendaryModRow(index); else refreshInventoryModRow(index); const scope=craft?`#equipment-crafter-body [data-toggle-legendary-corrosion="${index}"]`:`#inventory-item-body [data-toggle-edit-corrosion="${index}"]`, next=$(scope)?.closest(".legendary-mod-control"); if(next&&retargetAffixRollInputs(next,ranges,target==null?null:Math.min(target,ranges.length-1),value,null,others))(craft?next.querySelectorAll("[data-affix-roll-number]")[Math.min(Math.max(0,target??0),ranges.length-1)]:next.querySelector("[data-affix-roll-number]"))?.focus({preventScroll:true}); } } }; } },
  { // Hero memory fixed / random affixes (the T buttons of memoryAffixControl)
    selector:'#hero-memory-content input[type="number"][data-memory-field^="fixedRolls."],#hero-memory-content input[type="number"][data-memory-field^="randomRolls."]',
    read(input){ if(!memoryDraft)return null; const [rollGroup,indexText]=input.dataset.memoryField.split("."), index=Number(indexText), group=rollGroup==="fixedRolls"?"fixedAffixes":"randomAffixes", tierGroup=rollGroup==="fixedRolls"?"fixedTiers":"randomTiers", tiers=memoryTierOptions(group,memoryDraft[group][index],memoryDraft[tierGroup][index]);
      return { currentKey:memoryDraft[tierGroup][index], rangeIndex:0, tiers:tiers.map((entry)=>({key:entry.tier,ranges:[memoryRollRange(entry.effect)],eligible:!entry.flag})),
        apply(key,value){ const range=memoryRollRange(tiers.find((entry)=>entry.tier===key)?.effect||""); if(!range)return; memoryDraft[tierGroup][index]=key; memoryDraft[rollGroup][index]=value; const label=input.closest("label"); retargetRollPair(input.closest(".memory-roll-controls"),range,value,input); toggleTierButtons([...(label?.querySelectorAll("[data-memory-tier-choice]")||[])],(button)=>Number(button.dataset.memoryTierChoice.split(".")[2])===key); updateMemoryAffixPreview(group,index); } }; } },
  { // Hero memory revived affix (the T buttons of memoryRevivalControls)
    selector:'#hero-memory-content input[type="number"][data-memory-field="revivedRoll"]',
    read(input){ if(!memoryDraft?.revivedAffix)return null; const tiers=revivedAffixTiers(memoryDraft.revivedAffix);
      return { currentKey:memoryDraft.revivedTier, rangeIndex:0, tiers:tiers.map((entry)=>({key:entry.tier,ranges:[revivedAffixRollRange(entry.effect)],eligible:true})),
        apply(key,value){ const range=revivedAffixRollRange(tiers.find((entry)=>entry.tier===key)?.effect); if(!range)return; memoryDraft.revivedTier=key; memoryDraft.revivedRoll=value; const controls=input.closest(".memory-revived-controls"); retargetRollPair(input.closest(".memory-roll-controls"),range,value,input); toggleTierButtons([...(controls?.querySelectorAll("[data-revived-tier]")||[])],(button)=>Number(button.dataset.revivedTier)===key); const preview=$("#hero-memory-content .memory-revived-effect .memory-revived-name"); if(preview)preview.textContent=revivedAffixForMemoryType(memoryDraft.revivedAffix,memoryDraft.type,memoryDraft.revivedTier,memoryDraft.revivedRoll); } }; } },
  { // Supports with a main affix tier (tierControlHtml): the main affix and an Activation Medium's activation affix
    selector:"#skill-selector-detail [data-special-roll-number],#skill-selector-detail [data-activation-trigger-roll-number]",
    read(input){ const name=selectorEntries()[selectorChoiceIndex]?.name, trigger=input.matches("[data-activation-trigger-roll-number]"), tiers=trigger?activationMediumSecondaryTierData(name):configurableSupportTierData(name); if(!tiers||!selectorSpecialConfig)return null;
      return { currentKey:trigger?selectorSpecialConfig.secondaryTier:selectorSpecialConfig.tier, rangeIndex:0, tiers:tiers.map((entry)=>({key:entry.tier,ranges:[{min:entry.min,max:entry.max}],eligible:true})),
        apply(key,value){ const tier=tiers.find((entry)=>entry.tier===key); if(!tier)return; selectorSpecialConfig=trigger?{...selectorSpecialConfig,secondaryTier:key,secondaryRoll:value}:{...selectorSpecialConfig,tier:key,roll:value}; const block=input.closest(".special-affix-block"); retargetRollPair(input.closest(".special-roll-control"),tier,value,input); toggleTierButtons([...(block?.querySelectorAll(trigger?"[data-activation-trigger-tier]":"[data-special-tier]")||[])],(button)=>Number(trigger?button.dataset.activationTriggerTier:button.dataset.specialTier)===key); const heading=block?.querySelector(".special-support-heading span"); if(heading)heading.textContent=`Tier ${key}`; const shown=trigger?`${value} s`:`${value>=0?"+":""}${value}%`, output=input.closest(".special-roll-control")?.querySelector("output"); if(output)output.textContent=shown; const strong=block?.querySelector(".special-roll-label strong"); if(strong)strong.textContent=shown; } }; } },
  { // Magnificent / Noble and other progression supports: the "Affixes" tier (one tier, several values)
    selector:"#skill-selector-detail [data-progression-roll-number]",
    read(input){ const name=selectorEntries()[selectorChoiceIndex]?.name, tiers=progressionSupportTierData(name), rangeIndex=Number(input.dataset.progressionRollNumber); if(!tiers||!selectorSpecialConfig)return null;
      return { currentKey:selectorSpecialConfig.tier, rangeIndex, tiers:tiers.map((entry)=>({key:entry.tier,ranges:entry.ranges,eligible:true})),
        apply(key,value){ const tier=tiers.find((entry)=>entry.tier===key); if(!tier)return; const old=selectorSpecialConfig.rolls||[], rolls=tier.ranges.map((range,index)=>index===rangeIndex?value:Number.isFinite(old[index])?clampToRange(range,old[index]):range.max), next={...selectorSpecialConfig,tier:key,rolls}; const choice=(selectorSpecialConfig.lines||[]).findIndex((line,index)=>line?.tier!=null&&activationMediumAffixLines(name)?.[index]?.choiceGroup); delete next.lines; const lines=activationMediumLineConfigs(name,next,choice>=0?choice:null); selectorSpecialConfig=lines?{...next,lines}:next;
          const section=input.closest(".special-support-config"), controls=[...(section?.querySelectorAll("[data-progression-roll-number]")||[])]; if(controls.length!==tier.ranges.length){ renderSkillSelector(); refocusRollInput(`#skill-selector-detail [data-progression-roll-number="${rangeIndex}"]`); return; }
          controls.forEach((number)=>{ const index=Number(number.dataset.progressionRollNumber), control=number.closest(".special-roll-control"); retargetRollPair(control,tier.ranges[index],rolls[index],input); const output=control?.querySelector("output"); if(output)output.textContent=String(rolls[index]); const strong=control?.previousElementSibling?.querySelector("strong"); if(strong)strong.textContent=String(rolls[index]); });
          toggleTierButtons([...(section?.querySelectorAll("[data-progression-tier]")||[])],(button)=>Number(button.dataset.progressionTier)===key); const heading=input.closest(".special-affix-block")?.querySelector(".special-support-heading span"); if(heading)heading.textContent=`Tier ${key}`; } }; } },
  { // Activation Medium affix lines (each line's own T buttons)
    selector:"#skill-selector-detail [data-affix-roll-number][data-affix-roll-index]",
    read(input){ const name=selectorEntries()[selectorChoiceIndex]?.name, index=Number(input.dataset.affixRollNumber), rollIndex=Number(input.dataset.affixRollIndex), line=activationMediumAffixLines(name)?.[index], lines=line&&activationMediumLineConfigs(name,selectorSpecialConfig); if(!lines)return null;
      return { currentKey:lines[index]?.tier, rangeIndex:rollIndex, tiers:line.options.map((option)=>({key:option.tier,ranges:option.ranges,eligible:true})),
        apply(key,value){ const option=line.options.find((item)=>item.tier===key); if(!option)return; const old=lines[index]?.rolls||[]; lines[index]={tier:key,rolls:option.ranges.map((range,k)=>k===rollIndex?value:Number.isFinite(old[k])?clampToRange(range,old[k]):range.max)}; selectorSpecialConfig={...selectorSpecialConfig,lines:activationMediumLineConfigs(name,{...selectorSpecialConfig,lines},index)};
          const block=input.closest(".special-affix-block"), controls=[...(block?.querySelectorAll("[data-affix-roll-number]")||[])]; if(controls.length!==option.ranges.length){ renderSkillSelector(); refocusRollInput(`#skill-selector-detail [data-affix-roll-number="${index}"][data-affix-roll-index="${rollIndex}"]`); return; }
          const rolls=selectorSpecialConfig.lines[index].rolls; controls.forEach((number)=>{ const k=Number(number.dataset.affixRollIndex), control=number.closest(".special-roll-control"), range=option.ranges[k]; retargetRollPair(control,range,rolls[k],input); const output=control?.querySelector("output"); if(output)output.textContent=String(rolls[k]); const label=control?.previousElementSibling; if(label?.querySelector("span"))label.querySelector("span").textContent=`${option.ranges.length>1?`Value ${k+1} · `:""}${range.min}–${range.max}`; if(label?.querySelector("strong"))label.querySelector("strong").textContent=String(rolls[k]); });
          toggleTierButtons([...(block?.querySelectorAll(`[data-affix-line="${index}"]`)||[])],(button)=>button.dataset.affixTier===String(key)); const heading=block?.querySelector(".special-support-heading span"); if(heading)heading.textContent=`Tier ${key}`; } }; } }
];
function rollTierState(input){
  if(!(input instanceof HTMLInputElement)||input.type!=="number"||input.dataset.rollTierBypass)return null;
  const editor=ROLL_TIER_EDITORS.find((entry)=>input.matches(entry.selector)); if(!editor)return null;
  const value=input.value.trim()===""?NaN:Number(input.value); if(!Number.isFinite(value))return null;
  const state=editor.read(input); if(!state?.tiers?.length)return null;
  const current=state.tiers.find((tier)=>String(tier.key)===String(state.currentKey));
  return {...state,value,input,inside:Boolean(current&&rangeContains(current.ranges?.[state.rangeIndex],value))};
}
// An editor with its own rule (`choose`: the Craft dialogs) may move the value too (a clamp to the nearest tier); that happens on commit
// only, and the typed field then shows the value it landed on.
function applyRollTier(state,{commit=false}={}){
  const picked=state.choose?state.choose(state):(()=>{ const key=chooseTierForValue({tiers:state.tiers,currentKey:state.currentKey,value:state.value,rangeIndex:state.rangeIndex}); return key==null?null:{key,value:state.value}; })();
  if(!picked||picked.key==null)return false;
  const moved=picked.value!==state.value; if(moved&&!commit)return false; if(!moved&&String(picked.key)===String(state.currentKey))return false;
  state.apply(picked.key,picked.value,picked); if(moved&&state.input?.isConnected)state.input.value=String(picked.value); return true;
}
const rollTierTimers=new WeakMap();
document.addEventListener("input",(event)=>{
  const input=event.target, state=rollTierState(input); if(!state)return;
  clearTimeout(rollTierTimers.get(input)); if(state.inside)return;
  event.stopImmediatePropagation();
  rollTierTimers.set(input,setTimeout(()=>{ if(!input.isConnected)return; const later=rollTierState(input); if(later&&!later.inside)applyRollTier(later); },500));
},true);
document.addEventListener("change",(event)=>{
  const input=event.target, state=rollTierState(input); if(!state)return;
  clearTimeout(rollTierTimers.get(input)); if(state.inside||applyRollTier(state,{commit:true}))return;
  // No tier holds the value: the editor's own input clamp runs (it was held back while typing), then its change handlers.
  input.dataset.rollTierBypass="1"; try{ input.dispatchEvent(new Event("input",{bubbles:true})); } finally { delete input.dataset.rollTierBypass; }
},true);
// (1) The roll number a pick should focus, found after the pick's re-render; null when the select is no affix pick.
function affixPickRollTarget(select){
  if(!(select instanceof HTMLSelectElement)||select.value==="")return null;
  const first=(root)=>root?.querySelector('input[type="number"]:not([disabled])')||null;
  if(select.matches("#equipment-crafter-body [data-craft-affix-family]")){ const index=select.dataset.craftAffixFamily; return ()=>first($(`#equipment-crafter-body [data-craft-affix-config="${index}"]`)); }
  if(select.matches("#equipment-crafter-body [data-craft-base-affix]")){ const index=select.dataset.craftBaseAffix; return ()=>first($(`#equipment-crafter-body [data-base-affix-rolls="${index}"]`)); }
  if(select.matches("#equipment-crafter-body [data-legendary-placeholder]")){ const index=select.dataset.legendaryPlaceholder; return ()=>first($(`#equipment-crafter-body [data-toggle-legendary-corrosion="${index}"]`)?.closest(".legendary-mod-control")); }
  if(select.matches("#inventory-item-body [data-edit-legendary-placeholder]")){ const index=select.dataset.editLegendaryPlaceholder; return ()=>first($(`#inventory-item-body [data-toggle-edit-corrosion="${index}"]`)?.closest(".legendary-mod-control")); }
  if(select.matches("#equipment-crafter-body [data-add-aember]"))return ()=>first([...document.querySelectorAll("#equipment-crafter-body [data-aember-row]")].at(-1));
  if(select.matches("#hero-memory-content [data-memory-field]")){ const field=select.dataset.memoryField, affix=field.match(/^(fixedAffixes|randomAffixes)\.(\d+)$/);
    if(affix){ const rolls=`${affix[1]==="fixedAffixes"?"fixedRolls":"randomRolls"}.${affix[2]}`; return ()=>$(`#hero-memory-content input[type="number"][data-memory-field="${rolls}"]`)||$(`#hero-memory-content input[type="number"][data-memory-tier-value="${field}"]`); }
    if(field==="revivedAffix")return ()=>$('#hero-memory-content input[type="number"][data-memory-field="revivedRoll"]');
    return null; }
  if(select.matches("#skill-selector-detail [data-affix-choice]")){ const index=select.value; return ()=>$(`#skill-selector-detail [data-affix-roll-number="${index}"]`); }
  if(select.matches("#skill-selector-detail [data-activation-roll-kind]"))return ()=>$("#skill-selector-detail [data-special-roll-number]");
  if(select.matches("#skill-selector [data-follower-draft-affix]")){ const slot=select.dataset.followerDraftAffix; return ()=>$(`#skill-selector [data-follower-draft-roll^="${slot}:"]`); }
  return null;
}
function focusAffixRollAfterPick(select){ const find=affixPickRollTarget(select); if(!find)return; setTimeout(()=>{ const input=find(); if(!input||input.disabled)return; input.focus({preventScroll:true}); input.select?.(); },0); }
// Capture phase: the pick re-renders (a memory select is replaced), so its line is read before the editors handle the change.
document.addEventListener("change",(event)=>{ if(event.isTrusted||affixPickFromSearch)focusAffixRollAfterPick(event.target); },true);

// First Aember crafting controls in the Craft Legendary dialog (aemberEditorHtml).
document.addEventListener("input",(event)=>{
  if(!event.target.closest?.("#equipment-crafter-body [data-aember-section]"))return;
  if(event.target.matches("[data-add-aember]")){ const index=Number(event.target.value), entry=aemberPool()[index]; if(event.target.value===""||!entry||!canAddAemberLine(aemberEditingTexts(),index))return; editingAemberLines.push({index,text:interpolateCorrosionRoll(entry,100)}); refreshAemberSection(); return; }
  if(event.target.matches("[data-aember-roll]")){ const position=Number(event.target.dataset.aemberRoll), line=editingAemberLines[position], entry=aemberPool()[line?.index]; if(!entry)return; const range=corrosionEntryRanges(entry)[0], value=Number(event.target.value), percent=range&&range.max!==range.min?((value-range.min)/(range.max-range.min))*100:100; line.text=interpolateCorrosionRoll(entry,percent); updateNegativeRollVisual(event.target); const control=event.target.closest("[data-aember-row]"), number=event.target.closest(".affix-roll-inputs")?.querySelector("[data-affix-roll-number]"); if(number)number.value=event.target.value; event.target.closest("label")?.querySelector("em")?.replaceChildren(event.target.value); const text=control?.querySelector("[data-aember-text]"); if(text)text.innerHTML=modifierTextMarkup(line.text); refreshLegendaryCraftPreview(); }
});
document.addEventListener("click",(event)=>{
  if(!event.target.closest?.("#equipment-crafter-body"))return;
  const remove=event.target.closest("[data-remove-aember]");
  if(remove){ editingAemberLines.splice(Number(remove.dataset.removeAember),1); refreshAemberSection(); return; }
  if(event.target.closest("[data-aember-transform]")){ craftAemberTransform($("#equipment-crafter-body [data-aember-target]")?.value); return; }
  if(event.target.closest("[data-aember-revert]")) craftAemberTransform(FIRST_AEMBER_ID);
});
// The Craft dialogs' item card rows (src/craft-item-card.js): a row button opens its picker under it (one at a time; an empty row
// opens its select's search at once, after this click, which would otherwise close it), Remove sets the row's select to None, a tier
// chip sets the slot's Tier select; each dispatches the events the dialog's own handlers already answer. Esc closes the open picker,
// handled on the body so it runs before the dialog (the Craft cost box, the modal's own Esc).
function cardRowNoneValue(select){ return [...select.options].find((option)=>option.value===""||option.value==="-1")?.value; }
// A click outside the open picker closes it, as Esc does (the values stay). Inside the picker, inside the search popover it opened, or on
// a row button (which opens that row instead) it stays. The click's path is read as dispatched: a handler before this one may have
// re-rendered what was clicked (an affix pick, a legendary line).
function clickInsideOpenPicker(event){ const panelOpen=isRarePanelKey(openCardPicker); return event.composedPath().some((node)=>node?.dataset?.cardPicker===openCardPicker||node?.dataset?.cardRowToggle!==undefined||node?.id==="select-search-popover"||(panelOpen&&(node?.dataset?.craftAffixPanel!==undefined||node?.dataset?.craftItemCard!==undefined||node?.classList?.contains?.("craft-cost-box")))); }
document.addEventListener("click",(event)=>{
  if(openCardPicker&&!(isRarePanelKey(openCardPicker)&&panelAlwaysOn())&&$("#equipment-crafter")?.open&&!clickInsideOpenPicker(event))openCardPicker=setCardPicker($("#equipment-crafter-body"),null);
  const body=$("#equipment-crafter-body"); if(!body||!event.target.closest?.("#equipment-crafter-body"))return;
  const panelGraft=event.target.closest("[data-panel-vorax-legendary]");
  if(panelGraft){ body.querySelector(`[data-toggle-vorax-legendary="${panelGraft.dataset.panelVoraxLegendary}"]`)?.click(); body.querySelector("[data-panel-vorax-legendary]")?.focus({preventScroll:true}); return; }
  const categoryTab=event.target.closest("[data-affix-panel-category-tab]");
  if(categoryTab){ panelCategory=categoryTab.dataset.affixPanelCategoryTab; renderAffixPanel(body); focusPanelSearch(body)||body.querySelector(`[data-affix-panel-category-tab="${CSS.escape(panelCategory)}"]`)?.focus({preventScroll:true}); return; }
  const panelTab=event.target.closest("[data-affix-panel-tab]");
  if(panelTab){ affixPanelLibrary=panelTab.dataset.affixPanelTab; renderAffixPanel(body); focusPanelSearch(body)||body.querySelector(`[data-affix-panel-tab="${CSS.escape(affixPanelLibrary)}"]`)?.focus({preventScroll:true}); return; }
  const panelFamily=event.target.closest("[data-affix-panel-family]");
  if(panelFamily){ if(!panelFamily.disabled)toggleAffixPanelFamily(body,panelFamily.dataset.affixPanelFamily); return; }
  const panelChoice=event.target.closest("[data-affix-panel-choice]");
  if(panelChoice){ if(!panelChoice.disabled)applyLegendaryChoice(body,panelChoice.dataset.affixPanelChoice); return; }
  if(equipmentCraftMode==="legendary"&&body.querySelector("[data-craft-affix-panel]")&&!event.target.closest("[data-craft-affix-panel],input,select,button,label,a")){
    const line=event.target.closest("[data-legendary-card] .legendary-mod-control"), aember=event.target.closest("[data-legendary-card] .craft-card-aember");
    if(aember){ openCardPicker=setCardPicker(body,"aember"); }
    else if(line){ const index=line.querySelector("[data-toggle-legendary-corrosion]")?.dataset.toggleLegendaryCorrosion; if(index!=null)openCardPicker=setCardPicker(body,legendaryLineHasChoice(body,index)?`lmod-${index}`:null); }
  }
  const panelOption=event.target.closest("[data-affix-panel-option]");
  if(panelOption){ toggleOptionPanel(body,panelOption.dataset.affixPanelOption); return; }
  const toggle=event.target.closest("[data-card-row-toggle]");
  if(toggle&&isRareAffixKey(toggle.dataset.cardRowToggle)){ selectAffixSlot(body,Number(toggle.dataset.cardRowToggle.slice(6))); focusPanelSearch(body); return; }
  if(toggle&&isRarePanelKey(toggle.dataset.cardRowToggle)){ openCardPicker=setCardPicker(body,toggle.dataset.cardRowToggle); focusPanelSearch(body); return; }
  if(toggle){ const key=toggle.dataset.cardRowToggle; openCardPicker=setCardPicker(body,openCardPicker===key?null:key); if(openCardPicker===key&&toggle.closest("[data-card-row]")?.dataset.cardEmpty==="true"){ const select=body.querySelector(`[data-card-picker="${key}"] select`); if(select)setTimeout(()=>{ if(select.isConnected&&!select.closest("[hidden]"))openSearchableSelect(select); },0); } return; }
  const clear=event.target.closest("[data-card-clear]");
  if(clear){ const key=clear.dataset.cardClear, select=body.querySelector(`[data-card-picker="${key}"] select`), none=select&&cardRowNoneValue(select); if(select&&none!=null&&select.value!==none){ select.value=none; select.dispatchEvent(new Event("input",{bubbles:true})); select.dispatchEvent(new Event("change",{bubbles:true})); } if(isRarePanelKey(key)){ openCardPicker=setCardPicker(body,key); return; } openCardPicker=setCardPicker($("#equipment-crafter-body"),null); $(`#equipment-crafter-body [data-card-row-toggle="${key}"]`)?.focus({preventScroll:true}); return; }
  const chip=event.target.closest("[data-craft-tier-chip]");
  if(chip){ const index=chip.dataset.craftTierChip, tier=chip.dataset.tier, familySelect=chip.dataset.family&&body.querySelector(`[data-craft-affix-family="${index}"]`);
    // A grouped family's chip from another catalog entry: pick that entry, then its tier, as the slot's two selects would.
    if(familySelect&&familySelect.value!==chip.dataset.family){ familySelect.value=chip.dataset.family; familySelect.dispatchEvent(new Event("input",{bubbles:true})); familySelect.dispatchEvent(new Event("change",{bubbles:true})); }
    const select=body.querySelector(`[data-craft-affix-tier="${index}"]`); if(select&&select.value!==tier&&[...select.options].some((option)=>option.value===tier)){ select.value=tier; select.dispatchEvent(new Event("input",{bubbles:true})); }
    if(familySelect&&isRareAffixKey(openCardPicker))renderAffixPanel(body,openCardPicker); }
});
function closeOpenCardPicker(){ const body=$("#equipment-crafter-body"), key=openCardPicker; openCardPicker=setCardPicker(body,null); body?.querySelector(`[data-card-row-toggle="${key}"]`)?.focus({preventScroll:true}); }
// On the dialog, capture phase: before the Craft / Corrosion cost boxes' Esc (they skip a handled event) and the modal's own close;
// the search popover (it closes itself first) and the cost boxes keep their Esc. With the focus outside the dialog (a search pick
// removed the focused popover) the modal's cancel closes the picker instead of the dialog.
$("#equipment-crafter")?.addEventListener("keydown",(event)=>{ if(event.key==="Escape"&&!event.defaultPrevented&&revertCardValue(event.target)){ event.preventDefault(); return; } if(event.key!=="Escape"||event.defaultPrevented||!openCardPicker||(isRarePanelKey(openCardPicker)&&panelAlwaysOn())||event.target.closest?.("#select-search-popover,.craft-cost-box"))return; event.preventDefault(); closeOpenCardPicker(); },true);
$("#equipment-crafter")?.addEventListener("cancel",(event)=>{ if(!openCardPicker||(isRarePanelKey(openCardPicker)&&panelAlwaysOn()))return; event.preventDefault(); closeOpenCardPicker(); });
// A pick from the search popover removes the focused popover: the focus goes back to the row's select (found again after a re-render:
// the legendary corrosion pick redraws the body), unless the pick's own handler moved it (an affix pick focuses its first roll).
$("#equipment-crafter-body")?.addEventListener("input",(event)=>{ const picker=event.target.closest?.("[data-card-picker]"); if(!picker||!(event.target instanceof HTMLSelectElement))return; const key=picker.dataset.cardPicker; setTimeout(()=>{ const active=document.activeElement; if(active&&active!==document.body&&active.isConnected)return; const body=$("#equipment-crafter-body"); (body?.querySelector(`[data-card-picker="${key}"]:not([hidden]) select`)||body?.querySelector(`[data-card-row-toggle="${key}"]`))?.focus({preventScroll:true}); },0); });
// Typed values (round 3, user request 2026-12-03; src/craft-item-card.js): each rolled number of a filled row is an inline number input.
// Enter, Tab or leaving the field commits it to the row's own control, so the item is built as if the slider had been moved and the
// tier picked: an affix or base affix roll goes to the picker's number input (its editor in ROLL_TIER_EDITORS picks the tier:
// chooseCardRoll), a corrosion number to the percent slider that rolls it. The field then shows the value it landed on. Tab / Shift+Tab
// move through the card's values (cardTabChain: base affixes, prefixes, suffixes, the corrosion implicit, then the legendary and Aember
// rows' own roll numbers); past the first or last one Tab leaves the card as usual. Esc puts back the last committed value.
const isCardValue=(element)=>element instanceof HTMLInputElement&&element.matches("[data-card-value]");
const isInlineCardRoll=(element)=>element instanceof HTMLInputElement&&element.matches("#equipment-crafter-body [data-craft-item-card] .legendary-mod-control [data-affix-roll-number]");
function setCorrosionNumber(key,position,typed){
  const body=$("#equipment-crafter-body"), slider=body?.querySelector(key==="lcorrosion"?"[data-corrosion-roll]":"[data-craft-corrosion-roll]"), entry=cardCorrosionEntry(key), spec=corrosionValueSpecs(entry,"")[position]; if(!slider||!spec)return typed;
  const target=Math.min(spec.max,Math.max(spec.min,typed)), numberAt=(percent)=>numbersOf(interpolateCorrosionRoll(entry,percent))[spec.numberIndex];
  let best=0, gap=Infinity; for(let percent=0;percent<=100;percent+=1){ const distance=Math.abs(numberAt(percent)-target); if(distance<gap){ gap=distance; best=percent; } }
  slider.value=String(best); slider.dispatchEvent(new Event("input",{bubbles:true})); return numberAt(best);
}
// One commit at a time: a tier that fixes the typed number redraws the row's values while committing, and removing the focused field
// fires its change event (Chrome), which must not commit that field again into the redrawn row.
// The element holding a card value's own roll controls: the row's picker, or a docked Legendary Mod line's own row.
function cardValueRollRoot(body,key){ const line=/^lmod-(\d+)$/.exec(String(key??"")); return line?legendaryLineRow(body,line[1]):body?.querySelector(`[data-card-picker="${key}"]`); }
let committingCardValue=false;
function commitCardValue(input){
  if(committingCardValue||!isCardValue(input)||!input.isConnected)return false;
  const committed=input.dataset.committed??"", text=input.value.trim(), typed=Number(text); if(text===committed)return false;
  if(text===""||!Number.isFinite(typed)){ input.value=committed; return false; }
  const body=$("#equipment-crafter-body"), key=input.dataset.cardValue, position=Number(input.dataset.cardValueIndex); let landed=typed;
  committingCardValue=true;
  try{
    if(key==="corrosion"||key==="lcorrosion")landed=setCorrosionNumber(key,position,typed);
    else {
      const number=[...(cardValueRollRoot(body,key)?.querySelectorAll(".affix-roll-inputs [data-affix-roll-number]")||[])][position]; if(!number){ input.value=committed; return false; }
      number.value=String(typed); number.dispatchEvent(new Event("input",{bubbles:true})); number.dispatchEvent(new Event("change",{bubbles:true}));
      // The field was redrawn (its row now has another count of numbers): the redraw shows where each number landed.
      if(!input.isConnected)return true;
      const slider=[...(cardValueRollRoot(body,key)?.querySelectorAll('.affix-roll-inputs input[type="range"]')||[])][position];
      if(slider){ landed=Number(slider.value); const shown=slider.closest(".affix-roll-inputs")?.querySelector("[data-affix-roll-number]"); if(shown)shown.value=slider.value; }
    }
  } finally { committingCardValue=false; }
  input.value=String(landed); input.dataset.committed=String(landed); return true;
}
// The legendary / Aember rows' own roll numbers apply as they are typed; a commit finishes the typed-roll rule at once (no 500 ms wait).
function commitInlineRoll(input){ if(input.isConnected&&input.value!==(input.dataset.committed??input.value))input.dispatchEvent(new Event("change",{bubbles:true})); if(input.isConnected)input.dataset.committed=input.value; }
function revertCardValue(target){
  if(!(isCardValue(target)||isInlineCardRoll(target))||target.dataset.committed==null||target.value===target.dataset.committed)return false;
  target.value=target.dataset.committed;
  if(isInlineCardRoll(target)){ target.dispatchEvent(new Event("input",{bubbles:true})); target.dispatchEvent(new Event("change",{bubbles:true})); }
  target.select?.(); return true;
}
$("#equipment-crafter-body")?.addEventListener("focusin",(event)=>{ if(isInlineCardRoll(event.target))event.target.dataset.committed=event.target.value; });
$("#equipment-crafter-body")?.addEventListener("change",(event)=>{ if(isCardValue(event.target))commitCardValue(event.target); else if(isInlineCardRoll(event.target)&&event.target.isConnected)event.target.dataset.committed=event.target.value; });
$("#equipment-crafter-body")?.addEventListener("keydown",(event)=>{
  const input=event.target; if(!(isCardValue(input)||isInlineCardRoll(input)))return;
  const card=input.closest("[data-craft-item-card]"), from=cardTabKey(card,input), freshCard=()=>$("#equipment-crafter-body [data-craft-item-card]");
  // A commit can redraw the value (a tier that fixes or adds a number redraws the row's inputs): the focus then goes by the value's place
  // (cardTabKey): the redrawn field itself, else the row's next number, else the next value, else the row's button.
  const landing=()=>{ const fresh=freshCard(); return cardTabChain(fresh).find((element)=>String(cardTabKey(fresh,element))===String(from))||cardTabNeighbour(fresh,from)||cardTabNeighbour(fresh,from,true)||fresh?.querySelector(`[data-card-row-toggle="${input.dataset.cardValue||""}"]`)||null; };
  if(event.key==="Enter"){ event.preventDefault(); if(isCardValue(input))commitCardValue(input); else commitInlineRoll(input); const target=input.isConnected?input:landing(); if(target&&target!==input)target.focus(); target?.select?.(); return; }
  if(event.key!=="Tab"||event.altKey||event.ctrlKey||event.metaKey)return;
  const chain=cardTabChain(card), position=chain.indexOf(input), last=event.shiftKey?position<=0:position>=chain.length-1;
  if(isCardValue(input))commitCardValue(input); else commitInlineRoll(input);
  if(position<0||(last&&input.isConnected))return;
  const next=cardTabNeighbour(freshCard(),from,event.shiftKey); if(!next&&input.isConnected)return;
  event.preventDefault();
  const target=next||landing(); target?.focus(); target?.select?.();
});

// Number-box Tab (user requests 2026-12-03; src/craft-item-card.js numberTabChain / numberTabTarget): in the Craft gear dialog, in every
// mode and whatever has the focus inside it (strip, header, card, Rare side panel, footer), and in the inventory Edit item dialog,
// Tab / Shift+Tab move only between visible number boxes, wrapping; selects, sliders, toggles and buttons are never Tab stops (they stay
// clickable): from one of them Tab goes to the nearest box in the document. Craft dialog order: the strip's Item Level and Energy, an
// open picker's or the panel's boxes, then the card's (cardTabChain, then any other box in DOM order). A dialog with no visible box
// keeps the normal Tab (the Legendary search step); the search popover and the Craft cost box keep theirs. Each box's text is selected
// on focus so typing replaces it. The field left is committed first by its own handlers (a card value by commitCardValue, an inline
// roll by commitInlineRoll, any other box by its change event on blur), then the focus goes to the chain's entry by position, found
// again (a commit that moves the tier redraws).
function openPickerScope(body){ if(!openCardPicker)return null; return isRarePanelKey(openCardPicker)?body?.querySelector("[data-craft-affix-panel]:not([hidden])"):body?.querySelector(`[data-card-picker="${CSS.escape(String(openCardPicker))}"]:not([hidden])`); }
function numberTabList(dialog){
  if(dialog?.id==="inventory-item-dialog")return numberTabChain($("#inventory-item-body"));
  const body=$("#equipment-crafter-body"), card=body?.querySelector("[data-craft-item-card]"), boxes=numberTabChain(card);
  return mergeTabChains(numberTabChain(body?.querySelector(".craft-card-strip")),mergeTabChains(numberTabChain(openPickerScope(body)),mergeTabChains(cardTabChain(card).filter((element)=>boxes.includes(element)),boxes)));
}
const followsInDocument=(a,b)=>Boolean(a&&b&&a!==b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING));
// The Craft gear dialog's Tab (user request 2026-12-03, "I just want it to tab through the numbers on the preview on the left"): only the
// item card's value boxes, in card order (cardTabChain), wrapping; Energy and the side panel's boxes are no Tab stops (still clickable).
// From Energy or a panel box Tab goes to the next card value after the selected row (Shift+Tab the previous one); from anywhere else to
// the first (the last). A card with no value box keeps the normal Tab.
function cardValueChain(body){ const card=body?.querySelector("[data-craft-item-card]"), boxes=numberTabChain(card); return cardTabChain(card).filter((element)=>boxes.includes(element)); }
function selectedRowAnchor(body){ const key=String(openCardPicker??""), line=/^lmod-(\d+)$/.exec(key); if(line)return body.querySelector(`[data-lmod-summary="${line[1]}"]`); if(key==="aember")return body.querySelector(".craft-card-aember"); return key?body.querySelector(`[data-card-row="${CSS.escape(key)}"]`):null; }
const containsElement=(a,b)=>Boolean(a&&b&&a!==b&&a.contains(b));
function numberBoxTab(event,dialog=event.currentTarget){
  if(event.key!=="Tab"||event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented||event.target.closest?.("#select-search-popover,.craft-cost-box"))return;
  if(dialog.id==="inventory-item-dialog"&&!event.target.closest?.("#inventory-item-body"))return;
  const craft=dialog.id==="equipment-crafter", body=$("#equipment-crafter-body"), active=document.activeElement;
  const beside=craft&&active instanceof HTMLInputElement&&active.type==="number"&&Boolean(active.closest("#equipment-crafter-body .craft-card-strip, #equipment-crafter-body [data-craft-affix-panel]"));
  const chain=craft?cardValueChain(body):numberTabList(dialog), target=craft?cardTabTarget({chain,active,backward:event.shiftKey,anchor:beside?selectedRowAnchor(body):null,follows:followsInDocument,contains:containsElement}):numberTabTarget({chain,active,backward:event.shiftKey,follows:followsInDocument}); if(!target)return;
  event.preventDefault(); event.stopPropagation();
  const index=chain.indexOf(target);
  if(isCardValue(active))commitCardValue(active); else if(isInlineCardRoll(active))commitInlineRoll(active); else if(active instanceof HTMLInputElement&&active.type==="number"&&dialog.contains(active))active.blur();
  const fresh=craft?cardValueChain(body):numberTabList(dialog), next=target.isConnected&&fresh.includes(target)?target:fresh[Math.min(index,fresh.length-1)]; next?.focus(); next?.select?.();
}
$("#equipment-crafter-body")?.addEventListener("input",(event)=>{ if(event.target.matches?.("[data-affix-panel-search]"))applyPanelSearch(event.target.closest("[data-craft-affix-panel]")); });
window.addEventListener("keydown",(event)=>{ const input=event.target; if(event.key!=="Escape"||!input?.matches?.("#equipment-crafter-body [data-affix-panel-search]")||!input.value)return; event.preventDefault(); event.stopPropagation(); input.value=""; applyPanelSearch(input.closest("[data-craft-affix-panel]")); },true);
// A click on plain dialog content leaves the focus on the page body, outside the dialog: Tab then still starts the Craft dialog's chain.
document.addEventListener("keydown",(event)=>{ const dialog=$("#equipment-crafter"); if(!dialog?.open||dialog.contains(event.target)||event.target.closest?.("#select-search-popover,.craft-cost-box"))return; if(event.target!==document.body&&event.target!==document.documentElement)return; numberBoxTab(event,dialog); },true);
function selectNumberOnFocus(event){
  const input=event.target; if(!(input instanceof HTMLInputElement)||input.type!=="number")return;
  if(event.currentTarget.id==="equipment-crafter"?(!input.closest("#equipment-crafter-body")||input.closest(".craft-cost-box")):!input.closest("#inventory-item-body"))return;
  input.select(); if(numberBoxPointerFocus)input.dataset.selectOnMouseup="1";
}
let numberBoxPointerFocus=false;
for(const dialog of [$("#equipment-crafter"),$("#inventory-item-dialog")]){
  dialog?.addEventListener("keydown",numberBoxTab,true);
  dialog?.addEventListener("pointerdown",()=>{ numberBoxPointerFocus=true; setTimeout(()=>{ numberBoxPointerFocus=false; },0); },true);
  dialog?.addEventListener("focusin",selectNumberOnFocus);
  // A click that focused the box keeps the selection (the mouseup would otherwise put the caret where it landed).
  dialog?.addEventListener("mouseup",(event)=>{ const input=event.target; if(input?.dataset?.selectOnMouseup){ delete input.dataset.selectOnMouseup; event.preventDefault(); } });
  dialog?.addEventListener("focusout",(event)=>{ if(event.target?.dataset?.selectOnMouseup)delete event.target.dataset.selectOnMouseup; });
}
markLoadedStateClean();
// Hero Memory Craft cost box (src/hero-memory-cost-panel.js; display only): reads the open Craft / Edit Memory draft.
import("./hero-memory-cost-panel.js").then(({ installHeroMemoryCostPanel })=>installHeroMemoryCostPanel(document,{getDraft:()=>memoryDraft&&document.querySelector("#hero-memory-content .hero-memory-craft")?{draft:memoryDraft,icon:heroMemoryIcon(memoryDraft.type)}:null})).catch((error)=>console.error(error));

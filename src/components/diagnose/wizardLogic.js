// Structured Intake Wizard — pure logic (framework-free).
//
// Extracted from StructuredIntakeWizard.jsx so the 5-step navigation,
// inline-validation gating, and symptom scoring can be unit-tested in plain
// node (the .jsx component itself needs a React renderer). The component
// imports these helpers; behaviour is unchanged.
//
// Step model: 1 ফসল → 2 অংশ → 3 লক্ষণ → 4 ছবি (optional) → 5 ফলাফল.

import { mergeDiagnoses } from "../../intelligence/diagnosisMerger.js";
import { applyContextPriors } from "../../intelligence/diagnosisContext.js";
import { buildVisionEvidence } from "../../intelligence/visionEvidence.js";
import {
  buildCandidatePool,
  cropDbConfidence,
  diseaseNameKey,
  resolveCropSelection,
  scoreCropDbCandidates,
} from "./cropDatabase.js";
import {
  buildTriageObservation,
  triageCauses,
  applyTriagePrior,
  groupSpeciesCoverage,
  SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS,
} from "../../intelligence/causeTriageEngine.js";
import {
  TRIAGE_DISTRIBUTIONS,
  TRIAGE_ENVIRONMENTS,
  TRIAGE_ONSETS,
  TRIAGE_PARTS,
  TRIAGE_SYMPTOMS,
  TRIAGE_LEAF_PATTERNS,
  symptomLabelBn,
  leafPatternLabelBn,
} from "../../data/fieldGuideCauseGroups.js";

/**
 * The wizard's published confidence ceiling. The species layer caps a
 * candidate at 92 before the context priors run; the merger then averages
 * the weighted sources. A photo source can push the merged number above
 * that ceiling, so the merged output is capped too — the number on screen
 * and the number in the data must be the same number.
 */
export const WIZARD_CONFIDENCE_CEILING = 92;

/**
 * Apply the wizard's ceiling to a merged result.
 *
 * Exported so the ceiling can be pinned directly: a photo source CAN push a
 * merged number past 92 (0.5 weight at 0.95 plus 0.3 weight at 0.92), and
 * the published ceiling must hold even then.
 *
 * @param {Object} merged
 * @returns {Object}
 */
export function capMergedConfidence(merged) {
  const cap = (v) => (typeof v === "number" ? Math.min(WIZARD_CONFIDENCE_CEILING, v) : v);
  if (!merged || typeof merged !== "object") return merged;
  return {
    ...merged,
    confidence: cap(merged.confidence),
    topDisease: merged.topDisease ? { ...merged.topDisease, confidence: cap(merged.topDisease.confidence) } : null,
    alternatives: (merged.alternatives || []).map((a) => ({ ...a, confidence: cap(a.confidence) })),
  };
}

// Crops offered in Step 1. ids match diseaseEngine.js cropIds.
export const CROPS = [
  { id: "rice", bn: "ধান", emoji: "🌾" },
  { id: "potato", bn: "আলু", emoji: "🥔" },
  { id: "tomato", bn: "টমেটো", emoji: "🍅" },
  { id: "brinjal", bn: "বেগুন", emoji: "🍆" },
  { id: "chili", bn: "মরিচ", emoji: "🌶️" },
  { id: "mustard", bn: "সরিষা", emoji: "🌼" },
  { id: "jute", bn: "পাট", emoji: "🌿" },
  { id: "wheat", bn: "গম", emoji: "🌾" },
  { id: "onion", bn: "পেঁয়াজ", emoji: "🧅" },
  { id: "maize", bn: "ভুট্টা", emoji: "🌽" },
];

// Step 2 — affected plant part.
export const PARTS = [
  { id: "leaf", bn: "পাতা" },
  { id: "stem", bn: "কাণ্ড" },
  { id: "fruit", bn: "ফল" },
  { id: "root", bn: "মূল" },
  { id: "whole", bn: "পুরো গাছ" },
];

// Step 3 — 8-way symptom taxonomy. Keywords match against diseaseEngine
// symptomsBn/symptoms text. Authored for Bangla symptom phrasing.
export const SYMPTOM_TYPES = [
  { id: "discolor", bn: "বিবর্ণতা", keys: ["হলুদ", "বিবর্ণ", "পোড়া", "সাদা", "কমলা", "লাল-বাদামি", "পাতা হলুদ"] },
  {
    id: "spots",
    bn: "দাগ",
    keys: ["দাগ", "গোলাকার", "মাকু", "বেগুনি", "কালো দাগ", "পাউডার", "গুঁড়া", "মরিচা", "মরচে"],
  },
  { id: "rot", bn: "পচন", keys: ["পচা", "পচে", "পচন", "ঘাড়", "শিথ", "গোড়া পচে", "কাণ্ড পচা", "স্টেম এন্ড"] },
  {
    id: "wilt",
    bn: "কুঁচকানো",
    keys: ["কুঁচক", "কুঁকড়ি", "বাঁকিয়ে", "নেতিয়ে", "শুকিয়ে", "ঝরে", "মরছে", "শুকিয়ে যাওয়া"],
  },
  { id: "deform", bn: "বিকৃতি", keys: ["বিকৃত", "মোজেইক", "মালফরমেশন", "ঘন", "গুচ্ছ", "বাঁকিয়ে যাচ্ছে"] },
  { id: "pest_damage", bn: "পোকার ক্ষতি", keys: ["পোকা", "ছিদ্র", "পাতাফড়িং", "বোরার", "মাকড়", "ছিদ্রকারী"] },
  { id: "growth", bn: "বৃদ্ধি সমস্যা", keys: ["বামন", "ছোট", "ফল ধারণ", "শীষ চিটা", "দানা ছোট", "ফল ছোট", "ছোট হয়ে"] },
  { id: "not_sure", bn: "নিশ্চিত নই", keys: [] },
];

// Part → keyword hints for part-aware scoring.
export const PART_KEYS = {
  leaf: ["পাতা", "পাতায়", "পাতার"],
  stem: ["কাণ্ড", "কান্ড", "গোড়া", "শিথ", "ঘাড়", "ডগা", "আগা", "কাণ্ডের"],
  fruit: ["ফল", "শীষ", "দানা", "ফলে", "ফুল"],
  root: ["শিকড়", "মূল", "শেকড়"],
  whole: ["গাছ", "পুরো"],
};

// ── Field-guide-native question model (unified diagnosis language) ──────
// The wizard asks the diagnostic-field-guide's OWN questions now, so the
// two diagnosis apps speak the same language end to end:
//   • parts     = the guide's 6-part grid — MULTI-select. কচি পাতা/ডগা is
//     the guide's "upper / young leaves" answer, পুরোনো পাতা the "lower /
//     old leaves" answer; selecting both IS the guide's "both" answer.
//   • symptoms  = the guide's 13 canonical symptoms — MULTI-select.
//   • leaf localization follow-up (পাতার কোথায়?): কিনারায় / শিরা বরাবর /
//     শিরার মাঝে / পুরো পাতায়, shown when a leaf part is selected. The
//     কিনারায় answer maps onto the guide's canonical `margin` symptom.
// The coarse single-select taxonomies above (PARTS / SYMPTOM_TYPES) stay as
// the SPECIES layer's scoring vocabulary; the bridges below translate
// between the two without losing information.
export const WIZARD_PARTS = TRIAGE_PARTS;
export const WIZARD_SYMPTOMS = TRIAGE_SYMPTOMS;
export const WIZARD_LEAF_PATTERNS = TRIAGE_LEAF_PATTERNS;

/** পাতার কোথায়? — spatial follow-up when a leaf part is selected. */
export const LEAF_LOCALIZATION_OPTIONS = [
  { id: "margin", labelBn: "কিনারায় / পাতার প্রান্তে", icon: "🔥", mapsToSymptom: "margin" },
  ...TRIAGE_LEAF_PATTERNS, // veins / interveinal / wholeblade
];

const LEAF_LOCALIZATION_BY_ID = new Map(LEAF_LOCALIZATION_OPTIONS.map((o) => [o.id, o]));
const TRIAGE_PART_IDS = new Set(TRIAGE_PARTS.map((p) => p.id));
const CANONICAL_SYMPTOM_IDS = new Set(TRIAGE_SYMPTOMS.map((s) => s.id));

/** Guide part → organ part the species layer scores against. */
export const GUIDE_PART_TO_ORGAN = {
  young: "leaf", // upper / young leaves
  old: "leaf", // lower / old leaves
  stem: "stem",
  flowerfruit: "fruit",
  root: "root",
  whole: "whole",
};

/**
 * Canonical symptom → coarse wizard symptom type(s), derived by inverting
 * SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS so the mapping stays single-sourced.
 */
export const CANONICAL_TO_SYMPTOM_TYPES = (() => {
  const map = {};
  for (const [type, ids] of Object.entries(SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS)) {
    for (const id of ids) (map[id] || (map[id] = [])).push(type);
  }
  return map;
})();

/** Keep only ids the triage engine actually knows; unknown stays unknown. */
export function normalizeGuideSymptomIds(symptomIds = []) {
  const out = [];
  for (const id of Array.isArray(symptomIds) ? symptomIds : []) {
    if (CANONICAL_SYMPTOM_IDS.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/** Keep only guide-native part ids (young/old/root/stem/flowerfruit/whole). */
export function normalizeGuidePartIds(partIds = []) {
  const out = [];
  for (const id of Array.isArray(partIds) ? partIds : []) {
    if (TRIAGE_PART_IDS.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/** Leaf-localization answers the farmer gave, in selection order. */
export function normalizeLeafPatterns(leafPatterns = []) {
  const out = [];
  for (const id of Array.isArray(leafPatterns) ? leafPatterns : []) {
    if (LEAF_LOCALIZATION_BY_ID.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/** Guide parts → organ parts (leaf/stem/fruit/root/whole) for scoring. */
export function deriveOrganParts(guidePartIds = []) {
  const out = [];
  for (const id of guidePartIds) {
    const organ = GUIDE_PART_TO_ORGAN[id];
    if (organ && !out.includes(organ)) out.push(organ);
  }
  return out;
}

/** Canonical symptoms → coarse symptom types for the species layer. */
export function deriveSymptomTypes(symptomIds = []) {
  const out = [];
  for (const id of symptomIds) {
    for (const type of CANONICAL_TO_SYMPTOM_TYPES[id] || []) {
      if (!out.includes(type)) out.push(type);
    }
  }
  return out;
}

/** Bangla labels for a localization selection (for evidence lines). */
export function leafLocalizationLabelsBn(leafPatterns = []) {
  return normalizeLeafPatterns(leafPatterns)
    .map((id) => LEAF_LOCALIZATION_BY_ID.get(id)?.labelBn || leafPatternLabelBn(id))
    .filter(Boolean);
}

export const STEPS = ["ফসল", "অংশ", "লক্ষণ", "মাঠ", "ছবি", "ফলাফল"];
export const STEP_ICONS = ["🌾", "🍃", "🔎", "📍", "📷", "✅"];
// Which steps block "পরবর্তী" until a selection is made. The field
// observation (index 3) and the photo (index 4) are both optional → false.
export const STEP_REQUIRED = [true, true, true, false, false, false];
export const STEP_HELP = [
  "কোন ফসলে সমস্যা হচ্ছে?",
  "গাছের কোন কোন অংশ ক্ষতিগ্রস্ত? একাধিক নির্বাচন করা যাবে — কচি (উপরের) ও পুরোনো (নিচের) পাতা দুটোতেই থাকলে দুটোই দিন।",
  "মিলে যায় এমন সব লক্ষণ নির্বাচন করুন — একাধিক লক্ষণ নির্ণয়কে নির্ভুল করে।",
  "মাঠে কীভাবে ছড়িয়েছে ও পরিবেশ কেমন — কারণ আলাদা করতে সবচেয়ে বেশি কাজে লাগে।",
  "ছবি দিলে মিলিয়ে দেখা আরও সহজ হবে।",
  "সম্ভাব্য কারণ ও পরের পদক্ষেপ দেখুন।",
];
// One-sentence "why this matters" per step (plan §7.2).
export const STEP_WHY = [
  "ফসল জানা থাকলে শুধু সেই ফসলের রোগের তালিকা মিলানো হয় — ভুল ধরার সম্ভাবনা কমে।",
  "কচি (উপরের) বনাম পুরোনো (নিচের) পাতার লক্ষণ আলাদা কারণ নির্দেশ করে — ফিল্ড গাইডের প্রশ্ন এটাই।",
  "লক্ষণের ধরনই নির্ণয়ের মূল সূত্র — একাধিক লক্ষণ দিলে মিল বেশি নির্ভুল হয়।",
  "কারণগোষ্ঠী (পোকা/ছত্রাক/ব্যাকটেরিয়া/ভাইরাস/পুষ্টি) আলাদা করতে বিস্তার, পরিবেশ ও সময়ের লক্ষণ সবচেয়ে বেশি কাজে লাগে।",
  "ছবি বাধ্যতামূলক নয়; দিলে মাঠ যাচাইয়ে তুলনা সহজ হয়। ছবি ব্রাউজারেই থাকে।",
  "এটি প্রাথমিক পরামর্শ — মাঠে মিলিয়ে নিশ্চিত করে তবেই ব্যবস্থা নিন।",
];

// Step 4 — field observation. Vocabularies are the field guide's own
// (diagnostic-field-guide), reused verbatim so the two apps speak the
// same diagnostic language.
export const OBSERVATION_DISTRIBUTIONS = TRIAGE_DISTRIBUTIONS;
export const OBSERVATION_ENVIRONMENTS = TRIAGE_ENVIRONMENTS;
export const OBSERVATION_ONSETS = TRIAGE_ONSETS;
// The wizard's step-2 part taxonomy cannot express leaf AGE, which is one
// of the highest-yield triage signals (young+mosaic → viral, old+yellow →
// nutrition). It is asked here instead.
export const OBSERVATION_LEAF_AGES = [
  { id: "young", bn: "কচি / নতুন পাতা", icon: "🌱" },
  { id: "old", bn: "পুরোনো পাতা", icon: "🍂" },
];
// Inline validation messages (plan §7.2).
export const STEP_ERROR_BN = {
  1: "অনুগ্রহ করে ফসল নির্বাচন করুন।",
  2: "ক্ষতিগ্রস্ত অংশটি নির্বাচন করুন।",
  3: "লক্ষণের ধরন নির্বাচন করুন।",
};

/**
 * Whether the user may advance past `step` given the current selections.
 * Steps 1–3 require their selection; step 4 (photo) is always optional;
 * step 5 is the result (no advance).
 */
export function canAdvance(step, sel = {}) {
  if (step === 1) return !!sel.cropId;
  // Multi-select steps: at least one chip selected. The legacy single ids
  // (partId / symptomTypeId) are still honoured so old callers keep working.
  if (step === 2) return (Array.isArray(sel.partIds) && sel.partIds.length > 0) || !!sel.partId;
  if (step === 3) return (Array.isArray(sel.symptomIds) && sel.symptomIds.length > 0) || !!sel.symptomTypeId;
  if (step === 4) return true; // field observation optional
  if (step === 5) return true; // photo optional
  return false;
}

/**
 * Pure "next" transition. Returns a new state object; never mutates.
 * - On step 4 it sets `pendingAnalysis: true` (the caller runs the async
 *   analysis, then dispatches COMPLETE_ANALYSIS).
 * - When the required selection for the current step is missing it sets
 *   `showError: true` and stays on the same step (inline validation).
 * - Otherwise it advances one step and clears the error.
 *
 * @param {{step:number, cropId?:string, partId?:string, symptomTypeId?:string, showError?:boolean}} state
 */
export function nextNav(state) {
  const step = state.step;
  if (step >= 6) return state;
  if (step === 5) return { ...state, pendingAnalysis: true, showError: false };
  if (!canAdvance(step, state)) return { ...state, showError: true };
  return { ...state, step: step + 1, showError: false };
}

/** Pure "back" transition. Step 1 is the floor; clears error. */
export function backNav(state) {
  if (state.step <= 1) return { ...state, showError: false };
  return { ...state, step: state.step - 1, showError: false, pendingAnalysis: false };
}

/** Transition applied after the async analysis resolves. */
export function completeAnalysis(state) {
  return { ...state, step: 6, pendingAnalysis: false, showError: false };
}

/**
 * Score a candidate disease against the selected symptom type + part.
 * Returns confidence 40..85. This is a symptom-rules heuristic, NOT a
 * calibrated model — see modelLimitations in the merger output.
 */
export function scoreDisease(disease, symptomTypeId, partId) {
  const st = SYMPTOM_TYPES.find((s) => s.id === symptomTypeId);
  const pool = [...(disease.symptomsBn || []), ...(disease.symptoms || [])];
  const text = pool.join(" ");

  // not_sure → flat low confidence for all candidates.
  if (!st || st.keys.length === 0) return 40;

  let typeHits = 0;
  for (const k of st.keys) if (text.includes(k)) typeHits += 1;
  let partHits = 0;
  const pk = PART_KEYS[partId] || [];
  for (const k of pk) if (text.includes(k)) partHits += 1;

  const conf = 40 + typeHits * 12 + partHits * 6;
  return Math.max(40, Math.min(85, conf));
}

/**
 * Build a ranked diagnosis from the structured inputs, then merge via
 * the Phase 5 diagnosisMerger (single symptom_wizard source → the merger
 * still dedups + assigns agreement + modelLimitations).
 *
 * `context` is OPTIONAL. When it is present it is a DiagnosisContext built
 * by buildDiagnosisContext() (crop database + live location + weather risk)
 * and its priors — the district, the current Bangla month and the risk
 * radar's top disease — nudge the candidate confidences. The priors are
 * conservative by construction: a matching candidate gains a few points,
 * a NON-matching candidate is NEVER penalised, and a candidate whose
 * taxonomy is unknown is never touched at all.
 *
 * When no context is passed the result is exactly what it was before the
 * context layer existed — the diagnosis never depends on the network.
 *
/**
 * Score a candidate disease against EVERY selected symptom type × organ
 * part combination and take the best. Empty type list (e.g. only
 * "নিশ্চিত নই") scores the flat 40 floor, exactly like the old single
 * "not_sure" path.
 */
export function scoreDiseaseMulti(disease, symptomTypeIds = [], organPartIds = []) {
  let best = 40;
  const organs = organPartIds.length ? organPartIds : [null];
  for (const typeId of symptomTypeIds) {
    for (const organId of organs) {
      best = Math.max(best, scoreDisease(disease, typeId, organId));
    }
  }
  return best;
}

/**
 * Build a ranked diagnosis from the structured inputs, then merge via
 * the Phase 5 diagnosisMerger (single symptom_wizard source → the merger
 * still dedups + assigns agreement + modelLimitations).
 *
 * The question model is the diagnostic-field-guide's own (see the
 * field-guide-native block above): `partIds` / `symptomIds` are the
 * guide's MULTI-select vocabularies and `leafPatterns` the পাতার-কোথায়
 * follow-up (কিনারায় maps onto the canonical `margin` symptom). The
 * legacy single ids (`partId`, `symptomTypeId`) and the old
 * `observation.leafAge` remain fully supported — the triage engine folds
 * them into the same canonical observation.
 *
 * `context` is OPTIONAL. When it is present it is a DiagnosisContext built
 * by buildDiagnosisContext() (crop database + live location + weather risk)
 * and its priors — the district, the current Bangla month and the risk
 * radar's top disease — nudge the candidate confidences. The priors are
 * conservative by construction: a matching candidate gains a few points,
 * a NON-matching candidate is NEVER penalised, and a candidate whose
 * taxonomy is unknown is never touched at all.
 *
 * When no context is passed the result is exactly what it was before the
 * context layer existed — the diagnosis never depends on the network.
 *
 * @param {{cropId?:string, partId?:string, partIds?:string[],
 *   symptomTypeId?:string, symptomIds?:string[], leafPatterns?:string[],
 *   observation?:Object, context?:Object,
 *   vision?:{prediction?:Object|null}|null}} input
 */
export function diagnose({
  cropId,
  partId,
  partIds,
  symptomTypeId,
  symptomIds,
  leafPatterns,
  observation,
  context,
  vision,
}) {
  // ── Layer 0: normalize the guide-native selections ─────────────────────
  // Unknown ids are dropped (never guessed); কিনারায় becomes the canonical
  // `margin` symptom; নিশ্চিত নই is an honest "no symptom evidence" and
  // never reaches the engine as a symptom id.
  const guidePartIds = normalizeGuidePartIds(partIds);
  const canonicalSymptomIds = normalizeGuideSymptomIds(symptomIds);
  const localization = normalizeLeafPatterns(leafPatterns);
  const marginLocalized = localization.includes("margin");
  const patternIds = localization.filter((id) => id !== "margin");
  const engineSymptomIds = marginLocalized ? [...canonicalSymptomIds, "margin"] : canonicalSymptomIds;
  const derivedOrgans = deriveOrganParts(guidePartIds);
  const organIds = [...derivedOrgans, ...(partId && !derivedOrgans.includes(partId) ? [partId] : [])];
  const symptomTypeIds = [...deriveSymptomTypes(canonicalSymptomIds), ...(symptomTypeId ? [symptomTypeId] : [])];

  // ── Layer 1: cause-group triage (the field guide's upstream screen) ──
  // Answers "what KIND of cause is this?" before the app commits to a
  // disease name. The triage also carries the field-verification checks.
  const triageObservation = buildTriageObservation({
    cropId,
    partIds: guidePartIds,
    partId,
    symptomIds: engineSymptomIds,
    symptomTypeId,
    leafPatterns: patternIds,
    ...(observation || {}),
  });
  const triage = triageCauses(triageObservation);

  // ── Layer 2: candidates (species engine ∪ crop disease database) ───────
  // The crop identity comes from the crop database: a canonical id when the
  // context resolved one, otherwise the id the farmer picked.
  const contextCropId = context && context.crop && context.crop.ok ? context.crop.canonicalId : null;
  const selection = resolveCropSelection(contextCropId || cropId);
  const canonicalId = selection.ok ? selection.canonicalId : cropId;
  const pool = buildCandidatePool({ canonicalId, cropDbKey: selection.cropDbKey });
  const candidates = pool.candidates;
  const coverage = groupSpeciesCoverage(triage, candidates);
  // When the top cause group has NO species-level entry in this crop (e.g.
  // nutrition, water, weather), the disease name cannot be the answer — so
  // the species layer is deliberately less confident and the group plus its
  // field checks stay the primary output.
  const groupPenalty = coverage.hasSpecies ? 0 : 8;

  // The crop disease database scores with its own matcher (IDF-weighted
  // symptom overlap), on top of the wizard's symptom rules. Every selected
  // canonical symptom + organ contributes its Bangla label; "নিশ্চিত নই"
  // contributes nothing (honest "no evidence").
  const userSymptoms = [
    ...canonicalSymptomIds.map((id) => symptomLabelBn(id)),
    ...organIds.map((id) => PARTS.find((p) => p.id === id)?.bn),
  ].filter(Boolean);
  const dbScores = scoreCropDbCandidates(selection.cropDbKey, userSymptoms);

  // Bangla evidence strings for what the farmer actually selected.
  const symptomTextBn = canonicalSymptomIds.map((id) => symptomLabelBn(id)).join(", ");
  const organTextBn = organIds
    .map((id) => PARTS.find((p) => p.id === id)?.bn)
    .filter(Boolean)
    .join(", ");
  const localizationTextBn = leafLocalizationLabelsBn(localization).join(", ");

  const matches = candidates
    .map((d) => {
      const rulesBase = scoreDiseaseMulti(d, symptomTypeIds, organIds);
      const dbMatch = dbScores.get(diseaseNameKey(d.name));
      const dbBase = dbMatch ? cropDbConfidence(dbMatch) : null;
      // Two independent heuristics — the more confident one is used.
      const base = dbBase === null ? rulesBase : Math.max(rulesBase, dbBase);
      const prior = applyTriagePrior(d, triage, base, { boost: 6 });
      let confidence = Math.max(40, Math.min(92, prior.confidence - groupPenalty));
      let contextPrior = null;
      if (context) {
        // The context priors only ever ADD confidence (never subtract), and
        // the ceiling keeps the wizard's own 92% cap.
        contextPrior = applyContextPriors(d, context, { baseConfidence: confidence, ceiling: 92 });
        confidence = contextPrior.confidence;
      }
      const evidence = [
        `${d.nameBn} — ${symptomTextBn || "লক্ষণ"}`,
        `ক্ষতিগ্রস্ত অংশ: ${organTextBn || ""}`,
        `উৎস: ${d.sourceLabelBn || "প্রজাতি ডেটাবেস"}`,
      ];
      if (localizationTextBn) {
        evidence.push(`পাতায় অবস্থান: ${localizationTextBn}`);
      }
      if (triage.top) {
        evidence.push(`কারণগোষ্ঠী স্ক্রিনিং: ${triage.top.nameBn} (${triage.top.score}টি মিলের সূত্র)`);
      }
      if (contextPrior && contextPrior.aligned) {
        evidence.push("প্রেক্ষাপট মিলেছে (জেলা / মাস / ঝুঁকি)");
      }
      return {
        diseaseId: d.id,
        // The merger takes source confidences as a 0..1 FRACTION and returns
        // a 0..100 merged value. Passing the 0..100 form here used to clamp
        // every candidate at 1.0, so the wizard always displayed "100%" and
        // the triage prior had no visible effect.
        confidence: confidence / 100,
        evidence,
      };
    })
    .sort((a, b) => b.confidence - a.confidence);

  // ── Layer 3: photo evidence (optional) ────────────────────────────
  // The photo is a SECOND, weaker source. It may corroborate a candidate
  // the knowledge base already offers, or contradict the candidates when
  // the model saw a healthy leaf. It never introduces a new disease, and
  // a photo the model could not read contributes nothing at all.
  const visionEvidence =
    vision && vision.prediction
      ? buildVisionEvidence({ prediction: vision.prediction, candidates, cropId: canonicalId })
      : null;
  if (visionEvidence && visionEvidence.contradictions.length > 0) {
    for (const m of matches) {
      m.contradicts = [...(m.contradicts || []), ...visionEvidence.contradictions];
    }
  }
  const sources = [{ source: "symptom_wizard", matches }];
  if (visionEvidence && visionEvidence.source) sources.push(visionEvidence.source);
  const merged = capMergedConfidence(mergeDiagnoses(sources));
  // Attach the full disease objects to each result for the UI.
  const byId = new Map(candidates.map((d) => [d.id, d]));
  const top = merged.topDisease ? byId.get(merged.topDisease.diseaseId) : null;
  const alternatives = merged.alternatives
    .map((a) => byId.get(a.diseaseId))
    .filter(Boolean)
    .slice(0, 2);
  return {
    merged,
    top,
    alternatives,
    candidatesCount: candidates.length,
    triage,
    triageCoverage: coverage,
    // The guide-native selections the diagnosis was made against (after
    // normalization: কিনারায় already folded into symptomIds as `margin`,
    // so the pattern list carries only the true spatial patterns).
    selections: {
      partIds: guidePartIds,
      symptomIds: engineSymptomIds,
      leafPatterns: patternIds,
      organParts: organIds,
      symptomTypes: symptomTypeIds,
    },
    // The context travels with the result so the UI can render exactly the
    // crop / location / risk the diagnosis was made against.
    context: context || null,
    // What the photo contributed — or why it contributed nothing. The UI
    // renders this so a photo can never look like evidence it was not.
    vision: visionEvidence,
    crop: selection,
    pool: {
      speciesCount: pool.speciesCount,
      cropDbCount: pool.cropDbCount,
      mergedCount: pool.mergedCount,
    },
  };
}

/**
 * Bengali display label for a crop id. The quick-pick list answers first;
 * anything else is resolved through the crop database. An unknown crop keeps
 * its own text — no other crop is ever substituted for it.
 */
export function cropLabelBn(cropId) {
  const quick = CROPS.find((c) => c.id === cropId);
  if (quick) return quick.bn;
  const resolved = resolveCropSelection(cropId);
  return resolved.labelBn || cropId;
}

// Structured Intake Wizard — navigation, inline validation, and no-photo flow.
// Acceptance review F4 / A6 items 1, 2, 4:
//   1. Back/forward navigation preserves selections; validation blocks advance.
//   2. Inline STEP_ERROR_BN flow fires on missing required inputs.
//   4. A symptom-only (no photo) diagnosis produces a complete result shape.
// Exercises the pure wizardLogic helpers (the same functions the .jsx uses).
import {
  CROPS,
  PARTS,
  SYMPTOM_TYPES,
  WIZARD_PARTS,
  WIZARD_SYMPTOMS,
  LEAF_LOCALIZATION_OPTIONS,
  STEP_REQUIRED,
  STEP_ERROR_BN,
  canAdvance,
  nextNav,
  backNav,
  completeAnalysis,
  diagnose,
  cropLabelBn,
} from "../../components/diagnose/wizardLogic.js";

let pass = 0,
  fail = 0;
function assert(cond, msg) {
  if (cond) pass++;
  else {
    fail++;
    console.error("FAIL:", msg);
  }
}

// ── A6.2: inline validation blocks advance on missing required inputs. ─────
// Step 1 with no crop → blocked, showError set, stays on step 1.
let s = { step: 1, cropId: null, partId: null, symptomTypeId: null, showError: false };
let n = nextNav(s);
assert(n.step === 1 && n.showError === true, "step 1 without crop blocks + shows error");
assert(STEP_ERROR_BN[1] && STEP_ERROR_BN[1].includes("ফসল"), "step 1 error copy present");

// Step 2 without part → blocked.
s = { step: 2, cropId: "rice", partId: null, symptomTypeId: null, showError: false };
n = nextNav(s);
assert(n.step === 2 && n.showError === true, "step 2 without part blocks + shows error");
assert(STEP_ERROR_BN[2] && STEP_ERROR_BN[2].includes("অংশ"), "step 2 error copy present");

// Step 3 without symptom → blocked.
s = { step: 3, cropId: "rice", partId: "leaf", symptomTypeId: null, showError: false };
n = nextNav(s);
assert(n.step === 3 && n.showError === true, "step 3 without symptom blocks + shows error");
assert(STEP_ERROR_BN[3] && STEP_ERROR_BN[3].includes("লক্ষণ"), "step 3 error copy present");

// canAdvance mirrors the gating.
assert(canAdvance(1, {}) === false, "canAdvance step1 false without crop");
assert(canAdvance(1, { cropId: "rice" }) === true, "canAdvance step1 true with crop");
assert(canAdvance(4, {}) === true, "field-observation step is always optional (canAdvance true)");
assert(canAdvance(5, {}) === true, "photo step is always optional (canAdvance true)");

// ── A6.1: forward navigation advances and preserves earlier selections. ───
s = { step: 1, cropId: null, partId: null, symptomTypeId: null, showError: false };
s = nextNav({ ...s, cropId: "rice" }); // select crop, advance
assert(s.step === 2 && s.cropId === "rice" && s.showError === false, "step 1→2 keeps crop, clears error");
s = nextNav({ ...s, partId: "leaf" });
assert(s.step === 3 && s.cropId === "rice" && s.partId === "leaf", "step 2→3 keeps crop + part");
s = nextNav({ ...s, symptomTypeId: "spots" });
assert(
  s.step === 4 && s.cropId === "rice" && s.partId === "leaf" && s.symptomTypeId === "spots",
  "step 3→4 keeps all selections",
);

// Step 4 (field observation, optional) → step 5 (photo, optional).
assert(STEP_REQUIRED[3] === false, "field-observation step is not required");
assert(STEP_REQUIRED[4] === false, "photo step is not required");
n = nextNav(s);
assert(n.step === 5 && !n.pendingAnalysis, "step 4 next → step 5 (observation is optional)");
// Step 5 (photo optional) → transitions to pendingAnalysis (no required input).
n = nextNav(n);
assert(n.pendingAnalysis === true && n.step === 5, "step 5 next → pendingAnalysis (photo optional)");
n = completeAnalysis(n);
assert(n.step === 6 && n.pendingAnalysis === false, "completeAnalysis → step 6 result");

// ── A6.1: back navigation preserves selections and clears errors. ─────────
let back = backNav({ step: 4, cropId: "rice", partId: "leaf", symptomTypeId: "spots", showError: true });
assert(back.step === 3 && back.showError === false, "back 4→3 clears error");
assert(
  back.cropId === "rice" && back.partId === "leaf" && back.symptomTypeId === "spots",
  "back preserves all selections",
);
// Step 4 → 2 directly (the review's example) still preserves selections.
back = backNav(backNav({ step: 4, cropId: "rice", partId: "leaf", symptomTypeId: "spots", showError: false }));
assert(back.step === 2 && back.cropId === "rice" && back.symptomTypeId === "spots", "back 4→2 preserves selections");
// Back at step 1 is a floor (no negative step).
back = backNav({ step: 1, cropId: "rice", showError: true });
assert(back.step === 1 && back.showError === false, "back at step 1 stays at 1, clears error");

// ── A6.4: no-photo (symptom-only) diagnosis produces a full result shape. ──
// The wizard runs diagnose() after the optional photo step; with no photo the
// result must still be complete (top + alternatives + merged + evidence).
const result = diagnose({ cropId: "rice", partId: "leaf", symptomTypeId: "spots" });
assert(!!result, "no-photo diagnosis returns a result");
assert(!!result.merged, "result carries merged diagnosis");
assert(!!result.top, "result has a top disease (symptom-only is sufficient)");
assert(typeof result.candidatesCount === "number" && result.candidatesCount > 0, "result has candidate count");
assert(Array.isArray(result.alternatives), "result has an alternatives array");
assert(result.merged.diagnosisStatus === "candidate", "no-photo result is a candidate (never a confirmed disease)");
assert(Array.isArray(result.merged.modelLimitations), "result carries modelLimitations");
// Evidence is present for the top disease (rendered in Step 5).
const topEvidence = result.merged.topDisease?.evidence;
assert(Array.isArray(topEvidence) && topEvidence.length > 0, "top disease carries supporting evidence");

// not_sure symptom still yields a (low-confidence) candidate, never empty.
const unsure = diagnose({ cropId: "tomato", partId: "leaf", symptomTypeId: "not_sure" });
assert(!!unsure.top, "not_sure symptom still produces a top candidate");

// ── Cause-group triage runs upstream of the species layer ─────────────────
// The field-guide triage answers "what KIND of cause?" before the app
// commits to a disease name, and it must reach the result payload.
const triaged = diagnose({
  cropId: "rice",
  partId: "leaf",
  symptomTypeId: "deform",
  observation: { leafAge: "young" },
});
assert(!!triaged.triage, "diagnose() returns the cause-group triage result");
assert(!!triaged.triageCoverage, "diagnose() reports the group's species coverage");
assert(triaged.triage.groups.length === 7, "all seven cause groups are returned");
assert(triaged.triage.top && triaged.triage.top.id === "viral", "mosaic on young leaves screens the viral group");
assert(
  triaged.merged.topDisease.evidence.some((e) => e.includes("কারণগোষ্ঠী")),
  "the triage result reaches the merged evidence lines",
);

// ── The merged confidence must be a real number, not saturated at 100% ────
// Source confidences are fractions (0..1); the merger returns 0..100.
// Passing the 0..100 form used to clamp every candidate at 1.0.
const fungalObs = diagnose({
  cropId: "rice",
  partId: "leaf",
  symptomTypeId: "spots",
  observation: { environment: "wet" },
});
assert(
  fungalObs.merged.confidence > 0 && fungalObs.merged.confidence < 100,
  `merged confidence is meaningful, not saturated at 100 (got ${fungalObs.merged.confidence})`,
);
assert(fungalObs.triage.top.id === "fungal", "leaf spots in wet weather screen the fungal group");
assert(fungalObs.triageCoverage.hasSpecies === true, "rice has fungal species entries");

// An observation pointing at a group with no species entry (pest) must make
// the species layer LESS confident — the disease name cannot be the answer.
const pestObs = diagnose({ cropId: "rice", partId: "leaf", symptomTypeId: "pest_damage" });
assert(pestObs.triage.top.id === "pest", "holes point at the pest group");
assert(pestObs.triageCoverage.hasSpecies === false, "the rice disease set has no pest-species entry");
assert(
  pestObs.merged.confidence < fungalObs.merged.confidence,
  `a pest-side observation lowers the species confidence (${pestObs.merged.confidence} < ${fungalObs.merged.confidence})`,
);

// Every structured crop id is a real crop offered in Step 1.
const cropIds = new Set(CROPS.map((c) => c.id));
for (const id of ["rice", "potato", "tomato", "brinjal", "chili", "mustard", "jute", "wheat", "onion", "maize"]) {
  assert(cropIds.has(id), `structured crop offered: ${id}`);
}
assert(PARTS.length === 5 && SYMPTOM_TYPES.length === 8, "5 parts + 8 symptom types present");
assert(cropLabelBn("rice") === "ধান", "cropLabelBn maps id → Bangla label");

// ── Field-guide-native MULTI-select (unified question model) ───────────────
// The wizard now asks the diagnostic-field-guide's own questions: the guide's
// 6-part grid (কচি পাতা/ডগা = upper leaves, পুরোনো পাতা = lower leaves) with
// multi-select, the guide's 13 canonical symptoms with multi-select, and the
// পাতায়-কোথায় spatial follow-up (কিনারায় / শিরা বরাবর / শিরার মাঝে).
assert(WIZARD_PARTS.length === 6 && WIZARD_SYMPTOMS.length === 13, "guide-native grids: 6 parts + 13 symptoms");
assert(
  LEAF_LOCALIZATION_OPTIONS.map((o) => o.id).join(",") === "margin,veins,interveinal,wholeblade",
  "leaf-localization options follow the guide's edge/vein reasoning",
);

assert(canAdvance(2, { partIds: ["young"] }) === true, "multi part selection passes the step-2 gate");
assert(canAdvance(2, { partIds: [] }) === false, "empty part selection is blocked");
assert(canAdvance(3, { symptomIds: ["yellow"] }) === true, "multi symptom selection passes the step-3 gate");
assert(canAdvance(3, {}) === false, "no symptom at all is blocked");
assert(canAdvance(2, { partId: "leaf" }) === true, "legacy single partId still passes the gate");

// "upper leaf or lower or both" — both IS a first-class answer: young + old
// are the guide's own two leaf rows, and multi-select makes "both" native.
const bothLeaves = diagnose({
  cropId: "rice",
  partIds: ["young", "old"],
  symptomIds: ["yellow"],
  leafPatterns: ["interveinal"],
});
assert(
  bothLeaves.triage.top && bothLeaves.triage.top.id === "nutrition",
  "yellowing across BOTH leaf ages with interveinal pattern screens nutrition",
);
assert(bothLeaves.triage.top.score >= 3, `nutrition accumulates its clue count (got ${bothLeaves.triage.top.score})`);
assert(
  bothLeaves.selections.partIds.join(",") === "young,old" &&
    bothLeaves.selections.symptomIds.join(",") === "yellow" &&
    bothLeaves.selections.leafPatterns.join(",") === "interveinal" &&
    bothLeaves.selections.organParts.join(",") === "leaf",
  "the result echoes the normalized guide-native selections (young+old → leaf)",
);

// কিনারায় (edge) maps onto the guide's canonical `margin` symptom — it is
// NOT a separate pattern id, exactly like the guide models edge burn.
const marginEdge = diagnose({
  cropId: "rice",
  partIds: ["old"],
  symptomIds: ["yellow"],
  leafPatterns: ["margin"],
});
assert(
  marginEdge.selections.symptomIds.includes("margin") && !marginEdge.selections.leafPatterns.includes("margin"),
  "edge localization becomes the canonical margin symptom",
);
assert(
  marginEdge.triage.groups.find((g) => g.id === "nutrition").score >= 1 &&
    marginEdge.triage.groups.find((g) => g.id === "weather").score >= 1,
  "margin burn feeds the nutrition AND weather groups like the guide's rules",
);
assert(
  marginEdge.merged.topDisease.evidence.some((e) => e.includes("পাতায় অবস্থান")),
  "the leaf-localization answer reaches the farmer-facing evidence lines",
);

// শিরা বরাবর (veins) → viral leaf-pattern clue (mosaic viruses show vein
// clearing/banding); unknown pattern ids are dropped, never guessed.
const veinsObs = diagnose({ cropId: "rice", partIds: ["young"], symptomIds: [], leafPatterns: ["veins", "bogus"] });
assert(veinsObs.triage.groups.find((g) => g.id === "viral").score >= 1, "vein-following symptoms give viral a clue");
assert(veinsObs.selections.leafPatterns.join(",") === "veins", "unknown localization ids are dropped");

// Multi-symptom species scoring works, and unknown/নিশ্চিত-নই inputs never
// reach the engine as (bogus) symptom evidence.
const multiSymptom = diagnose({ cropId: "rice", partIds: ["old"], symptomIds: ["spots", "webbing"] });
assert(!!multiSymptom.top, "multi-symptom diagnosis still produces a top candidate");
const bogusOnly = diagnose({ cropId: "rice", symptomIds: ["bogus", "not_sure"] });
assert(!!bogusOnly.top, "bogus / নিশ্চিত-নই-only input still yields an honest low-confidence candidate");
assert(bogusOnly.selections.symptomIds.length === 0, "bogus and not_sure never become symptom evidence");

console.log(`\nwizardNavigation.test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

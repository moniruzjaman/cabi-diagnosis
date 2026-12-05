// Cause Triage Engine tests — the field-guide port must behave like the
// source: a clue COUNT (never a probability), seven cause groups, zero
// score never means "ruled out", and a conservative prior that can nudge
// a species candidate but never remove or punish one.
import {
  buildTriageObservation,
  triageCauses,
  applyTriagePrior,
  groupSpeciesCoverage,
  causalTypeOf,
} from "../causeTriageEngine.js";
import {
  CAUSE_GROUPS,
  CAUSE_GROUP_RULES,
  CAUSE_GROUP_SIGNALS,
  TRIAGE_SYMPTOMS,
} from "../../data/fieldGuideCauseGroups.js";

let pass = 0,
  fail = 0;
function assert(cond, msg) {
  if (cond) {
    pass++;
  } else {
    fail++;
    console.error("FAIL:", msg);
  }
}

// ── Knowledge base integrity ─────────────────────────────────────────────
assert(CAUSE_GROUPS.length === 7, "seven cause groups ported");
assert(TRIAGE_SYMPTOMS.length === 13, "thirteen canonical symptoms ported");
const groupIds = new Set(CAUSE_GROUPS.map((g) => g.id));
assert(
  ["pest", "fungal", "bacterial", "viral", "nutrition", "water", "weather"].every((id) => groupIds.has(id)),
  "all seven expected group ids present",
);
for (const g of CAUSE_GROUPS) {
  assert(!!g.verifyBn && g.verifyBn.length > 20, "group carries field-verification guidance: " + g.id);
  assert(Array.isArray(g.causalTypes) && g.causalTypes.length > 0, "group bridges to a causal taxonomy: " + g.id);
  assert(!!CAUSE_GROUP_RULES[g.id], "group has a match matrix: " + g.id);
}
for (const rule of CAUSE_GROUP_SIGNALS) {
  assert(groupIds.has(rule.cause), "signal rule targets a known group: " + rule.id);
  assert(!!rule.reasonBn, "signal rule carries a Bangla reason: " + rule.id);
}

// ── buildTriageObservation ───────────────────────────────────────────────
const obs = buildTriageObservation({
  cropId: "rice",
  symptomTypeId: "deform",
  partId: "leaf",
  leafAge: "young",
  distribution: "patch",
  environment: "wet",
  onset: "after-weather",
});
assert(obs.symptoms.includes("mosaic"), "deform expands to the mosaic symptom");
assert(obs.symptoms.includes("curling"), "deform also expands to curling");
assert(obs.parts.includes("young"), "leaf age contributes the young part");
assert(!obs.parts.includes("leaf"), "the ambiguous 'leaf' part asserts no part evidence");
assert(obs.provided === 5, "all five observation dimensions counted");
assert(buildTriageObservation({ partId: "root" }).parts.includes("root"), "root part maps through");
assert(buildTriageObservation({ symptomTypeId: "not_sure" }).symptoms.length === 0, "not_sure yields no symptom");
assert(
  buildTriageObservation({ symptomTypeId: "pest_damage" }).symptoms.includes("holes"),
  "pest_damage maps to holes",
);

// ── Triage: viral (mosaic on young leaves) ───────────────────────────────
const viral = triageCauses(
  buildTriageObservation({ cropId: "brinjal", symptomTypeId: "deform", partId: "leaf", leafAge: "young" }),
);
assert(viral.top && viral.top.id === "viral", "mosaic on young leaves points at the viral group");
assert(viral.top.score >= 2, "viral scored on at least two clues");
assert(viral.top.band === "high" || viral.top.band === "medium", "viral lands in a usable confidence band");
assert(viral.top.verifyBn.length > 20, "the viral group carries field checks");

// ── Triage: water (wilting on young plants in wet soil) ──────────────────
const water = triageCauses(
  buildTriageObservation({ symptomTypeId: "wilt", partId: "leaf", leafAge: "young", environment: "wet" }),
);
assert(water.top && water.top.id === "water", "wilting on young plants in wet soil points at water");
assert(water.top.band === "high", "the conjunctive wet+wilting rule promotes the water group to high");
assert(
  water.top.reasons.some((r) => r.includes("ভেজা মাটিতে")),
  "the water group explains itself with the field guide's own reasoning",
);

// ── Triage: pest (holes + webbing) ───────────────────────────────────────
const pest = triageCauses(buildTriageObservation({ symptomTypeId: "pest_damage", partId: "leaf" }));
assert(pest.top && pest.top.id === "pest", "holes plus webbing point at the pest group");
assert(pest.top.band === "high", "holes+webbing is a high-confidence pest signal");

// ── Triage: nutrition (uniform yellowing of old leaves) ──────────────────
const nutrition = triageCauses(
  buildTriageObservation({
    cropId: "rice",
    symptomTypeId: "discolor",
    partId: "leaf",
    leafAge: "old",
    distribution: "uniform",
  }),
);
assert(nutrition.top && nutrition.top.id === "nutrition", "uniform yellowing of old leaves points at nutrition");
assert(
  nutrition.groups.find((g) => g.id === "fungal"),
  "every group is always present in the result (zero score ≠ ruled out)",
);
assert(
  nutrition.groups.some((g) => g.score === 0),
  "non-matching groups are listed with a zero score rather than dropped",
);

// ── Triage: bacterial (rot + ooze in wet conditions) ──────────────────────
const bacterial = triageCauses(buildTriageObservation({ symptomTypeId: "rot", partId: "stem", environment: "wet" }));
assert(bacterial.top && bacterial.top.id === "bacterial", "rot plus ooze in wet weather points at bacterial");

// ── The score is a clue count, never a probability ───────────────────────
assert(typeof nutrition.top.score === "number", "the score is numeric");
assert(nutrition.top.score <= 10, "the score stays a small clue count, not a percentage");
assert(nutrition.top.bandBn && nutrition.top.bandBn.length > 0, "the confidence band is labelled in Bangla");
assert(
  Array.isArray(nutrition.modelLimitations) && nutrition.modelLimitations.length >= 3,
  "model limitations are disclosed",
);
assert(
  nutrition.disclaimerBn.includes("সম্ভাব্যতার শতাংশ নয়"),
  "the disclaimer states the score is not a probability",
);

// ── An empty observation yields no group, and says so ─────────────────────
const empty = triageCauses(buildTriageObservation({}));
assert(empty.top === null, "no observation means no top group");
assert(empty.activeGroups.length === 0, "no observation means no active groups");
assert(empty.observationComplete === false, "an empty observation is flagged incomplete");

// ── causalTypeOf handles both host taxonomies ─────────────────────────────
assert(causalTypeOf({ causalType: "fungal" }) === "fungal", "diseaseEngine causalType read");
assert(causalTypeOf({ cause: "insect" }) === "insect", "cropDiseases cause read");
assert(causalTypeOf({}) === null, "a missing taxonomy stays unknown");
assert(causalTypeOf(null) === null, "a null disease stays unknown");

// ── applyTriagePrior is conservative ─────────────────────────────────────
const triage = triageCauses(
  buildTriageObservation({ cropId: "rice", symptomTypeId: "spots", partId: "leaf", environment: "wet" }),
);
const fungalPrior = applyTriagePrior({ causalType: "fungal" }, triage, 60);
assert(fungalPrior.confidence === 66, "a matching causal type is boosted");
assert(fungalPrior.aligned === true, "a matching causal type is reported as aligned");
const otherPrior = applyTriagePrior({ causalType: "viral" }, triage, 60);
assert(otherPrior.confidence === 60, "a non-matching causal type is NOT penalised");
assert(otherPrior.aligned === false, "a non-matching causal type is reported as not aligned");
const unknownPrior = applyTriagePrior({}, triage, 60);
assert(unknownPrior.confidence === 60, "an unknown causal type is never penalised");
assert(unknownPrior.aligned === null, "an unknown causal type reports no alignment");
const floored = applyTriagePrior({ causalType: "fungal" }, triage, 90);
assert(floored.confidence <= 92, "the prior respects the confidence ceiling");

// ── groupSpeciesCoverage: abiotic groups have no disease name ───────────
const abioticTriage = triageCauses(
  buildTriageObservation({
    cropId: "rice",
    symptomTypeId: "discolor",
    partId: "leaf",
    leafAge: "old",
    distribution: "uniform",
  }),
);
const coverage = groupSpeciesCoverage(abioticTriage, [{ id: "rice_blast", causalType: "fungal" }]);
assert(coverage.hasSpecies === false, "a nutrition-type group has no species-level entry for rice");

const bioticTriage = triageCauses(
  buildTriageObservation({ cropId: "rice", symptomTypeId: "spots", partId: "leaf", environment: "wet" }),
);
const fungalCoverage = groupSpeciesCoverage(bioticTriage, [{ id: "rice_blast", causalType: "fungal" }]);
assert(fungalCoverage.hasSpecies === true, "a fungal group does have species-level candidates");

// ── Leaf localization (পাতার কোন অংশে) — the app-level extension dimension ─
// শিরার মাঝে (interveinal) is the guide's "নির্দিষ্ট নকশার লক্ষণ" nutrition
// clue; unknown ids are dropped, and the localization counts as exactly ONE
// provided dimension however many patterns were selected.
const locObs = buildTriageObservation({
  cropId: "rice",
  symptomIds: ["yellow"],
  partIds: ["old"],
  leafPatterns: ["interveinal", "bogus"],
});
assert(locObs.leafPatterns.join(",") === "interveinal", "leafPatterns normalize: unknown ids dropped, order kept");
assert(locObs.provided === 3, `localization counts as one provided dimension (got ${locObs.provided})`);

const locTriage = triageCauses(locObs);
const nutritionGroup = locTriage.groups.find((g) => g.id === "nutrition");
assert(nutritionGroup.score >= 2, `interveinal yellowing scores nutrition (got ${nutritionGroup.score})`);
assert(
  nutritionGroup.matched.some((m) => m.dimension === "leaf-pattern" && m.value === "interveinal"),
  "the leaf-pattern clue is reported as its own explainable dimension",
);

const veinTriage = triageCauses(buildTriageObservation({ cropId: "rice", leafPatterns: ["veins"] }));
assert(
  veinTriage.groups.find((g) => g.id === "viral").matched.some((m) => m.dimension === "leaf-pattern"),
  "vein-following symptoms surface the viral group's leaf-pattern clue",
);

console.log(`\ncauseTriageEngine.test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

// Vision evidence — the photo's path into the diagnosis.
//
// THE RULES THIS SUITE PINS (the photo must never lie):
//   1. Only a validated model may contribute. Crops without one get a
//      truthful "not available" state, never a guess.
//   2. The model's score is a raw softmax output, NOT a probability of
//      disease. It is capped below 1.0 and always labelled as a hint.
//   3. A photo may corroborate a candidate the database already offers. It
//      never invents a disease the database does not know.
//   4. "Healthy" is evidence too — it contradicts the disease candidates.
//   5. A photo of a DIFFERENT crop is not evidence for this diagnosis.
import {
  buildVisionEvidence,
  planVisionEvidence,
  VISION_CONFIDENCE_CAP,
  HEALTHY_CONTRADICTION_MIN,
} from "../visionEvidence.js";
import { resolveCropSelection, buildCandidatePool } from "../../components/diagnose/cropDatabase.js";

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

function poolFor(label) {
  const sel = resolveCropSelection(label);
  assert(sel.ok, "the registry crop resolves: " + label);
  return buildCandidatePool({ canonicalId: sel.canonicalId, cropDbKey: sel.cropDbKey }).candidates;
}

function prediction(over = {}) {
  return {
    label: "Tomato_Early_blight",
    cropEn: "Tomato",
    cropBn: "টমাটো",
    diseaseEn: "Early Blight",
    diseaseBn: "আর্লি ব্লাইট",
    canonicalCropId: "tomato",
    confidence: 0.82,
    isHealthy: false,
    category: "fungal",
    ...over,
  };
}

// ── Routing: only validated crops may use a model ─────────────────────────
const tomatoPlan = planVisionEvidence("টমাটো / Tomato");
assert(tomatoPlan.available === true, "tomato has a validated engine");
assert(tomatoPlan.engine === "plantvillage", "tomato routes to the verified PlantVillage engine");
assert(tomatoPlan.cropId === "tomato", "the plan carries the canonical crop id");

const potatoPlan = planVisionEvidence("আলু / Potato");
assert(potatoPlan.available === true, "potato has a validated engine");

const ricePlan = planVisionEvidence("ধান (বোরো) / Rice - Boro");
assert(ricePlan.available === false, "rice has NO validated engine");
assert(ricePlan.engine === "unavailable", "rice fails closed");
assert(ricePlan.cropId === "rice", "the unavailable plan still names the crop");
assert(typeof ricePlan.reasonBn === "string" && ricePlan.reasonBn.length > 0, "the unavailable plan explains itself in Bangla");
assert(ricePlan.modelLabelBn === null, "an unavailable plan offers no model");

const autoPlan = planVisionEvidence(null);
assert(autoPlan.engine === "auto", "no crop hint routes to auto");

// The unverified ViT engine must never be reachable.
const vitPlan = planVisionEvidence("ধান (বোরো) / Rice - Boro");
assert(vitPlan.engine !== "vit", "the unverified ViT engine is never selected");

// ── No prediction ─────────────────────────────────────────────────────────
const none = buildVisionEvidence({ prediction: null, candidates: poolFor("টমাটো / Tomato"), cropId: "tomato" });
assert(none.ok === false, "no prediction produces no evidence");
assert(none.code === "NO_PREDICTION", "no prediction is reported as such");
assert(none.source === null, "no prediction yields no merger source");

// ── A photo of another crop is not evidence ───────────────────────────────
const mismatch = buildVisionEvidence({
  prediction: prediction({ canonicalCropId: "potato", cropEn: "Potato", cropBn: "আলু" }),
  candidates: poolFor("টমাটো / Tomato"),
  cropId: "tomato",
});
assert(mismatch.ok === false, "a crop mismatch produces no evidence");
assert(mismatch.code === "CROP_MISMATCH", "a crop mismatch is reported as such");
assert(mismatch.source === null, "a crop mismatch yields no merger source");
assert(mismatch.reasonBn.includes("আলু"), "the mismatch message names the crop the model saw");

// ── The matched case ──────────────────────────────────────────────────────
const tomatoPool = poolFor("টমাটো / Tomato");
const matched = buildVisionEvidence({ prediction: prediction(), candidates: tomatoPool, cropId: "tomato" });
assert(matched.ok === true, "a matched prediction is usable");
assert(matched.code === "MATCHED", "the matched case is reported as such");
assert(matched.source.source === "onnx", "the source id is the merger's onnx source");
assert(matched.source.matches.length === 1, "the source carries exactly one match");
assert(matched.source.matches[0].diseaseId === "tomato_early_blight", "the match points at the pool's own candidate id");
assert(
  matched.source.matches[0].confidence <= VISION_CONFIDENCE_CAP,
  "the model score never reaches 1.0 (" + matched.source.matches[0].confidence + ")",
);
assert(
  matched.source.matches[0].confidence > 0 && matched.source.matches[0].confidence <= 1,
  "the merger receives a 0..1 FRACTION, never a 0..100 value",
);
assert(
  matched.source.matches[0].evidence[0].includes("ইঙ্গিত মাত্র, প্রমাণ নয়"),
  "the evidence line says the photo is a hint, not proof",
);
assert(matched.contradictions.length === 0, "a disease match contradicts nothing");
assert(matched.notes.matchType === "exact", "the match type is recorded");

// The cap actually bites — and the value is pinned as a LITERAL, so
// raising the constant in the source cannot quietly raise the ceiling.
assert(VISION_CONFIDENCE_CAP === 0.95, "the published model-score cap is 0.95");
const capped = buildVisionEvidence({ prediction: prediction({ confidence: 1 }), candidates: tomatoPool, cropId: "tomato" });
assert(capped.source.matches[0].confidence === 0.95, "a 100% model score is capped at 0.95");
assert(capped.source.matches[0].confidence < 1, "the model score never reaches 1.0");

// Every disease class the verified model can output for tomato must map
// onto a candidate the database already offers.
for (const cls of [
  "Early Blight",
  "Late Blight",
  "Bacterial Spot",
  "Leaf Mold",
  "Septoria Leaf Spot",
  "Spider Mites",
  "Target Spot",
  "Tomato Yellow Leaf Curl",
  "Tomato Mosaic",
]) {
  const ev = buildVisionEvidence({
    prediction: prediction({ diseaseEn: cls, confidence: 0.7 }),
    candidates: tomatoPool,
    cropId: "tomato",
  });
  assert(ev.ok === true, "the model class maps to a candidate: " + cls + " (" + ev.code + ")");
  assert(ev.source !== null && ev.source.matches.length === 1, "the class produces one merger match: " + cls);
}

// ── "Healthy" contradicts ─────────────────────────────────────────────────
const healthy = buildVisionEvidence({
  prediction: prediction({ isHealthy: true, diseaseEn: "Healthy", confidence: 0.88 }),
  candidates: tomatoPool,
  cropId: "tomato",
});
assert(healthy.ok === true, "a confident healthy reading is usable");
assert(healthy.code === "HEALTHY", "the healthy case is reported as such");
assert(healthy.contradictions.length === 1, "a healthy reading contradicts the disease candidates");
assert(healthy.source === null, "a healthy reading names no disease, so it adds no merger source");

const unsureHealthy = buildVisionEvidence({
  prediction: prediction({ isHealthy: true, diseaseEn: "Healthy", confidence: HEALTHY_CONTRADICTION_MIN - 0.1 }),
  candidates: tomatoPool,
  cropId: "tomato",
});
assert(unsureHealthy.ok === false, "an unsure healthy reading is not used as evidence");
assert(unsureHealthy.contradictions.length === 0, "an unsure healthy reading contradicts nothing");

// ── A disease the database knows but the candidate pool does not ─────────
// The photo may only corroborate a candidate the pool already offers. If
// the pool does not carry that disease, the photo must not introduce it.
const withoutIt = buildVisionEvidence({
  prediction: prediction(),
  candidates: [{ id: "cropdb:tomato:some-other-disease", name: "Some Other Disease", nameBn: "অন্য রোগ" }],
  cropId: "tomato",
});
assert(withoutIt.ok === false, "a disease outside the candidate pool is not invented");
assert(withoutIt.code === "NO_CANDIDATE", "the missing-candidate case has its own code");
assert(withoutIt.source === null, "a missing candidate yields no merger source");
assert(withoutIt.contradictions.length === 0, "a missing candidate contradicts nothing");

// ── A disease the database does not know ─────────────────────────────────
const unknown = buildVisionEvidence({
  prediction: prediction({ diseaseEn: "Some Disease Nobody Has" }),
  candidates: tomatoPool,
  cropId: "tomato",
});
assert(unknown.ok === false, "a disease outside the database is not invented");
assert(unknown.source === null, "an unknown disease yields no merger source");

console.log("\nvisionEvidence.test: " + pass + " passed, " + fail + " failed");
if (fail > 0) process.exit(1);

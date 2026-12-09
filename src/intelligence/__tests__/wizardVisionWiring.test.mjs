// Wizard photo evidence — the WIRING.
//
// The unit suite (visionEvidence.test.mjs) pins the RULES. THIS suite pins
// the wiring, because the defect being fixed was not a rule problem: the
// wizard collected a photo, showed "✓ ছবি যোগ হয়েছে", and then computed a
// diagnosis that never saw the image. A rule test cannot catch that, so
// this suite drives diagnose() with a photo and reads the component source.
//
// THE DEFECT THIS PINS:
//   The photo step stored only the file NAME. The bytes were never read, the
//   model was never run, and the result was computed from crop + part +
//   symptom + observation + context alone — while the screen claimed a photo
//   had been added. Reinstating that behaviour must fail THIS suite.
import { readFileSync } from "node:fs";
import { diagnose, capMergedConfidence, WIZARD_CONFIDENCE_CEILING } from "../../components/diagnose/wizardLogic.js";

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

const BASE = { cropId: "tomato", partIds: ["leaf"], symptomIds: ["spots"] };

const PHOTO = {
  label: "Tomato_Early_blight",
  cropEn: "Tomato",
  cropBn: "টমাটো",
  diseaseEn: "Early Blight",
  diseaseBn: "আর্লি ব্লাইট",
  canonicalCropId: "tomato",
  confidence: 0.9,
  isHealthy: false,
  category: "fungal",
};

// ── Without a photo nothing changes ───────────────────────────────────────
const plain = diagnose(BASE);
assert(plain.merged.sources.length === 1 && plain.merged.sources[0] === "symptom_wizard", "no photo -> only the symptom source");
assert(plain.vision === null, "no photo -> the result carries no vision block");
assert(plain.merged.confidence <= WIZARD_CONFIDENCE_CEILING, "no photo -> the published ceiling holds");

// ── With a photo the model becomes a second source ────────────────────────
const withPhoto = diagnose({ ...BASE, vision: { prediction: PHOTO } });
assert(withPhoto.merged.sources.includes("onnx"), "a photo adds the merger's onnx source");
assert(withPhoto.merged.sources.includes("symptom_wizard"), "the symptom source is still there");
assert(withPhoto.merged.agreement !== "low", "two agreeing sources lift the agreement above 'low'");
assert(
  withPhoto.merged.topDisease.evidence.some((e) => e.includes("ছবির মডেল")),
  "the photo's evidence line reaches the result",
);
assert(
  withPhoto.merged.topDisease.evidence.some((e) => e.includes("ইঙ্গিত মাত্র, প্রমাণ নয়")),
  "the photo's evidence line says it is a hint, not proof",
);
assert(
  withPhoto.merged.verificationSteps.some((s) => s.includes("ছবি-শনাক্তকরণ")),
  "the merger's photo verification step reaches the result",
);
assert(withPhoto.merged.confidence <= WIZARD_CONFIDENCE_CEILING, "the published ceiling still holds with a photo");
assert(withPhoto.merged.diagnosisStatus === "candidate", "a photo never turns a candidate into a confirmed diagnosis");
assert(withPhoto.merged.modelLimitations.length > 0, "the model limitations are always present");
assert(withPhoto.vision !== null, "the result carries the vision block so the UI can explain itself");
assert(withPhoto.vision.ok === true, "the vision block reports success");

// The photo can change WHICH disease leads — but the result must still be a
// candidate with its limitations and its verification steps.
assert(withPhoto.merged.topDisease.sources.length >= 1, "the leading candidate names its sources");
assert(withPhoto.merged.uncertainty !== null, "the uncertainty block is always present");

// ── A photo of another crop changes NOTHING ──────────────────────────────
const wrongCrop = diagnose({
  ...BASE,
  vision: { prediction: { ...PHOTO, canonicalCropId: "potato", cropEn: "Potato", cropBn: "আলু" } },
});
assert(wrongCrop.merged.sources.length === 1, "a photo of another crop adds no source");
assert(
  JSON.stringify(wrongCrop.merged) === JSON.stringify(plain.merged),
  "a photo of another crop leaves the diagnosis byte-for-byte identical",
);
assert(wrongCrop.vision.ok === false, "the crop mismatch is reported as a failure");
assert(wrongCrop.vision.code === "CROP_MISMATCH", "the crop mismatch has its own code");

// ── A healthy reading contradicts the candidates ──────────────────────────
const healthy = diagnose({
  ...BASE,
  vision: { prediction: { ...PHOTO, isHealthy: true, diseaseEn: "Healthy", confidence: 0.9 } },
});
assert(healthy.merged.topDisease.evidenceAgainst.length > 0, "a healthy reading contradicts the candidates");
assert(healthy.merged.topDisease.hasContradictoryEvidence === true, "the contradiction is flagged on the result");
assert(healthy.merged.uncertainty.level === "high", "a disagreement raises the uncertainty to high");
assert(healthy.merged.sources.length === 1, "a healthy reading names no disease, so it adds no source");
assert(healthy.merged.diagnosisStatus === "candidate", "a contradiction never changes the candidate framing");

// ── The component wiring ──────────────────────────────────────────────────
const wizardSource = readFileSync(new URL("../../components/diagnose/StructuredIntakeWizard.jsx", import.meta.url), "utf8");

assert(
  !/onChange=\{\(e\) => setPhotoName\(e\.target\.files\?\.\[0\]\?\.name \|\| ""\)\}/.test(wizardSource),
  "the photo input no longer stores ONLY the file name",
);
assert(/onChange=\{onPhotoSelected\}/.test(wizardSource), "the photo input reads the file through onPhotoSelected");
assert(/readAsDataURL/.test(wizardSource), "the photo is actually read into a data URL");
assert(/classifyLeafSmart/.test(wizardSource), "the verified classifier is invoked");
assert(/import\("\.\.\/\.\.\/offline\/leafEnsemble\.js"\)/.test(wizardSource), "the vision runtime is loaded on demand");
assert(/vision: visionPrediction \? \{ prediction: visionPrediction \} : null/.test(wizardSource), "the prediction reaches diagnose()");
assert(/planVisionEvidence/.test(wizardSource), "the wizard asks the router what the crop may use");
assert(/result\.vision/.test(wizardSource), "the result panel shows what the photo contributed");
assert(
  !/ছবি যোগ হয়েছে/.test(wizardSource),
  "the old claim that a photo was 'added' is gone — the photo is now either analysed or plainly not used",
);

// ── The merge itself must go through the ceiling ─────────────────────────
// Pinned on the source: dropping the cap call would leave the exported
// helper intact (and therefore its own test green) while the published
// ceiling silently stopped applying to the merged result.
const logicSource = readFileSync(new URL("../../components/diagnose/wizardLogic.js", import.meta.url), "utf8");
assert(
  /capMergedConfidence\(mergeDiagnoses\(/.test(logicSource),
  "the merged result is passed through the confidence ceiling",
);
assert(
  /sources\.push\(visionEvidence\.source\)/.test(logicSource),
  "the vision source is pushed into the merger's source list",
);
assert(
  /m\.contradicts = \[\.\.\.\(m\.contradicts \|\| \[\]\), \.\.\.visionEvidence\.contradictions\]/.test(logicSource),
  "a contradicting photo reading reaches the merger's contradicts channel",
);

// ── The ceiling itself, pinned directly ──────────────────────────────────
// A photo source CAN push a merged number past the ceiling: the merger
// weights the photo at 0.5 and the symptom source at 0.3, so a photo at
// 0.95 plus a symptom score at 0.92 averages to 94. The published ceiling
// must hold even then.
const overCeiling = {
  confidence: 94,
  topDisease: { diseaseId: "x", confidence: 94, evidence: [], evidenceAgainst: [], sources: [] },
  alternatives: [{ diseaseId: "y", confidence: 95 }],
};
const capped = capMergedConfidence(overCeiling);
assert(capped.confidence === WIZARD_CONFIDENCE_CEILING, "the ceiling caps the merged confidence");
assert(capped.topDisease.confidence === WIZARD_CONFIDENCE_CEILING, "the ceiling caps the leading candidate too");
assert(capped.alternatives[0].confidence === WIZARD_CONFIDENCE_CEILING, "the ceiling caps the alternatives too");
assert(capped.topDisease.diseaseId === "x", "the cap changes nothing but the number");
assert(WIZARD_CONFIDENCE_CEILING === 92, "the published ceiling is 92");

const underCeiling = capMergedConfidence({ confidence: 40, topDisease: { confidence: 40 }, alternatives: [] });
assert(underCeiling.confidence === 40, "a number under the ceiling is untouched");
assert(underCeiling.topDisease.confidence === 40, "a candidate under the ceiling is untouched");

console.log("\nwizardVisionWiring.test: " + pass + " passed, " + fail + " failed");
if (fail > 0) process.exit(1);

// Offline diagnosis image-input regression tests — pin that the photo input
// accepts BOTH the camera and an existing gallery image on every diagnosis
// and field-observation surface.
//
// THE DEFECT: a single file input with `capture="environment"` forces the
// CAMERA on Android and blocks choosing an already-taken photo from the
// gallery. The 6-step structured wizard's photo step (the primary offline
// diagnosis flow) and the CaseManager observation form both shipped that
// way, so farmers could not diagnose from a photo they already had. The
// legacy leaf-frame form already wires a separate gallery input
// (galleryRef) — these tests pin that too so it cannot regress.
//
// The components are React/JSX, so a plain-node suite pins the fix by
// reading the sources (same technique as diagnosisResultToneRegression
// and shellPositionRegression):
//   - the wizard must expose separate camera (capture) and gallery
//     (NO capture) inputs, both accept="image/*", both wired to buttons;
//   - the legacy form's galleryRef input must stay capture-free;
//   - CaseManager's observation photo input must not force the camera.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
function readSrc(rel) {
  return readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
}
function inputBlock(src, refName) {
  return src.match(new RegExp(`<input\\s+ref=\\{${refName}\\}[\\s\\S]*?/>`))?.[0] || "";
}

// ── 1. Wizard photo step: camera + gallery as separate inputs ──────────────
const wizard = readSrc("../../components/diagnose/StructuredIntakeWizard.jsx");

const cameraBlock = inputBlock(wizard, "cameraInputRef");
const galleryBlock = inputBlock(wizard, "galleryInputRef");
assert(cameraBlock !== "", "wizard must declare a cameraInputRef input");
assert(galleryBlock !== "", "wizard must declare a galleryInputRef input");
assert(/capture="environment"/.test(cameraBlock), 'the wizard CAMERA input keeps capture="environment"');
assert(
  galleryBlock !== "" && !/capture/.test(galleryBlock),
  "the wizard GALLERY input must NOT have a capture attribute (that is what blocked gallery on Android)",
);
assert(
  /accept="image\/\*"/.test(cameraBlock) && /accept="image\/\*"/.test(galleryBlock),
  "both wizard inputs accept image/*",
);
assert(
  wizard.includes("onClick={() => galleryInputRef.current?.click()}"),
  "a wizard button must open the gallery input",
);
assert(
  wizard.includes("onClick={() => cameraInputRef.current?.click()}"),
  "a wizard button must open the camera input",
);
assert(/গ্যালারি থেকে/.test(wizard), "the gallery button must be labelled in Bangla for farmers");
// Exactly one capture remains in the whole wizard — the camera input.
assert(
  (wizard.match(/capture="environment"/g) || []).length === 1,
  "the wizard must contain exactly one capture attribute (camera input only)",
);

// ── 2. Legacy leaf-frame form: the gallery path stays intact ────────────────
const app = readSrc("../../App.jsx");
const legacyGallery = inputBlock(app, "galleryRef");
assert(legacyGallery !== "", "App.jsx legacy form keeps a dedicated galleryRef input");
assert(legacyGallery !== "" && !/capture/.test(legacyGallery), "the legacy galleryRef input must stay capture-free");
assert(/accept="image\/\*"/.test(legacyGallery), "the legacy gallery input accepts image/*");
assert(
  app.includes("onClick={() => galleryRef.current?.click()}"),
  "the legacy 🖼️ গ্যালারি button must open galleryRef",
);

// ── 3. CaseManager observation photo: must not force the camera ─────────────
const caseManager = readSrc("../../components/cases/CaseManager.jsx");
assert(
  !(caseManager.match(/capture="environment"/g) || []).length,
  "CaseManager observation photo input must not force the camera (capture removed → OS offers camera AND gallery)",
);
const obsBlock = inputBlock(caseManager, "obsFileRef");
assert(obsBlock !== "" && /accept="image\/\*"/.test(obsBlock), "the observation photo input still accepts image/*");

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

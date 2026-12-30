// Regression coverage for the structured offline wizard's no-species-match path.
// The cause-group triage is useful even when this crop has no species-level
// disease entry. The UI must not replace that result with an empty state.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const wizard = readFileSync(
  fileURLToPath(new URL("../../components/diagnose/StructuredIntakeWizard.jsx", import.meta.url)),
  "utf8",
);

let pass = 0;
let fail = 0;
function assert(condition, message) {
  if (condition) pass++;
  else {
    fail++;
    console.error("FAIL:", message);
  }
}

assert(
  wizard.includes("{!result ? (") && !wizard.includes("{!result || !result.top ? ("),
  "the result screen must distinguish a missing result from a valid triage-only result",
);

const triageAt = wizard.indexOf("<CauseGroupTriagePanel");
const speciesGateAt = wizard.indexOf("{result.top && (");
assert(triageAt >= 0 && speciesGateAt > triageAt, "cause-group triage must render before the species-only section");

const fallbackAt = wizard.indexOf("নির্দিষ্ট রোগের নাম মেলেনি");
assert(fallbackAt > triageAt && fallbackAt < speciesGateAt, "triage-only results must explain that no species-level match exists");

const speciesCardAt = wizard.indexOf("<DiseaseResultCard d={result.top}");
assert(speciesCardAt > speciesGateAt, "a disease card must only render when a species-level candidate exists");

assert(
  wizard.includes("এই সংস্করণে ছবি স্বয়ংক্রিয়ভাবে বিশ্লেষণ হয় না"),
  "the photo step must not imply that the selected image was analyzed",
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

import {
  clearDiagnosisDraft,
  DIAGNOSIS_DRAFT_STORAGE_KEY,
  readDiagnosisDraft,
  sanitizeDiagnosisDraft,
  writeDiagnosisDraft,
} from "../diagnosisDraft.js";

const store = new Map();
const storage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
let pass = 0, fail = 0;
function assert(value, label) {
  if (value) pass++;
  else { fail++; console.error("FAIL:", label); }
}
const now = 1_800_000_000_000;
const input = {
  step: 4, cropId: "rice", cropDisplay: "ধান (বোরো)", partIds: ["leaf", "leaf"],
  symptomIds: ["spot"], leafPatterns: ["edge"],
  observation: { distribution: "patchy", environment: "humid", onset: "recent", extra: "ignored" },
  photoName: "private-farm-photo.jpg", coords: { lat: 23.7, lon: 90.4 }, result: { private: true },
};
assert(writeDiagnosisDraft(input, storage, now), "writes a non-empty draft");
const saved = readDiagnosisDraft(storage, now + 1000);
assert(saved?.cropId === "rice" && saved.step === 4, "reads crop and step");
assert(saved.partIds.length === 1, "deduplicates selections");
assert(!("photoName" in saved) && !("coords" in saved) && !("result" in saved), "does not persist file names, GPS or results");
assert(saved.observation.extra === undefined, "whitelists observation fields");
assert(sanitizeDiagnosisDraft({ step: 99 }).step === 5, "clamps step to supported range");
assert(readDiagnosisDraft(storage, now + 30 * 24 * 60 * 60 * 1000 + 1) === null, "expires drafts after 30 days");
assert(!store.has(DIAGNOSIS_DRAFT_STORAGE_KEY), "expired draft is removed");
writeDiagnosisDraft(input, storage, now);
assert(clearDiagnosisDraft(storage) && readDiagnosisDraft(storage, now) === null, "clears draft");
assert(!writeDiagnosisDraft({}, storage, now), "does not store an empty draft");
console.log(`\n${pass} passed, ${fail} failed — diagnosisDraft`);
if (fail) process.exit(1);

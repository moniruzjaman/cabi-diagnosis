// Diagnosis context WIRING tests — asserts that the crop database, the live
// geolocation and the weather risk are actually ACTIVE inside the intake
// wizard:
//   - every crop selection is resolved through the crop database (quick
//     picks AND registry display strings);
//   - the candidate pool is the UNION of the species engine and the crop
//     disease database, with a source flag on every candidate;
//   - a crop-database disease gets a namespaced synthetic id and its
//     `cause` is mapped onto the triage taxonomy ("insect" -> "pest");
//   - a crop-database candidate has NO district / month taxonomy, so the
//     context priors never boost it and never penalise it;
//   - diagnose() takes an OPTIONAL context: with one, the priors nudge the
//     ranking; without one, the result is exactly what it was before.
import {
  resolveCropSelection,
  buildCandidatePool,
  scoreCropDbCandidates,
  cropDbConfidence,
  searchCropRegistry,
  cropRegistryGroups,
  CROP_REGISTRY_COUNT,
  CROP_DB_SOURCE,
  SPECIES_SOURCE,
} from "../../components/diagnose/cropDatabase.js";
import { diagnose } from "../../components/diagnose/wizardLogic.js";
import { buildDiagnosisContext, applyContextPriors } from "../diagnosisContext.js";
import { getDiseasesByCrop } from "../diseaseEngine.js";
import { CROP_FLAT } from "../../data/cropRegistry.js";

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

// ── Crop identity through the crop database ───────────────────────────────
const rice = resolveCropSelection("rice");
assert(rice.ok === true, "a quick-pick id resolves in the crop database");
assert(rice.canonicalId === "rice", "the quick pick resolves to its canonical id");
assert(rice.labelBn === "ধান", "the quick pick carries its Bangla label");
assert(rice.registryGroup !== null, "the quick pick knows its registry group");

const boro = resolveCropSelection("ধান (বোরো) / Rice - Boro");
assert(boro.ok === true, "a registry display string resolves");
assert(boro.canonicalId === "rice", "the registry row resolves to the canonical crop id");
assert(boro.season === "boro", "the registry row keeps its season");
assert(boro.labelBn === "ধান (বোরো)", "the registry row keeps its full Bangla label");
assert(boro.registryGroup === "ধান / Rice", "the registry row knows its group");
assert(boro.cropDbKey === "ধান", "the registry row maps onto the crop disease database");

const unknown = resolveCropSelection("অজানা ফসল");
assert(unknown.ok === false, "an unknown crop does not resolve");
assert(unknown.canonicalError === "unknown", "an unknown crop reports its reason");
assert(unknown.canonicalId === null, "an unknown crop has no canonical id");
assert(unknown.cropDbKey === null, "an unknown crop has no crop-database key");

const empty = resolveCropSelection("");
assert(empty.ok === false && empty.canonicalError === "empty", "an empty crop reports 'empty'");

// Never fall through to another crop's disease set.
const blackPepper = resolveCropSelection("black_pepper");
assert(blackPepper.ok === true, "black pepper resolves");
assert(blackPepper.cropDbKey === null, "black pepper never borrows chili's crop-database entry");
const chili = resolveCropSelection("chili");
assert(chili.cropDbKey === "মরিচ", "chili maps onto its own crop-database entry");
const riceDbKey = resolveCropSelection("rice").cropDbKey;
assert(riceDbKey !== chili.cropDbKey, "two crops never share one crop-database key");

// ── The registry picker data ──────────────────────────────────────────────
const groups = cropRegistryGroups();
assert(groups.length === 19, "the registry has 19 categories");
assert(CROP_REGISTRY_COUNT === CROP_FLAT.length, "the registry row count matches the registry itself");
assert(groups[0].items.length > 0, "the first category has rows");
const hits = searchCropRegistry("ধান");
assert(hits.length > 0 && hits[0].items.length > 0, "the registry is searchable in Bangla");
assert(searchCropRegistry("rice").length > 0, "the registry is searchable in English");
assert(searchCropRegistry("এমনকিছুনেইনেই").length === 0, "a search with no hit returns nothing");

// ── The candidate pool = species engine ∪ crop database ───────────────────
const pool = buildCandidatePool({ canonicalId: "rice", cropDbKey: "ধান" });
const speciesIds = getDiseasesByCrop("rice").map((d) => d.id);
for (const id of speciesIds) {
  assert(
    pool.candidates.some((c) => c.id === id),
    `the species candidate ${id} is in the pool`,
  );
}
assert(pool.speciesCount === speciesIds.length, "the species count matches the engine");
assert(pool.cropDbCount > 0, "the crop database contributes candidates of its own");
assert(pool.mergedCount > 0, "diseases present in both databases are merged into one candidate");

const blast = pool.candidates.find((c) => c.id === "rice_blast");
assert(!!blast, "the blast candidate is present");
assert(blast.sources.includes(SPECIES_SOURCE), "the blast candidate comes from the species engine");
assert(blast.sources.includes(CROP_DB_SOURCE), "the blast candidate also comes from the crop database");
assert(blast.sourceLabelBn.length > 0, "the candidate carries a Bangla source label");

const tungro = pool.candidates.find((c) => c.name === "Rice Tungro");
assert(!!tungro, "a crop-database-only disease is in the pool");
assert(tungro.id.startsWith("cropdb:"), "a crop-database disease gets a namespaced synthetic id");
assert(tungro.id.includes("rice"), "the synthetic id carries the crop");
assert(tungro.causalType === "viral", "the crop database's cause is mapped onto the causalType taxonomy");
assert(Array.isArray(tungro.districts) && tungro.districts.length === 0, "no district taxonomy is invented");
assert(Array.isArray(tungro.seasonality) && tungro.seasonality.length === 0, "no month taxonomy is invented");

// "insect" maps onto the triage taxonomy's "pest".
const tomatoPool = buildCandidatePool({ canonicalId: "tomato", cropDbKey: "টমেটো" });
const mites = tomatoPool.candidates.find((c) => c.name === "Spider Mites");
assert(!!mites, "the crop-database pest entry is in the pool");
assert(mites.causalType === "pest", "an insect entry is mapped onto 'pest'");

// A crop with no crop-database entry falls back to the species engine alone.
const lentilPool = buildCandidatePool({ canonicalId: "lentil", cropDbKey: null });
assert(lentilPool.cropDbCount === 0, "no crop-database candidates are invented");
assert(lentilPool.candidates.length === lentilPool.speciesCount, "the pool is the species engine only");

// Even if the optional crop catalogue has no entry for a supported species
// crop, the independent species engine remains available.
const missingCropDataPool = buildCandidatePool({ canonicalId: "rice", cropDbKey: "__missing_crop_data__" });
assert(missingCropDataPool.cropDbCount === 0, "an unavailable crop-database key contributes no candidates");
assert(
  missingCropDataPool.candidates.length === missingCropDataPool.speciesCount && missingCropDataPool.speciesCount > 0,
  "the species engine still supplies candidates when crop-database enrichment is unavailable",
);

// ── The crop-database scorer ──────────────────────────────────────────────
const scores = scoreCropDbCandidates("ধান", ["দাগ", "পাতা"]);
assert(scores.size > 0, "the crop-database matcher returns scores");
const dbScore = scores.get("riceblast");
assert(!!dbScore, "the score is keyed by the disease name");
assert(dbScore.matchRatio >= 0 && dbScore.matchRatio <= 1, "the match ratio stays within 0..1");
assert(cropDbConfidence({ matchRatio: 0 }) === 40, "no match → the floor confidence");
assert(cropDbConfidence({ matchRatio: 1 }) === 85, "a full match → the ceiling confidence");
assert(scoreCropDbCandidates(null, ["দাগ"]).size === 0, "no crop-database key → no scores");

// ── diagnose(): the context is OPTIONAL ───────────────────────────────────
const plain = diagnose({ cropId: "rice", partId: "leaf", symptomTypeId: "spots" });
assert(!!plain.top, "a diagnosis without a context still works");
assert(plain.context === null, "no context in → no context out");
assert(plain.candidatesCount === 5, "rice pools the four species diseases plus one crop-database disease");
assert(plain.pool.speciesCount === 4, "the pool reports the species count");
assert(plain.pool.cropDbCount === 1, "the pool reports the crop-database-only count");

// With a context the priors are applied and the context travels with it.
const context = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: { lat: 24.3, lng: 90.4, accuracy: 8 },
});
const withContext = diagnose({
  cropId: "rice",
  partId: "leaf",
  symptomTypeId: "spots",
  context,
});
assert(withContext.context === context, "the context travels with the result");
assert(withContext.candidatesCount === plain.candidatesCount, "the context does not change the pool size");
assert(
  withContext.merged.confidence >= plain.merged.confidence,
  "the context priors never lower the confidence",
);

// The crop-database-only candidate has an unknown taxonomy → the priors
// must not boost it and must not penalise it.
const tungroCandidate = buildCandidatePool({ canonicalId: "rice", cropDbKey: "ধান" }).candidates.find(
  (c) => c.name === "Rice Tungro",
);
assert(!!tungroCandidate, "the crop-database candidate is available for the prior check");
const unknownPrior = applyContextPriors(tungroCandidate, context, { baseConfidence: 60 });
assert(unknownPrior.confidence === 60, "an unknown taxonomy is never boosted");
assert(unknownPrior.confidence === 60, "an unknown taxonomy is never penalised");
assert(unknownPrior.districtAligned === null, "an unknown district taxonomy reports no alignment");
assert(unknownPrior.seasonalAligned === null, "an unknown month taxonomy reports no alignment");
assert(unknownPrior.aligned === null, "a fully unknown candidate reports no alignment");

console.log(`\ndiagnosisContextWiring.test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

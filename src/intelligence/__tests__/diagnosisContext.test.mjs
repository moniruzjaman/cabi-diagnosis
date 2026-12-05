// Diagnosis Context Engine tests — asserts:
//  - an unknown / empty crop is reported, never guessed;
//  - a registry display string resolves to a canonical crop + registry group;
//  - a district comes from nearestDistrict() only, and bad coords stay null;
//  - a 5 km reading is rejected and reported as low precision;
//  - no weather → NO risk score anywhere in the context;
//  - district + month priors pick the right diseases;
//  - applyContextPriors boosts a match, never penalises a non-match and
//    never touches a candidate whose taxonomy is unknown.
import {
  buildDiagnosisContext,
  resolveCropContext,
  resolveGeoContext,
  resolveRiskContext,
  buildContextPriors,
  applyContextPriors,
  currentBengaliMonth,
  CONTEXT_PRIOR_BOOSTS,
} from "../diagnosisContext.js";
import { DISTRICT_COORDS } from "../districtCoords.js";
import { getDiseasesByCrop } from "../diseaseEngine.js";
import { BENGALI_MONTHS } from "../../data/cropCalendar.js";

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

/** A full weather payload — the shape fetchWeather() returns. */
function makeWeather(overrides = {}) {
  return {
    current: {
      temperature: 27,
      humidity: 92,
      windSpeed: 5,
      windGusts: 10,
      precipitation: 3,
      precipitationProbability: 70,
      cloudCover: 80,
      visibility: 5,
      uvIndex: 4,
      dewPoint: 24,
      pressure: 1010,
      weatherCode: 3,
      isDay: true,
      feelsLike: 30,
      ...overrides.current,
    },
    hourly: Array.from({ length: 24 }, (_, i) => ({
      time: `2026-11-18T${String(i).padStart(2, "0")}:00`,
      temperature: 27,
      humidity: 92,
      windSpeed: 5,
      precipitation: 0.1,
      precipitationProbability: 70,
      cloudCover: 80,
      uvIndex: 4,
      dewPoint: 24,
      weatherCode: 3,
      pressure: 1010,
      visibility: 5,
      feelsLike: 30,
      windDirection: 0,
    })),
    daily: Array.from({ length: 7 }, (_, i) => ({
      date: `2026-11-${String(18 + i).padStart(2, "0")}`,
      weatherCode: 3,
      tempMax: 30,
      tempMin: 22,
      tempApparentMax: 32,
      tempApparentMin: 20,
      sunrise: "",
      sunset: "",
      precipitationSum: 5,
      precipitationProbabilityMax: 70,
      windSpeedMax: 10,
      windGustsMax: 15,
      windDirectionDominant: 0,
      uvIndexMax: 6,
      et0Sum: 4,
      growingDegreeDays: 16,
    })),
    agriculturalIndices: {
      et0: 4,
      gdd: 16,
      hni: 0,
      cni: 0,
      leafWetnessHours: 12,
      soilMoistureDeficit: 0,
      chillHours: 0,
      dewPoint: 24,
      vaporPressureDeficit: 0.5,
      solarRadiation: 100,
      ...overrides.agriculturalIndices,
    },
    location: { latitude: 23.8, longitude: 90.4, name: "Dhaka", country: "BD" },
    fetchedAt: overrides.fetchedAt ?? new Date().toISOString(),
  };
}

/** Every numeric value carried by a key that looks like a score. */
function collectScores(node, path = "", found = []) {
  if (!node || typeof node !== "object") return found;
  for (const [key, value] of Object.entries(node)) {
    const here = path ? path + "." + key : key;
    if (/score/i.test(key)) found.push({ path: here, value });
    if (value && typeof value === "object") collectScores(value, here, found);
  }
  return found;
}

const RICE_POOL = getDiseasesByCrop("rice");
const BLAST = RICE_POOL.find((d) => d.id === "rice_blast");
const BLIGHT = RICE_POOL.find((d) => d.id === "bacterial_leaf_blight");
const NATORE = DISTRICT_COORDS["নাটোর"];
const FEBRUARY = new Date(2026, 1, 10); // মাঘ — rice_blast's peak season

// ── Crop identity ─────────────────────────────────────────────────────────
const unknownCrop = resolveCropContext("অজানা ফসল");
assert(unknownCrop.ok === false, "an unknown crop string does not resolve");
assert(unknownCrop.canonicalError === "unknown", "an unknown crop reports the 'unknown' reason");
assert(unknownCrop.canonicalId === null, "an unknown crop has no canonical id");
assert(unknownCrop.labelBn === null && unknownCrop.labelEn === null, "an unknown crop has no labels");
assert(unknownCrop.dbDiseaseCount === 0, "an unknown crop has no disease records");
assert(resolveCropContext(null).ok === false, "a null crop does not resolve");
assert(resolveCropContext(null).canonicalError === "empty", "a null crop reports the 'empty' reason");
assert(resolveCropContext(undefined).ok === false, "an undefined crop does not resolve");
assert(resolveCropContext("").canonicalError === "empty", "an empty crop reports the 'empty' reason");
assert(resolveCropContext("   ").canonicalError === "empty", "a blank crop reports the 'empty' reason");
assert(resolveCropContext("pepper").canonicalError === "ambiguous", "an ambiguous crop reports the 'ambiguous' reason");

const boro = resolveCropContext("ধান (বোরো) / Rice - Boro");
assert(boro.ok === true, "a registry display string resolves");
assert(boro.canonicalId === "rice", "the registry display string resolves to the canonical crop id");
assert(boro.season === "boro", "the season survives the resolution");
assert(boro.registryGroup !== null && boro.registryGroup.length > 0, "the registry group is populated");
assert(boro.registryGroup === "ধান / Rice", "the registry group is the group the crop is listed under");
assert(boro.registry === true, "rice is registry-backed");
assert(boro.labelBn === "ধান (বোরো)", "the Bangla label keeps the variety");
assert(boro.dbDiseaseCount > 0, "the crop disease database has entries for the crop");
assert(boro.engineDiseaseCount > 0, "the species engine has entries for the crop");
assert(resolveCropContext("rice").ok === true, "a canonical id resolves");
assert(resolveCropContext("rice").canonicalId === "rice", "a canonical id resolves to itself");
assert(resolveCropContext({ id: "rice" }).canonicalId === "rice", "a crop object resolves through its id");
assert(resolveCropContext({ bn: "ধান" }).canonicalId === "rice", "a crop object resolves through its Bangla label");

// ── Geo ───────────────────────────────────────────────────────────────────
const goodGeo = resolveGeoContext({ lat: NATORE.lat, lng: NATORE.lng, accuracy: 10 });
assert(goodGeo.available === true, "valid coordinates are available");
assert(goodGeo.district === "নাটোর", "the district comes from the nearest-district lookup");
assert(goodGeo.usable === true, "a precise reading is usable");
assert(goodGeo.accuracyTier === "medium", "a 10 m reading is the medium tier");
assert(goodGeo.accuracyTierBn.length > 0, "the accuracy tier is labelled in Bangla");
assert(goodGeo.labelBn.includes("নাটোর"), "the geo label names the district");

const badGeo = resolveGeoContext({ lat: 120, lng: 400, accuracy: 10 });
assert(badGeo.district === null, "out-of-range coordinates resolve to no district");
assert(badGeo.available === false, "out-of-range coordinates are not available");
assert(badGeo.usable === false, "out-of-range coordinates are not usable");
assert(resolveGeoContext({}).district === null, "no coordinates resolve to no district");
assert(resolveGeoContext({ lat: NaN, lng: 90.41 }).district === null, "a NaN latitude resolves to no district");
assert(
  resolveGeoContext({ lat: "23.81", lng: "90.41", accuracy: "10" }).district === "ঢাকা",
  "numeric strings resolve",
);

const roughGeo = resolveGeoContext({ lat: 23.81, lng: 90.41, accuracy: 5000 });
assert(roughGeo.usable === false, "a 5 km reading is not usable");
assert(roughGeo.rejected === true, "a 5 km reading is rejected outright");
assert(roughGeo.accuracyTier === "rejected", "a 5 km reading is the rejected tier");
assert(roughGeo.precisionTier === "low", "a 5 km reading is reported at the low precision band");
assert(roughGeo.precisionTierBn === "কম নির্ভুলতা", "a 5 km reading carries the low-precision tier label");
assert(roughGeo.district === "ঢাকা", "the district is still reported next to the rejected reading");

const flatGeo = buildDiagnosisContext({
  crop: "rice",
  latitude: NATORE.lat,
  longitude: NATORE.lng,
  accuracyMeters: 10,
});
assert(flatGeo.geo.district === "নাটোর", "flat latitude/longitude fields resolve to a district");
assert(flatGeo.geo.usable === true, "flat latitude/longitude fields are usable");
const nestedGeo = buildDiagnosisContext({
  crop: "rice",
  position: { lat: NATORE.lat, lng: NATORE.lng, accuracy: 10 },
});
assert(nestedGeo.geo.district === "নাটোর", "a nested position resolves to a district");

// ── Risk: no weather, no score ───────────────────────────────────────────
const noWeather = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: { lat: NATORE.lat, lng: NATORE.lng, accuracy: 10 },
  weather: null,
});
assert(noWeather.risk.available === false, "no weather → the risk is not available");
assert(noWeather.risk.overallRiskScore === null, "no weather → no risk score");
assert(noWeather.risk.riskLevel === "unknown", "no weather → the risk level is unknown");
assert(noWeather.risk.dataFreshness === "unavailable", "no weather → the data freshness is unavailable");
assert(noWeather.risk.scoutingAction === null, "no weather → no scouting action");
assert(noWeather.risk.topDiseaseId === null, "no weather → no top disease");
const noWeatherScores = collectScores(noWeather);
assert(
  noWeatherScores.every((entry) => typeof entry.value !== "number"),
  "no weather → no numeric score anywhere in the context",
);
assert(noWeather.modelLimitations.length > 0, "the context always discloses its limitations");
assert(noWeather.risk.modelLimitations.length > 0, "the risk block always discloses its limitations");

// ── Risk: live weather ────────────────────────────────────────────────────
const withWeather = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: { lat: NATORE.lat, lng: NATORE.lng, accuracy: 10 },
  weather: makeWeather(),
  stage: "tillering",
});
assert(withWeather.risk.available === true, "live weather → the risk is available");
assert(typeof withWeather.risk.overallRiskScore === "number", "live weather → a risk score exists");
assert(withWeather.risk.stage === "tillering", "the given growth stage is used");
assert(withWeather.risk.stageDefaulted === false, "a given growth stage is not a default");
assert(withWeather.risk.dataFreshness === "current", "fresh weather is reported as current");
assert(
  withWeather.risk.modelLimitations.some((l) => l.includes("vegetative")) === false,
  "the default-stage note is absent when a stage was given",
);

const defaultedStage = buildDiagnosisContext({ crop: "rice", weather: makeWeather() });
assert(defaultedStage.risk.stage === "vegetative", "a missing growth stage falls back to vegetative");
assert(defaultedStage.risk.stageDefaulted === true, "the default growth stage is recorded");
assert(
  defaultedStage.risk.modelLimitations.some((l) => l.includes("vegetative")),
  "the default growth stage is disclosed",
);

const noCropRisk = buildDiagnosisContext({ crop: "অজানা ফসল", weather: makeWeather() });
assert(noCropRisk.risk.available === false, "weather without a crop → no crop risk");
assert(noCropRisk.risk.overallRiskScore === null, "weather without a crop → no risk score");
assert(noCropRisk.risk.riskLevel === "unknown", "weather without a crop → the risk level stays unknown");
assert(
  noCropRisk.risk.modelLimitations.some((l) => l.includes("ফসল নির্ধারিত হয়নি")),
  "a weather score without a crop is disclosed, not reported",
);

// ── Priors ───────────────────────────────────────────────────────────────
assert(currentBengaliMonth(FEBRUARY) === "মাঘ", "February maps to the Bangla month মাঘ");
assert(currentBengaliMonth() !== null, "the current Bangla month resolves");
assert(BENGALI_MONTHS.length === 12, "the Bangla calendar has twelve months");

const priorContext = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: { lat: NATORE.lat, lng: NATORE.lng, accuracy: 10 },
  weather: null,
  now: FEBRUARY,
});
assert(priorContext.currentMonth === "মাঘ", "the context carries the current Bangla month");
assert(
  priorContext.priors.districtDiseaseIds.includes("rice_blast"),
  "the district prior contains the disease that lists that district",
);
assert(
  priorContext.priors.seasonalDiseaseIds.includes("rice_blast"),
  "the seasonal prior contains the disease whose seasonality covers the current month",
);
assert(priorContext.priors.cropPool.length === RICE_POOL.length, "the crop pool holds the crop's diseases");
assert(
  priorContext.priors.cropPool.every((disease) => Array.isArray(disease.districts)),
  "the crop pool entries carry their district taxonomy",
);

const noDistrictPriors = buildContextPriors({
  crop: priorContext.crop,
  geo: resolveGeoContext({ lat: 23.81, lng: 90.41, accuracy: 5000 }),
  month: "মাঘ",
});
assert(noDistrictPriors.districtDiseaseIds.length === 0, "a rejected reading produces no district prior");
assert(noDistrictPriors.seasonalDiseaseIds.length > 0, "the seasonal prior survives a rejected reading");

// ── applyContextPriors ────────────────────────────────────────────────────
const matched = applyContextPriors(BLAST, priorContext, { baseConfidence: 60 });
assert(matched.confidence > 60, "a matching candidate is boosted");
assert(matched.districtAligned === true, "a matching district is reported as aligned");
assert(matched.seasonalAligned === true, "a matching season is reported as aligned");
assert(matched.aligned === true, "an aligned candidate reports aligned");

const notMatched = applyContextPriors(BLIGHT, priorContext, { baseConfidence: 60 });
assert(notMatched.confidence === 60, "a non-matching candidate is NOT penalised");
assert(notMatched.districtAligned === false, "a non-matching district is reported as not aligned");
assert(notMatched.seasonalAligned === false, "a non-matching season is reported as not aligned");
assert(notMatched.aligned === false, "a non-aligned candidate reports not aligned");

const unknownTaxonomy = applyContextPriors({ id: "mystery_disease" }, priorContext, { baseConfidence: 60 });
assert(unknownTaxonomy.confidence === 60, "an unknown taxonomy is never penalised");
assert(unknownTaxonomy.confidence === 60, "an unknown taxonomy is never boosted");
assert(unknownTaxonomy.districtAligned === null, "an unknown district taxonomy reports no alignment");
assert(unknownTaxonomy.seasonalAligned === null, "an unknown season taxonomy reports no alignment");
assert(unknownTaxonomy.aligned === null, "a fully unknown candidate reports no alignment");

const riskPrior = applyContextPriors(
  BLAST,
  { ...priorContext, risk: { ...priorContext.risk, available: true, topDiseaseId: "rice_blast" } },
  { baseConfidence: 60 },
);
assert(riskPrior.riskAligned === true, "the radar's top disease is reported as aligned");
assert(riskPrior.confidence > 60, "the radar's top disease is boosted");

const riskMiss = applyContextPriors(
  BLIGHT,
  { ...priorContext, risk: { ...priorContext.risk, available: true, topDiseaseId: "rice_blast" } },
  { baseConfidence: 60 },
);
assert(riskMiss.riskAligned === false, "a disease that is not the radar's top is not aligned");
assert(riskMiss.confidence === 60, "a disease that is not the radar's top is NOT penalised");

const capped = applyContextPriors(BLAST, priorContext, { baseConfidence: 60, ceiling: 10 });
assert(capped.confidence === 60, "a prior never pushes a candidate below its un-priorised confidence");
const boosted = applyContextPriors(BLAST, priorContext, { baseConfidence: 60 });
assert(
  boosted.confidence === 60 + CONTEXT_PRIOR_BOOSTS.district + CONTEXT_PRIOR_BOOSTS.season,
  "the boosts are small and additive",
);

// ── Hostile input never crashes ─────────────────────────────────────────
assert(buildDiagnosisContext(null).crop.ok === false, "a null context input does not crash");
assert(buildDiagnosisContext(null).risk.overallRiskScore === null, "a null context input carries no risk score");
assert(buildDiagnosisContext(undefined).geo.district === null, "an undefined context input does not crash");
assert(resolveGeoContext(null).district === null, "a null position does not crash");
assert(resolveRiskContext(null).riskLevel === "unknown", "a null risk input does not crash");
assert(buildContextPriors(null).districtDiseaseIds.length === 0, "a null prior input does not crash");
assert(applyContextPriors(null, null).confidence === 0, "a null candidate does not crash");
assert(applyContextPriors({}, undefined, null).confidence === 0, "null options do not crash");

console.log(`\ndiagnosisContext.test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

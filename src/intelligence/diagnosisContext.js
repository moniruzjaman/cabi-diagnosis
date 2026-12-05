// ============================================================
// Plant Detective — Diagnosis Context Engine
// ============================================================
// One pure module that assembles the three inputs the diagnosis flow
// was blind to — the crop database, live geolocation and the weather
// risk engine — into a single diagnosis-context object.
//
// It sits BESIDE the species engine (diseaseEngine.js) and the
// cause-group triage layer (causeTriageEngine.js) and duplicates
// neither: the crop identity comes from the canonical crop layer, the
// district comes from the district-coordinate layer, and the risk comes
// from the risk radar.
//
// HONESTY CONTRACT (the same contract as the rest of the intelligence layer)
//   - The risk score is a heuristic, NEVER a calibrated probability.
//     Without weather there is no score at all: risk.available is false
//     and risk.overallRiskScore is null. Nothing is invented.
//   - A district comes from nearestDistrict() and nowhere else. No
//     district is never defaulted to Dhaka — it stays null.
//   - A position whose source is not an established one ("unknown") has no
//     origin at all: no district is derived from it and geo.available is
//     false — the same honest shape as "no position at all".
//   - A GPS reading worse than ACCURACY_REJECTION_THRESHOLD is rejected:
//     geo.usable is false and the low-precision tier is reported.
//   - A crop identity comes from resolveCanonicalCrop(); a failure
//     surfaces its reason ("empty" | "unknown" | "ambiguous") instead of
//     being guessed around.
//   - Every returned object carries modelLimitations.
//
// The module is pure: no React, no network, no filesystem. The caller
// supplies the already-fetched weather (the full fetchWeather() shape);
// this module only reads it.
// ============================================================

import { resolveCanonicalCrop } from "../data/canonicalCrops.js";
import { CROP_REGISTRY } from "../data/cropRegistry.js";
import { getDiseasesForCrop } from "../data/cropDiseases.js";
import { BENGALI_MONTHS } from "../data/cropCalendar.js";
import { getDiseasesByCrop } from "./diseaseEngine.js";
import { nearestDistrict } from "./districtCoords.js";
import { isTrustedPositionSource } from "../utils/locationPosition.js";
import { getAccuracyTier, shouldRejectReading, tierLabelBn } from "./gpsPrecision.js";
import { computeRiskRadar, makeMinimalActiveCrop } from "./riskRadar.js";

/**
 * @typedef {Object} DiagnosisContextInput
 * @property {string|Object|null} [crop] — crop identity: a canonical id, a
 *   registry display string ("ধান (বোরো) / Rice - Boro"), an alias, or an
 *   object carrying one of {id, cropId, name, bn, label}.
 * @property {Object} [position] — live position: {lat, lng, accuracy} (the
 *   app's field-location shape) or {latitude, longitude, accuracyMeters}.
 * @property {number} [latitude]
 * @property {number} [longitude]
 * @property {number} [accuracyMeters]
 * @property {string} [positionSource] — where the position came from.
 * @property {import("./types.js").WeatherData|null} [weather] — the FULL
 *   weather payload from fetchWeather(). The simplified weather state of
 *   App.jsx (no agriculturalIndices / fetchedAt) must NOT be passed here.
 * @property {string} [stage] — growth stage id. Defaults to "vegetative".
 * @property {import("./types.js").ActiveCrop[]} [activeCrops] — caller-built
 *   crops; when omitted a minimal crop is derived from the resolved crop.
 * @property {Date|number} [now] — clock override (deterministic tests).
 */

/**
 * @typedef {Object} CropContext
 * @property {string|null} input — the raw crop input as given.
 * @property {boolean} ok — true when a canonical crop was resolved.
 * @property {string|null} canonicalId — canonical crop id (e.g. "rice").
 * @property {string|null} labelBn — Bangla crop label.
 * @property {string|null} labelEn — English crop label.
 * @property {string|null} season — "boro" | "aman" | "aus" when known.
 * @property {string|null} variant — variety slug when known.
 * @property {string|null} registryGroup — the crop-registry group key.
 * @property {string|null} registryGroupBn — the Bangla half of that group.
 * @property {boolean} registry — true when the crop is registry-backed.
 * @property {number} dbDiseaseCount — diseases in the crop disease database.
 * @property {number} engineDiseaseCount — diseases in the species engine.
 * @property {string|null} canonicalError — "empty" | "unknown" | "ambiguous".
 * @property {string[]} canonicalErrorCandidates — candidates when ambiguous.
 */

/**
 * @typedef {Object} GeoContext
 * @property {boolean} available — a valid coordinate pair from an
 *   ESTABLISHED source was supplied (a position with an unknown origin is
 *   not available).
 * @property {number|null} latitude
 * @property {number|null} longitude
 * @property {string|null} district — Bangla district name, or null.
 * @property {number|null} accuracyMeters — reported GPS accuracy.
 * @property {"high"|"medium"|"low"|"rejected"} accuracyTier
 * @property {string} accuracyTierBn
 * @property {"high"|"medium"|"low"} precisionTier — the tier shown to the
 *   farmer; a rejected reading is reported at the "low" precision band.
 * @property {string} precisionTierBn
 * @property {boolean} usable — safe to use as a diagnosis prior.
 * @property {boolean} rejected — the reading was rejected outright.
 * @property {string} source — where the position came from.
 * @property {string} labelBn — Bangla one-line summary.
 */

/**
 * @typedef {Object} RiskContext
 * @property {boolean} available — a crop-specific risk score exists.
 * @property {string} riskLevel — "low" | "medium" | "high" | "unknown".
 * @property {number|null} overallRiskScore — heuristic score, never a
 *   probability; null whenever the score does not exist.
 * @property {string|null} topDiseaseId — highest-scoring disease in the radar.
 * @property {string|null} topDiseaseNameBn
 * @property {string|null} topPestNameBn
 * @property {"current"|"stale"|"unavailable"} dataFreshness
 * @property {Object|null} scoutingAction — scouting-first action, never a spray.
 * @property {string} stage — growth stage the radar was run with.
 * @property {boolean} stageDefaulted — the default stage was used.
 * @property {string[]} modelLimitations
 */

/**
 * @typedef {Object} ContextPriors
 * @property {string[]} districtDiseaseIds — crop-pool diseases prevalent in
 *   the live district.
 * @property {string[]} seasonalDiseaseIds — crop-pool diseases whose peak
 *   season covers the current Bangla month.
 * @property {Object[]} cropPool — the crop's species-engine diseases.
 */

/**
 * @typedef {Object} DiagnosisContext
 * @property {CropContext} crop
 * @property {GeoContext} geo
 * @property {RiskContext} risk
 * @property {ContextPriors} priors
 * @property {string|null} currentMonth — current Bangla month.
 * @property {string[]} modelLimitations
 */

/**
 * @typedef {Object} ContextPriorResult
 * @property {number} confidence — the candidate confidence after the priors.
 * @property {boolean|null} aligned — true when any prior aligned.
 * @property {boolean|null} districtAligned — null when the taxonomy or the
 *   location is unknown (never penalised, never boosted).
 * @property {boolean|null} seasonalAligned
 * @property {boolean|null} riskAligned
 */

/** Default growth stage when the crop entry does not name one. */
export const DEFAULT_GROWTH_STAGE = "vegetative";

/**
 * The three priors and how much each may move a candidate. Every boost is
 * small on purpose: a prior may nudge a ranking, never decide it.
 */
export const CONTEXT_PRIOR_BOOSTS = {
  district: 5,
  season: 3,
  risk: 4,
};

/** Confidence ceiling applied after the priors (never below the base score). */
export const CONTEXT_PRIOR_CEILING = 100;

/** Honest disclosures attached to every context this module builds. */
export const CONTEXT_MODEL_LIMITATIONS = [
  "the crop identity is resolved from the crop database; an unknown crop is reported, never guessed",
  "a district is the nearest district centroid, not a field boundary; positions outside Bangladesh still map to the nearest Bangladeshi district",
  "a GPS reading worse than 25 m is rejected and is never used as a diagnosis prior",
  "the risk score is a weather heuristic, never a calibrated probability; without weather there is no score at all",
  "the district, season and risk priors are small nudges; they never remove a candidate and never penalise one",
];

function toFiniteNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function firstDefined(...values) {
  for (const value of values) if (value !== undefined && value !== null) return value;
  return undefined;
}

/** The Bangla half of a registry display string ("ধান (বোরো) / Rice - Boro"). */
function banglaSegment(display) {
  const slash = display.indexOf(" / ");
  return slash >= 0 ? display.slice(0, slash) : display;
}

/** The English half of a registry display string. */
function englishSegment(display) {
  const slash = display.indexOf(" / ");
  return slash >= 0 ? display.slice(slash + 3) : display;
}

/** The Bangla half of a registry group key ("ধান / Rice"). */
function groupBanglaSegment(group) {
  const slash = group.indexOf(" / ");
  return slash >= 0 ? group.slice(0, slash) : group;
}

/** A registry label without its parenthetical variety ("ধান (বোরো)" -> "ধান"). */
function baseBanglaSegment(display) {
  return banglaSegment(display)
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

let REGISTRY_INDEX = null;

/**
 * Index of every registry display string, keyed by its canonical crop id.
 * Built once, lazily — the registry has 205 rows and the resolution is
 * deterministic.
 *
 * @returns {Array<{group:string, display:string, cropId:string,
 *   season:string|null, variant:string|null, labelBn:string, labelEn:string}>}
 */
function registryIndex() {
  if (REGISTRY_INDEX) return REGISTRY_INDEX;
  const index = [];
  for (const [group, displays] of Object.entries(CROP_REGISTRY)) {
    for (const display of displays) {
      const resolution = resolveCanonicalCrop(display);
      if (!resolution.ok) continue;
      index.push({
        group,
        display,
        cropId: resolution.cropId,
        season: resolution.season ?? null,
        variant: resolution.variant ?? null,
        labelBn: banglaSegment(display),
        labelEn: englishSegment(display),
      });
    }
  }
  REGISTRY_INDEX = index;
  return index;
}

/**
 * The registry entry that best matches a resolved crop: the same crop id
 * with the same season/variant when one was resolved.
 *
 * @param {string} cropId
 * @param {string|null} season
 * @param {string|null} variant
 * @returns {Object|null}
 */
function findRegistryEntry(cropId, season, variant) {
  const candidates = registryIndex().filter((entry) => entry.cropId === cropId);
  if (candidates.length === 0) return null;
  if (season) {
    const bySeason = candidates.find((entry) => entry.season === season);
    if (bySeason) return bySeason;
  }
  if (variant) {
    const byVariant = candidates.find((entry) => entry.variant === variant);
    if (byVariant) return byVariant;
  }
  return candidates[0];
}

/**
 * Pull a crop identity out of whatever the caller passed (a plain string or
 * an object that carries one).
 *
 * @param {*} value
 * @returns {string|null}
 */
export function cropIdentityOf(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value.trim() === "" ? null : value;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") {
    const candidate = firstDefined(
      value.id,
      value.cropId,
      value.crop,
      value.name,
      value.bn,
      value.label,
      value.labelBn,
    );
    if (candidate === undefined) return null;
    return String(candidate);
  }
  return String(value);
}

/**
 * Resolve the crop identity of a diagnosis request against the crop
 * database (canonical crops + display registry + crop disease database).
 *
 * A failure is reported, never worked around: the canonical error reason
 * ("empty" | "unknown" | "ambiguous") is surfaced on the result.
 *
 * @param {string|Object|null} cropInput
 * @returns {CropContext}
 */
export function resolveCropContext(cropInput) {
  const identity = cropIdentityOf(cropInput);
  const resolution = resolveCanonicalCrop(identity);

  if (!resolution.ok) {
    return {
      input: identity,
      ok: false,
      canonicalId: null,
      labelBn: null,
      labelEn: null,
      season: null,
      variant: null,
      registryGroup: null,
      registryGroupBn: null,
      registry: false,
      dbDiseaseCount: 0,
      engineDiseaseCount: 0,
      canonicalError: resolution.reason,
      canonicalErrorCandidates: Array.isArray(resolution.candidates) ? [...resolution.candidates] : [],
    };
  }

  const cropId = resolution.cropId;
  const season = resolution.season ?? null;
  const variant = resolution.variant ?? null;
  const entry = findRegistryEntry(cropId, season, variant);

  let labelBn = resolution.labelBn ?? null;
  if (!labelBn && entry) labelBn = season || variant ? entry.labelBn : baseBanglaSegment(entry.display);

  const dbDiseases = getDiseasesForCrop(cropId);
  const engineDiseases = getDiseasesByCrop(cropId);

  return {
    input: identity,
    ok: true,
    canonicalId: cropId,
    labelBn,
    labelEn: resolution.labelEn ?? null,
    season,
    variant,
    registryGroup: entry ? entry.group : null,
    registryGroupBn: entry ? groupBanglaSegment(entry.group) : null,
    registry: !!resolution.registry,
    dbDiseaseCount: dbDiseases.length,
    engineDiseaseCount: engineDiseases.length,
    canonicalError: null,
    canonicalErrorCandidates: [],
  };
}

/**
 * Merge the position out of the caller's input: a nested position/geo
 * object, flat lat/lng fields, or both.
 *
 * @param {DiagnosisContextInput} input
 * @returns {{latitude:number|null, longitude:number|null, accuracyMeters:number|null, source:string}}
 */
function resolvePositionInput(input) {
  const source = input && typeof input === "object" ? input : {};
  const base = { ...(source.position || {}), ...(source.geo || {}) };
  const latitude = firstDefined(base.latitude, base.lat, source.latitude, source.lat);
  const longitude = firstDefined(base.longitude, base.lng, source.longitude, source.lng);
  const accuracyMeters = firstDefined(base.accuracyMeters, base.accuracy, source.accuracyMeters, source.accuracy);
  const origin = firstDefined(base.source, base.positionSource, source.positionSource, source.source);
  return {
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    accuracyMeters: accuracyMeters ?? null,
    source: origin ?? "device_gps",
  };
}
/**
 * Resolve the live position into an honest geo block.
 *
 * Two different things are reported separately, on purpose:
 *
 *   - A REJECTED reading (accuracy worse than ACCURACY_REJECTION_THRESHOLD)
 *     is a real reading of a real place: its district is still reported
 *     (the nearest centroid is a fact) and the risk score is still
 *     computed — but geo.usable is false, so the reading is EXCLUDED from
 *     the diagnosis priors.
 *   - A position with NO established origin (source "unknown") is not a
 *     reading at all: nothing says where it came from, so it yields NO
 *     district, geo.available is false and it cannot be used as a prior.
 *     The geo block then has the same honest shape as "no position at all".
 *
 * @param {Object} [position] — {lat, lng, accuracy} or
 *   {latitude, longitude, accuracyMeters}; a "source" may be attached
 *   ("gps" | "device_gps" | "ip"). A position WITHOUT a source keeps the
 *   default origin "device_gps" — a bare coordinate pair is treated as a
 *   device reading, exactly as before.
 * @returns {GeoContext}
 */
export function resolveGeoContext(position = {}) {
  const pos = position && typeof position === "object" ? position : {};
  const source = pos.source ?? pos.positionSource ?? "device_gps";
  const latitude = toFiniteNumber(firstDefined(pos.latitude, pos.lat));
  const longitude = toFiniteNumber(firstDefined(pos.longitude, pos.lng));
  const accuracyMeters = toFiniteNumber(firstDefined(pos.accuracyMeters, pos.accuracy));

  const coordsValid =
    latitude !== null &&
    longitude !== null &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;
  // An origin is only established when the source says where the reading
  // came from. "unknown" means nobody established it, so the coordinates
  // alone must not be turned into a district.
  const originEstablished = isTrustedPositionSource(source);
  const positionAvailable = coordsValid && originEstablished;
  const district = positionAvailable ? nearestDistrict(latitude, longitude) : null;

  const accuracyTier = getAccuracyTier(accuracyMeters);
  const rejected = shouldRejectReading(accuracyMeters);
  const usable = positionAvailable && !rejected;
  const precisionTier = accuracyTier === "rejected" ? "low" : accuracyTier;

  let labelBn;
  if (!district) {
    labelBn = positionAvailable ? "জেলা নির্ণয় করা যায়নি" : "অবস্থান পাওয়া যায়নি";
  } else if (usable) {
    labelBn = district + " (" + tierLabelBn(precisionTier) + ")";
  } else {
    labelBn = district + " (" + tierLabelBn(accuracyTier) + ")";
  }

  return {
    available: positionAvailable,
    latitude: positionAvailable ? latitude : null,
    longitude: positionAvailable ? longitude : null,
    district,
    accuracyMeters,
    accuracyTier,
    accuracyTierBn: tierLabelBn(accuracyTier),
    precisionTier,
    precisionTierBn: tierLabelBn(precisionTier),
    usable,
    rejected,
    source: positionAvailable ? source : "unknown",
    labelBn,
  };
}

/**
 * Run the risk radar for the diagnosed crop and return an honest risk block.
 *
 * With no weather the radar itself reports "unknown" and a null score —
 * that result is passed through unchanged, never replaced by a number.
 *
 * @param {Object} input
 * @param {import("./types.js").WeatherData|null} [input.weather]
 * @param {string|null} [input.cropId]
 * @param {string|null} [input.cropNameBn]
 * @param {string|null} [input.stage]
 * @param {import("./types.js").ActiveCrop[]} [input.activeCrops]
 * @returns {RiskContext}
 */
export function resolveRiskContext(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const requestedStage = typeof source.stage === "string" && source.stage.trim() !== "" ? source.stage.trim() : null;
  const stage = requestedStage ?? DEFAULT_GROWTH_STAGE;
  const stageDefaulted = requestedStage === null;

  const crops =
    Array.isArray(source.activeCrops) && source.activeCrops.length > 0
      ? source.activeCrops
      : source.cropId
        ? [makeMinimalActiveCrop(source.cropId, source.cropNameBn || source.cropId, stage)]
        : [];

  const radar = computeRiskRadar({ weather: source.weather ?? null, activeCrops: crops });
  const rawScore =
    typeof radar.overallRiskScore === "number" && Number.isFinite(radar.overallRiskScore)
      ? radar.overallRiskScore
      : null;

  // A score without a crop is a weather score, not a crop risk — it is not
  // reported as a diagnosis risk.
  const available = rawScore !== null && crops.length > 0;

  const topDisease =
    radar.diseaseForecast && Array.isArray(radar.diseaseForecast.diseases) ? radar.diseaseForecast.diseases[0] : null;
  const topPest = radar.pestForecast && Array.isArray(radar.pestForecast.pests) ? radar.pestForecast.pests[0] : null;
  const topDiseaseId =
    available && topDisease && topDisease.risk > 0 && topDisease.disease ? topDisease.disease.id : null;

  const modelLimitations = [...(radar.modelLimitations || [])];
  if (stageDefaulted) {
    modelLimitations.push("বৃদ্ধির অবস্থা জানা ছিল না — ঝুঁকি গণনায় ডিফল্ট 'vegetative' অবস্থা ব্যবহার করা হয়েছে।");
  }
  if (rawScore !== null && crops.length === 0) {
    modelLimitations.push(
      "ফসল নির্ধারিত হয়নি — আবহাওয়াভিত্তিক ঝুঁকি ফসলভিত্তিক ঝুঁকি নয়, তাই ঝুঁকি স্কোর দেখানো হয়নি।",
    );
  }

  return {
    available,
    // Without an available crop-specific risk the level stays "unknown" —
    // the radar's weather level is not a risk for this crop.
    riskLevel: available ? (radar.riskLevel ?? "unknown") : "unknown",
    overallRiskScore: available ? rawScore : null,
    topDiseaseId,
    topDiseaseNameBn: topDiseaseId ? (topDisease.disease.nameBn ?? null) : null,
    topPestNameBn: available && topPest && topPest.risk > 0 && topPest.pest ? (topPest.pest.nameBn ?? null) : null,
    dataFreshness: radar.dataFreshness ?? "unavailable",
    scoutingAction: radar.scoutingAction ?? null,
    stage,
    stageDefaulted,
    modelLimitations,
  };
}

/**
 * The current Bangla month, as used by the species engine's seasonality.
 * Index 0 is "পৌষ" (Gregorian month 1), exactly like cropCalendar.js.
 *
 * @param {Date|number} [now]
 * @returns {string|null}
 */
export function currentBengaliMonth(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) return null;
  return BENGALI_MONTHS[date.getMonth()] ?? null;
}

/**
 * Build the prior pools from the resolved crop, the live district and the
 * current month. A missing district or month yields an empty pool — it is
 * never filled with a guess.
 *
 * @param {Object} input
 * @param {CropContext} input.crop
 * @param {GeoContext} input.geo
 * @param {string|null} input.month
 * @returns {ContextPriors}
 */
export function buildContextPriors(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const crop = source.crop || {};
  const geo = source.geo || {};
  const month = source.month ?? null;

  const pool = crop.ok && crop.canonicalId ? getDiseasesByCrop(crop.canonicalId) : [];
  const district = geo.usable ? geo.district : null;

  const districtDiseaseIds = district
    ? pool
        .filter((disease) => Array.isArray(disease.districts) && disease.districts.includes(district))
        .map((d) => d.id)
    : [];
  const seasonalDiseaseIds = month
    ? pool
        .filter((disease) => Array.isArray(disease.seasonality) && disease.seasonality.includes(month))
        .map((d) => d.id)
    : [];

  return {
    districtDiseaseIds,
    seasonalDiseaseIds,
    cropPool: pool.map((disease) => ({
      id: disease.id,
      name: disease.name,
      nameBn: disease.nameBn,
      causalType: disease.causalType ?? null,
      districts: Array.isArray(disease.districts) ? [...disease.districts] : [],
      seasonality: Array.isArray(disease.seasonality) ? [...disease.seasonality] : [],
    })),
  };
}

/**
 * District alignment of one candidate.
 * @param {Object} disease
 * @param {GeoContext} geo
 * @returns {boolean|null} — null when the taxonomy or the location is unknown
 */
function districtAlignment(disease, geo) {
  if (!disease || !Array.isArray(disease.districts) || disease.districts.length === 0) return null;
  if (!geo || !geo.usable || !geo.district) return null;
  return disease.districts.includes(geo.district);
}

/**
 * Season alignment of one candidate.
 * @param {Object} disease
 * @param {string|null} month
 * @returns {boolean|null}
 */
function seasonAlignment(disease, month) {
  if (!disease || !Array.isArray(disease.seasonality) || disease.seasonality.length === 0) return null;
  if (!month) return null;
  return disease.seasonality.includes(month);
}

/**
 * Risk alignment of one candidate (the radar's top disease).
 * @param {Object} disease
 * @param {RiskContext} risk
 * @returns {boolean|null}
 */
function riskAlignment(disease, risk) {
  if (!disease || typeof disease.id !== "string" || !disease.id) return null;
  if (!risk || !risk.available || typeof risk.topDiseaseId !== "string" || !risk.topDiseaseId) return null;
  return disease.id === risk.topDiseaseId;
}

/**
 * Apply the context priors to one candidate.
 *
 * Rules (deliberately conservative, mirroring applyTriagePrior):
 *   - a matching district, month or radar disease gets a SMALL boost;
 *   - a NON-matching candidate is NEVER penalised;
 *   - a candidate whose taxonomy is unknown (no districts / no seasonality /
 *     no id) is NEVER penalised and NEVER boosted;
 *   - the result is never below the un-priorised confidence.
 *
 * @param {Object} disease — a species candidate (diseaseEngine entry).
 * @param {DiagnosisContext} context — result of buildDiagnosisContext().
 * @param {Object} [options]
 * @param {number} [options.baseConfidence=0] — the confidence before the priors.
 * @param {number} [options.ceiling=100] — confidence ceiling.
 * @param {number} [options.districtBoost=5]
 * @param {number} [options.seasonBoost=3]
 * @param {number} [options.riskBoost=4]
 * @returns {ContextPriorResult}
 */
export function applyContextPriors(disease, context, options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const base = toFiniteNumber(opts.baseConfidence) ?? 0;
  const ceiling = toFiniteNumber(opts.ceiling) ?? CONTEXT_PRIOR_CEILING;
  const districtBoost = toFiniteNumber(opts.districtBoost) ?? CONTEXT_PRIOR_BOOSTS.district;
  const seasonBoost = toFiniteNumber(opts.seasonBoost) ?? CONTEXT_PRIOR_BOOSTS.season;
  const riskBoost = toFiniteNumber(opts.riskBoost) ?? CONTEXT_PRIOR_BOOSTS.risk;

  const ctx = context && typeof context === "object" ? context : {};
  const geo = ctx.geo || {};
  const risk = ctx.risk || {};
  const priors = ctx.priors || {};
  const month = ctx.currentMonth ?? priors.currentMonth ?? null;

  const districtAligned = districtAlignment(disease, geo);
  const seasonalAligned = seasonAlignment(disease, month);
  const riskAligned = riskAlignment(disease, risk);

  let confidence = base;
  if (districtAligned === true) confidence += districtBoost;
  if (seasonalAligned === true) confidence += seasonBoost;
  if (riskAligned === true) confidence += riskBoost;

  const clamped = Math.max(base, Math.min(ceiling, Math.round(confidence)));
  const alignedValues = [districtAligned, seasonalAligned, riskAligned];
  const aligned = alignedValues.includes(true) ? true : alignedValues.includes(false) ? false : null;

  return { confidence: clamped, aligned, districtAligned, seasonalAligned, riskAligned };
}

/**
 * Assemble the crop, the live location and the weather risk into a single
 * diagnosis context.
 *
 * @param {DiagnosisContextInput} [input]
 * @returns {DiagnosisContext}
 */
export function buildDiagnosisContext(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const crop = resolveCropContext(source.crop);
  const geo = resolveGeoContext(resolvePositionInput(source));
  const month = currentBengaliMonth(source.now);

  const cropObject = source.crop && typeof source.crop === "object" ? source.crop : null;
  const stage = firstDefined(
    source.stage,
    source.cropStage,
    source.growthStage,
    cropObject?.stage,
    cropObject?.stageId,
  );

  const risk = resolveRiskContext({
    weather: source.weather ?? null,
    cropId: crop.ok ? crop.canonicalId : null,
    cropNameBn: crop.labelBn,
    stage: stage ?? null,
    activeCrops: source.activeCrops,
  });

  const priors = buildContextPriors({ crop, geo, month });

  const modelLimitations = [...CONTEXT_MODEL_LIMITATIONS];
  if (!crop.ok) {
    modelLimitations.push("ফসল শনাক্ত করা যায়নি — কোনো ফসল-নির্ভর রোগ তালিকা ব্যবহার করা হয়নি।");
  }
  if (geo.available && !geo.usable) {
    modelLimitations.push("জিপিএস নির্ভুলতা কম — অবস্থান থেকে প্রাপ্ত জেলা কোনো অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি।");
  }

  return {
    crop,
    geo,
    risk,
    priors,
    currentMonth: month,
    modelLimitations,
  };
}

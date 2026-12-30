// ============================================================
// Plant Detective — Crop database layer for the diagnosis wizard
// ============================================================
// The structured intake wizard used to work off a hardcoded 10-item
// crop list and the species engine alone. This module makes the CROP
// DATABASE the source of crop identity and of candidate diseases:
//
//   - resolveCropSelection() resolves any crop reference (canonical id,
//     registry display string, alias) through the crop database layer
//     (canonicalCrops.js) and reports the canonical id, the Bangla label,
//     the season, the variety and the registry group.
//   - buildCandidatePool() unions the species engine's diseases with the
//     crop disease database's diseases. Crop-database entries carry no id
//     and no causalType, so they get a namespaced synthetic id
//     ("cropdb:<crop>:<name>") and their `cause` is mapped onto the
//     causalType taxonomy the triage prior understands ("insect" -> "pest").
//   - Every candidate carries the source(s) it came from, so the UI can
//     show WHERE a candidate came from.
//
// HONESTY CONTRACT
//   - An unresolved crop is reported with its reason, never guessed and
//     never defaulted to another crop.
//   - A crop-database entry has no district / month taxonomy, so its
//     taxonomy arrays stay EMPTY. The context priors then never boost it
//     and never penalise it.
//   - The crop disease database is looked up with an EXACT key only.
//     cropDiseases.resolveCropKey() also does partial matching, which can
//     map one crop onto a different crop's disease set (e.g. "black_pepper"
//     falls through to "pepper" = chili). This module never does that.
//
// The module is pure: no React, no network, no filesystem.
// ============================================================

import { resolveCanonicalCrop } from "../../data/canonicalCrops.js";
import { CROP_REGISTRY, CROP_FLAT } from "../../data/cropRegistry.js";
import { CROP_NAME_MAP, getDiseasesForCrop, matchDiseasesBySymptoms } from "../../data/cropDiseases.js";
import { getDiseasesByCrop } from "../../intelligence/diseaseEngine.js";

/** Candidate source ids. */
export const SPECIES_SOURCE = "species_engine";
export const CROP_DB_SOURCE = "crop_db";

/** Prefix of the synthetic id given to a crop-database disease. */
export const CROP_DB_ID_PREFIX = "cropdb:";

/** Bangla labels of the candidate sources. */
const SOURCE_LABEL_BN = {
  [SPECIES_SOURCE]: "প্রজাতি ডেটাবেস",
  [CROP_DB_SOURCE]: "ফসল-ডিবেস",
};

/** cropDiseases `cause` -> the causalType taxonomy the triage prior uses. */
const CAUSE_TO_CAUSAL_TYPE = {
  fungal: "fungal",
  bacterial: "bacterial",
  viral: "viral",
  insect: "pest",
  pest: "pest",
};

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

/** Stable key for a disease name — used to union the two databases. */
export function diseaseNameKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Slug for a synthetic crop-database id. */
function slugify(name) {
  return (
    String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "entry"
  );
}

/**
 * Pull a crop identity out of whatever the caller passed.
 * @param {*} value
 * @returns {string|null}
 */
function identityOf(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value.trim() === "" ? null : value;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") {
    const candidate = value.id ?? value.cropId ?? value.crop ?? value.name ?? value.bn ?? value.label;
    if (candidate === undefined || candidate === null) return null;
    return String(candidate);
  }
  return String(value);
}

let REGISTRY_ENTRIES = null;

/**
 * Every registry display string with its resolved identity. Built once,
 * lazily — the registry has 205 rows and the resolution is deterministic.
 * @returns {Array<Object>}
 */
function registryEntries() {
  if (REGISTRY_ENTRIES) return REGISTRY_ENTRIES;
  const entries = [];
  for (const [group, displays] of Object.entries(CROP_REGISTRY)) {
    for (const display of displays) {
      const resolution = resolveCanonicalCrop(display);
      entries.push({
        group,
        groupBn: groupBanglaSegment(group),
        display,
        labelBn: banglaSegment(display),
        labelEn: englishSegment(display),
        cropId: resolution.ok ? resolution.cropId : null,
        season: resolution.ok ? (resolution.season ?? null) : null,
        variant: resolution.ok ? (resolution.variant ?? null) : null,
        searchable: (display + " " + group).toLowerCase(),
      });
    }
  }
  REGISTRY_ENTRIES = entries;
  return entries;
}

/**
 * The registry entry that matches a resolved crop: the same crop id with
 * the same season / variety when one was resolved.
 * @param {string} cropId
 * @param {string|null} season
 * @param {string|null} variant
 * @returns {Object|null}
 */
function findRegistryEntry(cropId, season, variant) {
  if (!cropId) return null;
  const candidates = registryEntries().filter((entry) => entry.cropId === cropId);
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
 * The crop-disease-database key for a crop — an EXACT key of CROP_NAME_MAP
 * only. Never a partial match: a partial match can attach another crop's
 * disease set to this crop.
 * @param {string[]} candidates
 * @returns {string|null}
 */
function safeGetCropDiseases(cropDbKey) {
  if (!cropDbKey) return [];
  try {
    const diseases = getDiseasesForCrop(cropDbKey);
    return Array.isArray(diseases) ? diseases : [];
  } catch {
    // The crop-disease catalogue is enrichment, never a hard dependency.
    // Species-engine candidates and cause-group triage must still work.
    return [];
  }
}

function strictCropDbKey(candidates) {
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "string") continue;
    if (!Object.prototype.hasOwnProperty.call(CROP_NAME_MAP, candidate)) continue;
    const key = CROP_NAME_MAP[candidate];
    if (key && safeGetCropDiseases(key).length > 0) return key;
  }
  return null;
}

/**
 * @typedef {Object} CropSelection
 * @property {boolean} ok — true when the crop resolved in the crop database.
 * @property {string|null} canonicalId
 * @property {string|null} labelBn
 * @property {string|null} labelEn
 * @property {string|null} season
 * @property {string|null} variant
 * @property {string|null} registryGroup
 * @property {string|null} registryGroupBn
 * @property {string|null} registryDisplay
 * @property {boolean} registry
 * @property {string|null} cropDbKey — the exact crop-disease-database key
 *   (null when this crop has no entry in that database).
 * @property {string|null} canonicalError — "empty" | "unknown" | "ambiguous".
 * @property {string[]} canonicalErrorCandidates
 */

/**
 * Resolve a crop reference through the crop database.
 *
 * A failure is reported, never worked around: the canonical error reason
 * ("empty" | "unknown" | "ambiguous") travels with the result so the UI
 * can say "পাওয়া যায়নি" instead of guessing a crop.
 *
 * @param {string|Object|null} input — canonical id, registry display
 *   string, alias, or an object carrying one of them.
 * @param {{fallbackLabelBn?: string}} [options] — a label to show when the
 *   database does not know the crop (never used as an identity).
 * @returns {CropSelection}
 */
export function resolveCropSelection(input, options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const identity = identityOf(input);
  const resolution = resolveCanonicalCrop(identity);

  if (!resolution.ok) {
    return {
      ok: false,
      canonicalId: null,
      labelBn: opts.fallbackLabelBn ?? null,
      labelEn: null,
      season: null,
      variant: null,
      registryGroup: null,
      registryGroupBn: null,
      registryDisplay: null,
      registry: false,
      cropDbKey: null,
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

  const baseBn = entry ? baseBanglaSegment(entry.display) : null;
  const cropDbKey = strictCropDbKey([cropId, labelBn, baseBn, resolution.labelEn]);

  return {
    ok: true,
    canonicalId: cropId,
    labelBn,
    labelEn: resolution.labelEn ?? null,
    season,
    variant,
    registryGroup: entry ? entry.group : null,
    registryGroupBn: entry ? entry.groupBn : null,
    registryDisplay: entry ? entry.display : null,
    registry: !!resolution.registry,
    cropDbKey,
    canonicalError: null,
    canonicalErrorCandidates: [],
  };
}

/**
 * The full crop registry, grouped by category — the "সব ফসল" picker data.
 * @returns {{group:string, groupBn:string, items:Object[]}[]}
 */
export function cropRegistryGroups() {
  const groups = [];
  for (const [group, displays] of Object.entries(CROP_REGISTRY)) {
    groups.push({
      group,
      groupBn: groupBanglaSegment(group),
      items: displays.map((display) => {
        const entry = registryEntries().find((item) => item.display === display);
        return {
          display,
          labelBn: banglaSegment(display),
          labelEn: englishSegment(display),
          cropId: entry ? entry.cropId : null,
          season: entry ? entry.season : null,
          variant: entry ? entry.variant : null,
        };
      }),
    });
  }
  return groups;
}

/**
 * Search the crop registry (Bangla + English + group name).
 * @param {string} query
 * @returns {{group:string, groupBn:string, items:Object[]}[]}
 */
export function searchCropRegistry(query) {
  const needle = String(query || "")
    .trim()
    .toLowerCase();
  if (!needle) return cropRegistryGroups();
  const groups = cropRegistryGroups();
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const entry = registryEntries().find((candidate) => candidate.display === item.display);
        return entry ? entry.searchable.includes(needle) : item.display.toLowerCase().includes(needle);
      }),
    }))
    .filter((group) => group.items.length > 0);
}

/** The number of selectable registry rows (205 in the current snapshot). */
export const CROP_REGISTRY_COUNT = CROP_FLAT.length;

/**
 * @typedef {Object} CandidatePool
 * @property {Object[]} candidates — the union of both databases.
 * @property {number} speciesCount — diseases from the species engine.
 * @property {number} cropDbCount — diseases from the crop disease database
 *   that are NOT already in the species engine.
 * @property {number} mergedCount — diseases present in both databases.
 * @property {string|null} cropDbKey
 */

/**
 * Build the candidate pool: the species engine's diseases UNION the crop
 * disease database's diseases for the same crop.
 *
 * A disease present in both databases is ONE candidate carrying both
 * sources (the species entry wins the field values — it carries the
 * district / month taxonomy and the treatment lists).
 *
 * @param {{canonicalId?: string|null, cropDbKey?: string|null}} input
 * @returns {CandidatePool}
 */
export function buildCandidatePool(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const canonicalId = source.canonicalId || null;
  const cropDbKey = source.cropDbKey || null;

  const species = canonicalId ? getDiseasesByCrop(canonicalId) : [];
  // Optional enrichment: a missing/empty/unreadable crop catalogue must
  // never suppress the independent species engine or the triage result.
  const db = safeGetCropDiseases(cropDbKey);

  /** @type {Map<string, Object>} */
  const byName = new Map();
  const candidates = [];

  for (const disease of species) {
    const copy = {
      ...disease,
      sources: [SPECIES_SOURCE],
      sourceLabelBn: SOURCE_LABEL_BN[SPECIES_SOURCE],
    };
    byName.set(diseaseNameKey(disease.name), copy);
    candidates.push(copy);
  }

  let cropDbCount = 0;
  let mergedCount = 0;

  for (const disease of db) {
    const key = diseaseNameKey(disease.name);
    const existing = byName.get(key);
    if (existing) {
      // Present in both databases — one candidate, both sources.
      if (!existing.sources.includes(CROP_DB_SOURCE)) existing.sources.push(CROP_DB_SOURCE);
      existing.sourceLabelBn = sourceLabelBn(existing.sources);
      existing.cropDb = {
        severity: disease.severity ?? null,
        season: Array.isArray(disease.season) ? [...disease.season] : [],
        recommendations: Array.isArray(disease.recommendations) ? [...disease.recommendations] : [],
        conditions: disease.conditions ?? null,
        pathogen: disease.pathogen ?? null,
      };
      mergedCount++;
      continue;
    }

    cropDbCount++;
    const candidate = {
      id: `${CROP_DB_ID_PREFIX}${canonicalId || "crop"}:${slugify(disease.name)}`,
      name: disease.name,
      nameBn: disease.nameBn,
      cause: disease.cause ?? null,
      causalType: CAUSE_TO_CAUSAL_TYPE[String(disease.cause || "").toLowerCase()] ?? null,
      symptoms: Array.isArray(disease.symptoms) ? [...disease.symptoms] : [],
      symptomsBn: Array.isArray(disease.symptoms) ? [...disease.symptoms] : [],
      greenList: [],
      yellowList: [],
      similarDiseases: [],
      // The crop database knows no district and no month for these entries —
      // an empty taxonomy means "unknown", which the context priors treat as
      // "never boost, never penalise".
      districts: [],
      seasonality: [],
      sources: [CROP_DB_SOURCE],
      sourceLabelBn: SOURCE_LABEL_BN[CROP_DB_SOURCE],
      cropDb: {
        severity: disease.severity ?? null,
        season: Array.isArray(disease.season) ? [...disease.season] : [],
        recommendations: Array.isArray(disease.recommendations) ? [...disease.recommendations] : [],
        conditions: disease.conditions ?? null,
        pathogen: disease.pathogen ?? null,
      },
    };
    byName.set(key, candidate);
    candidates.push(candidate);
  }

  return { candidates, speciesCount: species.length, cropDbCount, mergedCount, cropDbKey };
}

/**
 * Bangla label of the candidate's source(s).
 * @param {string[]} sources
 * @returns {string}
 */
export function sourceLabelBn(sources) {
  const list = Array.isArray(sources) ? sources : [];
  if (list.includes(SPECIES_SOURCE) && list.includes(CROP_DB_SOURCE)) return "প্রজাতি + ফসল ডেটাবেস";
  if (list.includes(CROP_DB_SOURCE)) return SOURCE_LABEL_BN[CROP_DB_SOURCE];
  return SOURCE_LABEL_BN[SPECIES_SOURCE];
}

/**
 * Score the crop disease database against the farmer's symptoms, using the
 * crop database's own matcher.
 *
 * @param {string|null} cropDbKey
 * @param {string[]} userSymptoms — Bangla symptom strings.
 * @returns {Map<string, {matchRatio:number, score:number, matchedSymptoms:string[]}>}
 *   keyed by the normalized disease name.
 */
export function scoreCropDbCandidates(cropDbKey, userSymptoms) {
  /** @type {Map<string, Object>} */
  const scores = new Map();
  if (!cropDbKey || !Array.isArray(userSymptoms) || userSymptoms.length === 0) return scores;
  let matches = [];
  try {
    matches = matchDiseasesBySymptoms(cropDbKey, userSymptoms) || [];
  } catch {
    return scores;
  }
  for (const match of matches) {
    if (!match || !match.disease) continue;
    scores.set(diseaseNameKey(match.disease.name), {
      matchRatio: typeof match.matchRatio === "number" ? match.matchRatio : 0,
      score: typeof match.score === "number" ? match.score : 0,
      matchedSymptoms: Array.isArray(match.matchedSymptoms) ? [...match.matchedSymptoms] : [],
    });
  }
  return scores;
}

/**
 * The confidence a crop-database candidate gets from the crop database's own
 * symptom matcher. It maps onto the same 40..85 band the species layer uses.
 *
 * @param {{matchRatio:number}} match
 * @returns {number}
 */
export function cropDbConfidence(match) {
  const ratio = match && typeof match.matchRatio === "number" ? match.matchRatio : 0;
  const clamped = Math.max(0, Math.min(1, ratio));
  return Math.round(40 + clamped * 45);
}

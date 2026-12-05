// ============================================================
// Plant Detective — Cause Triage Engine
// ============================================================
// An UPSTREAM layer to the species engine (diseaseEngine.js).
//
// The species engine answers "which disease?". This engine answers the
// field guide's question: "what KIND of cause is this, and how do I verify
// it in the field?" — then hands a mild prior to the species layer.
//
// Adapted from the sibling project `diagnostic-field-guide`
// (https://github.com/moniruzjaman/diagnostic-field-guide), CC BY-NC 4.0.
// The knowledge tables live in src/data/fieldGuideCauseGroups.js; this file
// is the scoring logic.
//
// HONESTY CONTRACT (matches the rest of the app's intelligence layer)
//   - The score is a COUNT OF MATCHING CLUES, never a probability.
//   - A zero score means "no clue matched", NOT "this cause is ruled out".
//   - The output is a screening hypothesis with field checks, never a
//     confirmed diagnosis, and never a pesticide recommendation.
//   - The species prior is mild and only ever nudges; it can never remove
//     a candidate, so a result is always produced.
// ============================================================

import {
  CAUSE_GROUPS,
  CAUSE_GROUP_RULES,
  CAUSE_GROUP_SIGNALS,
  TRIAGE_DISCLAIMER_BN,
  TRIAGE_LEAF_PATTERNS,
  FIELD_GUIDE_SOURCE,
  symptomLabelBn,
  partLabelBn,
  distributionLabelBn,
  environmentLabelBn,
  onsetLabelBn,
  leafPatternLabelBn,
  causeGroupById,
  fieldGuideCrop,
} from "../data/fieldGuideCauseGroups.js";

const LEAF_PATTERN_IDS = new Set(TRIAGE_LEAF_PATTERNS.map((p) => p.id));

/**
 * The wizard's coarse 8-way symptom taxonomy → the field guide's 13
 * canonical symptoms. The wizard taxonomy is intentionally coarse (it is a
 * single-select UI); this map re-expands it into the canonical vocabulary
 * the triage rules are written against.
 */
export const SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS = {
  discolor: ["yellow", "margin"],
  spots: ["spots"],
  rot: ["rot", "ooze"],
  wilt: ["wilting", "dieback"],
  deform: ["mosaic", "curling"],
  pest_damage: ["holes", "webbing"],
  growth: ["stunting"],
  not_sure: [],
};

/**
 * The wizard's plant-part taxonomy → the field guide's part axis.
 * "leaf" is deliberately ambiguous in the wizard (a leaf may be young or
 * old) and therefore asserts NO part evidence; the leaf-age observation
 * (see TRIAGE_LEAF_AGE_PARTS) is the honest way to express that.
 */
export const PART_TO_TRIAGE_PARTS = {
  leaf: [],
  stem: ["stem"],
  fruit: ["flowerfruit"],
  root: ["root"],
  whole: ["whole"],
};

/** Leaf-age observation → the field guide's young/old part axis. */
export const TRIAGE_LEAF_AGE_PARTS = {
  young: ["young"],
  old: ["old"],
};

/**
 * Normalize a raw observation into the canonical triage observation.
 * Unknown ids are dropped (never guessed); a missing field stays missing.
 *
 * @param {Object} input
 * @param {string} [input.cropId]
 * @param {string} [input.symptomTypeId] — wizard symptom taxonomy id
 * @param {string} [input.partId] — wizard part taxonomy id
 * @param {string[]} [input.symptomIds] — explicit canonical symptom ids
 * @param {string[]} [input.partIds] — explicit canonical part ids
 * @param {string} [input.distribution]
 * @param {string} [input.environment]
 * @param {string} [input.onset]
 * @param {string} [input.leafAge] — 'young' | 'old'
 * @returns {{cropId:string|null, symptoms:string[], parts:string[],
 *   distribution:string|null, environment:string|null, onset:string|null,
 *   provided:number}}
 */
export function buildTriageObservation(input = {}) {
  const symptoms = new Set();
  const parts = new Set();

  if (Array.isArray(input.symptomIds)) {
    for (const id of input.symptomIds) if (id) symptoms.add(id);
  }
  if (input.symptomTypeId && SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS[input.symptomTypeId]) {
    for (const id of SYMPTOM_TYPE_TO_TRIAGE_SYMPTOMS[input.symptomTypeId]) symptoms.add(id);
  }

  if (Array.isArray(input.partIds)) {
    for (const id of input.partIds) if (id) parts.add(id);
  }
  if (input.partId && PART_TO_TRIAGE_PARTS[input.partId]) {
    for (const id of PART_TO_TRIAGE_PARTS[input.partId]) parts.add(id);
  }
  if (input.leafAge && TRIAGE_LEAF_AGE_PARTS[input.leafAge]) {
    for (const id of TRIAGE_LEAF_AGE_PARTS[input.leafAge]) parts.add(id);
  }

  // Leaf localization (পাতার কোন অংশে) — কিনারায়/শিরা/শিরার মাঝে/পুরো পাতা.
  // Unknown ids are dropped, never guessed. The কিনারায় answer is NOT a
  // pattern: the wizard maps it onto the canonical `margin` SYMPTOM instead
  // (see fieldGuideCauseGroups.js TRIAGE_LEAF_PATTERNS provenance note).
  const leafPatterns = [];
  if (Array.isArray(input.leafPatterns)) {
    for (const id of input.leafPatterns) {
      if (LEAF_PATTERN_IDS.has(id) && !leafPatterns.includes(id)) leafPatterns.push(id);
    }
  }

  const observation = {
    cropId: input.cropId || null,
    symptoms: [...symptoms],
    parts: [...parts],
    distribution: input.distribution || null,
    environment: input.environment || null,
    onset: input.onset || null,
    leafPatterns,
  };

  observation.provided =
    (observation.symptoms.length ? 1 : 0) +
    (observation.parts.length ? 1 : 0) +
    (observation.distribution ? 1 : 0) +
    (observation.environment ? 1 : 0) +
    (observation.onset ? 1 : 0) +
    (observation.leafPatterns.length ? 1 : 0);

  return observation;
}

function intersectCount(selected, allowed) {
  if (!Array.isArray(selected) || selected.length === 0) return 0;
  if (!Array.isArray(allowed) || allowed.length === 0) return 0;
  let hits = 0;
  for (const value of selected) if (allowed.includes(value)) hits += 1;
  return hits;
}

/** Does a signal rule fire? Every stated dimension must match. */
function signalRuleMatches(rule, observation) {
  const dims = ["symptoms", "parts", "distributions", "environments", "onsets"];
  for (const dim of dims) {
    const wanted = rule[dim];
    if (!wanted || wanted.length === 0) continue;
    const actual =
      dim === "symptoms"
        ? observation.symptoms
        : dim === "parts"
          ? observation.parts
          : dim === "distributions"
            ? [observation.distribution].filter(Boolean)
            : dim === "environments"
              ? [observation.environment].filter(Boolean)
              : [observation.onset].filter(Boolean);
    if (!intersectCount(actual, wanted)) return false;
  }
  return true;
}

/**
 * Score one cause group against an observation.
 * The score is the number of matching CLUES (the field guide calls these
 * "মিলের সূত্র"), never a probability.
 */
function scoreGroup(group, observation) {
  const rules = CAUSE_GROUP_RULES[group.id] || {};
  const matched = [];
  let score = 0;

  const symptomHits = intersectCount(observation.symptoms, rules.symptoms);
  if (symptomHits > 0) {
    score += symptomHits;
    for (const id of rules.symptoms) {
      if (observation.symptoms.includes(id)) {
        matched.push({ dimension: "symptom", value: id, labelBn: symptomLabelBn(id) });
      }
    }
  }

  if (intersectCount(observation.parts, rules.parts) > 0) {
    score += 1;
    for (const id of rules.parts) {
      if (observation.parts.includes(id)) {
        matched.push({ dimension: "part", value: id, labelBn: partLabelBn(id) });
      }
    }
  }

  if (rules.distributions && observation.distribution && rules.distributions.includes(observation.distribution)) {
    score += 1;
    matched.push({
      dimension: "distribution",
      value: observation.distribution,
      labelBn: distributionLabelBn(observation.distribution),
    });
  }

  if (rules.environments && observation.environment && rules.environments.includes(observation.environment)) {
    score += 1;
    matched.push({
      dimension: "environment",
      value: observation.environment,
      labelBn: environmentLabelBn(observation.environment),
    });
  }

  if (rules.onsets && observation.onset && rules.onsets.includes(observation.onset)) {
    score += 1;
    matched.push({ dimension: "onset", value: observation.onset, labelBn: onsetLabelBn(observation.onset) });
  }

  if (intersectCount(observation.leafPatterns, rules.leafPatterns) > 0) {
    score += 1;
    for (const id of rules.leafPatterns) {
      if (observation.leafPatterns.includes(id)) {
        matched.push({ dimension: "leaf-pattern", value: id, labelBn: leafPatternLabelBn(id) });
      }
    }
  }

  const signals = CAUSE_GROUP_SIGNALS.filter((rule) => rule.cause === group.id && signalRuleMatches(rule, observation));

  return { score, matched, signals };
}

/**
 * Confidence band from the clue count, following the field guide's own
 * thresholds (>=3 clues → high, >=1 clue → medium) with one addition: a
 * matched conjunctive signal rule can promote a group on its own.
 */
function bandFor(score, signals) {
  const best = signals.reduce((acc, s) => {
    if (s.confidence === "high") return "high";
    if (s.confidence === "medium" && acc !== "high") return "medium";
    return acc;
  }, null);
  if (best === "high" || score >= 3) return "high";
  if (best === "medium" || score >= 1) return "medium";
  return "low";
}

const BAND_BN = { high: "উচ্চ ভরসা", medium: "মাঝারি ভরসা", low: "কম ভরসা" };

/**
 * Triage an observation into ranked cause groups.
 *
 * @param {Object} observation — preferably built by buildTriageObservation()
 * @returns {Object} triage result
 */
export function triageCauses(observation = {}) {
  const obs = normalizeObservation(observation);

  const groups = CAUSE_GROUPS.map((group) => {
    const { score, matched, signals } = scoreGroup(group, obs);
    const band = bandFor(score, signals);
    const crop = obs.cropId ? fieldGuideCrop(obs.cropId) : null;
    const cropPlausible = crop ? crop.likelyCauses.includes(group.id) : null;
    return {
      id: group.id,
      nameBn: group.nameBn,
      nameShortBn: group.nameShortBn,
      icon: group.icon,
      color: group.color,
      causalTypes: group.causalTypes,
      score,
      band,
      bandBn: BAND_BN[band],
      active: score > 0,
      matched,
      signals,
      reasons: signals.map((s) => s.reasonBn),
      aboutBn: group.aboutBn,
      verifyBn: group.verifyBn,
      commonCropsBn: group.commonCropsBn,
      cropPlausible,
    };
  });

  // Rank: clue count desc, then high-band first, then stable name order.
  groups.sort(
    (a, b) => b.score - a.score || (a.band === b.band ? a.nameBn.localeCompare(b.nameBn) : a.band === "high" ? -1 : 1),
  );

  const top = groups.find((g) => g.score > 0) || null;
  const crop = obs.cropId ? fieldGuideCrop(obs.cropId) : null;

  return {
    groups,
    top,
    activeGroups: groups.filter((g) => g.active),
    observation: obs,
    providedDimensions: obs.provided,
    observationComplete: obs.provided >= 3,
    crop: crop ? { id: crop.id, nameBn: crop.nameBn, icon: crop.icon, seasonBn: crop.seasonBn } : null,
    disclaimerBn: TRIAGE_DISCLAIMER_BN,
    source: FIELD_GUIDE_SOURCE,
    modelLimitations: [
      "triage score is a count of matching clues, not a probability",
      "a zero score means no clue matched, not that the cause is ruled out",
      "the triage output is a screening hypothesis, never a confirmed diagnosis",
      "the triage layer never recommends a pesticide or a specific product",
    ],
  };
}

/** Accept both a raw and a pre-normalized observation. */
function normalizeObservation(observation) {
  if (observation && Array.isArray(observation.symptoms) && typeof observation.provided === "number") {
    return observation;
  }
  return buildTriageObservation(observation);
}

/**
 * The causal taxonomy of a disease record, whichever field the host uses:
 *   - diseaseEngine.js → `causalType`
 *   - cropDiseases.js  → `cause`  (uses 'insect' where diseaseEngine uses 'pest')
 * Unknown stays unknown (null) — an unknown type is never penalised.
 *
 * @param {Object} disease
 * @returns {string|null}
 */
export function causalTypeOf(disease) {
  if (!disease || typeof disease !== "object") return null;
  const raw = disease.causalType || disease.cause || null;
  if (typeof raw !== "string" || !raw.trim()) return null;
  return raw.trim().toLowerCase();
}

/**
 * Apply a mild cause-group prior to a species candidate.
 *
 * Rules (deliberately conservative):
 *   - unknown causal type → never changed, never penalised;
 *   - candidate matches the top group → small boost (+6);
 *   - candidate of another type → NEVER penalised here, because a group
 *     mismatch is weak evidence against one specific species (differentials
 *     are common). The "no species matches this group at all" case is
 *     handled by diagnose(), which applies a single group-level penalty.
 *
 * @param {Object} disease
 * @param {Object} triage — result of triageCauses()
 * @param {number} baseConfidence — confidence before the prior
 * @param {{boost?:number, floor?:number, ceiling?:number}} [options]
 * @returns {{confidence:number, aligned:boolean|null, causeType:string|null}}
 */
export function applyTriagePrior(disease, triage, baseConfidence, options = {}) {
  const { boost = 6, floor = 40, ceiling = 92 } = options;
  const causeType = causalTypeOf(disease);
  const top = triage && triage.top ? triage.top : null;

  if (!causeType || !top || top.score === 0) {
    return { confidence: clampConfidence(baseConfidence, floor, ceiling), aligned: null, causeType };
  }

  const group = causeGroupById(top.id);
  const matches = group ? group.causalTypes.includes(causeType) : false;
  const confidence = matches ? baseConfidence + boost : baseConfidence;
  return {
    confidence: clampConfidence(confidence, floor, ceiling),
    aligned: matches ? true : false,
    causeType,
  };
}

/**
 * Does the top cause group have any species-level candidate in the pool?
 * When it does not (e.g. nutrition, water, weather, pest with no entry),
 * the species name cannot be the answer — the honest output is the group
 * plus its field checks, not a disease.
 *
 * @param {Object} triage
 * @param {Array<Object>} candidates
 * @returns {{hasSpecies:boolean, matchingIds:string[]}}
 */
export function groupSpeciesCoverage(triage, candidates = []) {
  const top = triage && triage.top ? triage.top : null;
  if (!top) return { hasSpecies: true, matchingIds: [] };
  const group = causeGroupById(top.id);
  if (!group) return { hasSpecies: true, matchingIds: [] };
  const matchingIds = candidates
    .filter((d) => {
      const type = causalTypeOf(d);
      return type ? group.causalTypes.includes(type) : false;
    })
    .map((d) => d.id);
  return { hasSpecies: matchingIds.length > 0, matchingIds };
}

function clampConfidence(value, floor, ceiling) {
  const n = typeof value === "number" && !Number.isNaN(value) ? value : floor;
  return Math.max(floor, Math.min(ceiling, Math.round(n)));
}

export { BAND_BN };

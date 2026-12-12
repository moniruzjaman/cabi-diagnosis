/**
 * Crop Health Case Management — local-first case store.
 *
 * Backs the MONITOR and EVALUATE pillars of the six-pillar Crop Health
 * Intelligence workflow:  DETECT → TREAT → PREVENT → MONITOR → EVALUATE → LEARN
 *
 * Design decisions (see docs/six-pillar-architecture.md):
 *   - Local-first: everything lives in localStorage under UDH_CASES_KEY.
 *     No account, no server round-trip, works fully offline.
 *   - Privacy: original crop photographs are NEVER persisted here. Cases
 *     store metadata and (optionally, user-consented) small thumbnails.
 *     The app's privacy policy promises photos are not uploaded — this
 *     store honours that promise by default.
 *   - Mirrors the logical entity model as JSON documents:
 *       crop_health_cases   → case objects (id, status, crop, variety…)
 *       case_observations   → case.observations[]
 *       diagnosis_evidence  → case.diagnosisEvidence
 *       treatment_records   → case.treatments[]
 *       prevention_actions  → case.preventionActions[]
 *       monitoring_records  → case.monitoring[] (follow-up reminders)
 *       evaluation_results  → case.evaluation
 *       learning_insights   → module-level learning insights registry
 *
 * Server sync: case METADATA (never photos/GPS) is flushed by the offline
 * sync queue to POST /api/cases → api/community.js "cases" resource →
 * Turso crop_health_cases table (idempotent by client_record_id). This
 * extends the existing serverless function — no new deploy target
 * (Vercel Hobby 12-function cap).
 */

import { enqueue, getQueue, processQueue } from "../intelligence/syncQueue.js";

const UDH_CASES_KEY = "udh-crop-cases-v1";
const UDH_INSIGHTS_KEY = "udh-learning-insights-v1";

/** Maximum stored thumbnails per case (small JPEG data URLs, ~20-40 KB each). */
const MAX_THUMBNAILS_PER_CASE = 6;

// ─── IDs & time ──────────────────────────────────────────────────────────────

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

/** Keep only bounded weather observations in the local case evidence. */
function normalizeFieldWeatherSnapshot(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const bounds = {
    temperatureC: [-10, 60],
    humidity: [0, 100],
    rainfall24h: [0, 500],
    leafWetnessHours: [0, 24],
    windSpeed: [0, 200],
  };
  const values = {};
  for (const [key, [min, max]] of Object.entries(bounds)) {
    const value = input.values?.[key];
    if (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= min &&
      value <= max
    ) {
      values[key] = value;
    }
  }
  if (Object.keys(values).length === 0) return null;
  const live =
    input.source === "live" &&
    typeof input.fetchedAt === "string" &&
    !Number.isNaN(Date.parse(input.fetchedAt));
  return {
    source: live ? "live" : "manual",
    values,
    fetchedAt: live ? input.fetchedAt : null,
  };
}

// ─── Store primitives ────────────────────────────────────────────────────────

function safeParse(json, fallback) {
  try {
    const v = JSON.parse(json);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

// ─── Case metadata sync (local-first; metadata only) ─────────────────────────

/**
 * Metadata-only sync payload for a case. Deliberately EXCLUDES location
 * (precise GPS) and any image data — those never leave the device; the
 * sync queue's sanitizePayload whitelist and the server validator enforce
 * the same contract again.
 */
function caseSyncPayload(c) {
  return {
    crop: c.crop || "",
    variety: c.variety || "",
    district: c.district || "",
    upazila: c.upazila || "",
    growthStage: c.growthStage || "",
    status: c.status || "",
    severity: c.observations?.length ? c.observations[c.observations.length - 1].severity : "",
    symptomSummary: (c.diagnosisEvidence?.keySymptoms || []).slice(0, 5).join(", "),
  };
}

/** Enqueue a metadata sync record + mark the case as queued. Never throws. */
function queueCaseSync(caseObj, type) {
  try {
    enqueue({ caseId: caseObj.id, type, payload: caseSyncPayload(caseObj) });
    setSyncStatus(caseObj.id, "pending");
  } catch {
    // Sync bookkeeping must never block a local save (offline-first).
  }
}

const CASE_STATUS_FROM_QUEUE = { pending: "pending", syncing: "pending", synced: "synced", failed: "failed" };

/**
 * Flush the offline sync queue to the backend and reconcile each case's
 * own syncStatus with the queue's ground truth. Safe to call offline —
 * processQueue() no-ops while navigator.online is false.
 * @returns {Promise<number>} records processed (0 when offline)
 */
export async function flushCaseSync() {
  let processed = 0;
  try {
    processed = await processQueue();
  } catch {
    return 0;
  }

  const latest = new Map();
  for (const record of getQueue()) {
    if (record.caseId) latest.set(record.caseId, record.syncStatus);
  }

  const cases = loadCases();
  let changed = false;
  for (const c of cases) {
    const queueStatus = latest.get(c.id);
    if (!queueStatus) continue;
    const mapped = CASE_STATUS_FROM_QUEUE[queueStatus] || "pending";
    if (mapped !== c.syncStatus) {
      c.syncStatus = mapped;
      changed = true;
    }
  }
  if (changed) saveCases(cases);
  return processed;
}

export function loadCases() {
  try {
    return safeParse(localStorage.getItem(UDH_CASES_KEY), []);
  } catch {
    return [];
  }
}

export function saveCases(cases) {
  try {
    localStorage.setItem(UDH_CASES_KEY, JSON.stringify(cases));
    return true;
  } catch {
    // Storage full — drop thumbnails first (they are the biggest payload),
    // then retry once so metadata is never lost.
    try {
      const slim = cases.map((c) => ({ ...c, thumbnail: null }));
      localStorage.setItem(UDH_CASES_KEY, JSON.stringify(slim));
      return true;
    } catch {
      return false;
    }
  }
}

// ─── Case lifecycle ──────────────────────────────────────────────────────────

export const CASE_STATUSES = ["active", "monitoring", "resolved", "closed"];

export const STATUS_LABELS_BN = {
  active: "চলমান",
  monitoring: "পর্যবেক্ষণে",
  resolved: "সেরে উঠেছে",
  closed: "বন্ধ",
};

/**
 * Create a crop health case. The first observation is created automatically
 * from the provided context so every case starts with a baseline record.
 *
 * @param {object} input
 * @param {string} input.crop - Bengali crop name (e.g. 'ধান')
 * @param {string} [input.variety]
 * @param {string} [input.district]
 * @param {string} [input.upazila]
 * @param {string} [input.season]
 * @param {string} [input.growthStage]
 * @param {number} [input.lat]
 * @param {number} [input.lon]
 * @param {object} [input.diagnosisEvidence] - { diseaseName, diseaseNameBn, cause,
 *   confidence, confidencePct, provider, source: 'ai'|'offline'|'manual',
 *   alternatives: [], keySymptoms: [], canonicalCropId, cropSeason, cropVariant }
 * @param {string} [input.thumbnail] - small data-URL (user-consented)
 * @param {boolean} [input.photoConsent] - explicit consent to keep thumbnails
 * @returns {{case: object, cases: object[]}}
 */
export function createCase(input = {}) {
  const cases = loadCases();
  const ts = nowIso();
  const photoConsent = !!input.photoConsent;
  const c = {
    id: makeId("case"),
    createdAt: ts,
    updatedAt: ts,
    status: "active",
    crop: input.crop || "",
    variety: input.variety || "",
    district: input.district || "",
    upazila: input.upazila || "",
    season: input.season || "",
    growthStage: input.growthStage || "",
    location: input.lat != null && input.lon != null ? { lat: input.lat, lon: input.lon } : null,
    // diagnosis_evidence — source + confidence are always recorded so
    // "why was this suggested" stays answerable months later.
    diagnosisEvidence: input.diagnosisEvidence
      ? {
          diseaseName: input.diagnosisEvidence.diseaseName || "",
          diseaseNameBn: input.diagnosisEvidence.diseaseNameBn || "",
          cause: input.diagnosisEvidence.cause || "",
          confidence: input.diagnosisEvidence.confidence || "",
          confidencePct: input.diagnosisEvidence.confidencePct ?? null,
          provider: input.diagnosisEvidence.provider || null,
          source: input.diagnosisEvidence.source || "manual",
          alternatives: input.diagnosisEvidence.alternatives || [],
          keySymptoms: input.diagnosisEvidence.keySymptoms || [],
          // Phase 5 merger top-disease id — set by the wizard and read by
          // copilotContext.buildCaseContext; persisted so the field-copilot
          // chain survives save → reopen (was previously dropped here).
          topDisease: input.diagnosisEvidence.topDisease || null,
          // Optional field weather stays local to this case and is bounded before storage.
          fieldWeather: normalizeFieldWeatherSnapshot(input.diagnosisEvidence.fieldWeather),\n          // A2 identity chain — the canonical crop id (and optional
          // season/variant) resolved once at save time so a saved case is
          // traceable to a stable identity, not just a display string.
          // Additive + optional: existing cases without these stay valid.
          canonicalCropId: input.diagnosisEvidence.canonicalCropId || null,
          cropSeason: input.diagnosisEvidence.cropSeason || null,
          cropVariant: input.diagnosisEvidence.cropVariant || null,
          recordedAt: ts,
        }
      : null,
    // User consent governs thumbnail persistence (default: not stored).
    thumbnail: photoConsent && input.thumbnail ? input.thumbnail : null,
    photoConsent,
    observations: [],
    treatments: [],
    preventionActions: [],
    monitoring: [],
    evaluation: null,
    // Optional intelligence fields (non-breaking — default null).
    // Populated by the Disease Risk Radar (src/intelligence/riskRadar.js)
    // and the Crop Protection Decision Engine (src/intelligence/protectionDecisionEngine.js).
    riskAssessment: null,
    scoutingAction: null,
    protectionDecision: null,
    // R3 — explicit diagnosis confirmation status. Default "unconfirmed".
    // Gate 1 of the protection engine requires "confirmed"; an unconfirmed
    // diagnosis blocks chemical approval (scouting-first, officer-confirmable).
    confirmationStatus: input.confirmationStatus || "unconfirmed",
    // Phase 3 — Field Health Passport fields (non-breaking, default null).
    // Populated by the Field Location Picker, sync queue, and verification
    // workflow (src/intelligence/{gpsUtils,syncQueue,auditDb}.js).
    fieldId: null,
    fieldLocation: null,
    syncStatus: "pending",
    verification: null,
  };
  // Baseline observation
  c.observations.push({
    id: makeId("obs"),
    date: ts,
    severity: input.initialSeverity || "moderate",
    severityPct: input.initialSeverityPct ?? null,
    notes: input.initialNotes || "",
    symptoms: input.initialSymptoms || "",
    thumbnail: null,
  });
  cases.push(c);
  saveCases(cases);
  // Sync producer — metadata only (photos and precise GPS stay local).
  queueCaseSync(c, "case_created");
  return { case: c, cases };
}

export function getCaseById(id) {
  return loadCases().find((c) => c.id === id) || null;
}

export function updateCase(id, patch) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  // Immutable id/createdAt; everything else patchable.
  const { id: _id, createdAt: _createdAt, ...rest } = patch;
  cases[idx] = { ...cases[idx], ...rest, updatedAt: nowIso() };
  saveCases(cases);
  return cases[idx];
}

export function deleteCase(id) {
  const cases = loadCases();
  const next = cases.filter((c) => c.id !== id);
  saveCases(next);
  return next;
}

// ─── Observations (case_observations) ────────────────────────────────────────

/**
 * Append a follow-up observation (monitoring_records + case_observations).
 * @param {string} caseId
 * @param {{severity?: string, severityPct?: number|null, notes?: string,
 *          symptoms?: string, thumbnail?: string|null, date?: string}} obs
 */
export function addObservation(caseId, obs = {}) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  let thumb = null;
  if (
    obs.thumbnail &&
    c.photoConsent &&
    (c.thumbnail ? countThumbnails(c) : countThumbnails(c)) < MAX_THUMBNAILS_PER_CASE
  ) {
    thumb = obs.thumbnail;
  }
  const entry = {
    id: makeId("obs"),
    date: obs.date || nowIso(),
    severity: obs.severity || "moderate",
    severityPct: obs.severityPct ?? null,
    notes: obs.notes || "",
    symptoms: obs.symptoms || "",
    thumbnail: thumb,
  };
  c.observations.push(entry);
  // Auto-close monitoring reminder if one is pending for this follow-up.
  c.monitoring = c.monitoring.map((m) =>
    m.status === "pending" ? { ...m, status: "done", completedAt: entry.date } : m,
  );
  c.updatedAt = nowIso();
  if (c.status === "resolved" || c.status === "closed") {
    // Re-opening via new observation keeps the lifecycle honest.
    c.status = "monitoring";
  }
  saveCases(cases);
  queueCaseSync(c, "observation");
  return c;
}

function countThumbnails(c) {
  return (c.observations || []).filter((o) => o.thumbnail).length + (c.thumbnail ? 1 : 0);
}

// ─── Treatments (treatment_records) ──────────────────────────────────────────

/**
 * Record an applied treatment. Registered-product info is copied verbatim
 * from the pesticide registry — never fabricated here.
 * @param {string} caseId
 * @param {{date?: string, type?: 'cultural'|'biological'|'chemical'|'mechanical',
 *          description: string, productName?: string, activeIngredient?: string,
 *          moaGroup?: string, dosage?: string, cost?: number|null, notes?: string,
 *          // Ported application-context fields (protection intelligence):
 *          treatedAreaValue?: number|null, treatedAreaUnit?: string|null,
 *          weatherConditions?: string, operator?: string, followUpDate?: string}} t
 */
export function addTreatment(caseId, t = {}) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  c.treatments.push({
    id: makeId("trt"),
    date: t.date || nowIso(),
    type: t.type || "cultural",
    description: t.description || "",
    productName: t.productName || "",
    activeIngredient: t.activeIngredient || "",
    moaGroup: t.moaGroup || "",
    dosage: t.dosage || "",
    cost: t.cost ?? null,
    notes: t.notes || "",
    targetDisease: t.targetDisease || null,
    // Ported application-context fields. All optional (legacy records simply
    // lack them); weatherConditions is a snapshot string captured at record
    // time, never a fabricated measurement.
    treatedAreaValue: t.treatedAreaValue ?? null,
    treatedAreaUnit: t.treatedAreaUnit || null,
    weatherConditions: t.weatherConditions || null,
    operator: t.operator || null,
    followUpDate: t.followUpDate || null,
  });
  c.updatedAt = nowIso();
  saveCases(cases);
  queueCaseSync(c, "treatment");
  return c;
}

/**
 * Set the case's diagnosis confirmation status.
 * @param {string} caseId
 * @param {"unconfirmed"|"confirmed"|"rejected"} status
 * @returns {object|null} the updated case, or null if not found
 */
export function setConfirmationStatus(caseId, status) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  if (!["unconfirmed", "confirmed", "rejected"].includes(status)) return null;
  cases[idx].confirmationStatus = status;
  cases[idx].updatedAt = nowIso();
  saveCases(cases);
  return cases[idx];
}

// ─── Prevention actions (prevention_actions) ─────────────────────────────────

export function addPreventionAction(caseId, p = {}) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  c.preventionActions.push({
    id: makeId("prev"),
    date: p.date || nowIso(),
    action: p.action || "",
    category: p.category || "hygiene",
    notes: p.notes || "",
  });
  c.updatedAt = nowIso();
  saveCases(cases);
  return c;
}

// ─── Monitoring reminders (monitoring_records) ───────────────────────────────

/**
 * Schedule a follow-up reminder N days from now.
 * @param {string} caseId
 * @param {{dueInDays?: number, note?: string, title?: string}} r
 */
export function addMonitoringReminder(caseId, r = {}) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  const due = new Date(Date.now() + (r.dueInDays ?? 7) * 86400000).toISOString();
  c.monitoring.push({
    id: makeId("mon"),
    title: r.title || "ফলো-আপ পর্যবেক্ষণ",
    note: r.note || "",
    dueAt: due,
    status: "pending",
    completedAt: null,
  });
  c.updatedAt = nowIso();
  saveCases(cases);
  return c;
}

/**
 * Cache a Disease Risk Radar snapshot on the case (non-breaking optional
 * field). Called by the RiskRadarWidget after each weather-driven computation.
 * Stores a slimmed projection — the full result stays in component state.
 * @param {string} caseId
 * @param {object} radarResult - output of computeRiskRadar()
 * @returns {object|null} the updated case
 */
export function updateRiskAssessment(caseId, radarResult) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  c.riskAssessment = {
    riskLevel: radarResult.riskLevel,
    overallRiskScore: radarResult.overallRiskScore,
    dataFreshness: radarResult.dataFreshness,
    topDisease: radarResult.diseaseForecast?.diseases?.[0]?.disease?.id ?? null,
    topDiseaseNameBn: radarResult.diseaseForecast?.diseases?.[0]?.disease?.nameBn ?? null,
    modelLimitations: (radarResult.modelLimitations || []).slice(0, 3),
    computedAt: radarResult.computedAt,
  };
  c.scoutingAction = radarResult.scoutingAction
    ? {
        priority: radarResult.scoutingAction.priority,
        title: radarResult.scoutingAction.title,
        titleBn: radarResult.scoutingAction.titleBn,
        nextObservationDate: radarResult.scoutingAction.windowEnd,
      }
    : null;
  c.updatedAt = nowIso();
  saveCases(cases);
  return c;
}

// ─── Field Health Passport (Phase 3) ─────────────────────────────────────────

/**
 * Record a field location on a case. Auto-assigns a stable fieldId the
 * first time a location is set so the passport has a coherent identity.
 * Reads loadCases(), finds the case, sets the field, and saves.
 * @param {string} caseId
 * @param {{lat: number, lng: number, accuracy: number}} loc
 * @returns {object|null} the updated case, or null if not found
 */
export function setFieldLocation(caseId, loc) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  if (!c.fieldId) c.fieldId = makeId("field");
  c.fieldLocation = {
    lat: loc.lat,
    lng: loc.lng,
    accuracy: loc.accuracy,
    recordedAt: nowIso(),
  };
  c.updatedAt = nowIso();
  saveCases(cases);
  return c;
}

/**
 * Set the sync status of a case (pending | syncing | synced | failed).
 * Mirrors the sync queue so a case's own record reflects sync state.
 * @param {string} caseId
 * @param {"pending"|"syncing"|"synced"|"failed"} status
 * @returns {object|null} the updated case, or null if not found
 */
export function setSyncStatus(caseId, status) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  cases[idx].syncStatus = status;
  cases[idx].updatedAt = nowIso();
  saveCases(cases);
  return cases[idx];
}

/**
 * Set the verification result on a case (e.g. an officer's approved/rejected
 * decision from a ValidationTask). Shape: { status, officer, remarks, decidedAt }.
 * @param {string} caseId
 * @param {object} verification
 * @returns {object|null} the updated case, or null if not found
 */
export function setVerification(caseId, verification) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  cases[idx].verification = {
    status: verification?.status || "pending",
    officer: verification?.officer || "",
    remarks: verification?.remarks || "",
    decidedAt: verification?.decidedAt || nowIso(),
  };
  cases[idx].updatedAt = nowIso();
  saveCases(cases);
  return cases[idx];
}

/**
 * Cases whose reminders are due (for the Home dashboard widget).
 * @returns {Array<{case: object, reminder: object}>}
 */
export function getDueReminders() {
  const now = Date.now();
  const out = [];
  for (const c of loadCases()) {
    for (const m of c.monitoring || []) {
      if (m.status === "pending" && new Date(m.dueAt).getTime() <= now) {
        out.push({ case: c, reminder: m });
      }
    }
  }
  return out.sort((a, b) => new Date(a.reminder.dueAt) - new Date(b.reminder.dueAt));
}

// ─── Evaluation (evaluation_results) ─────────────────────────────────────────

export const OUTCOME_LABELS_BN = {
  recovered: "সেরে উঠেছে",
  improved: "উন্নতি হয়েছে",
  unchanged: "অপরিবর্তিত",
  worsened: "খারাপ হয়েছে",
  failed: "ব্যর্থ হয়েছে",
};

/**
 * Record an evaluation comparing the latest observation with the baseline.
 * The caller supplies before/after severities; this helper only computes
 * deltas — it deliberately does NOT claim treatment causality (images and
 * severity notes alone cannot prove cause and effect).
 *
 * @param {string} caseId
 * @param {{date?: string, outcome?: 'recovered'|'improved'|'unchanged'|'worsened'|'failed',
 *          beforeSeverityPct?: number|null, afterSeverityPct?: number|null,
 *          recoveryNote?: string, totalCost?: number|null,
 *          lessonsLearned?: string, userVerified?: boolean,
 *          // Ported protection-intelligence outcome fields:
 *          treatmentId?: string|null,       - link outcome to the specific application
 *          effectiveness?: 'effective'|'partial'|'ineffective'|'unclear',
 *          recurrence?: boolean|null,       - did the pest/disease come back?
 *          suspectedResistance?: boolean    - investigation trigger, NEVER a diagnosis
 *         }} ev
 */
export function recordEvaluation(caseId, ev = {}) {
  const cases = loadCases();
  const idx = cases.findIndex((c) => c.id === caseId);
  if (idx === -1) return null;
  const c = cases[idx];
  const before = ev.beforeSeverityPct ?? c.observations[0]?.severityPct ?? null;
  const after = ev.afterSeverityPct ?? c.observations[c.observations.length - 1]?.severityPct ?? null;
  c.evaluation = {
    id: makeId("eval"),
    date: ev.date || nowIso(),
    outcome: ev.outcome || "unchanged",
    beforeSeverityPct: before,
    afterSeverityPct: after,
    severityDelta: before != null && after != null ? before - after : null,
    recoveryNote: ev.recoveryNote || "",
    totalCost: ev.totalCost ?? null,
    lessonsLearned: ev.lessonsLearned || "",
    // userVerified=true only when the farmer explicitly confirms; the app
    // never auto-promotes unverified feedback into authoritative knowledge.
    userVerified: !!ev.userVerified,
    causalityDisclaimer: true,
    // Ported protection-intelligence outcome fields. suspectedResistance is
    // an INVESTIGATION TRIGGER only — the app never diagnoses resistance;
    // the UI tells the farmer to report to the local DAE office for
    // resistance monitoring when this is set.
    treatmentId: ev.treatmentId || null,
    effectiveness: ev.effectiveness || null,
    recurrence: ev.recurrence ?? null,
    suspectedResistance: !!ev.suspectedResistance,
  };
  c.status = ev.outcome === "recovered" ? "resolved" : ev.outcome === "failed" ? "closed" : "monitoring";
  c.updatedAt = nowIso();
  saveCases(cases);
  queueCaseSync(c, "evaluation");
  return c;
}

// ─── Learning insights (learning_insights) ───────────────────────────────────

/**
 * Promote a verified evaluation into a personal learning insight.
 * These are the farmer's OWN field lessons (clearly labelled as
 * field-verified by the user, not as CABI guidance) surfaced in Pillar 6.
 */
export function addLearningInsight(caseId, insight = {}) {
  const c = getCaseById(caseId);
  if (!c || !c.evaluation) return null;
  const list = safeParse(localStorage.getItem(UDH_INSIGHTS_KEY), []);
  const entry = {
    id: makeId("ins"),
    createdAt: nowIso(),
    caseId,
    crop: c.crop,
    diseaseName: c.diagnosisEvidence?.diseaseName || "",
    diseaseNameBn: c.diagnosisEvidence?.diseaseNameBn || "",
    outcome: c.evaluation.outcome,
    lesson: insight.lesson || c.evaluation.lessonsLearned || "",
    treatmentsTried: (c.treatments || []).map((t) => t.description).filter(Boolean),
    verified: !!c.evaluation.userVerified,
    source: "field-case",
  };
  list.unshift(entry);
  localStorage.setItem(UDH_INSIGHTS_KEY, JSON.stringify(list.slice(0, 50)));
  return entry;
}

export function getLearningInsights() {
  return safeParse(localStorage.getItem(UDH_INSIGHTS_KEY), []);
}

// ─── Dashboard helpers ───────────────────────────────────────────────────────

/** Active (non-closed) cases, newest first. */
export function getActiveCases() {
  return loadCases()
    .filter((c) => c.status === "active" || c.status === "monitoring")
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

/** Compact stats for the Home dashboard header chips. */
export function getCaseStats() {
  const cases = loadCases();
  const reminders = getDueReminders().length;
  return {
    total: cases.length,
    active: cases.filter((c) => c.status === "active").length,
    monitoring: cases.filter((c) => c.status === "monitoring").length,
    resolved: cases.filter((c) => c.status === "resolved").length,
    failed: cases.filter((c) => c.evaluation?.outcome === "failed").length,
    dueReminders: reminders,
  };
}

/** Latest severity of a case (as % if recorded, else label). */
export function latestSeverity(c) {
  const o = (c.observations || [])[c.observations.length - 1] || c.observations?.[0];
  if (!o) return { label: "—", pct: null };
  return { label: o.severity, pct: o.severityPct };
}

/** Downscale an image data-URL to a small thumbnail (max 240px, JPEG q0.6). */
export function makeThumbnail(dataUrl) {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        const MAX = 240;
        let { width: w, height: h } = img;
        if (w > MAX || h > MAX) {
          if (w > h) {
            h = Math.round((h * MAX) / w);
            w = MAX;
          } else {
            w = Math.round((w * MAX) / h);
            h = MAX;
          }
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", 0.6));
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    } catch {
      resolve(null);
    }
  });
}

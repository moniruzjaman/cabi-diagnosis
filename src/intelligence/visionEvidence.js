// Photo evidence for the structured diagnosis wizard.
//
// A photo is a SECOND, weaker line of evidence — it never overrides what the
// farmer described. This module turns an on-device vision prediction into an
// `onnx` source for the diagnosis merger, and it is where the honesty rules
// for that source live:
//
//   1. Only a VALIDATED model may contribute. `src/offline/visionRouter.js`
//      decides which crops have a validated engine (potato, tomato) and
//      fails closed for every other crop — an unverified model is never
//      routed to a crop.
//   2. The model's score is a raw softmax output — NOT a probability that the
//      plant is diseased. It is capped, and it is always labelled as a hint.
//   3. A photo may CORROBORATE a candidate the knowledge base already
//      offers. It never introduces a disease the database does not know.
//   4. "Healthy" is evidence too — it contradicts the disease candidates.
//
// Pure module: no React, no network, no ONNX runtime. The browser-only
// classifier is invoked by the wizard; this file only interprets its output.

import { resolveVisionRoute } from "../offline/visionRouter.js";
import { findCropDiseaseForVitPrediction } from "../offline/vitIntegration.js";

/**
 * Upper bound for a vision confidence handed to the merger. A softmax output
 * is never allowed to reach 1.0 — the photo is a hint, not a confirmation.
 */
export const VISION_CONFIDENCE_CAP = 0.95;

/**
 * Minimum model score before a "healthy" reading is allowed to contradict the
 * disease candidates. Below this the model is simply unsure, which is not the
 * same as saying the plant is healthy.
 */
export const HEALTHY_CONTRADICTION_MIN = 0.6;

/**
 * What kind of image analysis (if any) the selected crop can use.
 *
 * @param {string|null} cropHint  Display string, alias or canonical crop id.
 * @returns {{
 *   available: boolean,
 *   engine: string,
 *   cropId: string|null,
 *   coverage: string,
 *   reasonBn: string,
 *   modelLabelBn: string|null,
 * }}
 */
export function planVisionEvidence(cropHint) {
  const route = resolveVisionRoute(cropHint);
  const available = route.engine === "plantvillage" || route.engine === "auto";
  return {
    available,
    engine: route.engine,
    cropId: route.cropId ?? null,
    coverage: route.coverage,
    reasonBn: route.reasonBn,
    modelLabelBn: available ? "PlantVillage ১৫-শ্রেণি (যাচাইকৃত, ডিভাইসেই)" : null,
  };
}

function normName(name) {
  return String(name || "")
    .replace(/[\s_]+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Find the pool candidate a prediction refers to.
 *
 * The pool already merges the species engine and the crop database by disease
 * name, so one name is one candidate. The vision prediction names a disease in
 * English, which is the same vocabulary the database uses.
 *
 * @param {Array<Object>} candidates
 * @param {string} diseaseName
 * @returns {Object|null}
 */
function findCandidateByName(candidates, diseaseName) {
  const list = Array.isArray(candidates) ? candidates : [];
  if (!diseaseName) return null;
  const exact = list.find((c) => c && c.name === diseaseName);
  if (exact) return exact;
  const wanted = normName(diseaseName);
  return list.find((c) => c && normName(c.name) === wanted) || null;
}

/**
 * Turn a vision prediction into an `onnx` source for the merger.
 *
 * The returned `source` (when present) has the merger's source shape:
 * `{ source: "onnx", matches: [{ diseaseId, confidence, evidence }] }` with
 * confidence as a 0..1 FRACTION.
 *
 * @param {{
 *   prediction: Object|null,
 *   candidates?: Array<Object>,
 *   cropId?: string|null,
 * }} input
 * @returns {{
 *   ok: boolean,
 *   code: string,
 *   source: Object|null,
 *   contradictions: string[],
 *   reasonBn: string,
 *   notes: Object,
 * }}
 */
export function buildVisionEvidence({ prediction, candidates, cropId } = {}) {
  const pool = Array.isArray(candidates) ? candidates : [];
  const notes = { modelLabel: null, diseaseEn: null, diseaseBn: null, confidence: 0, pctDisplay: "0%" };

  if (!prediction || typeof prediction !== "object") {
    return {
      ok: false,
      code: "NO_PREDICTION",
      source: null,
      contradictions: [],
      reasonBn: "ছবির কোনো ফলাফল নেই — শুধু লক্ষণের ভিত্তিতে নির্ণয় দেখানো হয়েছে।",
      notes,
    };
  }

  const pct = Math.round((Number(prediction.confidence) || 0) * 100);
  notes.modelLabel = prediction.label ?? null;
  notes.diseaseEn = prediction.diseaseEn ?? null;
  notes.diseaseBn = prediction.diseaseBn ?? null;
  notes.confidence = Number(prediction.confidence) || 0;
  notes.pctDisplay = pct + "%";

  // ── The model names its own crop ──────────────────────────────────
  // If that is not the crop the farmer selected, the photo says nothing
  // about THIS diagnosis — it is not evidence either way.
  if (cropId && prediction.canonicalCropId && prediction.canonicalCropId !== cropId) {
    const seen = prediction.cropBn || prediction.cropEn || prediction.canonicalCropId;
    return {
      ok: false,
      code: "CROP_MISMATCH",
      source: null,
      contradictions: [],
      reasonBn:
        "ছবির মডেল অন্য ফসল চিনেছে (" +
        seen +
        ") — আপনার বেছে নেওয়া ফসলের জন্য এই ছবি প্রমাণ হিসেবে ব্যবহার করা হয়নি।",
      notes,
    };
  }

  // ── "Healthy" is evidence too ─────────────────────────────────────
  if (prediction.isHealthy) {
    if (notes.confidence < HEALTHY_CONTRADICTION_MIN) {
      return {
        ok: false,
        code: "HEALTHY_LOW_CONFIDENCE",
        source: null,
        contradictions: [],
        reasonBn: "ছবির মডেল নিশ্চিত নয় (" + pct + "%) — তাই ছবিটি প্রমাণ হিসেবে ব্যবহার করা হয়নি।",
        notes,
      };
    }
    return {
      ok: true,
      code: "HEALTHY",
      source: null,
      contradictions: ["ছবির মডেল পাতাকে সুস্থ বলেছে (" + pct + "%) — লক্ষণের সঙ্গে মিলছে না"],
      reasonBn: "ছবির মডেল পাতাকে সুস্থ বলেছে (" + pct + "%) — এটি প্রার্থী রোগের বিপরীতে একটি ইঙ্গিত।",
      notes,
    };
  }

  // ── Map the prediction onto a candidate the database already offers ──
  const match = findCropDiseaseForVitPrediction(prediction);
  if (!match || !match.disease) {
    return {
      ok: false,
      code: "NO_DATABASE_MATCH",
      source: null,
      contradictions: [],
      reasonBn:
        "ছবির মডেল যে রোগটি বলেছে (" +
        (prediction.diseaseBn || prediction.diseaseEn || "অজানা") +
        "), তা এই ফসলের ডাটাবেসে নেই — ছবিটি প্রমাণ হিসেবে ব্যবহার করা হয়নি।",
      notes,
    };
  }

  const target = findCandidateByName(pool, match.disease.name);
  if (!target) {
    return {
      ok: false,
      code: "NO_CANDIDATE",
      source: null,
      contradictions: [],
      reasonBn:
        "ছবির মডেল যে রোগটি বলেছে (" +
        (match.disease.nameBn || match.disease.name) +
        "), তা এই ফসলের প্রার্থী তালিকায় নেই — ছবিটি প্রমাণ হিসেবে ব্যবহার করা হয়নি।",
      notes,
    };
  }

  const confidence = Math.min(VISION_CONFIDENCE_CAP, Math.max(0, notes.confidence));
  const label = prediction.diseaseBn || match.disease.nameBn || match.disease.name;

  return {
    ok: true,
    code: "MATCHED",
    source: {
      source: "onnx",
      matches: [
        {
          diseaseId: target.id,
          confidence,
          evidence: ["ছবির মডেল: " + label + " (" + pct + "%) — ইঙ্গিত মাত্র, প্রমাণ নয়"],
        },
      ],
    },
    contradictions: [],
    reasonBn: "ছবির মডেল " + label + " বলেছে (" + pct + "%) — মাঠের লক্ষণের সঙ্গে মিলিয়ে দেখুন।",
    notes: {
      ...notes,
      matchType: match.matchType,
      diseaseId: target.id,
      diseaseNameBn: target.nameBn || target.name,
      cappedConfidence: confidence,
    },
  };
}
